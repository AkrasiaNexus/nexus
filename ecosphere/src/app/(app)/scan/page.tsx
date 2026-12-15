import { Header } from "@/components/ui";
import { LogForms } from "@/components/LogForms";
import { SHEET_IMPORTERS, requireUser } from "@/lib/auth";
import { Scanner } from "./Scanner";

export default async function ScanPage() {
  const user = await requireUser();
  return (
    <>
      <Header title="AI Waste Scanner" />
      {/* Server-side AI only when an operator configured CLASSIFIER_URL; otherwise on-device only. */}
      <Scanner serverAI={!!process.env.CLASSIFIER_URL} />
      <div className="mt-6"><LogForms canImport={SHEET_IMPORTERS.includes(user.role)} /></div>
    </>
  );
}
