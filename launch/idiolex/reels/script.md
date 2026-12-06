# idiolex reel 1: "Your AI doesn't get you" (DRAFT, not posted)
Language: en · Format: problem → reframe → tool → proof → CTA (same spine as the "Claude cooked" reference) · Genre: promo · Target: 45 s · Budget: ~110 words · 9:16 1080×1920

## What I learned from the references (measured, not guessed)

| | "Claude cooked" (DghixocAE62) | Dubai "grounds" (DgZSUKpx9Bw) |
|---|---|---|
| Length | 59.5 s | 113.5 s |
| Shots | **1**: locked-off 3D desk, everything happens *inside the screen* | 16, illustrated cards on a light blue page |
| Persistent layer | Top: "✱ Claude cooked." (≈111 px) + "Comment „DIRECTOR" for the skill" (keyword orange) for all 60 s | Header strip "// 03 · joint venture … WINS 1/3" progress chips |
| Voice | TTS-like, ~168 Hz, short lines 0.6–2 s, ~0.3–0.5 s gaps, on 48% of the runtime | Fast continuous read, 2–3 words/s, never stops |
| Captions | Words appear on the beat they're spoken; key word swaps color; 90 text pops in 60 s | 2-line captions above the card, key words blue |
| SFX | 25 hits: pop on every text in, whoosh on screen changes | 50 hits, pop per caption |
| Music | ~136 BPM, bright, chromatic (D/C#/D#/C clustered: the "weird odd" sound), loud for the first ~10 s, then ducked ~12 LU under the voice, almost out by the end | basically none (−46 LUFS) |
| Loudness | −14 LUFS (all four reels) | −14 LUFS |
| Hook | 0.2 s "What if." then the reframe at 3.8 s ("Not as an editor. As a director.") | first word at 0.1 s, the claim in the first sentence |
| Story | everyone asks X → wrong question → why it fails (shown as slop) → reframe → "so I wrote it down" → what's in it (numbered list) → proof ("this video was made with it") → split stat → CTA word + scarcity | big claim → who → three numbered "wins" → math → recap → CTA word |
| CTA | "Comment DIRECTOR and I'll send it to you" | "Send me the word GROUNDS" |

Screen content changes every 2–3 s (zoom-in / slide); nothing on screen sits still for more than 3 s.

## Hook options
1. **[F] "Your AI has no idea what you just said."** ← recommended: a pain everyone who texts like this has felt; the screen proves it in the same second (a message full of red-flagged slang).
2. [C] "N G L. R N. T B H. Your model reads none of this."
3. [R] "Same model. Same message. One version actually gets it."

## Script (spoken form, TTS-ready)

1. Your AI has no idea what you just said.
2. Big models get slang. The small one on your laptop often doesn't.
3. So you rephrase. Every time. Like you're texting your teacher.
4. Wrong fix. Don't change how you talk.
5. Translate it, before the model reads it.
6. That's idiolex. One command, and it sits between your chat app and your model.
7. N G L becomes "not going to lie." R N becomes "right now." Your model finally gets it.
8. And it learns you. Your typos, fixed. Your friends' names, kept private. Your own slang? It asks you once.
9. It all stays on your laptop. No account. Free and open source.
10. Comment SLANG and I'll send you the link.

Word count: 104 (≈ 43 s at 2.4 w/s, with the reference's short pauses).

## Scenes (one locked 3D desk shot like the reference; all action on the screen)

| # | Spoken | Persistent top | On screen |
|---|---|---|---|
| 1 | Your AI has no idea… | "✱ idiolex" + "Comment „SLANG" for the link" | chat bubble types "ngl im lowk cooked rn tbh"; each slang word gets a red underline with a pop |
| 2 | Big models get slang… | | split: big cloud model ✓ green / "your laptop" ✗ red |
| 3 | So you rephrase… | | the bubble rewrites itself formally, cringe font, "Dear Assistant," (comedic) |
| 4 | Wrong fix… | | big red stamp "WRONG FIX" over it |
| 5 | Translate it… | | arrow: you → [idiolex] → model |
| 6 | That's idiolex… | | terminal: `$ idiolex serve` · "127.0.0.1:8787" |
| 7 | N G L becomes… | | the real swaps: ngl → not going to lie, rn → right now (red → green) |
| 8 | And it learns you… | | numbered cards 01 TYPOS · 02 NAMES (private) · 03 SLANG (asks once) |
| 9 | It all stays… | | laptop with a lock; three chips: on your machine · no account · open source |
| 10 | Comment SLANG… | | big "SLANG" word, comment box typing "slang" |

## Claims to check
| # | Claim | Scene | Risk | Status | What to check |
|---|---|---|---|---|---|
| 1 | Small local models often misread slang | 2 | high | partly in source: README case study (Gemma 4 12B 9→12 of 18) | one writer's data; "often" keeps it honest |
| 2 | ngl → "not going to lie", rn → "right now" | 7 | med | real output | `idiolex normalize` |
| 3 | Learns typos / keeps names private / asks once about slang | 8 | high | tested in the repo | — |
| 4 | "stays on your laptop, no account, free, open source" | 9 | high | true once the repo is public | flip the repo public first |
| 5 | "sits between your chat app and your model" | 6 | high | ⚠ tested with a fake server only | test with real Ollama before posting |

No scarcity line ("first 100 only"): idiolex is free for everyone, so it would be false.
Banned-phrase scan (en list): none used.

## Open decisions for you
- **Voice**: (a) you record it on your phone (free, most real), (b) free local TTS (Piper/Kokoro, robotic-ish), (c) ElevenLabs (closest to the reference, paid, I'll quote the cost first).
- **Music**: a royalty-free ~136 BPM quirky/chromatic track (I'll find candidates with licences) vs none.
- **CTA**: "Comment SLANG" (Instagram style) or "link in bio".
