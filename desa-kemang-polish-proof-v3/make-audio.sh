#!/bin/bash
# Audio proof v3: tok kentongan dari rekaman ketukan kayu CC0
# (sfx-library/github-cc0/step-wood-1.wav, pitch naik + gema) pada
# TOK_TIMES web/polish.js + ambience angin senja sangat pelan.
# Bukan rekaman kentongan asli — proof saja. Tanpa musik/kick drum.
set -euo pipefail
cd "$(dirname "$0")"
SFX=../sfx-library/github-cc0
mkdir -p out
ffmpeg -y -v error \
  -i "$SFX/step-wood-1.wav" -i "$SFX/wind-loop-1.wav" \
  -filter_complex "
[0:a]asetrate=48000*1.45,aresample=48000,highpass=f=350,lowpass=f=5200,
 equalizer=f=1500:width_type=o:width=1.2:g=4,
 aecho=0.75:0.55:90|210:0.28|0.14,volume=1.35[tok];
[tok]asplit=9[t0][t1][t2][t3][t4][t5][t6][t7][t8];
[t0]adelay=5000|5000,volume=0.55[a0];
[t1]adelay=5650|5650,volume=0.7[a1];
[t2]adelay=6200|6200,volume=0.85[a2];
[t3]adelay=8900|8900,volume=0.8[a3];
[t4]adelay=10750|10750,volume=0.95[a4];
[t5]adelay=11600|11600,volume=1.0[a5];
[t6]adelay=12450|12450,volume=1.0[a6];
[t7]adelay=13350|13350,volume=0.92[a7];
[t8]adelay=15600|15600,volume=0.8[a8];
[1:a]aloop=loop=8:size=144000,atrim=0:17.2,lowpass=f=750,volume=0.08,
 afade=t=in:st=0:d=1.2,afade=t=out:st=15.8:d=1.4[wind];
[a0][a1][a2][a3][a4][a5][a6][a7][a8][wind]amix=inputs=10:normalize=0,
 alimiter=limit=0.89,atrim=0:17.2[aout]" \
  -map "[aout]" -ar 48000 -ac 2 proof-audio.wav
ffprobe -v error -show_entries format=duration -of csv=p=0 proof-audio.wav
