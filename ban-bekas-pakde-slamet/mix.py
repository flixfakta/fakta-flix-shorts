"""mix.py — SKILL 4.7 level lock for "Perang yang Dimulai karena Sebuah Ember".

Usage: python3 mix.py voice.mp3 music.wav sfx.wav
Writes mix_raw.wav (48 kHz mono 16-bit), the input finish.sh expects.

Rules (SKILL.md 4.7):
- Music locked to exactly 50% of the voice's gated RMS (-6 dB).
- SFX at 50% or slightly less, peaks capped at 0.7x the voice peak.
- NO ducking, NO compression that would change this ratio.
- Only one linear gain plus a peak limiter on the whole mix.
"""
import sys, subprocess, wave
import numpy as np

SR = 48000
voice_path, music_path, sfx_path = sys.argv[1], sys.argv[2], sys.argv[3]


def load_voice(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64).copy()


def load_wav(path):
    with wave.open(path) as w:
        assert w.getframerate() == SR and w.getnchannels() == 1, (path, w.getframerate(), w.getnchannels())
        n = w.getnframes()
        return np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float64) / 32767.0


def db(x):
    return 20 * np.log10(x) if x > 0 else -np.inf


voice = load_voice(voice_path)
N = len(voice)
music = load_wav(music_path)
sfx = load_wav(sfx_path)
for name, a in (("music", music), ("sfx", sfx)):
    if len(a) < N:
        a = np.pad(a, (0, N - len(a)))
    elif len(a) > N:
        a = a[:N]
    if name == "music":
        music = a
    else:
        sfx = a

peak_v = float(np.max(np.abs(voice)))
# Gated RMS: voice samples above -40 dBFS (speech, not pauses/silence).
gate = np.abs(voice) > 0.01
rms_v = float(np.sqrt(np.mean(voice[gate] ** 2)))
print(f"voice: dur={N/SR:.3f}s peak={peak_v:.3f} ({db(peak_v):.1f} dBFS) "
      f"gated_rms={rms_v:.4f} ({db(rms_v):.1f} dBFS) gated_samples={int(gate.sum())}/{N}")

# --- music: Lawang Sewu pakai 25% (-12 dB), bukan 50% (-6 dB) ---
# Kakak bilang musiknya terlalu keras dan mengganggu voiceover (2026-11-30),
# jadi level musik diturunkan atas permintaan Kakak. SFX tetap di -6 dB.
rms_m = float(np.sqrt(np.mean(music ** 2)))
g_music = 0.25 * rms_v / rms_m if rms_m > 0 else 0.0
music_s = music * g_music
print(f"music: rms={rms_m:.4f} gain={g_music:.4f} -> scaled_rms={float(np.sqrt(np.mean(music_s**2))):.4f} "
      f"({db(float(np.sqrt(np.mean(music_s**2)))) - db(rms_v):.1f} dB vs voice)")

# --- sfx: active-RMS at/below 50% of voice, peak capped at 0.7x voice peak ---
peak_s = float(np.max(np.abs(sfx)))
active = np.abs(sfx) > 0.01 * peak_s
rms_s_active = float(np.sqrt(np.mean(sfx[active] ** 2))) if active.any() else 0.0
g_sfx_rms = 0.5 * rms_v / rms_s_active if rms_s_active > 0 else 0.0
g_sfx_peak = 0.7 * peak_v / peak_s if peak_s > 0 else 0.0
g_sfx = min(g_sfx_rms, g_sfx_peak)
sfx_s = sfx * g_sfx
rms_s_scaled = float(np.sqrt(np.mean(sfx_s[active] ** 2))) if active.any() else 0.0
print(f"sfx: peak={peak_s:.3f} active_rms={rms_s_active:.4f} gain={g_sfx:.4f} "
      f"(rms-limited {g_sfx_rms:.4f}, peak-limited {g_sfx_peak:.4f}) -> "
      f"scaled_active_rms={rms_s_scaled:.4f} ({db(rms_s_scaled) - db(rms_v):.1f} dB vs voice), "
      f"scaled_peak={float(np.max(np.abs(sfx_s))):.3f} ({float(np.max(np.abs(sfx_s)))/peak_v:.2f}x voice peak)")

# --- mix: voice + stems, no ducking, no compression ---
mix = voice + music_s + sfx_s
peak_mix = float(np.max(np.abs(mix)))
lin_gain = 1.0
if peak_mix > 0.99:
    lin_gain = 0.99 / peak_mix
    mix = mix * lin_gain
print(f"mix: peak_before_limiter={peak_mix:.3f} linear_gain={lin_gain:.4f} "
      f"peak_after={float(np.max(np.abs(mix))):.3f}")
# 40 ms fade-out at the very end only, to avoid a click.
fade = int(0.04 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)

pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
with wave.open("mix_raw.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f"mix_raw.wav: {len(pcm)/SR:.3f}s peak={float(np.max(np.abs(mix))):.3f}")
print("LEVEL CHECK: music -12.0 dB vs voice target (Kakak minta lebih pelan); "
      f"music actual {db(float(np.sqrt(np.mean(music_s**2)))) - db(rms_v):.1f} dB, "
      f"sfx active {db(rms_s_scaled) - db(rms_v):.1f} dB (must be <= -6.0)")
