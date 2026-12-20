---
name: boss-loop
description: Use for a high-stakes task that must come out near-perfect and is worth extra token spend. Runs worker subagents to produce the work, then a strict "boss" evaluator that scores it and loops until it passes. NOT for routine tasks — it is deliberately expensive. Triggers: /boss-loop, "boss loop", "loop until perfect", "run it until it passes".
---

# /boss-loop

A worker/critic loop: workers produce, a strict boss scores and sends it back until it clears the bar. Use it only when the output quality genuinely justifies the cost — it burns tokens by design.

## Loop

1. **Task** — state the task and a concrete, checkable success bar (e.g. "all tests pass and no lint errors", "matches the spec's 6 acceptance criteria").
2. **Workers** — dispatch one or more worker subagents to do the work in parallel where the pieces are independent.
3. **Boss** — dispatch a separate strict evaluator subagent. It does NOT fix anything; it scores the work 0-100 against the success bar, lists every defect with evidence, and gives a verdict: PASS (>= threshold, default 90) or REVISE.
4. **Loop** — on REVISE, hand the boss's defect list back to the workers and repeat from step 2. Stop at PASS or after a max of 3 rounds (then report the best result and remaining gaps).

## Rules

- The boss and the workers are separate agents — never let the agent that wrote the work grade its own work.
- The success bar is fixed up front; the boss scores against it, not against vibes.
- Cap the rounds. If it hasn't passed in 3, surface what's still failing instead of looping forever.

Source: saved reel DcuhDKrv9Hs.
