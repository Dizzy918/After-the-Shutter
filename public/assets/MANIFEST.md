# Asset manifest

What is in `public/assets/`, at a glance. Status: `ready`, `placeholder`, `missing`.

## Models — read this first

- **All models are meshopt-compressed.** Load with `new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)` (`three/examples/jsm/libs/meshopt_decoder.module.js`), or they fail to load.
- Units are metres, Y up, every model **faces +Z**, origin at the feet / base centre (checked in three.js with the `idle` pose).
- **All humans share one rig** (Quaternius `HumanArmature`) and the same clip names, so one animation controller works for every human file. The scale sits on the root node (named after the file), so leave the root's scale alone or multiply it (for example ×0.75 for Alfie the paperboy).
- Recolour by **material name** (each material is a flat colour, no textures): clone the material per NPC, then set `.color`.
- Human clips: `idle`, `walk`, `run`, `interact`, `cheer`, `sit`, `stand`, `jump`.
  - `interact` is the pack's **punch** clip (a quick forward arm jab). It works as a push or grab. Play it fast, or with low weight, if it looks too aggressive.
  - `cheer` is **clapping**. `sit` is an 8 s sit-down-and-stay loop; `stand` gets up from sitting.
  - **Missing:** `dance`, `point`/`wave`. For dance, loop `cheer` and bob the root on Y. For pointing, rotate the right upper-arm bone (`UpperArm.R` or similar) in code.

| File | What it is | Size | Tris | Animations / length | Status | Notes for the builder |
|---|---|---|---|---|---|---|
| models/human.glb | Man, long-sleeve shirt + trousers (Quaternius) | 118 KB | 2.0k | idle 4.2 s, walk 1.0, run 0.9, interact 0.9, cheer 1.7, sit 8.3, stand 0.8, jump 1.0 | ready | 1.75 m. Recolour `Shirt`, `Pants`, `Skin`, `Hair` (also `Eyes`). Default for dockers, constables, traveller, Alfie (scale 0.75) |
| models/human_suit.glb | Man in suit with tie (same rig) | 128 KB | 2.1k | same as human.glb | ready | 1.75 m. Materials `Shirt` (jacket), `Pants`, `Details` (white shirt front), `TieTexture` (tie), `Skin`, `Hair`, `Eyes`. For Pemberton, Marlowe, Hartigan, Whitlock |
| models/human_female.glb | Woman in a dress (same rig) | 116 KB | 1.8k | same clips (`Female_*` renamed) | ready | 1.69 m. Recolour `Dress`, `Shoes`, `Skin`, `Hair`, `Eyes`. For Mrs Doyle and 1926 women |
| models/human_female_casual.glb | Woman, T-shirt + trousers (same rig) | 133 KB | 2.8k | same clips | ready | 1.68 m. Recolour `Shirt`, `Pants`, `Shoes`, `Socks`, `Hair`, `HairBase`, `Skin`. For present-day NPCs |
| models/horse.glb | Horse (Quaternius) | 172 KB | 2.2k | idle 3.3 s, walk 1.2, gallop 0.6, jump 1.5, eat 6.0, kick 1.0 | ready | 2.44 m long, 2.07 m to the ear tips (shoulder ≈ 1.6 m). Materials `Main`, `Main_Dark`, `Main_Light`, `Hair` (mane), `Muzzle`, `Hooves`, `Eye_Black`, `Eye_White`. Already brown with a dark mane. **No `rear`**: use `jump` (gallop-jump) or `kick` (hind-leg kick) |
| models/dog.glb | Dog, Shiba Inu (Quaternius) | 152 KB | 2.0k | idle 3.3 s, idle_low 4.0, walk 1.0, run 0.5, bark 1.3, jump 0.9, eat 2.5 | ready | 0.87 m long, 0.65 m to the ear tips. For "scruffy brown", recolour `Main` to brown and `Main_Light` to tan. `bark` is the pack's attack lunge; play it with the bark SFX. **No `sleep`**: use `idle_low`, or lie flat via rotation |
| textures/cobbles_wet_1926.jpg | T1 wet granite cobbles (1926 street) | 135 KB | — | — | ready | 1024², seamless |
| textures/brick_soot_1926.jpg | T2 soot-stained London stock brick | 176 KB | — | — | ready | 1024², seamless |
| textures/brick_red_1926.jpg | T3 weathered red brick (pub) | 131 KB | — | — | ready | 1024², seamless |
| textures/timber_dock.jpg | T4 dark dock planks with nails | 121 KB | — | — | ready | 1024², seamless; planks run along U |
| textures/granite_quay.jpg | T5 granite quay blocks | 150 KB | — | — | ready | 1024², seamless |
| textures/crate_wood.jpg | T6 pale crate planks with stencil | 122 KB | — | — | ready | 1024², seamless; "this way up" arrows stencil repeats once per tile |
| textures/paving_modern.jpg | T7 sandstone/grey paving grid | 63 KB | — | — | ready | 1024², seamless; 4×4 slabs per tile |
| textures/glass_facade.jpg | T8 glass curtain wall | 119 KB | — | — | ready | 1024², seamless; a teal row once per tile reads as a floor band, so align one tile repeat to one storey |
| textures/brick_clean_modern.jpg | T9 cleaned yellow stock brick | 134 KB | — | — | ready | 1024², seamless |
| textures/water_thames.jpg | T10 murky river water | 44 KB | — | — | ready | 1024², seamless; scroll UVs for motion |
| textures/plaque_brass_blank.jpg | T11 blank brass plaque | 96 KB | — | — | ready | 1024²; has a bevelled border with screw heads at the corners, so use it once per plaque (don't repeat) |
