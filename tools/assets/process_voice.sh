#!/bin/bash
# Trim, peak-normalise and encode voice lines for the game.
#   tools/assets/process_voice.sh OUT_DIR in1.mp3 [in2.mp3 ...]
# Output: OUT_DIR/<same name>.mp3, mono 44.1 kHz 96 kbps, silence below -45 dB
# trimmed at both ends (50 ms kept), peak at -3 dBFS.
set -euo pipefail
out=$1; shift
mkdir -p "$out"
TRIM="silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05"
for f in "$@"; do
  name=$(basename "$f" .mp3)
  tmp=$(mktemp -t voice).wav
  ffmpeg -v error -y -i "$f" -ac 1 -ar 44100 -af "$TRIM,areverse,$TRIM,areverse" "$tmp"
  peak=$(ffmpeg -v info -i "$tmp" -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \(-*[0-9.]*\) dB.*/\1/p')
  gain=$(python3 -c "print(round(-3.0 - float('$peak'), 2))")
  ffmpeg -v error -y -i "$tmp" -af "volume=${gain}dB" -ac 1 -ar 44100 -c:a libmp3lame -b:a 96k "$out/$name.mp3"
  rm -f "$tmp"
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out/$name.mp3")
  newpeak=$(ffmpeg -v info -i "$out/$name.mp3" -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \(-*[0-9.]*\) dB.*/\1/p')
  printf "%-28s peak %6s -> %6s dB  gain %+6s dB  %5.2f s  %3d KB\n" "$name" "$peak" "$newpeak" "$gain" "$dur" $(( $(stat -f %z "$out/$name.mp3") / 1024 ))
done
