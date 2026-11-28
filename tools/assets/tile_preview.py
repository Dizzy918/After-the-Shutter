#!/usr/bin/env python3
"""Make a 2x2 tiled preview of each texture and score its wrap seams.

Usage: python3 -I tools/assets/tile_preview.py OUT_DIR tex1.jpg [tex2.jpg ...]

Writes OUT_DIR/<name>_tile.jpg (2x2 tile at half size, so 1024x1024 for a
1024 texture) and prints a seam score per axis: the mean colour jump across
the wrap edge divided by the mean jump between neighbouring interior
rows/columns. ~1.0 = invisible seam; above ~1.8 is worth a look.
"""
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageStat


def mean_diff(a, b):
    return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3


def seam_scores(img):
    w, h = img.size
    col = lambda x: img.crop((x, 0, x + 1, h))
    row = lambda y: img.crop((0, y, w, y + 1))
    step = max(1, w // 64)
    interior_x = sum(mean_diff(col(x), col(x + 1)) for x in range(0, w - 1, step)) / len(range(0, w - 1, step))
    interior_y = sum(mean_diff(row(y), row(y + 1)) for y in range(0, h - 1, step)) / len(range(0, h - 1, step))
    seam_x = mean_diff(col(w - 1), col(0))
    seam_y = mean_diff(row(h - 1), row(0))
    return seam_x / max(interior_x, 1e-6), seam_y / max(interior_y, 1e-6)


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    for p in map(Path, sys.argv[2:]):
        img = Image.open(p).convert("RGB")
        w, h = img.size
        tile = Image.new("RGB", (w * 2, h * 2))
        for dx in (0, w):
            for dy in (0, h):
                tile.paste(img, (dx, dy))
        tile.resize((w, h), Image.LANCZOS).save(out / f"{p.stem}_tile.jpg", quality=85)
        sx, sy = seam_scores(img)
        flag = "  <-- check" if max(sx, sy) > 1.8 else ""
        print(f"{p.name:28s} seam x {sx:4.2f}  y {sy:4.2f}{flag}")


if __name__ == "__main__":
    main()
