#!/usr/bin/env python3
"""Render front / side / top orthographic views from views.mjs output.

Usage: python3 -I tools/assets/views.py tris.json out.png [label]
Front looks at the model's +Z side (what the player sees when the model faces
them). Side looks from +X (the model's left). Top: +Z points down the image.
A small 1 m scale bar is drawn in each view.
"""
import json
import sys

from PIL import Image, ImageDraw

tris = json.load(open(sys.argv[1]))
label = sys.argv[3] if len(sys.argv) > 3 else ""
S = 300
views = {
    # name: (u axis, v axis (up), depth axis, depth sign: larger = nearer)
    "front (+Z)": (0, 1, 2, 1, 1),
    "side (+X)": (2, 1, 0, 1, -1),
    "top (+Z down)": (0, 2, 1, 1, 1),
}
xs = [p[i] for t in tris for p in t[:3] for i in range(3)]
lo = [min(p[i] for t in tris for p in t[:3]) for i in range(3)]
hi = [max(p[i] for t in tris for p in t[:3]) for i in range(3)]
span = max(h - l for h, l in zip(hi, lo)) or 1
scale = (S - 30) / span

img = Image.new("RGB", (S * 3, S + 20), "white")
d = ImageDraw.Draw(img)
for k, (name, (u, w, dep, dsign, usign)) in enumerate(views.items()):
    ox = k * S
    cu = (lo[u] + hi[u]) / 2
    cw = (lo[w] + hi[w]) / 2
    order = sorted(tris, key=lambda t: dsign * sum(p[dep] for p in t[:3]))
    for t in order:
        pts = []
        for p in t[:3]:
            x = ox + S / 2 + usign * (p[u] - cu) * scale
            y = S / 2 + 10 - (p[w] - cw) * scale if name != "top (+Z down)" else S / 2 + 10 + (p[w] - cw) * scale
            pts.append((x, y))
        d.polygon(pts, fill=tuple(t[3]))
    d.text((ox + 4, 2), name, fill="black")
    d.line((ox + 8, S + 12, ox + 8 + scale, S + 12), fill="red", width=3)
    d.text((ox + 12 + scale, S + 6), "1 m", fill="red")
d.text((S * 3 - 160, 2), label, fill="black")
img.save(sys.argv[2])
