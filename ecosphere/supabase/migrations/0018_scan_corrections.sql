-- Items the scanner got wrong: what the AI said vs. what the user says it really is.
-- Written only through log_scan_correction, right after the matching scan; read by super admins to improve the scanner.
create table scan_corrections (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references profiles(id) on delete cascade,
  "aiLabel" text not null check (char_length("aiLabel") between 1 and 80),
  "aiType" "WasteType" not null,
  "itemName" text not null check (char_length("itemName") between 2 and 60),
  "correctType" "WasteType" not null,
  "createdAt" timestamptz not null default now()
);
create index scan_corrections_created on scan_corrections ("createdAt");
alter table scan_corrections enable row level security;
create policy "corrections for super admins" on scan_corrections for select to authenticated using ((my_profile()).role = 'SUPER_ADMIN');

create or replace function log_scan_correction(p_ai_label text, p_ai_type "WasteType", p_item text, p_type "WasteType")
returns void language plpgsql security definer set search_path = public as $$
declare me profiles := my_profile();
begin
  if me.id is null then raise exception 'not signed in'; end if;
  -- Only alongside the scan the caller just logged under that name and bin.
  if not exists (select 1 from scans where "userId" = me.id and label = p_item and "wasteType" = p_type and "createdAt" > now() - interval '2 minutes') then
    raise exception 'no matching scan';
  end if;
  perform pg_advisory_xact_lock(hashtext('sc' || me.id::text));
  if (select count(*) from scan_corrections where "userId" = me.id and "createdAt" > now() - interval '1 hour') >= 60 then
    raise exception 'correction limit';
  end if;
  insert into scan_corrections ("userId", "aiLabel", "aiType", "itemName", "correctType")
  values (me.id, left(p_ai_label, 80), p_ai_type, p_item, p_type);
end $$;

revoke all on scan_corrections from anon, authenticated;
grant select on scan_corrections to authenticated;
revoke execute on function log_scan_correction from anon, public;
grant execute on function log_scan_correction to authenticated;
