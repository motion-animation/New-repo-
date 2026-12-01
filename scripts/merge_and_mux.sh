#!/usr/bin/env bash
set -euo pipefail

EXPECTED_CHUNKS="${EXPECTED_CHUNKS:-100}"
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

# 3. Mix voiceover.mp3 + SFX using deterministic 48kHz stereo PCM WAV mixing (immune to FFmpeg amix bugs)
python3 - << 'PYEOF'
import array
import json
import os
import subprocess
import wave

SAMPLE_RATE = 48000
CHANNELS = 2

def ts_to_sec(ts):
    h, m, s = ts.split(':')
    return int(h) * 3600 + int(m) * 60 + float(s)

def decode_to_pcm_samples(mp3_path, wav_path):
    subprocess.run([
        "ffmpeg", "-y", "-i", mp3_path,
        "-vn", "-ar", str(SAMPLE_RATE), "-ac", str(CHANNELS),
        "-c:a", "pcm_s16le", wav_path
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    with wave.open(wav_path, "rb") as wf:
        raw = wf.readframes(wf.getnframes())
    samples = array.array("h")
    samples.frombytes(raw)
    return samples

# Get exact video duration in seconds
probe = subprocess.check_output([
    "ffprobe", "-v", "error", "-show_entries", "format=duration",
    "-of", "default=noprint_wrappers=1:nokey=1", "output/video_only_4k.mp4"
]).decode().strip()
video_dur = float(probe)
total_frames = int(round(video_dur * SAMPLE_RATE))
total_samples = total_frames * CHANNELS

mix_buf = array.array("i", [0] * total_samples)

vo_path = "public/voiceover.mp3"
if os.path.exists(vo_path) and os.path.getsize(vo_path) > 0:
    try:
        vo_samples = decode_to_pcm_samples(vo_path, "output/_vo.wav")
        n = min(len(vo_samples), total_samples)
        for i in range(n):
            mix_buf[i] += vo_samples[i]
        print(f"Loaded voiceover.mp3 ({n // CHANNELS / SAMPLE_RATE:.2f}s)")
    except Exception as e:
        print(f"WARNING: Could not decode public/voiceover.mp3 ({e}); continuing with SFX/silent bed.")
else:
    print("No public/voiceover.mp3 found — mixing SFX/silent bed.")

with open("public/sfx_manifest.json") as f:
    cues = json.load(f)

sfx_cache = {}
sfx_count = 0
for cue in cues:
    p = os.path.join("public", cue["file"])
    if not (os.path.exists(p) and os.path.getsize(p) > 0):
        continue
    if p not in sfx_cache:
        wav_tmp = f"output/_sfx_{len(sfx_cache)}.wav"
        sfx_cache[p] = decode_to_pcm_samples(p, wav_tmp)
    sfx_samples = sfx_cache[p]
    start_sample = int(round(ts_to_sec(cue["time"]) * SAMPLE_RATE)) * CHANNELS
    if start_sample >= total_samples:
        continue
    n = min(len(sfx_samples), total_samples - start_sample)
    for i in range(n):
        mix_buf[start_sample + i] += int(sfx_samples[i] * 0.35)
    sfx_count += 1

print(f"Mixed {sfx_count} SFX cues into {video_dur:.2f}s master PCM buffer.")

# Clamp to int16 and write output/_master_audio.wav
out_samples = array.array("h", (max(-32767, min(32767, v)) for v in mix_buf))
with wave.open("output/_master_audio.wav", "wb") as wf:
    wf.setnchannels(CHANNELS)
    wf.setsampwidth(2)
    wf.setframerate(SAMPLE_RATE)
    wf.writeframes(out_samples.tobytes())

subprocess.run([
    "ffmpeg", "-y",
    "-i", "output/video_only_4k.mp4",
    "-i", "output/_master_audio.wav",
    "-map", "0:v:0", "-map", "1:a:0",
    "-c:v", "copy", "-c:a", "aac", "-b:a", "320k",
    "-shortest", "-movflags", "+faststart",
    "output/final_4k.mp4"
], check=True)
PYEOF

# Clean up temp wavs
rm -f output/_vo.wav output/_sfx_*.wav output/_master_audio.wav

# 4. Generate mobile-friendly 360p preview for phone review
ffmpeg -y -i output/final_4k.mp4 \
  -vf "scale=640:360:flags=lanczos,unsharp=3:3:0.35:3:3:0.0" \
  -c:v libx264 -preset slow -crf 15 -profile:v high -pix_fmt yuv420p \
  -c:a aac -b:a 160k -movflags +faststart \
  output/preview_360p.mp4

ls -lh output/final_4k.mp4 output/preview_360p.mp4
