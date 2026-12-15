import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient as createStatelessClient } from "@supabase/supabase-js";
import { admin } from "./supabase/admin";
import { createClient } from "./supabase/server";
import type { Profile, Role } from "./types";

export type CurrentUser = Profile & { school: { name: string } | null };

// undefined = no session; null = signed in to Supabase but no active EcoSphere profile.
// cache(): layout + page share one lookup per request instead of two round-trips each.
const loadUser = cache(async (): Promise<CurrentUser | null | undefined> => {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return undefined;
  const { data } = await sb.from("profiles").select("*, school:schools(name)").eq("id", user.id).maybeSingle();
  return data?.active ? (data as CurrentUser) : null;
});

export async function currentUser() {
  return (await loadUser()) ?? null;
}

// Admins must use an authenticator app. The database enforces the same rule (mfa_satisfied, migration 0015).
// shortcut: 2FA switched off for the demo (no phone); restore ["SUPER_ADMIN", "SCHOOL_ADMIN", "COMMUNITY_ADMIN"] and undo migration 0017 before go-live.
export const MFA_ROLES: Role[] = [];
// Leaders who can publish challenges from the Challenges tab (each to their own school, class, community or everyone).
export const CHALLENGE_CREATORS: Role[] = ["SUPER_ADMIN", "SCHOOL_ADMIN", "COMMUNITY_ADMIN", "TEACHER"];
export const SHEET_IMPORTERS: Role[] = CHALLENGE_CREATORS; // weekly spreadsheet imports (matches log_sheet in SQL)

// True once this session passed the second factor (aal2). Reads the session token locally, no network call.
export const hasMfaSession = cache(async () => {
  const { data } = await (await createClient()).auth.mfa.getAuthenticatorAssuranceLevel();
  return data?.currentLevel === "aal2";
});

export async function requireUser(roles?: Role[]) {
  const user = await loadUser();
  // A disabled/deleted profile with a live Supabase session must be signed out, or middleware would bounce it back here.
  if (user === null) redirect("/auth/signout");
  if (!user) redirect("/login");
  if (MFA_ROLES.includes(user.role) && !(await hasMfaSession())) redirect("/mfa");
  if (roles && !roles.includes(user.role)) redirect("/home");
  return user;
}

// Fixed-window rate limit backed by the database (works across server instances). True = allowed.
// record=false only checks; pair it with a recording call on failure (login lockout counts failures only).
export async function allow(key: string, max: number, windowMinutes: number, record = true) {
  const { data, error } = await admin().rpc("hit_rate_limit", { p_key: key, p_max: max, p_window: `${windowMinutes} minutes`, p_record: record });
  // Fails closed (blocks) when the limiter can't be reached; say why, or a bad key just looks like "too many attempts".
  if (error) console.error(`Rate limiter unavailable (check SUPABASE_SECRET_KEY / NEXT_PUBLIC_SUPABASE_URL): ${error.message}`);
  return !error && data === true;
}

// Caller's IP from headers the host sets itself (Vercel / nginx), before the client-appendable x-forwarded-for.
// IPv6 is cut to its /64: one machine usually owns a whole /64, so per-address limits would be trivial to dodge.
export async function clientIp() {
  const h = await headers();
  const ip = (h.get("x-vercel-forwarded-for") ?? h.get("x-real-ip") ?? h.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  return ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
}

export async function audit(actorId: string | null, action: string, detail = "") {
  await admin().from("audit_logs").insert({ actorId, action, detail });
}

// Checks a password without touching the browser session (used before sensitive changes).
export async function verifyPassword(email: string, password: string) {
  const sb = createStatelessClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await sb.auth.signInWithPassword({ email, password });
  return !error;
}
