import { WASTE_TYPES } from "./waste";
import type { WasteType } from "./types";

// Weekly waste spreadsheet → total kg per waste type. Accepts two layouts:
//  long: a "type/category" column and a "kg/weight" column, one row per entry
//  wide: one column per waste type ("Plastic (kg)", "Paper"...), one row per day
export const MAX_SHEET_BYTES = 1_000_000;

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
}

const KEYWORDS: [WasteType, RegExp][] = [
  ["EWASTE", /e-?waste|electronic|batter|phone|cable/i],
  ["PLASTIC", /plastic|bottle|\bpet\b/i],
  ["PAPER", /paper|cardboard|carton/i],
  ["GLASS", /glass|jar/i],
  ["METAL", /metal|\bcans?\b|alumin|\btin\b|steel/i],
  ["ORGANIC", /organic|food|compost|bio/i],
  ["TEXTILE", /textile|cloth|fabric/i],
  ["OTHER", /other|general|landfill|mixed|residual/i],
];
export const wasteTypeOf = (s: string): WasteType | null => KEYWORDS.find(([, re]) => re.test(s))?.[0] ?? null;

// "12.5", "12,5 kg", "3kg" → number; anything else → 0.
const kgOf = (s: string) => { const n = parseFloat(s.replace(",", ".").replace(/[^\d.]/g, "")); return Number.isFinite(n) && n > 0 ? n : 0; };
const round = (n: number) => Math.round(n * 100) / 100;

export function sheetTotals(csv: string): Partial<Record<WasteType, number>> {
  const rows = parseCsv(csv);
  // Header = first row that names a weight column or any waste type.
  const h = rows.findIndex((r) => r.some((c) => /kg|weight/i.test(c) || wasteTypeOf(c)));
  if (h < 0) return {};
  const head = rows[h], body = rows.slice(h + 1);
  const totals: Partial<Record<WasteType, number>> = {};
  const add = (t: WasteType, kg: number) => { if (kg > 0) totals[t] = round((totals[t] ?? 0) + kg); };

  const typeCol = head.findIndex((c) => /type|category|material|waste|item/i.test(c) && !/kg|weight/i.test(c));
  const kgCol = head.findIndex((c) => /kg|weight|amount|quantity/i.test(c) && !wasteTypeOf(c));
  if (typeCol >= 0 && kgCol >= 0) {
    for (const r of body) if (r[typeCol] && !/total/i.test(r[typeCol])) add(wasteTypeOf(r[typeCol]) ?? "OTHER", kgOf(r[kgCol] ?? ""));
  } else {
    const cols = head.map((c) => wasteTypeOf(c));
    // Skip "Total" rows so a sheet's own sum isn't counted twice.
    for (const r of body) if (!/total/i.test(r[0] ?? "")) cols.forEach((t, i) => t && add(t, kgOf(r[i] ?? "")));
  }
  return Object.fromEntries(WASTE_TYPES.filter((t) => totals[t]).map((t) => [t, totals[t]]));
}

// Google Sheets share link → its CSV export URL (fixed host, so the server can't be pointed elsewhere).
export function sheetCsvUrl(link: string): string | null {
  const id = link.match(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/([\w-]{20,})/)?.[1];
  if (!id) return null;
  const gid = link.match(/[#&?]gid=(\d+)/)?.[1];
  return `https://docs.google.com/spreadsheets/d/${id}/export?format=csv${gid ? `&gid=${gid}` : ""}`;
}
