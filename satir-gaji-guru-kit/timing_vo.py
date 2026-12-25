#!/usr/bin/env python3
"""Transcribe bos VO (faster-whisper small int8, id, word timestamps),
align 23 script sentences, report head/tail, write timing.json."""
import json, re, subprocess, pathlib, difflib, wave, tempfile
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent
VO = pathlib.Path.home()/"workspace/user/files/Generated_Audio_December_25__2026_-_12_33PM_2_arme.wav"
SENTS = [
'Gaji Bu Tini katanya mau naik.',
'Tanggalnya ditulis nanti, nantinya orang Jawa.',
'Aku masuk sekolah, mengendus bau kapur.',
'Kalendernya penuh coretan tiga puluh hari, pengumuman kenaikan kosong, besarannya kosong, tanggalnya kosong.',
'Bu Tini membetulkan ucapanku, bukan naik gaji, Galih, baru katanya mau naik.',
'Ia membaca pantunnya, beli semangka di hari Rabu, makan bersama di atas papan, selamat Hari Guru untuk Bapak dan Ibu, saatnya nanti kita naikin gaji guru.',
'Bu Tini menunjuk kata nanti, nanti itu tanggal berapa?',
'Pak Hendra membawa teh, tenang, ini proses, katanya sambil mundur, tehnya tumpah.',
'Kenaikan itu menunggu uang negara selamat dari koruptor.',
'Berarti gaji saya menunggu malingnya tertangkap dulu, kata Bu Tini.',
'Ia tetap mengajar, coretan bertambah, besok, lusa, mbesok.',
'Anak-anak tidak bisa belajar membaca nanti orang Jawa, katanya.',
'Warga lalu membuat kalender baru, bekal bergilir, antar jemput, perbaikan atap.',
'Kolom tanggal kenaikan tetap kosong, Bu Tini melingkari hari ini, kalau nanti tidak punya tanggal, warga memberi tanggal untuk saling menjaga.',
'Besok pagi tertulis besar, mbesok kami tetap mengajar.',
]
raw_path = ROOT/"whisper-raw.json"
if raw_path.exists():
    raw = json.loads(raw_path.read_text())
else:
    from faster_whisper import WhisperModel
    tmp = pathlib.Path(tempfile.mktemp(suffix=".wav"))
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(VO),"-ac","1","-ar","16000",str(tmp)],check=True)
    w = wave.open(str(tmp)); x = np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768.0
    m = WhisperModel("small",device="cpu",compute_type="int8")
    segs, info = m.transcribe(x,language="id",word_timestamps=True,vad_filter=False,beam_size=5)
    raw = {"duration":info.duration,"segments":[
        {"start":round(s.start,3),"end":round(s.end,3),"text":s.text.strip(),
         "words":[{"w":ww.word.strip(),"s":round(ww.start,3),"e":round(ww.end,3)} for ww in (s.words or [])]}
        for s in segs]}
    raw_path.write_text(json.dumps(raw,ensure_ascii=False,indent=1))
print("duration", raw["duration"])
for s in raw["segments"]:
    print(f"{s['start']:7.2f}-{s['end']:7.2f} {s['text']}")

def norm(w): return re.sub(r"[^a-z0-9]","",w.lower())
script = [(si,w) for si,s in enumerate(SENTS) for w in re.sub(r"[,.]"," ",s).split()]
wwords = [w for s in raw["segments"] for w in s["words"]]
# DP alignment script words <-> whisper words
A=[norm(w) for _,w in script]; B=[norm(w["w"]) for w in wwords]
# expand numeric whisper tokens handled by similarity only
n,m=len(A),len(B)
INF=1e9; dp=[[INF]*(m+1) for _ in range(n+1)]; bt=[[None]*(m+1) for _ in range(n+1)]
dp[0][0]=0
for i in range(n+1):
    for j in range(m+1):
        if dp[i][j]==INF: continue
        if i<n and j<m:
            sim=difflib.SequenceMatcher(None,A[i],B[j]).ratio()
            c=dp[i][j]+(0 if sim>0.8 else 1-sim)
            if c<dp[i+1][j+1]: dp[i+1][j+1]=c; bt[i+1][j+1]=("m",i,j)
        if i<n and dp[i][j]+0.9<dp[i+1][j]: dp[i+1][j]=dp[i][j]+0.9; bt[i+1][j]=("s",i,j)
        if j<m and dp[i][j]+0.9<dp[i][j+1]: dp[i][j+1]=dp[i][j]+0.9; bt[i][j+1]=("w",i,j)
pairs=[]; i,j=n,m
while (i,j)!=(0,0):
    t,pi,pj=bt[i][j]
    if t=="m": pairs.append((pi,pj))
    i,j=pi,pj
pairs.reverse()
matched={pi:pj for pi,pj in pairs}
words_out=[]
for idx,(si,w) in enumerate(script):
    if idx in matched:
        ww=wwords[matched[idx]]; words_out.append({"si":si,"w":w,"s":ww["s"],"e":ww["e"]})
    else:
        words_out.append({"si":si,"w":w,"s":None,"e":None})
# interpolate missing
for k in range(len(words_out)):
    if words_out[k]["s"] is None:
        prev=next((words_out[t]["e"] for t in range(k-1,-1,-1) if words_out[t]["e"]),0.0)
        nxt=next((words_out[t]["s"] for t in range(k+1,len(words_out)) if words_out[t]["s"]),prev+0.3)
        words_out[k]["s"]=round(prev,3); words_out[k]["e"]=round(max(prev+0.05,nxt),3)
sents=[]
for si,s in enumerate(SENTS):
    ws=[w for w in words_out if w["si"]==si]
    sents.append({"n":si+1,"text":s,"start":ws[0]["s"],"end":ws[-1]["e"],
                  "words":[{"w":w["w"],"s":w["s"],"e":w["e"]} for w in ws]})
    print(f"S{si+1:02d} {ws[0]['s']:7.2f}-{ws[-1]['e']:7.2f} {s}")
unmatched=[wwords[j] for j in range(m) if j not in set(matched.values())]
print("unmatched whisper words:", unmatched)
print("first word start", words_out[0]["s"], "last script word end", words_out[-1]["e"])
(ROOT/"timing.json").write_text(json.dumps({"vo_duration":raw["duration"],"sentences":sents,
  "unmatched":unmatched},ensure_ascii=False,indent=1))
