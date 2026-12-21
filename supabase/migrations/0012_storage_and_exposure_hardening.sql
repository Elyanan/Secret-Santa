-- 0012_storage_and_exposure_hardening.sql
-- * Receipts: guests may only create objects at a server-generated shape of
--   path (YYYY-MM/<uuid>.<jpg|png|pdf>) — no overwrites, no listing, no reads.
-- * create_order additionally checks the stored object's size / MIME type.
-- * Product images: the bucket is public, so files are served by URL without
--   any SELECT policy. Dropping the broad SELECT policy prevents anonymous
--   *listing* of the bucket's contents.
-- * Payment methods: the public can read only methods that are enabled AND
--   confirmed as real; demo or disabled details are never exposed.

drop policy if exists receipts_guest_insert on storage.objects;
create policy receipts_guest_insert on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'receipts'
    and name ~ '^[0-9]{4}-[0-9]{2}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|pdf)$'
  );

drop policy if exists product_images_public_read on storage.objects;
-- Admins still need to see objects (e.g. to remove them).
create policy product_images_admin_read on storage.objects
  for select to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists payment_methods_public_read on public.payment_methods;
create policy payment_methods_public_read on public.payment_methods
  for select to anon, authenticated
  using (enabled and configured);

-- Receipt object must be a plausible receipt (belt and braces: the upload
-- route already verifies file signatures).
create or replace function public.receipt_object_ok(p_path text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from storage.objects o
    where o.bucket_id = 'receipts'
      and o.name = p_path
      and coalesce((o.metadata->>'size')::bigint, 0) between 1 and 8388608
      and coalesce(o.metadata->>'mimetype', '') in ('image/jpeg','image/png','application/pdf')
  );
$$;
revoke all on function public.receipt_object_ok(text) from public, anon, authenticated;

-- Use the stricter receipt check inside create_order (patched in place so the
-- function body defined in 0009 stays the single source of truth).
do $patch$
declare
  d text;
  old_check constant text :=
    'if not exists (select 1 from storage.objects where bucket_id = ''receipts'' and name = v_receipt_path) then';
begin
  select pg_get_functiondef('public.create_order(jsonb)'::regprocedure) into d;
  if position(old_check in d) = 0 then
    raise exception 'create_order receipt check not found — migration out of sync';
  end if;
  execute replace(d, old_check, 'if not public.receipt_object_ok(v_receipt_path) then');
end;
$patch$;
