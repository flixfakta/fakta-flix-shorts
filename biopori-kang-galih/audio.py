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


# cue storyboard biopori — SFX wajib (permintaan bos 2026-12-12):
# sampel CC0 dari workspace/shorts/sfx-library/github-cc0/ + prosedural.
# Volume di bawah VO (maks -6 dB), musik tetap -12 dB tanpa kick.
import subprocess as _sp, os as _os
LIB = _os.path.expanduser("~/workspace/shorts/sfx-library/github-cc0")
def sample(name):
    raw = _sp.run(["ffmpeg","-v","error","-i",f"{LIB}/{name}","-ac","1",
                   "-ar",str(SR),"-f","f32le","-"],capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()
def place_loop(buf, sig, t0, dur, gain=1.0, fade=0.4):
    n = int(dur*SR); reps = int(np.ceil(n/max(1,len(sig))))
    seg = np.tile(sig, reps)[:n].astype(np.float32)
    t = np.arange(n)/SR
    seg *= np.minimum(1, t/fade) * np.minimum(1, (dur-t)/fade)
    place(buf, seg, t0, gain)
def rain(d=2.7):
    n=int(d*SR); t=np.arange(n)/SR
    env=np.minimum(1,t/0.4)*np.minimum(1,(d-t)/0.5)
    return (lp_fast(noise(d),3500)*env*0.35).astype(np.float32)
def drill(d=0.7):  # gesekan bor tanah: noise kasar berdenyut
    n=int(d*SR); t=np.arange(n)/SR
    pulse = 0.55 + 0.45*np.sin(2*np.pi*9*t)
    return (lp_fast(noise(d),900)*pulse*np.minimum(1,t/0.05)
            *np.minimum(1,(d-t)/0.1)*0.5).astype(np.float32)
def leaves(d=0.8):  # daun kering: noise terang pendek-pendek
    n=int(d*SR); t=np.arange(n)/SR
    x = noise(d) - lp_fast(noise(d),2500)
    return (x*np.sin(np.pi*t/d)**2*0.35).astype(np.float32)
def drip(f=1400):  # tetesan meresap: plink turun
    d=0.18; n=int(d*SR); t=np.arange(n)/SR
    ph = 2*np.pi*(f*t - 0.5*f*0.6*t*t/d)
    return (np.sin(ph)*np.exp(-t*22)*0.4).astype(np.float32)

bird = sample("bird-chirp-1.wav"); rainloop = sample("rain-loop-1.wav")
thunder = sample("thunder-crack-1.wav"); splashs = sample("props-splash.wav")
bell = sample("bright-bell-chime.wav"); frog = sample("frog-croak-1.wav")

# 1 hook 0-5.8: Kang Galih mengebor, pagi desa
for tt in (0.4, 1.8, 3.2, 4.6): place(sfx, drill(), tt, 0.35)
place(sfx, bird, 0.8, 0.25); place(sfx, bird, 5.0, 0.2)
# 4 bor + isi daun 14.1-19.1
for tt in (14.4, 15.8): place(sfx, drill(), tt, 0.3)
for tt in (16.6, 17.4, 18.2): place(sfx, leaves(), tt, 0.5)
# 7 malam hujan deras 23.9-26.6
place_loop(sfx, rainloop, 23.9, 2.7, 0.55)
place(sfx, thunder, 24.1, 0.22)
# 8 pagi 26.6: burung + katak sisa hujan
place(sfx, bird, 26.8, 0.3); place(sfx, frog, 27.6, 0.25)
# 9 banjir coklat 28.9-32.3: cipratan genangan
place(sfx, splashs, 29.1, 0.5); place(sfx, splashs, 30.6, 0.4)
place(sfx, splash(), 31.4, 0.3)
# 10 halaman kering 32.3: burung pagi cerah
place(sfx, bird, 32.6, 0.3); place(sfx, bird, 34.8, 0.22)
# 13-14 cutaway + air meresap 42.1-50.7
place(sfx, whoosh(), 42.1, 0.4)
for i, tt in enumerate((47.6, 48.3, 49.0, 49.7, 50.3)):
    place(sfx, drip(1200+180*i), tt, 0.55)
# 15 perbandingan hujan 50.7-55.2 (lebih ringan)
place_loop(sfx, rainloop, 50.7, 4.5, 0.32)
place(sfx, splashs, 53.0, 0.3)
# 16-18 sore 55.2-66.4: burung sore, daun penutup
place(sfx, bird, 55.6, 0.22); place(sfx, leaves(), 63.5, 0.4)
# 19 kartu TAMAT 66.25
place(sfx, bell, 66.25, 0.45); place(sfx, ting(), 66.3, 0.5)

for name, buf in (("music.wav", music), ("sfx.wav", sfx)):
    peak = float(np.max(np.abs(buf)))
    out = buf * min(1.0, 0.9 / peak) if peak > 0 else buf
    with wave.open(name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((out * 32767).astype(np.int16).tobytes())
    print(name, f"{DUR:.1f}s peak={peak:.2f}")
