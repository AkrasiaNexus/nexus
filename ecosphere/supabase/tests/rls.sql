-- Row-level security self-test. Impersonates users via request.jwt.claims, records PASS/FAIL,
-- then deletes its fixtures. Run as postgres (Management API). Every row must say PASS.
begin;
create temp table rls_results (test text, ok boolean, got text);
grant all on rls_results to authenticated, anon;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'rls-student@eco.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a2', 'rls-other@eco.test',   'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a3', 'rls-parent@eco.test',  'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a4', 'rls-teacher@eco.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a5', 'rls-stranger@eco.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a6', 'rls-cadmin@eco.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000a7', 'rls-member2@eco.test', 'authenticated', 'authenticated');
insert into communities (id, name) values ('00000000-0000-0000-0000-0000000000d1', 'RLS Community A'), ('00000000-0000-0000-0000-0000000000d2', 'RLS Community B');
insert into schools (id, name, city) values ('00000000-0000-0000-0000-0000000000b1', 'RLS Test School', 'Test');
insert into profiles (id, "memberId", email, name, role, grade, "schoolId", "parentId") values
  ('00000000-0000-0000-0000-0000000000a3', 'RLS-P', 'rls-parent@eco.test',  'Rls Parent',  'PARENT',  null, null, null),
  ('00000000-0000-0000-0000-0000000000a1', 'RLS-S', 'rls-student@eco.test', 'Rls Student', 'STUDENT', 'C1', '00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a3'),
  ('00000000-0000-0000-0000-0000000000a2', 'RLS-O', 'rls-other@eco.test',   'Rls Other',   'STUDENT', 'C2', '00000000-0000-0000-0000-0000000000b1', null),
  ('00000000-0000-0000-0000-0000000000a4', 'RLS-T', 'rls-teacher@eco.test', 'Rls Teacher', 'TEACHER', 'C1', '00000000-0000-0000-0000-0000000000b1', null),
  ('00000000-0000-0000-0000-0000000000a5', 'RLS-X', 'rls-stranger@eco.test', 'Rls Stranger', 'COMMUNITY', null, null, null);
update profiles set "communityId" = '00000000-0000-0000-0000-0000000000d1' where id = '00000000-0000-0000-0000-0000000000a5';
insert into profiles (id, "memberId", email, name, role, "communityId") values
  ('00000000-0000-0000-0000-0000000000a6', 'RLS-CA', 'rls-cadmin@eco.test', 'Rls Cadmin', 'COMMUNITY_ADMIN', '00000000-0000-0000-0000-0000000000d1'),
  ('00000000-0000-0000-0000-0000000000a7', 'RLS-M2', 'rls-member2@eco.test', 'Rls Member2', 'COMMUNITY', '00000000-0000-0000-0000-0000000000d2');
-- The stranger has *requested* to be the other student's parent; it must grant nothing until approved.
update profiles set "pendingParentId" = '00000000-0000-0000-0000-0000000000a5' where id = '00000000-0000-0000-0000-0000000000a2';
insert into scans ("userId", label, "wasteType", confidence, "weightKg", points) values
  ('00000000-0000-0000-0000-0000000000a1', 'bottle', 'PLASTIC', 0.9, 1, 10),
  ('00000000-0000-0000-0000-0000000000a2', 'can', 'METAL', 0.9, 1, 10);
insert into listings (id, title, description, category, emoji, "pricePoints", stock) values
  ('00000000-0000-0000-0000-0000000000c1', 'RLS Bottle', 'x', 'Reuse', '🧴', 15, 1);
-- Pending peer listing (awaiting moderation), a report on c1 by a2, a private notice for a1.
insert into listings (id, title, description, category, emoji, "pricePoints", stock, "ownerId", status) values
  ('00000000-0000-0000-0000-0000000000c2', 'RLS Pending', 'x', 'Reuse', '📦', 0, 1, '00000000-0000-0000-0000-0000000000a2', 'PENDING');
insert into listing_reports ("listingId", "reporterId", reason) values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a2', 'rls test');
insert into notifications (id, "userId", kind, title, body) values ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000a1', 'ANNOUNCEMENT', 'RLS private', 'x');

-- As the student
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
insert into rls_results select 'student sees only own profile', count(*) = 1, count(*)::text from profiles where "memberId" like 'RLS-%';
insert into rls_results select 'student sees only own scans', count(*) = 1, count(*)::text from scans where label in ('bottle','can');
update profiles set points = 9999 where id = '00000000-0000-0000-0000-0000000000a1';
insert into rls_results select 'log_scan awards points atomically', log_scan('rls item', 'PLASTIC', 0.8, 0.5) = 10, 'ok';
insert into rls_results select 'class scope is aggregate & limited', count(*) = 2, count(*)::text from scans_in_scope('class') ;
insert into rls_results select 'student cannot read audit log', count(*) = 0, count(*)::text from audit_logs;

-- As the parent
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
insert into rls_results select 'parent sees self + child only', count(*) = 2, count(*)::text from profiles where "memberId" like 'RLS-%';
insert into rls_results select 'parent sees child scans', count(*) = 2, count(*)::text from scans where "userId" = '00000000-0000-0000-0000-0000000000a1';

-- As the teacher of class C1
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}', true);
insert into rls_results select 'teacher sees own class student, not other class', count(*) = 2, string_agg("memberId", ',') from profiles where "memberId" like 'RLS-%';

-- As an unrelated community member
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a5","role":"authenticated"}', true);
insert into rls_results select 'pending parent request grants no access', count(*) = 0, count(*)::text from scans where "userId" = '00000000-0000-0000-0000-0000000000a2';
insert into rls_results select 'directory hides other schools'' students', count(*) = 0, string_agg(name, ',') from public_profiles where role = 'STUDENT' and name like 'Rls%';
insert into rls_results select 'school totals are aggregate only', count(*) >= 1, count(*)::text from school_totals();
insert into rls_results select 'cannot self-insert a challenge join', not has_table_privilege('authenticated', 'challenge_joins', 'INSERT') or not exists (select 1 from pg_policies where tablename = 'challenge_joins' and cmd = 'INSERT'), 'policy removed';

-- As the same-school student: sees classmates in the directory, but masked stats for nobody else
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
insert into rls_results select 'directory shows own school students', count(*) = 2, count(*)::text from public_profiles where role = 'STUDENT' and name like 'Rls%';

-- A student can't approve a parent link themselves (school admins confirm them): it must grant nothing.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select answer_parent_request(true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a5","role":"authenticated"}', true);
insert into rls_results select 'student self-approval of a parent link grants nothing', count(*) = 0, count(*)::text from scans where "userId" = '00000000-0000-0000-0000-0000000000a2';

-- As the admin of community A
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a6","role":"authenticated","aal":"aal2"}', true);
insert into rls_results select 'community admin sees own community only', count(*) = 2, string_agg("memberId", ',') from profiles where "memberId" in ('RLS-X','RLS-M2','RLS-CA');
insert into rls_results select 'community admin cannot see school students', count(*) = 0, count(*)::text from profiles where "memberId" in ('RLS-S','RLS-O');

-- Points: no direct award, unlocks charge points, ledger matches
insert into rls_results select 'award() is not callable by users', not has_function_privilege('authenticated', 'award(uuid,integer,text,text)', 'EXECUTE'), 'no grant';
insert into rls_results select 'adjust_points refused for non-admin', false, 'pending';
do $$ begin perform adjust_points('00000000-0000-0000-0000-0000000000a1', 500, 'self gift'); exception when others then update rls_results set ok = true, got = 'refused' where test = 'adjust_points refused for non-admin'; end $$;
insert into rls_results select 'audit log rows cannot be edited', false, 'pending';

-- Marketplace moderation, reports, notification reads, storage
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
insert into rls_results select 'others cannot see a pending listing', count(*) = 0, count(*)::text from listings where id = '00000000-0000-0000-0000-0000000000c2';
insert into rls_results select 'reports hidden from non-reporters', count(*) = 0, count(*)::text from listing_reports where "listingId" = '00000000-0000-0000-0000-0000000000c1';
insert into rls_results select 'cannot mark read for someone else', false, 'pending';
do $$ begin insert into notification_reads ("userId", "notificationId") values ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000e1'); exception when others then update rls_results set ok = true, got = 'refused' where test = 'cannot mark read for someone else'; end $$;
insert into notification_reads ("userId", "notificationId") values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000e1');
insert into rls_results select 'can mark own notice read', count(*) = 1, count(*)::text from notification_reads where "notificationId" = '00000000-0000-0000-0000-0000000000e1';
insert into rls_results select 'users cannot write to the photo bucket directly', false, 'pending';
do $$ begin insert into storage.objects (bucket_id, name, owner) values ('listing-images', 'rls/evil.svg', '00000000-0000-0000-0000-0000000000a1'); exception when others then update rls_results set ok = true, got = 'refused' where test = 'users cannot write to the photo bucket directly'; end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
insert into rls_results select 'owner sees own pending listing', count(*) = 1, count(*)::text from listings where id = '00000000-0000-0000-0000-0000000000c2';
insert into rls_results select 'reporter sees own report', count(*) = 1, count(*)::text from listing_reports where "listingId" = '00000000-0000-0000-0000-0000000000c1';
insert into rls_results select 'cannot read another user''s private notice', count(*) = 0, count(*)::text from notifications where id = '00000000-0000-0000-0000-0000000000e1';
insert into rls_results select 'cannot see another user''s read receipts', count(*) = 0, count(*)::text from notification_reads where "notificationId" = '00000000-0000-0000-0000-0000000000e1';

-- Filtered analytics: only admins get rows
insert into rls_results select 'non-admin gets no filtered analytics', count(*) = 0, count(*)::text from scans_filtered();

-- Anonymous (no session)
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
insert into rls_results select 'anon sees no profiles', count(*) = 0, count(*)::text from profiles;

reset role;
insert into rls_results select 'points not 9999 after direct update attempt', points = 10, points::text from profiles where id = '00000000-0000-0000-0000-0000000000a1';
insert into rls_results select 'ledger matches balance', (select coalesce(sum(delta),0) from point_events where "userId" = '00000000-0000-0000-0000-0000000000a1') = 10, 'sum=10';
insert into audit_logs (action, detail) values ('RLS_TEST', 'x');
do $$ begin update audit_logs set detail = 'tampered' where action = 'RLS_TEST'; exception when others then update rls_results set ok = true, got = 'blocked' where test = 'audit log rows cannot be edited'; end $$;
insert into rls_results values ('audit log rows cannot be deleted', false, 'deleted');
do $$ begin delete from audit_logs where action = 'RLS_TEST'; exception when others then update rls_results set ok = true, got = 'blocked' where test = 'audit log rows cannot be deleted'; end $$;

-- Scanner feedback (0011): only via the RPC, validated, unreadable to normal users.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
insert into rls_results values ('feedback needs a matching recent scan', false, 'accepted');
do $$ begin perform log_scan_feedback(array_fill(0.0441942::real, array[512]), 'GLASS', 'PLASTIC', 0.4); exception when others then update rls_results set ok = true, got = 'rejected' where test = 'feedback needs a matching recent scan'; end $$;
select log_scan('rls fb item', 'PLASTIC', 0.4, 0.1);
select log_scan_feedback(array_fill(0.0441942::real, array[512]), 'GLASS', 'PLASTIC', 0.4);
insert into rls_results values ('feedback rejects a non-unit (crafted) fingerprint', false, 'accepted');
do $$ begin perform log_scan_feedback(array_fill(1::real, array[512]), 'GLASS', 'PLASTIC', 0.4); exception when others then update rls_results set ok = true, got = 'rejected' where test = 'feedback rejects a non-unit (crafted) fingerprint'; end $$;
insert into rls_results select 'student cannot read scan feedback, even their own', count(*) = 0, count(*)::text from scan_feedback;
insert into rls_results values ('feedback rejects a short fingerprint', false, 'accepted');
do $$ begin perform log_scan_feedback(array_fill(0.0441942::real, array[511]), 'GLASS', 'PLASTIC', 0.4); exception when others then update rls_results set ok = true, got = 'rejected' where test = 'feedback rejects a short fingerprint'; end $$;
insert into rls_results values ('feedback rejects NaN values', false, 'accepted');
do $$ begin perform log_scan_feedback(array_fill('NaN'::real, array[512]), 'GLASS', 'PLASTIC', 0.4); exception when others then update rls_results set ok = true, got = 'rejected' where test = 'feedback rejects NaN values'; end $$;
insert into rls_results values ('feedback cannot be inserted directly', false, 'inserted');
do $$ begin insert into scan_feedback ("userId", embedding, predicted, chosen, confidence) values ('00000000-0000-0000-0000-0000000000a1', array_fill(0.01::real, array[512]), 'GLASS', 'GLASS', 1); exception when others then update rls_results set ok = true, got = 'blocked' where test = 'feedback cannot be inserted directly'; end $$;
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
insert into rls_results values ('anon cannot log scan feedback', false, 'accepted');
do $$ begin perform log_scan_feedback(array_fill(0.0441942::real, array[512]), 'GLASS', 'PLASTIC', 0.4); exception when others then update rls_results set ok = true, got = 'rejected' where test = 'anon cannot log scan feedback'; end $$;
reset role;
insert into rls_results select 'feedback stored once, owned by caller', count(*) = 1 and bool_and("userId" = '00000000-0000-0000-0000-0000000000a2' and chosen = 'PLASTIC'), count(*)::text from scan_feedback where "userId" in ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a2');

-- Dec 2026 hardening (0012): strangers never reach students; deletion works; farming capped.
reset role;
insert into listings (id, title, description, category, emoji, "pricePoints", stock, "ownerId", status) values
  ('00000000-0000-0000-0000-0000000000c3', 'RLS Student Item', 'x', 'Reuse', '📦', 0, 1, '00000000-0000-0000-0000-0000000000a2', 'APPROVED');
insert into events (id, kind, title, description, location, "startsAt", "organizerId", "schoolId") values
  ('00000000-0000-0000-0000-0000000000f1', 'EVENT', 'RLS School Event', 'x', 'Hall', now() + interval '1 day', '00000000-0000-0000-0000-0000000000a4', '00000000-0000-0000-0000-0000000000b1');
insert into event_rsvps ("eventId", "userId") values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000a1');
insert into scans ("userId", label, "wasteType", confidence, "weightKg", points) values ('00000000-0000-0000-0000-0000000000a1', 'rls cap', 'PLASTIC', 0.9, 1, 300);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a5","role":"authenticated"}', true);
insert into rls_results select 'stranger cannot see a student via their listing', count(*) = 0, count(*)::text from public_profiles where id = '00000000-0000-0000-0000-0000000000a2';
insert into rls_results select 'stranger cannot see another school''s student listing', count(*) = 0, count(*)::text from listings where id = '00000000-0000-0000-0000-0000000000c3';
insert into rls_results values ('stranger cannot claim a student''s listing', false, 'claimed');
do $$ begin perform redeem('00000000-0000-0000-0000-0000000000c3'); exception when others then update rls_results set ok = true, got = 'rejected' where test = 'stranger cannot claim a student''s listing'; end $$;
insert into rls_results select 'stranger cannot list RSVPs of another school''s event', count(*) = 0, count(*)::text from event_rsvps where "eventId" = '00000000-0000-0000-0000-0000000000f1';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select answer_parent_request(true);
insert into rls_results select 'student cannot accept a parent link themselves', count(*) = 1, count(*)::text from profiles where id = '00000000-0000-0000-0000-0000000000a2' and "parentId" is null;
insert into rls_results select 'classmate sees the school listing', count(*) = 1, count(*)::text from listings where id = '00000000-0000-0000-0000-0000000000c3';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
insert into rls_results select 'scans past the daily EcoCred cap earn 0', log_scan('rls over cap', 'EWASTE', 0.9, 0.1) = 0, 'ok';
update profiles set role = 'SUPER_ADMIN', "schoolId" = null, "parentId" = null where id = '00000000-0000-0000-0000-0000000000a1';
insert into rls_results select 'student cannot change own role/school/parent', role = 'STUDENT' and "schoolId" is not null and "parentId" is not null, role::text from profiles where id = '00000000-0000-0000-0000-0000000000a1';
insert into rls_results select 'rate limiter not callable by users', not has_function_privilege('authenticated', 'hit_rate_limit(text,int,interval,boolean)', 'execute'), 'ok';
insert into rls_results select 'same-school check only answers about the caller', not same_school_if_student('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a2'), 'ok';
reset role;
update profiles set active = false where id = '00000000-0000-0000-0000-0000000000a2';
set local role authenticated;
insert into rls_results select 'unapproved/suspended classmate hidden from directory', count(*) = 0, count(*)::text from public_profiles where id = '00000000-0000-0000-0000-0000000000a2';
reset role;
-- Admin 2FA in the database: a password-only (aal1) admin token has no admin reach.
insert into auth.users (id, email, aud, role) values ('00000000-0000-0000-0000-0000000000a8', 'rls-admin@eco.test', 'authenticated', 'authenticated');
insert into profiles (id, "memberId", email, name, role, "schoolId") values ('00000000-0000-0000-0000-0000000000a8', 'RLS-A', 'rls-admin@eco.test', 'Rls Admin', 'SCHOOL_ADMIN', '00000000-0000-0000-0000-0000000000b1');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a8","role":"authenticated","aal":"aal1"}', true);
insert into rls_results select 'admin without 2FA sees only self', count(*) = 1, count(*)::text from profiles where "schoolId" = '00000000-0000-0000-0000-0000000000b1';
insert into rls_results select 'admin without 2FA has no admin profile', (my_profile()).id is null, 'ok';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a8","role":"authenticated","aal":"aal2"}', true);
insert into rls_results select 'admin with 2FA sees their school', count(*) >= 2, count(*)::text from profiles where "schoolId" = '00000000-0000-0000-0000-0000000000b1';
reset role;
insert into audit_logs ("actorId", action, detail) values ('00000000-0000-0000-0000-0000000000a7', 'RLS_TEST', 'delete me');
insert into rls_results values ('a user with audit history can be deleted', false, 'blocked');
do $$ begin delete from auth.users where id = '00000000-0000-0000-0000-0000000000a7'; update rls_results set ok = true, got = 'deleted' where test = 'a user with audit history can be deleted'; exception when others then null; end $$;

-- Cleanup fixtures
delete from listings where id in ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000c3');
delete from events where id = '00000000-0000-0000-0000-0000000000f1';
alter table audit_logs disable trigger audit_logs_no_delete; -- test-only cleanup, inside this transaction
delete from audit_logs where action = 'RLS_TEST';
alter table audit_logs enable trigger audit_logs_no_delete;
delete from notifications where id = '00000000-0000-0000-0000-0000000000e1';
delete from auth.users where email like 'rls-%@eco.test';
delete from communities where id in ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000d2');
delete from schools where id = '00000000-0000-0000-0000-0000000000b1';

commit;
select test, case when ok then 'PASS' else 'FAIL' end as result, got from rls_results;
