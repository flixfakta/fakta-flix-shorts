#!/usr/bin/env bash
# Encode frames + ambience -> mp4, lalu QA.  bash finish.sh "Title"
set -e; mkdir -p out; T="${1:-proof}"; F="out/${T// /-}.mp4"
ffmpeg -v error -y -framerate 30 -i frames/f%04d.jpg -i ambience.wav \
  -map 0:v:0 -map 1:a:0 -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p \
  -c:a aac -b:a 160k -t 20 -movflags +faststart "$F"
ffprobe -v error -show_entries format=duration -show_entries stream=width,height,r_frame_rate -of compact "$F"
echo "--- QA (empty = no black spans)"
ffmpeg -i "$F" -vf "blackdetect=d=0.05" -an -f null - 2>&1 | grep -E "black_start" || true
ffmpeg -v error -y -i "$F" -vf "fps=1,scale=270:-1,tile=5x4" -frames:v 1 out/qa_sheet.jpg
echo "$F"
