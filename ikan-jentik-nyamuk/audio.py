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
DUR = 91.0            # v3: VO 87,59 + tahan penutup ~3,4 dtk, TANPA kartu TAMAT (bos 2026-12-13)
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
while tt < DUR - 1.6:                      # musik mengisi tahan penutup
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
place(music, gong(220.0, 2.2), DUR - 2.6, 0.5)   # gong lembut penutup (bukan kartu)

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

# cue storyboard ikan-jentik — SFX wajib (bos 2026-12-13):
# sampel CC0 dari workspace/shorts/sfx-library/github-cc0/ + prosedural.
# Volume di bawah VO, musik tetap -12 dB tanpa kick.
import subprocess as _sp, os as _os
LIB = _os.path.expanduser("~/workspace/shorts/sfx-library/github-cc0")
def sample(name):
    raw = _sp.run(["ffmpeg","-v","error","-i",f"{LIB}/{name}","-ac","1",
                   "-ar",str(SR),"-f","f32le","-"],capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()
def spray(d=0.9):  # desis semprotan insektisida: noise terang berdenyut
    n=int(d*SR); t=np.arange(n)/SR
    x = noise(d) - lp_fast(noise(d), 3000)
    pulse = 0.6 + 0.4*np.sin(2*np.pi*7*t)
    return (x*pulse*np.minimum(1,t/0.04)*np.minimum(1,(d-t)/0.12)*0.30).astype(np.float32)
def buzz(d=2.0, f0=620):  # dengung nyamuk: saw tipis + vibrato, pelan
    n=int(d*SR); t=np.arange(n)/SR
    f = f0 + 90*np.sin(2*np.pi*6*t)
    ph = 2*np.pi*np.cumsum(f)/SR
    s = np.sin(ph) + 0.4*np.sin(2*ph) + 0.15*np.sin(3*ph)
    env = np.minimum(1,t/0.3)*np.minimum(1,(d-t)/0.3)
    return (s*env*0.045).astype(np.float32)
def scratch(d=0.5):  # garuk-garuk bentol: gesekan pendek
    n=int(d*SR); t=np.arange(n)/SR
    x = lp_fast(noise(d), 2500) - lp_fast(noise(d), 700)
    return (x*(np.sin(np.pi*t/d)**2)*0.5).astype(np.float32)
def plink(f=1500):  # ikan menyambar jentik: plink turun kecil
    d=0.16; n=int(d*SR); t=np.arange(n)/SR
    ph = 2*np.pi*(f*t - 0.5*f*0.55*t*t/d)
    return (np.sin(ph)*np.exp(-t*26)*0.35).astype(np.float32)
def bubble(f=700):  # gelembung bawah air: plink naik
    d=0.22; n=int(d*SR); t=np.arange(n)/SR
    ph = 2*np.pi*(f*t + 0.5*f*0.9*t*t/d)
    return (np.sin(ph)*np.exp(-t*14)*0.22).astype(np.float32)
def glass():  # toples kaca: denting tinggi
    n=int(0.7*SR); t=np.arange(n)/SR
    return (sum(np.sin(2*np.pi*f*t)*np.exp(-t*k)
                for f,k in [(3200,9),(4750,13),(6400,18)])*0.16).astype(np.float32)

bird = sample("bird-chirp-1.wav"); splashs = sample("props-splash.wav")
bell = sample("bright-bell-chime.wav")

# 1 hook 0-6.8: pagi desa, ciprat kolam, ikan kecil
place(sfx, bird, 0.6, 0.25); place(sfx, bird, 4.8, 0.18)
place(sfx, splash(), 1.4, 0.25); place(sfx, plink(1600), 2.6, 0.5); place(sfx, plink(1900), 5.6, 0.45)
# 2-3 semprot insektisida 6.8-17.6
for tt in (7.2, 8.6, 10.0, 11.4): place(sfx, spray(), tt, 0.38)
for tt in (13.4, 15.0, 16.4): place(sfx, spray(0.7), tt, 0.34)
place(sfx, buzz(1.6, 700), 15.8, 0.7)
# 4 ikan masuk bak + kolam 17.6-23.7
place(sfx, splashs, 18.4, 0.4); place(sfx, splash(), 20.2, 0.35)
for i, tt in enumerate((19.2, 21.0, 22.4)): place(sfx, plink(1400+200*i), tt, 0.55)
place(sfx, bird, 22.8, 0.18)
# 5-6 warga bertanya, tunggu seminggu 23.7-30.9
place(sfx, bird, 24.4, 0.2); place(sfx, bird, 28.6, 0.16)
place(sfx, whoosh(0.7), 30.4, 0.45)
# 7-8 seminggu berlalu, bentol 30.9-37.8: dengung + garuk
place(sfx, buzz(3.0, 600), 31.0, 1.0); place(sfx, buzz(2.6, 720), 34.4, 1.1)
for tt in (32.0, 33.1, 35.2, 36.3): place(sfx, scratch(), tt, 0.6)
# 9 rumah Galih bebas nyamuk 37.8-41.9: burung cerah, tanpa dengung
place(sfx, bird, 38.4, 0.3); place(sfx, bird, 40.2, 0.24)
place(sfx, splash(), 39.6, 0.22)
# 10 mengintip bak 41.9-46.0
place(sfx, whoosh(0.5), 42.2, 0.4)
for i, tt in enumerate((43.6, 44.6, 45.4)): place(sfx, plink(1500+180*i), tt, 0.5)
# 11 berburu jentik top-down 46.0-50.1: sambaran beruntun
for i, tt in enumerate((46.5, 47.2, 47.9, 48.6, 49.3)):
    place(sfx, plink(1300+170*i), tt, 0.6); place(sfx, splash(0.5), tt+0.05, 0.18)
# 12-14 cutaway bawah air 50.1-61.9
place(sfx, whoosh(0.8), 50.2, 0.5)
for i, tt in enumerate((51.4, 52.8, 54.6, 56.0, 57.4, 59.0, 60.4)):
    place(sfx, bubble(600+70*i), tt, 0.8)
for i, tt in enumerate((52.2, 55.4, 58.6, 60.9)):
    place(sfx, plink(1100+150*i), tt, 0.45)
# 15 semprot lagi 61.9-65.6
for tt in (62.4, 63.7, 64.9): place(sfx, spray(0.8), tt, 0.36)
place(sfx, buzz(1.8, 660), 63.8, 0.8)
# 16 perbandingan 65.6-70.1: dengung vs plink ikan
place(sfx, buzz(2.8, 640), 66.0, 0.9)
for i, tt in enumerate((67.2, 68.4, 69.4)): place(sfx, plink(1450+160*i), tt, 0.5)
# 17-18 sore bawa toples, minta ikan 70.1-78.0
place(sfx, bird, 70.8, 0.22); place(sfx, glass(), 72.6, 0.8)
place(sfx, bird, 75.8, 0.16)
# 19 dua ikan masuk toples 78.0-82.5
place(sfx, splashs, 79.0, 0.3); place(sfx, glass(), 80.2, 0.9)
place(sfx, plink(1700), 79.6, 0.55); place(sfx, plink(1950), 81.2, 0.55)
# 20 penutup sore 82.5-88.2
place(sfx, bird, 83.4, 0.2); place(sfx, bird, 86.2, 0.16)
place(sfx, ting(), 85.9, 0.35)
# tahan penutup 87,6-91,0: burung sore + ting lelucon, tanpa bel kartu TAMAT
place(sfx, bird, 88.6, 0.18); place(sfx, ting(), 88.2, 0.4); place(sfx, plink(1750), 89.4, 0.4)

for name, buf in (("music.wav", music), ("sfx.wav", sfx)):
    peak = float(np.max(np.abs(buf)))
    out = buf * min(1.0, 0.9 / peak) if peak > 0 else buf
    with wave.open(name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((out * 32767).astype(np.int16).tobytes())
    print(name, f"{DUR:.1f}s peak={peak:.2f}")
