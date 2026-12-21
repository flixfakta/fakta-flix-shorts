#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p out
T="${1:-proof-ep7-subjek}"
ffmpeg -y -v error -framerate 30 -i frames/f%04d.jpg -i mix_raw.wav \
  -map 0:v:0 -map 1:a:0 -c:v libx264 -pix_fmt yuv420p -crf 19 -preset medium \
  -c:a aac -b:a 160k -t 29.8 -movflags +faststart "out/${T}.mp4"
ffmpeg -y -v error -i "out/${T}.mp4" -vf "scale=720:1280" -c:v libx264 -crf 23 -preset medium -c:a aac -b:a 128k -movflags +faststart "out/${T}-720p.mp4"
ffprobe -v error -show_entries format=duration,size -of default=noprint_wrappers=1 "out/${T}.mp4"
ls -lh out/
