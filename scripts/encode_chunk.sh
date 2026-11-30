#!/usr/bin/env bash
set -euo pipefail

CHUNK_ID="${1:-${CHUNK_ID:-01}}"
FPS="${FPS:-30}"
FRAMES_DIR="frames/chunk_${CHUNK_ID}"
OUT_DIR="chunks"
mkdir -p "${OUT_DIR}"

if [ ! -d "${FRAMES_DIR}" ]; then
  echo "ERROR: Frames directory ${FRAMES_DIR} not found" >&2
  exit 1
fi

ffmpeg -y \
  -framerate "${FPS}" \
  -start_number 0 \
  -i "${FRAMES_DIR}/frame_%06d.jpg" \
  -c:v libx264 \
  -preset medium \
  -crf 14 \
  -pix_fmt yuv420p \
  -movflags +faststart \
  "${OUT_DIR}/chunk_${CHUNK_ID}.mp4"

echo "Encoded ${OUT_DIR}/chunk_${CHUNK_ID}.mp4"
