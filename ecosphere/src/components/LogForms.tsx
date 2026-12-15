import { FileSpreadsheet, PenLine } from "lucide-react";
import { ActionForm } from "@/components/ActionForm";
import { importSheet, logManual } from "@/app/log-actions";
import { GUIDE, WASTE_TYPES } from "@/lib/waste";

// Below the camera: type an item in by hand, and (staff) import a weekly waste spreadsheet.
export function LogForms({ canImport }: { canImport: boolean }) {
  return (
    <div className="flex flex-col gap-4 px-5 pb-8">
      <section>
        <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold"><PenLine size={18} className="text-leaf" />Log it yourself</h2>
        <ActionForm action={logManual} submit="Log item">
          <p className="text-xs text-white/55">No camera? Type in what you recycled. Earns EcoCreds like a scan.</p>
          <input name="label" required maxLength={80} placeholder="What is it? e.g. Juice carton" aria-label="Item name" className="input" />
          <div className="grid grid-cols-2 gap-2">
            <select name="wasteType" required defaultValue="" aria-label="Which bin" className="input">
              <option value="" disabled>Which bin?</option>
              {WASTE_TYPES.map((t) => <option key={t} value={t}>{GUIDE[t].emoji} {GUIDE[t].name}</option>)}
            </select>
            <input name="weightKg" type="number" required min="0.001" max="50" step="0.001" placeholder="Weight (kg)" aria-label="Weight in kg" className="input" />
          </div>
        </ActionForm>
      </section>

      {canImport && (
        <section>
          <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold"><FileSpreadsheet size={18} className="text-leaf" />Import weekly spreadsheet</h2>
          <ActionForm action={importSheet} submit="Import & log">
            <p className="text-xs text-white/55">
              Paste your weekly waste Google Sheet (shared as &quot;Anyone with the link can view&quot;) or upload it as CSV.
              Columns like <b>Plastic, Paper, Glass…</b> or a <b>Type</b> + <b>Weight (kg)</b> column. Everything is added up and logged as one weekly entry per bin.
            </p>
            <input name="url" type="url" placeholder="https://docs.google.com/spreadsheets/d/…" aria-label="Google Sheets link" className="input" />
            <label className="text-xs text-white/55">or upload CSV <input name="file" type="file" accept=".csv,text/csv" className="mt-1 block w-full text-xs" /></label>
            <input name="name" maxLength={50} placeholder="Name (optional), e.g. Class 10 · Week 49" aria-label="Import name" className="input" />
          </ActionForm>
        </section>
      )}
    </div>
  );
}
