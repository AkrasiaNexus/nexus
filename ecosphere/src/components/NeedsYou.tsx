import Link from "next/link";
import type { NeedsPanel, Tone } from "@/lib/needsYou";

// Tone → [tile background, accent] (matches the dashboard mockup).
const TONE: Record<Tone, [string, string]> = {
  leaf: ["#1b2a1f", "#a2d47e"], gold: ["#2a2416", "#e9b44c"], red: ["#2e1b19", "#ef6b5b"], blue: ["#16232a", "#7cc3d6"], violet: ["#221c2e", "#b9a2e6"],
};
const external = (href: string) => href.startsWith("http");

export function NeedsYou({ panel, className = "" }: { panel: NeedsPanel; className?: string }) {
  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      <section>
        <h2 className="mb-3 text-lg font-semibold">Needs you</h2>
        <ul className="flex flex-col gap-2.5">
          {panel.items.map((it) => {
            const [bg, fg] = TONE[it.tone];
            return (
              <li key={it.title} className="card flex items-center gap-3 p-3.5">
                <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border" style={{ background: bg, borderColor: `${fg}55` }}>
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: fg }} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{it.title}</p>
                  <p className="text-xs text-white/55">{it.sub}</p>
                  {it.pct != null && (
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[.07]" role="progressbar" aria-valuenow={it.pct} aria-valuemin={0} aria-valuemax={100} aria-label={it.title}>
                      <div className="h-full rounded-full bg-leaf" style={{ width: `${it.pct}%` }} />
                    </div>
                  )}
                </div>
                {it.cta && it.href && (
                  <Link href={it.href} {...(external(it.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="shrink-0 rounded-lg border border-white/10 px-3 py-1.5 text-xs hover:border-leaf hover:text-leaf">{it.cta}</Link>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {panel.list.length > 0 && (
        <section className="card p-4">
          <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-white/40">{panel.listTitle}</h3>
          <ul className="space-y-1.5 text-sm">
            {panel.list.map(([a, b], i) => <li key={`${a}-${i}`} className="flex gap-2"><span className="flex-1 truncate">{a}</span><span className="text-white/55">{b}</span></li>)}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        {panel.actions.map((a) => (
          a.href.startsWith("/api/") // file download: plain link, no client routing
            ? <a key={a.label} href={a.href} className="card px-3 py-3 text-center text-sm hover:border-leaf">{a.label}</a>
            : <Link key={a.label} href={a.href} className="card px-3 py-3 text-center text-sm hover:border-leaf">{a.label}</Link>
        ))}
      </div>
    </div>
  );
}
