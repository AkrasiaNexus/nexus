"use server";

import { randomBytes } from "crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { allow, audit, clientIp, requireUser, verifyPassword } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";
import { RECOVERY_COOKIE, SESSION_ONLY_COOKIE, createClient } from "@/lib/supabase/server";
import { CLASS_ROLES, COMMUNITY_ROLES, SCHOOL_ROLES, loginSchema, memberIdFor, scanSchema, signupSchema, MAX_LOGIN_FAILS } from "@/lib/validation";
import { notifySchool } from "@/lib/notify";
import { syncBadges } from "@/lib/queries";
import type { NoticeKind } from "@/lib/types";
import { AVATAR_RE } from "@/components/Critter";

export type FormState = { error?: string; ok?: string } | undefined;

const formObject = (fd: FormData) =>
  Object.fromEntries(Array.from(fd.entries()).filter(([, v]) => typeof v === "string" && v !== ""));

const ADMIN_ROLES = ["SCHOOL_ADMIN", "SUPER_ADMIN"];
const BAN_FOREVER = "876000h";

// "Remember me" off → Supabase auth cookies are written as browser-session cookies.
async function setRemember(remember: boolean) {
  const store = await cookies();
  if (remember) store.delete(SESSION_ONLY_COOKIE);
  else store.set(SESSION_ONLY_COOKIE, "1", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
}

// Email links must point at our own site, never at a Host header an attacker could forge.
const siteUrl = async () => {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  if (process.env.NODE_ENV === "production") throw new Error("SITE_URL must be set in production");
  return `http://${(await headers()).get("host")}`;
};

// Accounts that start disabled until someone accountable approves them. Students too: anyone could otherwise
// claim to be a student at any school and see classmates.
const STAFF_ROLES = ["TEACHER", "HEALTH_MONITOR", "SCHOOL_ADMIN", "COMMUNITY_ADMIN"];
const NEEDS_APPROVAL = [...STAFF_ROLES, "STUDENT"];
const PLATFORM_APPROVED = ["SCHOOL_ADMIN", "COMMUNITY_ADMIN"]; // approved by a super admin, not a school admin
const LINK_SENT = "If that student has an account, their school will confirm the link with you.";

// A parent link is only a request until the child's school admin confirms it (approveParentLink).
// The child is told and can decline; the parent's free-text name never goes into the notice.
async function requestParentLink(parentId: string, parentMemberId: string, childEmail: string) {
  const db = admin();
  const { data: child } = await db.from("profiles").select("id, parentId, pendingParentId, schoolId").eq("email", childEmail).eq("role", "STUDENT").maybeSingle();
  if (!child || child.parentId || child.pendingParentId) return;
  await db.from("profiles").update({ pendingParentId: parentId }).eq("id", child.id);
  await db.from("notifications").insert({ userId: child.id, kind: "ANNOUNCEMENT", title: "A parent link was requested", body: `Member ${parentMemberId} asked to link as your parent. Your school will check it. If you don't know them, decline in Settings.` });
  const { data: admins } = await db.from("profiles").select("id").eq("role", "SCHOOL_ADMIN").eq("schoolId", child.schoolId ?? "").eq("active", true);
  await db.from("notifications").insert((admins ?? []).map((a) => ({ userId: a.id, kind: "ANNOUNCEMENT" as const, title: "Parent link to confirm", body: `Member ${parentMemberId} asked to link to one of your students. Confirm or reject it in School → Students.` })));
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(formObject(fd));
  if (!parsed.success) return { error: "Enter your email or ID and password." };
  const { email: id, password } = parsed.data;
  const db = admin();

  // Attempts are recorded before the password check (so parallel requests can't overrun the limit) and
  // cleared on success. Per IP+account, per account from anywhere (stops IP rotation), and per IP for failures
  // only, set high because a whole school can share one IP.
  const ip = await clientIp();
  const failKey = `login:${ip}:${id}`, acctKey = `login-acct:${id}`, ipKey = `login-ip:${ip}`;
  const allowed = (await allow(ipKey, 200, 15, false)) && (await allow(failKey, MAX_LOGIN_FAILS, 15)) && (await allow(acctKey, 20, 60));
  if (!allowed) return { error: "Too many attempts. Try again later." };

  // Member IDs (STU-123456) resolve to the account email server-side; the email never reaches the browser.
  const { data: profile } = await db.from("profiles").select("id, email, role, active").eq(id.includes("@") ? "email" : "memberId", id).maybeSingle();
  const fail = async () => { await allow(ipKey, 200, 15); await audit(profile?.id ?? null, "LOGIN_FAIL"); return { error: "Wrong email/ID or password." }; };
  if (!profile?.active) return fail();
  const adminCode = process.env.ADMIN_LOGIN_CODE;
  if (ADMIN_ROLES.includes(profile.role) && adminCode && fd.get("adminCode") !== adminCode) { console.error("Login failed: wrong Admin Code (ADMIN_LOGIN_CODE is set)"); return fail(); }

  await setRemember(fd.get("remember") === "on");
  const { error } = await (await createClient()).auth.signInWithPassword({ email: profile.email, password });
  if (error) { console.error(`Login failed: ${error.message} (check password / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)`); return fail(); }
  await admin().from("rate_hits").delete().in("key", [failKey, acctKey]);
  await audit(profile.id, "LOGIN");
  redirect("/home");
}

export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(formObject(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const db = admin();
  // 40/hour: a whole class may sign up together on one school network.
  if (!(await allow(`signup:${await clientIp()}`, 40, 60))) return { error: "Too many sign-ups from this network. Try again in an hour." };

  const { data: closed } = await db.from("settings").select("value").eq("key", "signupsOpen").maybeSingle();
  if (closed?.value === "false") return { error: "New sign-ups are paused right now. Please try again later." };
  if (PLATFORM_APPROVED.includes(d.role) && (!process.env.ADMIN_SIGNUP_CODE || d.adminCode !== process.env.ADMIN_SIGNUP_CODE))
    return { error: "A valid admin code is required for administrator accounts." };
  if (["TEACHER", "HEALTH_MONITOR"].includes(d.role) && (!process.env.STAFF_SIGNUP_CODE || d.adminCode !== process.env.STAFF_SIGNUP_CODE))
    return { error: "A valid staff code from your school is required." };
  if (d.schoolId && !(await db.from("schools").select("id").eq("id", d.schoolId).maybeSingle()).data) return { error: "Unknown school." };
  const community = COMMUNITY_ROLES.includes(d.role) && d.communityId
    ? (await db.from("communities").select("id, name").eq("id", d.communityId).maybeSingle()).data : null;
  if (COMMUNITY_ROLES.includes(d.role) && !community) return { error: "Please choose your community." };

  // MEDIUM 6: staff and school admins start disabled until their school admin (or a super admin) enables them.
  const needsApproval = NEEDS_APPROVAL.includes(d.role);
  const { data: created, error } = await db.auth.admin.createUser({ email: d.email, password: d.password, email_confirm: true, ...(needsApproval && { ban_duration: BAN_FOREVER }) });
  // Same message whether or not the email exists, so signup can't be used to check who has an account.
  if (error || !created.user) return { error: "Could not create the account. Already signed up? Log in or reset your password." };
  const memberId = memberIdFor(d.role);
  const { error: profileError } = await db.from("profiles").insert({
    id: created.user.id, email: d.email, name: d.name, role: d.role, memberId,
    schoolId: SCHOOL_ROLES.includes(d.role) ? d.schoolId : null,
    grade: CLASS_ROLES.includes(d.role) ? d.grade : null,
    department: d.role === "EMPLOYEE" ? d.department : null,
    communityId: community?.id ?? null,
    community: community?.name ?? null,
    avatar: { STUDENT: "🧑‍🎓", PARENT: "👪", EMPLOYEE: "🧑‍💼", TEACHER: "🧑‍🏫", HEALTH_MONITOR: "🩺", SCHOOL_ADMIN: "🏫", COMMUNITY: "🌍", COMMUNITY_ADMIN: "🌿" }[d.role],
    birthDate: d.birthDate,
    active: !needsApproval,
    pendingApproval: needsApproval,
  });
  if (profileError) {
    await db.auth.admin.deleteUser(created.user.id); // never leave a login without a profile
    return { error: "Could not create the account. Try again." };
  }
  await db.from("notifications").insert({ userId: created.user.id, kind: "ANNOUNCEMENT", title: "Welcome to EcoSphere AI!", body: `Your EcoSphere ID is ${memberId}. Scan your first item to earn 10 points.` });
  await audit(created.user.id, "SIGNUP", d.role);
  if (needsApproval) {
    const student = d.role === "STUDENT";
    let approvers = db.from("profiles").select("id").eq("active", true);
    approvers = PLATFORM_APPROVED.includes(d.role) ? approvers.eq("role", "SUPER_ADMIN")
      : student ? approvers.eq("schoolId", d.schoolId ?? "").or(`role.eq.SCHOOL_ADMIN,and(role.eq.TEACHER,grade.eq."${(d.grade ?? "").replace(/["\\]/g, "")}")`)
      : approvers.eq("role", "SCHOOL_ADMIN").eq("schoolId", d.schoolId ?? "");
    const { data: list } = await approvers;
    await db.from("notifications").insert((list ?? []).map((a) => ({ userId: a.id, kind: "ANNOUNCEMENT" as const,
      title: student ? "New student to approve" : "New staff account to approve",
      body: student ? `${d.name} (${memberId}, ${d.grade}) wants to join. Approve them in My Class or School → Students if they're really yours.`
        : `${d.name} (${memberId}) signed up as ${d.role.replace("_", " ").toLowerCase()}. Enable them in Manage Staff / Manage Users.` })));
    const by = PLATFORM_APPROVED.includes(d.role) ? "the EcoSphere team" : student ? "your teacher or school" : "your school admin";
    return { ok: `Account created (ID ${memberId}). You can log in once ${by} approves it.` };
  }
  if (d.role === "PARENT" && d.childEmail) await requestParentLink(created.user.id, memberId, d.childEmail);
  await setRemember(true);
  await (await createClient()).auth.signInWithPassword({ email: d.email, password: d.password });
  redirect("/home");
}

export async function logout() {
  await (await createClient()).auth.signOut();
  redirect("/");
}

export async function saveScan(input: unknown): Promise<FormState & { points?: number }> {
  const user = await requireUser();
  const parsed = scanSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid scan." };
  const { label, wasteType, confidence, weightKg, feedback, correction } = parsed.data;
  const sb = await createClient();
  const { data: points, error } = await sb.rpc("log_scan", { p_label: label, p_type: wasteType, p_confidence: confidence, p_weight: weightKg });
  if (error) return { error: error.message.includes("limit") ? "Scan limit reached for this hour. Take a break! 🌿" : "Could not save the scan." };
  // Best effort: a failed feedback write must never cost the user their scan.
  if (feedback) await sb.rpc("log_scan_feedback", { p_embedding: feedback.embedding, p_predicted: feedback.predicted, p_chosen: wasteType, p_confidence: confidence });
  if (correction) await sb.rpc("log_scan_correction", { p_ai_label: correction.aiLabel, p_ai_type: correction.aiType, p_item: label, p_type: wasteType });
  await syncBadges(user.id);
  revalidatePath("/", "layout");
  return { ok: "Saved", points: points as number };
}

export async function redeem(listingId: string): Promise<FormState> {
  const user = await requireUser();
  const { data, error } = await (await createClient()).rpc("redeem", { p_listing: String(listingId) });
  if (error) return { error: ["No longer available.", "That's your own listing.", "Not enough EcoCreds."].find((m) => error.message.includes(m)) ?? "Could not complete that. Try again." };
  await syncBadges(user.id);
  revalidatePath("/", "layout");
  return { ok: data as string };
}

export async function joinChallenge(challengeId: string) {
  const user = await requireUser();
  const { data: challenge } = await (await createClient()).from("challenges").select("id, endsAt").eq("id", String(challengeId)).maybeSingle();
  if (!challenge || new Date(challenge.endsAt) < new Date()) return;
  // Server-side insert: joinedAt is always "now", so past scans can't count toward a challenge.
  await admin().from("challenge_joins").upsert({ userId: user.id, challengeId: challenge.id }, { ignoreDuplicates: true });
  revalidatePath("/rewards");
}

export async function claimChallenge(challengeId: string) {
  const user = await requireUser();
  await (await createClient()).rpc("claim_challenge", { p_challenge: String(challengeId) });
  await syncBadges(user.id);
  revalidatePath("/", "layout");
}

export async function setAvatar(avatar: string) {
  const user = await requireUser();
  if (!AVATAR_RE.test(String(avatar))) return;
  await admin().from("profiles").update({ avatar }).eq("id", user.id);
  revalidatePath("/", "layout");
}

export async function toggleUserActive(userId: string) {
  const me = await requireUser(["SUPER_ADMIN"]);
  const db = admin();
  const { data: target } = await db.from("profiles").select("id, role, active, email").eq("id", String(userId)).maybeSingle();
  if (!target || target.id === me.id || target.role === "SUPER_ADMIN") return;
  await setActive(target.id, !target.active);
  await audit(me.id, target.active ? "USER_DISABLED" : "USER_ENABLED", target.email);
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${target.id}`);
}

// Disabling also bans the Supabase login, so an existing session can't refresh.
async function setActive(id: string, active: boolean) {
  const db = admin();
  await db.from("profiles").update({ active }).eq("id", id);
  await db.auth.admin.updateUserById(id, { ban_duration: active ? "none" : BAN_FOREVER });
}

export async function broadcast(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser(["SUPER_ADMIN", "SCHOOL_ADMIN"]);
  const title = String(fd.get("title") ?? "").trim().slice(0, 80);
  const body = String(fd.get("body") ?? "").trim().slice(0, 280);
  const kind = String(fd.get("kind") ?? "ANNOUNCEMENT") as NoticeKind;
  if (!title || !body || !["ANNOUNCEMENT", "CHALLENGE", "PICKUP", "EVENT"].includes(kind)) return { error: "Fill in title and message." };
  if (me.role === "SUPER_ADMIN") await admin().from("notifications").insert({ title, body, kind });
  else await notifySchool(me.schoolId!, { title, body, kind });
  await audit(me.id, "BROADCAST", title);
  revalidatePath("/notifications");
  return { ok: "Sent!" };
}

export async function linkChild(_: FormState, fd: FormData): Promise<FormState> {
  const parent = await requireUser(["PARENT"]);
  const email = String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 120);
  if (!email.includes("@")) return { error: "Enter your child's EcoSphere email." };
  if (!(await allow(`link:${parent.id}`, 5, 60 * 24))) return { error: "Too many link requests today." };
  await requestParentLink(parent.id, parent.memberId, email);
  await audit(parent.id, "LINK_CHILD_REQUEST");
  return { ok: LINK_SENT };
}

// Sends Supabase's password-reset email. Same answer whether or not the account exists.
export async function requestReset(_: FormState, fd: FormData): Promise<FormState> {
  const id = String(fd.get("email") ?? "").trim().slice(0, 120);
  const key = id.includes("@") ? id.toLowerCase() : id.toUpperCase();
  const generic = { ok: "If that account exists, we've emailed a link to reset your password. Check your inbox (and spam)." };
  if (key.length < 3) return { error: "Enter your email or ID." };
  const db = admin();
    // Per IP+account so a stranger can't use up someone else's resets; the per-account cap only stops email floods.
  const ip = await clientIp();
  if (!(await allow(`reset-ip:${ip}`, 10, 60)) || !(await allow(`reset:${ip}:${key}`, 3, 60)) || !(await allow(`reset:${key}`, 10, 60))) return generic;
  const { data: user } = await db.from("profiles").select("email").eq(key.includes("@") ? "email" : "memberId", key).maybeSingle();
  if (user) await (await createClient()).auth.resetPasswordForEmail(user.email, { redirectTo: `${await siteUrl()}/auth/callback?next=/auth/reset` });
  return generic;
}

// Admin fallback when a user has no access to their email: set a temporary password.
export async function resetPassword(userId: string): Promise<FormState> {
  const me = await requireUser(["SUPER_ADMIN", "SCHOOL_ADMIN"]);
  const db = admin();
  const { data: target } = await db.from("profiles").select("id, name, role, memberId, schoolId").eq("id", String(userId)).maybeSingle();
  if (!target || target.role === "SUPER_ADMIN") return { error: "Not allowed." };
  if (me.role === "SCHOOL_ADMIN") {
    const { data: kids } = await db.from("profiles").select("id").eq("parentId", target.id).eq("schoolId", me.schoolId ?? "");
    const inSchool = target.schoolId === me.schoolId || (kids?.length ?? 0) > 0;
    if (!me.schoolId || !inSchool || target.role === "SCHOOL_ADMIN") return { error: "Not allowed." };
  }
  const temp = randomBytes(6).toString("base64url");
  const { error } = await db.auth.admin.updateUserById(target.id, { password: temp });
  if (error) return { error: "Could not reset the password." };
  await audit(me.id, "PASSWORD_RESET", target.memberId);
  return { ok: `Temporary password for ${target.name}: ${temp}  (share it privately; they should change it in Settings)` };
}

export async function updateSettings(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = String(fd.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 60) return { error: "Name must be 2–60 characters." };
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  if (next) {
    if (next.length < 8 || next.length > 200) return { error: "New password must be at least 8 characters." };
    if (!(await verifyPassword(user.email, current))) return { error: "Current password is wrong." };
    const { error } = await admin().auth.admin.updateUserById(user.id, { password: next });
    if (error) return { error: "Could not change the password." };
  }
  // Students can't rename themselves: a name is shown to classmates and was checked when the school approved them.
  if (user.role !== "STUDENT") await admin().from("profiles").update({ name }).eq("id", user.id);
  await audit(user.id, next ? "PASSWORD_CHANGED" : "PROFILE_UPDATED");
  revalidatePath("/", "layout");
  return { ok: next ? "Saved. Password changed." : "Saved." };
}

export async function toggleStaffActive(userId: string) {
  const me = await requireUser(["SCHOOL_ADMIN"]);
  const { data: target } = await admin().from("profiles").select("id, role, active, schoolId, memberId").eq("id", String(userId)).maybeSingle();
  if (!target || !me.schoolId || target.schoolId !== me.schoolId || !["TEACHER", "HEALTH_MONITOR"].includes(target.role)) return;
  await setActive(target.id, !target.active);
  await audit(me.id, target.active ? "USER_DISABLED" : "USER_ENABLED", target.memberId);
  revalidatePath("/school/staff");
}

export async function setSignupsOpen(open: boolean) {
  const me = await requireUser(["SUPER_ADMIN"]);
  await admin().from("settings").upsert({ key: "signupsOpen", value: String(open) });
  await audit(me.id, "SETTING_CHANGED", `signupsOpen=${open}`);
  revalidatePath("/admin/system");
}

// After the reset-email link signs the user in (auth/callback), they choose a new password here.
export async function setNewPassword(_: FormState, fd: FormData): Promise<FormState> {
  const password = String(fd.get("password") ?? "");
  if (password.length < 8 || password.length > 200) return { error: "Password must be at least 8 characters." };
  // Only right after following a reset email (auth/callback sets this short-lived cookie).
  if ((await cookies()).get(RECOVERY_COOKIE)?.value !== "1") return { error: "This reset link has expired. Request a new one." };
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { error: "This reset link has expired. Request a new one." };
  const { error } = await sb.auth.updateUser({ password });
  if (error) return { error: "Could not save the password. Try a different one." };
  (await cookies()).delete(RECOVERY_COOKIE);
  await audit(user.id, "PASSWORD_RESET_EMAIL");
  redirect("/home");
}

// Students can only decline a parent request; the school admin confirms real ones (approveParentLink).
export async function answerParentRequest() {
  const user = await requireUser(["STUDENT"]);
  await (await createClient()).rpc("answer_parent_request", { p_accept: false });
  await audit(user.id, "PARENT_LINK_DECLINED");
  revalidatePath("/settings");
}

// School admin confirms or rejects a pending parent link for one of their students.
// Bound to the parent shown on screen: if the pending request changed meanwhile, nothing happens.
export async function approveParentLink(childId: string, parentId: string, accept: boolean) {
  const me = await requireUser(["SCHOOL_ADMIN"]);
  const db = admin();
  const { data: child } = await db.from("profiles").select("id, schoolId, pendingParentId, memberId").eq("id", String(childId)).eq("role", "STUDENT").maybeSingle();
  if (!child || child.pendingParentId !== String(parentId) || !me.schoolId || child.schoolId !== me.schoolId) return;
  const { data: parent } = await db.from("profiles").select("role, active, memberId").eq("id", child.pendingParentId).maybeSingle();
  if (accept && (parent?.role !== "PARENT" || !parent.active)) return;
  const { data: changed } = await db.from("profiles").update({ parentId: accept ? child.pendingParentId : null, pendingParentId: null })
    .eq("id", child.id).eq("pendingParentId", child.pendingParentId).select("id");
  if (!changed?.length) return;
  await db.from("notifications").insert({ userId: child.pendingParentId, kind: "ANNOUNCEMENT", title: accept ? "Parent link confirmed" : "Parent link not confirmed",
    body: accept ? "The school confirmed you as a parent. Open Child to see their progress." : "The school could not confirm this link. Contact the school office." });
  // Actor's member ID in the detail too: it survives even if the actor's account is later deleted.
  await audit(me.id, accept ? "PARENT_LINK_APPROVED" : "PARENT_LINK_REJECTED", `${child.memberId} parent=${parent?.memberId} by=${me.memberId}`);
  revalidatePath("/school/students");
}

// Teacher (own class) or school admin approves a student who signed up. The approver confirms the school
// holds the parent/guardian consent it needs for this child (school-authorised consent, COPPA/DPDP).
export async function approveStudent(userId: string, fd: FormData) {
  const me = await requireUser(["TEACHER", "SCHOOL_ADMIN"]);
  if (fd.get("consent") !== "on") return;
  const s = await pendingStudentFor(me, userId);
  if (!s) return;
  await admin().from("profiles").update({ pendingApproval: false }).eq("id", s.id);
  await setActive(s.id, true);
  await audit(me.id, "STUDENT_APPROVED", `${s.memberId} consent=school by=${me.memberId}`);
  revalidatePath("/teacher");
  revalidatePath("/school/students");
}

// A student still waiting for approval (not a suspended one) in the approver's school, and class for teachers.
async function pendingStudentFor(me: { schoolId: string | null; role: string; grade: string | null }, userId: string) {
  const { data: s } = await admin().from("profiles").select("id, role, active, pendingApproval, schoolId, grade, memberId").eq("id", String(userId)).maybeSingle();
  if (!s || s.role !== "STUDENT" || s.active || !s.pendingApproval || !me.schoolId || s.schoolId !== me.schoolId) return null;
  if (me.role === "TEACHER" && s.grade !== me.grade) return null;
  return s;
}

// Reject = remove the sign-up entirely (nothing was ever visible to anyone).
export async function rejectStudent(userId: string) {
  const me = await requireUser(["TEACHER", "SCHOOL_ADMIN"]);
  const s = await pendingStudentFor(me, userId);
  if (!s) return;
  const { error } = await admin().auth.admin.deleteUser(s.id);
  if (!error) await audit(me.id, "STUDENT_REJECTED", `${s.memberId} by=${me.memberId}`);
  revalidatePath("/teacher");
  revalidatePath("/school/students");
}
