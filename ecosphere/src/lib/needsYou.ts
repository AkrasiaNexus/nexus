import "server-only";
import { admin } from "./supabase/admin";
import { createClient } from "./supabase/server";
import { PAPER_DROP_OFF, placeLink } from "./partners";
import type { HealthReport, Profile } from "./types";

// "Needs you" panel: per-role to-dos built from live data, shown on the dashboard and /needs-you.
export type Tone = "leaf" | "gold" | "red" | "blue" | "violet";
export type NeedItem = { tone: Tone; title: string; sub: string; pct?: number; href?: string; cta?: string };
export type NeedsPanel = { items: NeedItem[]; listTitle: string; list: [string, string][]; actions: { href: string; label: string }[] };

const DAILY_SCANS = 5;
const DAY = 86_400_000;
const STAFF = ["TEACHER", "SCHOOL_ADMIN", "HEALTH_MONITOR", "COMMUNITY_ADMIN"];
type Sb = Awaited<ReturnType<typeof createClient>>;
type User = Profile & { school?: { name: string } | null };

const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.toISOString(); };
const pct = (v: number, of: number) => Math.min(100, Math.round((v / (of || 1)) * 100));
const kg = (n: number) => `${Math.round(n * 10) / 10} kg`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" });
const top3 = (rows: { name: string; points: number | null }[]): [string, string][] => rows.slice(0, 3).map((r) => [r.name, `${r.points ?? 0} EC`]);
const sumBy = (rows: { key: string | null; points: number | null }[]): [string, string][] =>
  Object.entries(rows.reduce<Record<string, number>>((a, r) => (r.key ? { ...a, [r.key]: (a[r.key] ?? 0) + (r.points ?? 0) } : a), {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => [k, `${v} EC`]);

function healthItem(r: HealthReport | null, cls: string): NeedItem {
  if (!r || r.createdAt < today()) return { tone: "red", title: `No health report today · ${cls}`, sub: "Daily class check not filed yet", href: "/health", cta: "View" };
  const issues = [r.wasteLevel === "FULL" && "bins full", r.cleaning === "NEEDS_CLEANING" && "needs cleaning", r.airQuality === "POOR" && "poor air", r.incident].filter(Boolean);
  return issues.length
    ? { tone: "red", title: `Health alert · ${cls}`, sub: issues.join(" · "), href: "/health", cta: "View" }
    : { tone: "leaf", title: `${cls} is all clear`, sub: `${r.present} of ${r.total} present · ${r.temperatureC}°C`, href: "/health" };
}

// The user's open challenge with progress, else the next one to join.
async function challengeItem(sb: Sb, user: User): Promise<NeedItem | null> {
  const { data: join } = await sb.from("challenge_joins").select("joinedAt, challenge:challenges(title, wasteType, targetKg, endsAt)")
    .eq("userId", user.id).eq("completed", false).order("joinedAt", { ascending: false }).limit(1).maybeSingle();
  const c = Array.isArray(join?.challenge) ? join.challenge[0] : join?.challenge;
  if (join && c && c.endsAt > new Date().toISOString()) {
    const { data } = await sb.from("scans").select("weightKg").eq("userId", user.id).eq("wasteType", c.wasteType).gte("createdAt", join.joinedAt);
    const done = (data ?? []).reduce((t, s) => t + s.weightKg, 0);
    return { tone: "blue", title: c.title, sub: `You: ${kg(done)} of ${kg(c.targetKg)} · ends ${day(c.endsAt)}`, pct: pct(done, c.targetKg), href: "/challenges" };
  }
  const { data: next } = await sb.from("challenges").select("title, endsAt").gte("endsAt", new Date().toISOString()).order("endsAt").limit(1).maybeSingle();
  return next ? { tone: "blue", title: next.title, sub: `Open challenge · ends ${day(next.endsAt)}`, href: "/challenges", cta: "Join" } : null;
}

async function latestHealth(sb: Sb, schoolId: string | null, cls?: string | null) {
  let q = sb.from("health_reports").select("*").eq("schoolId", schoolId ?? "");
  if (cls) q = q.eq("className", cls);
  return (await q.order("createdAt", { ascending: false }).limit(1).maybeSingle()).data as HealthReport | null;
}

async function student(sb: Sb, u: User): Promise<NeedsPanel> {
  const [scans, tasks, dones, board, challenge] = await Promise.all([
    sb.from("scans").select("id", { count: "exact", head: true }).eq("userId", u.id).gte("createdAt", today()),
    sb.from("tasks").select("id, title, dueAt, creatorId").eq("schoolId", u.schoolId ?? "").eq("className", u.grade ?? "").gte("dueAt", new Date().toISOString()).order("dueAt").limit(10),
    sb.from("task_dones").select("taskId").eq("userId", u.id),
    sb.from("public_profiles").select("id, name, points").eq("role", "STUDENT").eq("schoolId", u.schoolId ?? "").eq("grade", u.grade ?? "").order("points", { ascending: false }).limit(3),
    challengeItem(sb, u),
  ]);
  const n = scans.count ?? 0;
  const done = new Set((dones.data ?? []).map((d) => d.taskId));
  const task = (tasks.data ?? []).find((t) => !done.has(t.id));
  return {
    items: [
      n >= DAILY_SCANS
        ? { tone: "leaf", title: "Daily scans done", sub: `${n} items scanned today · nice work`, pct: 100 }
        : { tone: "leaf", title: `Scan ${DAILY_SCANS - n} more item${DAILY_SCANS - n === 1 ? "" : "s"} today`, sub: `${n} of ${DAILY_SCANS} done`, pct: pct(n, DAILY_SCANS), href: "/scan", cta: "Scan" },
      ...(task ? [{ tone: "gold" as const, title: `Task: ${task.title}`, sub: `Due ${day(task.dueAt)}`, href: "/tasks", cta: "Open" }] : []),
      ...(challenge ? [challenge] : []),
    ],
    listTitle: `Leaderboard · ${u.grade ?? "class"}`,
    list: (board.data ?? []).map((r) => [r.id === u.id ? "You" : r.name, `${r.points ?? 0} EC`]),
    actions: [{ href: "/scan", label: "Scan an item" }, { href: "/challenges", label: "Join a challenge" }, { href: "/marketplace", label: "Post to marketplace" }, { href: "/rewards", label: "Redeem rewards" }],
  };
}

async function parent(sb: Sb, u: User): Promise<NeedsPanel> {
  const { data: kids } = await sb.from("profiles").select("id, name, grade, schoolId").eq("parentId", u.id);
  const kid = kids?.[0];
  const [week, health, news] = await Promise.all([
    kid ? sb.from("scans").select("weightKg, points").eq("userId", kid.id).gte("createdAt", new Date(Date.now() - 7 * DAY).toISOString()) : null,
    kid ? latestHealth(sb, kid.schoolId, kid.grade) : null,
    sb.from("notifications").select("title, createdAt").eq("kind", "ANNOUNCEMENT").or(`userId.eq.${u.id},userId.is.null`).order("createdAt", { ascending: false }).limit(3),
  ]);
  const w = week?.data ?? [];
  const first = kid?.name.split(" ")[0];
  return {
    items: kid
      ? [
          health && healthItem(health, kid.grade ?? "class"),
          { tone: "leaf" as const, title: `${first}'s week`, sub: `${w.length} items · ${kg(w.reduce((t, s) => t + s.weightKg, 0))} · ${w.reduce((t, s) => t + s.points, 0)} EC`, href: "/child", cta: "View" },
        ].filter((x): x is NeedItem => !!x)
      : [{ tone: "gold", title: "Link your child", sub: "Add your child from your profile to follow their progress", href: "/profile", cta: "Link" }],
    listTitle: "Messages from school",
    list: (news.data ?? []).map((n) => [n.title, day(n.createdAt)]),
    actions: [{ href: "/child", label: "Child progress" }, { href: "/events", label: "Events" }, { href: "/health", label: "Health & safety" }, { href: "/guide", label: "Recycling guide" }],
  };
}

async function teacher(sb: Sb, u: User): Promise<NeedsPanel> {
  const [toApprove, pending, health, board] = await Promise.all([
    sb.from("task_dones").select("taskId, task:tasks!inner(creatorId)", { count: "exact", head: true }).eq("approved", false).eq("task.creatorId", u.id),
    admin().from("profiles").select("id", { count: "exact", head: true }).eq("schoolId", u.schoolId ?? "").eq("grade", u.grade ?? "").eq("role", "STUDENT").eq("pendingApproval", true),
    latestHealth(sb, u.schoolId, u.grade),
    sb.from("public_profiles").select("name, points").eq("role", "STUDENT").eq("schoolId", u.schoolId ?? "").eq("grade", u.grade ?? "").order("points", { ascending: false }).limit(3),
  ]);
  return {
    items: [
      { tone: "gold", title: "Tasks to approve", sub: toApprove.count ? `${toApprove.count} marked done by students` : "All caught up", href: "/teacher", cta: toApprove.count ? "Review" : undefined },
      healthItem(health, u.grade ?? "class"),
      ...(pending.count ? [{ tone: "violet" as const, title: "New students to approve", sub: `${pending.count} waiting to join ${u.grade}`, href: "/teacher", cta: "Review" }] : []),
    ],
    listTitle: "Top students",
    list: top3(board.data ?? []),
    actions: [{ href: "/teacher", label: "Assign task" }, { href: "/challenges", label: "Create challenge" }, { href: "/teacher", label: "Announce to class" }, { href: "/api/export?type=scans", label: "Export CSV" }],
  };
}

async function healthMonitor(sb: Sb, u: User): Promise<NeedsPanel> {
  const { data } = await sb.from("health_reports").select("*").eq("schoolId", u.schoolId ?? "").eq("className", u.grade ?? "").order("createdAt", { ascending: false }).limit(10);
  const reports = (data ?? []) as HealthReport[];
  const r = reports[0] ?? null;
  const filedToday = !!r && r.createdAt >= today();
  return {
    items: [
      filedToday ? healthItem(r, u.grade ?? "class") : { tone: "red", title: "Today's report not filed", sub: `${u.grade ?? "Your class"} · file the daily check`, href: "/health", cta: "File now" },
      ...(r ? [{ tone: "leaf" as const, title: "Attendance", sub: `${r.present} of ${r.total} present (${pct(r.present, r.total)}%) · last report`, pct: pct(r.present, r.total) }] : []),
    ],
    listTitle: "Recent alerts",
    list: reports.filter((x) => x.incident || x.wasteLevel === "FULL").slice(0, 3).map((x) => [x.incident || "Bins full", day(x.createdAt)]),
    actions: [{ href: "/health", label: "File daily report" }, { href: "/health", label: "Alert history" }, { href: "/events", label: "Events" }, { href: "/guide", label: "Recycling guide" }],
  };
}

async function employee(sb: Sb, u: User): Promise<NeedsPanel> {
  const [staff, challenge] = await Promise.all([
    sb.from("public_profiles").select("name, points, department").eq("role", "EMPLOYEE"),
    challengeItem(sb, u),
  ]);
  const depts = sumBy((staff.data ?? []).map((s) => ({ key: s.department, points: s.points })));
  const rank = depts.findIndex(([d]) => d === u.department) + 1;
  return {
    items: [
      { tone: "leaf", title: "My Department", sub: `${u.department ?? "General"}${rank ? ` · #${rank} of ${depts.length}` : ""}`, href: "/department", cta: "View" },
      ...(challenge ? [challenge] : []),
      { tone: "gold", title: "Paper drop-off", sub: PAPER_DROP_OFF, href: placeLink(PAPER_DROP_OFF), cta: "Directions" },
    ],
    listTitle: "Departments",
    list: depts,
    actions: [{ href: "/scan", label: "Scan an item" }, { href: "/challenges", label: "Join a challenge" }, { href: "/marketplace", label: "Marketplace" }, { href: "/partners", label: "Partners" }],
  };
}

async function schoolAdmin(sb: Sb, u: User): Promise<NeedsPanel> {
  const [pending, links, health, kids] = await Promise.all([
    admin().from("profiles").select("id", { count: "exact", head: true }).eq("schoolId", u.schoolId ?? "").eq("role", "STUDENT").eq("pendingApproval", true),
    sb.from("profiles").select("id", { count: "exact", head: true }).eq("schoolId", u.schoolId ?? "").not("pendingParentId", "is", null),
    latestHealth(sb, u.schoolId),
    sb.from("public_profiles").select("grade, points").eq("role", "STUDENT").eq("schoolId", u.schoolId ?? ""),
  ]);
  const waiting = (pending.count ?? 0) + (links.count ?? 0);
  return {
    items: [
      { tone: "gold", title: "Students & parents to approve", sub: waiting ? `${pending.count ?? 0} students · ${links.count ?? 0} parent links` : "All caught up", href: "/school/students", cta: waiting ? "Review" : undefined },
      ...(health ? [healthItem(health, health.className)] : []),
    ],
    listTitle: "Top classes",
    list: sumBy((kids.data ?? []).map((k) => ({ key: k.grade, points: k.points }))),
    actions: [{ href: "/school", label: "Send announcement" }, { href: "/challenges", label: "Create challenge" }, { href: "/school/staff", label: "Manage staff" }, { href: "/school", label: "School reports" }],
  };
}

async function community(sb: Sb, u: User): Promise<NeedsPanel> {
  const isAdmin = u.role === "COMMUNITY_ADMIN";
  const cid = u.communityId ?? "";
  const [events, points, members, rsvps, challenge] = await Promise.all([
    sb.from("events").select("id, title, startsAt, location").eq("communityId", cid).gte("startsAt", new Date().toISOString()).order("startsAt").limit(3),
    sb.from("collection_points").select("name, accepts").eq("communityId", cid).eq("active", true).limit(3),
    isAdmin ? sb.from("profiles").select("name, points, active").eq("communityId", cid).order("points", { ascending: false }) : null,
    sb.from("event_rsvps").select("eventId").eq("userId", u.id),
    isAdmin ? null : challengeItem(sb, u),
  ]);
  const next = events.data?.[0];
  const going = new Set((rsvps.data ?? []).map((r) => r.eventId));
  const inactive = (members?.data ?? []).filter((m) => !m.active).length;
  const eventItem: NeedItem | null = next
    ? { tone: "leaf", title: `${next.title} · ${day(next.startsAt)}`, sub: next.location, href: "/events", cta: isAdmin || going.has(next.id) ? "View" : "RSVP" }
    : isAdmin ? { tone: "leaf", title: "No upcoming events", sub: "Plan the next community campaign", href: "/community", cta: "Plan" } : null;
  return {
    items: [
      ...(isAdmin ? [{ tone: "gold" as const, title: "Members", sub: `${members?.data?.length ?? 0} in your community${inactive ? ` · ${inactive} inactive` : ""}`, href: "/community", cta: "Manage" }] : []),
      ...(eventItem ? [eventItem] : []),
      ...(challenge ? [challenge] : []),
    ],
    listTitle: isAdmin ? "Top members" : "Nearby drop-off",
    list: isAdmin ? top3(members?.data ?? []) : (points.data ?? []).map((p) => [p.name, p.accepts]),
    actions: isAdmin
      ? [{ href: "/community", label: "Community" }, { href: "/challenges", label: "Create challenge" }, { href: "/events", label: "Events" }, { href: "/partners", label: "Partners" }]
      : [{ href: "/scan", label: "Scan an item" }, { href: "/marketplace", label: "Post to marketplace" }, { href: "/events", label: "Events" }, { href: "/partners", label: "Partners" }],
  };
}

async function superAdmin(): Promise<NeedsPanel> {
  const db = admin(); // page is role-gated to SUPER_ADMIN before this runs
  const weekAgo = new Date(Date.now() - 7 * DAY).toISOString();
  const [staff, reports, fixes, schools, kids] = await Promise.all([
    db.from("profiles").select("id", { count: "exact", head: true }).eq("active", false).in("role", STAFF),
    db.from("listing_reports").select("id", { count: "exact", head: true }).eq("status", "OPEN"),
    db.from("scan_corrections").select("aiLabel").gte("createdAt", weekAgo),
    db.from("schools").select("id, name"),
    db.from("profiles").select("schoolId, points").eq("role", "STUDENT"),
  ]);
  const misses = (fixes.data ?? []).reduce<Record<string, number>>((a, f) => ({ ...a, [f.aiLabel]: (a[f.aiLabel] ?? 0) + 1 }), {});
  const topMiss = Object.entries(misses).sort((a, b) => b[1] - a[1])[0]?.[0];
  const names = new Map((schools.data ?? []).map((s) => [s.id, s.name]));
  return {
    items: [
      { tone: "gold", title: "Staff waiting for approval", sub: staff.count ? `${staff.count} accounts pending` : "All caught up", href: "/admin/users?status=suspended", cta: staff.count ? "Review" : undefined },
      { tone: "red", title: "Reported listings", sub: reports.count ? `${reports.count} marketplace reports to check` : "No open reports", href: "/admin/marketplace", cta: reports.count ? "Moderate" : undefined },
      { tone: "violet", title: "Scanner corrections", sub: fixes.data?.length ? `${fixes.data.length} this week${topMiss ? ` · top miss: ${topMiss}` : ""}` : "None this week" },
    ],
    listTitle: "Schools",
    list: sumBy((kids.data ?? []).map((k) => ({ key: names.get(k.schoolId) ?? null, points: k.points }))),
    actions: [{ href: "/admin/users", label: "Manage users" }, { href: "/admin/marketplace", label: "Moderation" }, { href: "/admin/audit", label: "Audit log" }, { href: "/admin/export", label: "Export data" }],
  };
}

export async function needsFor(u: User): Promise<NeedsPanel> {
  const sb = await createClient();
  switch (u.role) {
    case "STUDENT": return student(sb, u);
    case "PARENT": return parent(sb, u);
    case "TEACHER": return teacher(sb, u);
    case "HEALTH_MONITOR": return healthMonitor(sb, u);
    case "EMPLOYEE": return employee(sb, u);
    case "SCHOOL_ADMIN": return schoolAdmin(sb, u);
    case "SUPER_ADMIN": return superAdmin();
    default: return community(sb, u);
  }
}
