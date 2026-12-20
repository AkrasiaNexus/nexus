---
name: handoff
description: Use before /clear, /compact, or ending a Claude Code session when context is getting long or degrading ("context rot"). Writes a handoff.md so the next session resumes with full context. Triggers: /handoff, "write a handoff", "before I clear", "save session state".
---

# /handoff

Beat context rot: before a session ends or is compacted, dump the working state to `handoff.md` so a fresh session picks up where this one left off.

## Write handoff.md with these 6 sections

1. **Goal** — what we're ultimately trying to do (1-2 sentences).
2. **Current state** — what works now, what's half-done, what's verified vs not.
3. **Active files** — paths currently being edited, with one line each on their role.
4. **Changes made** — what was changed this session, concretely.
5. **Failed attempts** — approaches tried that did NOT work, so the next session doesn't repeat them.
6. **Next steps** — the specific next actions, in order.

Write it to the project root (or the dir being worked in) as `handoff.md`. Keep it factual and short — it's a baton, not a report.

## Resuming

A new session starts by reading `handoff.md` first, then continues from "Next steps". Delete or overwrite it once the work it describes is done.

Source: saved reel DeRgZlhJngj.
