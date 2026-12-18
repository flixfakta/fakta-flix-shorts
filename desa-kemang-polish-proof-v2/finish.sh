#!/bin/bash
# Encode proof v2 (GitHub Actions combine): frames/f%04d.jpg + proof-audio.wav
# -> out/<Title>.mp4 + out/qa_sheet.jpg. bash finish.sh "Title"
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out
T="${1:-desa-kemang-polish-proof-v2}"
ffmpeg -y -v error -framerate 30 -i frames/f%04d.jpg -i proof-audio.wav \
  -map 0:v:0 -map 1:a:0 -c:v libx264 -pix_fmt yuv420p -crf 17 -preset slow \
  -c:a aac -b:a 160k -shortest -movflags +faststart "out/${T}.mp4"
ffmpeg -y -v error -i "out/${T}.mp4" -vf "fps=1/2,scale=270:480,tile=4x2" -frames:v 1 out/qa_sheet.jpg
ffprobe -v error -show_entries format=duration,size \
  -show_entries stream=width,height,r_frame_rate,codec_name \
  -of default=noprint_wrappers=1 "out/${T}.mp4"
ls -lh out/
