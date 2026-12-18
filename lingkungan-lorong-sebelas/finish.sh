#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p out
T="${1:-lingkungan-lorong-sebelas}"
# Audio = potongan MP4 ep4 segmen kal 6-12 (sudah mastering, langkah
# pelan): TANPA loudnorm ulang agar level sinkron aslinya tidak berubah.
ffmpeg -y -v error -framerate 30 -i frames/f%04d.jpg -i mix_raw.wav \
  -map 0:v:0 -map 1:a:0 -c:v libx264 -pix_fmt yuv420p -crf 17 -preset slow \
  -c:a aac -b:a 160k -t 22 -movflags +faststart "out/${T}.mp4"
ffmpeg -y -v error -i "out/${T}.mp4" -vf "scale=720:1280" -c:v libx264 -crf 23 -preset medium -c:a copy -movflags +faststart "out/${T}-720p.mp4"
ffmpeg -y -v error -i "out/${T}.mp4" -vf "fps=1/2,scale=270:480,tile=4x3" -frames:v 1 out/qa_sheet.jpg
ffprobe -v error -show_entries format=duration,size -of default=noprint_wrappers=1 "out/${T}.mp4"
ffmpeg -i "out/${T}.mp4" -vf "blackdetect=d=0.05" -an -f null - 2>&1 | grep black_start || echo "blackdetect bersih"
ls -lh out/
