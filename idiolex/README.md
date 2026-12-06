# idiolex

**A portable profile of how one person writes, so any AI model understands their slang, typos and intent.**

An *idiolect* is the version of a language only one person speaks. Big hosted models mostly cope with "lowk wanna learn rust jus 2 weeks ykwim". Small local models, voice pipelines and home-made agents often don't, and every new assistant re-learns the same person from scratch.

idiolex stores that person once, in a Markdown file that is both:
- a **system prompt** you can paste into any model, and
- **data** the library uses to normalize text and route intent *before* a model sees it.

```text
$ pip install idiolex
$ idiolex normalize "ngl i dont wanna redo the quest rn tbh, its kinda mid"
not going to lie i don't want to redo the quest right now to be honest, it's kind of mid
  ngl -> not going to lie
  dont -> don't
  wanna -> want to
  rn -> right now
  tbh -> to be honest
  its -> it's
  kinda -> kind of

$ idiolex intent "nah these suck"
{"intent": "reject", "cue": "nah", "normalized": "nah these suck"}
```

Zero runtime dependencies, pure Python 3.10+.

## Use it in an agent

```python
from idiolex import load, normalize, classify

me = load("my-profile.md")                   # later files win; the built-in generic + context profiles load by default on the CLI
system_prompt = me.prompt()                  # paste into any model
clean = normalize(user_text, me).text        # put in front of a small local model
route = classify(user_text, me).label        # question / reject / approve / context / pitch / request
```

Voice: pass `me.whisper_hotwords()` as faster-whisper's `hotwords` (or `initial_prompt`) so it stops mishearing your vocabulary.

Start from [`idiolex/profiles/example.md`](idiolex/profiles/example.md), a real 19-entry profile, then grow your own from your chat history.

## Results

### Public benchmark: MultiLexNorm English

Scored the way the **MultiLexNorm** shared task (WNUT 2021) scores lexical normalization: lowercased word accuracy over every token, and **ERR** (error reduction rate), the share of the gap between "leave the text as is" and perfect that a system closes. Test split: 1,967 tweets, 29,421 tokens.

| Profile | word acc | ERR |
|---|---|---|
| leave as is | 92.1% | +0.000 |
| generic + context (built in, no training) | 94.4% | +0.287 |
| table learned from the train split | 97.3% | +0.654 |
| generic + context + learned | 97.1% | +0.634 |
| generic + context + automatic typo fix | 91.1% | **−0.127** |

What it shows:
- **The built-in 46-entry list closes 29% of the gap on strangers' tweets** without seeing any of them.
- **A profile learned from labelled data closes 65%.** That row is the shared task's most-frequent-replacement baseline, expressed as an idiolex profile. It is the shape of what `learn` builds from your own chats.
- **Keep the typo fixer off for text full of names, handles and hashtags.** It turns rare words into common ones, and in tweets most rare words are names. It is opt-in (`--spell`) for that reason. On one person's typed chat, where names are listed under Hotwords, it helped (below).

Reproduce: `python tools/multilexnorm.py` (downloads the data from the benchmark's own repository; it is not redistributed here).

### Case study: one writer

idiolex started as one person's profile for their own local assistant. On 37 of their real messages, labelled token by token (data kept private), with held-out splits written *after* the profile was committed:

| Profile | held-out ERR (13 msgs) | ten days later ERR (18 msgs) |
|---|---|---|
| generic list (46 entries) | +0.59 | +0.30 |
| personal profile (19 entries) | +0.63 | +0.33 |
| generic + context + personal | +0.81 | +0.48 |
| + automatic typo fix | **+0.87** | **+0.73** |

- A 19-entry personal profile beat a 46-entry generic one on unseen messages, and stacking them was better again.
- **The profile ages**: ten days later ERR fell, mostly to new slang. Re-run `learn` regularly.
- Downstream, seven local models (Qwen2.5 0.5B–7B, Qwen3.5 4B/9B, Gemma 4 12B) classified intent with and without idiolex. Normalizing fixed 10 predictions and broke 3 across all models; the profile in the system prompt took Gemma 4 12B from 9 to 12 of 18 unseen messages. Small samples: read these as direction, not significance.

Score your own: label some of your messages in jsonl (`id`, `split`, `text`, `norm` one per token, `intent`) and run `idiolex -p my-profile.md eval gold.jsonl`.

## Learning a profile from your chats

```bash
pip install "idiolex[learn]"
idiolex learn ~/Downloads/conversations.json      # claude.ai export
idiolex learn ~/.claude/projects/                 # Claude Code transcripts
idiolex learn --private private/instagram/        # Instagram export (your DMs only)
```

Only your own typed messages are read: friends' messages, reactions, shares, calls and unsends are dropped. With `--private` the output is word lists, counts and aggregate style stats only (no sentences, and nothing said fewer than 3 times). Names you use often can still appear, so read it before pasting anywhere. Put names and words you'd rather keep private in `private/*.md` (gitignored); they're loaded after the public profiles and never autocorrected.

The learner ranks your words by **keyness**: how much more often you use a word than English in general does. High-keyness words are slang, names or typos:
- A word one edit from a much more common word you also wrote becomes a **typo** suggestion.
- Everything else goes on a **slang** list with example sentences, for you to fill in the meaning.

`learn --check <export>` lists every word idiolex would rewrite and what it reads it as, so you can spot wrong readings.

## Profile format

```markdown
## Slang
| I write | Standard | Meaning |
|---|---|---|
| jus | just | just |

## Typos
| I write | Correct |
|---|---|
| backrgound | background |

## Intent cues
| Phrase | Intent |
|---|---|
| can we build | request |

## Context rules
| I write | Standard | Only before | Not before | Not after |
|---|---|---|---|---|
| ill | i'll | | effects, (end) | feel, is, very |

## Hotwords
Jarvis, Nexus
```

Context rules change words that are also real English ("its", "ill") only when the neighbouring word makes it clear; an empty column allows anything. Prose sections such as "How to read me" are ignored by the parser and kept in the prompt.

## Design choices

- **One token in, one output out.** Every change is auditable and lines up with how MultiLexNorm aligns gold labels.
- **Splice, never rebuild.** Replacements are spliced into the original string, so case, spacing, punctuation, Arabic and emoji come back exactly as written.
- **The profile is plain Markdown.** Readable, diffable, works in any model's prompt, and another language can parse it in about 30 lines.

## Tests

```bash
python -m unittest discover -s tests
```

## Limitations

- English only so far; the benchmark covers 12 languages and ports are welcome.
- The intent rules are hand-written and overfit; a small model plus normalization does better on unseen messages.
- No multi-token merges ("head ache" → "headache").

## License

MIT. See [LICENSE](LICENSE). Benchmark data belongs to the MultiLexNorm authors (van der Goot et al., WNUT 2021) and is downloaded, not bundled.
