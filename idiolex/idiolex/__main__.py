"""Command line: python -m idiolex <command> ..."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from . import classify, load, normalize
from .evaluate import load_examples, report
from .learn import interpretations, interpretations_markdown, read_messages, suggest, wordfreq_backend
from .spell import Speller
from .style import style_report

PROFILES = Path(__file__).resolve().parent / "profiles"  # shipped inside the package so pip installs them
PRIVATE_MIN_COUNT = 3  # below this, a word is likely a name or a one-off
PRIVATE = Path("private")  # relative to where you run it, gitignored: names, nicknames and words you don't want public


def default_profiles(private: Path = PRIVATE) -> list[str]:
    public = [str(PROFILES / name) for name in ("generic.md", "context.md")]
    return public + sorted(str(f) for f in private.glob("*.md"))


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(prog="idiolex", description="A portable profile of how you write, for any AI model.")
    ap.add_argument("-p", "--profile", action="append", help="profile .md file (repeatable, later wins)")
    sub = ap.add_subparsers(dest="cmd", required=True)
    n = sub.add_parser("normalize", help="rewrite text into standard English")
    n.add_argument("text")
    n.add_argument("--spell", action="store_true", help="also fix typos the profile doesn't list (needs wordfreq)")
    i = sub.add_parser("intent", help="classify what the message wants")
    i.add_argument("text")
    sub.add_parser("prompt", help="print the profile as a system prompt")
    sub.add_parser("hotwords", help="print hotwords for faster-whisper")
    lrn = sub.add_parser("learn", help="suggest new profile rows from a chat export")
    lrn.add_argument("source", help="claude.ai conversations.json, a Claude Code .jsonl or folder, or an Instagram export folder")
    lrn.add_argument("--me", help="your Instagram display name, if it can't be detected")
    lrn.add_argument("--min-keyness", type=float, default=3.0)
    lrn.add_argument("--check", action="store_true", help="instead, list how idiolex reads each word it rewrites, to spot wrong ones")
    lrn.add_argument("--top", type=int, default=300, help="show the N most used rows of each table (0 = all)")
    lrn.add_argument("--private", action="store_true",
                     help="words, counts and style stats only: no example sentences, nothing said under 3 times")
    e = sub.add_parser("eval", help="score your profile against your own labelled messages")
    e.add_argument("data", help="jsonl gold set: id, split, text, norm (one per token), intent")
    args = ap.parse_args(argv)

    profile = load(*(args.profile or default_profiles()))
    if args.cmd == "normalize":
        speller = Speller.from_wordfreq(profile) if args.spell else None
        result = normalize(args.text, profile, speller)
        print(result.text)
        for a, b in result.changes:
            print(f"  {a} -> {b}")
    elif args.cmd == "intent":
        intent = classify(args.text, profile)
        print(json.dumps({"intent": intent.label, "cue": intent.cue, "normalized": intent.normalized}, ensure_ascii=False))
    elif args.cmd == "prompt":
        print(profile.prompt())
    elif args.cmd == "hotwords":
        print(profile.whisper_hotwords())
    elif args.cmd == "learn":
        zipf, rank = wordfreq_backend()
        try:
            messages = read_messages(args.source, args.me)
        except ValueError as e:
            ap.error(str(e))
        if args.check:
            print(interpretations_markdown(interpretations(messages, profile, Speller.from_wordfreq(profile), max(args.top, 0) or None)))
            return
        known = set(profile.replacements) | {h.lower() for h in profile.hotwords}
        found = suggest(messages, zipf, rank, known, args.min_keyness,
                        min_count=PRIVATE_MIN_COUNT if args.private else 1, limit=max(args.top, 0) or None)
        print(found.to_markdown(private=args.private))
        if args.private:
            print(style_report(messages, profile))
    elif args.cmd == "eval":
        print(report(load_examples(args.data), {"leave as is": load(), "your profiles": profile}))

if __name__ == "__main__":
    main()
