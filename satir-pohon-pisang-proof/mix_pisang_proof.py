#!/usr/bin/env python3
"""Proof mix: slice episode mix frames 525-1150 (output-seek, bos VO rule)
+ extra real-recording SFX on every action beat. BGM already -16 ducked."""
import subprocess, pathlib
import numpy as np
ROOT=pathlib.Path(__file__).resolve().parent
CC0=ROOT.parent/'sfx-library'/'github-cc0'; SFX=ROOT.parent/'sfx-library'
SR=48000; START=525/30; DUR=625/30; N=int(DUR*SR)
def load(path,ss=None,dur=None):
    cmd=['ffmpeg','-v','error','-i',str(path)]
    if ss is not None: cmd+=['-ss',str(ss)]  # output-seek
    if dur: cmd+=['-t',str(dur)]
    cmd+=['-ac','1','-ar',str(SR),'-f','f32le','-']
    return np.frombuffer(subprocess.run(cmd,capture_output=True).stdout,np.float32).copy()
mix=load(ROOT/'audio'/'mix.wav',ss=START,dur=DUR)
mix=np.pad(mix,(0,max(0,N-len(mix))))[:N]
def place(sig,global_frame,gain_db,dur=None):
    t=global_frame/30-START
    if dur: sig=sig[:int(dur*SR)]
    peak=np.max(np.abs(sig)) or 1
    sig=sig/peak*10**(gain_db/20)
    i0=int(t*SR); i1=min(N,i0+len(sig))
    if i1<=i0: return
    seg=sig[:i1-i0].copy(); f=min(int(0.01*SR),len(seg)//2)
    if f>0: seg[:f]*=np.linspace(0,1,f); seg[-f:]*=np.linspace(1,0,f)
    mix[i0:i1]+=seg
whoosh=load(CC0/'reverse-whoosh-short-strong.wav')
place(whoosh,558,-25,0.9)   # motor 1 puncak menghindar kiri
place(whoosh,615,-25,0.9)   # motor 2 puncak menghindar kanan
place(load(SFX/'-camera-shutter.wav'),700,-24,0.7)  # penegasan memotret
step=load(CC0/'step-wood-1.wav')
for fr in range(748,820,18): place(step,fr,-32,0.22)  # Hendra masuk, lembut
for fr in range(880,930,16): place(step,fr,-33,0.22)  # mundur selangkah
place(load(CC0/'props-splash.wav'),942,-24,0.8)       # teh tumpah penegasan
place(load(CC0/'bright-bell-chime.wav'),997,-28,0.7)  # Dimas angkat tangan
# hening 1123-1150: turunkan bed/BGM, VO "semua langsung diam" tetap jelas
a,b=int((1123/30-START)*SR),N
env=np.ones(N,np.float32); env[a:b]=0.55
env[a:a+int(0.18*SR)]=np.linspace(1,0.55,int(0.18*SR))
mix*=env
out=ROOT/'audio'/'mix-proof.wav'
stereo=np.stack([mix,mix],axis=1)
p=subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',
 '-af','loudnorm=I=-16:TP=-1.5:LRA=11','-ar',str(SR),str(out)],
 input=stereo.astype(np.float32).tobytes(),capture_output=True)
print(p.stderr.decode()[-400:]); print('mix-proof.wav',out)
