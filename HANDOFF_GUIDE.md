# HOW TO MAKE A HANDOFF — Replication Guide

> This doc explains exactly how `HANDOFF.md` was built, what the user wants captured, and how to run the same audit from a local machine to produce a local handoff that merges with this one.

---

## WHAT THE USER WANTS

**LITERALLY EVERYTHING.** Not a summary. Not highlights. Everything.

Specifically:
1. Every project — name, tech stack, status, branch, what's done, what's blocked
2. Every skill installed — committed AND auto-installed, what each does
3. Every agent — name, model, purpose, any recent changes
4. Every hook/setting — what fires when, the full pipeline
5. Every artifact — URL, title, public/private, what it is
6. Every session — title, status, key context/last action, blocked reasons
7. Every trigger/scheduled task — ID, cron, what it does, last run status
8. Every environment — ID, name, kind, setup script contents
9. Every credential/secret — host + header (never values), what service it's for
10. Every branch — name, what's on it, commit count, key commits
11. Every slang term / vocabulary — the user's actual words, meanings, don't censor
12. Every communication preference — how to talk, address format, tone, references
13. Every standing rule — from CLAUDE.md, what's always ON
14. Every dependency — package.json + requirements.txt versions
15. Every doc — deploy checklists, scanner docs, story docs
16. Full recreation steps — git clone → install → env vars → triggers → run
17. What CAN'T transfer — secrets, artifacts, sessions, bridge envs
18. A changelog — what changed since last audit

The bar: if someone clones the repo and reads HANDOFF.md, they can rebuild the entire working setup with zero context from prior conversations.

---

## HOW I BUILT THE CLOUD HANDOFF

### Step 1: Read the standing config
```
Read CLAUDE.md                              # All rules, preferences, sections
Read .claude/settings.json                  # All hooks
Read .impeccable/config.json                # Design detector config
ls .claude/agents/                          # All agent files
ls .claude/skills/                          # All committed skills
cat .claude/scripts/install-skill-repos.sh  # Auto-install script
```

### Step 2: Audit git state
```
git branch -r --sort=-committerdate        # All remote branches
git log origin/main --oneline -20          # Main branch history
git log origin/<branch> --oneline -10      # Per-branch history (each branch)
git diff <old-main>..<new-main> --stat     # What changed on main since last audit
```

For each branch, I checked:
- What project it belongs to
- Key commits (features, fixes)
- Total commit count
- Whether it's merged or still active

### Step 3: Audit cloud platform state
```
list_sessions (limit 30+)                  # All sessions with status + last action
list_triggers                              # All scheduled tasks
list_environments                          # All environments
get_environment (for the active one)       # Setup script, network policy, secrets
list_artifacts                             # All published pages
```

### Step 4: Read new/changed files on other branches
```
git show origin/<branch>:CLAUDE.md         # Check if CLAUDE.md differs per branch
git show origin/<branch>:.claude/agents/<new>.md  # Read new agent definitions
git show origin/<branch>:<path>            # Any file that matters on a branch
```

### Step 5: Cross-reference against previous handoff
Read the old HANDOFF.md line by line and check:
- Is every item still accurate?
- What's new that wasn't there before?
- What changed (status, content, public/private)?
- What was removed or renamed?

### Step 6: Write the updated handoff
Structure (this exact order):
1. User identity & personality
2. Standing preferences (CLAUDE.md summary)
3. Slang / vocabulary
4. Repository structure (tree)
5. Projects (each with tech, status, branch, what's new)
6. Skills (committed + auto-installed + platform)
7. Agents (table with model + purpose)
8. Settings & hooks (what fires when)
9. Impeccable config
10. Environments (table + setup script)
11. Network secrets (host + header, never values)
12. Scheduled tasks (ID, cron, what it does, last run)
13. Artifacts (table with URL, public/private, notes)
14. Sessions (table with status + key context)
15. Git state (branches table, main commits, remote branches)
16. Dependencies (package versions)
17. Key docs
18. Full recreation steps (numbered, copy-paste ready)
19. What can't transfer (table: what, where, how to recreate)
20. Changelog (if re-audit: what changed since last time)
21. Bottom line (the "95% from git clone" summary)

### Step 7: Commit and push
```
git add HANDOFF.md
git commit -m "docs: re-audit HANDOFF.md with everything since <date>"
git push -u origin <branch>
```

---

## HOW TO MAKE THE LOCAL HANDOFF

Run this from your local machine (Asus laptop) to capture what the cloud doesn't have.

### What lives ONLY on your local machine:
1. **Actual API key values** — Gemini key, Supabase keys, Firecrawl key, Netlify token, Vercel token
2. **Conda environments** — `ada_v2` env, any other Python envs
3. **Local-only files** — anything in `~/Projects/` not pushed to GitHub
4. **Ollama models** — which models are pulled (`ollama list`)
5. **OrcaSlicer profiles** — 3D printer configs
6. **Kasa device IPs** — smart home device addresses
7. **Face auth data** — MediaPipe face landmark files
8. **Browser profiles** — any saved logins/sessions
9. **Claude Code local settings** — `~/.claude/settings.json` (global, not project)
10. **Claude Code memory** — `~/.claude/memory/` if it exists
11. **Local git state** — uncommitted work, stashes, local-only branches
12. **Hardware configs** — printer IP, webcam device path, mic device

### Script to gather local state:

```bash
#!/bin/bash
# Run this on your Asus laptop to generate LOCAL_HANDOFF.md
# Save as ~/gather-local-handoff.sh && chmod +x && ./gather-local-handoff.sh

OUT="$HOME/LOCAL_HANDOFF.md"
echo "# LOCAL MACHINE HANDOFF — $(hostname)" > "$OUT"
echo "> Generated $(date -Iseconds)" >> "$OUT"
echo "" >> "$OUT"

# 1. System info
echo "## System" >> "$OUT"
echo '```' >> "$OUT"
uname -a >> "$OUT" 2>&1
echo '```' >> "$OUT"
echo "" >> "$OUT"

# 2. Node / Python versions
echo "## Runtimes" >> "$OUT"
echo '```' >> "$OUT"
node -v >> "$OUT" 2>&1
npm -v >> "$OUT" 2>&1
python3 --version >> "$OUT" 2>&1
pip --version >> "$OUT" 2>&1
uv --version >> "$OUT" 2>&1 || echo "uv: not installed" >> "$OUT"
conda --version >> "$OUT" 2>&1 || echo "conda: not installed" >> "$OUT"
echo '```' >> "$OUT"
echo "" >> "$OUT"

# 3. Conda envs
echo "## Conda Environments" >> "$OUT"
echo '```' >> "$OUT"
conda env list >> "$OUT" 2>&1 || echo "no conda" >> "$OUT"
echo '```' >> "$OUT"
echo "" >> "$OUT"

# 4. Ollama models
echo "## Ollama Models" >> "$OUT"
echo '```' >> "$OUT"
ollama list >> "$OUT" 2>&1 || echo "ollama not installed" >> "$OUT"
echo '```' >> "$OUT"
echo "" >> "$OUT"

# 5. Git repos in Projects
echo "## Git Repos in ~/Projects" >> "$OUT"
for d in ~/Projects/*/; do
  if [ -d "$d/.git" ]; then
    echo "### $(basename "$d")" >> "$OUT"
    echo '```' >> "$OUT"
    (cd "$d" && git remote -v 2>/dev/null | head -2) >> "$OUT"
    (cd "$d" && git branch -a 2>/dev/null) >> "$OUT"
    (cd "$d" && git status -s 2>/dev/null | head -20) >> "$OUT"
    (cd "$d" && git stash list 2>/dev/null) >> "$OUT"
    echo '```' >> "$OUT"
    echo "" >> "$OUT"
  fi
done

# 6. Claude Code global settings
echo "## Claude Code Global Settings" >> "$OUT"
if [ -f "$HOME/.claude/settings.json" ]; then
  echo '```json' >> "$OUT"
  cat "$HOME/.claude/settings.json" >> "$OUT"
  echo '```' >> "$OUT"
else
  echo "No global settings.json found" >> "$OUT"
fi
echo "" >> "$OUT"

# 7. Claude Code memory
echo "## Claude Code Memory" >> "$OUT"
if [ -d "$HOME/.claude/memory" ]; then
  echo '```' >> "$OUT"
  ls -la "$HOME/.claude/memory/" >> "$OUT" 2>&1
  for f in "$HOME/.claude/memory/"*; do
    echo "--- $(basename "$f") ---" >> "$OUT"
    cat "$f" >> "$OUT"
    echo "" >> "$OUT"
  done
  echo '```' >> "$OUT"
elif [ -f "$HOME/.claude/CLAUDE.md" ]; then
  echo "Global CLAUDE.md:" >> "$OUT"
  echo '```' >> "$OUT"
  cat "$HOME/.claude/CLAUDE.md" >> "$OUT"
  echo '```' >> "$OUT"
else
  echo "No memory files found" >> "$OUT"
fi
echo "" >> "$OUT"

# 8. Global npm packages
echo "## Global npm Packages" >> "$OUT"
echo '```' >> "$OUT"
npm list -g --depth=0 >> "$OUT" 2>&1
echo '```' >> "$OUT"
echo "" >> "$OUT"

# 9. uv tools
echo "## UV Tools" >> "$OUT"
echo '```' >> "$OUT"
uv tool list >> "$OUT" 2>&1 || echo "no uv" >> "$OUT"
echo '```' >> "$OUT"
echo "" >> "$OUT"

# 10. .env files (names only, NOT values)
echo "## .env Files (structure only, no secrets)" >> "$OUT"
for f in $(find ~/Projects/nexus -name '.env' -not -path '*/node_modules/*' 2>/dev/null); do
  echo "### $f" >> "$OUT"
  echo '```' >> "$OUT"
  # Print only the key names, not values
  grep -oP '^[A-Z_]+(?==)' "$f" >> "$OUT" 2>/dev/null || echo "(empty or no matches)" >> "$OUT"
  echo '```' >> "$OUT"
done
echo "" >> "$OUT"

# 11. Kasa devices (if python-kasa is installed)
echo "## Kasa Smart Devices" >> "$OUT"
echo '```' >> "$OUT"
kasa discover --timeout 5 >> "$OUT" 2>&1 || echo "kasa not installed or no devices found" >> "$OUT"
echo '```' >> "$OUT"
echo "" >> "$OUT"

# 12. 3D printer (Moonraker)
echo "## 3D Printer (Moonraker)" >> "$OUT"
echo '```' >> "$OUT"
curl -s http://localhost:7125/printer/info 2>/dev/null | python3 -m json.tool >> "$OUT" 2>&1 || echo "Moonraker not reachable" >> "$OUT"
echo '```' >> "$OUT"
echo "" >> "$OUT"

echo "Done! Local handoff at: $OUT"
echo "Review it, then combine with the cloud HANDOFF.md"
```

### What to add manually (the script can't capture):
- **API key values** — list which keys you have set up and where (don't put actual values in the handoff, but note "Gemini key: set in ~/Projects/nexus/.env")
- **OrcaSlicer printer profiles** — export from OrcaSlicer settings
- **Face auth training data** — note where `face_landmarker.task` and captured faces live
- **Hardware details** — webcam model/device path, mic model, printer IP address
- **Any local-only branches** — `git branch` (without `-r`) to see branches not pushed

---

## HOW TO COMBINE BOTH HANDOFFS

Once you have both `HANDOFF.md` (cloud) and `LOCAL_HANDOFF.md` (local):

### Option A: Merge into one file
```
HANDOFF.md              ← cloud state (projects, skills, agents, artifacts, etc.)
  + append LOCAL section ← local-only state (env vars, conda, ollama, hardware, stashes)
```

Add a `## 20. Local Machine State` section at the bottom of HANDOFF.md with the local-only info.

### Option B: Keep separate, reference each other
```
HANDOFF.md              ← cloud (committed to repo)
LOCAL_HANDOFF.md        ← local (DO NOT commit — has env var names, device IPs)
```

Add to HANDOFF.md: `> Local state: see LOCAL_HANDOFF.md (not committed)`

### The merge checklist:
- [ ] Cloud HANDOFF.md pulled to local (`git pull origin claude/quirky-goodall-189iau`)
- [ ] Local gather script run
- [ ] API keys documented (which exist, not values)
- [ ] Conda envs documented
- [ ] Ollama models documented
- [ ] Uncommitted work/stashes documented
- [ ] Local-only branches documented
- [ ] Hardware configs documented
- [ ] Combined file reviewed for completeness
- [ ] Sensitive values double-checked (no actual keys anywhere)

---

## THE USER'S STANDARDS

Things the user cares about in a handoff:

1. **Nothing slips** — every project, every branch, every slang word, every reference
2. **Copy-paste ready** — recreation steps should be runnable commands, not prose
3. **Casual tone** — this is for the user, not a formal doc
4. **No censoring** — slang stays as-is (fuckass, huzz, etc.)
5. **Status is current** — sessions say BLOCKED/COMPLETED/RUNNING accurately
6. **Changelog included** — if re-auditing, list exactly what changed
7. **Bottom line** — end with "what % does git clone get you, what's the remaining %"
8. **Artifact URLs** — every single one, with public/private status
9. **Branch mapping** — which project lives on which branch
10. **Standing rules** — every "always ON" behavior documented

---

## RE-AUDIT CADENCE

When to re-audit:
- Before switching machines (laptop arriving, new device)
- Monthly (or whenever significant work happened)
- After a burst of new projects/branches
- Before any major repo restructure

How to trigger a re-audit in Claude Code:
> "reaudit the handoff — nothing should be left"

Claude will re-run the full audit pipeline (steps 1–7 above) and diff against the previous version.
