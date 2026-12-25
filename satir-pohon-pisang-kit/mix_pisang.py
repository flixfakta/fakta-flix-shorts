#!/usr/bin/env python3
"""Mix satir pohon pisang diorama: VO bos utuh 65.29s (no tail), BGM piano
-16dB gated ducking -4, real CC0 SFX synced to VO words. Output audio/mix.wav 66.5s."""
import subprocess, pathlib, json
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent
EP1 = ROOT.parent/'episode1-radio-pak-hendra'/'audio'
CC0 = ROOT.parent/'sfx-library'/'github-cc0'
SFX = ROOT.parent/'sfx-library'
VO = ROOT/'audio'/'vo.wav'
T = json.loads((ROOT/'timing.json').read_text())
DUR = 1995/30; SR = 48000; N = int(DUR*SR)
def load(path, ss=None, dur=None):
    cmd = ['ffmpeg','-v','error','-i',str(path)]
    if ss is not None: cmd += ['-ss',str(ss)]
    if dur: cmd += ['-t',str(dur)]
    cmd += ['-ac','1','-ar',str(SR),'-f','f32le','-']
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
def place(mix,sig,t,gain_db,dur=None,ss=None):
    if ss is not None: sig = sig[int(ss*SR):]
    if dur: sig = sig[:int(dur*SR)]
    peak = np.max(np.abs(sig)) or 1
    sig = sig/peak*10**(gain_db/20)
    i0 = int(t*SR); i1 = min(N,i0+len(sig))
    if i1 <= i0: return
    seg = sig[:i1-i0].copy(); f = min(int(0.01*SR),len(seg)//2)
    if f > 0: seg[:f] *= np.linspace(0,1,f); seg[-f:] *= np.linspace(1,0,f)
    mix[i0:i1] += seg
def wt(sent,word,nth=0):
    s = T['sentences'][sent-1]
    hits = [w['s'] for w in s['words'] if w['w'].lower().strip(',.?') == word]
    return hits[nth]
vo = load(VO); rms_v = gated_rms(vo)
print(f"VO gated RMS {20*np.log10(rms_v):.1f} dBFS len {len(vo)/SR:.2f}s")
mix = np.zeros(N,np.float32); mix[:len(vo)] += vo
hop = SR//20; env = np.zeros(N,np.float32)
for i in range(0,N,hop):
    seg = vo[i:i+hop] if i < len(vo) else np.zeros(1,np.float32)
    env[i:i+hop] = np.sqrt(np.mean(seg**2)) if len(seg) else 0
duck = np.where(env > 0.18*rms_v, 10**(-4/20), 1.0).astype(np.float32)
k = int(0.18*SR); duck = np.convolve(duck,np.ones(k)/k,mode='same').astype(np.float32)
# silence beat: duck BGM hard at "Semua langsung diam" 37.44-38.36
sil = np.ones(N,np.float32); a,b = int(37.2*SR),int(38.5*SR)
sil[a:b] = 10**(-14/20)
kk = int(0.25*SR); sil = np.convolve(sil,np.ones(kk)/kk,mode='same').astype(np.float32)
bgm = loop_to(load(EP1/'bgm/bgm-piano-emosional-alt.wav'),N)
g = (10**(-16/20))*rms_v/gated_rms(bgm)
mix += bgm*g*envelope([(0,-8),(5,-12),(17,-10),(33,-14),(38,-16),(45,-12),
 (53,-10),(58,-8),(DUR,-12)])*duck*sil
def bed(path,db,points):
    a = loop_to(load(path),N); gg = (10**(db/20))*rms_v/max(gated_rms(a),1e-9)
    mix[:] += a*gg*envelope(points)
bed(CC0/'bird-chirp-1.wav',-40,[(0,-4),(52,-6),(57,-16),(DUR,-10)])  # pagi kampung
bed(CC0/'wind-loop-1.wav',-44,[(0,-10),(DUR,-10)])
# signature SFX on spoken words (real recordings)
place(mix, load(CC0/'thud-1.wav'), wt(2,'panen'), -22, 0.5)              # panen pisang hook
step = load(CC0/'step-wood-1.wav')
for t in np.arange(wt(3,'menanam'), wt(3,'menanam')+1.6, 0.4):
    place(mix, step, float(t), -30, 0.25)                                 # gali/tanam lembut
whoosh = load(CC0/'reverse-whoosh-short-strong.wav')
place(mix, whoosh, wt(4,'pertama')-0.1, -23, 1.1)                         # motor 1 menghindar kiri
place(mix, whoosh, wt(4,'kedua')-0.1, -23, 1.1)                           # motor 2 menghindar kanan
place(mix, load(SFX/'-camera-shutter.wav'), wt(4,'memotret'), -21, 0.8)   # motor 3 memotret
place(mix, load(CC0/'props-shop-bell.wav'), wt(5,'datang'), -26, 0.9)     # Pak Hendra datang (warung)
place(mix, load(CC0/'props-splash.wav'), wt(5,'tumpah'), -22, 0.8)        # teh tumpah
place(mix, load(CC0/'bright-bell-chime.wav'), wt(6,'kebun')+0.1, -27, 0.9) # pertanyaan Dimas
place(mix, load(CC0/'impact-deep-hard.wav'), wt(8,'nyangkut'), -20, 0.9)  # mobil nyangkut lubang
place(mix, load(CC0/'thud-1.wav'), wt(9,'percepat'), -22, 0.5)            # proses dipercepat
for t in np.arange(wt(10,'mengurug'), wt(10,'mengurug')+2.0, 0.45):
    place(mix, step, float(t), -30, 0.25)                                 # urug tanah bersama
place(mix, whoosh, wt(11,'lewat')-0.1, -24, 1.2)                          # motor lewat lurus
place(mix, load(CC0/'crowd-clapping.wav'), wt(11,'benar')+0.1, -24, 1.6)  # warga senang
place(mix, load(CC0/'bright-bell-chime.wav'), wt(12,'ditutup'), -25, 1.0) # lubang ditutup
(ROOT/'audio').mkdir(exist_ok=True)
stereo = np.stack([mix,mix],axis=1)
p = subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',
  '-af','loudnorm=I=-16:TP=-1.5:LRA=11','-ar',str(SR),str(ROOT/'audio/mix.wav')],
  input=stereo.astype(np.float32).tobytes(),capture_output=True)
print(p.stderr.decode()[-500:])
print('mix.wav done')
