# Writes cues_<V>.json for ../film/mix.py: the voice, the music bed and one sound per visible action.
# Every time comes from timeline_<V>.json with the same offsets screen.js uses, so the picture and its sound can't drift.
import json, re, sys

v = sys.argv[1]
TL = json.load(open(f"timeline_{v}.json"))
L = {l["key"]: l for l in TL["lines"]}
at = lambda k, dt=0: L[k]["at"] + dt
norm = lambda w: re.sub(r"[^a-z']", "", w.lower())
def word(k, w, dt=0):
    hit = next((s for x, s in L[k]["words"] if norm(x).startswith(w)), L[k]["at"]); return hit + dt

S = "sound/sfx/"
cues = []
def fx(name, t, gain, why, trim=None):
    c = {"file": S + name + ".wav", "at": round(max(0, t), 3), "gain_db": gain, "why": why}
    if trim: c["trim"] = trim
    cues.append(c)

if v == "A":
    fx("type", 0.0, -12, "hook: typing the slang", 0.7)
    for i in range(5): fx("pop", at("hookA", 0.3 + 0.22 * i), -9, "slang word flagged red")
else:
    for k in ("hookB1", "hookB2", "hookB3"): fx("stamp", at(k, -0.03), -7, f"{k} slams in")
for k in ["b01", "b02", "b03", "b04", "b05", "b06", "b07", "b08", "b09", "b10"]: fx("whoosh", at(k, -0.25), -16, f"page change {k}")
fx("pop", at("b01"), -9, "big models row"); fx("pop", word("b01", "small"), -9, "laptop row")
fx("type", at("b02", 0.1), -13, "formal rephrase typing"); fx("type", at("b02", 1.3), -13, "formal rephrase typing")
fx("stamp", at("b03", -0.03), -6, "WRONG FIX stamp")
fx("pop", at("b04"), -9, "you box"); fx("pop", word("b04", "before", -0.2), -9, "idiolex box"); fx("pop", word("b04", "model"), -9, "model box")
fx("pop", at("b05", 0.15), -9, "idiolex badge"); fx("switch", at("b05", 0.25), -6, "lamp switches on")
fx("type", at("b05", 0.9), -11, "typing idiolex serve", 0.7); fx("click", at("b05", 1.9), -9, "listening")
for t in (at("b06"), at("b06", 1.0), at("b06", 1.35), word("b06", "rn", -0.03)): fx("pop", t, -8, "word turns green")
fx("ding", at("b07", 0.1), -10, "understood"); fx("click", at("b07", 0.45), -8, "mug lands")
for w in ("typos", "friends", "own"): fx("pop", word("b08", w), -9, f"card {w}")
for w in ("laptop", "account", "open"): fx("pop", word("b09", w, -0.05), -9, f"chip {w}")
fx("type", at("b10", 0.05), -11, "types COMMENT", 0.6); fx("type", at("b10", 0.75), -11, "types SLANG", 0.6); fx("ding", at("b10", 1.6), -10, "the ask")

json.dump({"length": TL["total"], "target_lufs": -14,
           "voice": {"file": f"sound/vo_{v}.wav", "at": 0, "gain_db": 0},
           "music": {"file": "sound/music.wav", "gain_db": -13, "duck": True, "fade_out": 1.2},
           "sfx": sorted(cues, key=lambda c: c["at"])}, open(f"cues_{v}.json", "w"), indent=1)
print(v, len(cues), "sfx")
