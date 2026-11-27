# After the Shutter — Build Plan

Build in this order. **Do not start a phase before the previous one's "Done when" is true**, except where marked *parallel*. Commit and push at the end of every phase (`main` must always build). After each phase, tell the director what to test.

The times below assume building starts **Saturday 09:00**. If you start earlier or later, shift everything but **keep the two fixed points**:
- **Saturday ~19:00 — grey-box milestone:** the whole game is playable start to finish with placeholder shapes, all 15 interactions and all 12 endings working.
- **Sunday 07:00 — feature freeze.** After this, only bug fixes. Submit the Render link by **08:30**.

If a phase overruns by more than an hour, cut from its "nice to have" list, not from the next phase.

---

## Phase 0 — Project setup (≈ 30 min)

- `npm create vite@latest` (vanilla JS) in the repo root, then `npm i three cannon-es`.
- Create the folder structure from `CLAUDE.md`. Keep `docs/` and `data/` as they are.
- `index.html` with a full-window canvas and a `#ui` overlay div for HTML/CSS interface.
- `vite.config.js`: `base: './'`, JSON imports from `data/` working.
- `npm test` script using `node --test tests/`.
- `.gitignore` (node_modules, dist, .DS_Store, .env).
- **Render:** create a **Static Site** connected to this repo, branch `main`, build `npm ci && npm run build`, publish `dist`. (The director can do this in the Render dashboard, or ask the planning chat to do it through its Render connection.)

**Done when:** pushing to `main` produces a live Render URL that shows a lit, rotating test cube, and `npm test` runs (even with zero tests).

## Phase 1 — Blockout, movement, camera, debug (≈ 2 h)

- `world/layout.js`: every coordinate from GAME_DESIGN §5.2 as named constants.
- `world/past.js`: build the 1926 wharf from **boxes and cylinders only** (grey/brown flat materials): ground, quay edge, river plane, barge, crane (base + mast + jib + hanging crate), warehouse with door opening, pub, terraced buildings, alley, carts, crate stack, lamps.
- `world/colliders.js`: colliders for every solid thing; invisible wall at the quay (with the lorry gap) and map edges.
- `player/player.js`: capsule placeholder, WASD relative to camera, Shift sprint, smooth turning, collision slide along walls.
- `player/camera.js`: third-person orbit with mouse (pointer lock on click), follow smoothing, **pull-in when a wall blocks the view**.
- `core/debug.js`: `?debug` panel + keys from CLAUDE.md (C colliders, P position at least).
- Placeholder characters: coloured capsules with a floating name label at every position in `data/characters.json` (police line and crowd too).
- Basic past lighting + fog so it already feels moody.

**Done when:** you can walk and sprint around the whole wharf without getting stuck or walking through anything, the camera never ends up inside a wall, and every character placeholder stands where the design says.

## Phase 2 — The loop: states, timer, travel, present (≈ 1.5 h)

- `core/game.js` state machine with all states from GAME_DESIGN §3.
- 60 s timer in `PAST` (HUD top centre), debug keys T and Y.
- `TRAVEL_OUT`/`TRAVEL_BACK`: white flash + quick fade (polish later).
- `world/present.js`: grey-box **baseline present** (flats, heritage crane, gastropub, walkway railing, a few towers on the skyline, booth in the alley) with bright lighting and no fog.
- The booth: "E — Travel" prompt (simple version of the prompt system is fine here).
- First run starts in `PRESENT_BASELINE`; afterwards straight to `TRAVEL_OUT`. `core/save.js` stores the first-run flag.
- The past fully resets each run.

**Done when:** title → present → booth → 60 s in the past → flash → present → booth → past again works in a loop with no errors, and the first-run flag persists after a reload.

## Phase 3 — Interaction system, items, coin, flags (≈ 1.5 h)

- `gameplay/flags.js`: a flags object, reset per run, listeners for changes.
- `gameplay/interactions.js`: reads `data/interactions.json`; finds the nearest valid target within ~2 m in front of the player; shows the prompt ("E — …", or greyed "Needs: …"); runs the effect; once per run.
- `gameplay/items.js`: one item slot, swap drops the old item at the player's feet, Q drops, F uses, coin as a separate counter. HUD shows item + coin.
- Generic world items with pickup prompts (start with the ball).
- `tests/items.test.js` for the slot/swap/coin rules.

**Done when:** you can pick up, swap, drop and use items, the coin can be spent exactly once, and every interaction from the JSON shows its prompt at the right place (effects can still be stubs that only set the flag).

## Phase 4 — The 15 interactions and their chain reactions (≈ 4 h)

Implement each interaction's effect from GAME_DESIGN §8, **flag first, then the visible reaction**. Suggested order (simple → complex):

1. `buy_gin`, `bribe_paperboy` (paperboy route + run-and-shout), `give_gin_sergeant` (sway/jig placeholder)
2. `take_notes` (+ Kearney's louder speech/crowd cheer), `persuade_driver` (driver climbs out, walks into the crowd)
3. `pose_for_photo` (pose mark decal, pose), `turn_camera` (tripod rotates west)
4. `pick_pocket_owner`, `unlock_doors` (doors swing open, gin crates inside), `give_key_gang` (Con walks to the warehouse)
5. `steal_whistle` + **whistle use** (police run to sound, strikers push the lorry)
6. `release_handbrake` (lorry rolls back into the river, splash)
7. `pull_lever` (crate falls and smashes at the landing spot)
8. `throw_ball` (cannon-es ball) + dog behaviour (wake, chase, run barking to the horse) + `untie_horse` + horse bolt route through the police line
9. `gameplay/arrest.js`: the arrest rule from GAME_DESIGN §7.4 (distance, cone, line-of-sight raycast), PC Barlow's patrol, instant fade to the arrest ending. Debug key V shows view cones.

Also: crowd reactions (cheer, murmur, scatter) as simple state changes on the instanced crowd; NPC barks as small speech captions above heads (text from the JSON).

**Done when:** every one of the 15 interactions (plus the whistle use) works in a single run when done alone, every chain reaction plays, stealing in view of an officer arrests you and stealing unseen does not.

## Phase 5 — Endings, photo, captions, plaques, gallery (≈ 3 h)

- `gameplay/endings.js`: pure resolver + condition parser; `tests/endings.test.js` covering all 12 endings and at least 6 priority conflicts.
- Compute `posed_in_frame` at t = 60.
- `gameplay/photo.js`: render the photographer camera's view into a render target at the flash, sepia + grain + vignette, store as a JPEG data URL (≈640 px). Arrest → "WANTED" card instead.
- `world/present.js`: all **dressing groups** named in `data/endings.json`, in grey-box form (statues = stacked primitives with a plinth, towers = boxes with colour, signs = planes with canvas-drawn text). `docks_never_closed` replaces the baseline.
- `ui/caption.js` (3-beat caption on arrival), plaque in the world with "E — Read", `ui/endingCard.js` ("ENDING n / 12", NEW badge), `ui/gallery.js` (12 cards, found = photo + name + caption, unfound = silhouette + hint), saved in `localStorage`.
- `?ending=<id>` URL and debug keys to jump to any ending.

**Done when:** each of the 12 endings can be reached by actually playing (and by debug jump), shows the right caption, plaque and dressing, saves to the gallery with its photo, and survives a page reload.

### ★ Grey-box milestone (target Saturday ~19:00)

Push, then the director and the playtester play the whole game for 20 minutes. Fix anything that blocks an ending **before** starting the art pass.

## Phase 6 — Art pass (≈ 4 h) — *assets can be prepared in parallel from Phase 1 on*

Follow `docs/ASSETS.md`. In priority order:
1. **Lighting and fog** for both times (biggest visual win per minute): fog, gas lamp point lights, warm windows, colour grade/vignette/grain pass for the past; sun, sky, clean grade for the present.
2. **Textures** on the blockout (cobbles, brick, timber, paving, glass) — Higgsfield seamless textures.
3. **Characters and animals** (free rigged packs; idle/walk/run; recolour and attach hats per role).
4. **Key props** (lorry, crane, camera on tripod, carts, crates, barrels, lamps, barge, booth).
5. **Present-day dressing** models/art (statues, signs, posters, mural, crate tower, port containers).
6. Transitions polished (radial distortion + fog burst), title screen art, gallery frame, plaque art.

**Done when:** the game looks like the mood frames in spirit, runs at ≥ 30 fps on a laptop with integrated graphics, and the total download is under 40 MB.

## Phase 7 — Audio (≈ 1.5 h) — *sourcing can happen in parallel*

- `core/audio.js` manager with master/music/SFX volumes (settings + saved).
- Past ambience, present ambience, both music tracks, ending sting.
- All interaction and chain-reaction SFX, last-10-seconds ticking, the photographer's countdown, shutter click, travel whoosh.
- Voice lines from Higgsfield (see ASSETS.md §4.3).
- Audio unlocks on the first click (browser autoplay rules).

**Done when:** every action and reaction has a sound, nothing is too loud, and the volume sliders work.

## Phase 8 — Title, menus, onboarding, polish (≈ 1.5 h)

- Title screen (foggy flyover + title art), Start/Continue, Endings (n/12), Settings (volumes, sensitivity, invert Y), Credits (team + asset licences).
- Pause menu.
- First-run hints.
- Loading bar.
- Small juice: camera shake on the crate smash and lorry splash, dust/splinter particles, the flash bloom.

**Done when:** a first-time player understands what to do within 15 seconds without anyone explaining it.

## Phase 9 — Bug bash, performance, submission (until Sunday 07:00, then submit)

- Work through GitHub issues from the playtester, most severe first (crashes/blocked endings → wrong endings → visual glitches).
- Performance check on the weakest laptop on the team; lower shadow map / pixel ratio / point light count if needed.
- Test in **Chrome, Firefox and Edge**, at 1366×768 and 1920×1080.
- **07:00 feature freeze.** Final build, final push, confirm the Render URL works in a private window.
- Update `README.md` with the final link, controls and credits.
- **Submit the link by 08:30.**

---

## Stretch goals (only after the 07:00-safe version is deployed, never before)

See GAME_DESIGN §14: combined endings → landlady gossip hints → view-cone accessibility option → more interactions → gamepad → trailer.

## Things that are NOT allowed to slip

1. All 12 endings reachable by playing.
2. No crash, no soft-lock (the player can always reach the booth / the run always ends at 60 s).
3. The Render link works for someone who has never seen the game.
