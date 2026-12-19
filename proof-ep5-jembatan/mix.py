#!/usr/bin/env python3
"""Audio proof ep5 kal 7-12: VO bos dipotong segmen 22,40-49,20 (kal 7-13 tuntas),
SFX pelan (air sungai, langkah kayu lembut -30dB, bisikan panggilan),
BGM piano tipis -16dB ducking -4. Narasi menang."""
import subprocess, pathlib
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent
EP1 = ROOT.parent / 'episode1-radio-pak-hendra' / 'audio'
CC0 = ROOT.parent / 'sfx-library' / 'github-cc0'
VO = pathlib.Path.home() / 'workspace/user/files/Generated_Audio_December_19__2026_-_2_53AM_4_m8ke.wav'
SR = 48000; DUR = 26.8; N = int(DUR * SR); OFF = 22.40

def load(path, ss=None, dur=None):
    # PENTING: -ss HARUS sesudah -i. WAV VO bos header bitrate-nya setengah
    # stream, input-seek ffmpeg melompat 2x lipat (22,4 dtk -> mendarat 45 dtk,
    # kal13) — itu akar narasi-animasi ngaco dari awal proof ini.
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

vo = load(VO, ss=OFF, dur=DUR)
rms_v = gated_rms(vo)
print(f"VO segmen gated RMS {20*np.log10(rms_v):.1f} dBFS")
mix = np.zeros(N, np.float32); mix[:len(vo)] += vo
hop = SR//20; env = np.zeros(N, np.float32)
for i in range(0, N, hop):
    seg = vo[i:i+hop] if i < len(vo) else np.zeros(1, np.float32)
    env[i:i+hop] = np.sqrt(np.mean(seg**2)) if len(seg) else 0
duck = np.where(env > 0.18*rms_v, 10**(-4/20), 1.0).astype(np.float32)
k = int(0.18*SR); duck = np.convolve(duck, np.ones(k)/k, mode='same').astype(np.float32)

bgm = loop_to(load(EP1/'bgm/bgm-piano-emosional-alt.wav'), N)
g = (10**(-16/20))*rms_v/gated_rms(bgm)
mix += bgm*g*envelope([(0,-12),(4.9,-14),(9.2,-18),(16.6,-16),(20.3,-8),(23.6,-10),(26.8,-14)])*duck

def bed(path, db, points):
    a = loop_to(load(path), N); gg = (10**(db/20))*rms_v/max(gated_rms(a),1e-9)
    mix[:] += a*gg*envelope(points)
# air sungai: rain-loop dilembutkan, naik saat di jembatan
bed(CC0/'rain-loop-1.wav', -30, [(0,-6),(1.9,0),(16.6,2),(20.3,-4),(23.6,-10),(26.8,-14)])
bed(EP1/'ambience/jangkrik-malam-desa.wav', -32, [(0,0),(26.8,0)])
bed(EP1/'ambience/angin-malam.wav', -36, [(0,0),(26.8,0)])

step = load(CC0/'step-wood-1.wav')
# langkah dek pelan menapak (jalan 0,6-6,9 tiap 0,62; lari 20,5-23,4 tiap 0,34)
t = 0.6
while t < 6.90:
    place(mix, step, t, -31, dur=0.25, lowpass=0.12); t += 0.62
t = 20.44
while t < 23.5:
    place(mix, step, t, -29, dur=0.22, lowpass=0.15); t += 0.34
# langkah melambat tiba di halaman musala kal 13, berhenti 25,4
t = 23.65
while t < 25.35:
    place(mix, step, t, -31, dur=0.22, lowpass=0.15); t += 0.45
# bisikan panggilan dari bawah: sangat pelan di "memanggil" & kal 11
whisper = load(CC0/'whisper-1.wav')
place(mix, whisper, 6.90, -34, dur=1.2, lowpass=0.3)
place(mix, whisper, 16.54, -31, dur=1.6, lowpass=0.3)
# detak jantung halus saat membeku
place(mix, load(CC0/'heartbeat-1.wav'), 9.00, -33, dur=3.5, lowpass=0.1)

peak = np.max(np.abs(mix)); print(f"peak sebelum norm {20*np.log10(peak):.1f} dBFS")
mix = mix / peak * 10**(-1.0/20)
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-',
                str(ROOT/'mix_raw.wav')], input=mix.tobytes(), check=True)
print("mix_raw.wav ditulis", DUR, "dtk")
