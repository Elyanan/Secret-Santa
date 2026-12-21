-- Remove administrator access (the Auth account itself remains until deleted
-- in Authentication → Users). Existing sessions lose access immediately,
-- because every request re-checks is_admin().
delete from public.admin_profiles
where user_id = (select id from auth.users where email = lower('admin@example.com'))
returning user_id;
