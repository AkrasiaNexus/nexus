# Lays the voice takes on one clock per variant: writes vo_<V>.wav and timeline_<V>.json (line starts + word times, absolute s).
# Natural speed, gaps only (never time-stretch). Body times are shared; only the hook in front differs.
import json, sys, numpy as np, soundfile as sf
W = json.load(open("words.json")); SR = 24000
HOOKS = {"A": [("hookA", 0.15)], "B": [("hookB1", 0.10), ("hookB2", 0.12), ("hookB3", 0.12), ("hookB4", 0.30)]}
BODY = [("b01", 0.45), ("b02", 0.40), ("b03", 0.35), ("b04", 0.30), ("b05", 0.30), ("b06", 0.40), ("b07", 0.30), ("b08", 0.45), ("b09", 0.45), ("b10", 0.50)]
TAIL = 1.6
def lay(seq, t=0.0):
    out = []
    for key, gap in seq:
        t += gap; out.append((key, round(t, 3))); t += W[key]["dur"]
    return out, t
for v, hook in HOOKS.items():
    h, t_body = lay(hook)
    b, end = lay(BODY, t_body)
    total = round(end + TAIL, 2)
    mix = np.zeros(int(total * SR), np.float32); lines = []
    for key, at in h + b:
        a, sr = sf.read(f"vo/{key}.wav", dtype="float32"); assert sr == SR
        i = int(at * SR); mix[i:i + len(a)] += a
        lines.append({"key": key, "at": at, "end": round(at + W[key]["dur"], 3), "words": [[w, round(at + s, 3)] for w, s, e in W[key]["words"] if e > s]})
    sf.write(f"vo_{v}.wav", mix, SR)
    json.dump({"total": total, "body": round(t_body, 3), "lines": lines}, open(f"timeline_{v}.json", "w"), indent=1)
    print(v, "total", total, "body starts", round(t_body, 2))
