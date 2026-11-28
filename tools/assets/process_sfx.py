#!/usr/bin/env python3
"""Build game sound effects from source files with ffmpeg.

Usage: python3 -I tools/assets/process_sfx.py sfx.json [name ...]

sfx.json maps output name -> spec:
  { "out": "public/assets/audio/sfx/pickup.mp3",
    "src": "path.ogg" | ["a.ogg", "b.ogg", ...],   # several sources are mixed
    "delays_ms": [0, 40, 90],                        # optional, one per source
    "af": "afade=t=out:st=1:d=1",                    # optional extra filter (after mix)
    "stereo": false,                                  # music/stings keep 2 channels
    "target": -3.0,                                   # optional peak target before MP3 encoding (lower it for sharp transients)
    "lufs": -18,                                      # music/ambience: normalise integrated loudness instead of peak
    "trim": true }                                    # false for seamless loops (no silence trimming)
Every result: silence trimmed at both ends (-50 dB, 20 ms kept), peak -3 dBFS,
44.1 kHz MP3 (mono 112 kbps, or stereo 128 kbps).
"""
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

TRIM = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02"


def run(args):
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"ffmpeg failed: {' '.join(args)}\n{r.stderr[-800:]}")
    return r.stderr


def peak(path):
    m = re.search(r"max_volume: (-?[\d.]+) dB", run(["ffmpeg", "-v", "info", "-i", str(path), "-af", "volumedetect", "-f", "null", "-"]))
    return float(m.group(1))


def build(name, spec):
    srcs = spec["src"] if isinstance(spec["src"], list) else [spec["src"]]
    delays = spec.get("delays_ms", [0] * len(srcs))
    ch = 2 if spec.get("stereo") else 1
    inputs, chains = [], []
    for i, (s, d) in enumerate(zip(srcs, delays)):
        inputs += ["-i", s]
        chains.append(f"[{i}:a]aresample=44100,aformat=channel_layouts={'stereo' if ch == 2 else 'mono'},adelay={d}:all=1[s{i}]")
    mix = "".join(f"[s{i}]" for i in range(len(srcs)))
    graph = ";".join(chains) + f";{mix}amix=inputs={len(srcs)}:normalize=0[m]"
    trim = [TRIM, "areverse", TRIM, "areverse"] if spec.get("trim", True) else []   # loops: keep exact length
    post = ",".join(x for x in [spec.get("af"), *trim] if x) or "anull"
    graph += f";[m]{post}[o]"
    with tempfile.TemporaryDirectory() as td:
        wav = Path(td) / "t.wav"
        run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", graph, "-map", "[o]", "-ac", str(ch), "-ar", "44100", str(wav)])
        if "lufs" in spec:   # music / ambience: integrated loudness instead of peak
            level = f"loudnorm=I={spec['lufs']}:TP=-1.5:LRA=11"
        else:
            level = f"volume={spec.get('target', -3.0) - peak(wav):.2f}dB"
        out = Path(spec["out"])
        out.parent.mkdir(parents=True, exist_ok=True)
        br = "128k" if ch == 2 else "112k"
        run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-af", level, "-ac", str(ch), "-ar", "44100", "-c:a", "libmp3lame", "-b:a", br, str(out)])
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)], capture_output=True, text=True).stdout)
    print(f"{name:22s} {dur:5.2f} s  peak {peak(out):5.1f} dB  {out.stat().st_size // 1024:3d} KB  <- {', '.join(Path(s).name for s in srcs)}")


def main():
    specs = json.load(open(sys.argv[1]))
    for name in sys.argv[2:] or specs:
        build(name, specs[name])


if __name__ == "__main__":
    main()
