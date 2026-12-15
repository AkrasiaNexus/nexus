"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { SHEET_IMPORTERS, allow, audit, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { MAX_SHEET_BYTES, sheetCsvUrl, sheetTotals } from "@/lib/sheet";
import { GUIDE, WASTE_TYPES } from "@/lib/waste";
import { saveScan, type FormState } from "./actions";

const manualSchema = z.object({
  label: z.string().trim().min(1, "Say what the item is.").max(80),
  wasteType: z.enum(WASTE_TYPES, { message: "Pick a bin." }),
  weightKg: z.coerce.number().positive("Weight must be above 0.").max(50, "Max 50 kg per entry."),
});

// Typed-in entry: same EcoCred rules and hourly cap as a camera scan (confidence 0 marks it as manual).
export async function logManual(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = manualSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const res = await saveScan({ ...parsed.data, confidence: 0 });
  return res.error ? res : { ok: `Logged ${parsed.data.label} · +${res.points ?? 0} EC` };
}

async function readSheet(fd: FormData): Promise<string | { error: string }> {
  const file = fd.get("file");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_SHEET_BYTES) return { error: "File is too big (max 1 MB)." };
    if (!/\.csv$/i.test(file.name)) return { error: "Upload a .csv file (in Google Sheets: File → Download → CSV)." };
    return file.text();
  }
  const url = sheetCsvUrl(String(fd.get("url") ?? "").trim());
  if (!url) return { error: "Paste a Google Sheets link or upload a CSV." };
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000), cache: "no-store" });
    if (!res.ok || !res.headers.get("content-type")?.includes("text/csv")) {
      return { error: "Couldn't open that sheet. Share it as \"Anyone with the link can view\" and try again." };
    }
    const text = await res.text();
    return text.length > MAX_SHEET_BYTES ? { error: "Sheet is too big (max 1 MB)." } : text;
  } catch {
    return { error: "Google Sheets didn't respond. Try again or upload a CSV." };
  }
}

// Weekly spreadsheet → one entry per waste type with the week's total. No EcoCreds (it's group data).
export async function importSheet(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser(SHEET_IMPORTERS);
  if (!(await allow(`sheet:${user.id}`, 10, 60 * 24))) return { error: "Import limit reached for today." };
  const csv = await readSheet(fd);
  if (typeof csv !== "string") return csv;
  const totals = sheetTotals(csv);
  const rows = Object.entries(totals).map(([type, kg]) => ({ type, kg }));
  if (!rows.length) return { error: "No waste amounts found. Use columns like Plastic, Paper, Glass… or a Type + Weight (kg) column." };
  if (rows.some((r) => r.kg > 5000)) return { error: "A total is over 5000 kg. Check the sheet's units." };
  const label = String(fd.get("name") ?? "").trim().slice(0, 50) || `Week of ${new Date().toLocaleDateString("en-GB")}`;
  const { error } = await (await createClient()).rpc("log_sheet", { p_label: label, p_rows: rows });
  if (error) return { error: error.message.includes("limit") ? "Import limit reached for today." : "Could not save the import." };
  await audit(user.id, "sheet.import", `${label}: ${rows.map((r) => `${r.type} ${r.kg}kg`).join(", ")}`);
  revalidatePath("/", "layout");
  const kg = Math.round(rows.reduce((t, r) => t + r.kg, 0) * 100) / 100;
  return { ok: `Logged ${kg} kg · ${rows.map((r) => `${GUIDE[r.type as keyof typeof GUIDE].name} ${r.kg} kg`).join(", ")}` };
}
