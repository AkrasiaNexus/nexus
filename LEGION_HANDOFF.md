# LEGION HANDOFF — C:\Users\Lucky (whole home folder)

Snapshot 2026-12-19. Almost every folder shows today's timestamp: the machine was restored or migrated today (see `.claude.json.pre-restore.bak`). Read this first, then the section for the project you're resuming.

## 1. Goal
Keep track of every active project in the home folder: where it lives, how far along it is, and what to do next. The old hard drive is being retired, so everything needed must live on this disk.

## 2. Current state (per project)

### Your own projects
| Project | Path | State | Git |
|---|---|---|---|
| **Jarvis v0.3** (voice + computer-use assistant) | `OneDrive-Old\Jarvis` | Working: media keys, launcher, chat. Not working: computer-use (no brain reachable: no Anthropic key, Gemini Pro over quota, Flash 503, `qwen2.5vl:7b` not pulled). The media-key handlers are written but never added to `REGISTRY` (dead code). | `master` @ `5e64d03`. **Every file committed.** No remote |
| **Nexus** (older Jarvis + second brain) | `OneDrive-Old\Nexus` | Superseded by Jarvis v0.3. Roadmap in `docs/JARVIS_ROADMAP.md`. | `feature/command-center` @ `2086cbb6`. **Every file committed** (all 14 GB, nothing left). No remote |
| Nexus2 attempt | `OneDrive-Old\Nexus2.attempt1_no_agents` | Abandoned experiment, 5 files | none |
| **SSG Property Manager** (Flask, hotel + marriage hall) | `OneDrive-Old\ssg-property-manager` | Booking source, UPI and the Excel report are done. Still waiting on the family's Excel sheets for exact fields. Hotel and hall bills must stay separate (`docs/2026-08-01-billing-formats.md`). | `master` @ `cdc21fa`. **Every file committed**, including `instance/` DB. No remote |
| **VoiceOS clone** | `VoiceOS-Clone\speakoflow` | SpeakoFlow fork (Tauri 2), branch `voiceos/os-control`. Missing: injector sidecar, active-window listener, MCP client, Agent-S brain. | clean, remote = upstream fork |
| VoiceOS ref | `VoiceOS-Clone\jarvis` | Upstream `isair/jarvis` clone, used for reference | 2 dirty |
| **ReelWatcher** | `ReelWatcher\reels.py` | Categorises the 611 saved IG reels (OpenCLI saved-all in Opera, then frames + speech). Also has the `.venv-vl` env and RIFE. | none |
| ZoeyOS | `ZoeyOS\.config\workspace.json` | Config only. Desktop shortcut "Zoey OS" exists. | none |
| Lori | `Documents\lori-app`, `lori-site` (both **empty**); real files on Desktop: `Lori_Kids_Website.html`, `Lori_Presentation.pptx` | Folders were created but the content never landed in them | none |
| Second Brain | `Documents\Second Brain` | Empty | none |
| **TradingBot** | memory says `~\TradingBot`, but it **is not on disk** | Lost in the migration, or still on the old drive | n/a |

### Third-party clones (reference or tools only, re-clonable)
`TradingAgents`, `FinRL`, `FinGPT`, `hermes-agent`, `agency-agents`, `open-generative-ai` (media gen GUI; Muapi key in `~\.open-generative-ai.muapi_key`), `ada_v2` (Jarvis reference; 7 dirty, has a `.env`), `Xray-windows-64` (proxy, has `config.json`).

### Not projects
`Vishnu-Old` (old Windows profile copy), `OneDrive-Old\Vishnu`, `Documents`, `Pictures`, `CrossDevice\Vishnu's S23` (phone gallery; a duplicate-photo cleanup ran last session), `Epic Games`, `miniconda3`, `nexus-v1\venv`, dot-folders (tool configs).

## 3. Active files
- `OneDrive-Old\Jarvis\handlers.py`: handler `REGISTRY`; the media-key handlers need wiring in here
- `OneDrive-Old\Jarvis\computer_use.py`: CU brain ladder (Sonnet, then Gemini Pro, then Flash, then Ollama VL), capped at 500¢/month
- `OneDrive-Old\Jarvis\panel.py`: web panel at `localhost:47311`
- `OneDrive-Old\ssg-property-manager\app\`: the Flask app; billing tests are in the root `test_*.py` files
- `VoiceOS-Clone\speakoflow\src-tauri\`: the Rust side of the VoiceOS fork

## 4. Changes made
- 2026-12-19 (this session):
  - Jarvis: `git init`, then everything committed, runtime `data/` and caches included.
  - SSG: the 9 pending changes committed (hotel/hall views, uploads, overstay test), then every remaining file.
  - Nexus: the `.gitignore` had been cut down to just `.env` and was restored to its original allowlist. `voice/` and `ui/` source committed (`91fc0ed`), then a commit of all 14 GB started.
  - Nexus nested repos: the `.git` folders of `$D`, `agent-reach`, `FinGPT`, `FinRL`, `jarvis` and `Wiki` were **moved** (not deleted) to `Nexus\_nested_git_history\<name>.git` so their contents and history are in the Nexus commit. To undo, move each one back to `<folder>\.git` (`_D.git` goes back to `$D\.git`).
  - Earlier today: machine restore/migration, S23 duplicate-photo cleanup, OBS recording and 360 removed.
- 2026-10-24: speakoflow fix: opaque assistant panel on hybrid GPU
- 2026-09-06: Jarvis v0.3 rebuilt fresh with the computer-use ladder and 55 handlers
- 2026-08-05: SSG booking source, UPI account, consolidated Excel report

## 5. Failed attempts (don't repeat)
- A regex handler for every app turned into whack-a-mole. Regex only for universal OS ops; everything app-specific goes to computer_use.
- A single-model brain lacked common sense. Fix: subagent dispatch (`delegate_to_agent`), not a rewrite.
- OpenClaw doesn't work for this user. Don't propose it.
- OmniRoute, MetaGPT and ruflo turned out to be shelfware or not really installed. Don't build on them.
- Spotify deep links don't play, matching windows by title breaks, media keys get stolen.
- Building VoiceOS from scratch was rejected; fork SpeakoFlow instead.

## Warnings
- **Secrets are in git history now**: in Nexus (`CREDENTIALS.md`, `data/*credentials*.json`, `.spotify_token.json`, `.env`) and in Jarvis/SSG wherever `.env` exists. Fine locally. **Never push these repos publicly**; for a private remote, scrub them first or rotate the keys.
- **Nexus can't go to GitHub as-is**: 32 backup zips plus `kokoro-v1.0.onnx`, `graph.json` and `electron.exe` are each over 100 MB. You'd need Git LFS, a different host, or a history rewrite.

## 6. Next steps (in order)
1. ~~Confirm the Nexus commit finished~~ done: `2086cbb6`, 0 files left.
2. **Find TradingBot** on the old drive before wiping it, and copy it to `C:\Users\Lucky\TradingBot`.
3. Back up off this disk: copy the three repo folders to external or cloud storage (or push to private remotes after scrubbing secrets).
4. Move the Lori files from the Desktop into `Documents\lori-app` / `lori-site`, or delete the empty folders.
5. Jarvis: add the media-key handlers to `REGISTRY`, then unblock computer-use by picking one brain (an Anthropic key, or `ollama pull qwen2.5vl:7b`).
6. SSG: get the Excel sheets from family, then match the fields exactly.
7. VoiceOS: injector sidecar, then active-window listener, then MCP client.
