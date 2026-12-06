# idiolex reels: PLAN (3d-animator stage 1, DRAFT, not posted)

**Idea:** a warm 3D desk at night; on the laptop, your slang goes in red and comes out green, and the model finally gets you.

**Format:** 1080×1920, 30 fps, posted directly as a reel. Body ~32 s plus a 3–6 s hook = 35–38 s each (refs run 35–60 s; the skill says 15–30 s, so we keep it tight).

**Three reels, one film.** The scene, camera, body and ending are shared; only the first 3–6 s differ. That makes it an honest A/B/C test of hooks, and the cost is one 3D build, not three.

| Variant | Hook type (seen in refs) | First 3–6 s |
|---|---|---|
| **A [F] "Your AI has no idea what you just said."** | statement + proof on screen ("Claude cooked") | camera already pushing in; chat bubble pops in with "ngl im lowk cooked rn tbh", each slang word stamped red with a pop |
| **B [C] "N. G. L. R. N. T. B. H."** | fast kinetic word pops (Everythingle) | three giant letter-groups slam onto the screen on the beat, one per word, then "your model reads none of this." |
| **C [R] the skit** | dumb version first, then the real one (adeptus: "that's a box") | you type the slang; the model answers confused ("could you clarify what 'cooked' means?"); hard cut: "same model, with idiolex" ⚠ the model replies must come from a real run (testing phase) |

**The contrast (inside every variant):** without idiolex, the screen is grey and the reply is lost; with it, the desk lamp clicks on, the screen goes warm, and the words flip red → green.

## Shot table (shared body after the hook; times from the end of the hook)

| t | What we see | Camera | Moves | Light | Words (voice) | Sounds |
|---|---|---|---|---|---|---|
| 0–3 | screen: rephrasing formally, "Dear Assistant," | slow push, 40° lens | text retypes | lamp off, screen cold | "So you rephrase. Every time. Like you're texting your teacher." | keys |
| 3–5 | red stamp WRONG FIX on the screen | hold | stamp squash + settle | — | "Wrong fix. Don't change how you talk." | stamp thud |
| 5–9 | screen: you → [idiolex] → model; terminal `$ idiolex serve` | dolly left with a little orbit | lamp flickers on | warm key through blinds | "Translate it before the model reads it. That's idiolex." | switch click, typing |
| 9–14 | the real swaps: ngl → not going to lie, rn → right now | push in on the screen | each red word squishes shut, green pops open (kit/moves squish) | screen glow > 1 (blooms) | "N G L becomes not going to lie. R N becomes right now." | pop per word |
| 14–22 | cards 01 TYPOS · 02 NAMES (lock) · 03 SLANG (asks once) | slow lateral | each card hops in, 0.2 s stagger | dust in the beam | "And it learns you. Your typos. Your friends' names, kept private. Your own slang? It asks once." | pop × 3 |
| 22–27 | the mug hops, laptop gets a lock icon | slow pull-out | mug squash-hop | — | "It all stays on your laptop. No account. Free and open source." | hop, lock click |
| 27–32 | screen types `COMMENT` then `SLANG` (the ask inside the scene, not a sticker) | final slow push into the screen | block cursor types | — | "Comment slang and I'll send you the link." | typing, ding |

**Persistent top text (like the refs):** "idiolex" + "Comment „SLANG" for the link" (keyword in green).

**Look:** ink #0B1220 night room, warm lamp amber, idiolex green #4CC38A for "understood", red #FF6B73 for "misread". Light: late-night desk lamp + street light through blinds. Texture: matte beige plastic laptop, ceramic mug. No Apple logo, no real brands.

**Sound:** voice sets the clock → word timings → captions. Music: a royalty-free bright ~130–140 BPM quirky/chromatic track (the refs' "weird odd" sound), loud for the hook, then ducked under the voice (about −7 to −12 LU). A pop/click on every on-screen action (refs: 25–50 hits per reel). Master −14 LUFS, −1.5 dB peak.

**Render cost (time, not money):** this machine has no GPU (SwiftShader), so it's slow. Estimate before each long render; previews at n=4.

**Needs from you:** voice choice (below) and a music track you have rights to (or I find royalty-free candidates).
