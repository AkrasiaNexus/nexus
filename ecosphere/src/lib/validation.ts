import { randomInt } from "crypto";
import { z } from "zod";
import { WASTE_TYPES } from "./waste";

export const PUBLIC_ROLES = ["STUDENT", "PARENT", "EMPLOYEE", "TEACHER", "HEALTH_MONITOR", "SCHOOL_ADMIN", "COMMUNITY", "COMMUNITY_ADMIN"] as const;
export const COMMUNITY_ROLES = ["COMMUNITY", "COMMUNITY_ADMIN"];
export const SCHOOL_ROLES = ["STUDENT", "TEACHER", "HEALTH_MONITOR", "SCHOOL_ADMIN"];
export const CLASS_ROLES = ["STUDENT", "TEACHER", "HEALTH_MONITOR"];

const ID_PREFIX: Record<string, string> = { STUDENT: "STU", PARENT: "PAR", EMPLOYEE: "EMP", TEACHER: "STF", HEALTH_MONITOR: "HLT", SCHOOL_ADMIN: "ADM", COMMUNITY: "COM", COMMUNITY_ADMIN: "CAD", SUPER_ADMIN: "SUP" };
export const memberIdFor = (role: string) => `${ID_PREFIX[role]}-${randomInt(100000, 999999)}`;

const email = z.string().trim().toLowerCase().email().max(120);

// Log in with email or member ID (e.g. STU-123456).
// Whole years old on `today` (dates as YYYY-MM-DD). NaN for an invalid date.
export function ageOn(birthDate: string, today = new Date()) {
  const b = new Date(`${birthDate}T00:00:00Z`);
  if (Number.isNaN(b.getTime()) || b.toISOString().slice(0, 10) !== birthDate) return NaN;
  const [y, m, d] = [today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()];
  return y - b.getUTCFullYear() - (m < b.getUTCMonth() || (m === b.getUTCMonth() && d < b.getUTCDate()) ? 1 : 0);
}

export const loginSchema = z.object({ email: z.string().trim().min(3).max(120).transform((v) => (v.includes("@") ? v.toLowerCase() : v.toUpperCase())), password: z.string().min(1).max(200) });

export const signupSchema = z
  .object({
    role: z.enum(PUBLIC_ROLES),
    name: z.string().trim().min(2).max(60),
    email,
    password: z.string().min(8, "Password must be at least 8 characters").max(200),
    schoolId: z.string().max(40).optional(),
    grade: z.string().trim().max(20).optional(),
    department: z.string().trim().max(60).optional(),
    community: z.string().trim().max(60).optional(),
    communityId: z.string().uuid().optional(),
    childEmail: z.string().trim().toLowerCase().email().max(120).optional().or(z.literal("")),
    adminCode: z.string().max(60).optional(),
    birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please enter your date of birth"),
  })
  .refine((d) => { const a = ageOn(d.birthDate); return a >= 5 && a <= 120; }, { message: "Please enter your real date of birth", path: ["birthDate"] })
  // Under-18s are children in law (India DPDP; COPPA under 13): they join only through their school, which approves them.
  .refine((d) => ageOn(d.birthDate) >= 18 || d.role === "STUDENT", { message: "Under 18? Join as a Student so your school can set you up.", path: ["role"] })
  .refine((d) => !SCHOOL_ROLES.includes(d.role) || !!d.schoolId, { message: "Please choose a school", path: ["schoolId"] })
  .refine((d) => !CLASS_ROLES.includes(d.role) || !!d.grade, { message: "Please enter your class", path: ["grade"] })
  .refine((d) => !COMMUNITY_ROLES.includes(d.role) || !!d.communityId, { message: "Please choose your community", path: ["communityId"] });

export const scanSchema = z.object({
  label: z.string().trim().min(1).max(80),
  wasteType: z.enum(WASTE_TYPES),
  confidence: z.coerce.number().min(0).max(1),
  weightKg: z.coerce.number().positive().max(50),
  // Learning loop (optional): the photo's CLIP fingerprint and the model's own guess, never the photo itself.
  feedback: z.object({
    embedding: z.array(z.number().finite().min(-1).max(1)).length(512)
      .refine((v) => Math.abs(Math.hypot(...v) - 1) < 0.01, "fingerprint must be unit length"),
    predicted: z.enum(WASTE_TYPES),
  }).optional(),
  // Set when the user said the AI got the item wrong: the AI's original guess (label is then the user's own name for it).
  correction: z.object({ aiLabel: z.string().trim().min(1).max(80), aiType: z.enum(WASTE_TYPES) }).optional(),
});

export const MAX_SCANS_PER_HOUR = 60;
export const MAX_LOGIN_FAILS = 5;

const text = (max: number) => z.string().trim().min(1).max(max);

export const listingSchema = z.object({
  kind: z.enum(["SELL", "DONATE", "EXCHANGE"]),
  title: text(60),
  description: text(200),
  category: z.enum(["Reuse", "Donate", "Others"]),
  emoji: z.enum(["📦", "📚", "👕", "🧸", "🪑", "🚲", "🔌", "🪴", "🎒", "🍳"]),
  pricePoints: z.coerce.number().int().min(0).max(1000).default(0),
  condition: z.enum(["NEW", "LIKE_NEW", "GOOD", "FAIR"]).default("GOOD"),
});

export const reportSchema = z.object({ reason: z.string().trim().min(3, "Tell us what's wrong (3+ characters).").max(280) });

export const taskSchema = z.object({
  title: text(80),
  description: text(280),
  points: z.coerce.number().int().min(0).max(200),
  dueAt: z.coerce.date(),
});

export const healthSchema = z.object({
  className: text(20),
  airQuality: z.enum(["GOOD", "MODERATE", "POOR"]),
  temperatureC: z.coerce.number().min(-10).max(60),
  hygiene: z.coerce.number().int().min(1).max(5),
  cleaning: z.enum(["CLEAN", "IN_PROGRESS", "NEEDS_CLEANING"]),
  wasteLevel: z.enum(["LOW", "MEDIUM", "FULL"]),
  present: z.coerce.number().int().min(0).max(500),
  total: z.coerce.number().int().min(1).max(500),
  incident: z.string().trim().max(280).default(""),
}).refine((d) => d.present <= d.total, { message: "Present can't exceed total", path: ["present"] });

export const classChallengeSchema = z.object({
  title: text(80),
  description: text(280),
  wasteType: z.enum(WASTE_TYPES),
  targetKg: z.coerce.number().min(0.1).max(100),
  rewardPoints: z.coerce.number().int().min(0).max(200),
  endsAt: z.coerce.date(),
});

export const noticeSchema = z.object({ title: text(80), body: text(280) });

export const eventSchema = z.object({
  kind: z.enum(["EVENT", "WORKSHOP", "CAMPAIGN", "PROGRAM"]),
  title: text(80),
  description: text(280),
  location: text(80),
  startsAt: z.coerce.date(),
});

// ── Admin forms ──
const optId = z.preprocess((v) => (v === "" ? undefined : v), z.string().uuid().optional());
export const adminUserSchema = z.object({
  role: z.enum(PUBLIC_ROLES), // SUPER_ADMIN can't be granted from the UI
  schoolId: optId,
  communityId: optId,
  grade: z.string().trim().max(30).optional(),
  department: z.string().trim().max(60).optional(),
})
  .refine((d) => !SCHOOL_ROLES.includes(d.role) || !!d.schoolId, { message: "This role needs a school." })
  .refine((d) => !CLASS_ROLES.includes(d.role) || !!d.grade, { message: "This role needs a class." })
  .refine((d) => !COMMUNITY_ROLES.includes(d.role) || !!d.communityId, { message: "This role needs a community." });

export const adjustSchema = z.object({
  delta: z.coerce.number().int().refine((n) => n !== 0 && Math.abs(n) <= 10000, "Enter a non-zero amount up to 10,000."),
  reason: z.string().trim().min(3, "Give a reason.").max(120),
});
export const schoolSchema = z.object({ name: z.string().trim().min(2).max(80), city: z.string().trim().min(2).max(60) });
export const communitySchema = z.object({ name: z.string().trim().min(2).max(80), city: z.string().trim().max(60).default(""), description: z.string().trim().max(200).default("") });
export const moderationSchema = z.object({ note: z.string().trim().max(200).default("") });
