#!/usr/bin/env bash
set -euo pipefail

EXPECTED_CHUNKS="${EXPECTED_CHUNKS:-20}"
mkdir -p output

# 1. Verify all chunks exist in exact order
CONCAT_LIST="output/concat_list.txt"
: > "${CONCAT_LIST}"

for i in $(seq -w 1 "${EXPECTED_CHUNKS}"); do
  CHUNK_FILE="chunks/chunk_${i}.mp4"
  if [ ! -s "${CHUNK_FILE}" ]; then
    echo "ERROR: Missing or empty chunk: ${CHUNK_FILE}" >&2
    exit 1
  fi
  echo "file '$(pwd)/${CHUNK_FILE}'" >> "${CONCAT_LIST}"
done

# 2. Concatenate video chunks losslessly
ffmpeg -y -f concat -safe 0 -i "${CONCAT_LIST}" -c copy output/video_only_4k.mp4

# 3. Build audio mix (voiceover.mp3 + available SFX from public/sfx_manifest.json)
python3 - << 'PYEOF'
import json, os, subprocess

def ts_to_ms(ts):
    h, m, s = ts.split(':')
    return int(round((int(h)*3600 + int(m)*60 + float(s)) * 1000))

vo_path = "public/voiceover.mp3"
has_vo = os.path.exists(vo_path) and os.path.getsize(vo_path) > 0

with open("public/sfx_manifest.json") as f:
    cues = json.load(f)

active_sfx = []
for cue in cues:
    p = os.path.join("public", cue["file"])
    if os.path.exists(p) and os.path.getsize(p) > 0:
        active_sfx.append((p, ts_to_ms(cue["time"])))

if not has_vo and not active_sfx:
    print("No voiceover.mp3 or SFX files found — generating silent audio track.")
    subprocess.run([
        "ffmpeg", "-y", "-i", "output/video_only_4k.mp4",
        "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000",
        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest",
        "-movflags", "+faststart", "output/final_4k.mp4"
    ], check=True)
elif has_vo and not active_sfx:
    print("Muxing voiceover.mp3 (no SFX files present).")
    subprocess.run([
        "ffmpeg", "-y", "-i", "output/video_only_4k.mp4", "-i", vo_path,
        "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-shortest",
        "-movflags", "+faststart", "output/final_4k.mp4"
    ], check=True)
else:
    print(f"Muxing voiceover={has_vo} with {len(active_sfx)} SFX cues.")
    cmd = ["ffmpeg", "-y", "-i", "output/video_only_4k.mp4"]
    filter_parts = []
    mix_inputs = []
    idx = 1
    if has_vo:
        cmd.extend(["-i", vo_path])
        filter_parts.append(f"[{idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=1.0[vo]")
        mix_inputs.append("[vo]")
        idx += 1
    for p, delay_ms in active_sfx:
        cmd.extend(["-i", p])
        tag = f"sfx{idx}"
        filter_parts.append(f"[{idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay={delay_ms}|{delay_ms},volume=0.35[{tag}]")
        mix_inputs.append(f"[{tag}]")
        idx += 1

    filter_complex = ";".join(filter_parts) + f";{''.join(mix_inputs)}amix=inputs={len(mix_inputs)}:duration=first:normalize=0[aout]"
    cmd.extend([
        "-filter_complex", filter_complex,
        "-map", "0:v:0", "-map", "[aout]",
        "-c:v", "copy", "-c:a", "aac", "-b:a", "320k",
        "-shortest", "-movflags", "+faststart", "output/final_4k.mp4"
    ])
    subprocess.run(cmd, check=True)
PYEOF

# 4. Generate mobile-friendly 360p preview for phone review
ffmpeg -y -i output/final_4k.mp4 \
  -vf "scale=640:360:flags=lanczos" \
  -c:v libx264 -preset fast -crf 24 -pix_fmt yuv420p \
  -c:a aac -b:a 128k -movflags +faststart \
  output/preview_360p.mp4

ls -lh output/final_4k.mp4 output/preview_360p.mp4
