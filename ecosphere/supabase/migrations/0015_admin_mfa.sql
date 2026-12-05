-- Admin 2FA, enforced in the database too: an admin signed in with only a password (aal1 token) gets no
-- admin powers, even calling the API directly. The app sends such admins to /mfa to finish signing in.
create function mfa_satisfied(r "Role") returns boolean language sql stable set search_path = public as $$
  select r not in ('SUPER_ADMIN', 'SCHOOL_ADMIN', 'COMMUNITY_ADMIN') or coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
$$;

create or replace function my_profile() returns profiles language sql stable security definer set search_path = public as
  $$ select * from profiles where id = auth.uid() and active and mfa_satisfied(role) $$;

create or replace function can_see_user(uid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles t, profiles me
    where t.id = uid and me.id = auth.uid() and me.active and (
      t.id = me.id
      or (mfa_satisfied(me.role) and (
           me.role = 'SUPER_ADMIN'
        or (me.role = 'SCHOOL_ADMIN' and t."schoolId" = me."schoolId")
        or t."parentId" = me.id
        or (me.role in ('TEACHER','HEALTH_MONITOR') and t.role = 'STUDENT' and t."schoolId" = me."schoolId" and t.grade = me.grade)
        or (me.role = 'COMMUNITY_ADMIN' and t."communityId" = me."communityId" and t.role in ('COMMUNITY','COMMUNITY_ADMIN'))))))
$$;

create or replace function can_see_class(school uuid, cls text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles me where me.id = auth.uid() and me.active and mfa_satisfied(me.role) and (
      me.role = 'SUPER_ADMIN'
      or (me."schoolId" = school and (me.role = 'SCHOOL_ADMIN' or me.grade = cls))
      or exists (select 1 from profiles c where c."parentId" = me.id and c."schoolId" = school and c.grade = cls)))
$$;

create or replace view public_profiles as
  select p.id, p.name, p.avatar, p.role, p.active, p.department, p.community,
    case when visible_school then p.points end as points,
    case when visible_school then p.grade end as grade,
    case when visible_school then p."schoolId" end as "schoolId"
  from profiles p
  cross join lateral (select me.* from profiles me where me.id = auth.uid() and me.active and mfa_satisfied(me.role)) me
  cross join lateral (select (p.id = me.id or me.role = 'SUPER_ADMIN' or (p."schoolId" is not null and p."schoolId" = me."schoolId")) as visible_school) v
  where (p.active or p.id = me.id or me.role = 'SUPER_ADMIN') and (
        visible_school
     or p."parentId" = me.id
     or (p.role <> 'STUDENT' and (
           (p.role = 'EMPLOYEE' and me.role = 'EMPLOYEE' and p.department = me.department)
        or (p."communityId" is not null and p."communityId" = me."communityId")
        or p.role in ('TEACHER', 'SCHOOL_ADMIN', 'COMMUNITY', 'COMMUNITY_ADMIN', 'SUPER_ADMIN', 'HEALTH_MONITOR')
        or exists (select 1 from listings l where l."ownerId" = p.id and l.active and l.status = 'APPROVED'))));
