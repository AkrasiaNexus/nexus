# idiolex launch posts (DRAFTS: do not post yet)

Order: r/LocalLLaMA first (the core audience), Show HN a day later, the forums once someone has said "it works with X", the origin story wherever you post personally.
Attach `demo/renders/idiolex-demo.gif` (Reddit, forums) or link the repo (HN shows no images).
Everything marked ⚠ in the claim list must be true before you post. One is not yet: `pip install idiolex` (publish to PyPI first).

---

## 1. r/LocalLLaMA

**Hook options**
1. **[R] "gemma3:1b answered 'im so cooked for my exam tmrw' with crisis hotline numbers. A slang proxy fixed it (and broke one reply)"** ← recommended: a real, checkable, slightly absurd result, with the loss admitted up front. That sub rewards honesty.
2. [F] "Small local models panic on slang. I made a proxy that translates it before the model sees it"
3. [P] "One URL change: your local model reads your slang (A/B replies + MultiLexNorm numbers inside)"

**Title:** gemma3:1b gave me crisis hotline numbers for "im so cooked for my exam tmrw", so I built a proxy that translates slang first

**Body:**

I sent gemma3:1b "u up?" and "im so cooked for my exam tmrw". Both times it decided I was in crisis and gave me hotline numbers. With the slang translated first ("you up?", "i'm so cooked for my exam tomorrow"), it said "Yes, I'm here!" and offered study help.

Small local models handle how people actually text a lot worse than the big hosted ones. I got tired of rephrasing for my own assistant, so I built **idiolex**: a tiny Python tool that rewrites your slang and typos into plain English before your model reads them.

The easy way to use it is a proxy. Run `idiolex serve` and point any OpenAI- or Ollama-compatible app at `http://127.0.0.1:8787/v1` instead of Ollama. Your messages arrive cleaned up; everything else (streaming, keys, other endpoints) passes straight through.

```
you type:          ngl i dont wanna redo the quest rn tbh, its kinda mid
your model sees:   not going to lie i don't want to redo the quest right now to be honest, it's kind of mid
```

It also learns **your** writing, because everyone's slang is different:
- typos you repeat (and also spell right) are learned automatically
- names you use are spotted and protected from autocorrect, and never sent to the model
- slang only you use (`gng`?) gets asked once, and you say what it means: `idiolex review`
- it stores word counts only, never your sentences, in `~/.idiolex` on your machine

Numbers, honestly:
- A/B on gemma3:1b, 35 casual messages, temperature 0, same seed, straight to Ollama vs through idiolex: 3 clear fixes (the two hotline replies, plus "ngl" read as a rating scale), 1 got worse ("lowk broken ngl" → preachy reply), the rest about the same. On gemma3:4b it made almost no difference: 4B mostly gets slang already. Words idiolex doesn't know yet ("wsg", "gn ttyl") still confuse the 1B model either way. The script is in the repo: `tools/ab_test.py`.
- On the public **MultiLexNorm** English benchmark (29k tokens of tweets), the built-in list closes 29% of the error with zero training; a profile learned from data closes 65%.
- The auto typo fixer **hurts** on tweets (−0.13), because most rare words there are names and handles. That's why it's opt-in.
- On my own messages, a profile in the system prompt took Gemma 4 12B from 9 to 12 correct out of 18 unseen messages. Small sample; read it as direction, not proof.

Zero dependencies, MIT, listens on localhost only. Repo: github.com/AkrasiaNexus/idiolex

What I'd love to know: which local models still trip over how you type, and which chat apps you'd want it tested with.

---

## 2. Show HN

**Hook options**
1. **[B] "Show HN: Idiolex – normalize slang before your local LLM sees it"** ← recommended: HN titles must be plain and descriptive; the body carries the interest.
2. [R] "Show HN: Idiolex – a proxy that cuts slang errors for local LLMs by 29–65%"
3. [P] "Show HN: Idiolex – a personal slang profile any local model can read"

**Title:** Show HN: Idiolex – Normalize your slang and typos before a local LLM sees them

**Body:**

idiolex is a small Python library and local proxy that rewrites how one person writes ("ngl i dont wanna redo it rn") into standard English before a model reads it, using a profile of that person's slang, typos and names.

Why: large hosted models cope with informal text; 1B–12B local models and voice pipelines often don't, and every new assistant re-learns the same person.

How it works:
- A profile is a Markdown file: tables of slang, typos and context rules ("its" → "it's" only before words like "kinda" or "not"), so it doubles as a system prompt.
- Normalization is deterministic and token-aligned (one token in, one output), spliced back into the original string so case, punctuation, Arabic and emoji are untouched.
- `idiolex serve` is an OpenAI/Ollama-compatible proxy on 127.0.0.1 that rewrites only user turns.
- It learns from word counts (never sentences): recurring self-corrected typos automatically, names as protected words, slang via a one-question review.

Evaluation, on MultiLexNorm English (WNUT 2021 shared task scoring, 29,421 test tokens): the 53-entry built-in list gets ERR +0.29 with no training; a most-frequent-replacement table learned from the train split gets +0.65; the automatic typo fixer scores −0.13 on tweets, so it's off by default. On real replies: an A/B on gemma3:1b (35 messages, temperature 0) fixed 3 and worsened 1; on gemma3:4b it barely mattered. The README has a one-writer case study with held-out splits, including where it fails.

Zero runtime dependencies, MIT, 95 tests. https://github.com/AkrasiaNexus/idiolex

I'd especially like feedback on the learning rules: when should a repeated rare word be treated as a typo vs. your own word?

---

## 3. Open WebUI community / Home Assistant forum

**Hook options**
1. **[F] "Your assistant misreads 'ngl' and 'rn'? One URL fixes it"** ← recommended: names the pain and the effort in one line.
2. [P] "idiolex: a slang-cleaning proxy that sits between Open WebUI and Ollama"
3. [R] "Before/after: what my local model actually receives with idiolex"

**Title:** idiolex: clean up slang and typos before Ollama sees them (one URL change)

**Body (Open WebUI version; swap the app name and settings path for Home Assistant):**

If your local model misreads casual messages, this might help. idiolex is a small proxy that sits between ⚠ Open WebUI and Ollama and rewrites slang and typos into plain English before the model reads them.

Setup:
1. `pip install idiolex`
2. `idiolex serve` (it forwards to Ollama on localhost:11434)
3. ⚠ In Open WebUI: Settings → Connections → set the Ollama URL to `http://127.0.0.1:8787`

[GIF]

It learns your own slang over time (word counts only, stored on your machine), keeps names private, and listens on localhost only. MIT, no account. Repo: github.com/AkrasiaNexus/idiolex

Happy to help if your setup differs.

---

## 4. Origin story (your own X / LinkedIn / personal post)

**Hook options**
1. **[S] "I built a voice assistant. It couldn't understand me."** ← recommended: true, personal, and the turn comes in the next line.
2. [C] "My AI kept asking me to rephrase. The problem wasn't the AI."
3. [F] "Small AI models don't speak how teenagers text. So I taught one mine."  ⚠ only if you're happy to mention your age

**Post:**

I built a voice assistant. It couldn't understand me.

Not the words: the way I write. "lowk wanna learn rust jus 2 weeks ykwim" is a normal message for me. The big hosted models get it. The small model running on my laptop didn't.

So I wrote down how I actually write, as a list my assistant could read. A 19-entry list of my own slang beat a 46-entry generic one on messages I wrote later. That became idiolex.

Now it's a small open-source tool anyone can use. It sits in front of any local model, cleans up your slang before the model reads it, and learns your writing as you go: your repeated typos, your friends' names (kept private), and the words only you use.

I tested it on a public benchmark too, including where it fails: the auto-spellcheck makes tweets worse, so it's off by default.

github.com/AkrasiaNexus/idiolex

---

## Claims to check (before posting)

| # | Claim | Post | Risk | Status | What to check |
|---|---|---|---|---|---|
| 1 | `pip install idiolex` | all | high | ⚠ **not true yet** | Publish 0.1.0 to PyPI first (release workflow is ready) |
| 2 | Works as a proxy for Ollama / "any OpenAI- or Ollama-compatible app" | 1, 2, 3 | high | Ollama `/api/chat`: tested on a real Mac (gemma3 1b/4b). OpenAI `/v1` path: fake server only | Say "tested with Ollama"; don't claim specific apps until tried |
| 2b | gemma3:1b hotline replies for "u up?" and "im so cooked for my exam tmrw"; 3 fixed / 1 worse of 35; 4B barely changed | 1, 2 | high | real, saved in `launch/idiolex/evidence/` (3 runs) | Quote them if asked. Don't turn 3/35 into a percentage claim |
| 3 | Open WebUI: Settings → Connections → Ollama URL | 3 | high | ⚠ not tested | Try it; Open WebUI may call Ollama from its backend (fine) or browser (needs localhost) |
| 4 | Home Assistant variant | 3 | high | ⚠ not tested | Only post there after it works |
| 5 | Example before/after sentence | 1, GIF | medium | real output | `idiolex normalize "ngl i dont wanna redo the quest rn tbh, its kinda mid"` |
| 6 | MultiLexNorm: 29,421 tokens, ERR +0.29 / +0.65 / −0.13 | 1, 2, 4 | high | in README, reproducible | `python tools/multilexnorm.py` |
| 7 | Gemma 4 12B 9 → 12 of 18 unseen | 1 | high | in README case study (your data) | From the original idiolect eval; fine to cite as one-writer case study |
| 8 | 19-entry list beat 46-entry generic on later messages | 4 | high | in README (ERR 0.63 vs 0.59) | Same source |
| 9 | 95 tests, zero runtime deps, MIT | 2 | low | true at commit 0c0844b | re-count if code changes |
| 10 | "names never sent to the model" | 1, 3, 4 | high | tested (0 names in prompt) | holds with `--prompt` too |
| 11 | "word counts only, never sentences" | 1, 2, 3 | high | tested | — |
| 12 | Your age / school / location | 4 (hook 3) | medium | your call | Only include what you want public |

Banned-phrase scan (Motion Forge en list): none used.
