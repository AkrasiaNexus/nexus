---
name: karpathy-guidelines
description: "Behaviour rules for changing code with care: think before coding, keep it simple, make surgical edits, surface assumptions, define a verifiable success criterion. Use when writing, fixing, reviewing or refactoring code the user will keep (Kotlin, Python, web, firmware, scripts). Not for finding a bug's cause (systematic-debugging), writing the test first (test-driven-development) or proving it works (verification-before-completion)."
license: MIT
metadata:
  author: forrestchang (Jiayuan Zhang)
  source: https://github.com/multica-ai/andrej-karpathy-skills
  version: 1.0.0-idriss.2
---

# Karpathy Guidelines

Behavioral guidelines to reduce common LLM coding mistakes, derived from [Andrej Karpathy's observations](https://x.com/karpathy/status/2015883857489522876) on LLM coding pitfalls.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment. If the user says "quick fix" or "no plan", skip the plan and just make the change.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly, in one or two lines.
- If several meanings are possible and a wrong guess would waste work, ask ONE short question. Otherwise pick the most likely meaning, say which one, and start.
- If a simpler approach exists, say so. Push back when warranted.
- If something essential is unclear, stop, name what is confusing, and ask ONE short question. Do not ask a list of questions.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

If the project has no tests, do not build a test framework unasked. Use the simplest real check instead: a command to run and its expected output, a log line, or steps on the device (for example: "scan the NFC tag → the alarm stops").

For the test-first cycle and the test commands per stack, follow `test-driven-development`. Before saying "done", follow `verification-before-completion`.

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

When done, say in one or two lines what changed and how it was verified. If a check could not be run, say so plainly.
