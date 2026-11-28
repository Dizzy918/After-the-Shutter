# Session handoff: After the Shutter

For the next Claude Code session, running **locally** on the director's computer in this repository.
Written Saturday 28 Nov 2026, late morning (Europe/Sofia). Read `CLAUDE.md` first; this file only adds
what happened in the last cloud session and what is left.

**Deadline:** Sunday 09:00 (Europe/Sofia). **Feature freeze:** Sunday 07:00. **Submit the link by 08:30.**
**Live game:** https://after-the-shutter.onrender.com (Render auto-deploys `main`).

---

## 1. Rules the director set (on top of CLAUDE.md)

1. **`git pull --rebase` before every step**, not only before pushing. Teammates push to `main` all the time.
2. **No Claude in the history, ever.** No `Co-Authored-By: Claude`, no "Generated with Claude", and the
   commit **author** must not be Claude either. Before the first commit, check `git config user.name`;
   it must be the person's own name (the director's GitHub account is `Dizzy918`).
3. Push finished, tested work straight to `main` (it is the demo). Before every push: `npm test` and
   `npm run build` must pass, and the game must load without console errors.
4. The director wants **igloo.inc-style** visuals (https://www.igloo.inc): crystalline 3D transitions,
   glowing particles, monospace HUD chrome, decoding text. The cloud session could not open that site
   (network blocked). Locally you can; look at it before adding more effects in that style.
5. Higgsfield is used **only for cutscene videos** (made by the assets teammate). Everything you play in is
   Three.js. No Unity: a port is not doable before the deadline (decided).

## 2. Team and who touches what

| Person / account | Role | Touches |
|---|---|---|
| Dizzy918 (Radoslav) | Director | Decides. The last cloud session committed as this account. |
| To6enceto | Builder (their own Claude, very active) | Most of `src/`. Also keeps `docs/OVERNIGHT_LOG.md`. |
| Maria Stephanova | Assets | `public/assets/`, `docs/ASSETS.md` §6–7, `MANIFEST.md` |
| Merdzhak | Writer | Text values in `data/*.json`, `data/text.json`, `docs/WRITING.md` |

**Two builders write code on `main`.** It already collided once (both built Phase 5 at the same time).
Agree a split with To6enceto before starting, e.g. *To6enceto: gameplay/NPCs; this session: visuals,
cinematics, performance*, or have one session code and the other only test and review.
Files both sides have edited: `src/main.js`, `src/core/game.js`, `src/world/fx.js`,
`src/world/colliders.js`, `src/world/materials.js`, `src/world/pastWorld.js`, `src/ui/title.js`.

## 3. State right now

- `main` at `0cc1fa0` or later: **89 tests pass**, build OK, about 11 MB download (budget 40 MB).
- All 12 endings reachable; full loop works: intro → title → present → travel → 1926 (60 s) → photo →
  back → changed present → gallery.
- Debug: `?debug` (panel and keys: T +10 s, Y end run, 1–9 0 - = jump to ending, C colliders, V view
  cones, P position). `?ending=<id>` opens an ending directly. `?nointro` skips the particle intro.
  In debug mode `window.game` is the game context (handy for scripted browser checks).

## 4. What the last (cloud) session added. Know these before changing nearby code

| Feature | Files | Notes |
|---|---|---|
| Particle intro and outro (butterfly → camera shutter, decoding text) | `src/cinematic/cinematic.js`, `particles.js`, `shapes.js`, `scramble.js`, `cinematic.css` | Intro plays on every load (click/any key skips). Outro plays from the Credits button, then the credits screen opens. To play it when all 12 endings are found: `game.cinematic.playOutro(cb)`. |
| Title HUD chrome and decoding button labels | `src/cinematic/chrome.js`, `chrome.css` | Corner brackets, live coordinates and a 1926 clock, a record light; every `.btn` decodes on hover. |
| Glass-shatter time travel | `src/world/shatter.js`, hooks in `game.js` (TRAVEL_OUT enter, SHUTTER enter, TRAVEL_BACK enter) and `main.js` (after the frame render) | Captures the last frame, cracks it, shards fly at the camera. One draw call. |
| Framed sash windows, two warm tones | `src/world/facade.js`, `materials.js` (`windowLitDim`, `windowFrame`) | |
| Gaslight haze cones | `src/world/lampHaze.js` | Additive and fades with distance (it must **not** use three's fog chunk; that turned it into white cones). |
| Title skips the 3D render behind the opaque art | `main.js`, `ui/title.js` (`coversScene`) | |
| Start always goes to the present (never straight to 1926); camera faces the plaza at the booth | `main.js` (onStart), `game.js` (`placePlayerAtBoothExit`, `PLAZA_VIEW`) | |
| **Performance pass for 1926** | see §5 | |
| Heads no longer keep turning | `src/npc/headLook.js` | The look is added on top of the animated pose; it now restores the clean pose first (same guard as `gestures.js`). |
| Chatting pair moved off the crane base | `src/npc/ambient.js` (`PRESENT_SPOTS`), test in `tests/present.test.js` | |
| Tall solid boxes block the camera by default | `src/world/colliders.js` (`addBox`: `blocksCamera` defaults to `maxY >= 2.2`) | |
| Dock plaque text | `data/endings.json` (`docks_never_closed`) | Now "Still working, a hundred years after the strike that saved it." The director asked; tell the writer. |

## 5. Performance: what was done and what to keep in mind

The draw calls in 1926 went from about 1000 per frame to about 130–280 (spikes about 440). Causes and fixes:

1. **River mirror** (`src/world/water.js`, three's `Water`): re-rendered the whole scene every frame at
   1024². It now renders at 512² every 3rd frame.
2. **Viewfinder** (`src/gameplay/viewfinder.js`): it re-rendered the scene and the shadow map every frame. It now
   renders every 3rd frame and reuses the shadow map.
3. **Outline pass** (`src/world/fx.js`): its hidden-edge depth prepass rendered the whole scene again; it is
   skipped (outlines show through walls, one colour).
4. **Static props baked** (`src/world/bake.js`, called in `pastWorld.js`): all flat-coloured, opaque,
   static meshes merge into one vertex-coloured mesh sharing `vertexColourMaterial`.
   **If you add a prop that moves or is looked up by name, add it to the `keep` set in
   `pastWorld.js`**, or it gets frozen into the merged mesh. Textured, emissive, transparent and
   skinned meshes are never baked.
5. **Shadow map** updates every other frame (`main.js`, `renderer.shadowMap.autoUpdate = false`).
6. **AO (GTAO) off in 1926** (`fx.js` → `GRADES.past.ao = 0`): it cost a second scene render and drew dark halos.

Still heavy: about 37 skinned people in 1926, ~70k scene triangles (doubled by the shadow pass), the
"life" extras (gulls, boats, window silhouettes) added after baking. The automatic quality step-down
(`src/core/quality.js`) only lowers pixel ratio, post-processing and shadow resolution. **Check fps on the
weakest laptop on the team** (Chrome, Firefox, Edge; 1366×768 and 1920×1080).

## 6. Open items (in rough priority order)

1. **Verify on a real GPU** (the cloud only had software rendering):
   - the black/glowing patches in 1926 are gone (To6enceto's sanitize pass before bloom and AO off should fix them);
   - fps in 1926 near the crowd and the photographer;
   - the shatter transition and the lamp haze look right at full speed.
2. **"Misplaced artifacts" and "map boundaries":** the director reported both, but the cloud session
   couldn't find concrete cases (no one inside walls, no escapes, edges closed). **Ask the director for
   screenshots or locations**, then fix.
3. **Realism without changing engine** (director asked about better graphics). Best value per hour:
   - image-based lighting (environment map from the sky, `PMREMGenerator`) so metal, glass and wet cobbles reflect;
   - normal/roughness maps on bricks, cobbles and timber (ask the assets teammate for maps);
   - baked AO (vertex AO or a lightmap computed once) instead of screen-space AO;
   - a short camera fly-over when arriving in each era.
4. **igloo.inc look:** open the site locally and match its feel more closely (transitions between eras,
   gallery and ending reveal are good candidates for crystalline/particle treatment).
5. Optional: play the outro automatically when the 12th ending is found (`game.cinematic.playOutro`).
6. Cutscene videos (Higgsfield, assets teammate): agreed spec MP4/H.264, 720p, 3–8 s, ≤ ~2 MB each, files
   `public/assets/video/intro.mp4`, `travel_out.mp4`, `travel_back.mp4`, `ending_<id>.mp4`. **No video
   player exists in code yet.** If the videos arrive, add a skippable full-screen player that falls back to
   the current effects when a file is missing.

## 7. Things the cloud session could not do (still need a person)

- Listen to the audio (levels, the shutter click in the intro).
- Test on real hardware and several browsers.
- Check Render's dashboard and deploy logs.
- Buy a domain (optional; Render supports one on the free plan).
- Submit the hackathon link and form.

## 8. Handy checks

```bash
npm test && npm run build      # must pass before every push
npm run dev                    # then open http://localhost:5173/?debug
```

Scripted browser check (Playwright is usually available): load `?debug&nointro`, wait for
`window.game.machine.name === 'TITLE'`, then drive it with `game.machine.go('TRAVEL_OUT')`,
`game.clock.end()`, `game.machine.jumpToEnding(id)`, and read `game.renderer.info.render.calls`
for draw calls. Watch the console for errors.
