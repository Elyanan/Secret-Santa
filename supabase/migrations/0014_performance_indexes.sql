-- 0014_performance_indexes.sql — addresses Supabase performance advisor findings.

create index if not exists admin_audit_log_actor_idx          on public.admin_audit_log (actor);
create index if not exists order_items_product_idx            on public.order_items (product_id);
create index if not exists order_recipients_order_item_idx    on public.order_recipients (order_item_id);
create index if not exists order_status_history_changed_by_idx on public.order_status_history (changed_by);
create index if not exists payment_verifications_acted_by_idx on public.payment_verifications (acted_by);

-- Evaluate auth.uid() once per statement instead of once per row.
drop policy if exists admin_profiles_select_self on public.admin_profiles;
create policy admin_profiles_select_self on public.admin_profiles
  for select to authenticated
  using (user_id = (select auth.uid()));
