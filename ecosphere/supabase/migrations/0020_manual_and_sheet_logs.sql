-- Manual logging + weekly spreadsheet imports.
-- Manual entries reuse log_scan (confidence 0 = typed in by hand, not seen by the AI).
-- Sheet imports: one row per waste type holding the week's total, earn no EcoCreds, staff only.

-- Weekly totals can be far above one item, so the table allows up to 5000 kg;
-- log_scan keeps the old 50 kg per-item cap itself.
alter table scans drop constraint if exists "scans_weightKg_check";
alter table scans add constraint "scans_weightKg_check" check ("weightKg" > 0 and "weightKg" <= 5000);

create or replace function log_scan(p_label text, p_type "WasteType", p_confidence real, p_weight real)
returns int language plpgsql security definer set search_path = public as $$
declare me profiles := my_profile(); pts int := waste_points(p_type); today int;
begin
  if me.id is null then raise exception 'not signed in'; end if;
  if p_weight is null or p_weight <= 0 or p_weight > 50 then raise exception 'weight out of range'; end if;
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

-- p_rows: [{"type":"PLASTIC","kg":12.5}, ...], at most one per waste type.
create or replace function log_sheet(p_label text, p_rows jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare me profiles := my_profile(); r jsonb; n int := 0;
begin
  if me.id is null or me.role not in ('TEACHER', 'SCHOOL_ADMIN', 'COMMUNITY_ADMIN', 'SUPER_ADMIN') then raise exception 'not allowed'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) not between 1 and 8 then raise exception 'bad rows'; end if;
  perform pg_advisory_xact_lock(hashtext(me.id::text));
  if (select count(distinct "createdAt") from scans where "userId" = me.id and points = 0 and label like 'Weekly sheet%' and "createdAt" > now() - interval '1 day') >= 10 then
    raise exception 'Import limit reached for today.';
  end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    if (r->>'kg')::real <= 0 or (r->>'kg')::real > 5000 then raise exception 'weight out of range'; end if;
    insert into scans ("userId", label, "wasteType", confidence, "weightKg", points)
    values (me.id, left('Weekly sheet: ' || trim(p_label), 80), (r->>'type')::"WasteType", 0, (r->>'kg')::real, 0);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke execute on function log_sheet from anon, public;
grant execute on function log_sheet to authenticated;

-- A teacher's (or health monitor's) imports and scans now count toward their class totals.
create or replace function scans_in_scope(p_scope text, p_since timestamptz default null, p_until timestamptz default null)
returns table ("wasteType" "WasteType", "weightKg" real, "createdAt" timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare me profiles := my_profile();
begin
  if me.id is null then return; end if;
  return query select s."wasteType", s."weightKg", s."createdAt" from scans s join profiles u on u.id = s."userId"
  where (p_since is null or s."createdAt" >= p_since) and (p_until is null or s."createdAt" < p_until) and case p_scope
    when 'me' then u.id = me.id
    when 'children' then u."parentId" = me.id
    when 'class' then u.role in ('STUDENT', 'TEACHER', 'HEALTH_MONITOR') and u."schoolId" = me."schoolId" and u.grade = me.grade
    when 'school' then u."schoolId" = me."schoolId" and me."schoolId" is not null
    when 'department' then u.role = 'EMPLOYEE' and u.department = me.department and me.role = 'EMPLOYEE'
    when 'community' then me."communityId" is not null and u."communityId" = me."communityId"
    when 'platform' then true
    else false end;
end $$;
