#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p out
T="${1:-episode3-lampu-bengkel}"
ffmpeg -y -v error -framerate 30 -i frames/f%04d.jpg -i mix_raw.wav \
  -map 0:v:0 -map 1:a:0 -c:v libx264 -pix_fmt yuv420p -crf 17 -preset slow \
  -af loudnorm=I=-15:TP=-1.1:LRA=11 -c:a aac -b:a 160k -shortest \
  -movflags +faststart "out/${T}.mp4"
ffmpeg -y -v error -i "out/${T}.mp4" -vf "fps=1/6,scale=270:480,tile=4x4" -frames:v 1 out/qa_sheet.jpg
ffprobe -v error -show_entries format=duration,size -show_entries stream=width,height,r_frame_rate,codec_name -of default=noprint_wrappers=1 "out/${T}.mp4"
ffmpeg -i "out/${T}.mp4" -vf "blackdetect=d=0.05" -an -f null - 2>&1 | grep black_start || echo "blackdetect bersih"
ls -lh out/
