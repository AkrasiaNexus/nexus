import { requireUser } from "@/lib/auth";
import { needsFor } from "@/lib/needsYou";
import { NeedsYou } from "@/components/NeedsYou";
import { Header } from "@/components/ui";

export default async function NeedsYouPage() {
  const user = await requireUser();
  return (
    <>
      <Header title="Needs You" back="/home" />
      <div className="mx-auto w-full max-w-2xl px-5 pb-8">
        <NeedsYou panel={await needsFor(user)} />
      </div>
    </>
  );
}
