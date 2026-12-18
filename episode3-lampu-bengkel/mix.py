#!/usr/bin/env python3
"""Mix ep3: VO bos utuh menang, BGM gitar real -16 dB gated RMS ducking
-4 dB saat bicara, ambience+SFX rekaman asli, tanpa synth/kick drum."""
import subprocess, pathlib
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent
EP1 = ROOT.parent / 'episode1-radio-pak-hendra' / 'audio'
CC0 = ROOT.parent / 'sfx-library' / 'github-cc0'
SR = 48000; DUR = 95.94; N = int(DUR * SR)
def load(path):
    raw = subprocess.run(['ffmpeg','-v','error','-i',str(path),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()
def gated_rms(x):
    hop = SR//20
    fr = [x[i:i+hop] for i in range(0, max(1,len(x)-hop), hop)]
    rms = np.array([np.sqrt(np.mean(f**2)) for f in fr])
    loud = rms[rms > 0.25*rms.max()]
    return float(np.sqrt(np.mean(loud**2)))
def place(mix, sig, t, gain_db, fade=0.03, dur=None):
    if dur: sig = sig[:int(dur*SR)]
    i0=int(t*SR); i1=min(N,i0+len(sig))
    if i1<=i0: return
    seg = sig[:i1-i0]*10**(gain_db/20)
    f=min(int(fade*SR),len(seg)//2)
    if f>0: seg[:f]*=np.linspace(0,1,f); seg[-f:]*=np.linspace(1,0,f)
    mix[i0:i1]+=seg
def envelope(points):
    ts=np.array([p[0] for p in points]); dbs=np.array([p[1] for p in points],float)
    return 10**(np.interp(np.arange(N)/SR,ts,dbs)/20)
def loop_to(sig,n):
    if len(sig)>=n: return sig[:n]
    out=np.zeros(n,np.float32); pos=0; xf=min(SR//2,max(1,len(sig)//4))
    while pos<n:
        seg=sig[:min(len(sig),n-pos)]
        if pos>0 and len(seg)>xf:
            seg=seg.copy(); seg[:xf]*=np.linspace(0,1,xf); out[pos-xf:pos]*=np.linspace(1,0,xf)
        out[pos:pos+len(seg)]+=seg; pos+=len(sig)-xf
    return out
vo = load(ROOT/'vo.wav')
_lp=np.zeros_like(vo); _a=0.18; _acc=0.0
for _i in range(len(vo)):
    _acc+=_a*(vo[_i]-_acc); _lp[_i]=_acc
vo = vo + 0.35*(vo-_lp)
rms_v = gated_rms(vo)
print(f"VO gated RMS {20*np.log10(rms_v):.1f} dBFS")
mix=np.zeros(N,np.float32); place(mix,vo,0,0,fade=0.01)
# ducking dari envelope VO sendiri
hop=SR//20; env=np.zeros(N,np.float32)
for i in range(0,N,hop):
    seg=vo[i:i+hop] if i<len(vo) else np.zeros(1,np.float32)
    env[i:i+hop]=np.sqrt(np.mean(seg**2)) if len(seg) else 0
duck=np.where(env>0.18*rms_v,10**(-4/20),1.0).astype(np.float32)
k=int(0.18*SR); duck=np.convolve(duck,np.ones(k)/k,mode='same').astype(np.float32)
bgm=loop_to(load(EP1/'bgm/bgm-gitar-lembut-loop.wav'),N)
g=(10**(-16/20))*rms_v/gated_rms(bgm)
# BGM masuk pelan sesudah horor pembuka, hening di pengakuan bel, naik penutup
benv=envelope([(0,-60),(20,-60),(24,-8),(30,0),(70,0),(73,-8),(77,-8),(80,0),(93,0),(95.94,-14)])
mix+=bgm*g*benv*duck
print(f"BGM gated {20*np.log10(gated_rms(bgm*g)/rms_v):.1f} dB vs VO, ducking -4 saat bicara")
def bed(path,db,points):
    a=loop_to(load(path),N); gg=(10**(db/20))*rms_v/max(gated_rms(a),1e-9)
    mix[:]+=a*gg*envelope(points)
# malam jangkrik+angin; pagi/siang burung; sore burung pelan
bed(EP1/'ambience/jangkrik-malam-desa.wav',-32,[(0,0),(23,0),(25,-26),(54,-26),(56,0),(73,0),(75,-26),(80,-26),(82,0),(DUR,0)])
bed(EP1/'ambience/angin-malam.wav',-38,[(0,0),(23,0),(25,-20),(80,-20),(82,0),(DUR,0)])
bed(CC0/'bird-chirp-1.wav',-36,[(0,-60),(24,-60),(26,0),(53,0),(55,-60),(74,-60),(76,-6),(80,-6),(82,-60),(DUR,-60)])
def sfx(path,t,db,dur=None,rate=1.0):
    sig=load(path)
    if rate!=1.0:
        raw=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-',
          '-af',f'asetrate={SR}*{rate},aresample={SR}','-f','f32le','-'],
          input=sig.tobytes(),capture_output=True).stdout
        sig=np.frombuffer(raw,np.float32).copy()
    peak=np.max(np.abs(sig)) or 1
    place(mix,sig/peak*rms_v,t,db,fade=0.008,dur=dur)
# palu: ketukan kayu asli pitch turun + denting rantai pelan, sinkron siklus 0,95
for t0,t1,db in [(2.0,10.3,-17),(17.9,23.2,-20),(54.6,61.0,-18),(64.2,73.4,-22),(84.0,95.6,-23)]:
    t=t0
    while t<t1:
        sfx(CC0/'step-wood-1.wav',t,db,rate=0.72)
        sfx(CC0/'chains-rattle-1.wav',t+0.03,db-13,dur=0.35)
        t+=0.95
sfx(CC0/'door-creak.wav',10.6,-24,dur=2.2)      # celah pintu
sfx(CC0/'heartbeat-1.wav',19.0,-22,dur=3.6)    # jantung Galih
sfx(CC0/'bright-bell-chime.wav',34.2,-20,dur=1.6)  # bel sepeda
sfx(CC0/'bright-bell-chime.wav',75.6,-19,dur=1.8)
for i in range(10): sfx(EP1/f'sfx/langkah-tanah-{i%4+1}.wav',36.4+i*1.75,-27)  # kilas balik
sfx(CC0/'door-creak.wav',66.5,-27,dur=1.8)      # pintu belakang
sfx(EP1/'sfx/klik-saklar-radio.wav',62.6,-22)   # timer klik
peak=np.max(np.abs(mix))
if peak>0.98: mix*=0.98/peak
stereo=np.stack([mix,mix],axis=1)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',
  '-c:a','pcm_s16le',str(ROOT/'mix_raw.wav')],input=stereo.tobytes(),check=True)
print('mix_raw.wav peak',round(float(np.max(np.abs(mix))),3),'dur',DUR)
