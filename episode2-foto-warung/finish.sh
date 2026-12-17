#!/usr/bin/env bash
# Encode frames episode 2 -> mp4. Memakai mix_raw.wav (VO+BGM+SFX)
# bila ada; tanpa itu senyap (proof gerak). bash finish.sh "Title"
set -e; mkdir -p out; T="${1:-episode2-foto-warung}"; F="out/${T// /-}.mp4"
if [ -f mix.mp3 ] || [ -f mix_raw.wav ]; then
  MIX=mix.mp3; [ -f mix.mp3 ] || MIX=mix_raw.wav
  ffmpeg -v error -y -framerate 30 -i frames/f%04d.jpg -i "$MIX" \
    -map 0:v:0 -map 1:a:0 -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p \
    -af loudnorm=I=-15:TP=-1.1:LRA=11 -c:a aac -b:a 160k -shortest \
    -movflags +faststart "$F"
else
  ffmpeg -v error -y -framerate 30 -i frames/f%04d.jpg \
    -f lavfi -i anullsrc=channel_layout=stereo:sample_rate=48000 \
    -map 0:v:0 -map 1:a:0 -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p \
    -c:a aac -b:a 64k -shortest -movflags +faststart "$F"
fi
ffprobe -v error -show_entries format=duration -show_entries stream=width,height,r_frame_rate,codec_name -of compact "$F"
echo "--- QA blackdetect (kosong = bersih)"
ffmpeg -i "$F" -vf "blackdetect=d=0.05" -an -f null - 2>&1 | grep -E "black_start" || true
ffmpeg -v error -y -i "$F" -vf "fps=1/8,scale=270:-1,tile=4x4" -frames:v 1 out/qa_sheet.jpg
echo "$F"
