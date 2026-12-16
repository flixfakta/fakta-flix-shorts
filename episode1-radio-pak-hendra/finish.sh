#!/usr/bin/env bash
# Encode frames + mix -> mp4, lalu QA. bash finish.sh "Title"
set -e; mkdir -p out; T="${1:-episode1-radio-pak-hendra}"; F="out/${T// /-}.mp4"
SRC=mix_raw.wav; [ -f "$SRC" ] || SRC=mix_raw.flac
ffmpeg -v error -y -i "$SRC" -af "loudnorm=I=-14:TP=-1.5:LRA=7" -ar 48000 -ac 2 mix.wav
ffmpeg -v error -y -framerate 30 -i frames/f%04d.jpg -i mix.wav -map 0:v:0 -map 1:a:0 -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "$F"
ffprobe -v error -show_entries format=duration -show_entries stream=width,height,r_frame_rate,codec_name -of compact "$F"
echo "--- QA blackdetect (kosong = bersih)"
ffmpeg -i "$F" -vf "blackdetect=d=0.05" -an -f null - 2>&1 | grep -E "black_start" || true
ffmpeg -i "$F" -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1
ffmpeg -v error -y -i "$F" -vf "fps=1/6,scale=270:-1,tile=4x4" -frames:v 1 out/qa_sheet.jpg
echo "$F"
