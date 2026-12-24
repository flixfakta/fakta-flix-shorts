#!/usr/bin/env python3
"""Mix satir dana desa: VO bos utuh (88.69s, voice 0.01-88.51, no tail),
BGM piano ep1 -16dB gated ducking -4, real CC0 SFX synced to VO words.
Output audio/mix.wav 89.5s stereo 48k, loudnorm ~-16 LUFS."""
import subprocess, pathlib, json
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent
EP1 = ROOT.parent/'episode1-radio-pak-hendra'/'audio'
CC0 = ROOT.parent/'sfx-library'/'github-cc0'
VO = pathlib.Path.home()/'workspace/user/files/Generated_Audio_December_24__2026_-_10_29PM_0_loc3.wav'
T = json.loads((ROOT/'timing.json').read_text())
DUR = 89.5; SR = 48000; N = int(DUR*SR)
def load(path, ss=None, dur=None):
    cmd = ['ffmpeg','-v','error','-i',str(path)]
    if ss is not None: cmd += ['-ss',str(ss)]  # output-seek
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
def wt(sent,word):
    s = T['sentences'][sent-1]
    return next(w['s'] for w in s['words'] if w['w'].lower() == word)
vo = load(VO); rms_v = gated_rms(vo)
print(f"VO gated RMS {20*np.log10(rms_v):.1f} dBFS len {len(vo)/SR:.2f}s")
mix = np.zeros(N,np.float32); mix[:len(vo)] += vo
hop = SR//20; env = np.zeros(N,np.float32)
for i in range(0,N,hop):
    seg = vo[i:i+hop] if i < len(vo) else np.zeros(1,np.float32)
    env[i:i+hop] = np.sqrt(np.mean(seg**2)) if len(seg) else 0
duck = np.where(env > 0.18*rms_v, 10**(-4/20), 1.0).astype(np.float32)
k = int(0.18*SR); duck = np.convolve(duck,np.ones(k)/k,mode='same').astype(np.float32)
# BGM piano: satir ringan, getir antrean/sekam, hangat penutup
bgm = loop_to(load(EP1/'bgm/bgm-piano-emosional-alt.wav'),N)
g = (10**(-16/20))*rms_v/gated_rms(bgm)
mix += bgm*g*envelope([(0,-10),(6,-16),(15,-12),(24,-16),(42,-14),(55,-18),
 (62,-16),(72,-14),(79,-10),(82,-6),(86,-8),(DUR,-14)])*duck
def bed(path,db,points):
    a = loop_to(load(path),N); gg = (10**(db/20))*rms_v/max(gated_rms(a),1e-9)
    mix[:] += a*gg*envelope(points)
bed(CC0/'wind-loop-1.wav',-38,[(0,0),(80,0),(82,-18),(DUR,-18)])
bed(CC0/'bird-chirp-1.wav',-40,[(0,-6),(55,-6),(58,-20),(82,-20),(DUR,-20)])
bed(CC0/'fire-crackle-1.wav',-30,[(0,-40),(81,-40),(82.5,0),(DUR,-6)])
# signature SFX on spoken words (peak dBFS, audible phone, under VO)
place(mix, load(CC0/'thud-1.wav'), 1.55, -20, 0.5)                       # satu karung sampai
place(mix, load(CC0/'crowd-clapping.wav'), wt(6,'tepuk'), -19, 2.2)      # tepuk tangan
place(mix, load(ROOT.parent/'sfx-library/-camera-shutter.wav'), wt(7,'memotretnya'), -16, 0.6)
place(mix, load(CC0/'props-shop-bell.wav'), wt(12,'warung'), -22, 1.0)   # warung
place(mix, load(CC0/'bright-bell-chime.wav'), wt(12,'timbangan'), -24, 0.8)  # timbangan ding
place(mix, load(CC0/'thud-1.wav'), wt(15,'dibuka'), -18, 0.6)            # karung dibuka
place(mix, load(CC0/'thud-1.wav'), wt(20,'mengangkat')+0.35, -19, 0.6)   # Painem angkat
place(mix, load(CC0/'gong_01.ogg'), wt(21,'tidak'), -26, 1.6)            # punchline sting soft
# soft queue footsteps
step = load(CC0/'step-wood-1.wav')
for i,t in enumerate(np.arange(55.6,58.0,0.42)):
    place(mix, step, float(t), -32, 0.25)
# write + loudnorm two-pass-ish single pass measured
(ROOT/'audio').mkdir(exist_ok=True)
raw = ROOT/'audio/mix-raw.wav'
stereo = np.stack([mix,mix],axis=1)
p = subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',
  '-af','loudnorm=I=-16:TP=-1.5:LRA=11','-ar',str(SR),str(ROOT/'audio/mix.wav')],
  input=stereo.astype(np.float32).tobytes(),capture_output=True)
print(p.stderr.decode()[-500:])
print('mix.wav done')
