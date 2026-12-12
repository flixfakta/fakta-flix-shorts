#!/usr/bin/env python3
"""Bed musik synth + SFX dasar gaya referensi -> music.wav + sfx.wav.

Aturan standing bos: TANPA low sine-sweep kick drum (di speaker HP
terdengar seperti kentut). Bed hanya pluck, brass pad, gong pelan.
Level akhir diatur mix.py (musik -12 dB di bawah VO); file ini cukup
membuat bed yang bersih. Sesuaikan DUR dengan durasi VO + kartu akhir,
dan cue SFX dengan storyboard.
"""
import wave
import numpy as np

SR = 48000
DUR = 68.74            # <-- sesuaikan: durasi VO (detik) + 2.5 kartu akhir
N = int(DUR * SR)
rng = np.random.default_rng(7)
music = np.zeros(N, np.float32)
sfx = np.zeros(N, np.float32)

def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)

def lp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x)).astype(np.float32)

def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if i < N and j > i:
        buf[i:j] += sig[:j - i] * gain

midi = lambda m: 440 * 2 ** ((m - 69) / 12)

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

def gong(f=196.0, dur=2.4):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * f * r * t) * np.exp(-t * (1.2 + i))
            for i, r in enumerate([1, 1.48, 2.09, 2.94]))
    return (s * np.minimum(1, t / 0.01) * 0.25).astype(np.float32)

# ---------------- bed musik: pluck + brass pad + gong pelan, tanpa kick ----
BPM = 96; beat = 60 / BPM
prog = [(57, [57, 60, 64]), (53, [53, 57, 60]), (55, [55, 59, 62]), (52, [52, 56, 59])]  # Am F G E
bar = 0; tt = 0.0
while tt < DUR - 2.5:                      # berhenti sebelum kartu akhir
    root, ch = prog[bar % 4]
    place(music, brass([midi(m) for m in ch], beat * 4 * 0.98), tt, 0.10)
    for b in range(4):
        tb = tt + b * beat
        place(music, pluck(midi(root - 12), 0.4, 0.4), tb, 0.30)
        place(music, pluck(midi(ch[(b + bar) % 3] + 12), 0.22, 0.6), tb + beat / 2, 0.11)
    if bar % 8 == 7:
        place(music, gong(), tt, 0.5)
    bar += 1; tt += beat * 4
fade = int(1.2 * SR)
music[-fade:] *= np.linspace(1, 0, fade) ** 2
place(music, gong(220.0, 2.2), DUR - 2.4, 0.6)   # gong kartu akhir

# ---------------- SFX dasar (cue sesuaikan storyboard) ---------------------
def noise(d):
    return rng.standard_normal(int(d * SR)).astype(np.float32)

def splash(d=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 4000) * (np.exp(-t * 4) * np.minimum(1, t / 0.01))
            + lp_fast(noise(d), 400) * np.exp(-t * 7) * 1.5).astype(np.float32)

def whoosh(d=0.5):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 1500) * np.sin(np.pi * t / d) ** 2 * 0.6).astype(np.float32)

def ting():
    n = int(1.2 * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k)
                for f, k in [(2093, 4), (3136, 6), (4186, 8)]) * 0.3).astype(np.float32)


# cue storyboard biopori (volume wajar, di bawah VO)
def rain(d=2.7):
    n=int(d*SR); t=np.arange(n)/SR
    env=np.minimum(1,t/0.4)*np.minimum(1,(d-t)/0.5)
    return (lp_fast(noise(d),3500)*env*0.35).astype(np.float32)
place(sfx, rain(2.7), 23.9, 0.5)          # malam hujan deras
place(sfx, rain(4.5), 50.7, 0.3)          # hujan perbandingan beton vs biopori
place(sfx, splash(), 28.9, 0.35)          # banjir coklat meluber
place(sfx, whoosh(), 42.1, 0.4)           # masuk cutaway bawah tanah
place(sfx, ting(), 66.25, 0.6)            # kartu TAMAT
# contoh cue lama:
# place(sfx, splash(), 1.2, 0.5)
# place(sfx, whoosh(), 4.0, 0.6)
# place(sfx, ting(), DUR - 2.5, 0.7)

for name, buf in (("music.wav", music), ("sfx.wav", sfx)):
    peak = float(np.max(np.abs(buf)))
    out = buf * min(1.0, 0.9 / peak) if peak > 0 else buf
    with wave.open(name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((out * 32767).astype(np.int16).tobytes())
    print(name, f"{DUR:.1f}s peak={peak:.2f}")
