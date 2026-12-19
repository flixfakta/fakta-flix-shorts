#!/usr/bin/env python3
"""Audio penuh ep5: VO bos satu suara UTUH (kal25 selesai 95,08,
tidak ada ekor ekstra — verifikasi transkrip faster-whisper),
SFX pelan jelas, BGM piano -16dB ducking -4, narasi menang."""
import subprocess, pathlib
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent
EP1 = ROOT.parent / 'episode1-radio-pak-hendra' / 'audio'
CC0 = ROOT.parent / 'sfx-library' / 'github-cc0'
VO = pathlib.Path.home() / 'workspace/user/files/Generated_Audio_December_19__2026_-_2_53AM_4_m8ke.wav'
SR = 48000; DUR = 97.0; N = int(DUR * SR)

def load(path, ss=None, dur=None):
    # PENTING: -ss HARUS sesudah -i (output-seek). Header WAV VO bos
    # bitrate setengah stream, input-seek melompat 2x (bug proof ep5).
    cmd = ['ffmpeg','-v','error','-i', str(path)]
    if ss is not None: cmd += ['-ss', str(ss)]
    if dur: cmd += ['-t', str(dur)]
    cmd += ['-ac','1','-ar',str(SR),'-f','f32le','-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True).stdout, np.float32).copy()
def gated_rms(x):
    hop = SR//20
    rms = np.array([np.sqrt(np.mean(x[i:i+hop]**2)) for i in range(0, max(1,len(x)-hop), hop)])
    loud = rms[rms > 0.25*rms.max()]
    return float(np.sqrt(np.mean(loud**2)))
def loop_to(sig, n):
    if len(sig) >= n: return sig[:n]
    out = np.zeros(n, np.float32); pos = 0; xf = min(SR*2, max(1, len(sig)//4))
    while pos < n:
        seg = sig[:min(len(sig), n-pos)]
        if pos > 0 and len(seg) > xf:
            seg = seg.copy(); seg[:xf] *= np.linspace(0,1,xf); out[pos-xf:pos] *= np.linspace(1,0,xf)
        out[pos:pos+len(seg)] += seg; pos += len(sig)-xf
    return out
def envelope(points):
    ts = np.array([p[0] for p in points]); dbs = np.array([p[1] for p in points], float)
    return 10**(np.interp(np.arange(N)/SR, ts, dbs)/20)
def place(mix, sig, t, gain_db, dur=None, lowpass=None):
    if dur: sig = sig[:int(dur*SR)]
    if lowpass:
        a = lowpass; acc = 0.0; out = np.zeros_like(sig)
        for i in range(len(sig)):
            acc += a*(sig[i]-acc); out[i] = acc
        sig = out
    peak = np.max(np.abs(sig)) or 1
    sig = sig / peak * 10**(gain_db/20)
    i0 = int(t*SR); i1 = min(N, i0+len(sig))
    if i1 <= i0: return
    seg = sig[:i1-i0].copy()
    f = min(int(0.03*SR), len(seg)//2)
    if f > 0: seg[:f] *= np.linspace(0,1,f); seg[-f:] *= np.linspace(1,0,f)
    mix[i0:i1] += seg

vo = load(VO, ss=0, dur=DUR)
rms_v = gated_rms(vo)
print(f"VO utuh {len(vo)/SR:.2f} dtk gated RMS {20*np.log10(rms_v):.1f} dBFS")
mix = np.zeros(N, np.float32); mix[:len(vo)] += vo
hop = SR//20; env = np.zeros(N, np.float32)
for i in range(0, N, hop):
    seg = vo[i:i+hop] if i < len(vo) else np.zeros(1, np.float32)
    env[i:i+hop] = np.sqrt(np.mean(seg**2)) if len(seg) else 0
duck = np.where(env > 0.18*rms_v, 10**(-4/20), 1.0).astype(np.float32)
k = int(0.18*SR); duck = np.convolve(duck, np.ones(k)/k, mode='same').astype(np.float32)

# BGM piano: tipis tegang di jembatan, menghangat sesudah anak ditemukan
bgm = loop_to(load(EP1/'bgm/bgm-piano-emosional-alt.wav'), N)
g = (10**(-16/20))*rms_v/gated_rms(bgm)
mix += bgm*g*envelope([(0,-10),(16,-12),(22.6,-16),(31,-20),(42.6,-10),(46,-14),
                        (60.8,-14),(66.2,-12),(80.6,-8),(88.7,-6),(97,-10)])*duck

def bed(path, db, points):
    a = loop_to(load(path), N); gg = (10**(db/20))*rms_v/max(gated_rms(a),1e-9)
    mix[:] += a*gg*envelope(points)
bed(EP1/'ambience/jangkrik-malam-desa.wav', -32, [(0,0),(97,0)])
bed(EP1/'ambience/angin-malam.wav', -36, [(0,0),(97,0)])
# air sungai naik di jembatan (kal7-12, 18-22), turun di musala/rumah
bed(CC0/'rain-loop-1.wav', -30, [(0,-14),(16,-12),(22.6,-4),(27,-2),(38.8,0),
                                 (42.6,-6),(46,-16),(60.8,-12),(64.6,-4),(80.6,-8),(85.1,-16),(97,-18)])

step = load(CC0/'step-wood-1.wav')
def steps(t0, t1, gap, db=-31):
    t = t0
    while t < t1:
        place(mix, step, t, db, dur=0.22, lowpass=0.14); t += gap
steps(1.66, 5.2, 0.62)          # pulang dari warung
steps(5.44, 7.12, 0.62)         # ke pos ronda, berhenti
steps(16.38, 22.64, 0.62)       # gang sepi
steps(22.64, 29.30, 0.62, -30)  # naik dek, membeku di "memanggil"
steps(42.84, 46.0, 0.34, -29)   # berlari
steps(46.0, 47.9, 0.45)         # tiba musala melambat
steps(57.6, 60.4, 0.62)         # Wiryo melangkah turun
steps(60.82, 64.62, 0.62)       # berdua ke jembatan
steps(82.0, 85.14, 0.62)        # menggendong pulang
steps(88.72, 90.76, 0.62)       # Hendra datang bawa teh
whisper = load(CC0/'whisper-1.wav')
place(mix, whisper, 29.30, -34, dur=1.2, lowpass=0.3)   # panggilan pertama
place(mix, whisper, 38.78, -31, dur=1.6, lowpass=0.3)   # panggilan kedua
place(mix, load(CC0/'heartbeat-1.wav'), 31.24, -33, dur=3.5, lowpass=0.1)
place(mix, load(CC0/'door-creak.wav'), 1.2, -32, dur=1.0, lowpass=0.2)
place(mix, load(CC0/'props-shop-bell.wav'), 0.4, -34, dur=0.8)
place(mix, load(CC0/'props-splash.wav'), 66.22, -33, dur=1.2, lowpass=0.25)  # anak terungkap
place(mix, load(CC0/'frog-croak-1.wav'), 64.62, -36, dur=1.5, lowpass=0.3)
place(mix, load(CC0/'gong_01.ogg'), 92.72, -36, dur=3.0, lowpass=0.2)       # "untung" penutup

peak = np.max(np.abs(mix)); print(f"peak sebelum norm {20*np.log10(peak):.1f} dBFS")
mix = mix / peak * 10**(-1.0/20)
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-',
                str(ROOT/'mix_raw.wav')], input=mix.tobytes(), check=True)
print("mix_raw.wav ditulis", DUR, "dtk")
