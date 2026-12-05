import { requireUser } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";
import { Header } from "@/components/ui";
import { PendingStudents } from "@/components/PendingStudents";
import { approveParentLink } from "../../../actions";

// School admin: approve new students and confirm parent links before a parent can see a child.
export default async function SchoolStudents() {
  const me = await requireUser(["SCHOOL_ADMIN"]);
  const db = admin();
  const { data: links } = await db.from("profiles").select("id, name, grade, memberId, pendingParentId").eq("schoolId", me.schoolId ?? "").eq("role", "STUDENT").not("pendingParentId", "is", null);
  const parentIds = (links ?? []).map((l) => l.pendingParentId as string);
  const { data: parents } = parentIds.length ? await db.from("profiles").select("id, name, email, memberId").in("id", parentIds) : { data: [] };
  const parent = new Map((parents ?? []).map((p) => [p.id, p]));
  return (
    <>
      <Header title="Students" back="/profile" />
      <div className="stagger flex flex-col gap-4 px-5">
        <PendingStudents schoolId={me.schoolId} />
        <section className="card space-y-3 p-4">
          <h2 className="text-sm font-medium">Parent links to confirm</h2>
          <p className="text-xs text-white/60">A confirmed parent sees the child&apos;s scans, tasks and class health alerts. Check the email against your school records first.</p>
          {(links ?? []).map((l) => { const p = parent.get(l.pendingParentId as string); return (
            <div key={l.id} className="rounded-xl border border-line p-3 text-sm">
              <p>{p?.name ?? "Unknown"} <span className="text-xs text-mute">({p?.email}, {p?.memberId})</span></p>
              <p className="text-xs text-mute">wants to link to {l.name} · {l.grade} · {l.memberId}</p>
              <div className="mt-2 flex gap-2">
                <form action={approveParentLink.bind(null, l.id, l.pendingParentId as string, true)}><button className="chip chip-on">Confirm</button></form>
                <form action={approveParentLink.bind(null, l.id, l.pendingParentId as string, false)}><button className="chip">Reject</button></form>
              </div>
            </div>
          ); })}
          {!links?.length && <p className="text-xs text-white/50">No requests.</p>}
        </section>
      </div>
    </>
  );
}
