import { currentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { admin } from "@/lib/supabase/admin";

// "Download my data": everything we hold about the signed-in user (GDPR art. 15 / DPDP s.11 access right).
// Tables without a self-read policy are read with the service key, always filtered to this user's id.
export async function GET() {
  const user = await currentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const sb = await createClient();
  const db = admin();
  const by = (table: string, col: string, select = "*") => db.from(table).select(select).eq(col, user.id);
  const sections = {
    scans: by("scans", "userId"),
    purchases: sb.from("purchases").select("*, listing:listings(title)").eq("userId", user.id),
    listings: by("listings", "ownerId"),
    notifications: sb.from("notifications").select("*").eq("userId", user.id),
    notificationReads: by("notification_reads", "userId"),
    rsvps: sb.from("event_rsvps").select("*, event:events(title, startsAt)").eq("userId", user.id),
    tasksDone: by("task_dones", "userId", "*, task:tasks(title)"),
    ecoCredLedger: by("point_events", "userId"),
    badges: by("user_badges", "userId"),
    unlockedItems: by("user_unlocks", "userId"),
    challenges: by("challenge_joins", "userId"),
    listingReports: by("listing_reports", "reporterId"),
    scannerFeedback: by("scan_feedback", "userId"),
    scannerCorrections: by("scan_corrections", "userId"),
    eventsOrganised: by("events", "organizerId"),
    tasksCreated: by("tasks", "creatorId"),
    healthReportsFiled: by("health_reports", "reporterId"),
    accountActivity: db.from("audit_logs").select("action, detail, createdAt").eq("actorId", user.id),
  };
  const results = await Promise.all(Object.values(sections));
  const data = Object.fromEntries(Object.keys(sections).map((k, i) => [k, results[i].data ?? []]));
  const body = JSON.stringify({ exportedAt: new Date(), profile: { ...user, parentLinkPending: !!user.pendingParentId }, ...data }, null, 2);
  return new Response(body, { headers: { "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="my-ecosphere-data.json"', "Cache-Control": "no-store" } });
}
