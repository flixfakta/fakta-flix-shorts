"""Synthesized music bed + SFX stems for "Pesan dari Nomorku Sendiri".
Writes ONLY stems (music.wav, sfx.wav). No voice, no ducking, no mix here;
mixing is mix.py per SKILL 4.7 — STANDING RULE: music at -12 dB below the
voiceover (not the kit default -6 dB), and NO kick drum (a low sine-sweep
kick sounds like farting on phone speakers). This draft uses NO drums at
all: plucked bass + brass pad + gong only.

Timing below is MEASURED (voice.mp3, 1516 frames = 50.53 s @ 30 fps;
timing.py silence-align, work/phrases.json). Shot boundaries sit in the
silence gaps between sentences.
"""
import numpy as np, wave

SR = 48000
DUR = 1516 / 30  # 50.53 s measured voiceover
N = int(DUR * SR)
rng = np.random.default_rng(11)
t_all = np.arange(N) / SR

def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)

def lp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 - 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if i < N and j > i: buf[i:j] += sig[: j - i] * gain

def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)

midi = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------- music (no drums) ----------------
music = np.zeros(N, np.float32)
BPM = 96; beat = 60 / BPM
prog = [(57, [57, 60, 64]), (55, [55, 60, 64]), (53, [53, 57, 62]), (52, [52, 57, 60])]
def pluck(f, dur=0.35, bright=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum((bright ** k) * np.sin(2 * np.pi * f * (k + 1) * t) / (k + 1) for k in range(6))
    return (s * env(n, 0.003, dur * 0.35)).astype(np.float32)
def brass(fs, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in fs:
        ph = 2 * np.pi * f * t + 0.003 * np.sin(2 * np.pi * 5 * t)
        s += sum(np.sin((k + 1) * ph) / (k + 1) ** 1.3 for k in range(8))
    a = np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.15).clip(0)
    return lp_fast((s * a).astype(np.float32), 1800) / len(fs)
def gong():
    n = int(2.5 * SR); t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(55, 1.2), (82.4, 1.8), (110, 2.5), (164.8, 3.5)])
    return (s * 0.5).astype(np.float32)

MUSIC_END = 1189 / 30  # music stops on the twist line S11 "Lalu aku sadar..." (f1189)
bar = 0; tt = 0.0
while tt < MUSIC_END:
    root, ch = prog[bar % 4]
    place(music, brass([midi(m) for m in ch], beat * 4 * 0.98), tt, 0.10)
    if bar % 4 == 0: place(music, gong(), tt, 0.35)
    for b in range(4):
        tb = tt + b * beat
        if tb >= MUSIC_END: break
        place(music, pluck(midi(root - 12), 0.4, 0.4), tb, 0.35)
        place(music, pluck(midi(ch[(b + bar) % 3] + 12), 0.22, 0.6), tb + beat / 2, 0.13)
    bar += 1; tt += beat * 4
i0 = int((MUSIC_END - 0.08) * SR); music[i0:] *= np.linspace(1, 0, N - i0) ** 8
# low tension drone from the sting to the end
dn = int((DUR - MUSIC_END) * SR); td = np.arange(dn) / SR
drone = (np.sin(2 * np.pi * 55 * td) + 0.5 * np.sin(2 * np.pi * 82.4 * td) + 0.3 * np.sin(2 * np.pi * 110.3 * td)) * np.minimum(1, td / 1.2)
drone = lp_fast(drone.astype(np.float32), 600)
place(music, drone, MUSIC_END, 0.09)

# ---------------- sfx ----------------
sfx = np.zeros(N, np.float32)
def thunk(f0=90, d=0.3):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f0 * t * (1 + 0.6 * np.exp(-t * 40))) * np.exp(-t * 14) + lp_fast(noise(d), 1200) * np.exp(-t * 30) * 0.5).astype(np.float32)
def rumble(d):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 160) * 3 * np.minimum(1, t / 0.15) * np.exp(-t / (d * 0.45))
    return s.astype(np.float32)
def sting():
    n = int(2.0 * SR); t = np.arange(n) / SR
    low = np.sin(2 * np.pi * 41 * t) * np.exp(-t * 1.5) * 1.2
    hit = lp_fast(noise(2.0), 900) * np.exp(-t * 6) * 0.8
    stab = brass([midi(45), midi(48), midi(51)], 1.4); s = low + hit; s[: len(stab)] += stab * 2.2 * np.exp(-np.arange(len(stab)) / SR * 2)
    return s.astype(np.float32)
def buzz(d=0.4):
    # phone vibration: two short 180 Hz bursts + faint rattle
    n = int(d * SR); t = np.arange(n) / SR
    sq = np.sign(np.sin(2 * np.pi * 180 * t)) * 0.5
    gate = ((t < 0.15) | ((t > 0.22) & (t < 0.37))).astype(np.float32)
    return (lp_fast(sq * gate, 900) * 0.8 + hp_fast(noise(d), 2500) * gate * 0.12).astype(np.float32)
def screech(d=1.1):
    # motorbike brake screech: high noise sweep + metallic ring
    n = int(d * SR); t = np.arange(n) / SR
    s = hp_fast(noise(d), 2200) * np.sin(np.pi * t / d) ** 1.5 * 0.7
    ring = np.sin(2 * np.pi * (2400 - 900 * t / d) * t) * np.exp(-t * 2.5) * 0.25
    return (s + ring).astype(np.float32)
def tick():
    n = int(0.05 * SR); t = np.arange(n) / SR
    return (hp_fast(noise(0.05), 2000) * np.exp(-t * 60) * 0.9).astype(np.float32)
def night_amb(d):
    # soft night air: very low filtered noise + faint cricket ticks
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 350) * 0.35
    for _ in range(int(d * 2)):
        i = int(rng.uniform(0, n - int(0.06 * SR))); ln = int(0.05 * SR); tt = np.arange(ln) / SR
        s[i:i+ln] += np.sin(2 * np.pi * 4200 * tt) * np.exp(-tt * 40) * rng.uniform(0.05, 0.12)
    return s.astype(np.float32)

F = lambda f: f / 30
# --- "Pesan dari Nomorku Sendiri" cues (PLAN.md shots; times in frames/30, MEASURED) ---
place(sfx, night_amb(2.8), F(0), 0.5)          # S1 night ambience
place(sfx, buzz(), F(78), 0.7)                 # S1 phone buzz as the message arrives (gap before S2 speech f91)
place(sfx, buzz(), F(84), 0.7)                 # S2 message m1 typing
place(sfx, screech(1.1), F(350), 0.6)          # S3 brake screech on "rem motorku memang blong" (f300-386)
place(sfx, night_amb(3.2), F(394), 0.4)        # S4 night ambience
place(sfx, buzz(), F(486), 0.7)                # S4 phone buzz, second night (gap before S5 speech f498)
place(sfx, buzz(), F(492), 0.7)                # S5 message m2 typing
place(sfx, rumble(1.6), F(690), 0.7)           # S6 lift rumble as it falls ("lift kantor memang jatuh", f659-741)
place(sfx, thunk(70, 0.5), F(735), 0.8)        # S6 lift thud + doors jam
place(sfx, night_amb(3.5), F(749), 0.4)        # S7 night ambience, dread
place(sfx, night_amb(3.1), F(855), 0.4)        # S8 night ambience
place(sfx, buzz(), F(943), 0.7)                # S8 phone buzz, 11 pm (gap before S9 speech f956)
place(sfx, buzz(), F(950), 0.7)                # S9 message m3 typing
for k in range(5):                             # S10 trembling finger on the keys
    place(sfx, tick(), F(1090 + k * 18), 0.5)
place(sfx, sting(), F(1189), 0.7)              # S11 STING on the realisation
for k in range(6):                             # S13 typing the message back
    place(sfx, tick(), F(1440 + k * 12), 0.5)
place(sfx, buzz(), F(1505), 0.5)               # S13 final soft buzz as it sends

# ---------------- stems only (no voice, no ducking, no mix) ----------------
def write_wav(path, x):
    pk = float(np.max(np.abs(x)))
    if pk > 0.99:
        x = x * (0.99 / pk); print(path, "peak-normalised", f"{pk:.3f} -> 0.99")
    x = np.clip(x, -1.0, 1.0)
    pcm = (x * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    print(path, f"{len(pcm)/SR:.3f}s", f"peak={np.max(np.abs(x)):.3f} rms={float(np.sqrt(np.mean(x.astype(np.float64)**2))):.4f}")

write_wav("music.wav", music)
write_wav("sfx.wav", sfx)
print("stems ok")
