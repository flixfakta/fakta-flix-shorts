#!/usr/bin/env python3
"""Audio ep8 orang-orangan: VO bos utuh 107,25 dtk (tanpa seek; bila potong
output-seek saja). SFX real: cicit burung CC0 bird-chirp, langkah lembut
-30 dBFS lowpass, angin sore, jangkrik tipis senja. BGM piano -16 dB gated
RMS ducking -4 saat bicara. Loudnorm di finish.sh."""
import subprocess, pathlib, json
import numpy as np
ROOT=pathlib.Path(__file__).resolve().parent
EP1=ROOT.parent/'episode1-radio-pak-hendra'/'audio'
CC0=ROOT.parent/'sfx-library'/'github-cc0'
VO=pathlib.Path.home()/'workspace/user/files/Generated_Audio_December_23__2026_-_3_07PM_2_g07m.wav'
T=json.loads((ROOT/'timing.json').read_text()); DUR=T['duration']
SR=48000; N=int(DUR*SR)
def load(path,ss=None,dur=None):
    cmd=['ffmpeg','-v','error','-i',str(path)]
    if ss is not None: cmd+=['-ss',str(ss)]  # output-seek (sesudah -i)
    if dur: cmd+=['-t',str(dur)]
    cmd+=['-ac','1','-ar',str(SR),'-f','f32le','-']
    return np.frombuffer(subprocess.run(cmd,capture_output=True).stdout,np.float32).copy()
def gated_rms(x):
    hop=SR//20
    rms=np.array([np.sqrt(np.mean(x[i:i+hop]**2)) for i in range(0,max(1,len(x)-hop),hop)])
    loud=rms[rms>0.25*rms.max()]; return float(np.sqrt(np.mean(loud**2)))
def loop_to(sig,n):
    if len(sig)>=n: return sig[:n]
    out=np.zeros(n,np.float32); pos=0; xf=min(SR*2,max(1,len(sig)//4))
    while pos<n:
        seg=sig[:min(len(sig),n-pos)]
        if pos>0 and len(seg)>xf:
            seg=seg.copy(); seg[:xf]*=np.linspace(0,1,xf); out[pos-xf:pos]*=np.linspace(1,0,xf)
        out[pos:pos+len(seg)]+=seg; pos+=len(sig)-xf
    return out
def envelope(points):
    ts=np.array([p[0] for p in points]); dbs=np.array([p[1] for p in points],float)
    return 10**(np.interp(np.arange(N)/SR,ts,dbs)/20)
def place(mix,sig,t,gain_db,dur=None,lowpass=None):
    if dur: sig=sig[:int(dur*SR)]
    if lowpass:
        a=lowpass; acc=0.0; out=np.zeros_like(sig)
        for i in range(len(sig)):
            acc+=a*(sig[i]-acc); out[i]=acc
        sig=out
    peak=np.max(np.abs(sig)) or 1
    sig=sig/peak*10**(gain_db/20)
    i0=int(t*SR); i1=min(N,i0+len(sig))
    if i1<=i0: return
    seg=sig[:i1-i0].copy(); f=min(int(0.01*SR),len(seg)//2)
    if f>0: seg[:f]*=np.linspace(0,1,f); seg[-f:]*=np.linspace(1,0,f)
    mix[i0:i1]+=seg
def wt(sent,word):
    s=T['sentences'][sent-1]
    return next(w['s'] for w in s['wordTimes'] if w['w']==word)
vo=load(VO,dur=DUR); rms_v=gated_rms(vo)
print(f"VO gated RMS {20*np.log10(rms_v):.1f} dBFS {len(vo)/SR:.2f}s dur {DUR}")
mix=np.zeros(N,np.float32); mix[:len(vo)]+=vo
hop=SR//20; env=np.zeros(N,np.float32)
for i in range(0,N,hop):
    seg=vo[i:i+hop] if i<len(vo) else np.zeros(1,np.float32)
    env[i:i+hop]=np.sqrt(np.mean(seg**2)) if len(seg) else 0
duck=np.where(env>0.18*rms_v,10**(-4/20),1.0).astype(np.float32)
k=int(0.18*SR); duck=np.convolve(duck,np.ones(k)/k,mode='same').astype(np.float32)
# BGM piano -16 ducking; tegang awal, hangat kilas balik 82+, pulang 96+
bgm=loop_to(load(EP1/'bgm/bgm-piano-emosional-alt.wav'),N)
g=(10**(-16/20))*rms_v/gated_rms(bgm)
mix+=bgm*g*envelope([(0,-6),(7,-12),(14,-16),(23,-12),(36,-16),(50,-14),
 (54,-18),(64,-16),(71,-20),(77,-14),(82,-8),(88,-12),(96,-6),(104,-8),(DUR,-12)])*duck
def bed(path,db,points):
    a=loop_to(load(path),N); gg=(10**(db/20))*rms_v/max(gated_rms(a),1e-9)
    mix[:]+=a*gg*envelope(points)
# angin sore sawah; burung jauh reda saat "berhenti bersuara" (7.5-11), kembali akhir
bed(CC0/'wind-loop-1.wav',-36,[(0,0),(DUR,0)])
bed(CC0/'bird-chirp-1.wav',-38,[(0,0),(6.5,0),(7.5,-24),(11,-24),(12,-6),(60,-6),
 (71,-18),(77,-6),(96,0),(DUR,0)])
bed(EP1/'ambience/jangkrik-malam-desa.wav',-40,[(0,-20),(80,-20),(96,-4),(DUR,-4)])
chirp=load(CC0/'bird-chirp-1.wav')
# cicit caping sinkron kata: mencicit (kal3), cicit jembatan (kal20/21 Dimas
# meniru pelan), jawaban caping kal22, anak mencicit kal29, akhir kal31
for t,db,d in [(wt(3,'mencicit'),-20,0.7),(wt(3,'sendiri'),-23,0.6),
               (wt(20,'cicit'),-21,0.7),(wt(21,'menirukan'),-26,0.5),
               (wt(22,'cicit'),-20,0.7),(wt(29,'mencicit'),-21,0.7),
               (wt(31,'cicit'),-24,0.5),(wt(31,'menjawab'),-20,0.8)]:
    place(mix,chirp,t,db,dur=d)
step=load(CC0/'step-wood-1.wav')
def steps(t0,t1,db=-30,gap=0.42):
    t=t0
    while t<t1:
        place(mix,step,t,db,dur=0.22,lowpass=0.12); t+=gap
steps(wt(8,'datang'),wt(8,'cangkulnya'))          # Karto datang
steps(wt(17,'mengikuti'),wt(17,'jembatan'),gap=0.38)  # ke jembatan
steps(wt(24,'kembali'),wt(24,'turun'),gap=0.38)  # kembali sawah
steps(wt(26,'menggesernya')-0.8,wt(26,'langkah'),db=-31,gap=0.5)  # geser kilas balik
steps(wt(32,'pulang'),DUR-0.4,gap=0.46)          # pulang maju
# ember Bu Painem bergoyang pelan; tiang digeser berderit kayu pelan
place(mix,load(CC0/'props-splash.wav'),wt(19,'kabur'),-34,dur=0.35,lowpass=0.2)
place(mix,load(CC0/'door-creak.wav'),wt(26,'menggesernya'),-30,dur=0.8,lowpass=0.15)
place(mix,load(CC0/'bright-bell-chime.wav'),wt(31,'menjawab'),-32,dur=1.6,lowpass=0.3)
peak=np.max(np.abs(mix)); print(f"peak {20*np.log10(peak):.1f} dBFS")
mix=mix/peak*10**(-1.0/20)
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1',
                '-i','-',str(ROOT/'mix_raw.wav')],input=mix.astype(np.float32).tobytes(),check=True)
print('mix_raw.wav ok')
