import { CHALLENGE_CREATORS, requireUser } from "@/lib/auth";
import { ChallengeList } from "@/components/ChallengeList";
import { ActionForm } from "@/components/ActionForm";
import { Header } from "@/components/ui";
import { GUIDE, WASTE_TYPES } from "@/lib/waste";
import { createScopedChallenge } from "../../feature-actions";

const REACH: Record<string, string> = { SUPER_ADMIN: "everyone on EcoSphere", SCHOOL_ADMIN: "your whole school", COMMUNITY_ADMIN: "your community", TEACHER: "your class" };

export default async function Challenges() {
  const user = await requireUser();
  return (
    <>
      <Header title="Challenges" />
      <div className="flex flex-col gap-4 px-5">
        {CHALLENGE_CREATORS.includes(user.role) && (
          <ActionForm action={createScopedChallenge} submit="Publish challenge">
            <h2 className="font-semibold">Create a challenge</h2>
            <p className="-mt-1 text-xs text-mute">Goes to {REACH[user.role]}.</p>
            <input name="title" required maxLength={80} placeholder="Title, e.g. Plastic-free week" aria-label="Title" className="input" />
            <textarea name="description" required maxLength={280} rows={2} placeholder="What should people do?" aria-label="Description" className="input" />
            <div className="grid grid-cols-2 gap-2">
              <select name="wasteType" aria-label="Waste type" className="input">{WASTE_TYPES.map((t) => <option key={t} value={t}>{GUIDE[t].name}</option>)}</select>
              <input name="targetKg" type="number" step="0.1" min="0.1" max="100" required placeholder="Target kg" aria-label="Target kg" className="input" />
              <input name="rewardPoints" type="number" min="0" max="200" required placeholder="Reward EC" aria-label="Reward points" className="input" />
              <input name="endsAt" type="date" required aria-label="End date" className="input" />
            </div>
          </ActionForm>
        )}
        <p className="text-sm text-white/55">Join a challenge, log matching waste with the scanner, then claim your points.</p>
        <ChallengeList userId={user.id} />
      </div>
    </>
  );
}
