# Asset tools

Helpers for preparing files in `public/assets/`. Not part of the game build.

```bash
cd tools/assets && npm install && cd ../..   # once
```

- `tile_preview.py OUT_DIR tex.jpg ...`: makes 2×2 tiled previews and a seam score (Python + Pillow).
- `measure.mjs file.glb [eyeMaterialRegex] [clipRegex]`: world size, feet height, facing, clips, materials and triangle count, as three.js loads the file.
- `process_model.mjs models.json <name>`: keeps and renames clips and applies a uniform scale on a new root node, writing `<out>.raw.glb`. Sources live in `incoming/models/` (not committed; download URLs are in the licence log, docs/ASSETS.md §6).
- `models.json`: per-model source, scale and clip mapping.

Compress after processing (keep materials separate for recolouring):

```bash
npx @gltf-transform/cli optimize incoming/build/NAME.raw.glb public/assets/models/NAME.glb \
  --compress meshopt --texture-compress webp --texture-size 1024 \
  --palette false --simplify false --flatten false
```
