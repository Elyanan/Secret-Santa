-- 0006_storage.sql
-- Storage buckets and policies.
--
--  product-images : PUBLIC bucket. Anyone may read (published product photos
--                   are public). Only administrators may write.
--  receipts       : PRIVATE bucket. Guests may upload (insert) their payment
--                   receipt, but may NOT list or read any object. Only
--                   administrators may read (via short-lived signed URLs) and
--                   delete. This prevents receipt enumeration and cross-access.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images', 'product-images', true, 5242880,
  array['image/jpeg','image/jpg','image/png','image/webp','image/avif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'receipts', 'receipts', false, 8388608,
  array['image/jpeg','image/jpg','image/png','application/pdf']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- --- product-images policies ---------------------------------------------
drop policy if exists product_images_public_read on storage.objects;
create policy product_images_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists product_images_admin_write on storage.objects;
create policy product_images_admin_write on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists product_images_admin_update on storage.objects;
create policy product_images_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists product_images_admin_delete on storage.objects;
create policy product_images_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

-- --- receipts policies -----------------------------------------------------
-- Guests (anon) and authenticated users may UPLOAD a receipt, but have no
-- SELECT policy, so they can neither list nor read any receipt — their own
-- included. Administrators alone may read and delete.
drop policy if exists receipts_guest_insert on storage.objects;
create policy receipts_guest_insert on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'receipts');

drop policy if exists receipts_admin_read on storage.objects;
create policy receipts_admin_read on storage.objects
  for select to authenticated
  using (bucket_id = 'receipts' and public.is_admin());

drop policy if exists receipts_admin_delete on storage.objects;
create policy receipts_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'receipts' and public.is_admin());
