# Incident response (data breach / security incident)

Children's data is on this platform. Treat any suspected leak as real until proven otherwise.

## Clocks start when you become aware
| Who | Deadline | Law |
|---|---|---|
| CERT-In (incident@cert-in.org.in) | **6 hours** | CERT-In Directions, Apr 2022 |
| Data Protection Board of India + every affected user | without delay; detailed report to Board within **72 hours** | DPDP Rules 2025, r.7 |
| EU/UK supervisory authority (if EU/UK users affected) | **72 hours** | GDPR Art. 33 |
| US parents of under-13s / FTC / state AGs | per state breach law; FTC if COPPA data | COPPA + state laws |
| Affected schools | same day | contracts / good faith |

## Steps
1. **Contain** (first hour): rotate the Supabase secret key and JWT secret, revoke sessions (Auth → sign out all users), disable signups (`/admin/system`), take the affected feature offline if needed.
2. **Preserve evidence:** export `audit_logs`, Supabase API/auth logs and hosting logs before they roll over. Don't delete anything.
3. **Assess:** what data, whose (count children separately), how long exposed, still exposed?
4. **Notify** using the table above. Keep a copy of every notice sent.
5. **Fix the root cause**, add a regression test (`supabase/tests/rls.sql` or E2E), redeploy.
6. **Write up** what happened, timeline, and what changed. Keep it with the logs for at least a year.

## Logs we keep
- `audit_logs` (append-only, at least 1 year: DPDP Rules require 1 year; CERT-In requires 180 days).
- Supabase platform logs: retention depends on plan (Pro keeps 7 days). Export to long-term storage before launch so you can meet the 180-day/1-year rules.
