#!/usr/bin/env bash
# install-skill-repos.sh — Idempotent installer for global Claude Code skills.
# Called from SessionStart hook. Clones repos to staging dir, symlinks skills
# into ~/.claude/skills/. Skips anything already present.
set -euo pipefail

STAGE="$HOME/.local/share/claude-skill-repos"
SKILLS="$HOME/.claude/skills"
mkdir -p "$STAGE" "$SKILLS"

clone_if_missing() {
  local name="$1" url="$2"
  [ -d "$STAGE/$name/.git" ] && return 0
  rm -rf "$STAGE/$name"
  git clone --single-branch --depth 1 "$url" "$STAGE/$name" 2>/dev/null || true
}

link_skill() {
  local name="$1" src="$2"
  [ -e "$SKILLS/$name" ] && return 0
  [ -d "$src" ] || return 0
  ln -sfn "$src" "$SKILLS/$name"
}

# --- CLI-Anything (HKUDS/CLI-Anything) ---
clone_if_missing cli-anything https://github.com/HKUDS/CLI-Anything.git
link_skill cli-hub-meta-skill "$STAGE/cli-anything/skills/cli-hub-meta-skill"
pip install cli-anything-hub -q 2>/dev/null || true

# --- rea-video (JuneYaooo/rea-video) ---
clone_if_missing rea-video https://github.com/JuneYaooo/rea-video.git
link_skill rea-video "$STAGE/rea-video/skills/rea-video"

# --- MotionSites (Motionsites-AI/claude-skill) ---
clone_if_missing motionsites https://github.com/Motionsites-AI/claude-skill.git
link_skill motionsites-web-builder "$STAGE/motionsites/plugins/motionsites-web-builder/skills/motionsites-web-builder"

# --- Motion Forge (aykutucesai/motionforge) ---
clone_if_missing motionforge https://github.com/aykutucesai/motionforge.git
for s in motion-director voice-and-timing faceless-ugc style-library qa-review brand-kit script-and-hooks; do
  link_skill "$s" "$STAGE/motionforge/skills/$s"
done

# --- Hallmark (Nutlope/hallmark) ---
clone_if_missing hallmark https://github.com/Nutlope/hallmark.git
link_skill hallmark "$STAGE/hallmark/skills/hallmark"

# --- Hue (dominikmartn/hue) ---
[ -d "$SKILLS/hue/.git" ] || clone_if_missing hue-repo https://github.com/dominikmartn/hue.git
# hue has SKILL.md at root — link the whole repo
link_skill hue "$STAGE/hue-repo"

# --- Interface Design (Dammyjay93/interface-design) ---
clone_if_missing interface-design https://github.com/Dammyjay93/interface-design.git
link_skill interface-design "$STAGE/interface-design/.claude/skills/interface-design"

# --- Better Typography (jakubkrehel/skills → better-typography) ---
clone_if_missing jakubkrehel-skills https://github.com/jakubkrehel/skills.git
link_skill better-typography "$STAGE/jakubkrehel-skills/skills/better-typography"

exit 0
