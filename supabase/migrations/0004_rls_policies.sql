-- 0004_rls_policies.sql
-- Row Level Security: default-deny everywhere. Public (anon) gets only the
-- narrow storefront reads it needs; everything private is admin-only.
--
-- Notes:
--  * products / product_images / orders are NEVER directly readable by anon.
--    Public product data is served through SECURITY DEFINER functions
--    (migration 0005) that strip internal cost and hide unpublished rows.
--  * Guest orders are inserted through the create_order() SECURITY DEFINER
--    RPC, not by a direct anon INSERT policy.
--  * The service_role key bypasses RLS and is used only by setup scripts.

-- Enable RLS on every table (no policy => denied).
alter table public.admin_profiles        enable row level security;
alter table public.categories            enable row level security;
alter table public.products              enable row level security;
alter table public.product_images        enable row level security;
alter table public.payment_methods       enable row level security;
alter table public.store_settings        enable row level security;
alter table public.orders                enable row level security;
alter table public.order_items           enable row level security;
alter table public.order_recipients      enable row level security;
alter table public.payment_verifications enable row level security;
alter table public.order_status_history  enable row level security;
alter table public.admin_audit_log       enable row level security;

-- --- admin_profiles: an admin may read their own row -----------------------
create policy admin_profiles_select_self on public.admin_profiles
  for select to authenticated using (user_id = auth.uid());

-- --- categories: public read; admin full control --------------------------
create policy categories_public_read on public.categories
  for select to anon, authenticated using (true);
create policy categories_admin_all on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- --- products: admin only (public reads go through RPCs) ------------------
create policy products_admin_all on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- --- product_images: admin only (public reads go through RPCs) ------------
create policy product_images_admin_all on public.product_images
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- --- payment_methods: public read (destination details); admin writes -----
create policy payment_methods_public_read on public.payment_methods
  for select to anon, authenticated using (true);
create policy payment_methods_admin_all on public.payment_methods
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- --- store_settings: public read; admin writes ----------------------------
create policy store_settings_public_read on public.store_settings
  for select to anon, authenticated using (true);
create policy store_settings_admin_all on public.store_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- --- orders & related: admin only -----------------------------------------
create policy orders_admin_all on public.orders
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy order_items_admin_all on public.order_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy order_recipients_admin_all on public.order_recipients
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy payment_verifications_admin_read on public.payment_verifications
  for select to authenticated using (public.is_admin());

create policy order_status_history_admin_read on public.order_status_history
  for select to authenticated using (public.is_admin());

create policy admin_audit_log_admin_read on public.admin_audit_log
  for select to authenticated using (public.is_admin());
