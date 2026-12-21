-- 0010_fulfillment_rules_and_finance.sql
-- * Explicit fulfillment transition table (mirrors lib/fulfillment.ts).
-- * Rejection guarded: no payment decisions on delivered/cancelled orders.
-- * finance_settings: PRIVATE internal costs (e.g. wrapping cost per order).
--   Kept separate from store_settings, which is publicly readable.

create table if not exists public.finance_settings (
  id                   boolean primary key default true check (id),
  wrap_unit_cost_minor integer not null default 0 check (wrap_unit_cost_minor >= 0),
  updated_at           timestamptz not null default now()
);
insert into public.finance_settings (id) values (true) on conflict (id) do nothing;

create trigger finance_settings_set_updated_at
  before update on public.finance_settings
  for each row execute procedure extensions.moddatetime (updated_at);
create trigger finance_settings_audit
  after insert or update or delete on public.finance_settings
  for each row execute procedure public.tg_audit('finance_settings', 'id');

alter table public.finance_settings enable row level security;
create policy finance_settings_admin_all on public.finance_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create or replace function public.admin_set_fulfillment(p_order_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order   public.orders%rowtype;
  v_allowed text[];
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'order_not_found' using errcode = 'P0001'; end if;
  if p_status = v_order.fulfillment_status then return; end if;

  v_allowed := case v_order.fulfillment_status
    when 'Pending Payment Verification' then array['Cancelled']
    when 'Payment Rejected'             then array['Cancelled']
    when 'Payment Confirmed'            then array['Preparing Gift','Ready for Delivery','Cancelled']
    when 'Preparing Gift'               then array['Payment Confirmed','Ready for Delivery','Cancelled']
    when 'Ready for Delivery'           then array['Preparing Gift','Delivered','Cancelled']
    when 'Delivered'                    then array['Ready for Delivery']
    else array[]::text[]
  end;

  if not (p_status = any (v_allowed)) then
    raise exception 'invalid_transition' using errcode = 'P0001';
  end if;

  if p_status in ('Payment Confirmed','Preparing Gift','Ready for Delivery','Delivered')
     and v_order.payment_status <> 'Confirmed' then
    raise exception 'payment_not_confirmed' using errcode = 'P0001';
  end if;

  update public.orders set fulfillment_status = p_status where id = p_order_id;

  insert into public.order_status_history (order_id, kind, from_status, to_status, changed_by)
  values (p_order_id, 'fulfillment', v_order.fulfillment_status, p_status, auth.uid());

  insert into public.admin_audit_log (actor, action, entity, entity_id, details)
  values (auth.uid(), 'fulfillment.update', 'order', p_order_id::text,
          jsonb_build_object('from', v_order.fulfillment_status, 'to', p_status));
end;
$$;

create or replace function public.admin_reject_payment(p_order_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order  public.orders%rowtype;
  v_reason text := nullif(left(btrim(coalesce(p_reason, '')), 500), '');
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'order_not_found' using errcode = 'P0001'; end if;
  if v_order.fulfillment_status in ('Delivered','Cancelled') then
    raise exception 'order_closed' using errcode = 'P0001';
  end if;
  if v_order.payment_status = 'Rejected' then
    raise exception 'already_rejected' using errcode = 'P0001';
  end if;

  update public.orders
    set payment_status = 'Rejected',
        fulfillment_status = 'Payment Rejected',
        rejection_reason = v_reason
    where id = p_order_id;

  insert into public.payment_verifications (order_id, action, reason, acted_by)
  values (p_order_id, 'Rejected', v_reason, auth.uid());

  insert into public.order_status_history (order_id, kind, from_status, to_status, note, changed_by)
  values (p_order_id, 'payment', v_order.payment_status, 'Rejected', v_reason, auth.uid());

  if v_order.fulfillment_status <> 'Payment Rejected' then
    insert into public.order_status_history (order_id, kind, from_status, to_status, changed_by)
    values (p_order_id, 'fulfillment', v_order.fulfillment_status, 'Payment Rejected', auth.uid());
  end if;

  insert into public.admin_audit_log (actor, action, entity, entity_id, details)
  values (auth.uid(), 'payment.reject', 'order', p_order_id::text,
          jsonb_build_object('reason', v_reason));
end;
$$;

revoke all on function public.admin_set_fulfillment(uuid, text) from public;
revoke all on function public.admin_reject_payment(uuid, text) from public;
grant execute on function public.admin_set_fulfillment(uuid, text) to authenticated;
grant execute on function public.admin_reject_payment(uuid, text) to authenticated;
