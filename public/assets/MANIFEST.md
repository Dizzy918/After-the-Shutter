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

## Fonts — @font-face

```css
@font-face { font-family: 'Playfair Display'; src: url('./assets/fonts/PlayfairDisplay-latin.woff2') format('woff2'); font-weight: 400 900; font-style: normal; font-display: swap; }
@font-face { font-family: 'Playfair Display'; src: url('./assets/fonts/PlayfairDisplay-Italic-latin.woff2') format('woff2'); font-weight: 400 900; font-style: italic; font-display: swap; }
@font-face { font-family: 'Inter'; src: url('./assets/fonts/Inter-latin.woff2') format('woff2'); font-weight: 400 700; font-style: normal; font-display: swap; }
```

The paths are relative to `index.html`. From `src/ui/styles.css`, Vite resolves `/assets/...` too, but `./assets/...` matches `assetUrl()`. Keep the `OFL-*.txt` files next to the fonts (licence requirement).

## Item models — how to switch them on (builder)

`ball`, `whistle`, `key`, `gin_bottle`, `notes`, `camera_tripod` are in the repo but **not loaded yet**. Add them to `MODEL_NAMES` in `src/core/models.js`, then use `modelGeometry(name)` (or `fittedGeometry`) in `makeItemMesh` (`src/gameplay/itemModels.js`; item id `gin` → file `gin_bottle`) and in `buildTripod` (`src/world/pastProps.js`). Keep the current shapes as the fallback when `hasModel()` is false. All have the origin at the base, face +Z, use metres and flat-colour materials named as listed below.

Not modelled on purpose: the 1926 crane (built from layout coordinates; the jib must end at `CRANE.hookOver` and match its colliders), the booth (ASSETS.md says build in code), the bollard (only modern road bollards exist).

## Sound: what is still missing

Every sound the code plays is now in the repo. Not added on purpose: `amb_1926_loop`, `amb_present_loop` (the code generates ambience) and `music_title` (the code falls back to `music_1926_loop`).

| File | What it is | Size | Tris | Animations / length (images: pixel size) | Status | Notes for the builder |
|---|---|---|---|---|---|---|
| models/human.glb | Man, long-sleeve shirt + trousers (Quaternius) | 118 KB | 2.0k | idle 4.2 s, walk 1.0, run 0.9, interact 0.9, cheer 1.7, sit 8.3, stand 0.8, jump 1.0 | ready | 1.75 m. Recolour `Shirt`, `Pants`, `Skin`, `Hair` (also `Eyes`). Default for dockers, constables, traveller, Alfie (scale 0.75) |
| models/human_suit.glb | Man in suit with tie (same rig) | 128 KB | 2.1k | same as human.glb | ready | 1.75 m. Materials `Shirt` (jacket), `Pants`, `Details` (white shirt front), `TieTexture` (tie), `Skin`, `Hair`, `Eyes`. For Pemberton, Marlowe, Hartigan, Whitlock |
| models/human_female.glb | Woman in a dress (same rig) | 116 KB | 1.8k | same clips (`Female_*` renamed) | ready | 1.69 m. Recolour `Dress`, `Shoes`, `Skin`, `Hair`, `Eyes`. For Mrs Doyle and 1926 women |
| models/human_female_casual.glb | Woman, T-shirt + trousers (same rig) | 133 KB | 2.8k | same clips | ready | 1.68 m. Recolour `Shirt`, `Pants`, `Shoes`, `Socks`, `Hair`, `HairBase`, `Skin`. For present-day NPCs |
| models/horse.glb | Horse (Quaternius) | 172 KB | 2.2k | idle 3.3 s, walk 1.2, gallop 0.6, jump 1.5, eat 6.0, kick 1.0 | ready | 2.44 m long, 2.07 m to the ear tips (shoulder ≈ 1.6 m). Materials `Main`, `Main_Dark`, `Main_Light`, `Hair` (mane), `Muzzle`, `Hooves`, `Eye_Black`, `Eye_White`. Already brown with a dark mane. **No `rear`**: use `jump` (gallop-jump) or `kick` (hind-leg kick) |
| models/dog.glb | Dog, Shiba Inu (Quaternius) | 152 KB | 2.0k | idle 3.3 s, idle_low 4.0, walk 1.0, run 0.5, bark 1.3, jump 0.9, eat 2.5 | ready | 0.87 m long, 0.65 m to the ear tips. For "scruffy brown", recolour `Main` to brown and `Main_Light` to tan. `bark` is the pack's attack lunge; play it with the bark SFX. **No `sleep`**: use `idle_low`, or lie flat via rotation |
| models/crate.glb | Dock crate, dark slats (Quaternius) | 11 KB | 784 | — | ready | 1.0 m cube. Instance it. Materials `Wood`, `DarkWood` |
| models/crate_small.glb | Small crate (Quaternius) | 12 KB | 732 | — | ready | 0.5 m cube, physics prop (box collider 0.5³) |
| models/barrel.glb | Wooden barrel with iron hoops (Quaternius) | 17 KB | 1.3k | — | ready | 0.9 m tall, Ø 0.7 m; physics prop (cylinder r 0.35) |
| models/sacks.glb | Pile of three sacks (Quaternius) | 7 KB | 912 | — | ready | 1.4 × 0.55 × 1.2 m |
| models/cart.glb | Flatbed wooden wagon, 4 wheels (CC-BY) | 15 KB | 3.4k | — | ready | 3.0 m long along Z, 2.1 m wide, 0.8 m tall. No shafts, so the horse is placed in front. Use for the horse cart and the barricade |
| models/cart_market.glb | Hand cart with striped awning (Quaternius) | 30 KB | 2.7k | — | ready | 2.8 m long, 2.4 m tall; wheel end at +Z, handles at −Z. For the photographer's cart. Recolour awning via `Red` / `Beige` |
| models/barge.glb | Open wooden boat scaled up to a lighter (Quaternius) | 6 KB | 224 | — | ready | 10 m long, 5.2 m wide, 2.2 m tall; bow at +Z. It is a scaled-up rowboat; sink it ~1 m into the water. Swap for a code hull if it looks wrong |
| models/lorry_1920s.glb | Vintage box lorry (CC-BY, Don Carson) | 80 KB | 4.9k | — | ready | 5.0 m long, 2.3 m wide, 3.0 m tall; front at +Z. Single rigid mesh. It has a **box body**, not a flatbed (no flatbed 1920s lorry found); bright colours, so tint the `mat*` materials darker for 1926 |
| models/gas_lamp.glb | Victorian street lamp post (CC-BY, Poly by Google) | 10 KB | 2.5k | — | ready | 3.6 m tall. Put the point light at ~y 3.3. Instance it |
| models/ball.glb | Football (Zsky, CC-BY 3.0) | 4 KB | 116 | — | ready | 0.24 m across. Brown leather recolour of a football (`Leather`, `LeatherDark`) |
| models/whistle.glb | Whistle (Rendercore, CC-BY 3.0) | 7 KB | 970 | — | ready | 0.14 m long, lies along X. Brass (`Brass`) |
| models/key.glb | Key (Quaternius, CC0 1.0) | 6 KB | 284 | — | ready | 0.18 m long, lies flat along Z. Rusty iron (`Iron`) |
| models/gin_bottle.glb | Bottle (Quaternius, CC0 1.0) | 7 KB | 220 | — | ready | 0.33 m tall. `Glass` (pale green), `Label` (paper), `Cork` |
| models/notes.glb | Small Stack of Paper (Jarlan Perez, CC-BY 3.0) | 5 KB | 244 | — | ready | 0.30 × 0.25 m, 4 cm tall stack of typed pages (`Paper`, `Ink`) |
| models/camera_tripod.glb | Movie / film camera on tripod (Franziska Haaf, CC-BY 3.0) | 34 KB | 3510 | — | ready | 1.45 m tall; lens faces +Z at ≈1.3 m (= `CAMERA_TRIPOD` lensY − baseY). Hand-cranked film camera with reels: `Wood` body, `Brass` lens, `Black` hood, `Timber` legs. Keep the code `lens` Object3D for the photo |
| models/bollard.glb | Mooring bollard | — | — | — | missing | Build in code (squat iron cylinder + cap), as ASSETS.md allows; only modern road bollards found |
| models/container.glb | Red shipping container (Quaternius) | 14 KB | — | — | ready | 6.06 × 2.76 × 2.72 m; long along X. One atlas texture (WebP, `EXT_texture_webp`) |
| models/modern_crane.glb | Yellow tower crane (CC-BY, J-Toastie) | 85 KB | 9.9k | — | ready | 35 m tall, jib 50 m along Z. Background only |
| models/bench.glb | Wooden park bench (Quaternius) | 6 KB | 376 | — | ready | 1.6 m long; seat faces +Z |
| models/cafe_table.glb | Round pedestal table (Quaternius) | 7 KB | 744 | — | ready | 0.75 m tall, Ø 1.2 m. Recolour `Wood` (e.g. white or green for a café) |
| models/cafe_chair.glb | Wooden chair (Quaternius) | 4 KB | 216 | — | ready | 0.9 m tall; faces +Z. Place 2–4 around each table |
| models/bike.glb | Orange road bicycle (CC-BY, jeremy) | 30 KB | 2.5k | — | ready | 1.75 m long; front at +Z. Lean it ~10° or put it against a wall |
| models/tree_planter.glb | Tree in a large pot (Kenney Nature Kit, two models combined) | 7 KB | 182 | — | ready | 4.3 m tall, pot ≈ 1.2 m wide. Materials `leafsGreen`, `woodBark`, `wood` |
| images/title_art.jpg | I1 title art: foggy wharf at dusk, traveller in goggles, press camera | 334 KB | — | — | ready | 2048×1158 (16:9). Sky in the upper third is empty for the logo. No text |
| images/ending_card_bg.jpg | I5 dark art-deco card with brass border | 44 KB | — | — | ready | 1024×579. **JPG, not the `.png` in ASSETS.md §3** (no transparency needed). Use as a CSS background (`background-size: cover`) |
| images/gallery_slot_locked.jpg | I6 fogged photo frame with a "?" silhouette | 128 KB | — | — | ready | 768×1029 (3:4). **JPG, not `.png`**. It's a full scene (frame on a crate), so crop with `object-fit: cover` |
| images/skyline_present.png | I11 modern glass towers strip | 578 KB | — | — | ready | 1024×377, transparent, margins cropped. Ground line at the bottom edge |
| images/skyline_1926.png | I12 1926 warehouses, chimneys, St Paul's-like dome in fog | 437 KB | — | — | ready | 1024×409, transparent, margins cropped. Smoke at the top left is semi-transparent |
| images/icon_ball.png | I25 leather ball icon | 88 KB | — | — | ready | 256², transparent; name matches `iconPath(itemId)` |
| images/icon_notes.png | I25 handwritten notes icon | 86 KB | — | — | ready | 256², transparent (the scribbles are illegible on purpose) |
| images/icon_whistle.png | I25 brass whistle on a chain | 72 KB | — | — | ready | 256², transparent |
| images/icon_key.png | I25 iron warehouse key | 34 KB | — | — | ready | 256², transparent |
| images/icon_gin.png | I25 gin bottle, blank label | 47 KB | — | — | ready | 256², transparent |
| images/icon_coin.png | I25 old penny (Britannia) | 99 KB | — | — | ready | 256², transparent |
| images/logo.png | I2 game logo, option 2: small "AFTER THE" with art-deco rules over large "SHUTTER", iris emblem on the left | 110 KB | — | 2048×584 | ready | Transparent, margins cropped. Spelling checked. Designed for dark backgrounds (cream with amber outline); place it in the empty sky of title_art.jpg. At small sizes the iris next to the S can read like an "o"; use logo_alt.png if that bothers anyone |
| images/logo_alt.png | I2 game logo, option 1: one line "AFTER THE SHUTTER" with the iris emblem above | 66 KB | — | 2048×576 | ready | Transparent, margins cropped. Spelling checked. Backup / small-size version |
| images/photo_frame.png | I3 newspaper clipping frame, masthead "THE EVENING LANTERN — 7 MAY 1926" | 202 KB | — | 1024×755 | ready | Transparent outside the paper **and in the photo window**: x 185–838, y 136–595 px (fractions 0.181, 0.180 to 0.818, 0.788). Draw the 1926 photo under it. The filler column text has small typos (procced, Meanwhle, Arragnements, breese), barely legible at game size |
| images/wanted_card.png | I4 1926 WANTED poster | 164 KB | — | 763×1024 | ready | Transparent outside the paper. Empty mugshot box in the middle |
| images/sign_drowned_anchor.png | I7 hanging pub sign "THE DROWNED ANCHOR" | 324 KB | — | 999×1024 | ready | Transparent; includes the iron bracket and chains at the top |
| images/sign_marlowe_1926.png | I8 painted wall sign on brick | 390 KB | — | 1024×439 | ready | Opaque; brick background, so put it straight on a wall |
| images/sign_the_anchor_modern.png | I9 "THE ANCHOR" gastropub | 164 KB | — | 1024×439 | ready | Opaque. **A whole shopfront**, not just the fascia: the sign is the top ~30%. Crop UVs (v 0.70–0.95) for a fascia-only plane |
| images/sign_marlowe_wharf.png | I10 "MARLOWE WHARF — Riverside Living" | 176 KB | — | 1024×439 | ready | Opaque. **A whole building**; the slate sign is the bottom ~20% (v 0.03–0.22) |
| images/poster_mystery_man.png | I13 museum exhibition poster | 277 KB | — | 680×1024 | ready | Opaque, 2:3 |
| images/sign_hartigan.png | I14 "HARTIGAN" logo on black | 239 KB | — | 1024×439 | ready | Opaque |
| images/sign_dockers_gin.png | I15 Dockers' Gin distillery front | 218 KB | — | 1024×439 | ready | Opaque (stray alpha removed). A whole building front; the sign is the centre |
| images/label_dockers_gin.png | I16 gin bottle with label | 310 KB | — | 764×1024 | ready | Opaque, white background. **A whole bottle**, not a flat label; the label area is roughly the middle 70% |
| images/sign_horse_wharf.png | I17 street sign "HORSE WHARF E14" | 45 KB | — | 1024×439 | ready | Transparent rounded corners |
| images/banner_pemberton.png | I18 street banner "THE DOCKERS' PRIME MINISTER — 100 YEARS" | 233 KB | — | 680×1024 | ready | Opaque, 2:3. **A street scene**; the banner is the top ~45% |
| images/sign_open_247.png | I19 "OPEN 24/7" shopfront | 119 KB | — | 1024×439 | ready | Opaque, a whole shopfront |
| images/billboard_no_weekend.png | I20 billboard MON–FRI then MON | 152 KB | — | 1024×439 | ready | Opaque; billboard with its frame and background |
| images/speech_words.png | I21 carved stone "WE ARE THE TIDE, AND THE TIDE COMES BACK" | 171 KB | — | 566×1024 | ready | Transparent (already had real alpha). 9:16, not 1:4: stretch or place as is |
| images/sign_police_tea.png | I22 "POLICE TEA — FREE — The Hobbs Jig, Daily at 3pm" | 154 KB | — | 1024×439 | ready | Opaque (stray alpha removed) |
| images/mural_traveller.png | I23 street-art mural "WHO IS THE STRANGER?" | 225 KB | — | 1024×579 | ready | Opaque, 16:9; wall and pavement edges included |
| images/poster_stranger.png | I24 tourist poster "WHO IS THE STRANGER? — Limehouse, 1926" | 194 KB | — | 680×1024 | ready | Opaque, 2:3. Also has the Chinese characters 華埠 ("Chinatown") on a shop sign, correct but not in the spec |
| audio/voice/vo_alfie_headline.mp3 | Voice line (ASSETS.md §4.3) | 54 KB | — | 4.6 s | ready | Mono 96 kbps, peak −3 dBFS. Voice is a first guess; accent check pending |
| audio/voice/vo_alfie_strike_over.mp3 | Voice line (ASSETS.md §4.3) | 47 KB | — | 4.0 s | ready | Mono 96 kbps, peak −3 dBFS. Voice is a first guess; accent check pending |
| audio/voice/vo_doyle_gin.mp3 | Voice line (ASSETS.md §4.3) | 27 KB | — | 2.3 s | ready | Mono 96 kbps, peak −3 dBFS. Voice is a first guess; accent check pending |
| audio/voice/vo_hartigan_key.mp3 | Voice line (ASSETS.md §4.3) | 34 KB | — | 2.9 s | ready | Mono 96 kbps, peak −3 dBFS. Voice is a first guess; accent check pending |
| audio/voice/vo_hobbs_gin.mp3 | Voice line (ASSETS.md §4.3) | 54 KB | — | 4.6 s | ready | Mono 96 kbps, peak −3 dBFS. Voice is a first guess; accent check pending |
| audio/voice/vo_hobbs_oi.mp3 | Voice line (ASSETS.md §4.3) | 33 KB | — | 2.8 s | ready | Mono 96 kbps, peak −3 dBFS. Voice is a first guess; accent check pending |
| audio/voice/vo_kearney_improvise.mp3 | Voice line (ASSETS.md §4.3) | 47 KB | — | 4.0 s | ready | Mono 96 kbps, peak −3 dBFS. Voice is a first guess; accent check pending |
| audio/voice/vo_kearney_speech_1.mp3 | Voice line (ASSETS.md §4.3) | 56 KB | — | 4.7 s | ready | Mono 96 kbps, peak −3 dBFS. Voice is a first guess; accent check pending |
| audio/voice/vo_marlowe_tea.mp3 | Voice line (ASSETS.md §4.3) | 34 KB | — | 2.9 s | ready | Mono 96 kbps, peak −3 dBFS. Voice is a first guess; accent check pending |
| audio/voice/vo_pemberton_joins.mp3 | Voice line (ASSETS.md §4.3) | 38 KB | — | 3.3 s | ready | Mono 96 kbps, peak −3 dBFS. Voice is a first guess; accent check pending |
| audio/voice/vo_pemberton_no.mp3 | Voice line (ASSETS.md §4.3) | 39 KB | — | 3.3 s | ready | Mono 96 kbps, peak −3 dBFS. Voice is a first guess; accent check pending |
| audio/voice/vo_tom_lunch.mp3 | Voice line (ASSETS.md §4.3) | 39 KB | — | 3.3 s | ready | Mono 96 kbps, peak −3 dBFS. Voice is a first guess; accent check pending |
| audio/voice/vo_whitlock_countdown.mp3 | Voice line (ASSETS.md §4.3) | 49 KB | — | 4.1 s | ready | Mono 96 kbps, peak −3 dBFS. Voice is a first guess; accent check pending |
| audio/voice/vo_whitlock_holdstill.mp3 | Voice line (ASSETS.md §4.3) | 21 KB | — | 1.7 s | ready | Mono 96 kbps, peak −3 dBFS. Voice is a first guess; accent check pending |
| audio/sfx/footstep_cobble_1.mp3 | footstep_cobble_1 (footstep00) | 4 KB | — | 0.24 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/footstep_cobble_2.mp3 | footstep_cobble_2 (footstep01) | 4 KB | — | 0.25 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/footstep_cobble_3.mp3 | footstep_cobble_3 (footstep03) | 4 KB | — | 0.27 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/footstep_cobble_4.mp3 | footstep_cobble_4 (footstep07) | 3 KB | — | 0.21 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/footstep_paving_1.mp3 | footstep_paving_1 (footstep_concrete_000) | 2 KB | — | 0.10 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/footstep_paving_2.mp3 | footstep_paving_2 (footstep_concrete_001) | 2 KB | — | 0.10 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/footstep_paving_3.mp3 | footstep_paving_3 (footstep_concrete_002) | 2 KB | — | 0.11 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/footstep_paving_4.mp3 | footstep_paving_4 (footstep_concrete_003) | 2 KB | — | 0.11 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/ui_hover.mp3 | ui_hover (rollover6) | 2 KB | — | 0.15 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/ui_click.mp3 | ui_click (click2) | 1 KB | — | 0.05 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/ending_unlock.mp3 | ending_unlock (confirmation_002) | 8 KB | — | 0.53 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/pickup.mp3 | pickup (handleSmallLeather) | 3 KB | — | 0.18 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/drop.mp3 | drop (dropLeather) | 5 KB | — | 0.30 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/throw.mp3 | throw (cloth1) | 8 KB | — | 0.55 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/coin_clink.mp3 | coin_clink (handleCoins) | 10 KB | — | 0.73 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/bottle_clink.mp3 | bottle_clink (impactGlass_light_001) | 3 KB | — | 0.16 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/door_unlock.mp3 | door_unlock (metalLatch) | 3 KB | — | 0.20 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/door_creak_open.mp3 | door_creak_open (doorOpen_2) | 20 KB | — | 1.39 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/paper_rustle.mp3 | paper_rustle (bookFlip1) | 9 KB | — | 0.65 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/clock_tick.mp3 | clock_tick (tick_004) | 1 KB | — | 0.06 s | ready | Kenney CC0. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/shutter_click.mp3 | shutter_click (metalClick) | 5 KB | — | 0.35 s | ready | Mechanical metal click; a real camera shutter would be better. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/crate_smash.mp3 | crate_smash (impactWood_heavy_000, impactPlank_medium_000, impactWood_heavy_002) | 6 KB | — | 0.42 s | placeholder | Stand-in: 3 Kenney wood impacts layered; short (0.4 s). Mono 112 kbps, peak −3 dBFS |
| audio/sfx/flash_pop.mp3 | flash_pop (lowFrequency_explosion_001) | 10 KB | — | 0.66 s | placeholder | Stand-in: low-pass thump from a sci-fi explosion. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/travel_charge.mp3 | travel_charge (forceField_000, forceField_001, forceField_002) | 36 KB | — | 2.59 s | placeholder | Stand-in: sci-fi force-field hum swelling up over 2.6 s. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/travel_whoosh.mp3 | travel_whoosh (thrusterFire_000) | 30 KB | — | 2.15 s | placeholder | Stand-in: rocket-thruster whoosh, fades over 2 s. Mono 112 kbps, peak −3 dBFS |
| audio/music/sting_ending.mp3 | sting_ending (jingles_SAX07) | 44 KB | — | 2.75 s | placeholder | Stand-in: 1.7 s sax jingle + echo tail (spec wants 3–5 s). Stereo 128 kbps, peak −3 dBFS |
| fonts/PlayfairDisplay-latin.woff2 | Playfair Display, variable weight 400–900 (titles, captions) | 37 KB | — | — | ready | Latin subset only (English + common accents). See the @font-face snippet above |
| fonts/PlayfairDisplay-Italic-latin.woff2 | Playfair Display Italic, 400–900 | 37 KB | — | — | ready | Latin subset only (English + common accents). See the @font-face snippet above |
| fonts/Inter-latin.woff2 | Inter, variable weight 400–700 (HUD, numbers) | 47 KB | — | — | ready | Latin subset only (English + common accents). See the @font-face snippet above |
| audio/sfx/whistle_police.mp3 | whistle_police ("police whistle nearby good detail and echo India", kyles) | 35 KB | — | 2.5 s | ready | Modern pea-whistle blast with street echo. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/dog_bark.mp3 | dog_bark ("Single Dog Bark", kwahmah_02) | 3 KB | — | 0.2 s | ready | One short bark (0.2 s); play twice for a double bark. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/horse_whinny.mp3 | horse_whinny ("horse neigh shortened", shadoWisp) | 16 KB | — | 1.2 s | ready | CC0 from Freesound. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/splash_big.mp3 | splash_big ("Big Water Splash", qubodup) | 30 KB | — | 2.1 s | ready | CC0 from Freesound. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/crowd_cheer.mp3 | crowd_cheer ("Short Crowd Cheer", qubodup) | 100 KB | — | 7.3 s | ready | CC0 from Freesound. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/crowd_gasp.mp3 | crowd_gasp ("Crowd shock", (deleted Freesound user)) | 34 KB | — | 2.5 s | ready | CC0 from Freesound. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/crowd_scatter.mp3 | crowd_scatter ("Crowd shock" + "Running" layered, (deleted Freesound user), kasjura) | 53 KB | — | 3.8 s | placeholder | Stand-in: crowd 'shock' murmur + running feet layered. Mono 112 kbps, peak −3 dBFS |
| audio/music/music_1926_loop.mp3 | music_1926_loop ("Moil" (dark jazz), Ruskerdax) | 2781 KB | — | 178.0 s | ready | Dark slow jazz (Rhodes, sax, bass). Full track with soft 1.5 s fade at both ends; loops with a small dip. −18 LUFS. Stereo 128 kbps |
| audio/music/music_present_loop.mp3 | music_present_loop ("Feel Good Island" (CC0 option of CC0/OGA-BY dual licence), HaelDB) | 1691 KB | — | 108.2 s | ready | Happy piano/marimba, slightly comic. Full track, soft fades at both ends. −18 LUFS. Stereo 128 kbps |
| audio/sfx/horse_gallop_loop.mp3 | horse_gallop_loop ("Horse Gallop - Loopable") | 40 KB | — | 2.9 s | ready | Loopable gallop, untrimmed. MP3 encoder padding can leave a tiny gap when looping: set `loopStart`≈0.03 / `loopEnd`≈duration−0.03 if audible. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/dog_run_loop.mp3 | dog_run_loop ("dogskitter" + "Dog Panting" layered) | 50 KB | — | 3.6 s | ready | Paws + panting layered, 3.6 s with 50 ms edge fades. MP3 encoder padding can leave a tiny gap when looping: set `loopStart`≈0.03 / `loopEnd`≈duration−0.03 if audible. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/crane_chain.mp3 | crane_chain ("Chains Rattling" + Kenney metal clank) | 34 KB | — | 2.5 s | ready | Chain rattle, ends in a heavy clank at ~1.7 s. Mono 112 kbps, peak −3 dBFS |
| audio/sfx/lorry_roll.mp3 | lorry_roll ("Tires on Gravel Road 1" + Kenney creaks) | 68 KB | — | 5.0 s | placeholder | Stand-in: trailer tyres on gravel + wooden creaks, 5 s. No engine (it rolls by itself). Mono 112 kbps, peak −3 dBFS |
| audio/sfx/gulp.mp3 | gulp ("Drink Sip and Swallow") | 30 KB | — | 2.2 s | ready | Sip and swallow (no 'ahh'). Mono 112 kbps, peak −3 dBFS |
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
| textures/paving_slabs_modern.jpg | present plaza: grey granite slabs, staggered (3.5 m per tile) | 234 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/paving_slabs_modern_normal.jpg | present plaza: grey granite slabs, staggered (3.5 m per tile) — normal map (OpenGL) | 268 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/paving_slabs_modern_rough.jpg | present plaza: grey granite slabs, staggered (3.5 m per tile) — roughness | 136 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/brick_stock_modern.jpg | present: yellow London stock brick (2.4 m per tile) | 93 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/brick_stock_modern_normal.jpg | present: yellow London stock brick (2.4 m per tile) — normal map (OpenGL) | 97 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/brick_stock_modern_rough.jpg | present: yellow London stock brick (2.4 m per tile) — roughness | 88 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/render_concrete.jpg | present: pale concrete render (2.2 m per tile) | 59 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/render_concrete_normal.jpg | present: pale concrete render (2.2 m per tile) — normal map (OpenGL) | 104 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/render_concrete_rough.jpg | present: pale concrete render (2.2 m per tile) — roughness | 40 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/glass_curtain.jpg | present: glass curtain wall for towers (≈26 m per tile) | 79 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/glass_curtain_normal.jpg | present: glass curtain wall for towers (≈26 m per tile) — normal map (OpenGL) | 82 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/glass_curtain_rough.jpg | present: glass curtain wall for towers (≈26 m per tile) — roughness | 54 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/facade_office_brick.jpg | present: brick-framed office/flat facade with windows (13 m per tile) | 197 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/facade_office_brick_normal.jpg | present: brick-framed office/flat facade with windows (13 m per tile) — normal map (OpenGL) | 318 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/facade_office_concrete.jpg | present: concrete-framed office facade with windows (13 m per tile) | 224 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/facade_office_concrete_normal.jpg | present: concrete-framed office facade with windows (13 m per tile) — normal map (OpenGL) | 336 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/brick_warehouse_modern.jpg | present: converted-warehouse red-brown brick (1.3 m per tile) | 142 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/brick_warehouse_modern_normal.jpg | present: converted-warehouse red-brown brick (1.3 m per tile) — normal map (OpenGL) | 136 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/brick_warehouse_modern_rough.jpg | present: converted-warehouse red-brown brick (1.3 m per tile) — roughness | 122 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/brick_red_modern.jpg | present: pub red brick, pale mortar (1.5 m per tile) | 124 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/brick_red_modern_normal.jpg | present: pub red brick, pale mortar (1.5 m per tile) — normal map (OpenGL) | 114 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/brick_red_modern_rough.jpg | present: pub red brick, pale mortar (1.5 m per tile) — roughness | 61 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/roof_slate_1926.jpg | 1926 Welsh slate roof (2.4 m per tile) | 197 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/roof_slate_1926_normal.jpg | 1926 slate roof — normal map (OpenGL) | 335 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/roof_slate_1926_rough.jpg | 1926 slate roof — roughness | 293 KB | — | — | ready | CC0 from ambientCG, added by the builder on round 2 (please review) |
| textures/cobbles_wet_1926_normal.jpg | normal map for cobbles_wet_1926.jpg (OpenGL, derived by code from the colour texture) | 203 KB | — | — | ready | Made by the builder on round 2; regenerate if cobbles_wet_1926.jpg changes |
| textures/granite_quay_normal.jpg | normal map for granite_quay.jpg (OpenGL, derived by code from the colour texture) | 200 KB | — | — | ready | Made by the builder on round 2; regenerate if granite_quay.jpg changes |
| textures/brick_soot_1926_normal.jpg | normal map for brick_soot_1926.jpg (OpenGL, derived by code from the colour texture) | 234 KB | — | — | ready | Made by the builder on round 2; regenerate if brick_soot_1926.jpg changes |
| textures/brick_red_1926_normal.jpg | normal map for brick_red_1926.jpg (OpenGL, derived by code from the colour texture) | 184 KB | — | — | ready | Made by the builder on round 2; regenerate if brick_red_1926.jpg changes |
| textures/timber_dock_normal.jpg | normal map for timber_dock.jpg (OpenGL, derived by code from the colour texture) | 155 KB | — | — | ready | Made by the builder on round 2; regenerate if timber_dock.jpg changes |
| textures/crate_wood_normal.jpg | normal map for crate_wood.jpg (OpenGL, derived by code from the colour texture) | 146 KB | — | — | ready | Made by the builder on round 2; regenerate if crate_wood.jpg changes |
