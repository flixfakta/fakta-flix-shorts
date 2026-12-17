#!/usr/bin/env bash
# Encode frames proof animasi -> mp4 (senyap: proof gerak, tanpa VO) + QA.
# bash finish.sh "Title"
set -e; mkdir -p out; T="${1:-proof-animasi-roamwright}"; F="out/${T// /-}.mp4"
ffmpeg -v error -y -framerate 30 -i frames/f%04d.jpg \
  -f lavfi -i anullsrc=channel_layout=stereo:sample_rate=48000 \
  -map 0:v:0 -map 1:a:0 -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p \
  -c:a aac -b:a 64k -shortest -movflags +faststart "$F"
ffprobe -v error -show_entries format=duration -show_entries stream=width,height,r_frame_rate,codec_name -of compact "$F"
echo "--- QA blackdetect (kosong = bersih)"
ffmpeg -i "$F" -vf "blackdetect=d=0.05" -an -f null - 2>&1 | grep -E "black_start" || true
ffmpeg -v error -y -i "$F" -vf "fps=1/3,scale=270:-1,tile=4x2" -frames:v 1 out/qa_sheet.jpg
echo "$F"
