-- Fixes from the Dec 2026 security review.

-- H2: "waiting for school approval" is its own state. Inactive alone also means "suspended by an admin",
-- and a teacher must never be able to lift or delete a suspension.
alter table profiles add column "pendingApproval" boolean not null default false;

-- LOW: unapproved/suspended students don't show in the school directory (except to themselves).
create or replace view public_profiles as
  select p.id, p.name, p.avatar, p.role, p.active, p.department, p.community,
    case when visible_school then p.points end as points,
    case when visible_school then p.grade end as grade,
    case when visible_school then p."schoolId" end as "schoolId"
  from profiles p
  cross join lateral (select me.* from profiles me where me.id = auth.uid() and me.active) me
  cross join lateral (select (p.id = me.id or me.role = 'SUPER_ADMIN' or (p."schoolId" is not null and p."schoolId" = me."schoolId")) as visible_school) v
  where (p.active or p.id = me.id or me.role = 'SUPER_ADMIN') and (
        visible_school
     or p."parentId" = me.id
     or (p.role <> 'STUDENT' and (
           (p.role = 'EMPLOYEE' and me.role = 'EMPLOYEE' and p.department = me.department)
        or (p."communityId" is not null and p."communityId" = me."communityId")
        or p.role in ('TEACHER', 'SCHOOL_ADMIN', 'COMMUNITY', 'COMMUNITY_ADMIN', 'SUPER_ADMIN', 'HEALTH_MONITOR')
        or exists (select 1 from listings l where l."ownerId" = p.id and l.active and l.status = 'APPROVED'))));

-- LOW: only answers about the caller, so it can't be used to probe arbitrary pairs of users.
create or replace function same_school_if_student(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select b = auth.uid() and coalesce((select (x.role <> 'STUDENT' and y.role <> 'STUDENT') or coalesce(x."schoolId" = y."schoolId", false)
                   from profiles x, profiles y where x.id = a and y.id = b), false)
$$;
