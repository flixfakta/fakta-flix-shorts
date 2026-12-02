"""Synthesized music bed + SFX stems for "Kentongan Mbah Karso" (Fakta Flix, Autopilot #2, Alur Pewaris).
Writes ONLY stems (music.wav, sfx.wav). No voice, no ducking, no mix here;
mixing is mix.py. STANDING RULE (bos, 30 Nov 2026): music at -12 dB vs voice,
NO kick/snare drums (low sine sweep sounds like farting on phone speakers)."""
import numpy as np, subprocess, wave

SR = 48000
DUR = 2646 / 30  # 88.2 s voiceover, 2646 frames @ 30 fps (phrases.json frames30)
N = int(DUR * SR)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR

def load_voice():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "voice.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    v = np.frombuffer(raw, np.float32).copy()
    out = np.zeros(N, np.float32); out[:min(N, len(v))] = v[:N]; return out

def env(n, a=0.005, r=0.2, sus=None):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
    return e

def lp(x, k):  # one-pole low-pass, k in (0,1)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc += k * (x[i] - acc); y[i] = acc
    return y

def lp_fast(x, cutoff):
    # FFT brick-ish low-pass (fast, fine for beds)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 - 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if i < N and j > i: buf[i:j] += sig[: j - i] * gain

midi = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------- music ----------------
music = np.zeros(N, np.float32)
BPM = 104; beat = 60 / BPM
prog = [(57, [57, 60, 64]), (55, [55, 60, 64]), (53, [53, 57, 62]), (52, [52, 57, 60])]  # pentatonic, gamelan-like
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
def drum(kind):
    if kind == "kick":
        n = int(0.35 * SR); t = np.arange(n) / SR; f = 50 + 90 * np.exp(-t * 30)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)).astype(np.float32)
    n = int(0.18 * SR); t = np.arange(n) / SR
    s = rng.standard_normal(n) * np.exp(-t * 28) * 0.6 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 20) * 0.5
    return hp_fast(s.astype(np.float32), 300)

def gong():
    n = int(2.5 * SR); t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(55, 1.2), (82.4, 1.8), (110, 2.5), (164.8, 3.5)])
    return (s * 0.5).astype(np.float32)

def bubble(d=1.5):
    # sparse rising blips for the cauldron brew
    n = int(d * SR); s = np.zeros(n, np.float32)
    for _ in range(int(d * 9)):
        i = int(rng.uniform(0, n - int(0.09 * SR))); ln = int(0.08 * SR); tt = np.arange(ln) / SR
        f0 = rng.uniform(300, 900)
        s[i:i+ln] += np.sin(2 * np.pi * (f0 + 400 * tt) * tt) * np.exp(-tt * 18) * rng.uniform(0.3, 0.8)
    return s

def roar(d=1.2):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 320) * np.minimum(1, t / 0.08) * np.exp(-t * 1.8) * 1.4
    s += np.sin(2 * np.pi * 55 * t) * np.exp(-t * 2.0) * 0.8
    return s.astype(np.float32)

MUSIC_END = 53.90  # music stops just before the twist "Bukan kentongannya yang membangunkan warga" (54.09s, S13); sting + drone after
bar = 0; tt = 0.0
while tt < MUSIC_END:
    root, ch = prog[bar % 4]
    place(music, brass([midi(m) for m in ch], beat * 4 * 0.98), tt, 0.10)
    if bar % 4 == 0: place(music, gong(), tt, 0.20)
    for b in range(4):
        tb = tt + b * beat
        if tb >= MUSIC_END: break
        # Drum dihapus (2026-11-30): kick-nya terdengar seperti kentut di speaker HP dan mengganggu voiceover. Bed tinggal brass + petik + gong saja.
        place(music, pluck(midi(root - 12), 0.4, 0.4), tb, 0.18)
        place(music, pluck(midi(ch[(b + bar) % 3] + 12), 0.22, 0.6), tb + beat / 2, 0.13)
    if bar % 2 == 1:  # little fanfare figure
        for k, m in enumerate([ch[0] + 12, ch[1] + 12, ch[2] + 12]):
            place(music, brass([midi(m)], beat * 0.45), tt + 2 * beat + k * beat * 0.5, 0.07)
    bar += 1; tt += beat * 4
# fade the bed at the stop
i0 = int((MUSIC_END - 0.08) * SR); music[i0:] *= np.linspace(1, 0, N - i0) ** 8
# tension drone from the sting to the end
dn = int((DUR - MUSIC_END) * SR); td = np.arange(dn) / SR
drone = (np.sin(2 * np.pi * 55 * td) + 0.5 * np.sin(2 * np.pi * 82.4 * td) + 0.3 * np.sin(2 * np.pi * 110.3 * td)) * np.minimum(1, td / 1.2)
drone = lp_fast(drone.astype(np.float32), 600)
place(music, drone, MUSIC_END, 0.05)

# ---------------- sfx ----------------
sfx = np.zeros(N, np.float32)
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def thunk(f0=90, d=0.3):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f0 * t * (1 + 0.6 * np.exp(-t * 40))) * np.exp(-t * 14) + lp_fast(noise(d), 1200) * np.exp(-t * 30) * 0.5).astype(np.float32)
def rumble(d):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 160) * 3 * np.minimum(1, t / 0.15) * np.exp(-t / (d * 0.45))
    return s.astype(np.float32)
def crash(d=1.2):
    n = int(d * SR); t = np.arange(n) / SR; s = np.zeros(n, np.float32)
    for k in range(14):
        tk = rng.uniform(0, d * 0.6); i = int(tk * SR); g = thunk(rng.uniform(60, 160), 0.35) * rng.uniform(0.3, 0.9)
        s[i:i + len(g)] += g[: n - i]
    s += lp_fast(noise(d), 2500) * np.exp(-t * 3) * 0.25
    return s
def cuckoo():
    out = []
    for f, d in [(740, 0.16), (587, 0.24)]:
        n = int(d * SR); t = np.arange(n) / SR
        out.append(np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.01) * np.exp(-t * 6)); out.append(np.zeros(int(0.06 * SR)))
    return np.concatenate(out).astype(np.float32)
def scrape(d=0.8):
    n = int(d * SR); t = np.arange(n) / SR
    s = noise(d) * (0.5 + 0.5 * np.sin(2 * np.pi * 13 * t)) * np.sin(np.pi * t / d)
    s = hp_fast(lp_fast(s, 5000), 1500)
    ring = np.sin(2 * np.pi * 1870 * t) * np.exp(-t * 3) * 0.2
    return (s * 0.6 + ring).astype(np.float32)
def ting():
    n = int(1.2 * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(2093, 4), (3136, 6), (4186, 8)]) * 0.3).astype(np.float32)
def whistle():
    # old steam-train whistle: two notes, airy and slightly detuned
    out = []
    for f, d in [(1245, 0.5), (988, 0.8)]:
        n = int(d * SR); t = np.arange(n) / SR
        s = (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * (f * 1.005) * t) + 0.2 * np.sin(2 * np.pi * f * 2 * t))
        out.append(s * np.minimum(1, t / 0.05) * np.exp(-t * 1.6) * 0.35)
    return np.concatenate(out).astype(np.float32)
def chuff(d=2.5):
    # steam chuff: repeating low noise puffs, speeding up slightly
    n = int(d * SR); t = np.arange(n) / SR
    s = np.zeros(n, np.float32)
    rate = 2.2 + 1.2 * t / d
    ph = np.cumsum(rate) / SR
    puffs = (np.mod(ph, 1) < 0.25).astype(np.float32)
    s = lp_fast(noise(d), 900) * puffs * np.minimum(1, t / 0.3)
    return s.astype(np.float32)
def sting():
    n = int(2.0 * SR); t = np.arange(n) / SR
    low = np.sin(2 * np.pi * 41 * t) * np.exp(-t * 1.5) * 1.2
    hit = lp_fast(noise(2.0), 900) * np.exp(-t * 6) * 0.8
    stab = brass([midi(45), midi(48), midi(51)], 1.4); s = low + hit; s[: len(stab)] += stab * 2.2 * np.exp(-np.arange(len(stab)) / SR * 2)
    return s.astype(np.float32)
def creak(d=0.6, f0=140):
    n = int(d * SR); t = np.arange(n) / SR
    rate = f0 * (1 + 0.35 * np.sin(2 * np.pi * 1.3 * t / d))
    ph = np.cumsum(rate) / SR; pulses = (np.mod(ph, 1) < 0.08).astype(np.float32)
    s = lp_fast(pulses * (0.6 + 0.4 * rng.random(n).astype(np.float32)), 2200) * np.sin(np.pi * t / d)
    return hp_fast(s, 200) * 2.5
def snap():
    d = 0.5; n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(noise(d), 800) * np.exp(-t * 18) * 1.4 + np.pad(thunk(120, 0.4), (0, n - int(0.4 * SR))) * 0.6).astype(np.float32)
def splash(d=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 4000) * (np.exp(-t * 4) * np.minimum(1, t / 0.01)) + lp_fast(noise(d), 400) * np.exp(-t * 7) * 1.5
    return s.astype(np.float32)
def whoosh(d=0.5):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 1500) * np.sin(np.pi * t / d) ** 2 * 0.6).astype(np.float32)
def snore(d=1.1):
    n = int(d * SR); t = np.arange(n) / SR
    buzz = (np.mod(np.cumsum(60 + 25 * np.sin(np.pi * t / d)) / SR, 1) < 0.3).astype(np.float32)
    return (lp_fast(buzz * 0.5 + noise(d) * 0.15, 700) * np.sin(np.pi * t / d) ** 2).astype(np.float32)
def leaves(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(lp_fast(noise(d), 6000), 2500) * (0.3 + 0.3 * np.sin(2 * np.pi * 0.7 * t) ** 2) * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4)).astype(np.float32)
def water(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 900) * 0.5 + hp_fast(lp_fast(noise(d), 3000), 1200) * 0.15 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * t))).astype(np.float32)

def crackle(d=2.0):
    # ember crackle: sparse short noise pops
    n = int(d * SR); s = np.zeros(n, np.float32)
    for _ in range(int(d * 14)):
        i = int(rng.uniform(0, n - int(0.03 * SR))); ln = int(0.02 * SR)
        s[i:i+ln] += hp_fast(noise(0.02), 1800) * rng.uniform(0.4, 1.0)
    return s
def cheer(d=1.2):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(noise(d), 900) * np.minimum(1, t / 0.15) * np.exp(-t * 1.2) * 0.5).astype(np.float32)


def thunder(d=1.5):
    # lightning crack + rolling rumble (no low sine-sweep kick anywhere)
    return (crash(d) * 0.8 + rumble(d) * 0.7).astype(np.float32)

F = lambda f: f / 30

def tok(g=1.0):
    # hollow wooden kentongan knock: 230 Hz body + click, no low sine-sweep kick
    d = 0.18; n = int(d * SR); t = np.arange(n) / SR
    body = np.sin(2 * np.pi * 230 * t) * np.exp(-t * 28) + 0.5 * np.sin(2 * np.pi * 460 * t) * np.exp(-t * 40)
    click = hp_fast(noise(d), 1200) * np.exp(-t * 60) * 0.8
    return ((body + click) * g).astype(np.float32)

# --- Kentongan Mbah Karso cues (times in seconds, from phrases.json sentences) ---
place(sfx, tok(0.5), 1.3, 0.6)                # S1: Mbah menabuh (lembut, malam)
place(sfx, tok(0.5), 2.5, 0.6)                # S1
place(sfx, tok(0.5), 3.7, 0.6)                # S1
place(sfx, tok(0.8), 5.1, 0.7)                # S2: tiga kali ketukan, jelas
place(sfx, tok(0.8), 6.9, 0.7)                # S2
place(sfx, tok(0.8), 8.1, 0.7)                # S2
place(sfx, whoosh(0.7), 10.2, 0.35)           # S3: pan ke warga
place(sfx, tok(0.3), 14.5, 0.35)              # S4: kentongan jauh dari kamar Bagas
place(sfx, tok(0.3), 16.0, 0.35)              # S4
place(sfx, thunk(110, 0.3), 19.0, 0.5)        # S5: Bagas protes menunjuk
place(sfx, whoosh(0.6), 27.0, 0.35)           # S7: Mbah pergi ke pasar
place(sfx, thunk(100, 0.3), 32.5, 0.5)        # S8: kentongan disembunyikan
place(sfx, crackle(4.5), 36.0, 0.5)           # S9: kabel warung terbakar
place(sfx, whoosh(0.7), 36.0, 0.4)            # S9: api membesar
place(sfx, crackle(4.0), 40.5, 0.35)          # S10: asap mengepul, gang sunyi
place(sfx, tok(0.9), 45.1, 0.8)               # S11: Bagas menabuh keras-keras (cepat, panik)
place(sfx, tok(0.9), 45.5, 0.8)               # S11
place(sfx, tok(0.9), 45.9, 0.8)               # S11
place(sfx, tok(0.9), 46.4, 0.8)               # S11
place(sfx, tok(0.9), 46.9, 0.8)               # S11
place(sfx, tok(0.9), 47.5, 0.8)               # S11
place(sfx, tok(0.9), 48.1, 0.8)               # S11
place(sfx, sting(), 54.0, 0.7)                # S13: sting di twist "Bukan kentongannya..."
place(sfx, tok(0.8), 69.2, 0.7)               # S16: Mbah menabuh tiga kali
place(sfx, tok(0.8), 70.6, 0.7)               # S16
place(sfx, tok(0.8), 72.0, 0.7)               # S16
place(sfx, whoosh(0.7), 74.0, 0.4)            # S17: warga berhamburan
place(sfx, splash(1.2), 74.3, 0.6)            # S17: ember air
place(sfx, splash(1.0), 75.6, 0.6)            # S17
place(sfx, splash(1.0), 76.6, 0.6)            # S17: api padam
place(sfx, tok(0.45), 79.3, 0.45)             # S18: belajar menabuh (pelan)
place(sfx, tok(0.45), 80.6, 0.45)             # S18
place(sfx, tok(0.45), 81.8, 0.45)             # S18
place(sfx, tok(0.4), 83.4, 0.4)               # S19: dua pasang tangan (lembut)
place(sfx, tok(0.4), 84.4, 0.4)               # S19
place(sfx, tok(0.4), 85.4, 0.4)               # S19
place(sfx, tok(0.4), 86.6, 0.4)               # S19
place(sfx, tok(0.4), 87.6, 0.4)               # S19
place(sfx, gong(), 87.5, 0.12)                # S19: gong lembut penutup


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
