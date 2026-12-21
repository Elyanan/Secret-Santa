-- 0008_archive_and_duplicate_guard.sql
-- 1) Product archiving: a soft, restorable alternative to deletion. Archived
--    products are always unpublished, so they never reach the storefront, and
--    historical order items keep their name/price snapshots regardless.
-- 2) Duplicate transaction-reference protection on payment approval, scoped
--    to the payment method (Telebirr and CBE references are independent).

alter table public.products add column if not exists archived_at timestamptz;
create index if not exists products_archived_idx on public.products (archived_at);

alter table public.products drop constraint if exists products_archived_unpublished;
alter table public.products add constraint products_archived_unpublished
  check (archived_at is null or not published);

create or replace function public.admin_approve_payment(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_new_fulfillment text;
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'order_not_found' using errcode = 'P0001'; end if;
  if v_order.payment_status = 'Confirmed' then
    raise exception 'already_confirmed' using errcode = 'P0001';
  end if;
  if v_order.fulfillment_status = 'Cancelled' then
    raise exception 'order_cancelled' using errcode = 'P0001';
  end if;

  -- The same transaction reference may not confirm two orders (per method).
  if exists (
    select 1 from public.orders o
    where o.id <> p_order_id
      and o.payment_method = v_order.payment_method
      and lower(btrim(o.transaction_reference)) = lower(btrim(v_order.transaction_reference))
      and o.payment_status = 'Confirmed'
  ) then
    raise exception 'duplicate_transaction_reference' using errcode = 'P0001';
  end if;

  v_new_fulfillment := case
    when v_order.fulfillment_status in ('Pending Payment Verification','Payment Rejected')
      then 'Payment Confirmed'
    else v_order.fulfillment_status end;

  update public.orders
    set payment_status = 'Confirmed',
        fulfillment_status = v_new_fulfillment,
        rejection_reason = null
    where id = p_order_id;

  insert into public.payment_verifications (order_id, action, acted_by)
  values (p_order_id, 'Confirmed', auth.uid());

  insert into public.order_status_history (order_id, kind, from_status, to_status, changed_by)
  values (p_order_id, 'payment', v_order.payment_status, 'Confirmed', auth.uid());

  if v_new_fulfillment <> v_order.fulfillment_status then
    insert into public.order_status_history (order_id, kind, from_status, to_status, changed_by)
    values (p_order_id, 'fulfillment', v_order.fulfillment_status, v_new_fulfillment, auth.uid());
  end if;

  insert into public.admin_audit_log (actor, action, entity, entity_id)
  values (auth.uid(), 'payment.approve', 'order', p_order_id::text);
end;
$$;

revoke all on function public.admin_approve_payment(uuid) from public;
grant execute on function public.admin_approve_payment(uuid) to authenticated;
