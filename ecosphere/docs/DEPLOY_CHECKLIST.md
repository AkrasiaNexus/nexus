# EcoSphere pre-deploy checklist

Claude: when the user asks to deploy EcoSphere (app or website), walk them through this list FIRST and get each item ticked or explicitly skipped.

## Scanner real-world accuracy
- [ ] **Real-world photo test.** Take 50–100 photos of real waste around school/home on your phone and send them to Claude. That's the only honest real-world test; Claude reports the per-bin score on those before launch.
- [ ] **Expectations.** Day one will likely be good but not perfect. With the corrections loop (users tap the right bin when it's wrong) running, accuracy keeps climbing as people use it. Retrain from corrections periodically: `npx tsx scripts/retrain-scanner.mts` (see docs/SCANNER.md).
- [ ] **Bigger model fallback.** If it's still not good enough after that, there's a bigger model option: more accurate, but the first download is ~3–4× heavier on phones. Only switch if the numbers say we need it.

- [ ] **Consent for minors.** The scanner's "Help the scanner learn" box is ON by default (per device, user can untick). Decide with the school whether it should default OFF for under-13s or need parent/school consent (e.g. India's DPDP Act), and add a line to the privacy page (/legal) about scan fingerprints (linked to account, deleted after 180 days).
- [ ] Apply migration `0011_scan_feedback.sql` to the production database (already applied to the Mumbai dev project).

## Other open items
- [ ] Delete the old Sydney Supabase project.
- [ ] Mumbai Supabase Auth URL config: Site URL + Redirect URLs set to the real domain (not localhost).
- [x] Turn on "Secure password change" in Supabase Auth. (Done Dec 2026, plus reset links expire in 30 min, min password 8, DB SSL enforced.)
- [ ] Website finishing touches done (user said: no deploy until then); landing CTAs point at real routes.

## Security & legal (Dec 2026 pass)
- [ ] **Supabase Pro plan.** Free projects pause after a week idle (it already happened once) and lack leaked-password protection. Then turn on Auth → "Leaked password protection".
- [ ] **Spend caps** on Supabase and the host so a traffic spike or attack can't run up a bill.
- [ ] **Delete the demo accounts** (`*@eco.demo`, shared password) and their data from the production database, and remove the "Demo accounts" hint on the login page.
- [ ] **Rotate keys** that ever sat in a local `.env` or chat: Supabase secret key + JWT secret. Then set them only as host env vars.
- [ ] **2FA** on the Supabase, GitHub and hosting accounts of everyone with access.
- [ ] Apply migrations `0011` to `0016` to production (applied to Mumbai dev).
- [ ] **Custom SMTP** (e.g. Resend) in Supabase Auth so reset emails don't hit the 2/hour default cap.
- [ ] Optional: Cloudflare Turnstile CAPTCHA on signup/login if bots show up (rate limits already in place).
- [ ] **Fill in `/legal`**: operator legal name, Grievance Officer name and a real contact email (constants at top of `src/app/legal/page.tsx`).
- [ ] **Lawyer review** of /legal and the school-consent model before onboarding real schools. Give schools a short data-processing agreement saying they collect parental consent before approving students.
- [ ] Read `docs/INCIDENT_RESPONSE.md`; set up log export so logs survive 1 year (DPDP) / 180 days (CERT-In).
- [x] Admin 2FA built: super/school/community admins must use an authenticator app (enforced in app + database).
- [ ] **Enable the MFA attempt hook** (`mfa_verification_attempt`, migration 0016) in Supabase Auth → Hooks once on a tier that allows it. Until then, someone who already has an admin's password can guess codes against Supabase directly (only per-IP limits apply).
- [ ] **Enrol real admins yourself** right after creating them (first to enrol owns the account); super admins get a notification on every new enrolment.
- [ ] Super admins' own 2FA can only be reset in the Supabase dashboard (Auth → Users → factors).
- [ ] Known UI bug workaround: `src/components/RouterNudge.tsx` (vercel/next.js#96233). Remove when Next fixes it.

- [ ] **Turn admin 2FA back ON** (switched off for the demo): restore `MFA_ROLES` in `src/lib/auth.ts` and re-apply the `mfa_satisfied` body from `0015_admin_mfa.sql` (see `0017_mfa_off_for_demo.sql`).
