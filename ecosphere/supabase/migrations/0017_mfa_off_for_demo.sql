-- TEMPORARY: admin 2FA switched off for the demo. Re-enable before go-live by restoring the 0015 body:
--   select r not in ('SUPER_ADMIN', 'SCHOOL_ADMIN', 'COMMUNITY_ADMIN') or coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
create or replace function mfa_satisfied(r "Role") returns boolean language sql stable set search_path = public as $$
  select true
$$;
