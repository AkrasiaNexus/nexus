"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { MFA_ROLES, allow, audit, currentUser, requireUser } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "./actions";

const CODE_RE = /^\d{6}$/;

async function mfaContext() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (!MFA_ROLES.includes(user.role)) redirect("/home");
  const sb = await createClient();
  const { data } = await sb.auth.mfa.listFactors();
  const totp = data?.all.filter((f) => f.factor_type === "totp") ?? [];
  return { user, sb, verified: totp.find((f) => f.status === "verified"), unverified: totp.filter((f) => f.status !== "verified") };
}

// First-time setup only. Once an authenticator is verified, adding another needs a super admin reset,
// so someone holding just the password can never attach their own phone.
export async function startMfaEnroll(): Promise<{ factorId: string; qr: string; secret: string } | { error: string }> {
  const { sb, verified, unverified } = await mfaContext();
  if (verified) return { error: "Two-step sign-in is already set up." };
  await Promise.all(unverified.map((f) => sb.auth.mfa.unenroll({ factorId: f.id }))); // stale half-finished setups
  const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: `EcoSphere ${Date.now()}` });
  if (error || !data) return { error: "Could not start setup. Try again." };
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

export async function verifyMfa(_: FormState, fd: FormData): Promise<FormState> {
  const { user, sb, verified, unverified } = await mfaContext();
  const code = String(fd.get("code") ?? "").replace(/\s/g, "");
  if (!CODE_RE.test(code)) return { error: "Enter the 6-digit code from your authenticator app." };
  if (!(await allow(`mfa:${user.id}`, 5, 15))) return { error: "Too many attempts. Try again in 15 minutes." };
  const factorId = verified?.id ?? unverified.find((f) => f.id === String(fd.get("factorId")))?.id;
  if (!factorId) return { error: "Start the setup again." };
  const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) return { error: "That code didn't work. Check your phone's time and try the newest code." };
  await audit(user.id, verified ? "MFA_VERIFIED" : "MFA_ENROLLED", user.memberId);
  // Whoever enrols first owns the account, so a new authenticator is never silent: super admins are told.
  if (!verified) {
    const { data: supers } = await admin().from("profiles").select("id").eq("role", "SUPER_ADMIN").eq("active", true).neq("id", user.id);
    if (supers?.length) await admin().from("notifications").insert(supers.map((s) => ({ userId: s.id, kind: "ANNOUNCEMENT",
      title: "Admin set up two-step sign-in", body: `${user.name} (${user.memberId}) added an authenticator. If that wasn't them, reset their 2FA and suspend the account.` })));
  }
  redirect("/home");
}

// Lost phone: a super admin clears another admin's authenticator so they can set up a new one at next sign-in.
// Super admins can't be reset here (they reset each other in the Supabase dashboard).
export async function resetMfa(userId: string) {
  const me = await requireUser(["SUPER_ADMIN"]);
  const db = admin();
  const { data: target } = await db.from("profiles").select("id, role, memberId").eq("id", String(userId)).maybeSingle();
  if (!target || target.id === me.id || target.role === "SUPER_ADMIN") return;
  const { data } = await db.auth.admin.mfa.listFactors({ userId: target.id });
  await Promise.all((data?.factors ?? []).map((f) => db.auth.admin.mfa.deleteFactor({ id: f.id, userId: target.id })));
  await audit(me.id, "MFA_RESET", `${target.memberId} by=${me.memberId}`);
  revalidatePath(`/admin/users/${target.id}`);
}
