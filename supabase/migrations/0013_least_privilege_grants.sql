-- 0013_least_privilege_grants.sql
-- This project does not auto-grant table privileges to the API roles, so
-- privileges are granted explicitly here, as narrowly as possible. RLS
-- policies (0004+) then decide which ROWS each role may touch.
--
-- Principles:
--  * anon (visitors) reads only public catalogue/config tables; products are
--    read through SECURITY DEFINER RPCs (no cost column), orders are created
--    only through create_order(). No other table access at all.
--  * authenticated (only the administrator has an admin_profiles row; RLS
--    checks is_admin()) may manage catalogue and settings directly, but may
--    only READ orders — every order change goes through audited RPCs.
--  * TRUNCATE / TRIGGER / REFERENCES are revoked: TRUNCATE bypasses RLS.

revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;

-- Visitors
grant select on public.categories, public.store_settings, public.payment_methods to anon;

-- Administrator session (rows further restricted by RLS is_admin())
grant select on
  public.categories, public.store_settings, public.payment_methods,
  public.products, public.product_images, public.finance_settings,
  public.orders, public.order_items, public.order_recipients,
  public.payment_verifications, public.order_status_history,
  public.admin_audit_log, public.admin_profiles
to authenticated;

grant insert, update, delete on public.products, public.product_images, public.categories to authenticated;
grant insert, update on public.store_settings, public.payment_methods, public.finance_settings to authenticated;

-- Sequences (none are used by these tables today; uuid defaults) — nothing to grant.

-- Trigger functions are never called directly; remove the default PUBLIC execute.
revoke all on function public.tg_audit() from public, anon, authenticated;
revoke all on function public.tg_payment_method_guard() from public, anon, authenticated;
