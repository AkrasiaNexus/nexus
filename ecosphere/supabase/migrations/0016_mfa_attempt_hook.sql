-- NOT ENABLED YET: Auth hooks for MFA need a paid Supabase tier (see DEPLOY_CHECKLIST). Once on, Supabase Auth calls this on every TOTP check, including ones sent straight to the Auth API, so the
-- per-user lockout can't be skipped by bypassing the app. 5 wrong codes in 15 minutes → rejected for 15 minutes.
create function mfa_verification_attempt(event jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare k text := 'mfa-hook:' || (event ->> 'user_id');
begin
  if (select count(*) from rate_hits where key = k and "createdAt" > now() - interval '15 minutes') >= 5 then
    return jsonb_build_object('decision', 'reject', 'message', 'Too many attempts. Try again in 15 minutes.');
  end if;
  if not (event ->> 'valid')::boolean then insert into rate_hits (key) values (k); end if;
  return jsonb_build_object('decision', 'continue');
end $$;
revoke execute on function mfa_verification_attempt from anon, authenticated, public;
grant execute on function mfa_verification_attempt to supabase_auth_admin;
grant select, insert on rate_hits to supabase_auth_admin;
