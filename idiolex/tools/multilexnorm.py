"""Score idiolex on the public MultiLexNorm English benchmark (WNUT 2021).

  python tools/multilexnorm.py            # downloads the English splits once into data/multilexnorm/ (gitignored)

The data is not redistributed here: it is fetched from the benchmark's own repository.
Scoring follows the shared task: lowercased word accuracy over every token, and ERR against leaving the text as is.
"""
from __future__ import annotations

import sys
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from idiolex import load, parse  # noqa: E402
from idiolex.evaluate import err  # noqa: E402
from idiolex.normalize import normalize_tokens  # noqa: E402
from idiolex.profile import Profile  # noqa: E402

URL = "https://bitbucket.org/robvanderg/multilexnorm/raw/master/data/eng/{}.norm"
DATA = ROOT / "data" / "multilexnorm"
PROFILES = ROOT / "idiolex" / "profiles"


def read_norm(text: str) -> list[list[tuple[str, str]]]:
    """Sentences of (raw, gold) pairs, lowercased. A merged word's second half has gold ""."""
    sentences, current = [], []
    for line in text.split("\n"):
        if not line.strip():
            if current:
                sentences.append(current)
                current = []
            continue
        raw, gold = (line.split("\t") + [""])[:2]
        current.append((raw.lower(), gold.lower()))
    return sentences + ([current] if current else [])


def fetch(split: str) -> list[list[tuple[str, str]]]:
    path = DATA / f"{split}.norm"
    if not path.exists():
        DATA.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(URL.format(split), timeout=60) as r:
            path.write_bytes(r.read())
    return read_norm(path.read_text(encoding="utf-8"))


def accuracy(sentences, profile: Profile, speller=None) -> float:
    total = correct = 0
    for s in sentences:
        pred = normalize_tokens([raw for raw, _ in s], profile, speller)
        total += len(s)
        correct += sum(p == gold for p, (_, gold) in zip(pred, s))
    return correct / total


def table_from(sentences) -> Profile:
    """A profile holding each word's most frequent normalization in labelled data (the MFR baseline)."""
    seen = defaultdict(Counter)
    for s in sentences:
        for raw, gold in s:
            seen[raw][gold] += 1
    rows = [(raw, c.most_common(1)[0][0]) for raw, c in seen.items()]
    rows = [(raw, gold) for raw, gold in rows if gold and gold != raw and "|" not in raw + gold]
    return parse("## Slang\n| I write | Standard | Meaning |\n|---|---|---|\n" + "\n".join(f"| {r} | {g} | |" for r, g in rows))


def main() -> None:
    test = fetch("test")
    generic = load(PROFILES / "generic.md", PROFILES / "context.md")
    learned = table_from(fetch("train"))
    base = accuracy(test, Profile())
    rows = {"leave as is": (Profile(), None), "generic + context (built in)": (generic, None),
            "table learned from train": (learned, None), "generic + context + learned": (generic.merged(learned), None)}
    try:
        from idiolex.spell import Speller
        rows["generic + context + typo fix"] = (generic, Speller.from_wordfreq(generic))
    except SystemExit:  # wordfreq not installed
        pass
    print(f"MultiLexNorm English test: {len(test)} tweets, {sum(map(len, test))} tokens\n")
    print("| Profile | word acc | ERR |\n|---|---|---|")
    for name, (profile, speller) in rows.items():
        acc = accuracy(test, profile, speller)
        print(f"| {name} | {acc:.1%} | {err(acc, base):+.3f} |")


if __name__ == "__main__":
    main()
