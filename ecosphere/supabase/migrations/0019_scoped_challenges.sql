-- Challenges can be platform-wide (no school, no community), school-wide (school, no class), class-only (school + class)
-- or community-only. Created from the Challenges tab by super admins, school admins, teachers and community admins.
alter table challenges add column "communityId" uuid references communities(id) on delete cascade;

drop policy "challenges visible" on challenges;
create policy "challenges visible" on challenges for select to authenticated using (
  ("schoolId" is null and "communityId" is null)
  or (my_profile()).role = 'SUPER_ADMIN'
  or "creatorId" = auth.uid()
  or ("schoolId" is not null and "className" is not null and can_see_class("schoolId", "className"))
  or ("schoolId" is not null and "className" is null and (
        "schoolId" = (my_profile())."schoolId"
        or exists (select 1 from profiles c where c."parentId" = auth.uid() and c."schoolId" = challenges."schoolId")))
  or ("communityId" is not null and "communityId" = (my_profile())."communityId")
);
