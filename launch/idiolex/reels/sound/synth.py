# Makes every sound in the reels from scratch, so there is nothing to license:
#   music.wav  a bright, slightly off-kilter 136 BPM bed (marimba lead with chromatic neighbour notes, pizzicato bass, clicks)
#   sfx/*.wav  pop, click, whoosh, type, stamp, ding, switch: bright (1-8 kHz) so they survive phone speakers
# Deterministic: a seeded generator, same file every run.
import numpy as np, soundfile as sf, os

SR = 48000
rng = np.random.default_rng(7)
t_ = lambda d: np.arange(int(d * SR)) / SR
hz = lambda midi: 440 * 2 ** ((midi - 69) / 12)


def env(d, a=0.003, decay=8.0):
    t = t_(d); return np.minimum(t / a, 1) * np.exp(-t * decay)


def marimba(m, d=0.35):
    t = t_(d); f = hz(m)
    return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 30)) * env(d, 0.002, 9)


def pluck(m, d=0.3):
    t = t_(d); f = hz(m)
    saw = 2 * ((f * t) % 1) - 1
    return np.tanh(2.2 * saw) * env(d, 0.004, 11) * 0.8


def noise(d): return rng.standard_normal(int(d * SR))


def hp(x, k=0.97):  # one-pole high-pass: keeps the air, drops the rumble
    y = np.empty_like(x); p = 0.0; px = 0.0
    for i, v in enumerate(x): p = k * (p + v - px); px = v; y[i] = p
    return y


def place(buf, x, at, gain=1.0):
    i = int(at * SR); j = min(len(buf), i + len(x)); buf[i:j] += gain * x[: j - i]


def music(length=48.0, bpm=136):
    beat = 60 / bpm; s = beat / 2   # eighth notes
    out = np.zeros(int(length * SR))
    # D minor-ish with chromatic neighbours (the "odd" sound): D C# D F | E D# E A | G F# G Bb | A G# A C#
    lead = [74, 73, 74, 77, 76, 75, 76, 81, 79, 78, 79, 82, 81, 80, 81, 85]
    rest = {3, 7, 11}                      # leave holes so it bounces instead of droning
    bass = [50, 50, 45, 49]                # D D A C#, one per bar
    hat = 0.25 * hp(noise(0.03)) * env(0.03, 0.001, 120)
    click = 0.5 * hp(noise(0.012)) * env(0.012, 0.0005, 300)
    n = int(length / s)
    for i in range(n):
        at = i * s
        bar = (i // 8) % 4
        if i % 16 not in rest: place(out, marimba(lead[(i + 4 * (i // 32)) % 16]), at, 0.42)
        if i % 8 == 0: place(out, pluck(bass[bar] - 12, beat * 1.5), at, 0.55)
        if i % 8 == 5: place(out, pluck(bass[bar] - 5, beat * 0.6), at, 0.35)   # off-beat answer
        place(out, hat, at + (0.012 if i % 2 else 0), 0.6 if i % 2 else 0.35)  # a little swing
        if i % 4 == 2: place(out, click, at, 0.8)
    fade = np.minimum(1, (length - t_(length)) / 1.2)
    out *= fade
    return 0.5 * out / np.abs(out).max()


def sfx():
    os.makedirs("sfx", exist_ok=True)
    t = t_(0.09); pop = np.sin(2 * np.pi * (1400 - 7000 * t) * t) * env(0.09, 0.001, 45)
    click = hp(noise(0.02)) * env(0.02, 0.0005, 250)
    w = t_(0.55); whoosh = hp(noise(0.55), 0.9) * np.sin(np.pi * w / 0.55) ** 2
    key = hp(noise(0.035)) * env(0.035, 0.0005, 160) + 0.4 * np.sin(2 * np.pi * 2600 * t_(0.035)) * env(0.035, 0.0005, 200)
    type_ = np.zeros(int(1.2 * SR))
    for k in range(14): place(type_, key, k * 0.085 + 0.012 * np.sin(k * 3.1), 0.8 + 0.2 * np.sin(k * 1.7))
    s = t_(0.35); stamp = (np.sin(2 * np.pi * 180 * s) * 0.6 + hp(noise(0.35))) * env(0.35, 0.001, 18)
    d = t_(0.9); ding = (np.sin(2 * np.pi * 1568 * d) + 0.5 * np.sin(2 * np.pi * 2349 * d)) * env(0.9, 0.002, 4.5)
    switch = hp(noise(0.03)) * env(0.03, 0.0005, 200); place(switch := np.concatenate([switch, np.zeros(int(0.05 * SR))]), hp(noise(0.02)) * env(0.02, 0.0005, 250), 0.035, 0.7)
    for name, x in dict(pop=pop, click=click, whoosh=whoosh, type=type_, stamp=stamp, ding=ding, switch=switch).items():
        sf.write(f"sfx/{name}.wav", (0.7 * x / np.abs(x).max()).astype(np.float32), SR)


if __name__ == "__main__":
    sf.write("music.wav", music().astype(np.float32), SR)
    sfx()
    # self-check: files exist, music has the right length and no clipping
    m, sr = sf.read("music.wav"); assert sr == SR and abs(len(m) / SR - 48) < 0.01 and np.abs(m).max() <= 0.51
    assert all(os.path.exists(f"sfx/{n}.wav") for n in ["pop", "click", "whoosh", "type", "stamp", "ding", "switch"])
    print("ok: music.wav 48 s, 7 sfx")
