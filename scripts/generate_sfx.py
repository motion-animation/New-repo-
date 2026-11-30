#!/usr/bin/env python3
"""
Generates clean, restrained, documentary-grade SFX (.mp3) into public/sfx/
using FFmpeg synthesis + studio filtering (reverb, bandpass sweeps, soft envelopes).
Runs automatically inside GitHub Actions — zero manual SFX sourcing needed.
"""
import os
import subprocess

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "public", "sfx")
os.makedirs(OUT_DIR, exist_ok=True)


def run_ff(filter_complex: str, duration: float, out_name: str, extra_inputs=None):
    out_path = os.path.join(OUT_DIR, out_name)
    cmd = ["ffmpeg", "-y"]
    if extra_inputs:
        for inp in extra_inputs:
            cmd.extend(inp)
    cmd.extend([
        "-filter_complex", filter_complex,
        "-t", f"{duration:.2f}",
        "-c:a", "libmp3lame", "-b:a", "192k", "-ar", "48000",
        out_path,
    ])
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def main():
    # 1. Soft airy whooshes (filtered pink noise with smooth fade & stereo echo)
    run_ff(
        "anoisesrc=color=pink:r=48000:d=0.85,lowpass=f=1100,highpass=f=180,"
        "afade=t=in:st=0:d=0.28,afade=t=out:st=0.35:d=0.50,"
        "aecho=0.8:0.7:35:0.25,volume=0.55",
        0.85, "whoosh_01.mp3"
    )
    run_ff(
        "anoisesrc=color=pink:r=48000:d=0.75,lowpass=f=1600,highpass=f=240,"
        "afade=t=in:st=0:d=0.20,afade=t=out:st=0.30:d=0.45,"
        "aecho=0.8:0.7:28:0.22,volume=0.50",
        0.75, "whoosh_02.mp3"
    )

    # 2. Warm glass harmonic chimes (layered fifth + octave with soft attack & reverb tail)
    run_ff(
        "sine=frequency=523.25:r=48000:d=1.4[a];"
        "sine=frequency=783.99:r=48000:d=1.4[b];"
        "sine=frequency=1046.50:r=48000:d=1.4[c];"
        "[a][b][c]amix=inputs=3:weights=0.5 0.35 0.2,"
        "lowpass=f=2600,afade=t=in:st=0:d=0.025,afade=t=out:st=0.12:d=1.25,"
        "aecho=0.8:0.85:60|110:0.35|0.22,volume=0.45",
        1.4, "chime_01.mp3"
    )
    run_ff(
        "sine=frequency=587.33:r=48000:d=1.3[a];"
        "sine=frequency=880.00:r=48000:d=1.3[b];"
        "sine=frequency=1174.66:r=48000:d=1.3[c];"
        "[a][b][c]amix=inputs=3:weights=0.5 0.35 0.2,"
        "lowpass=f=2800,afade=t=in:st=0:d=0.02,afade=t=out:st=0.10:d=1.18,"
        "aecho=0.8:0.85:55|95:0.32|0.20,volume=0.42",
        1.3, "chime_02.mp3"
    )

    # 3. Tactile precision UI click (short damped transient)
    run_ff(
        "sine=frequency=1350:r=48000:d=0.08[t];"
        "anoisesrc=color=white:r=48000:d=0.05,highpass=f=2200,lowpass=f=5500[n];"
        "[t][n]amix=inputs=2:weights=0.6 0.4,"
        "afade=t=in:st=0:d=0.004,afade=t=out:st=0.01:d=0.07,volume=0.40",
        0.12, "click_01.mp3"
    )

    # 4. Crisp sub-bass impact (lock snap / breach beat)
    run_ff(
        "sine=frequency=68:r=48000:d=0.9[sub];"
        "anoisesrc=color=brown:r=48000:d=0.35,lowpass=f=650[thud];"
        "[sub][thud]amix=inputs=2:weights=0.75 0.5,"
        "afade=t=in:st=0:d=0.006,afade=t=out:st=0.06:d=0.80,"
        "aecho=0.8:0.6:45:0.22,volume=0.65",
        0.9, "impact_01.mp3"
    )

    # 5. Subtle digital glitch burst (Black Hat beat)
    run_ff(
        "anoisesrc=color=white:r=48000:d=0.45,bandpass=f=1800:width_type=h:w=900,"
        "tremolo=f=28:d=0.85,afade=t=in:st=0:d=0.02,afade=t=out:st=0.15:d=0.30,volume=0.35",
        0.45, "glitch_01.mp3"
    )

    # 6. Smooth cinematic riser
    run_ff(
        "anoisesrc=color=pink:r=48000:d=2.2,lowpass=f=900,highpass=f=120,"
        "afade=t=in:st=0:d=1.7,afade=t=out:st=1.8:d=0.4,"
        "aecho=0.8:0.8:70:0.3,volume=0.45",
        2.2, "riser_01.mp3"
    )

    # 7. Warm calm ambient documentary pads
    run_ff(
        "sine=frequency=110:r=48000:d=5.0[a];"
        "sine=frequency=164.81:r=48000:d=5.0[b];"
        "sine=frequency=220:r=48000:d=5.0[c];"
        "[a][b][c]amix=inputs=3:weights=0.5 0.3 0.2,lowpass=f=500,"
        "afade=t=in:st=0:d=1.2,afade=t=out:st=3.6:d=1.4,volume=0.22",
        5.0, "ambient_hum_01.mp3"
    )
    run_ff(
        "sine=frequency=98:r=48000:d=6.0[a];"
        "sine=frequency=146.83:r=48000:d=6.0[b];"
        "sine=frequency=196:r=48000:d=6.0[c];"
        "[a][b][c]amix=inputs=3:weights=0.5 0.3 0.2,lowpass=f=450,"
        "afade=t=in:st=0:d=1.4,afade=t=out:st=4.4:d=1.6,volume=0.22",
        6.0, "ambient_hum_02.mp3"
    )

    print("Generated 10 studio-filtered SFX files in", OUT_DIR)


if __name__ == "__main__":
    main()
