#!/usr/bin/env python3
"""Mix satir Silva: VO bos utuh 77.73s, BGM piano muram -16dB gated
ducking -4dB, SFX asli CC0 sinkron kata (chunk timing terukur VO).
Output audio/mix.wav 2368/30 = 78.93s."""
import subprocess, pathlib
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent
EP1 = ROOT.parent/'episode1-radio-pak-hendra'/'audio'
CC0 = ROOT.parent/'sfx-library'/'github-cc0'
SFX = ROOT.parent/'sfx-library'
VO = pathlib.Path.home()/'workspace/user/files/Generated_Audio_December_26__2026_-_1_59PM_2_og6z.wav'
DUR = 2368/30; SR = 48000; N = int(DUR*SR)
# chunk start frames (timingSilva.ts) -> detik
CH = [[0,26,41],[98,119,155,178,198],[230,262,308],[344,372,392,461,491,518],
[581,608,634,671,686,708,728],[780,806,856,894,922,944],
[1001,1024,1057,1068,1111,1133],[1159,1202,1224],[1259,1310,1333],
[1379,1406,1421,1438],[1502,1537,1573,1609,1617],[1650,1683,1718,1734],
[1782,1796,1816,1843,1869,1875],[1915,1942,1969,2005,2032,2085,2115],
[2168,2194,2218,2240],[2273,2295,2318]]
def ct(sent, chunk): return CH[sent-1][chunk]/30
def load(path):
    cmd = ['ffmpeg','-v','error','-i',str(path),'-ac','1','-ar',str(SR),'-f','f32le','-']
    return np.frombuffer(subprocess.run(cmd,capture_output=True).stdout,np.float32).copy()
def gated_rms(x):
    hop = SR//20
    rms = np.array([np.sqrt(np.mean(x[i:i+hop]**2)) for i in range(0,max(1,len(x)-hop),hop)])
    loud = rms[rms > 0.25*rms.max()]; return float(np.sqrt(np.mean(loud**2)))
def loop_to(sig,n):
    if len(sig) >= n: return sig[:n]
    out = np.zeros(n,np.float32); pos = 0; xf = min(SR*2,max(1,len(sig)//4))
    while pos < n:
        seg = sig[:min(len(sig),n-pos)]
        if pos > 0 and len(seg) > xf:
            seg = seg.copy(); seg[:xf] *= np.linspace(0,1,xf); out[pos-xf:pos] *= np.linspace(1,0,xf)
        out[pos:pos+len(seg)] += seg; pos += len(sig)-xf
    return out
def envelope(points):
    ts = np.array([p[0] for p in points]); dbs = np.array([p[1] for p in points],float)
    return 10**(np.interp(np.arange(N)/SR,ts,dbs)/20)
def place(mix,sig,t,gain_db,dur=None):
    if dur: sig = sig[:int(dur*SR)]
    peak = np.max(np.abs(sig)) or 1
    sig = sig/peak*10**(gain_db/20)
    i0 = int(t*SR); i1 = min(N,i0+len(sig))
    if i1 <= i0: return
    seg = sig[:i1-i0].copy(); f = min(int(0.01*SR),len(seg)//2)
    if f > 0: seg[:f] *= np.linspace(0,1,f); seg[-f:] *= np.linspace(1,0,f)
    mix[i0:i1] += seg
vo = load(VO); rms_v = gated_rms(vo)
print(f"VO gated RMS {20*np.log10(rms_v):.1f} dBFS len {len(vo)/SR:.2f}s")
mix = np.zeros(N,np.float32); mix[:len(vo)] += vo
hop = SR//20; env = np.zeros(N,np.float32)
for i in range(0,N,hop):
    seg = vo[i:i+hop] if i < len(vo) else np.zeros(1,np.float32)
    env[i:i+hop] = np.sqrt(np.mean(seg**2)) if len(seg) else 0
duck = np.where(env > 0.18*rms_v, 10**(-4/20), 1.0).astype(np.float32)
k = int(0.18*SR); duck = np.convolve(duck,np.ones(k)/k,mode='same').astype(np.float32)
# hening khusus beat kursi kosong akhir (kalimat 15-16, f2168+)
sil = np.ones(N,np.float32); a = int(ct(15,0)*SR)
sil[a:] = 10**(-10/20)
kk = int(0.4*SR); sil = np.convolve(sil,np.ones(kk)/kk,mode='same').astype(np.float32)
bgm = loop_to(load(EP1/'bgm/bgm-piano-emosional-alt.wav'),N)
g = (10**(-16/20))*rms_v/gated_rms(bgm)
mix += bgm*g*envelope([(0,-6),(8,-10),(20,-12),(34,-8),(44,-12),(56,-10),(64,-8),(72,-12),(DUR,-14)])*duck*sil
def bed(path,db,points):
    a = loop_to(load(path),N); gg = (10**(db/20))*rms_v/max(gated_rms(a),1e-9)
    mix[:] += a*gg*envelope(points)
bed(CC0/'wind-loop-1.wav',-46,[(0,-8),(DUR,-8)])  # udara muram tipis
# SFX asli sinkron kata, kering dan muram (bukan sensasional)
place(mix, load(CC0/'thud-1.wav'), ct(1,2), -24, 0.6)                    # "sekolah lagi" kursi kosong
place(mix, load(SFX/'-camera-shutter.wav'), ct(2,0), -23, 0.8)          # diumumkan aparat (pers)
place(mix, load(SFX/'-camera-shutter.wav'), ct(2,2)+0.15, -25, 0.8)     # jadwal ujian
place(mix, load(CC0/'thud-1.wav'), ct(3,2), -25, 0.5)                   # undang-undang (buku)
place(mix, load(CC0/'impact-deep-hard.wav'), ct(5,1), -24, 0.9)         # publik marah
place(mix, load(CC0/'door-close-1.wav'), ct(5,4), -23, 0.8)             # ujian dilarang
place(mix, load(CC0/'bright-bell-chime.wav'), ct(6,2), -29, 0.9)        # ibu bertanya "kalau tidak viral"
place(mix, load(CC0/'impact-heavy-hard.wav'), ct(7,1), -22, 0.9)        # dicopot (papan jatuh)
place(mix, load(CC0/'thud-1.wav'), ct(7,4), -24, 0.6)                   # demosi lima tahun
place(mix, load(CC0/'thud-1.wav'), ct(8,1), -24, 0.6)                   # demosi tujuh tahun
place(mix, load(SFX/'-camera-shutter.wav'), ct(9,0), -24, 0.8)          # sanksi diumumkan
place(mix, load(CC0/'reverse-whoosh-short-strong.wav'), ct(10,1)-0.1, -27, 1.1)  # dipindah Malang-Surabaya
place(mix, load(CC0/'door-close-1.wav'), ct(11,0), -22, 0.9)            # pemeriksaan tertutup (pintu)
place(mix, load(CC0/'door-creak.wav'), ct(12,2), -26, 1.2)               # jangan ikut tertutup (celah cahaya)
place(mix, load(CC0/'time-clock.wav'), ct(13,0), -27, 1.4)              # putusan 7 Januari (kalender)
place(mix, load(CC0/'gong_01.ogg'), ct(14,2), -27, 1.6)                 # aparat benar-benar diuji
place(mix, load(CC0/'thud-1.wav'), ct(15,0), -26, 0.6)                  # satu kursi kosong
(ROOT/'audio').mkdir(exist_ok=True)
stereo = np.stack([mix,mix],axis=1)
p = subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',
  '-af','loudnorm=I=-16:TP=-1.5:LRA=11','-ar',str(SR),str(ROOT/'audio/mix.wav')],
  input=stereo.astype(np.float32).tobytes(),capture_output=True)
print(p.stderr.decode()[-500:])
print('mix.wav done')
