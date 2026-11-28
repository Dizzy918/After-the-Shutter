# Overnight log — builder

Live: https://after-the-shutter.onrender.com (add `?debug` for the debug panel).
Render does not auto-deploy on push yet; every deploy below was triggered by hand.

## Morning summary — round 2 (Sat, kept up to date)

**The whole upgrade list is done and live** (items 1–29, with 7 done as a safe proportion refinement), plus free realism passes since. All 12 endings still reach by real play (last checked 05:40), the 86 unit tests pass, and there are no GitHub issues.

- **Look at first:** walk through the 1926 crowd: animated strikers in proper flat caps raising fists, glances, wet cobbles, fog, breath and smoke. Then the time-travel transition, the viewfinder (top right near the tripod), and today's plaza: real trees, framed reflective windows, sky, river, bikes and bins. Try `?ending=docks_never_closed` for the corrugated containers and braced crane.
- **Listen:** ambience is synthesised in code: 1926 wind, water lapping, crowd murmur, gulls, a distant ship's horn; today a city hum, traffic, birds. If the gulls or horn sound too synthetic, swap in CC0 recordings (R2-5).
- **Reversible decisions:** R2-1 to R2-7 below (slow-mo beats, CC0 present materials, 2.5 s travel, butterfly feedback, synthesised ambience, proportion-only character upgrade, one name label at a time).
- **Writer:** two new keys, `hud.viewfinder` and `endingCard.replay`.
- **Assets teammate:** please review the CC0 ambientCG textures and the code-made normal maps listed under "Assets added tonight". `tree_planter.glb` is no longer used.
- **Open questions:** none new tonight; the round-1 questions further down still stand.

## Round 2 (director's "make it realistic" night, from 03:45 Sat)

Tonight the director lets me cover for the sleeping assets teammate and Dizzy918: I may add CC0/CC-BY or code-made files to `public/assets/` (each logged in ASSETS.md §6 and MANIFEST.md) and edit Dizzy918's code. This overrides the asset rule in CLAUDE.md for tonight only; CLAUDE.md itself is unchanged. Priority is looks over weak-laptop performance (the auto quality step-down stays).

- **1 — Animated crowd: done.** The 16 strikers are now individually animated dockers (idle / walk / run when the horse bolts / cheer / push at the lorry), each out of step with the others, in 8 period outfits with different builds and flat caps (most of them). Caps, helmets and Hartigan's cap now sit on the head bone, so they move with the head.
- **2 — NPCs glance at you: done.** Everyone within 6 m turns their head (neck + head, clamped, smoothed) to look at the stranger; officers keep watching you the whole time you're in their view cone. Strikers within 3.5 m glance too.
- **9 — Camera feel: done.** Hand-held camera: footstep bob scaled by speed, slow breathing drift when idle, slight roll into mouse turns, field of view widens a little when sprinting.
- **10 — Cinematic beats: done.** When the crate falls, the lorry rolls off the quay or the horse bolts, the camera swings round the player to frame it for ~2–3.5 s with a short slow-motion at the impact, then hands control back (you can keep walking; your controls stay relative to your own view). Decision: slow-motion also slows the 60 s clock for that moment (≤1 s of real time).
- **12 — Realistic river: done.** Both Thames surfaces are now reflective water with moving ripples (three's `Water`, a procedurally generated wave normal map — no file needed). 1926: dark, misty, slow; today: brighter blue with the far bank reflected. The first auto-quality step on slow machines turns the reflections off (falls back to the textured water).
- **13 — Wet cobbles that shine: done.** 1926 cobbles and quay stones are rain-wet: roughness comes from the texture (stones stay matt, gaps shine), relief from bump mapping (also on brick, timber and today's paving), and each world now has an environment map built at runtime (foggy night with warm lamp glows / blue sky), so the gas lamps and lit windows streak across the street like the mood frames.
- **14 — Bloom: done.** A soft bloom pass makes the 1926 gas lamps, lit windows and their reflections in the wet street glow and halo in the mist. Today only the brightest highlights bloom a little (high threshold), so the daylight stays crisp. Bloom switches off with the rest of post-processing on the third auto-quality step.
- **15 — Moving fog, chimney smoke, breath: done.** 1926 now has slow fog banks drifting off the river across the wharf (thickening and thinning, warmed by the gas lamps they pass), smoke rising and blowing east from the chimneys on the terraces and across the river, and visible breath from the traveller and everyone near the camera (quicker when running). All one soft-sprite system painted at runtime (`world/vapour.js`, no files). It fades at the ground and in front of the lens, so you walk through the fog without hard edges. All 12 endings re-checked by real play after items 13–15.
- **20 — Calmer, realistic present: done.** The pastel pink/mint/butter blocks and the checkerboard paving are gone. Today's wharf is now grey granite slab paving, yellow London stock brick, a converted red-brown brick warehouse, a red-brick pub with pale mortar, pale concrete render, glass curtain-wall towers and brick/concrete office facades with real windows on the mid-rise blocks. All of these are CC0 textures from ambientCG with normal (and roughness) maps; the texture loader now supports normal and roughness maps. The sky is a softer, slightly hazy London blue, the trees are a natural green, awnings and café chairs are muted, the passers-by wear ordinary clothes, and the present grade is a touch less saturated and a touch warmer.
- **23 — What the photographer's camera sees: done.** A small live sepia viewfinder ("Through the lens") appears in the top-right corner when you're within ~7 m of the tripod and during the last 10 seconds. It's the exact view the 1926 photo will be taken from (same lens, same developing look), so you can line yourself or the chaos up in the frame. Name labels are hidden in it, as in the photo. **First batch (1, 2, 9, 10, 12, 13, 14, 15, 20, 23) is complete**; all 12 endings re-checked by real play. Moving on to 3, 5, 8, 4, 11…
- **3 — Gestures: done.** The character models only have 8 clips, so arm/head gestures are now a procedural layer on top of them (`npc/gestures.js`): talking with one or both hands, Kearney's raised-fist oratory on every line (a few strikers punch the air with him; more once he's improvising), strikers chanting with fists up, shrugging and chatting among themselves, Alfie waving his paper as he shouts, officers talking with a hand, a pointing pose, drinking, tipping a cap, reading. At rest, officers, the sergeant and Marlowe stand with hands behind their backs; Mrs Doyle and Hartigan stand hands on hips; some strikers too. Gestures blend in and out smoothly.
- **5 — The traveller acts: done.** Every interaction is now acted out: the traveller turns to face what they're using, then holds out the gin/coin/key/notes, reaches for latches, ropes and the handbrake, hauls the crane lever with both hands, slips a hand into a pocket, bows down to pick things up and sets them down, winds up and throws the ball, puts the whistle to their lips, and strikes a hands-on-hips pose on the chalk X.
- **8 — Smoother traveller: done.** A touch more weight: slightly softer starts and stops, the body leans into turns and forward when accelerating or sprinting, it slows while turning round instead of sliding sideways, the run stride matches the speed, and the head turns to look at whatever you could use. The goggles now ride on the head and the coat skirt and satchel on the hips, so they follow bows, leans and head turns. All 12 endings re-checked by real play after items 3, 5 and 8.
- **4 — Variety: done.** Everyone now varies in skin tone, hair and build (the 1926 dockers too — Limehouse drew dockers from everywhere). Today's passers-by get seeded random everyday outfits (the office worker wears a suit), and the present has people who stay put: sitting on the benches and at the café tables (now and then sipping a drink), two chatting with their hands by the railing, one queueing at the coffee kiosk. They glance at you when you walk past.
- **11 — Time-travel transition: done.** Travelling to 1926 is now a ~2.5 s cinematic: the present "charges" — the view pulls in, smears towards the centre, splits into colour fringes and drains to sepia — then burns to white, and 1926 develops out of an over-exposed sepia print, landing slightly wide and settling. Coming back, the shutter flash's white develops into today from sepia into full colour, as if the photograph comes to life. After an arrest it stays a plain fade from black. The 60-second clock only starts once you've arrived. All 12 endings re-checked.
- **16 — Less boxy 1926 buildings: done.** Every 1926 building now has a pitched Welsh-slate roof (CC0 texture) with brick gable ends and a ridge, a stone cornice under the eaves and a dark plinth; the terraces have chimney stacks with clay pots on the ridge (smoking), painted front doors with lit fanlights, stone surrounds and steps between the ground-floor windows, and cast-iron drainpipes. The warehouse and the pub got pitched roofs, cornices and drainpipes too (the pub has a chimney). Today's converted buildings keep their flat modern roofs.
- **17 — Background life: done.** Gulls wheel over the river in both times (flapping in bursts, gliding, banking). In 1926, people pass behind (and sometimes linger at) nine of the lit windows near the street; the barge has a flickering lantern and two bargemen (one sitting with a pipe, both breathing vapour); lit boats drift through the murk on the far river. Today, a river clipper and a small boat cross the Thames.
- **19 — Sky, sun, reflections, soft and contact shadows: done.** Today has a physically based sky (three's Sky shader) with the sun exactly where the shadow-casting light is, a slow layer of fair-weather cloud, and reflections (glass towers, water, metal) taken from that same sky. Shadows are soft-edged in both times, and ambient occlusion adds contact shadows in corners, under benches and around feet (both times). AO is the first thing the automatic quality step-down drops on slow machines (it renders the scene a second time). All 12 endings re-checked after items 16, 17 and 19.
- **21 — Grounding detail today: done.** A red-asphalt cycle lane with dashed white edges and painted bike symbols along the river walk (where the cyclist rides), black City-style litter bins with a gold band by the benches, Sheffield-stand bike racks with two parked bikes, steel bollards where the street meets the plaza, manhole covers, and a green houseboat moored below the quay with plant pots on its roof.
- **22 — Statues and ending crowds: done.** Statues now stand on proper Portland-stone pedestals (two steps, die, moulded cornice) with the subject's name carved on the front (the name comes from characters.json, so no new wording — e.g. DUCHESS under the horse). Every ending crowd is now made of live animated people instead of frozen poses: they idle out of step, glance at you as you pass and talk with their hands; the exhausted office workers actually sit asleep on the benches, the outdoor-desk workers sit on stools, the hi-vis workers wear orange, and the police in the Hobbs Jig really dance.
- **24 — Feedback when you change something: done.** Every change you cause in 1926 (any flag: an interaction or a chain reaction like the dog chasing the ball) releases a small glowing golden butterfly that flutters up from where it happened, over a golden ripple spreading on the cobbles, with a soft two-note bell chime (synthesised in Web Audio, no file). The butterfly effect, made visible. Purely cosmetic — endings still come only from flags.
- **26 — Outline on what you can use: done.** Whatever the E prompt refers to now has a soft, warm, slowly pulsing outline (people, the lorry, the warehouse doors, the camera, pickups; invisible look-alike shapes stand in for the parts of the static wharf: the crane lever, the horse post, the notes crate, the chalk X). Only shown when you can actually do it (greyed "Needs: …" targets aren't outlined). Off with the rest of post-processing on the slowest quality step. All 12 endings re-checked after items 21, 22, 24 and 26.
- **25 — Pocket-watch timer: done.** The countdown is now a brass pocket stopwatch at the top of the screen (ivory face, 60 ticks, a blued-steel sweep hand, a faint red wedge showing the time left, a glass glint), with the digits beneath it. In the last 10 seconds the wedge turns red, the watch trembles and the digits go red (the ticking sound was already there).
- **27 — Quick replay: done.** After any ending, press **R** (gamepad: Back/Select) to go straight back to 1926 without walking to the booth; the ending card shows "R — Go back again" and a small corner hint stays after the card leaves. The booth still works as before.
- **28 — 3D positional audio: done.** Sounds now come from where they happen and fade/pan with distance: the dog's barks and running, the horse's whinny and gallop (they follow the animals), the crate smash and the lorry splash (loud, carry far), the crowd's cheers and gasps (from the middle of the crowd), Kearney's speech, Alfie's headline, the photographer's countdown, and every interaction's voice line from the person who says it (its sound effects from the thing you used). UI, footsteps, the clock and travel stay plain stereo. Sources clean themselves up when they end. All 12 endings re-checked.
- **6 — A real coat: done.** The traveller now wears a long dark wool overcoat: a flared skirt open at the front (trousers show between the panels) that hangs from the waist and swings like a damped pendulum — it trails back when you walk or sprint, lags when you start and stop, swings out in turns, flutters a little at a run and flares with the stride — plus a turned-up collar, lapels, three buttons and a satchel strap across the chest, all riding on the torso.
- **18 — Normal maps: done.** The 1926 cobbles, quay granite, both bricks, dock timber and crates now have real normal maps (derived by code from the teammate's textures: luminance as height, high-pass, Sobel), replacing the bump-from-colour trick: mortar sits back, cobbles bulge, planks show grain, and wet highlights break up across the relief. Today's materials already had CC0 normal maps (item 20); slate roofs too (item 16).
- **29 — Ambience layers: done.** No ambience recordings exist in the asset list (`amb_1926_loop`/`amb_present_loop` never arrived), so `src/core/ambience.js` synthesises seamless loops in code, several placed in 3D: 1926 has gusting wind, water lapping at three points along the quay, the strikers' murmur at the crowd, gull cries over the river and a distant ship's horn every 35–70 s. Today has a low city hum, distant traffic from the street end, water lapping, birdsong from the trees and gulls. Everything goes through the effects volume. If the teammate's recorded beds arrive later, they play on top. Nothing downloaded.
- **7 — More realistic characters: done (branch `characters`, merged after the 12-endings check).** Rather than swapping in a new rig 90 minutes before the freeze (every clip, gesture and attachment depends on the Quaternius bone names), I brought the existing humans towards real proportions in code: hands ×0.74 (they were mitts), head ×0.9, neck ×0.94, feet ×0.88; hats, helmets and goggles shrink with the head. Flat caps are now proper 1920s caps (soft crown sloping to a short peak) instead of black discs that read as mortarboards. The strikers' raised arm is now a clenched fist with a bent elbow; the old straight arm with an open hand could be mistaken for a salute. A real model swap (e.g. Quaternius Universal Base Characters, CC0) is still possible after the hackathon.
- **After the list — skyline (free realism):** The distant 1926 silhouettes were flat grey slabs. They now have pitched roofs or warehouse parapets, proper chimney stacks, square church towers under the spires, and about one window in six lamp-lit on each frontage that faces the wharf, so the night city reads as lived-in from the crowd.
- **After the list — working port (docks_never_closed):** The 48 containers were toy-bright flat boxes. They now have a corrugated-steel skin drawn in code (ribs with a matching normal map, rails, corner posts, rust streaks, grime) in real sun-faded fleet colours. The ship-to-shore crane got portal beams, cross-bracing, an operator's cab and hoist ropes, and its yellow is less saturated. The ship's white bridge block (it glared) got rows of dark windows, a wheelhouse deck, a funnel and a red waterline band.
- **After the list — street trees:** The faceted Kenney planter trees are replaced by code-built trees: a weathering-steel planter with soil, a leaning trunk forking into branches, and a crown of about 150 alpha-tested leaf cards per tree with outward normals, colour variation and a gentle sway, all in one draw call. Leaf cards are excluded from AO, which drew them as solid quads. `tree_planter.glb` is no longer loaded but stays in `public/assets/` for the assets teammate to decide.
- **After the list — today's windows:** Window panes were flat navy rectangles. They now have powder-coated aluminium frames (mullion, transom, sill, head) and reflective glass: a sky-to-street gradient under the real environment reflection. The plain brick mid-rise blocks across the river and behind the street, which had no windows at all, now get framed windows on the side facing the wharf and a parapet coping.
- **After the list — name labels:** Every NPC within 5 m showed a big glowing name label, so a crowd became a wall of signs. Now only one name shows: the nearest character within 5 m in front of the camera (or right beside you). It fades in and out, is about a quarter smaller and sits below the bloom threshold, so it reads as a caption rather than a neon sign.
- **After the list — the traveller's goggles:** They were a glowing orange block on the head. They are now real goggles pushed up on the forehead: two brass-rimmed round lenses of smoked glass, a bridge and a leather strap round the head, sized to the refined head.
- **After the list — heritage crane paint:** Today's red heritage crane was a flat colour. It now has weathered oxide paint drawn in code (mottled fading, rust drips and freckles, a riveted plate seam) mapped in world space. Also: README controls now list R / Back for "go back again", and README credits are regenerated from the licence log (adds ambientCG and the derived normal maps).
- **After the list — 1926 street (Sat morning):** (1) The wet cobbles no longer glitter with gold "firefly" dots: wet ground now widens its highlight where the stone relief is too fine for a pixel (specular anti-aliasing), so lamp reflections are smooth streaks while the street still reads as rain-wet. (2) The lorry's octagonal, stretched wheels are replaced by round 1920s artillery wheels (solid rubber tyres, red-painted wooden spokes, iron hubs with brass caps, spare on the side) that turn as it rolls into the river; it is repainted in a period livery (dark green body, black canvas roof and wings, dull gold sign-writing, dark glass instead of blank white windows). (3) The six constables no longer stand ruler-straight and identical: each is a little forward or back, turned slightly and a slightly different height. (4) Their helmets are now proper domed custodian helmets with a rose boss and a brass star plate (they were flowerpot cones), and "hands behind the back" now clasps at the small of the back instead of sticking out past both hips. All 12 endings re-checked by real play.
- **After the list — goggles everywhere and clear glass:** The goggle-wearing tourists (Famous Face), the traveller's waxwork (Limehouse Mystery Man) and any bronze statue with goggles now wear the same real brass goggles as the traveller (shared `npc/goggles.js`), placed in each model's own head-bone space so they sit on women's heads too instead of floating as a halo. The waxwork is now dressed as the traveller (dark coat, brown hair, brass goggles) instead of a grey mannequin. Shop and display glass in the endings was a milky cyan sheet that washed out what was behind it; it is now clear glass with faint reflections, and the vitrine's floor light no longer blooms over the figure.
- Fix: three r187 dropped `PCFSoftShadowMap` (it silently fell back to hard PCF), so shadows now use PCF with a soft radius on the sun.

### New text keys for the writer (round 2)
- `endingCard.replay` — quick-replay hint on the ending card and in the corner after it (placeholder: "Go back again"; shown as "R — …").
- `hud.viewfinder` — label under the photographer's viewfinder inset (placeholder: "Through the lens").

### Assets added tonight (please review, assets teammate)
- 8 CC0 ambientCG texture sets in `public/assets/textures/` (colour + normal, most + roughness), all logged in ASSETS.md §6 and MANIFEST.md: `paving_slabs_modern`, `brick_stock_modern`, `render_concrete`, `glass_curtain`, `facade_office_brick`, `facade_office_concrete`, `brick_warehouse_modern`, `brick_red_modern`. They replace `paving_modern.jpg`, `glass_facade.jpg` and `brick_clean_modern.jpg` in the present; those files are untouched, just unused now.
- `roof_slate_1926*.jpg` (ambientCG RoofingTiles003, CC0) for the 1926 roofs.
- Six `*_normal.jpg` normal maps derived by code from the teammate's T1–T6 textures (regenerate if a colour texture changes).

### Decisions I made (round 2)
- R2-7 Name labels: one at a time (nearest within 5 m that you are facing), faded, smaller. This keeps your "only within a few metres" rule. To go back, show every label within `LABEL_RANGE` in src/npc/cast.js.
- R2-6 Item 7 done as a proportion refinement of the current models, not a new model pack (too risky before the freeze). Values in `HUMAN_BONE_SCALE` (src/core/models.js); set them to 1 to undo.
- R2-5 Ambience is synthesised rather than downloaded (no network fetch of sound files needed, zero licence risk); swap in CC0 recordings later if the synth gulls/horn sound too artificial.
- R2-1: Slow-motion beats also slow the 60 s clock for that moment (≤1 s of real time).
- R2-4: Change feedback is a golden butterfly + ripple + chime (thematic) rather than a UI pop-up; it also shows for chain reactions, which hints that something you did had a consequence.
- R2-3: Time travel takes ~2.5 s each way (was ~1.5 s): long enough to feel like a journey, short enough not to slow replays. Timings are in `world/travelFx.js`.
- R2-2: The present's materials are realistic CC0 textures instead of the teammate's stylised T7–T9 (the director asked for realism over the toy look). Reversible in `world/materials.js`.

## Morning summary

**All build phases (5–9) are done and live, plus stretch goals 1, 2, 3 and 5.** Live: https://after-the-shutter.onrender.com (checked in a fresh browser session after the last deploys: title → run → ending, no console errors).

- **Playable end to end:** 60-second runs, the 1926 photo at the flash, all **12 endings reachable by real play** (verified one by one headless), plaques, the endings gallery, combined-ending "echoes", Mrs Doyle's gossip hints (G), and the WANTED poster after an arrest.
- **Looks and sounds like a game now:** real characters and animals (animated), textured 1926 and present, props, colour grade/fog/grain, all of the assets teammate's images, signs, voice lines, sound effects and fonts are wired in. Music tracks and a few SFX (crowd, horse, dog, splash, whistle, crane chain, lorry roll) aren't in `public/assets/` yet; they'll play automatically when they land.
- **Menus:** title art, Settings (volumes, sensitivity, invert Y, "Show where police can see"), Credits (generated from the licence log), pause menu, first-run hints, loading bar, gamepad support. A teammate's particle intro/outro cinematic is merged too.
- **Performance:** ~10 MB download; automatic quality step-down if a laptop drops below ~35 fps. Real-GPU frame rate still needs the playtester.
- **Needs you:** 3 questions below (team names in Credits, NPC labels, code pushed by others), plus my 12 reversible decisions. **New text keys** for the writer are listed below. No GitHub issues were filed overnight.
- **Before Sunday 07:00 freeze:** playtest on real laptops + Firefox/Edge, fix issues, then final deploy and README check (link, controls and credits are already in).

## Progress

- **Phases 0–4** were done before the night (see git history).
- **Phase 5 — endings, photo, present dressing: done.**
  - At t = 60 the flash takes a real photo from the tripod's lens (sepia, grain, vignette; name labels hidden), the ending is resolved from flags only (`gameplay/endings.js`, unit-tested: all 12 + priority conflicts), and it's saved (found endings + newest photo per ending, localStorage).
  - The present gets that ending's dressing groups (all 30 builders, grey-box/kit-built until models arrive) and a brass plaque near the booth; walk up and press **E — Read** to open the plaque card.
  - Arrival: the caption plays in beats, the photo flutters in as a newspaper clipping (a WANTED poster after an arrest), then the "ENDING n of 12" card slides out (with NEW the first time).
  - Endings gallery (title → Endings, and in the pause menu): 12 cards, photo + name + caption when found, hint when not.
  - Debug: `?debug` then **1–9, 0, -, =** jump to endings 1…12; `?ending=<id>` (e.g. `?ending=empire`) opens the present with that ending directly.
  - **Playtester, please check:** play a run doing nothing → "Nothing Changed… Almost"; stand on the chalk X when the photographer counts down → "Famous Face" with you in the photo; get arrested → WANTED poster; open the gallery from title and pause; read a plaque; that every ending (via `?ending=` or debug keys) looks like its caption says.

- **Phase 6 — art pass: done** (with what's in `public/assets/` so far).
  - All rigged models in: the traveller (dark coat, goggles, satchel), all 1926 NPCs recoloured per role (constables navy with helmets, Marlowe/Hartigan in suits, Mrs Doyle in a dress, Alfie at 0.75 scale), Biscuit the dog, Duchess the horse; the 16 strikers are one instanced posed docker in a flat cap. Present walkers are animated modern people. Statues are bronze posed models; ending crowds use the models too.
  - Props: gas lamps, carts, sacks, barge, the lorry (dimmed for 1926), barrel and small crates (physics), benches, tree planters, café tables/chairs. All static models in a world merge into **one draw call**.
  - Textures T1–T11 on the blockout with world-space UVs (cobbles, brick, timber, granite, crates, paving, clean brick, glass towers, river with slowly drifting water).
  - Post-processing: faded, cold, grainy grade + vignette for 1926; clean grade for the present; a radial "tear" ripple during time travel. A loading bar (with the writer's loading tips) while models download (~1.5 MB).
  - Batch-02 images wired in as they arrived: title art on the title screen, the ending-card background, the locked gallery slot (`.jpg` accepted as well as `.png`), painted skylines across the river in both times, and the item icons.
  - **Playtester, please check:** frame rate on an ordinary laptop (aim ≥ 30 fps; `?debug` shows FPS); anything floating, sunk into the ground or facing the wrong way; NPC animations (walk/idle/cheer/the sergeant's jig, the horse rearing, the dog); helmets flying when the horse bolts; the photo still shows the scene.

- **Phase 7 — audio: done in code; waiting for sound files.** `public/assets/audio/` is still empty, so the game is silent for now, but every sound in ASSETS.md §4 is wired and plays the moment its file lands (`.mp3` or `.ogg`, exact names from §4; footsteps as `footstep_cobble_1…4` / `footstep_paving_1…4`).
  - Music + ambience per time (title → `music_title`, falling back to `music_1926_loop`), cross-faded; all 15 interactions + the whistle have SFX and their voice line (§4.3); chain reactions (crowd cheer/gasp/scatter, horse whinny + gallop loop, dog bark + run loop, lorry splash, crate smash); last-10-seconds tick; shutter + flash; travel charge/whoosh; ending sting + "new ending"; UI hover/click; footsteps per surface; Alfie's headline and Kearney's speech voice lines (rate-limited); "Oi! You there!" on arrest.
  - **New:** the photographer now counts down out loud in the last 4 s ("Hold still, everyone…", "Three…", "Two…", "One…" from `countdown.photographer`) — this was missing before.
  - Audio unlocks on the first click/key. Volumes (master/music/effects) come from the saved settings; the sliders arrive in Phase 8.
  - **Playtester, please check (once sounds are in):** nothing too loud, voice lines match the speech bubbles, no sound keeps playing after travelling.

- **Phase 8 — title, menus, onboarding, polish: done.**
  - Title: title art, Start/Continue, Endings (n/12), **Settings** (master / music / effects volume, mouse sensitivity, invert Y; saved and applied live), **Credits** (the writer's `credits.*` text + every asset licence, generated from the licence log in ASSETS.md §6, so it updates itself when the assets teammate adds rows).
  - Pause menu: Resume, Endings, Settings, Quit. Esc closes any open panel first.
  - Onboarding: first run ever shows the writer's `firstRunHints` as toasts in the first seconds of 1926; the baseline intro plays as captions in the present; the click-to-look hint shows the controls; prompts appear next to everything you can use.
  - Juice: camera shake on the crate smash and the lorry splash (weaker further away); dust/splinter/splash particles were already in.
  - **Playtester, please check:** a brand-new player (private window) understands what to do within ~15 s; sliders change volume/sensitivity immediately and survive a reload; Esc in Settings returns to the pause menu, not the game.

- **Batch 03/04 assets wired in (after Phase 8):** all 14 voice lines play now (the first real sound in the game). The 1926 photo sits in the newspaper-clipping art (photo under the frame's window), the arrest shows the WANTED poster with a silhouette in its mugshot box, and every sign/poster image is used: the hanging "Drowned Anchor" sign and the painted "Marlowe & Sons" wall sign in 1926, "THE ANCHOR" fascia and the "MARLOWE WHARF" sign today, and the ending art (Hartigan, Dockers' Gin, Horse Wharf, Pemberton banners, Open 24/7, no-weekend billboard, carved speech, police tea, mural and posters). Images that are a whole shopfront/scene are cropped to their sign (crops from MANIFEST.md + measured by eye).

- **Phase 9 — bug bash, performance, submission prep: first pass done** (freeze is Sunday 07:00; more passes as issues come in).
  - **All 12 endings verified by actually playing them** (headless, real interactions, no flag cheats): nothing → Nothing Changed; whistle theft in view → Mystery Man; pickpocket + key to Hartigan → Empire; lever → The Crate; key + doors + camera → Gin Scandal; ball + untie → Bolting Horse; notes + driver → Prime Minister; handbrake → Docks Never Closed; bribe Alfie → STRIKE OVER; notes → The Speech; gin ×2 → Dancing Sergeant; pose on the X → Famous Face.
  - Automatic quality: if play runs under ~35 fps for a few seconds, it steps down (pixel ratio 1 → no post-processing → 1024 shadows). Logged in the console as `[quality] …`.
  - Download size: 9.8 MB (budget 40 MB).
  - README: live link, controls, credits (generated from the licence log).
  - No GitHub issues filed yet.

- **Fonts + Kenney SFX (batch from 03:13) wired in:** Playfair Display for titles/captions/menus and Inter for the HUD (registered only if the files exist); the 25 sound effects play (footsteps per surface, UI, pickups, doors, clock tick, shutter, travel, ending sting). Verified headless that audio starts on the first real key press and all 40 sound files are found.

- **Stretch 1 — combined endings: done** (branch `stretch-combined-endings`, merged). The main ending decides the caption, plaque and big changes as before; up to two *other* endings that also came true leave a small "echo" in the present (e.g. The Empire + gin for the sergeant + Pemberton joining → Hartigan's statue **and** bunting **and** Pemberton banners). Echoes never share a wall/the sky and never appear when the port replaces the flats. Debug jumps (`1–=`, `?ending=`) show endings alone.
  - **Playtester, please check:** do two or three things in one run (e.g. lever + bribe Alfie + give the sergeant gin) and see that the present shows the main ending plus small extras, nothing overlapping.

- **Stretch 2 — landlady gossip (hints): done** (branch `stretch-gossip`, merged). Stand in front of Mrs Doyle and the prompt adds **"G — Ask for gossip"**; she tells you the writer's hint (`hint` in endings.json) for an ending you haven't found yet, cycling through them (all of them once you've found everything). It doesn't use up your coin or her gin sale (E still buys gin).
  - **Playtester, please check:** the G prompt appears next to "E — Buy gin", hints change each time, and they're for endings you haven't found.

- **Stretch 3 — police view cones as an accessibility option: done** (branch `stretch-view-cones`, merged). Settings → "Show where police can see" draws a faint red cone in front of each officer who can currently see (not when drunk/knocked down); saved like the other settings; never shows in the 1926 photo.
- **Stretch 4 — more interactions/endings: skipped** (needs new writing and design from the writer/director).

- **Stretch 5 — gamepad: done** (branch `stretch-gamepad`, merged). Left stick move, right stick look, A interact, X use, B drop, Y gossip, LB/RB sprint, Start pause; in menus the D-pad moves between buttons and A presses. Tested with a simulated pad (no real pad here) — **playtester, please try a real controller**.
- **Stretch 6 — trailer: skipped** (video generation belongs to the assets teammate; I don't generate assets).
- README controls updated (gamepad, G for gossip, settings).

- **Teammate code merged:** Dizzy918 pushed "Add particle intro and outro cinematic" (src/cinematic/, plays on every load, skippable; the outro plays before Credits). It conflicted with my gamepad change in `main.js`; I kept both (the gamepad also skips the cinematic). Re-verified afterwards: all 12 endings by real play, intro → title, no console errors. `?nointro` turns the intro off.

- **Logo (03:24 batch) wired in:** `logo.png` replaces the text title on the title screen (the name stays as its alt text); narrow screens (< 700 px) use `logo_alt.png`, as MANIFEST.md suggests.

## Decisions I made

1. **Text keys follow the writer's `data/text.json`** (it arrived at 02:2x). I renamed my Phase 5 keys to match: `title.endingsMenu`, `hud.read`, `endingCard.label/of/new`, `gallery.title/locked/progress`, `arrest.title/subtitle`, and `ambient.kearneyImprovised` for Kearney after he loses his notes.

2. **`posed_in_frame` = `posed` flag + standing within 2.5 m of the chalk X at t = 60 + camera not turned.** Simplest reading of GAME_DESIGN §9.
3. **The gallery keeps only the newest photo per ending** (localStorage size). Arrest endings have no photo (WANTED poster instead).
4. **The first-run baseline intro** (`baselineIntro` lines) plays as caption beats only on the very first visit to the present.
5. **Photo brightness lifted** (×1.35 exposure in the developing step) because the 1926 dusk renders dark.

6. **Crates stay as textured boxes** (the crate texture looks right and matches the colliders exactly); the crate *model* is used for the small physics crates.
7. **The working-port ending keeps its 48 code-built containers** instead of 48 textured `container.glb` copies (that would cost ~100 extra draw calls).
8. **The 1926 lorry model is the box-body truck from the assets pack**, desaturated and darkened; GAME_DESIGN says flatbed with sacks, but there's no flatbed model. Swap back to the code lorry by deleting `lorry_1920s.glb` from the model list in `src/core/models.js` if you prefer.
9. **Name labels over NPCs stay for now** (grey-box helpers); Phase 8 decides whether to keep them.

10. **Voice lines play together with the speech bubbles** (the bubble text stays as subtitles). Alfie's headline and Kearney's speech repeat at most every 14 s / 20 s so they don't drown the scene.

11. **NPC name labels now show only within 12 m** of the player (less clutter, fewer draw calls) — a middle ground on question 2.
12. **Combined-ending echoes** (which small piece stands for each ending) are my picks: Empire → Hartigan shop signs, Crate → billboard, Horse → Horse Wharf signs, Pemberton → banners, Strike Over → OPEN 24/7 signs, Speech → carved tower words, Sergeant → bunting, Famous Face → posters. Gin Scandal and the port have no small piece (their dressing is a whole building / the whole quay). Table: `ECHOES` in `src/gameplay/endings.js`.

## Questions for the director

_(each with the default I'm using until you answer)_

3. **Answered:** the director will ask everyone to `git pull --rebase`, `npm test` and `npm run build` before pushing. (Original question:) **Code from someone else.** CLAUDE.md says only this machine writes code, but Dizzy918 pushed the cinematic (src/cinematic/) to `main`. I merged it and it works. Default: keep it and treat src/cinematic/ as theirs. If more code is coming from others, please tell them to `git pull --rebase` first and run `npm test` + `npm run build` before pushing.

1. ~~Team names for the Credits screen~~ **Answered:** the writer fills in `credits.team` when he wakes up.
2. ~~NPC name labels~~ **Answered:** show them only within a few metres → now 5 m.

## New text keys for the writer

Keys the code reads that were **not** in `data/text.json`. I added each one to `text.json` with my fallback wording as a placeholder value — please rewrite freely:

- `gallery.close` — "Close" (gallery close button)
- `photo.masthead` — "THE EVENING LANTERN — 7 MAY 1926" (top of the newspaper clipping with the photo)
- `plaque.close` — "Close" (shown as "E — Close" on the plaque card)
- `hud.gossip` — "Ask for gossip" (the G prompt in front of Mrs Doyle; stretch goal 2)
- `settings.viewCones` — "Show where police can see" (accessibility checkbox; stretch goal 3)
- `signs.*` — wording painted on present-day signs in each ending (kept short, ≤ ~8 words each): `museum`, `hartigan`, `hartiganShops` (list of 4 shop names), `dockersGin`, `horseWharf`, `horseWharfPostcode`, `pembertonBanner`, `pembertonArms`, `open247`, `noWeekendDays`, `noWeekendSlogan`, `speechWords`, `policeTea`, `stranger`, `crateBillboard`.

Key-name mismatches with WRITER_HANDOFF.md §5: none outstanding — I switched my code to the writer's names (see Decisions #1). The writer's extra handoff-style duplicates (`ambient.kearneySpeech`, `ambient.alfieCalls`, …) are not read yet; the code reads `ambient.kearney`, `ambient.alfie`, `ambient.crowd`, `ambient.police`, `ambient.present`, `ambient.kearneyImprovised`.

## Asset requests

Nothing blocking. Code already looks for every image in ASSETS.md §3 and uses it as soon as it appears (until then: drawn placeholders): `title_art.jpg`, `logo.png`, `photo_frame.png`, `wanted_card.png`, `ending_card_bg.png`, `gallery_slot_locked.png`, the `sign_*.png` / `poster_*.png` / `banner_pemberton.png` / `billboard_no_weekend.png` / `mural_traveller.png` / `speech_words.png` dressing art, `icon_*.png`, `skyline_*.png`. Audio (§4) is next (Phase 7).

Notes on existing assets:
- `tree_planter.glb` material colours came out teal/pink in three.js; I recolour them in code (`leafsGreen`, `woodBark`, `wood`), no change needed.
- `container.glb` is textured, so it can't be merged into one draw call like the rest; fine for now (not used).

## Problems / skipped

- **Firefox / Edge not tested here** (headless Firefox won't screenshot in this sandbox; no Edge on this machine). Chrome headless is fine. Playtester: please try Firefox and Edge.
- **Real-GPU frame rate unknown** — headless Chrome renders in software (~5 fps), so the auto-quality step-down was tested but true laptop fps needs the playtester (`?debug` shows FPS and draw calls).

- **Phase 5 deploy had a small bug:** `?ending=<id>` didn't work (the line ended up in the pause menu's Quit handler). Fixed in the Phase 6 deploy.
- **Fixed:** speech bubbles from 1926 could follow you into the present (world-change check compared after assigning).
