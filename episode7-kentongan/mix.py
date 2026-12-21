#!/usr/bin/env python3
"""Audio episode 7 Kentongan v2 (hantu Pak Sastro), 109,6 dtk.
VO bos utuh 107,93 dtk (output-seek -ss sesudah -i; header WAV bitrate
setengah, input-seek melompat 2x). Transkrip kepala/ekor terverifikasi
faster-whisper sebelum render: kal1 + kal23 cocok naskah.
Tok kentongan sinkron ayunan visual (daftar TOKS sama dengan
web/main-v2.js), jelas tapi pelan; tidak ada rekaman kentongan asli di
library, tok = resonansi bambu berongga + klik (cara proof ep7).
Langkah lembut -30 dBFS lowpass, BGM piano -16 dB ducking -4 saat
bicara, narasi menang. Loudnorm -16 LUFS di finish.sh."""
import subprocess, pathlib
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent
EP1 = ROOT.parent / 'episode1-radio-pak-hendra' / 'audio'
CC0 = ROOT.parent / 'sfx-library' / 'github-cc0'
VO = pathlib.Path.home() / 'workspace/user/files/Generated_Audio_December_21__2026_-_12_57PM_0_2lvy.wav'
SR = 48000; DUR = 109.6; N = int(DUR * SR)

def load(path, ss=None, dur=None):
    # PENTING: -ss HARUS sesudah -i (output-seek).
    cmd = ['ffmpeg', '-v', 'error', '-i', str(path)]
    if ss is not None: cmd += ['-ss', str(ss)]
    if dur: cmd += ['-t', str(dur)]
    cmd += ['-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True).stdout, np.float32).copy()
def gated_rms(x):
    hop = SR // 20
    rms = np.array([np.sqrt(np.mean(x[i:i+hop]**2)) for i in range(0, max(1, len(x)-hop), hop)])
    loud = rms[rms > 0.25 * rms.max()]
    return float(np.sqrt(np.mean(loud**2)))
def loop_to(sig, n):
    if len(sig) >= n: return sig[:n]
    out = np.zeros(n, np.float32); pos = 0; xf = min(SR * 2, max(1, len(sig) // 4))
    while pos < n:
        seg = sig[:min(len(sig), n - pos)]
        if pos > 0 and len(seg) > xf:
            seg = seg.copy(); seg[:xf] *= np.linspace(0, 1, xf)
            out[pos-xf:pos] *= np.linspace(1, 0, xf)
        out[pos:pos+len(seg)] += seg; pos += len(sig) - xf
    return out
def envelope(points):
    ts = np.array([p[0] for p in points]); dbs = np.array([p[1] for p in points], float)
    return 10 ** (np.interp(np.arange(N) / SR, ts, dbs) / 20)
def place(mix, sig, t, gain_db, dur=None, lowpass=None):
    if dur: sig = sig[:int(dur * SR)]
    if lowpass:
        a = lowpass; acc = 0.0; out = np.zeros_like(sig)
        for i in range(len(sig)):
            acc += a * (sig[i] - acc); out[i] = acc
        sig = out
    peak = np.max(np.abs(sig)) or 1
    sig = sig / peak * 10 ** (gain_db / 20)
    i0 = int(t * SR); i1 = min(N, i0 + len(sig))
    if i1 <= i0: return
    seg = sig[:i1-i0].copy()
    f = min(int(0.01 * SR), len(seg) // 2)
    if f > 0: seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
    mix[i0:i1] += seg

def tok():
    """Kentongan bambu berongga: resonansi 330/660/1180 Hz + klik kayu."""
    rng = np.random.default_rng(11)
    d = 0.42; n = int(d * SR); t = np.arange(n) / SR
    body = (np.sin(2*np.pi*330*t) * np.exp(-t*16)
            + 0.55*np.sin(2*np.pi*662*t) * np.exp(-t*24)
            + 0.28*np.sin(2*np.pi*1180*t) * np.exp(-t*38))
    noise = rng.standard_normal(n).astype(np.float32)
    hp = np.diff(noise, prepend=0)
    click = hp * np.exp(-t*90) * 0.7
    return (body + click).astype(np.float32)

vo = load(VO, ss=0, dur=DUR)
rms_v = gated_rms(vo)
print(f"VO gated RMS {20*np.log10(rms_v):.1f} dBFS, {len(vo)/SR:.2f} dtk")
mix = np.zeros(N, np.float32); mix[:len(vo)] += vo
hop = SR // 20; env = np.zeros(N, np.float32)
for i in range(0, N, hop):
    seg = vo[i:i+hop] if i < len(vo) else np.zeros(1, np.float32)
    env[i:i+hop] = np.sqrt(np.mean(seg**2)) if len(seg) else 0
duck = np.where(env > 0.18 * rms_v, 10 ** (-4/20), 1.0).astype(np.float32)
k = int(0.18 * SR); duck = np.convolve(duck, np.ones(k)/k, mode='same').astype(np.float32)

# BGM piano -16 dB gated RMS, ducking -4 saat bicara; tegang di awal,
# menghangat kilas balik senja (83) dan pulang bersama (93+)
bgm = loop_to(load(EP1 / 'bgm/bgm-piano-emosional-alt.wav'), N)
g = (10 ** (-16/20)) * rms_v / gated_rms(bgm)
mix += bgm * g * envelope([(0, -8), (4, -12), (17.7, -16), (34, -13),
                           (42.6, -18), (52.2, -12), (55.2, -22), (60, -14),
                           (71.3, -16), (77.0, -18), (83.4, -8), (89.4, -12),
                           (90.9, -20), (93.2, -6), (102.6, -8), (109.6, -12)]) * duck

def bed(path, db, points):
    a = loop_to(load(path), N); gg = (10 ** (db/20)) * rms_v / max(gated_rms(a), 1e-9)
    mix[:] += a * gg * envelope(points)
bed(EP1 / 'ambience/jangkrik-malam-desa.wav', -32,
    [(0, 0), (83, 0), (84, -14), (87, -14), (88, 0), (109.6, 0)])  # senja: jangkrik reda
bed(EP1 / 'ambience/angin-malam.wav', -36, [(0, 0), (109.6, 0)])
bed(CC0 / 'bird-chirp-1.wav', -34,
    [(0, -30), (83, -30), (84, 0), (87, 0), (88, -30), (109.6, -30)])  # burung senja kilas balik

# Tok sinkron ayunan (TOKS web/main-v2.js): hook, menghitung satu-dua-
# tiga, ketujuh, memukul lagi, kata tok, berayun, tok tok tok, pukulan
# 13 berhenti, sisanya bukan dia (pelan), sosok, kilas balik, hantu
# memukul terakhir, kentongan berbunyi penutup (pelan, lalu diam).
tk = tok()
for t, db in [(0.18, -17), (1.04, -18), (1.76, -17), (3.30, -20),
              (4.30, -17), (6.12, -18),
              (13.32, -17), (14.60, -17), (15.86, -16),
              (17.66, -15), (23.86, -17), (28.62, -16), (31.72, -16),
              (37.68, -16), (38.50, -18),
              (42.62, -15), (43.72, -15), (44.60, -15),
              (46.20, -21), (50.30, -24), (52.22, -15), (54.90, -16),
              (71.30, -22), (77.34, -20),
              (84.22, -16), (85.22, -16), (86.32, -17),
              (89.42, -14), (104.44, -19)]:
    place(mix, tk, t, db)
# Dimas meniru bunyi dengan mulut: tok sangat pelan dari mulutnya
place(mix, tk, 65.06, -27); place(mix, tk, 65.66, -27)

step = load(CC0 / 'step-wood-1.wav')
def steps(t0, t1, db=-30, gap=0.42):
    t = t0
    while t < t1:
        place(mix, step, t, db, dur=0.22, lowpass=0.12); t += gap
steps(4.35, 6.4)            # Galih keluar rumah
steps(20.2, 21.6)           # Bu Sari keluar warung
steps(24.55, 25.8)          # Pak Hendra datang
steps(29.7, 30.9)           # Bu Painem datang
steps(45.1, 46.3)           # Pak Wiryo datang terakhir
steps(60.15, 61.3, gap=0.36)  # Dimas keluar dari belakang pos
steps(84.6, 86.9, db=-32, gap=0.5)   # warga pulang kilas balik
steps(93.95, 96.6, gap=0.46)         # pulang bersama
steps(98.55, 100.35, gap=0.45)       # Galih menghitung langkah
# teh tumpah: cipratan sangat pelan tepat kata tumpah/langkah
splash = load(CC0 / 'props-splash.wav')
place(mix, splash, 27.12, -33, dur=0.35, lowpass=0.2)
place(mix, splash, 27.86, -35, dur=0.3, lowpass=0.2)
# tasbih jatuh: manik kayu mendarat di paving 55,62 + pantulan kecil
place(mix, step, 55.62, -27, dur=0.16, lowpass=0.25)
place(mix, step, 55.80, -32, dur=0.12, lowpass=0.2)
# detak halus saat menatap tasbih + sosok muncul
place(mix, load(CC0 / 'heartbeat-1.wav'), 49.62, -34, dur=3.0, lowpass=0.1)
place(mix, load(CC0 / 'heartbeat-1.wav'), 76.14, -35, dur=2.4, lowpass=0.1)
# lonceng sangat pelan saat hantu hilang (hangat, bukan jumpscare)
place(mix, load(CC0 / 'bright-bell-chime.wav'), 90.92, -30, dur=1.8, lowpass=0.3)

peak = np.max(np.abs(mix)); print(f"peak sebelum norm {20*np.log10(peak):.1f} dBFS")
mix = mix / peak * 10 ** (-1.0/20)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR),
                '-ac', '1', '-i', '-', str(ROOT / 'mix_raw.wav')],
               input=mix.tobytes(), check=True)
print("mix_raw.wav ditulis", DUR, "dtk")
