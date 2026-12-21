-- 0007_audit_triggers.sql
-- Automatic audit logging for administrator writes to catalogue and config
-- tables. Payment/fulfillment actions are already logged inside their RPCs.

create or replace function public.tg_audit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_entity text := tg_argv[0];
  v_key    text := tg_argv[1];
  v_row    jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_id     text := v_row ->> v_key;
begin
  insert into public.admin_audit_log (actor, action, entity, entity_id, details)
  values (auth.uid(), lower(v_entity) || '.' || lower(tg_op), v_entity, v_id,
          jsonb_build_object('op', tg_op));
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger products_audit
  after insert or update or delete on public.products
  for each row execute procedure public.tg_audit('product', 'id');

create trigger categories_audit
  after insert or update or delete on public.categories
  for each row execute procedure public.tg_audit('category', 'id');

create trigger store_settings_audit
  after insert or update or delete on public.store_settings
  for each row execute procedure public.tg_audit('settings', 'id');

create trigger payment_methods_audit
  after insert or update or delete on public.payment_methods
  for each row execute procedure public.tg_audit('payment_method', 'method');
