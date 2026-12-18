#!/usr/bin/env python3
"""Mix ep4 Sebelas Langkah: VO narasi+dialog disisipkan per kalimat
(timing terukur deteksi jeda, ekor narasi ekstra dipotong), SFX rekaman
asli jelas di HP (langkah basah sebelas sinkron hitungan), BGM piano
tegang->hangat -16 dB gated ducking -4. Tanpa synth/kick."""
import subprocess, pathlib
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent
EP1 = ROOT.parent / 'episode1-radio-pak-hendra' / 'audio'
CC0 = ROOT.parent / 'sfx-library' / 'github-cc0'
SR = 48000; DUR = 100.0; N = int(DUR * SR)
NAR = ROOT.parent.parent / 'user/files/Generated_Audio_December_19__2026_-_12_54AM_2_qsxs.wav'
DIA = ROOT.parent.parent / 'user/files/Generated_Audio_December_19__2026_-_12_56AM_1_mok9.wav'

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
    seg = (sig[:i1-i0]*10**(gain_db/20)).copy()
    f=min(int(fade*SR),len(seg)//2)
    if f>0: seg[:f]*=np.linspace(0,1,f); seg[-f:]*=np.linspace(1,0,f)
    mix[i0:i1]+=seg
def envelope(points):
    ts=np.array([p[0] for p in points]); dbs=np.array([p[1] for p in points],float)
    return 10**(np.interp(np.arange(N)/SR,ts,dbs)/20)
def loop_to(sig,n):
    if len(sig)>=n: return sig[:n]
    out=np.zeros(n,np.float32); pos=0; xf=min(SR*2,max(1,len(sig)//4))
    while pos<n:
        seg=sig[:min(len(sig),n-pos)]
        if pos>0 and len(seg)>xf:
            seg=seg.copy(); seg[:xf]*=np.linspace(0,1,xf); out[pos-xf:pos]*=np.linspace(1,0,xf)
        out[pos:pos+len(seg)]+=seg; pos+=len(sig)-xf
    return out

nar, dia = load(NAR), load(DIA)
# [kal, sumber, mulai_src, selesai_src, mulai_timeline] terukur deteksi jeda
BLOCKS = [
 (1,'n',0.00,4.78,0.30),(2,'n',5.61,10.64,5.48),(3,'n',11.61,14.35,10.91),
 (4,'n',14.92,19.54,14.05),(5,'n',20.18,22.06,19.07),(6,'n',22.88,25.20,21.35),
 (7,'n',26.50,29.12,24.07),(8,'d',0.61,2.81,27.09),(9,'n',30.11,32.12,29.69),
 (10,'n',32.99,35.40,32.10),(11,'n',36.49,39.14,34.91),(12,'n',40.34,44.85,37.96),
 (13,'d',4.10,9.79,42.87),(14,'d',10.96,15.56,48.96),(15,'d',16.37,21.18,53.96),
 (16,'d',21.98,27.42,59.17),(17,'n',45.40,47.73,65.01),(18,'n',48.88,51.30,67.74),
 (19,'n',52.27,55.01,70.56),(20,'n',55.94,59.41,73.70),(21,'n',60.30,63.46,77.57),
 (22,'n',64.43,69.73,81.13),(23,'n',70.42,73.72,86.83),(24,'n',74.61,77.82,90.53),
 (25,'d',28.06,31.91,94.14)]
vo = np.zeros(N, np.float32)
for kal, src, a, b, t in BLOCKS:
    sig = (nar if src=='n' else dia)[int(a*SR):int(b*SR)]
    place(vo, sig, t, 0, fade=0.02)
# kejernihan narasi ringan
_lp=np.zeros_like(vo); _a=0.18; _acc=0.0
for _i in range(len(vo)):
    _acc+=_a*(vo[_i]-_acc); _lp[_i]=_acc
vo = vo + 0.35*(vo-_lp)
rms_v = gated_rms(vo)
print(f"VO gated RMS {20*np.log10(rms_v):.1f} dBFS peak {20*np.log10(np.max(np.abs(vo))):.1f}")
mix=np.zeros(N,np.float32); place(mix,vo,0,0,fade=0.01)

hop=SR//20; env=np.zeros(N,np.float32)
for i in range(0,N,hop):
    seg=vo[i:i+hop]
    env[i:i+hop]=np.sqrt(np.mean(seg**2)) if len(seg) else 0
duck=np.where(env>0.18*rms_v,10**(-4/20),1.0).astype(np.float32)
k=int(0.18*SR); duck=np.convolve(duck,np.ones(k)/k,mode='same').astype(np.float32)

bgm=loop_to(load(EP1/'bgm/bgm-piano-emosional-alt.wav'),N)
g=(10**(-16/20))*rms_v/gated_rms(bgm)
benv=envelope([(0,-12),(5,-9),(14,-11),(27,-8),(35,-10),(43,-4),(59,-2),
               (65,-6),(74,-3),(81,-6),(87,0),(94,0),(100,-8)])
mix+=bgm*g*benv*duck
print(f"BGM piano gated {20*np.log10(gated_rms(bgm*g)/rms_v):.1f} dB vs VO, ducking -4")

def bed(path,db,points):
    a=loop_to(load(path),N); gg=(10**(db/20))*rms_v/max(gated_rms(a),1e-9)
    mix[:]+=a*gg*envelope(points)
bed(EP1/'ambience/jangkrik-malam-desa.wav',-27,[(0,0),(43,0),(45,-16),(64,-16),(66,0),(100,0)])
bed(EP1/'ambience/angin-malam.wav',-34,[(0,0),(100,0)])
bed(EP1/'ambience/kodok-jauh.wav',-37,[(0,0),(100,0)])

def sfx(path,t,peak_dbfs,dur=None,rate=1.0,skip=0.0):
    sig=load(path)
    if skip: sig=sig[int(skip*SR):]
    if rate!=1.0:
        raw=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-',
          '-af',f'asetrate={SR}*{rate},aresample={SR}','-f','f32le','-'],
          input=sig.tobytes(),capture_output=True).stdout
        sig=np.frombuffer(raw,np.float32).copy()
    peak=np.max(np.abs(sig)) or 1
    place(mix,sig/peak,t,peak_dbfs,fade=0.005,dur=dur)

# langkah kaki BASAH sebelas: langkah tanah + cipratan air pelan, sinkron hitungan
def wet_steps(t0, t1, peak_db):
    for i in range(11):
        t = t0 + (t1-t0) * (i/10)
        sfx(EP1/f'sfx/langkah-tanah-{i%4+1}.wav', t, peak_db, dur=0.5, rate=0.92)
        sfx(CC0/'props-splash.wav', t+0.02, peak_db-7, dur=0.35)
wet_steps(5.7, 10.2, -17)     # kal2 menghitung, horor pembuka
wet_steps(21.6, 23.5, -19)    # malam berikutnya datang lagi
wet_steps(35.1, 37.3, -18)    # langkah kesebelas berhenti di depan kami
wet_steps(44.0, 48.2, -21)    # kenangan Painem muda dari sumur
wet_steps(81.4, 86.1, -18)    # menghitung dalam hati
# SFX lain sinkron kalimat
sfx(CC0/'door-creak.wav', 10.95, -21, dur=1.6)                 # Galih keluar
for i in range(4): sfx(EP1/f'sfx/langkah-tanah-{i%4+1}.wav', 11.6+i*0.55, -25)
sfx(CC0/'heartbeat-1.wav', 32.2, -21, dur=2.6)                 # Painem diam berkaca-kaca
sfx(CC0/'props-splash.wav', 38.2, -22, dur=1.2)                # bau air sumur
sfx(EP1/'raw/tea-pour.ogg', 49.2, -24, dur=2.0)                # mengantar air (kenangan)
sfx(CC0/'props-splash.wav', 66.0, -23, dur=1.0)                # ember diangkat
for i in range(5): sfx(EP1/f'sfx/langkah-tanah-{i%4+1}.wav', 68.0+i*0.6, -25)
sfx(CC0/'thud-1.wav', 71.2, -22, dur=0.6)                      # ember diletakkan di pintu
sfx(CC0/'props-splash.wav', 71.25, -24, dur=0.8)
sfx(CC0/'gong_01.ogg', 94.1, -30, dur=3.2)                     # penutup lingering
sfx(CC0/'wind-loop-1.wav', 90.6, -34, dur=6.0)                 # angin gang kosong

peak=np.max(np.abs(mix))
print('mix peak sebelum normalisasi',round(float(peak),3))
if peak>0.89: mix*=0.89/peak
stereo=np.stack([mix,mix],axis=1)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',
  '-c:a','pcm_s16le',str(ROOT/'mix_raw.wav')],input=stereo.tobytes(),check=True)
print('mix_raw.wav peak dBFS',round(float(20*np.log10(np.max(np.abs(mix)))),2),'dur',DUR)
