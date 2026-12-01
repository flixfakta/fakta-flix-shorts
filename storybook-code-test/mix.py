"""mix.py — "Lampu Gang" (storybook-code-test), NO voiceover version.

Usage: python3 mix.py
Reads music.wav + sfx.wav (written by audio.py), writes mix_raw.wav
(48 kHz mono 16-bit), the input finish.sh expects.

There is no voice track for this clip (bos belum kirim VO), so the
music is mixed QUIET on purpose: scaled to RMS -22 dBFS, peak capped
at 0.5, with a 40 ms fade-out at the very end. No ducking, no
compression — only one linear gain. finish.sh then loudnorms the
result to -14 LUFS, same as the other Fakta Flix videos.
"""
import wave
import numpy as np

SR = 48000


def load_wav(path):
    with wave.open(path) as w:
        assert w.getframerate() == SR and w.getnchannels() == 1, path
        n = w.getnframes()
        return np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float64) / 32767.0


music = load_wav("music.wav")
sfx = load_wav("sfx.wav")
N = len(music)
assert len(sfx) == N, (len(music), len(sfx))

rms_m = float(np.sqrt(np.mean(music ** 2)))
# Target RMS -22 dBFS = 10^(-22/20) ≈ 0.0794
target_rms = 10 ** (-22 / 20)
g = target_rms / rms_m if rms_m > 0 else 0.0
mix = music * g + sfx
peak = float(np.max(np.abs(mix)))
if peak > 0.5:
    mix = mix * (0.5 / peak)
    print(f"peak capped: {peak:.3f} -> 0.5")
print(f"music: rms={rms_m:.4f} gain={g:.4f} -> scaled_rms="
      f"{float(np.sqrt(np.mean((music*g)**2))):.4f} (-22 dBFS target)")

fade = int(0.04 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)
pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
with wave.open("mix_raw.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f"mix_raw.wav: {len(pcm)/SR:.3f}s peak={float(np.max(np.abs(mix))):.3f} "
      f"rms={float(np.sqrt(np.mean(mix**2))):.4f}")
