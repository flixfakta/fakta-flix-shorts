#!/usr/bin/env python3
"""Transcribe bos VO (faster-whisper small int8, id, word timestamps),
align 23 script sentences, report head/tail, write timing.json."""
import json, re, subprocess, pathlib, difflib, wave, tempfile
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent
VO = pathlib.Path.home()/"workspace/user/files/Generated_Audio_December_24__2026_-_10_29PM_0_loc3.wav"
SENTS = [
"Lima karung bantuan berangkat, satu karung yang sampai.",
"Tanda terimanya lima, timbangannya satu.",
"Sebelum masuk balai, aku mencium bau dulu, bau cat Koperasi Desa Merah Putih.",
"Spanduknya besar, Dana Desa Lima Miliar untuk Kemang.",
"Pak Hendra pidato, saudara-saudara kita naik kelas, koruptor saya kejar sampai ujung dunia.",
"Warga tepuk tangan, karungnya belum terlihat.",
"Bu Lestari menyerahkan tanda terima lima karung, aku memotretnya.",
"Gedung koperasi isinya kursi, meja, dan spanduk, berasnya belum ada.",
"Klarifikasi pertama, dua karung dialihkan ke koperasi, bukan hilang.",
"Klarifikasi kedua, lima miliar itu total semua program, yang masuk kas desa tiga ratus jutaan.",
"Di pos ronda satu karung untuk operasional, di rumah Pak Hendra satu untuk tamu kehormatan.",
"Di warung Bu Sari aku menimbang sisanya, lima di kertas, satu di timbangan.",
"Buku utang Bu Sari rapi, karung yang hilang tidak dicatat.",
"Warga antre sejak pagi, Bu Painem paling depan.",
"Karung terakhir dibuka, isinya separuh beras, separuh sekam.",
"Pak Hendra pidato lagi, yang penting program berjalan, jangan lupa makan.",
"Klarifikasi ketiga, sisanya masih dalam proses.",
"Prosesnya di kertas, sekamnya di karung kami.",
"Pak Wiryo menggeleng memutar tasbih, nasihatnya panjang, sanksinya tidak ada.",
"Bu Painem mengangkat karung terakhir itu.",
"Niatnya sampai, Pak, berasnya yang tidak.",
"Malam itu kami masak bersama, bau nasi hangat dari dapur Bu Sari.",
"Lima miliar di spanduk, satu karung di perut warga.",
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
