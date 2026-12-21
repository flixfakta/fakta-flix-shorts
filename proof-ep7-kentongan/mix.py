#!/usr/bin/env python3
"""Audio proof ep7 kal 10-14: VO bos segmen 41,10-64,70 (output-seek),
tok kentongan jelas tapi pelan tepat kata tok, langkah Wiryo lembut
-30 dBFS, jangkrik/angin pelan, BGM piano -16 dB ducking -4. Narasi menang.
Tidak ada rekaman kentongan asli di sfx-library: tok = resonansi bambu
berongga + klik (bukan sine-sweep kick)."""
import subprocess, pathlib
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent
EP1 = ROOT.parent / 'episode1-radio-pak-hendra' / 'audio'
CC0 = ROOT.parent / 'sfx-library' / 'github-cc0'
VO = pathlib.Path.home() / 'workspace/user/files/Generated_Audio_December_21__2026_-_10_30AM_3_dzk0.wav'
SR = 48000; DUR = 23.6; N = int(DUR * SR); OFF = 41.10

def load(path, ss=None, dur=None):
    # PENTING: -ss HARUS sesudah -i. WAV VO bos header bitrate-nya setengah
    # stream, input-seek ffmpeg melompat 2x lipat (akar bug proof ep5).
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
    f = min(int(0.01*SR), len(seg)//2)
    if f > 0: seg[:f] *= np.linspace(0,1,f); seg[-f:] *= np.linspace(1,0,f)
    mix[i0:i1] += seg

def tok():
    """Kentongan bambu berongga: resonansi 330/660/1180 Hz + klik kayu."""
    rng = np.random.default_rng(11)
    d = 0.42; n = int(d*SR); t = np.arange(n)/SR
    body = (np.sin(2*np.pi*330*t)*np.exp(-t*16)
            + 0.55*np.sin(2*np.pi*662*t)*np.exp(-t*24)
            + 0.28*np.sin(2*np.pi*1180*t)*np.exp(-t*38))
    noise = rng.standard_normal(n).astype(np.float32)
    hp = np.diff(noise, prepend=0)
    click = hp*np.exp(-t*90)*0.7
    return (body + click).astype(np.float32)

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
mix += bgm*g*envelope([(0,-10),(3.3,-14),(9.1,-18),(12.3,-14),(16.6,-16),
                       (20.1,-10),(22.42,-20),(23.6,-16)])*duck

def bed(path, db, points):
    a = loop_to(load(path), N); gg = (10**(db/20))*rms_v/max(gated_rms(a),1e-9)
    mix[:] += a*gg*envelope(points)
bed(EP1/'ambience/jangkrik-malam-desa.wav', -32, [(0,0),(23.6,0)])
bed(EP1/'ambience/angin-malam.wav', -36, [(0,0),(23.6,0)])

# tok kentongan: berayun (pelan), tiga tok tepat kata tok (jelas),
# melambat selama Wiryo/menatap, pukulan 13 terakhir lalu BERHENTI
# tepat tasbih jatuh 22,42 (tidak ada tok sesudahnya).
tk = tok()
for t, db in [(3.55,-24),(4.35,-25),
              (9.12,-17),(10.03,-17),(10.98,-16),
              (13.9,-23),(15.9,-24),(17.9,-25),(19.6,-24),
              (21.15,-20),(22.30,-18)]:
    place(mix, tk, t, db)
# langkah Wiryo masuk 12,28-13,55 lembut -30 dBFS lowpass
step = load(CC0/'step-wood-1.wav')
t = 12.35
while t < 13.55:
    place(mix, step, t, -30, dur=0.22, lowpass=0.12); t += 0.42
# tasbih jatuh: ketukan manik kayu kecil di paving 22,78 (mendarat)
place(mix, step, 22.78, -27, dur=0.16, lowpass=0.25)
place(mix, step, 22.95, -32, dur=0.12, lowpass=0.2)
# detak halus saat semua menatap tasbih
place(mix, load(CC0/'heartbeat-1.wav'), 16.62, -34, dur=3.0, lowpass=0.1)

peak = np.max(np.abs(mix)); print(f"peak sebelum norm {20*np.log10(peak):.1f} dBFS")
mix = mix / peak * 10**(-1.0/20)
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-',
                str(ROOT/'mix_raw.wav')], input=mix.tobytes(), check=True)
print("mix_raw.wav ditulis", DUR, "dtk")
