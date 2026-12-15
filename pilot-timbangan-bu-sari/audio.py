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
DUR = 90.23           # VO bersih 89,23 + hold loop 1 dtk, TANPA kartu TAMAT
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
# musik meredup sebelum twist angka (54,83), kembali setelahnya
tt_arr = np.arange(N) / SR
dip = np.ones(N, np.float32)
dip *= 1 - 0.85 * np.clip((tt_arr - 53.6) / 1.0, 0, 1) * np.clip((57.2 - tt_arr) / 1.2, 0, 1)
dip *= 1 - 0.7 * np.clip((tt_arr - 86.9) / 0.6, 0, 1) * np.clip((88.6 - tt_arr) / 0.8, 0, 1)
music *= dip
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


# ---------------- SFX per adegan (di bawah suara) ----------------
def thud(d=0.35, f=95):  # karung ditaruh: dentum lembut + gesekan karung
    n=int(d*SR); t=np.arange(n)/SR
    return (np.sin(2*np.pi*f*t)*np.exp(-t*14)*0.5
            + lp_fast(noise(d),900)*np.exp(-t*9)*0.35).astype(np.float32)
def rustle(d=0.6):  # karung diangkat: gesekan kain/beras
    n=int(d*SR); t=np.arange(n)/SR
    return (lp_fast(noise(d),2600)*np.sin(np.pi*t/d)**2*0.30).astype(np.float32)
def clank():  # anak timbangan besi menyentuh platform
    n=int(0.7*SR); t=np.arange(n)/SR
    return (sum(np.sin(2*np.pi*f*t)*np.exp(-t*k) for f,k in
            [(1244,16),(1870,20),(2637,26),(3520,32)])*0.16
            + lp_fast(noise(0.7),5000)*np.exp(-t*40)*0.2).astype(np.float32)
def needle_click():  # jarum timbangan berhenti: klik + ting kecil
    n=int(0.5*SR); t=np.arange(n)/SR
    return (lp_fast(noise(0.5),6000)*np.exp(-t*60)*0.35
            + np.sin(2*np.pi*2217*t)*np.exp(-t*9)*0.10).astype(np.float32)
def rain_far(d=3.4):  # hujan jauh baru berhenti / sisa gerimis
    n=int(d*SR); t=np.arange(n)/SR
    a=np.minimum(1,t/0.5)*np.minimum(1,(d-t)/0.8)
    return (lp_fast(noise(d),1800)*a*0.055).astype(np.float32)
def stove_hiss(d=6.4):  # desis kompor dapur pelan
    n=int(d*SR); t=np.arange(n)/SR
    a=np.minimum(1,t/0.4)*np.minimum(1,(d-t)/0.6)
    return ((noise(d)-lp_fast(noise(d),2400))*a*0.028).astype(np.float32)
def vapor(d=9.5):  # uap lembut cutaway
    n=int(d*SR); t=np.arange(n)/SR
    a=np.minimum(1,t/0.8)*np.minimum(1,(d-t)/1.0)
    return (lp_fast(noise(d),1100)*a*0.05).astype(np.float32)
def chirp(f0=2900):  # kicau pagi jauh, sangat pelan
    d=0.28; n=int(d*SR); t=np.arange(n)/SR
    f=f0+700*np.sin(2*np.pi*9*t)
    return (np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*t/d)**2*0.035).astype(np.float32)
def steps(d=2.2):  # langkah datang mengangkat karung
    out=np.zeros(int(d*SR),np.float32)
    for i in range(5):
        place(out, thud(0.22,80), i*0.42, 0.35)
    return out

# cue mengikuti timing kalimat VO (timing.py)
place(sfx, thud(), 0.25, 0.8)            # karung di timbangan (adegan 1)
place(sfx, needle_click(), 3.19, 0.9)    # "Sepuluh kilo pas"
place(sfx, steps(), 7.0, 0.8)            # Pak Hendra datang (adegan 2)
place(sfx, rustle(), 7.1, 0.8)
place(sfx, thud(), 20.2, 0.5)            # pinjam timbangan (adegan 5)
place(sfx, clank(), 24.35, 1.0)          # anak timbangan ditaruh
place(sfx, needle_click(), 25.59, 0.9)   # jarum pas di tengah
place(sfx, ting(), 27.46, 0.35)          # "Timbangannya sehat"
place(sfx, stove_hiss(), 30.51, 1.0)     # dapur + kompor (adegan 7)
place(sfx, rustle(0.8), 37.15, 0.9)      # angkat karung baru (adegan 8)
place(sfx, rain_far(), 39.86, 1.0)       # hujan baru berhenti (adegan 9)
place(sfx, thud(), 43.1, 0.8)            # timbang bertiga (adegan 10)
place(sfx, needle_click(), 44.94, 1.0)   # sepuluh kilo dua ons
place(sfx, rustle(), 46.9, 0.8)          # simpan semalam (adegan 11)
place(sfx, thud(0.3,85), 48.3, 0.6)
for ct, cf in [(49.7,2900),(51.3,3300),(53.0,2700)]:  # pagi subuh
    place(sfx, chirp(cf), ct, 1.0)
place(sfx, needle_click(), 54.83, 1.1)   # TWIST: jarum berhenti 10 kg pas
place(sfx, ting(), 54.9, 0.4)
place(sfx, vapor(), 59.87, 1.0)          # cutaway uap air (adegan 14-15)
place(sfx, rustle(), 71.85, 0.9)         # Pak Hendra mengangkat karungnya
place(sfx, thud(), 79.8, 0.7)            # timbang ulang (adegan 17)
place(sfx, needle_click(), 83.53, 1.0)   # sepuluh kilo pas
for ct, cf in [(85.0,3100),(87.6,2800)]:
    place(sfx, chirp(cf), ct, 0.9)

import wave as _w
for _name, _buf in [('music.wav', music), ('sfx.wav', sfx)]:
    _peak = float(np.max(np.abs(_buf))) or 1.0
    _b = _buf * min(1.0, 0.9 / _peak)
    with _w.open(_name, 'wb') as _f:
        _f.setnchannels(1); _f.setsampwidth(2); _f.setframerate(SR)
        _f.writeframes((_b * 32767).astype(np.int16).tobytes())
    print(_name, f'{DUR:.2f}s peak {_peak:.2f}')
