// One drawn icon family for items and waste types (replaces emoji): 24-unit grid, 1.6 stroke,
// round joins. `body` is the silhouette, washed in a soft accent fill; `det` is the inner line work.
const GLYPHS: Record<string, { body: string; det: string }> = {
  bottle: { body: "M10 2.5h4v2.5l2 2.5v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V7.5l2-2.5z", det: "M8 11h8M8 16h8M10 5h4" },
  paper: { body: "M6 3h8l4 4v14H6z", det: "M14 3v4h4M9 11h6M9 14h6M9 17h4" },
  jar: { body: "M8 2.5h8V6H8zM7.5 6h9c1 1 1.5 2 1.5 3.5V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9.5C6 8 6.5 7 7.5 6z", det: "M9.2 10v6M8 6h8" },
  can: { body: "M6 5.5a6 2 0 0 1 12 0v13a6 2.5 0 0 1-12 0z", det: "M6 5.5a6 2 0 0 0 12 0M11 4.6h2.6M6 9.5a6 2 0 0 0 12 0" },
  apple: { body: "M12 7.5c-2-2-7-1.5-7 3.5 0 5 3.5 10 7 9 3.5 1 7-4 7-9 0-5-5-5.5-7-3.5zM12 7.2c-.3-2.8 1.6-4.4 4.2-4.4-.3 2.6-1.9 4.2-4.2 4.4z", det: "M8.5 11.5c0-1 .5-1.8 1.4-2.2" },
  battery: { body: "M10 2.5h4V5h-4zM8 5h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z", det: "M13 8.5l-3 4.5h4l-3 4.5" },
  shirt: { body: "M8.5 3.5 4 6.5l2 3.5 2-1v11.5h8V9l2 1 2-3.5-4.5-3c-.5 1.5-1.8 2.5-3.5 2.5S9 5 8.5 3.5z", det: "M13.5 12.5h1.5" },
  bin: { body: "M3.5 5.5h17v2h-17zM9.5 5.5V3.5h5v2zM6 7.5h12l-1 13a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 20.5z", det: "M10 11v7M14 11v7" },
  box: { body: "M12 3l8.5 4.25v9.5L12 21l-8.5-4.25v-9.5z", det: "M3.5 7.25 12 11.5l8.5-4.25M12 11.5V21M7.75 5.1l8.5 4.3v3" },
  tote: { body: "M4.5 9h15l-1.25 12.5H5.75z", det: "M8.5 9V7a3.5 3.5 0 0 1 7 0v2" },
  plant: { body: "M7 15h10l-1.25 6.5h-7.5zM12 11c-3.5 0-5-2.25-5-4.5 3 0 5 1.75 5 4.5zM12 9.5c0-3.25 2-5 5-5 0 3-1.75 5-5 5z", det: "M12 15V9M6 15h12" },
  books: { body: "M4.5 16.5h15V21h-15zM6 11.5h13v5H6zM5 6.5h13.5v5H5z", det: "M7.5 6.5v5M16.5 18.75h3M16.5 14h2.5" },
  compost: { body: "M6 3.5h12v3H6zM7 6.5h10V20a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 20z", det: "M12 17v-3.5m0 1.5c-1.5 0-2.5-1-2.5-2.25 1.5 0 2.5 1 2.5 2.25z" },
  cutlery: { body: "M16 3c1.4 0 2.5 1.6 2.5 3.5S17.4 10 16 10s-2.5-1.6-2.5-3.5S14.6 3 16 3zM7 3h4.5v5a2.25 2.25 0 0 1-4.5 0z", det: "M9.25 3v18M16 10v11" },
  tree: { body: "M12 3.5a6 6 0 1 1 0 12 6 6 0 0 1 0-12z", det: "M12 11.5V21M9 14l3 2 3-3M8 21h8" },
  teddy: { body: "M7.5 3.75a2.25 2.25 0 1 1 0 4.5 2.25 2.25 0 0 1 0-4.5zM16.5 3.75a2.25 2.25 0 1 1 0 4.5 2.25 2.25 0 0 1 0-4.5zM12 4.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM7.75 13.75C6 15 5.5 17 5.5 19c0 1.5 1.5 2.5 6.5 2.5s6.5-1 6.5-2.5c0-2-.5-4-2.25-5.25z", det: "M11 10.5h2M10.5 8v.25M13.5 8v.25" },
  chair: { body: "M7.5 3h6v9h-6z", det: "M7.5 2.5v19M16.5 12v9.5M7.5 12h10M7.5 15.5h9" },
  bike: { body: "M6 12a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM18 12a4 4 0 1 1 0 8 4 4 0 0 1 0-8z", det: "M6 16l3.5-6.5h6l2.5 6.5M9.5 9.5l2.5 6.5h6M11 6.5h3" },
  plug: { body: "M6.5 6.5h11V11a5.5 5.5 0 0 1-11 0z", det: "M9 2.5v4M15 2.5v4M12 16.5V19a2.5 2.5 0 0 1-2.5 2.5h-3" },
  backpack: { body: "M7 8a5 5 0 0 1 10 0v12a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 20z", det: "M9.5 4.5a2.5 2.5 0 0 1 5 0M9 13.5h6V18H9z" },
  pan: { body: "M10 7a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13z", det: "M16.25 11 22 6.5" },
  bowl: { body: "M3.5 12h17a8.5 8.5 0 0 1-17 0z", det: "M7 12c.5-2.5 2.5-4 5-4s4.5 1.5 5 4M9 20.5h6" },
};

// Emoji stored on existing listings → drawn glyph. Unknown emoji fall back to the box.
const FROM_EMOJI: Record<string, string> = {
  "🧴": "bottle", "👜": "tote", "🪴": "plant", "📚": "books", "👕": "shirt", "🪱": "compost", "🥢": "cutlery", "🌳": "tree",
  "📦": "box", "🧸": "teddy", "🪑": "chair", "🚲": "bike", "🔌": "plug", "🎒": "backpack", "🍳": "pan",
  "🍾": "jar", "🥫": "can", "🍌": "apple", "🔋": "battery", "🗑️": "bin", "🥗": "bowl",
};
// Waste types (and the guide-only FOOD topic) → glyph.
export const WASTE_GLYPH: Record<string, string> = { PLASTIC: "bottle", PAPER: "paper", GLASS: "jar", METAL: "can", ORGANIC: "apple", EWASTE: "battery", TEXTILE: "shirt", OTHER: "bin", FOOD: "bowl" };
export const glyphFor = (emoji: string) => FROM_EMOJI[emoji] ?? (emoji in GLYPHS ? emoji : "box");

export function Glyph({ name, accent = "#a2d47e", className = "h-10 w-10", label }: { name: string; accent?: string; className?: string; label?: string }) {
  const g = GLYPHS[glyphFor(name)];
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path d={g.body} fill={accent} fillOpacity={0.28} />
      <path d={g.det} />
    </svg>
  );
}
