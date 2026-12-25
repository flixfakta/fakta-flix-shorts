#!/usr/bin/env python3
"""Mix satir gaji guru: VO bos utuh 75.65s (no tail), BGM piano -16dB gated
ducking -4, real CC0 SFX synced to VO words. Output audio/mix.wav 76.8s."""
import subprocess, pathlib, json
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent
EP1 = ROOT.parent/'episode1-radio-pak-hendra'/'audio'
CC0 = ROOT.parent/'sfx-library'/'github-cc0'
VO = ROOT/'audio'/'vo.wav'
T = json.loads((ROOT/'timing.json').read_text())
DUR = 2303/30; SR = 48000; N = int(DUR*SR)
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
bgm = loop_to(load(EP1/'bgm/bgm-piano-emosional-alt.wav'),N)
g = (10**(-16/20))*rms_v/gated_rms(bgm)
mix += bgm*g*envelope([(0,-8),(5,-14),(16,-12),(32,-16),(45,-14),(55,-16),
 (63,-12),(71,-8),(DUR,-12)])*duck
def bed(path,db,points):
    a = loop_to(load(path),N); gg = (10**(db/20))*rms_v/max(gated_rms(a),1e-9)
    mix[:] += a*gg*envelope(points)
bed(CC0/'bird-chirp-1.wav',-40,[(0,-4),(58,-4),(63,-16),(DUR,-10)])  # pagi sekolah
bed(CC0/'wind-loop-1.wav',-42,[(0,-10),(DUR,-10)])
# signature SFX on spoken words
place(mix, load(CC0/'thud-1.wav'), wt(2,'nantinya'), -21, 0.5)            # nanti orang Jawa stamp
place(mix, load(CC0/'door-creak.wav'), wt(3,'masuk'), -24, 1.2)          # masuk sekolah
place(mix, load(CC0/'time-clock.wav'), wt(4,'kalendernya'), -26, 2.5)    # kalender ticking
for nth in range(3):
    place(mix, load(CC0/'thud-1.wav'), wt(4,'kosong',nth), -20, 0.45)    # kosong x3
place(mix, load(CC0/'crowd-clapping.wav'), wt(6,'guru')+0.15, -20, 2.0) # tepuk pantun
place(mix, load(CC0/'bright-bell-chime.wav'), wt(7,'berapa'), -25, 0.9)  # bel sekolah
place(mix, load(CC0/'props-splash.wav'), wt(8,'tumpah'), -22, 0.8)       # teh tumpah
place(mix, load(CC0/'chains-rattle-1.wav'), wt(10,'tertangkap'), -24, 1.2) # borgol maling
place(mix, load(CC0/'gong_01.ogg'), wt(12,'anak-anak'), -27, 1.6)        # pukulan anak-anak
step = load(CC0/'step-wood-1.wav')
for t in np.arange(wt(13,'warga'), wt(13,'warga')+1.7, 0.42):
    place(mix, step, float(t), -32, 0.25)                                 # warga datang lembut
place(mix, load(CC0/'bright-bell-chime.wav'), wt(14,'hari'), -24, 1.0)   # lingkari hari ini
place(mix, load(CC0/'crowd-clapping.wav'), wt(15,'mengajar')-0.4, -22, 1.8)
(ROOT/'audio').mkdir(exist_ok=True)
stereo = np.stack([mix,mix],axis=1)
p = subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',
  '-af','loudnorm=I=-16:TP=-1.5:LRA=11','-ar',str(SR),str(ROOT/'audio/mix.wav')],
  input=stereo.astype(np.float32).tobytes(),capture_output=True)
print(p.stderr.decode()[-500:])
print('mix.wav done')
