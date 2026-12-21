-- Grant administrator access to an existing Supabase Auth user.
--
-- 1. Supabase dashboard → Authentication → Users → "Add user" → "Create new user".
--    Enter the administrator's email and a strong password, tick
--    "Auto Confirm User". (Public sign-up is disabled, so this is the only way
--    to create an account.) The password is typed by the administrator only —
--    it is never stored in this repository or shared in chat.
-- 2. Supabase dashboard → SQL Editor → run this file after replacing the email
--    and display name below.
--
-- An account WITHOUT an admin_profiles row can sign in to Supabase but is
-- refused by the app (middleware and every RPC check is_admin()).

insert into public.admin_profiles (user_id, email, display_name)
select id, email, 'Club Administrator'    -- ← display name shown in the dashboard
from auth.users
where email = lower('admin@example.com')  -- ← the administrator's email
on conflict (user_id) do update set display_name = excluded.display_name
returning user_id, email, display_name;
-- "INSERT 0 0" / no row returned means no Auth user has that email yet.
