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
DUR = 68.0            # VO 64,53 + tahan penutup ~3,5 dtk, TANPA kartu TAMAT (bos 2026-12-13)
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

def clank(f=2400):  # palu memukul seng: denting logam pendek
    d=0.28; n=int(d*SR); t=np.arange(n)/SR
    return (sum(np.sin(2*np.pi*fr*t)*np.exp(-t*k) for fr,k in
            [(f,22),(f*1.51,30),(f*2.32,38)])*0.22
            + lp_fast(noise(d),6000)*np.exp(-t*60)*0.5).astype(np.float32)
def tile_tok():  # genteng diketuk: tok kayu/tanah
    d=0.14; n=int(d*SR); t=np.arange(n)/SR
    return (np.sin(2*np.pi*620*t)*np.exp(-t*34)*0.3
            + lp_fast(noise(d),1800)*np.exp(-t*50)*0.4).astype(np.float32)
def heat(d=2.6):  # dengung panas terik pelan
    n=int(d*SR); t=np.arange(n)/SR
    x = lp_fast(noise(d), 900) - lp_fast(noise(d), 250)
    return (x*np.minimum(1,t/0.4)*np.minimum(1,(d-t)/0.4)*0.35).astype(np.float32)
def fan(d=1.6):  # kipas-kipas tangan: hembusan berulang
    n=int(d*SR); t=np.arange(n)/SR
    x = lp_fast(noise(d), 1400)
    return (x*(0.5+0.5*np.sin(2*np.pi*3.6*t))**2*np.minimum(1,t/0.1)*np.minimum(1,(d-t)/0.15)*0.4).astype(np.float32)
def breeze(d=2.8):  # angin sepoi interior adem
    n=int(d*SR); t=np.arange(n)/SR
    x = lp_fast(noise(d), 1100)
    return (x*(0.6+0.4*np.sin(2*np.pi*0.7*t))*np.minimum(1,t/0.5)*np.minimum(1,(d-t)/0.5)*0.3).astype(np.float32)
def cluck(f=900):  # ayam berkotek pendek
    d=0.16; n=int(d*SR); t=np.arange(n)/SR
    ph = 2*np.pi*(f*t - 0.5*f*0.6*t*t/d)
    return ((np.sin(ph)+0.5*np.sin(2*ph))*np.exp(-t*20)*0.16).astype(np.float32)

# 1 hook dua atap 0-5.29: burung pagi + denting seng kena matahari
place(sfx, bird, 0.6, 0.25); place(sfx, clank(3200), 2.4, 0.5); place(sfx, bird, 4.2, 0.18)
# 2 memalu seng di tangga 5.29-8.58
for tt in (5.7, 6.25, 6.8, 7.35, 7.9): place(sfx, clank(), tt, 0.8)
# 3 Hendra bangga 8.58-13.04
place(sfx, clank(2800), 9.2, 0.45); place(sfx, bird, 11.6, 0.2)
# 4 genteng tua Galih 13.04-17.03: tok genteng
for tt in (14.2, 15.4): place(sfx, tile_tok(), tt, 0.8)
place(sfx, bird, 16.2, 0.2)
# 5-6 warga + jembatan kemarau 17.03-22.83
place(sfx, bird, 18.0, 0.2); place(sfx, whoosh(0.7), 22.4, 0.45)
# 7 matahari terik 22.83-26.69
place(sfx, heat(3.6), 23.0, 0.8); place(sfx, fan(1.8), 24.6, 0.7)
# 8 interior oven 26.69-30.61
place(sfx, heat(3.8), 26.8, 0.9); place(sfx, fan(2.6), 27.6, 0.9)
# 9 interior adem 30.61-34.49
place(sfx, breeze(3.6), 30.8, 0.8); place(sfx, bird, 32.8, 0.22)
# 10 mengintip Kok bisa?! 34.49-38.05
place(sfx, whoosh(0.5), 34.8, 0.4); place(sfx, ting(), 36.6, 0.4)
# 11-13 cutaway atap 38.05-51.23: whoosh panas + tok genteng
place(sfx, whoosh(0.8), 38.2, 0.5); place(sfx, heat(3.2), 42.0, 0.7)
place(sfx, whoosh(0.8), 46.3, 0.45)
for tt in (47.4, 49.2): place(sfx, tile_tok(), tt, 0.7)
# 14 termometer selisih 5 derajat 51.23-54.75
place(sfx, ting(), 52.6, 0.45); place(sfx, heat(2.4), 51.4, 0.5)
# 15 bawa tangga+palu 54.75-57.87: denting tangga kayu
place(sfx, bird, 55.2, 0.22)
for tt in (55.6, 56.5, 57.3): place(sfx, tile_tok(), tt, 0.55)
# 16 minta diajari 57.87-60.63
place(sfx, bird, 59.4, 0.18)
# 17 penutup kandang ayam 60.63-68: ayam + burung sore + ting lelucon
for i, tt in enumerate((61.6, 62.3, 63.4, 64.6, 66.0)):
    place(sfx, cluck(820+90*i), tt, 0.9)
place(sfx, bird, 62.8, 0.2); place(sfx, ting(), 64.9, 0.4); place(sfx, bird, 66.6, 0.16)

for name, buf in (("music.wav", music), ("sfx.wav", sfx)):
    peak = float(np.max(np.abs(buf)))
    out = buf * min(1.0, 0.9 / peak) if peak > 0 else buf
    with wave.open(name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((out * 32767).astype(np.int16).tobytes())
    print(name, f"{DUR:.1f}s peak={peak:.2f}")
