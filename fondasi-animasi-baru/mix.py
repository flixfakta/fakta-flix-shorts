#!/usr/bin/env python3
"""Audio proof fondasi: tanpa VO (subtitle kata per kata), ambience malam,
piano pelan, langkah basah sebelas SANGAT pelan sinkron jejak muncul."""
import subprocess, pathlib
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent
EP1 = ROOT.parent / 'episode1-radio-pak-hendra' / 'audio'
CC0 = ROOT.parent / 'sfx-library' / 'github-cc0'
SR = 48000; DUR = 19.5; N = int(DUR * SR)
def load(p):
    raw = subprocess.run(['ffmpeg','-v','error','-i',str(p),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()
def place(mix, sig, t, gain_db, dur=None, lp=None):
    if dur: sig = sig[:int(dur*SR)]
    if lp:  # lowpass sederhana satu kutub
        a = 1 - np.exp(-2*np.pi*lp/SR); out = np.zeros_like(sig); acc = 0.0
        for i, v in enumerate(sig): acc += a*(v-acc); out[i] = acc
        sig = out
    i0 = int(t*SR); i1 = min(N, i0+len(sig))
    if i1 <= i0: return
    seg = (sig[:i1-i0]*10**(gain_db/20)).copy()
    f = min(int(0.05*SR), len(seg)//2)
    if f > 0: seg[:f] *= np.linspace(0,1,f); seg[-f:] *= np.linspace(1,0,f)
    mix[i0:i1] += seg
def bed(mix, path, gain_db):
    sig = load(path)
    if len(sig) < N: sig = np.tile(sig, int(np.ceil(N/len(sig))))
    place(mix, sig[:N], 0, gain_db)
mix = np.zeros(N, np.float32)
bed(mix, EP1/'ambience/jangkrik-malam-desa.wav', -30)
bed(mix, EP1/'ambience/angin-malam.wav', -36)
bed(mix, EP1/'bgm/bgm-piano-emosional-alt.wav', -27)
# sebelas langkah basah pelan sinkron jejak (0,7 + i*0,13), latar halus
for i in range(11):
    place(mix, load(EP1/f'sfx/langkah-tanah-{i%4+1}.wav'), 0.7+i*0.13, -34, dur=0.4, lp=700)
    place(mix, load(CC0/'props-splash.wav'), 0.72+i*0.13, -44, dur=0.25, lp=900)
place(mix, load(CC0/'heartbeat-1.wav'), 4.2, -30, dur=2.0)
place(mix, load(CC0/'props-splash.wav'), 7.8, -36, dur=1.0, lp=900)   # sumur
place(mix, load(CC0/'door-creak.wav'), 10.75, -32, dur=1.2)           # pintu menunggu
for i in range(4):  # pulang: langkah Painem pelan
    place(mix, load(EP1/f'sfx/langkah-tanah-{i%4+1}.wav'), 14.6+i*0.38, -36, dur=0.4, lp=700)
place(mix, load(CC0/'gong_01.ogg'), 18.3, -30, dur=1.2)               # dengar
peak = np.max(np.abs(mix)); mix *= 0.89/max(peak, 1e-9)
stereo = np.stack([mix, mix], 1)
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-',
                '-c:a','pcm_s16le',str(ROOT/'mix_raw.wav')], input=stereo.tobytes(), check=True)
print('mix_raw.wav dur', DUR, 'peak dBFS', round(float(20*np.log10(np.max(np.abs(mix)))), 2))
