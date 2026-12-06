# idiolex demo GIF: brief
1. Goal: in one silent viewing, a developer gets that idiolex sits between their chat app and a local model, rewrites their slang, and learns their own writing.
2. Audience: people running local LLMs (Ollama, llama.cpp, Open WebUI) who read GitHub READMEs, r/LocalLLaMA, HN.
3. Platform + format: README GIF (~830 px wide) + Reddit/forum attachment; 16:9, 1280x720, 30 fps master, GIF at 15 fps / 960 px.
4. Length: 16 s, loops.
5. Tone + brand: candid, developer-native; no brand yet, so the style's own palette.

## Decisions log
- Mode: "just make it" draft (user asked for drafts, will approve before anything is posted). Choices recorded here.
- Story format: Before / after (messy input vs what the model sees is the whole pitch).
- Style: motionforge `code-diff` (red = removed, green = added, yellow = the tool's voice). Picked by agent; user to approve (G4 pending).
- Engine: HyperFrames 0.10.15, GSAP from npm, fonts Inter + JetBrains Mono.
- Silent: no voice, so no paid steps (G3 not triggered). Hook = frame-0 headline "Small local models misread how you text." [F]
- All on-screen strings are real idiolex output from verified runs; the chat framing is illustrative.
- v1 fixes after own contact sheet: headline changed over the diff (mismatch), layout top-heavy, wrapped label, small notes.
- Critic round 2 applied: frame 0 non-blank, labels 21px, longer learning hold, loop restores the opening frame (17 s). Slang example is "gng", not "huzz" (its meaning differs per person, which is the point of review).
