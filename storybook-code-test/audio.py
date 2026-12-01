"""Synthesized music bed for "Lampu Gang" (storybook-code-test, Fakta Flix).

Writes ONLY stems: music.wav (soft bed) + sfx.wav (silence).
NO voiceover (bos belum kirim VO untuk kalimat ini) — mixing is mix.py.
STANDING RULES (bos, 30 Nov 2026): musik pelan, jangan dominan;
NO kick/snare drums — low sine-sweep kick sounds like farting on phone
speakers. Bed = plucks + brass pads + one soft gong only.
Duration: 300 frames @ 30 fps = 10.0 s.
"""
import numpy as np, wave

SR = 48000
DUR = 300 / 30  # 10.0 s
N = int(DUR * SR)
rng = np.random.default_rng(7)


def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)


def lp_fast(x, cutoff):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x)).astype(np.float32)


def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR)
    j = min(N, i + len(sig))
    if i < N and j > i:
        buf[i:j] += sig[: j - i] * gain


midi = lambda m: 440 * 2 ** ((m - 69) / 12)

music = np.zeros(N, np.float32)
BPM = 76
beat = 60 / BPM
# Warm, slow: Am - F - C - G (senja, tenang, sedikit misterius)
prog = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [48, 52, 55]), (55, [55, 59, 62])]


def pluck(f, dur=0.5, bright=0.5):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = sum((bright ** k) * np.sin(2 * np.pi * f * (k + 1) * t) / (k + 1) for k in range(6))
    return (s * env(n, 0.003, dur * 0.35)).astype(np.float32)


def brass(fs, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for f in fs:
        ph = 2 * np.pi * f * t + 0.003 * np.sin(2 * np.pi * 5 * t)
        s += sum(np.sin((k + 1) * ph) / (k + 1) ** 1.3 for k in range(8))
    a = np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.15).clip(0)
    return lp_fast((s * a).astype(np.float32), 1800) / len(fs)


def gong():
    n = int(2.5 * SR)
    t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k)
            for f, k in [(55, 1.2), (82.4, 1.8), (110, 2.5), (164.8, 3.5)])
    return (s * 0.5).astype(np.float32)


bar = 0
tt = 0.0
while tt < DUR:
    root, ch = prog[bar % 4]
    place(music, brass([midi(m) for m in ch], beat * 4 * 0.98), tt, 0.08)
    if bar == 0:
        place(music, gong(), tt, 0.12)
    for b in range(4):
        tb = tt + b * beat
        if tb >= DUR:
            break
        # NO drums of any kind.
        place(music, pluck(midi(root - 12), 0.5, 0.4), tb, 0.22)
        place(music, pluck(midi(ch[(b + bar) % 3] + 12), 0.3, 0.6), tb + beat / 2, 0.10)
    bar += 1
    tt += beat * 4

# Fade out over the last 1 s so the clip ends soft, not cut.
i0 = int((DUR - 1.0) * SR)
music[i0:] *= np.linspace(1, 0, N - i0)


def write_wav(path, data):
    pcm = (np.clip(data, -1, 1) * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(path, f"{len(pcm)/SR:.3f}s peak={float(np.max(np.abs(data))):.3f} "
          f"rms={float(np.sqrt(np.mean(data**2))):.4f}")


write_wav("music.wav", music)
write_wav("sfx.wav", np.zeros(N, np.float32))
print("ok — music only, no drums, no voice")
