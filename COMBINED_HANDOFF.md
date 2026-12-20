# COMBINED HANDOFF — Cloud + Local (The Beast)

> Cloud audit: 2026-12-19. Local (Legion) snapshot: 2026-12-19.
> This is THE master document. Everything from both machines in one place.

---

## TABLE OF CONTENTS
1. [User Identity](#1-user-identity)
2. [Machine Map](#2-machine-map)
3. [Project Universe](#3-project-universe-every-project-everywhere)
4. [Standing Preferences (CLAUDE.md)](#4-standing-preferences)
5. [Slang / Vocabulary](#5-slang--vocabulary)
6. [Skills & Agents](#6-skills--agents)
7. [Settings & Hooks](#7-settings--hooks)
8. [Environments & Credentials](#8-environments--credentials)
9. [Scheduled Tasks](#9-scheduled-tasks)
10. [Artifacts](#10-artifacts)
11. [Sessions](#11-sessions)
12. [Git State — All Repos Everywhere](#12-git-state)
13. [Dependencies](#13-dependencies)
14. [Failed Attempts (Don't Repeat)](#14-failed-attempts)
15. [Security Warnings](#15-security-warnings)
16. [Master Next Steps](#16-master-next-steps)
17. [Recreation Guide](#17-recreation-guide)

---

## 1. User Identity

- **Email**: vishnutuition0206@gmail.com (identity only — NEVER send to external services)
- **GitHub org**: AkrasiaNexus
- **Local Windows username**: Lucky (`C:\Users\Lucky`)
- **Location**: Abu Dhabi, UAE (Asia/Dubai)
- **Phone**: Samsung S23 (CrossDevice sync at `CrossDevice\Vishnu's S23`)
- **Budget**: student, AED currency, free/cheap
- **School**: financial literacy club, school sustainability projects
- **Team**: "Team MAIA Racing" (F1 in Schools, car "Hermes V1")
- **Hardware**: Asus laptop (Windows), Creality K1 3D printer, TP-Link Kasa smart home
- **Software**: VS Code, OrcaSlicer, conda/miniconda3, Opera browser, Epic Games
- **Interests**: AI/ML, design, startups, anime, hip-hop/rap (Miles Morales), gaming, sneakers, privacy/VPNs, home server, trading bots

---

## 2. Machine Map

| Machine | Role | OS | Storage |
|---------|------|-----|---------|
| **Asus laptop** (`C:\Users\Lucky`) | Primary dev machine | Windows | Local disk (old drive being retired) |
| **Cloud** (Claude Code) | Cloud dev + automation | Linux container | Ephemeral (push to GitHub to persist) |
| **Samsung S23** | Phone, gallery sync | Android | CrossDevice folder on laptop |
| **Bridge env** `Asus:Projects:fb59` | Cloud ↔ laptop link | — | env_01UCaieAz6rfExpugSvu1QRB |

---

## 3. Project Universe (Every Project, Everywhere)

### TIER 1 — Active, with code

#### 3a. ADA V2 / Jarvis (AI Desktop Assistant)
The main project. TWO versions exist:

| | **Cloud (ADA V2)** | **Local (Jarvis v0.3)** |
|---|---|---|
| **Path** | `github.com/AkrasiaNexus/nexus` | `C:\Users\Lucky\OneDrive-Old\Jarvis` |
| **Stack** | Electron + React + Python, Gemini 2.5 Native Audio, MediaPipe, build123d, Playwright, python-kasa | Python, 55 handlers, computer-use brain ladder (Sonnet→Gemini Pro→Flash→Ollama VL) |
| **Status** | Working prototype | Working: media keys, launcher, chat. Broken: computer-use (no brain reachable) |
| **Git** | GitHub `AkrasiaNexus/nexus` main branch | `master` @ `5e64d03`, no remote, **every file committed** |
| **Key rule** | Don't write Nexus code yourself — Jarvis self-modifies via `forge_change` | Media-key handlers written but dead (not in `REGISTRY`) |
| **Active files** | `backend/ada.py`, `src/App.jsx` | `handlers.py` (REGISTRY), `computer_use.py` (brain ladder), `panel.py` (localhost:47311) |

**Local Nexus (old)**: `OneDrive-Old\Nexus` — superseded by Jarvis v0.3. 14 GB committed on `feature/command-center` @ `2086cbb6`. Roadmap in `docs/JARVIS_ROADMAP.md`. Has nested repos whose `.git` folders were moved to `_nested_git_history/`. **Cannot go to GitHub as-is** (32 zips + large binaries over 100 MB).

#### 3b. EcoSphere AI (School Sustainability App)
| | **Cloud** | **Local** |
|---|---|---|
| **Path** | `nexus/ecosphere/` on GitHub | Not on local yet — pull from GitHub |
| **Stack** | Next.js 14, Supabase, CLIP ViT-B/32 scanner, anime.js landing |
| **Status** | Phases 2–9 done, NOT deployed. Deploy checklist not completed. |
| **Local run** | `cd ~/nexus/ecosphere && npm install && npm run dev` → localhost:3000 (password `eco12345`) |
| **Supabase** | Mumbai dev: `wycmuulmuleaxxrmmyiv.supabase.co` |
| **Brand** | charcoal #0b0d0c, forest #1e3a28, leaf #a2d47e |
| **Landing** | 10-chapter cinematic scroll, CSS-3D phone, generative sound |

#### 3c. Lore (Abu Dhabi Spot-Finding App)
| | **Cloud** |
|---|---|
| **Branch** | `claude/zen-ramanujan-ouxg54` (123 commits) |
| **Live** | https://claude.ai/artifact/LwNwhfV2J2aWaz7CTd35DH (**PUBLIC**) |
| **Phone** | https://claude.ai/artifact/1eNFa5FXoXMtDnk4X8WMez (**PUBLIC**) |
| **Daily trigger** | 12:37 PM Dubai, adds 1–2 spots/day |
| **Features** | 30+ spots, phone build, search, 9 themes, regions, date spots, day planner, walkthrough with voice/rings, pitch slides |
| **Tests** | `lore/test/*.test.js` (Playwright) |
Not on local yet.

#### 3d. SSG Property Manager (Family Hotel + Marriage Hall)
| | **Local only** |
|---|---|
| **Path** | `C:\Users\Lucky\OneDrive-Old\ssg-property-manager` |
| **Stack** | Flask |
| **Status** | Booking source, UPI, Excel report done. Waiting on family's Excel sheets for exact fields. Hotel and hall bills must stay separate. |
| **Git** | `master` @ `cdc21fa`, **every file committed** including `instance/` DB. No remote. |
| **Key doc** | `docs/2026-08-01-billing-formats.md` |
Not in cloud. Needs a private remote.

#### 3e. Verdict (Checkout Dark Pattern Detector)
| | **Cloud** |
|---|---|
| **What** | Browser extension that audits online checkouts |
| **Brand** | ink #0B1220, green #19E39A, red #FF5A5F; Sora / Manrope / JetBrains Mono |
| **Landing** | Vite project on branch `claude/stoic-faraday-sn1r1f` |
| **Prototype** | https://claude.ai/artifact/SreKDLXgPY81yz7Q7bYefY |
| **Logo** | Still being chosen (not a checkmark) |

#### 3f. VoiceOS Clone / SpeakoFlow
| | **Local** |
|---|---|
| **Path** | `C:\Users\Lucky\VoiceOS-Clone\speakoflow` |
| **Stack** | Tauri 2 (Rust + web), forked from SpeakoFlow |
| **Branch** | `voiceos/os-control` |
| **Status** | Missing: injector sidecar, active-window listener, MCP client, Agent-S brain |
| **Key fix** | 2026-10-24: opaque assistant panel on hybrid GPU |
| **Rule** | Don't build from scratch — fork SpeakoFlow |
Not in cloud (archived "Voice OS open source" session exists).

#### 3g. Idiolect (Personal Vocabulary System)
| | **Cloud** |
|---|---|
| **Branch** | `claude/zen-ramanujan-ouxg54` |
| **Features** | Instagram DM parsing, local LLM eval (Qwen2.5/3.5, Gemma 4), context rules (its/ill), private learn mode, stretched word handling, 15+ slang terms |
| **Tests** | test2 with 18 held-out messages |

#### 3h. Nudge (Planner/Scheduler) — NEW
| | **Cloud** |
|---|---|
| **Branch** | `claude/zen-ramanujan-ouxg54` |
| **Features** | Mascot secretary, quest board, time-tracks, daily time/deadline input, one-model planner |
| **Powered by** | Idiolect (Unicode-safe) |

#### 3i. Idiolex (Reel Content Creation) — NEW
| | **Cloud** |
|---|---|
| **Branch** | `claude/nice-cerf-d8cvjo` |
| **Work** | Demo gif, reference breakdowns, reel 1 script, sound pipeline + voice lines, A/B results |
| **Note** | 3D film renders kept local |

#### 3j. Donna Paulsen (Suits AI)
| | **Cloud** |
|---|---|
| **Branch** | `claude/serene-davinci-c0ox6c` |
| **Artifacts** | https://claude.ai/artifact/4sLN8upzKBLGtEpwKF3E53, https://claude.ai/artifact/Eig4tD3yVEsSwHn3iTywbf |
| **Status** | BLOCKED — needs `ollama pull` + `bench-models.mjs` locally in `~/Projects/nexus/donna` |
| **Recent** | Benchmark fixes, Siri-like orb, session warnings, AM/PM fix |

#### 3k. ReelWatcher
| | **Local only** |
|---|---|
| **Path** | `C:\Users\Lucky\ReelWatcher\reels.py` |
| **What** | Categorises 611 saved IG reels (frames + speech extraction) |
| **Env** | `.venv-vl` + RIFE |
| **Git** | None |
Not in cloud. Single script.

### TIER 2 — Shipped / Reference

#### 3l. Cool Kicks (Custom Sneakers)
- **Deployed**: https://coolkicks-custom-sneakers.netlify.app
- **Hosting**: Netlify, team "Lori Kids"

#### 3m. Hermes V1 (Team MAIA Racing)
- **Artifact**: https://claude.ai/artifact/WKr1KK4eap1sx6k1iB2u8d (**PUBLIC**)
- **Scroll story rebuild**: branch `claude/admiring-lamport-ni2cfj`

#### 3n. Lori Kids (Nutrition App)
- **Cloud artifacts**: Presentation (**PUBLIC**), Landing (**PUBLIC**)
- **Local**: empty folders at `Documents\lori-app`, `lori-site`; real files on Desktop: `Lori_Kids_Website.html`, `Lori_Presentation.pptx`
- **TODO**: move Desktop files into the folders or delete the empties

#### 3o. Private Repo — AkrasiaNexus/Nxs
- Nexus copy with Ada code excluded (for OSS sharing)
- 11 branches copied

### TIER 3 — Lost / Abandoned / Empty

| Project | Status |
|---------|--------|
| **TradingBot** | **LOST** — not on disk, may be on old drive. Find before wiping. |
| Nexus2 attempt | Abandoned, 5 files at `OneDrive-Old\Nexus2.attempt1_no_agents` |
| Second Brain | Empty folder at `Documents\Second Brain` |
| ZoeyOS | Config only at `ZoeyOS\.config\workspace.json`, Desktop shortcut exists |

### TIER 4 — Third-Party Clones (re-clonable)

| Clone | Path | Notes |
|-------|------|-------|
| TradingAgents | local | Reference |
| FinRL | local | Reference (was nested in old Nexus) |
| FinGPT | local | Reference (was nested in old Nexus) |
| hermes-agent | local | Reference |
| agency-agents | local | Reference |
| open-generative-ai | local | Media gen GUI; Muapi key at `~\.open-generative-ai.muapi_key` |
| ada_v2 | local | Jarvis reference; 7 dirty files, has `.env` |
| Xray-windows-64 | local | Proxy tool, has `config.json` |

---

## 4. Standing Preferences

Full `CLAUDE.md` is in the repo (304 lines on main). The essentials:

- **Address**: "big boy" every reply
- **Tone**: casual, Boss persona, terse
- **Always ON**: Ponytail (full), Karpathy guidelines, Impeccable design, Scroll-story for websites, EcoSphere deploy gate, ECC prompt defense, Ruflo v3.82.1, Harness²
- **Mandatory**: TDD (80%+), security review (pre-commit), code review (every change)
- **Commits**: conventional `<type>: <description>`
- **Model routing**: Haiku (lightweight) → Sonnet (main) → Opus (deep)
- **Don't write Nexus code yourself** — Jarvis self-modifies
- **Research with real tools** — Firecrawl/Exa, not memory
- **6-Rung Ladder**: Skip → Reuse → Stdlib → Installed dep → One-liner → Minimum code

---

## 5. Slang / Vocabulary

| Term | Meaning |
|------|---------|
| big boy | how Claude addresses the user |
| Boss | Claude's persona |
| wsp | what's up |
| alr | alright |
| jus | just |
| u | you |
| nvm | nevermind |
| rnn | right now |
| tmrv | tomorrow |
| para/paras | paragraph(s) |
| fuckass | insult like dumbass (do NOT censor) |
| bitchass | stays as written |
| deadass | seriously/for real |
| huzz | attractive girls |
| chammak | Emirati/Hindi slang |
| gwat, ajd, barly, adek | user-confirmed slang |
| calma | calm down |
| wahda | Al Wahda area / "one" in Arabic |
| dumbo, mbb | stays as written |
| realll, yeaa, frrr, tooo, byeeee | stretched for emphasis → read as plain word |

Don't correct the user's spelling (tommorow, nmothing, etc). Don't sanitize language.

---

## 6. Skills & Agents

### Skills (committed to repo — 9)
ponytail (full), ponytail-review, ponytail-audit, ponytail-debt, ponytail-gain, ponytail-help, karpathy-guidelines, impeccable, scroll-story

### Skills (auto-installed on session start — 8 repos)
CLI-Anything, rea-video, MotionSites, Motion Forge (7 skills), Hallmark, Hue, Interface Design, Better Typography

### Skills (separately auto-installed)
gstack v1.107.0.0

### Agents (17 total)
| Agent | Model | Purpose |
|-------|-------|---------|
| architect | opus | System design decisions |
| planner | opus | Implementation plans |
| code-reviewer | opus | Post-change quality review |
| security-reviewer | opus | Security audit |
| tdd-guide | opus | RED→GREEN→REFACTOR |
| build-error-resolver | sonnet | Fix build errors |
| code-simplifier | sonnet | Simplify code |
| performance-optimizer | sonnet | Performance tuning |
| e2e-runner | sonnet | Playwright E2E |
| pr-test-analyzer | sonnet | PR test coverage |
| refactor-cleaner | sonnet | Dead code cleanup |
| silent-failure-hunter | sonnet | Find swallowed errors |
| impeccable-finish-reviewer | — | Build vs direction contract |
| impeccable-documenter | — | DESIGN.md from shipped artifact |
| impeccable-asset-producer | — | Raster assets from mocks |
| impeccable-manual-edit-applier | — | Copy-edit batches |
| impeccable-motion-reviewer | — | Motion continuity/timing |

---

## 7. Settings & Hooks

`.claude/settings.json` pipeline:
- **SessionStart**: impeccable detector (5s) → gstack install (120s) → 8 skill repos install (300s)
- **PostToolUse** (Edit|Write): impeccable check (5s)
- **Stop**: impeccable deep pass (30s) → gstack timeline (5s) → gstack skill-contract (10s)
- **PreToolUse** (Bash): gstack destructive guard (10s)

---

## 8. Environments & Credentials

### Cloud environments
| ID | Name | Kind | Notes |
|----|------|------|-------|
| `env_01E1WkcwQmFoG4CGnpUYgHZC` | **fun time** | cloud | Current. Unrestricted network. |
| `env_01TUwg9XSKaU2DC6sszqr7cu` | Default | cloud | Default trusted |
| `env_011Fas7mbdNXgeQNfyg6DqfQ` | dani | cloud | Personal |
| `env_01UCaieAz6rfExpugSvu1QRB` | Asus:Projects:fb59 | bridge | Laptop bridge |

### Cloud network secrets (proxy-injected, values NOT exportable)
| Host | Service |
|------|---------|
| api.firecrawl.dev | Firecrawl |
| api.netlify.com | Netlify |
| api.supabase.com | Supabase (account) |
| api.vercel.com | Vercel |
| wycmuulmuleaxxrmmyiv.supabase.co | Supabase (EcoSphere) |

### "fun time" setup script
```bash
uv tool install -q graphifyy==0.9.113
uv tool install -q -p 3.13 serena-agent==2.1.0
uv tool install -q -p 3.13 "git+https://github.com/NVIDIA/skillspector.git@48e0f942ea1f5fdb7aa096a6f65a0adeda2ecc4e"
uv tool install -q -p 3.13 "headroom-ai[mcp]==0.44.0"
npm i -g --silent @beads/bd@1.3.4
```

### Local secrets (on laptop, NOT in cloud)
| What | Where |
|------|-------|
| Gemini API key | `OneDrive-Old\Jarvis\.env`, `OneDrive-Old\Nexus\.env`, `ada_v2\.env` |
| Various credentials | Nexus git history: `CREDENTIALS.md`, `data/*credentials*.json`, `.spotify_token.json` |
| Muapi key | `~\.open-generative-ai.muapi_key` |
| SSG DB | `ssg-property-manager\instance\` (committed) |
| Xray config | `Xray-windows-64\config.json` |

---

## 9. Scheduled Tasks

| Task | Schedule | What |
|------|----------|------|
| **Lore daily spot hunt** | 12:37 PM Dubai daily | Adds 1–2 Abu Dhabi spots, verifies routes, commits, updates artifact |
| **Monthly design reference check** | 1st of month, 6:23 PM Dubai | Checks anime.js, GSAP, Rive, Spline, Manus, Watermelon UI for updates |

---

## 10. Artifacts

### PUBLIC (5)
| Title | URL |
|-------|-----|
| Lore Abu Dhabi | https://claude.ai/artifact/LwNwhfV2J2aWaz7CTd35DH |
| Lore phone | https://claude.ai/artifact/1eNFa5FXoXMtDnk4X8WMez |
| EcoSphere AI | https://claude.ai/artifact/Dee71qkcoZSHYRWKat68ie |
| Hermes V1 · Team MAIA Racing | https://claude.ai/artifact/WKr1KK4eap1sx6k1iB2u8d |
| Lori — Kids Nutrition Presentation | https://claude.ai/artifact/WVd5qd15o2zExoCErL9ypG |
| Lori Kids — Gamified Learning | https://claude.ai/artifact/GQSmGGWkZ9n5NmXL5oV9fn |

### PRIVATE (30+)
Lore pitch answers, Lore 6-min pitch, Lore look directions, Lore for Abu Dhabi, Lore pitch, AkrasiaNexus Projects, Donna (v1 + v2), Night Shift Brief, Real Price, Cool Kicks, RAPTOR Round by Round, EcoSphere (early), EcoSphere Icon Options, MP3 Player Hunt UAE, Athletic Program, Gaming Chair Guide UAE, Laptop Repair Flashcards, Micro-Review Spirited Away, Micro-Fiction The Orange Spiral, REALITY Home Server Setup, Port-Block Escape Map, Tailscale Home Exit, Free VPN Trust Map, Niche Privacy Tunnels, Across Brooklyn, Pitch Day Guidelines, Plant Monitor (data log + observations + flowchart), Chemistry Research Build-Kit

Full URLs in `HANDOFF.md` §13.

---

## 11. Sessions

### Active / Blocked
| Session | Status | Action needed |
|---------|--------|--------------|
| Cloud to local data transfer | RUNNING | This session |
| Free AI/CS career courses | BLOCKED | "do you know Python already?" |
| Donna Paulsen | BLOCKED | `ollama pull` + `bench-models.mjs` locally |
| Vinyl for Mac app copy | BLOCKED | Pick: build, free alternatives, or buy |
| Session context handoff | BLOCKED | Deck export to Google Slides |

### Completed (key ones)
Claude for OSS project (private Nxs repo), Plant moisture monitoring, Lore spot review (pitch slides), AI-powered waste management (PR #4 merged), Cool Kicks (Netlify deployed), Idiolect (vocabulary), Auto-download ECC Ruflo (29+9 skills), Creative design taste building (monthly routine)

Full list in `HANDOFF.md` §14.

---

## 12. Git State

### Cloud repos (GitHub)
| Repo | Default branch | Head |
|------|----------------|------|
| `AkrasiaNexus/nexus` | main | `62da69c` |
| `AkrasiaNexus/Nxs` | main | (private, no Ada code) |

**12 remote branches** on nexus — see `HANDOFF.md` §15 for full table.

### Local repos (laptop, NO remotes)
| Repo | Path | Branch | Head | Size |
|------|------|--------|------|------|
| **Jarvis v0.3** | `OneDrive-Old\Jarvis` | `master` | `5e64d03` | normal |
| **Nexus (old)** | `OneDrive-Old\Nexus` | `feature/command-center` | `2086cbb6` | **14 GB** |
| **SSG Property Manager** | `OneDrive-Old\ssg-property-manager` | `master` | `cdc21fa` | normal |
| **SpeakoFlow** | `VoiceOS-Clone\speakoflow` | `voiceos/os-control` | — | has upstream remote |

### Local repos (clones with remotes)
ada_v2 (7 dirty, has .env), VoiceOS-Clone\jarvis (2 dirty)

---

## 13. Dependencies

### Cloud (ADA V2 root)
- Node: react 18.2, three 0.160, framer-motion 11, electron 28, vite 5.1, tailwindcss 3.4
- Python: fastapi, google-genai, opencv-python, pyaudio, playwright, python-kasa, mediapipe, build123d

### Cloud (EcoSphere)
- next 14.2.15, @supabase/ssr, animejs 4.5.0, @huggingface/transformers 4.3.2, vitest, typescript 5

### Local (Jarvis v0.3)
- Python handlers + computer_use brain ladder
- Needs: Anthropic key OR `ollama pull qwen2.5vl:7b`

### Local (SSG)
- Flask

### Local (SpeakoFlow)
- Tauri 2 (Rust + web)

### Local runtime
- miniconda3 installed
- `.venv-vl` for ReelWatcher (with RIFE)

---

## 14. Failed Attempts (DON'T REPEAT)

From Legion (local):
- Regex handler per app → whack-a-mole. Use regex only for universal OS ops; app-specific → computer_use
- Single-model brain → no common sense. Fix: subagent dispatch (`delegate_to_agent`)
- OpenClaw doesn't work for this user
- OmniRoute, MetaGPT, ruflo = shelfware. Don't build on them
- Spotify deep links don't play, window title matching breaks, media keys get stolen
- Building VoiceOS from scratch was rejected → fork SpeakoFlow instead

From Cloud:
- Corniche, Grand Mosque, etc. rejected for Lore (full rejection list in HANDOFF.md §5d)
- "Mina Rocks" is unverified — don't add to Lore

---

## 15. Security Warnings

### Local repos — secrets in git history
- **Nexus**: `CREDENTIALS.md`, `data/*credentials*.json`, `.spotify_token.json`, `.env`
- **Jarvis v0.3**: `.env` (Gemini key)
- **SSG**: `.env`, `instance/` DB
- **NEVER push these publicly**. For private remotes: scrub first or rotate keys.

### Local — large files block GitHub
- Nexus has 32 backup zips + `kokoro-v1.0.onnx`, `graph.json`, `electron.exe` (each >100 MB)
- Needs Git LFS, different host, or history rewrite

### Cloud
- Cloud network secrets are proxy-injected, never exportable
- Email is identity only — never send to services
- No hardcoded secrets in code — env vars only

---

## 16. Master Next Steps

### URGENT (before wiping old drive)
1. [ ] **Find TradingBot** on the old drive → copy to `C:\Users\Lucky\TradingBot`
2. [ ] Back up Jarvis, Nexus (old), SSG to external storage or private remotes (after scrubbing secrets)

### LOCAL SETUP (when laptop arrives)
3. [ ] Clone cloud nexus: `git clone https://github.com/AkrasiaNexus/nexus.git`
4. [ ] Fetch all branches: `git fetch origin` + checkout each (see HANDOFF.md §18 Step 8)
5. [ ] Install tools: `uv tool install graphifyy==0.9.113` + rest of setup script
6. [ ] Run `.claude/scripts/install-skill-repos.sh`
7. [ ] Set up .env files (Gemini key, Supabase keys, etc.)
8. [ ] `cd ecosphere && npm install` → test at localhost:3000
9. [ ] Recreate triggers (Lore daily + monthly design check) in Claude Code CLI

### LOCAL PROJECTS
10. [ ] Jarvis: wire media-key handlers into `REGISTRY` in `handlers.py`
11. [ ] Jarvis: unblock computer-use — pick a brain (Anthropic key or `ollama pull qwen2.5vl:7b`)
12. [ ] SSG: get family's Excel sheets, match fields exactly
13. [ ] VoiceOS/SpeakoFlow: injector sidecar → active-window listener → MCP client
14. [ ] Move Lori files from Desktop into `Documents\lori-app` / `lori-site` or delete empties

### CLOUD PROJECTS
15. [ ] Merge `intelligent-hawking` branch (CLAUDE.md §19 monthly reference check) to main
16. [ ] EcoSphere: complete deploy checklist items → deploy
17. [ ] Donna: `ollama pull` + `bench-models.mjs` to unblock
18. [ ] Answer "do you know Python already?" in Free AI/CS session

---

## 17. Recreation Guide

### From scratch (new machine)
```bash
# 1. Clone the cloud repo (gets ~95% of everything)
git clone https://github.com/AkrasiaNexus/nexus.git
cd nexus
git fetch origin

# 2. Install Claude Code
npm install -g @anthropic-ai/claude-code

# 3. Install environment tools
uv tool install graphifyy==0.9.113
uv tool install -p 3.13 serena-agent==2.1.0
uv tool install -p 3.13 "git+https://github.com/NVIDIA/skillspector.git@48e0f942ea1f5fdb7aa096a6f65a0adeda2ecc4e"
uv tool install -p 3.13 "headroom-ai[mcp]==0.44.0"
npm i -g @beads/bd@1.3.4

# 4. Auto-install skill repos
.claude/scripts/install-skill-repos.sh

# 5. Set up env vars
cp .env.example .env        # add GEMINI_API_KEY
cp ecosphere/.env.example ecosphere/.env  # add Supabase keys

# 6. Install deps
npm install                 # root (ADA V2)
cd ecosphere && npm install # EcoSphere

# 7. Python env (for ADA V2)
conda create -n ada_v2 python=3.11 -y && conda activate ada_v2
pip install -r requirements.txt
playwright install chromium

# 8. Checkout all branches
for b in zen-ramanujan-ouxg54 friendly-newton-84zzos nice-cerf-d8cvjo \
         serene-davinci-c0ox6c admiring-lamport-ni2cfj stoic-faraday-sn1r1f \
         exciting-knuth-vydm5n intelligent-hawking-hbrkv7; do
  git checkout "claude/$b"
done
git checkout main
```

### Local-only projects (copy from backup)
- Jarvis v0.3 → wherever you keep projects
- SSG Property Manager → same
- ReelWatcher → same
- VoiceOS/SpeakoFlow → same (or re-clone from upstream fork)

### What only lives in the cloud (can't git clone)
- API key values → re-enter locally
- Artifact URLs → still work from your account
- Session history → captured in this doc
- Scheduled tasks → recreate in CLI
- Cloud network secrets → re-add via `request_credential` or env vars

---

## BOTTOM LINE

**Two worlds, one brain.**
- `git clone AkrasiaNexus/nexus` = cloud projects, all skills, all agents, all configs, all docs
- Local backup = Jarvis v0.3, SSG, old Nexus, ReelWatcher, SpeakoFlow, TradingBot (if found)
- This file + HANDOFF.md + LEGION_HANDOFF.md = every detail of both

The repo is the brain. CLAUDE.md is the personality. This doc is the map.
