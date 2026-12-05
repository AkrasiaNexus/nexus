-- Security Advisor cleanup. rls_auto_enable is an event-trigger function: nobody needs to call it over the API.
revoke execute on function rls_auto_enable() from anon, authenticated, public;
-- Remaining advisor notes are by design:
--  * public_profiles is SECURITY DEFINER on purpose: it exposes a few safe columns past profiles RLS, filtered by auth.uid() inside.
--  * authenticated-executable SECURITY DEFINER RPCs each check my_profile() themselves; policy helpers must stay callable.
--  * rate_hits has RLS on and no policies: only the service role touches it.
