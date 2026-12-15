#!/usr/bin/env python3
"""Mix voice + music + sfx -> mix_raw.wav.

Aturan standing bos (2026-11-30): musik -12 dB di bawah voiceover
(gain 0,25x gated RMS voice), BUKAN -6 dB. Jangan diubah tanpa izin bos.
Usage: python3 mix.py voice.mp3 music.wav sfx.wav
"""
import subprocess, sys, wave
import numpy as np

SR = 48000
MUSIC_DB = -12.0  # di bawah VO; 10**(-12/20) ~= 0.25

def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1",
                          "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def gated_rms(x):
    # RMS hanya dari bagian yang ada suaranya (jeda tidak mengecilkan acuan)
    hop = SR // 20
    frames = [x[i:i + hop] for i in range(0, max(1, len(x) - hop), hop)]
    rms = np.array([np.sqrt(np.mean(fr ** 2)) for fr in frames])
    loud = rms[rms > 0.25 * rms.max()] if len(rms) else rms
    return float(np.sqrt(np.mean(loud ** 2))) if len(loud) else 0.0

def db(x):
    return 20 * np.log10(max(x, 1e-9))

voice_path, music_path, sfx_path = sys.argv[1], sys.argv[2], sys.argv[3]
voice, music, sfx = load(voice_path), load(music_path), load(sfx_path)
n = max(len(voice), len(music), len(sfx))
pad = lambda a: np.pad(a, (0, n - len(a)))
voice, music, sfx = pad(voice), pad(music), pad(sfx)

rms_v = gated_rms(voice)
rms_m = float(np.sqrt(np.mean(music ** 2)))
g_music = (10 ** (MUSIC_DB / 20)) * rms_v / rms_m if rms_m > 0 else 0.0
music_s = music * g_music
print(f"music: gain={g_music:.4f} -> {db(float(np.sqrt(np.mean(music_s**2)))) - db(rms_v):.1f} dB vs voice (target {MUSIC_DB:.0f})")

mix = voice + music_s + sfx
peak = float(np.max(np.abs(mix)))
if peak > 0.98:
    mix = mix * (0.98 / peak)
    print(f"peak {peak:.2f} -> dinormalkan ke 0.98")
with wave.open("mix_raw.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print(f"mix_raw.wav {n / SR:.2f}s")
