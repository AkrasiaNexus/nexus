import { admin } from "@/lib/supabase/admin";
import { approveStudent, rejectStudent } from "@/app/actions";

// Students who signed up and wait for their teacher or school admin. Read with the service key, scoped here
// to the approver's school (and class for teachers): inactive profiles are invisible under RLS.
export async function PendingStudents({ schoolId, grade }: { schoolId: string | null; grade?: string | null }) {
  if (!schoolId) return null;
  let q = admin().from("profiles").select("id, name, grade, memberId, birthDate, createdAt").eq("schoolId", schoolId).eq("role", "STUDENT").eq("active", false).eq("pendingApproval", true);
  if (grade !== undefined) q = q.eq("grade", grade ?? "");
  const { data: rows } = await q.order("createdAt");
  if (!rows?.length) return null;
  return (
    <section className="card space-y-3 p-4">
      <h2 className="text-sm font-medium">Students waiting to join ({rows.length})</h2>
      <p className="text-xs text-white/60">Approve only students you know are yours. Approving confirms the school has the parent or guardian consent it needs for this child to use EcoSphere.</p>
      <ul className="space-y-3">
        {rows.map((s) => (
          <li key={s.id} className="rounded-xl border border-line p-3 text-sm">
            <p>{s.name} <span className="text-xs text-mute">· {s.grade} · {s.memberId}</span></p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <form action={approveStudent.bind(null, s.id)} className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="consent" required className="accent-leaf" />Consent on file</label>
                <button className="chip chip-on">Approve</button>
              </form>
              <form action={rejectStudent.bind(null, s.id)}><button className="chip">Reject</button></form>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
