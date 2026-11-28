# After the Shutter — Assets

Everything the game needs that isn't code: where it comes from, what to call it, and (for Higgsfield) the exact prompt.

**Golden rules**
1. **Consistency beats detail.** One character pack for all humans, one style prefix for all generated art.
2. **Placeholders first.** Code must run with coloured boxes; assets are swapped in later (see `core/assets.js` fallback rule in CLAUDE.md).
3. **Log every external asset** in the licence table at the bottom (name, source URL, author, licence). Prefer **CC0**. CC-BY is fine if credited in the Credits screen and README.
4. **Keep it light:** models compressed with gltf-transform (meshopt + WebP textures), textures ≤ 1024 px, audio as `.mp3`/`.ogg` at 128 kbps or less, total ≤ 40 MB.
5. **Higgsfield = 2D images, video and voice only, always with `use_unlim: true`.** No 3D, music or sound-effect generation (those cost credits). See CLAUDE.md.

---

## 1. 3D models

Sources (free):
- **Quaternius** — https://quaternius.com — CC0 low-poly packs, including rigged and animated characters and animals.
- **Kenney** — https://kenney.nl/assets — CC0 low-poly packs (characters, city/industrial kits, props).
- **Poly Pizza** — https://poly.pizza — searchable low-poly models; **licence varies per model** (CC0 or CC-BY), check each one.
- If nothing fits within ~10 minutes of searching, **build it in code from primitives** (boxes, cylinders, lathe shapes). For a stylised game that is often faster and looks consistent.

| File (`public/assets/models/`) | What | Source / approach | Notes |
|---|---|---|---|
| `human.glb` | One rigged low-poly human with **idle, walk, run, interact/pick-up, wave/cheer, dance** animations | One CC0 animated character pack (Quaternius or Kenney) | **All humans use this one rig.** Variety comes from material colours per role + attached hats/props built in code: flat cap, bowler, police custodian helmet, sergeant's helmet, driving goggles, apron, goggles for the traveller. Crowd = `InstancedMesh`-friendly static poses or a few animated instances. |
| `dog.glb` | Rigged dog with idle/sleep, run, bark | CC0 animated animal pack (Quaternius has animated animals) | Recolour scruffy brown. If no sleep anim: lie flat via idle + rotation. |
| `horse.glb` | Rigged horse with idle, walk/gallop, rear (or jump) | CC0 animated animal pack | Brown with darker mane. |
| `lorry_1920s.glb` | 1920s flatbed lorry | Poly Pizza search "vintage truck" / "old truck"; else build from boxes + cylinder wheels | Must roll backwards and tip into the water — a single rigid mesh is fine. |
| `crane.glb` | Iron dock crane (base, mast, cab, jib, hook) | Build in code from boxes/cylinders (lattice = thin boxes) | The hook and crate must be separate objects. |
| `camera_tripod.glb` | 1920s press camera on a wooden tripod | Build in code (box body, bellows = tapered box, cylinder lens, three thin legs) | Rotates as one group when turned. |
| `cart.glb` | Wooden cart (photographer's, horse cart, barricade) | Kenney/Quaternius medieval or farm props; else code | Reused 3+ times. |
| `barge.glb` | Thames barge | Poly Pizza "barge"/"boat"; else code (hull from an extruded shape) | Static. |
| `crate.glb`, `crate_small.glb`, `barrel.glb`, `sacks.glb` | Cargo | Kenney/Quaternius props | Crates instanced. `crate_small` and `barrel` are physics props. |
| `gas_lamp.glb`, `bollard.glb` | Street furniture | Code (cylinders) or a pack | Instanced. |
| `booth.glb` | The time machine | **Build in code**: brass cylinder body, copper dome top, round glass porthole door, glowing dials (emissive) | Iconic — spend 20 minutes on it. |
| `ball.glb`, `whistle.glb`, `key.glb`, `gin_bottle.glb`, `notes.glb` | Items in the world | Code primitives are enough | Small; give each a faint glow/outline when in reach. |
| Present: `statue_*.glb`, `container.glb`, `modern_crane.glb`, `tree_planter.glb`, `bench.glb`, `cafe_table.glb`, `bike.glb` | Present-day dressing | Kenney city/industrial kits for containers, benches, planters; **statues = the human/horse model with a bronze material in a fixed pose on a plinth** | Bronze material: metallic 0.8, roughness 0.35, colour #8C6A3F. |
| Buildings (warehouse, pub, terraces, flats, towers) | Architecture | **Build in code** from boxes with textures (§2) | Window grids as instanced quads with emissive in the past. |

**Pigeon in a flat cap** (`nothing_changed`): a tiny low-poly pigeon (Poly Pizza or code: ellipsoid body + head + beak) with a miniature flat cap. It bobs its head.

## 2. Textures (Higgsfield, seamless)

Generate at **1k, quality medium, aspect 1:1**, model `gpt_image_2_6`, `use_unlim: true`. Save as `public/assets/textures/<file>.jpg` (convert/resize to 1024 or 512). Check that edges tile; if not, regenerate or mirror-tile in code.

**Texture style prefix (use verbatim at the start of every texture prompt):**
> Seamless tileable texture, perfectly flat top-down orthographic view, even diffuse lighting, no shadows, no perspective, no objects on top, stylised hand-painted low-poly video game texture, simple shapes, limited palette,

| ID | File | Prompt (after the prefix) |
|---|---|---|
| T1 | `cobbles_wet_1926.jpg` | dark wet granite cobblestones with thin muddy gaps, blue-grey and soot brown, slight sheen |
| T2 | `brick_soot_1926.jpg` | old London stock brick wall, soot-stained yellow-brown and dark grey bricks, worn mortar |
| T3 | `brick_red_1926.jpg` | weathered red brick wall with dark mortar, Victorian pub style |
| T4 | `timber_dock.jpg` | old dark wooden dock planks, weathered, with iron nails |
| T5 | `granite_quay.jpg` | large rough granite quay edge blocks, wet grey |
| T6 | `crate_wood.jpg` | rough pale wooden crate planks with a faint black stencil |
| T7 | `paving_modern.jpg` | clean light sandstone and grey modern paving slabs in a neat grid |
| T8 | `glass_facade.jpg` | modern glass curtain wall facade grid reflecting blue sky, teal tint, thin steel mullions |
| T9 | `brick_clean_modern.jpg` | cleaned restored yellow London stock brick, bright and tidy |
| T10 | `water_thames.jpg` | murky river water surface, dark green-grey ripples |
| T11 | `plaque_brass_blank.jpg` | blank polished brass plaque surface, subtle scratches, no text |

## 3. 2D images (Higgsfield)

Generate with `gpt_image_2_6` (it renders text well), **2k, quality medium**, `use_unlim: true`. Transparent background where noted (`background: "transparent"`). Save to `public/assets/images/`.

**Past style prefix:**
> Stylised painterly video game art, 1926 London docks, desaturated blue-grey palette with warm amber highlights, subtle film grain, moody and cinematic,

**Present style prefix:**
> Clean modern stylised video game art, bright saturated colours, crisp and cheerful, flat shading,

**Sign/print style prefix (for things that must read as printed text):**
> Flat front-facing graphic design, centred, no perspective, crisp legible lettering exactly as written,

| ID | File | Aspect | Prefix | Prompt |
|---|---|---|---|---|
| I1 | `title_art.jpg` | 16:9 | Past | A foggy Thames wharf at dusk seen from the river, a dock crane silhouette, gas lamps, a lone figure in a long coat with brass goggles standing on the cobbles, an old wooden press camera on a tripod in the foreground, empty space in the upper third for a title, no text |
| I2 | `logo.png` (transparent) | 21:9 | Sign | Game logo wordmark "AFTER THE SHUTTER" in a bold 1920s art-deco serif, cream letters with a thin amber outline, a small camera-shutter iris symbol replacing the letter O in SHUTTER, transparent background |
| I3 | `photo_frame.png` (transparent) | 4:3 | Sign | A blank old newspaper clipping frame: torn yellowed paper with a large empty rectangle in the middle for a photo, small masthead "THE EVENING LANTERN — 7 MAY 1926" at the top, fake tiny column text around the edges, transparent background outside the paper |
| I4 | `wanted_card.png` (transparent) | 3:4 | Sign | A 1926 Metropolitan Police "WANTED" poster on yellowed paper, large empty rectangle for a mugshot in the middle, text "WANTED — THE LIMEHOUSE MYSTERY MAN" above and "Reward offered" below, transparent background outside the paper |
| I5 | `ending_card_bg.png` | 16:9 | Sign | Elegant dark art-deco card background, charcoal with thin brass geometric border lines, empty centre, no text |
| I6 | `gallery_slot_locked.png` | 3:4 | Past | A dark empty photograph frame with a fogged-over glass and a faint question-mark silhouette, no text |
| I7 | `sign_drowned_anchor.png` | 1:1 | Sign | Old hanging pub sign, painted wood, a ship's anchor sinking into green water, text "THE DROWNED ANCHOR", weathered, transparent background |
| I8 | `sign_marlowe_1926.png` | 21:9 | Sign | Painted wall sign on brick, faded white letters "MARLOWE & SONS — IMPORTERS — TEA & SUNDRIES" |
| I9 | `sign_the_anchor_modern.png` | 21:9 | Present | Modern gastropub fascia sign, navy background, gold minimalist letters "THE ANCHOR", small anchor icon |
| I10 | `sign_marlowe_wharf.png` | 21:9 | Present | Elegant modern apartment building sign "MARLOWE WHARF — Riverside Living", brushed steel letters on dark slate |
| I11 | `skyline_present.png` (transparent) | 21:9 | Present | Silhouette strip of modern Docklands-style glass skyscrapers of different heights against nothing, glass reflecting blue sky, transparent background, no text |
| I12 | `skyline_1926.png` (transparent) | 21:9 | Past | Silhouette strip of 1920s London warehouses, chimneys with smoke and church spires fading into fog, transparent background |
| I13 | `poster_mystery_man.png` | 2:3 | Present | Museum exhibition poster, a dramatic silhouette of a man in a long coat with brass goggles on his forehead, text "THE LIMEHOUSE MYSTERY MAN — Exhibition Now Open" |
| I14 | `sign_hartigan.png` | 21:9 | Present | Huge corporate logo "HARTIGAN" in gold sans-serif capitals with a small flat-cap emblem, on black |
| I15 | `sign_dockers_gin.png` | 21:9 | Present | Craft distillery sign "DOCKERS' GIN — Est. 1926 — Owned by its Workers", copper letters, crossed dock hooks emblem |
| I16 | `label_dockers_gin.png` | 3:4 | Present | Gin bottle label "DOCKERS' GIN" with an empty sepia photo rectangle in the middle and small text "Limehouse, 1926" |
| I17 | `sign_horse_wharf.png` | 21:9 | Sign | Classic London street name sign, white enamel with black letters "HORSE WHARF" and red text "E14" |
| I18 | `banner_pemberton.png` | 2:3 | Present | Celebratory street banner "THE DOCKERS' PRIME MINISTER — 100 YEARS", portrait-free, art-deco border, red and cream |
| I19 | `sign_open_247.png` | 21:9 | Present | Bold sign "OPEN 24/7" in white on red, corporate style |
| I20 | `billboard_no_weekend.png` | 21:9 | Present | A billboard showing a weekly calendar with only five days MON TUE WED THU FRI followed by MON again, slogan "The week that never ends — Limehouse Business Council" |
| I21 | `speech_words.png` (transparent) | 1:4 | Sign | Tall vertical stack of carved stone letters reading "WE ARE THE TIDE, AND THE TIDE COMES BACK", transparent background |
| I22 | `sign_police_tea.png` | 21:9 | Present | Cheerful sign "POLICE TEA — FREE — The Hobbs Jig, Daily at 3pm", blue and white with a teacup icon |
| I23 | `mural_traveller.png` | 16:9 | Present | Large colourful street-art mural of a mysterious figure in a long coat with brass goggles on his forehead, face in shadow, text "WHO IS THE STRANGER?" |
| I24 | `poster_stranger.png` | 2:3 | Present | Tourist poster, silhouette of a man with brass goggles, text "WHO IS THE STRANGER? — Limehouse, 1926" |
| I25 | `icon_ball.png` … `icon_coin.png` (transparent, 6 files) | 1:1 | Past | A single game inventory icon of [a small worn leather ball / folded handwritten speech notes / a brass police whistle on a chain / an old iron warehouse key / a bottle of gin with a paper label / an old British penny coin], centred, soft outline, transparent background |

Notes:
- **Plaque text is drawn in code** on top of `plaque_brass_blank.jpg` (canvas texture) so the writer can change it in `data/endings.json`.
- **The Crate billboard** reuses the player's own 1926 photo (the one captured at the flash) — no generated image needed.
- **Optional trailer:** `seedance_2_5`, 720p, ≤ 30 s, `use_unlim: true`, prompted from the mood frames. Only after the game is finished.

## 4. Audio

Free sources: **Pixabay** (https://pixabay.com/sound-effects/ and /music/, Pixabay Content License, no attribution required), **Freesound** (https://freesound.org — filter by **CC0**), **Kenney audio packs** (CC0). Higgsfield's sound-effect library may cost credits — ask the director before using it.

### 4.1 Sound effects (`public/assets/audio/sfx/`)

| File | Sound |
|---|---|
| `amb_1926_loop` | River lapping, distant gulls, foghorn, murmuring crowd bed (or layer separately) |
| `amb_present_loop` | City daytime: distant traffic, birds, café chatter, footsteps |
| `crowd_cheer`, `crowd_gasp`, `crowd_scatter` | Crowd reactions |
| `whistle_police` | Police whistle blast |
| `horse_whinny`, `horse_gallop_loop` | Horse |
| `dog_bark`, `dog_run_loop` | Dog |
| `crate_smash` | Big wooden crash with splinters |
| `crane_chain` | Chain rattle / release clank |
| `lorry_roll`, `splash_big` | Lorry rolling on cobbles, big water splash |
| `coin_clink`, `bottle_clink`, `gulp` | Small items, drinking |
| `door_unlock`, `door_creak_open` | Warehouse doors |
| `paper_rustle` | Notes |
| `pickup`, `drop`, `throw` | Generic item sounds |
| `footstep_cobble_*` (3–4), `footstep_paving_*` (3–4) | Player footsteps per surface |
| `clock_tick` | Last 10 seconds |
| `shutter_click`, `flash_pop` | The photograph (magnesium flash "fwump") |
| `travel_charge`, `travel_whoosh` | Time travel |
| `ui_hover`, `ui_click`, `ending_unlock` | Interface |

### 4.2 Music (`public/assets/audio/music/`)

| File | Mood |
|---|---|
| `music_1926_loop` | Slow, dark 1920s jazz/strings, brooding, loopable, ~90 s |
| `music_present_loop` | Light, bright, gently upbeat modern acoustic/indie, loopable |
| `music_title` | Can reuse the 1926 track |
| `sting_ending` | 3–5 s reveal sting (bright, a little comedic) |

### 4.3 Voice lines (Higgsfield, `public/assets/audio/voice/`)

Model `text2speech_v2` with variant `elevenlabs` (or `seed_audio`), `use_unlim: true`. First call `list_voices` and pick **British-accented** voices matching each character; reuse the same voice for the same character. Export `.mp3`, trim silence.

**Final (writer, 28 Nov).** Speak only the words inside the quotes. The note in brackets is how to say it; don't read it aloud. Lines that are also an in-game `bark` match it word for word.

| File | Character | Line |
|---|---|---|
| `vo_alfie_headline` | Alfie (boy, Cockney) | "Evening Lantern! Strike enters its fourth day! Read all about it!" (bright street cry, projecting over a crowd) |
| `vo_alfie_strike_over` | Alfie | "STRIKE OVER! STRIKE OVER! Read all about it!" (shouting, running, out of breath) |
| `vo_kearney_speech_1` | Kearney (man, East London, passionate) | "Brothers! They say we're holding London to ransom. London's holding us!" (to a big crowd, building to the last word) |
| `vo_kearney_improvise` | Kearney | "Forget the paper. We are the tide, and the tide comes back!" (thrown at first, then defiant and rising) |
| `vo_hobbs_oi` | Hobbs (older man, gruff) | "Oi! You there! Stop, thief!" (sudden bellow, then blowing hard) |
| `vo_hobbs_gin` | Hobbs | "Well… just the one. For the nerves." (pretending to be reluctant, very pleased) |
| `vo_doyle_gin` | Mrs Doyle (woman, Irish-London) | "What'll it be, love? …Gin it is." (brisk and warm, a knowing pause) |
| `vo_pemberton_no` | Pemberton (young man, posh) | "I say — no — NO!" (polite, then panicking) |
| `vo_pemberton_joins` | Pemberton | "Good Lord. They're… right, aren't they?" (quiet, stunned, a slow realisation) |
| `vo_hartigan_key` | Hartigan (man, smooth, menacing) | "Now that's a kind gesture. I won't forget it." (soft, slow, smiling) |
| `vo_marlowe_tea` | Marlowe (man, nervous, posh) | "No! Those are — those are TEA!" (high-pitched, flustered, lying badly) |
| `vo_tom_lunch` | Big Tom (man, booming) | "OI! Who touched my lever? I'm on me lunch!" (booming from high up, mouth full) |
| `vo_whitlock_countdown` | Whitlock (man, fussy) | "Hold still, everyone… three… two… one…" (fussy and precise, slow count) |
| `vo_whitlock_holdstill` | Whitlock | "Oi, you! Hold still, then!" (impatient, peering over the camera) |

## 5. Fonts (`public/assets/fonts/`)

Google Fonts (SIL Open Font License): a 1920s display face for titles/captions (e.g. **Playfair Display** or **Abril Fatface**) and a clean sans for HUD numbers (e.g. **Inter**). Self-host the `.woff2` files.

## 6. Licence log

Fill this in as assets are added. The Credits screen and README are generated from it.

| File | Source URL | Author | Licence | Added by |
|---|---|---|---|---|
| *(example)* `human.glb` | https://quaternius.com/… | Quaternius | CC0 | assets teammate |
| `textures/*.jpg` (T1–T11) | Higgsfield (`gpt_image_2_6`), generated in Claude chat | team (AI-generated) | team-generated, Higgsfield trial | assets teammate |
| `images/*` batch 02 (I1, I5, I6, I11, I12, I25 ×6) | Higgsfield (`gpt_image_2_6`), generated in Claude chat | team (AI-generated) | team-generated, Higgsfield trial | assets session |
| `images/*` batch 03 (I3, I4, I7–I10, I13–I24) | Higgsfield (`gpt_image_2_6`), generated in Claude chat | team (AI-generated) | team-generated, Higgsfield trial | assets session |
| `audio/voice/vo_*.mp3` (14) | Higgsfield (`text2speech_v2`, ElevenLabs preset voices), generated in Claude chat | team (AI-generated) | team-generated, Higgsfield trial | assets session |
| `audio/sfx/horse_gallop_loop.mp3` ("Horse Gallop - Loopable") | https://freesound.org/people/HebronTheatre/sounds/197212/ | HebronTheatre | CC0 1.0 | assets session |
| `audio/sfx/dog_run_loop.mp3` ("dogskitter" + "Dog Panting" layered) | https://freesound.org/people/luckylittleraven/sounds/208654/ + https://freesound.org/people/onehugeeye/sounds/511319/ | luckylittleraven, onehugeeye | CC0 1.0 | assets session |
| `audio/sfx/crane_chain.mp3` ("Chains Rattling" + Kenney metal clank) | https://freesound.org/people/mffm/sounds/235960/ + Kenney Impact Sounds | mffm, Kenney | CC0 1.0 | assets session |
| `audio/sfx/lorry_roll.mp3` ("Tires on Gravel Road 1" + Kenney creaks) | https://freesound.org/people/OBXJohn/sounds/251661/ + Kenney RPG Audio | OBXJohn, Kenney | CC0 1.0 | assets session |
| `audio/sfx/gulp.mp3` ("Drink Sip and Swallow") | https://freesound.org/people/OwlStorm/sounds/320139/ | OwlStorm | CC0 1.0 | assets session |
| `audio/sfx/whistle_police.mp3` ("police whistle nearby good detail and echo India") | https://freesound.org/people/kyles/sounds/451464/ | kyles | CC0 1.0 | assets session |
| `audio/sfx/dog_bark.mp3` ("Single Dog Bark") | https://freesound.org/people/kwahmah_02/sounds/277058/ | kwahmah_02 | CC0 1.0 | assets session |
| `audio/sfx/horse_whinny.mp3` ("horse neigh shortened") | https://freesound.org/people/shadoWisp/sounds/269571/ | shadoWisp | CC0 1.0 | assets session |
| `audio/sfx/splash_big.mp3` ("Big Water Splash") | https://freesound.org/people/qubodup/sounds/442773/ | qubodup | CC0 1.0 | assets session |
| `audio/sfx/crowd_cheer.mp3` ("Short Crowd Cheer") | https://freesound.org/people/qubodup/sounds/182571/ | qubodup | CC0 1.0 | assets session |
| `audio/sfx/crowd_gasp.mp3` ("Crowd shock") | https://freesound.org/people/deleted_user_2104797/sounds/324898/ | (deleted Freesound user) | CC0 1.0 | assets session |
| `audio/sfx/crowd_scatter.mp3` ("Crowd shock" + "Running" layered) | https://freesound.org/people/deleted_user_2104797/sounds/324898/ + https://freesound.org/people/kasjura/sounds/612143/ | (deleted Freesound user), kasjura | CC0 1.0 | assets session |
| `audio/music/music_1926_loop.mp3` ("Moil" (dark jazz)) | https://opengameart.org/content/moil | Ruskerdax | CC0 1.0 | assets session |
| `audio/music/music_present_loop.mp3` ("Feel Good Island" (CC0 option of CC0/OGA-BY dual licence)) | https://opengameart.org/content/feel-good-island | HaelDB | CC0 1.0 | assets session |
| `audio/sfx/*` (26 files: footsteps, UI, items, doors, crate, flash, travel) + `audio/music/sting_ending.mp3` | https://kenney.nl/assets (RPG Audio, Impact Sounds, Interface Sounds, UI Audio, Sci-fi Sounds, Music Jingles) | Kenney | CC0 1.0 | assets session |
| `fonts/PlayfairDisplay-latin.woff2`, `fonts/PlayfairDisplay-Italic-latin.woff2` | https://fonts.google.com/specimen/Playfair+Display | The Playfair Display Project Authors | SIL OFL 1.1 (`fonts/OFL-PlayfairDisplay.txt`) | assets session |
| `fonts/Inter-latin.woff2` | https://fonts.google.com/specimen/Inter | The Inter Project Authors | SIL OFL 1.1 (`fonts/OFL-Inter.txt`) | assets session |
| `models/human.glb` ("Man in Long Sleeves") | https://poly.pizza/m/DLptRuewTn | Quaternius | CC0 1.0 | assets session |
| `models/human_suit.glb` ("Man in Suit") | https://poly.pizza/m/mQnGoME1ez | Quaternius | CC0 1.0 | assets session |
| `models/human_female.glb` ("Woman in Dress") | https://poly.pizza/m/zMyPlQXBzq | Quaternius | CC0 1.0 | assets session |
| `models/human_female_casual.glb` ("Woman Casual") | https://poly.pizza/m/jpKRgGDxhk | Quaternius | CC0 1.0 | assets session |
| `models/horse.glb` ("Horse") | https://poly.pizza/m/qvTrSG9pZF | Quaternius | CC0 1.0 | assets session |
| `models/dog.glb` ("Shiba Inu") | https://poly.pizza/m/y4wdQpg767 | Quaternius | CC0 1.0 | assets session |
| `models/crate.glb` ("Crate") | https://poly.pizza/m/3VGWnZPXmG | Quaternius | CC0 1.0 | assets session |
| `models/crate_small.glb` ("Crate") | https://poly.pizza/m/oTD0P0yGLG | Quaternius | CC0 1.0 | assets session |
| `models/barrel.glb` ("Barrel") | https://poly.pizza/m/zjCQP1TAci | Quaternius | CC0 1.0 | assets session |
| `models/sacks.glb` ("Bags") | https://poly.pizza/m/gzvyAQ797z | Quaternius | CC0 1.0 | assets session |
| `models/cart.glb` ("Wild West Cart") | https://poly.pizza/m/7Yhe7Ari-5j | Anonymous (via Poly Pizza) | CC-BY 3.0 | assets session |
| `models/cart_market.glb` ("Cart") | https://poly.pizza/m/l7bDe7ak6j | Quaternius | CC0 1.0 | assets session |
| `models/barge.glb` ("Boat") | https://poly.pizza/m/5UEl54KsuC | Quaternius | CC0 1.0 | assets session |
| `models/lorry_1920s.glb` ("Old Truck") | https://poly.pizza/m/bkSACPrC0Ej | Don Carson | CC-BY 3.0 | assets session |
| `models/gas_lamp.glb` ("Lamp post") | https://poly.pizza/m/ez9fM9NvtRB | Poly by Google | CC-BY 3.0 | assets session |
| `models/container.glb` ("Container Red") | https://poly.pizza/m/vzzCNUB6Zn | Quaternius | CC0 1.0 | assets session |
| `models/modern_crane.glb` ("Crane") | https://poly.pizza/m/gCcpjaxFdv | J-Toastie | CC-BY 3.0 | assets session |
| `models/bench.glb` ("Bench") | https://poly.pizza/m/jLxjFxFRpw | Quaternius | CC0 1.0 | assets session |
| `models/cafe_table.glb` ("Table Round Small") | https://poly.pizza/m/oEArSZykyi | Quaternius | CC0 1.0 | assets session |
| `models/cafe_chair.glb` ("Chair") | https://poly.pizza/m/iMNqRzPwwe | Quaternius | CC0 1.0 | assets session |
| `models/bike.glb` ("Bicycle") | https://poly.pizza/m/axc03j3xKfz | jeremy | CC-BY 3.0 | assets session |
| `models/ball.glb` ("Football") | https://poly.pizza/m/tDblqBpmOZ | Zsky | CC-BY 3.0 | assets session |
| `models/whistle.glb` ("Whistle") | https://poly.pizza/m/o2k3RhzfuV | Rendercore | CC-BY 3.0 | assets session |
| `models/key.glb` ("Key") | https://poly.pizza/m/y3bSVdIjTh | Quaternius | CC0 1.0 | assets session |
| `models/gin_bottle.glb` ("Bottle") | https://poly.pizza/m/FAHsHFXfTf | Quaternius | CC0 1.0 | assets session |
| `models/notes.glb` ("Small Stack of Paper") | https://poly.pizza/m/aiBozYlPe-- | Jarlan Perez | CC-BY 3.0 | assets session |
| `models/camera_tripod.glb` ("Movie / film camera on tripod") | https://poly.pizza/m/3-paG1j-iYS | Franziska Haaf | CC-BY 3.0 | assets session |
| `models/tree_planter.glb` (Nature Kit `pot_large` + `tree_default`) | https://kenney.nl/assets/nature-kit | Kenney | CC0 1.0 | assets session |
| `textures/paving_slabs_modern*.jpg` (colour + normal + roughness, resized to 1024) | https://ambientcg.com/view?id=PavingStones126A | ambientCG (Lennart Demes) | CC0 1.0 | builder (round 2, director-approved) |
| `textures/brick_stock_modern*.jpg` (colour + normal + roughness, resized to 1024) | https://ambientcg.com/view?id=Bricks105 | ambientCG (Lennart Demes) | CC0 1.0 | builder (round 2, director-approved) |
| `textures/render_concrete*.jpg` (colour + normal + roughness, resized to 1024) | https://ambientcg.com/view?id=Concrete034 | ambientCG (Lennart Demes) | CC0 1.0 | builder (round 2, director-approved) |
| `textures/glass_curtain*.jpg` (colour + normal + roughness, resized to 1024) | https://ambientcg.com/view?id=Facade001 | ambientCG (Lennart Demes) | CC0 1.0 | builder (round 2, director-approved) |
| `textures/facade_office_brick*.jpg` (colour + normal, resized to 1024) | https://ambientcg.com/view?id=Facade018A | ambientCG (Lennart Demes) | CC0 1.0 | builder (round 2, director-approved) |
| `textures/facade_office_concrete*.jpg` (colour + normal + roughness, resized to 1024) | https://ambientcg.com/view?id=Facade020A | ambientCG (Lennart Demes) | CC0 1.0 | builder (round 2, director-approved) |
| `textures/brick_warehouse_modern*.jpg` (colour + normal + roughness, resized to 1024) | https://ambientcg.com/view?id=Bricks097 | ambientCG (Lennart Demes) | CC0 1.0 | builder (round 2, director-approved) |
| `textures/brick_red_modern*.jpg` (colour + normal + roughness, resized to 1024) | https://ambientcg.com/view?id=Bricks085 | ambientCG (Lennart Demes) | CC0 1.0 | builder (round 2, director-approved) |
| `textures/roof_slate_1926*.jpg` (colour + normal + roughness, resized to 1024) | https://ambientcg.com/view?id=RoofingTiles003 | ambientCG (Lennart Demes) | CC0 1.0 | builder (round 2, director-approved) |
| `textures/{cobbles_wet_1926,granite_quay,brick_soot_1926,brick_red_1926,timber_dock,crate_wood}_normal.jpg` | derived by code from the team's T1–T6 textures (height from luminance, high-pass, Sobel → OpenGL normal map) | team (derived) | same as T1–T6 | builder (round 2) |

## 7. Higgsfield generation log

| File | Prompt ID | Model | Date | Notes |
|---|---|---|---|---|
| *(mood frame, past)* | — | gpt_image_2_6 | 2026-11-28 | https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261127_223059_7b95ca32-ed4a-4a7d-b93c-0c61a09f0167.png |
| *(mood frame, present)* | — | gpt_image_2_6 | 2026-11-28 | https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261127_223101_e233132b-62ef-427c-b146-31ebee16d3b8.png |
| `textures/cobbles_wet_1926.jpg` | T1 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; tiles OK; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261127_235743_2b894c3f-4d78-4b17-8590-cd6703e310d4.png |
| `textures/brick_soot_1926.jpg` | T2 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; tiles OK; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261127_235743_11514f25-ec95-4425-9092-904899ab5b14.png |
| `textures/brick_red_1926.jpg` | T3 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; tiles OK; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261127_235744_4a01155d-3c19-470f-9361-1fc992c86299.png |
| `textures/timber_dock.jpg` | T4 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; tiles OK; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261127_235743_ad37f9f6-288d-42bf-9721-1437de95ae54.png |
| `textures/granite_quay.jpg` | T5 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; tiles OK; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261127_235743_49cd2187-637c-4996-9ea2-8437db4c9135.png |
| `textures/crate_wood.jpg` | T6 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; tiles OK; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261127_235812_b500218e-7673-4764-87d6-bdcbddcebb1a.png |
| `textures/paving_modern.jpg` | T7 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; tiles OK; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261127_235745_f040c84d-7905-4f8f-993c-38afa89a6e4c.png |
| `textures/glass_facade.jpg` | T8 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; tiles OK; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261127_235744_d0595690-2cc1-40a3-be45-9807294a1d38.png |
| `textures/brick_clean_modern.jpg` | T9 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; tiles OK; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261127_235812_3a14c823-1288-4e14-9674-414b0ee6488c.png |
| `textures/water_thames.jpg` | T10 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; tiles OK; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261127_235745_b31862d4-bc27-4103-a17d-6ba3b20f33fe.png |
| `textures/plaque_brass_blank.jpg` | T11 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; tiles OK; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261127_235811_de2f9255-bd62-43e5-9723-927a7f4b2697.png |
| `images/title_art.jpg` | I1 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; 2048 px wide; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_000442_2f6706de-9685-434a-9266-1f9a61025423.png |
| `images/ending_card_bg.jpg` | I5 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; 1024 px wide; JPG not PNG (no alpha needed); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_000442_f597dc8a-2db6-4c26-9f1e-edc15bb80104.png |
| `images/gallery_slot_locked.jpg` | I6 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; 768 px wide; JPG not PNG (no alpha needed); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_000439_bfb7d967-e3f9-45a0-a624-788647c14bb0.png |
| `images/skyline_present.png` | I11 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; transparent, cropped, 1024 px wide; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_000440_2b006d23-e540-4ce6-af75-8850d102fa25.png |
| `images/skyline_1926.png` | I12 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; transparent, cropped, 1024 px wide; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_000441_e7b5e427-f7bd-49c0-9042-ccbac4570829.png |
| `images/icon_ball.png` | I25 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; transparent, 256²; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_000441_e9614291-190c-4527-b460-4a907a96618b.png |
| `images/icon_notes.png` | I25 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; transparent, 256²; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_000441_a86fc815-9822-4cf2-8724-ee69ba856cfc.png |
| `images/icon_whistle.png` | I25 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; transparent, 256²; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_000441_8dbcabd1-644c-43cc-a12f-13bc6ae6be2a.png |
| `images/icon_key.png` | I25 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; transparent, 256²; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_000507_63f5878a-bc23-4961-b41b-c63af2dc9777.png |
| `images/icon_gin.png` | I25 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; transparent, 256²; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_000507_e2b99bdd-51a7-4f8f-bf39-e1f085cd44d2.png |
| `images/icon_coin.png` | I25 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 1k medium; transparent, 256²; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_000507_157e664e-7174-4e8f-acdf-7cb0fe7af804.png |
| *(`images/logo.png` — not shipped)* | I2 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; **misspelt "SHOUTTER" — regenerate**; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004626_b6c8a488-8d26-4a28-885f-82165d292a49.png |
| `images/photo_frame.png` | I3 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; transparent incl. photo window; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004625_b1c80280-a967-49a0-be00-d09cfb15dd81.png |
| `images/wanted_card.png` | I4 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; transparent; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004626_042595bd-a24d-4d0d-9394-3de10355c87c.png |
| `images/sign_drowned_anchor.png` | I7 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; transparent; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004627_3ed5fbcc-2c2e-4ca6-b29e-c62d1da73df0.png |
| `images/sign_marlowe_1926.png` | I8 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; opaque; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004626_430fce2b-170f-4ad8-a9b1-9216f992dd2f.png |
| `images/sign_the_anchor_modern.png` | I9 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; opaque; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004626_d91513e8-bd72-4f87-81bd-661bc6e33d9b.png |
| `images/sign_marlowe_wharf.png` | I10 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; opaque; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004626_a265ae23-0e23-45b4-a289-e5139f5f2d05.png |
| `images/poster_mystery_man.png` | I13 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; opaque; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004627_211398e8-105f-4377-ba62-6867bebe81fd.png |
| `images/sign_hartigan.png` | I14 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; opaque; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004653_9ca1c3c3-7590-4369-a4e4-55a46e7e5235.png |
| `images/sign_dockers_gin.png` | I15 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; stray partial alpha removed; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004654_d8c7e9ce-3ce9-4920-8564-34c856cf653f.png |
| `images/label_dockers_gin.png` | I16 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; opaque; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004654_f7fb6fe3-5a07-4649-b0c2-dd71fe57e5da.png |
| `images/sign_horse_wharf.png` | I17 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; transparent corners; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004723_a56a9c42-6586-4bfa-8a69-545a9760bead.png |
| `images/banner_pemberton.png` | I18 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; opaque; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004724_0138c409-4bd9-4049-8380-41ce624b81e4.png |
| `images/sign_open_247.png` | I19 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; opaque; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004723_a9f7fa28-c1e5-4602-84d9-1c10fd771816.png |
| `images/billboard_no_weekend.png` | I20 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; opaque; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004724_f6e02046-c014-41a4-9dce-b543bdc8b83a.png |
| `images/speech_words.png` | I21 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; transparent, 9:16; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004723_9e70c267-fb46-4791-910e-1b08fd1273ee.png |
| `images/sign_police_tea.png` | I22 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; stray partial alpha removed; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004724_bf3bd297-982d-49b7-84b7-8d780f13c07a.png |
| `images/mural_traveller.png` | I23 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; opaque; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004750_51476aab-91b8-4add-80c2-373fb46e2d07.png |
| `images/poster_stranger.png` | I24 | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; opaque; ≤1024 px, PNG (name as in §3/code); https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004750_f765fd1c-e465-4b97-b870-d07a2608759e.png |
| `audio/voice/vo_alfie_headline.mp3` | §4.3 | text2speech_v2 (elevenlabs, voice Archie) | 2026-11-28 | generated in Claude chat; mono 96 kbps, trimmed, peak −3 dBFS; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004859_234ab9e9-2ed5-4078-9bdd-bed7cf95354c.mp3 |
| `audio/voice/vo_alfie_strike_over.mp3` | §4.3 | text2speech_v2 (elevenlabs, voice Archie) | 2026-11-28 | generated in Claude chat; mono 96 kbps, trimmed, peak −3 dBFS; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004900_619eef5c-0fb9-43a1-8788-acd10b5cf927.mp3 |
| `audio/voice/vo_kearney_speech_1.mp3` | §4.3 | text2speech_v2 (elevenlabs, voice Bram) | 2026-11-28 | generated in Claude chat; mono 96 kbps, trimmed, peak −3 dBFS; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004900_e9e309a5-e48f-499e-81d9-d965cc591567.mp3 |
| `audio/voice/vo_kearney_improvise.mp3` | §4.3 | text2speech_v2 (elevenlabs, voice Bram) | 2026-11-28 | generated in Claude chat; mono 96 kbps, trimmed, peak −3 dBFS; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004859_09a7b935-421f-4966-bfe9-23c5b4d828dd.mp3 |
| `audio/voice/vo_hobbs_oi.mp3` | §4.3 | text2speech_v2 (elevenlabs, voice Barrett) | 2026-11-28 | generated in Claude chat; mono 96 kbps, trimmed, peak −3 dBFS; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004858_71f397f0-1de4-404f-a5cf-f0afd43a0d3d.mp3 |
| `audio/voice/vo_hobbs_gin.mp3` | §4.3 | text2speech_v2 (elevenlabs, voice Barrett) | 2026-11-28 | generated in Claude chat; mono 96 kbps, trimmed, peak −3 dBFS; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004858_d78f565a-149e-45be-93fb-e5367fa785af.mp3 |
| `audio/voice/vo_doyle_gin.mp3` | §4.3 | text2speech_v2 (elevenlabs, voice Maeve) | 2026-11-28 | generated in Claude chat; mono 96 kbps, trimmed, peak −3 dBFS; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004859_cb3db58d-d96b-4f45-8777-1a8601c73d05.mp3 |
| `audio/voice/vo_pemberton_no.mp3` | §4.3 | text2speech_v2 (elevenlabs, voice Alistair) | 2026-11-28 | generated in Claude chat; mono 96 kbps, trimmed, peak −3 dBFS; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004859_9e7a217a-b995-464e-9488-27fee0d0b79d.mp3 |
| `audio/voice/vo_pemberton_joins.mp3` | §4.3 | text2speech_v2 (elevenlabs, voice Alistair) | 2026-11-28 | generated in Claude chat; mono 96 kbps, trimmed, peak −3 dBFS; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004928_8a77cb98-a82a-4dfb-9fff-9021f9b1700c.mp3 |
| `audio/voice/vo_hartigan_key.mp3` | §4.3 | text2speech_v2 (elevenlabs, voice Sterling) | 2026-11-28 | generated in Claude chat; mono 96 kbps, trimmed, peak −3 dBFS; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004927_41d39875-c40b-455a-b7d4-98549ecfbe1f.mp3 |
| `audio/voice/vo_marlowe_tea.mp3` | §4.3 | text2speech_v2 (elevenlabs, voice Harrison) | 2026-11-28 | generated in Claude chat; mono 96 kbps, trimmed, peak −3 dBFS; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_005101_9de401f8-b7e3-4dba-b82e-8ae93c9e9d0f.mp3 |
| `audio/voice/vo_tom_lunch.mp3` | §4.3 | text2speech_v2 (elevenlabs, voice Gideon) | 2026-11-28 | generated in Claude chat; mono 96 kbps, trimmed, peak −3 dBFS; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_004952_ba0e24eb-b9a9-4a7c-8fe5-69cdf3b1365a.mp3 |
| `audio/voice/vo_whitlock_countdown.mp3` | §4.3 | text2speech_v2 (elevenlabs, voice Desmond) | 2026-11-28 | generated in Claude chat; mono 96 kbps, trimmed, peak −3 dBFS; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_005102_98e1f45e-a225-4a9f-94d3-e0a9d1bbbdbb.mp3 |
| `audio/voice/vo_whitlock_holdstill.mp3` | §4.3 | text2speech_v2 (elevenlabs, voice Desmond) | 2026-11-28 | generated in Claude chat; mono 96 kbps, trimmed, peak −3 dBFS; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_005102_a5d9e6d9-0cac-4dfa-8237-2a6a275379cf.mp3 |
| `images/logo.png` (option 2) | I2 (fix) | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; replaces the misspelt first logo; already transparent, cropped, 2048 px wide; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_011233_09da535d-834b-4a7b-a964-66d9e147a1b7.png |
| `images/logo_alt.png` (option 1) | I2 (fix) | gpt_image_2_6 | 2026-11-28 | generated in Claude chat; 2k medium; already transparent, cropped, 2048 px wide; https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261128_011232_a3ee6c1a-2e6b-4f47-811d-832f60a77c47.png |
