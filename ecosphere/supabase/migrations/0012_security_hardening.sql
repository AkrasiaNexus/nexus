-- Pre-launch security pass (Dec 2026 audit). Children are on this platform: strangers must not reach them.

-- H1: account deletion. Deleting a user sets audit_logs."actorId" to null via the FK, which is an UPDATE the
-- append-only trigger rejected, so every delete rolled back. Allow exactly that update; block deletes/truncates.
create or replace function audit_append_only() returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new."actorId" is null and old."actorId" is not null
     and new.action = old.action and new.detail is not distinct from old.detail and new."createdAt" = old."createdAt" then
    return new;
  end if;
  raise exception 'audit_logs is append-only';
end $$;
create trigger audit_logs_no_delete before delete on audit_logs for each row execute function audit_append_only();
create trigger audit_logs_no_truncate before truncate on audit_logs for each statement execute function audit_append_only();
revoke execute on function audit_append_only() from anon, authenticated, public;

-- C2/H2: a student's name is only ever visible inside their own school (plus their linked parent and super admins).
create or replace view public_profiles as
  select p.id, p.name, p.avatar, p.role, p.active, p.department, p.community,
    case when visible_school then p.points end as points,
    case when visible_school then p.grade end as grade,
    case when visible_school then p."schoolId" end as "schoolId"
  from profiles p
  cross join lateral (select me.* from profiles me where me.id = auth.uid() and me.active) me
  cross join lateral (select (p.id = me.id or me.role = 'SUPER_ADMIN' or (p."schoolId" is not null and p."schoolId" = me."schoolId")) as visible_school) v
  where visible_school
     or p."parentId" = me.id
     or (p.role <> 'STUDENT' and (
           (p.role = 'EMPLOYEE' and me.role = 'EMPLOYEE' and p.department = me.department)
        or (p."communityId" is not null and p."communityId" = me."communityId")
        or p.role in ('TEACHER', 'SCHOOL_ADMIN', 'COMMUNITY', 'COMMUNITY_ADMIN', 'SUPER_ADMIN', 'HEALTH_MONITOR')
        or exists (select 1 from listings l where l."ownerId" = p.id and l.active and l.status = 'APPROVED')));

-- Is this a trade a student may be part of? Students only trade inside their own school.
create function same_school_if_student(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  -- coalesce(…, false) everywhere: a NULL schoolId must never read as "same school".
  select coalesce((select (x.role <> 'STUDENT' and y.role <> 'STUDENT') or coalesce(x."schoolId" = y."schoolId", false)
                   from profiles x, profiles y where x.id = a and y.id = b), false)
$$;

drop policy "listings visible" on listings;
create policy "listings visible" on listings for select to authenticated using (
  "ownerId" = auth.uid() or (my_profile()).role = 'SUPER_ADMIN'
  or (active and status = 'APPROVED' and ("ownerId" is null or same_school_if_student("ownerId", auth.uid()))));

-- H2: no names in hand-over notices (names are free text); students only trade within their school.
create or replace function redeem(p_listing uuid) returns text language plpgsql security definer set search_path = public as $$
declare me profiles := my_profile(); l listings; bonus int;
begin
  if me.id is null then raise exception 'not signed in'; end if;
  select * into l from listings where id = p_listing for update;
  if l.id is null or not l.active or l.status <> 'APPROVED' or l.stock < 1 then raise exception 'No longer available.'; end if;
  if l."ownerId" = me.id then raise exception 'That''s your own listing.'; end if;
  if l."ownerId" is not null and not same_school_if_student(l."ownerId", me.id) then raise exception 'No longer available.'; end if;
  perform award(me.id, -l."pricePoints", case when l."ownerId" is null then 'Redeemed ' else 'Bought ' end || l.title, 'purchase');
  update listings set stock = stock - 1, active = case when "ownerId" is not null and stock = 1 then false else active end where id = l.id;
  insert into purchases ("userId", "listingId", points) values (me.id, l.id, l."pricePoints");
  if l."ownerId" is not null then
    perform award(l."ownerId", l."pricePoints", 'Sold ' || l.title, 'sale');
    if l.kind = 'DONATE' then
      select points into bonus from reward_rules where action = 'donation_claimed';
      perform award(l."ownerId", coalesce(bonus, 0), 'Donation claimed: ' || l.title, 'donation');
    end if;
    insert into notifications ("userId", kind, title, body) values (l."ownerId", 'MARKETPLACE',
      '"' || l.title || '" was claimed', 'Claimed by member ' || me."memberId" || '. Hand over at school or in a public place, never alone.');
  end if;
  insert into audit_logs ("actorId", action, detail) values (me.id, 'REDEEM', l.id::text);
  return case when l."ownerId" is not null then 'Claimed! The owner has been notified.' else 'Redeemed ' || l.title || '!' end;
end $$;

-- L4: RSVP lists only for events the caller can see (the events policy applies inside the subquery).
drop policy "rsvp counts readable" on event_rsvps;
create policy "rsvps for visible events" on event_rsvps for select to authenticated
  using (exists (select 1 from events e where e.id = "eventId"));

-- M2: EcoCreds farming. 30 scans an hour, and scans past 200 EC a day still count for impact but earn nothing.
create or replace function log_scan(p_label text, p_type "WasteType", p_confidence real, p_weight real)
returns int language plpgsql security definer set search_path = public as $$
declare me profiles := my_profile(); pts int := waste_points(p_type); today int;
begin
  if me.id is null then raise exception 'not signed in'; end if;
  perform pg_advisory_xact_lock(hashtext(me.id::text));
  if (select count(*) from scans where "userId" = me.id and "createdAt" > now() - interval '1 hour') >= 30 then
    raise exception 'Scan limit reached for this hour. Take a break!';
  end if;
  select coalesce(sum(points), 0) into today from scans where "userId" = me.id and "createdAt" > now() - interval '1 day';
  pts := greatest(0, least(pts, 200 - today));
  insert into scans ("userId", label, "wasteType", confidence, "weightKg", points) values (me.id, left(trim(p_label), 80), p_type, p_confidence, p_weight, pts);
  if pts > 0 then perform award(me.id, pts, 'Scanned ' || left(trim(p_label), 60), 'scan'); end if;
  return pts;
end $$;

-- H2: a parent link needs the child's school admin to confirm it; the student can only decline.
create or replace function answer_parent_request(p_accept boolean) returns void language plpgsql security definer set search_path = public as $$
declare me profiles := my_profile();
begin
  if me.id is null or me.role <> 'STUDENT' or me."pendingParentId" is null or p_accept then return; end if;
  update profiles set "pendingParentId" = null where id = me.id;
end $$;

-- Generic fixed-window rate limiter for the server (signup, login, password reset). Service role only.
create table rate_hits (key text not null, "createdAt" timestamptz not null default now());
create index rate_hits_key on rate_hits (key, "createdAt");
alter table rate_hits enable row level security; -- no policies: only the service role touches it
-- p_record = false only checks (e.g. "has this login failed too often?"); failures are recorded separately.
create function hit_rate_limit(p_key text, p_max int, p_window interval, p_record boolean default true) returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform pg_advisory_xact_lock(hashtext('rl' || p_key));
  delete from rate_hits where "createdAt" < now() - interval '1 day';
  select count(*) into n from rate_hits where key = p_key and "createdAt" > now() - p_window;
  if n >= p_max then return false; end if;
  if p_record then insert into rate_hits (key) values (p_key); end if;
  return true;
end $$;
revoke all on rate_hits from anon, authenticated;
revoke execute on function hit_rate_limit, same_school_if_student from anon, authenticated, public;
grant execute on function same_school_if_student to authenticated;

-- Age: needed to know who is a child (DPDP: under 18; COPPA: under 13). Only the date, nothing else.
alter table profiles add column "birthDate" date check ("birthDate" > '1900-01-01');
