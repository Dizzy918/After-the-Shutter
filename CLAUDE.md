# CLAUDE.md — After the Shutter

You are the main builder of **After the Shutter**, a 3D third-person browser game made for a hackathon whose theme is **the butterfly effect**. You are running in VS Code on the machine of the team member who does the building. **Hard deadline: Sunday 09:00 (Europe/Sofia, UTC+2). Feature freeze: Sunday 07:00.** The deliverable is a **playable link** on Render.

Read these before doing anything:
1. `docs/GAME_DESIGN.md`: what the game is (the single source of truth).
2. `docs/BUILD_PLAN.md`: the phases, in order, each with a "done when" check.
3. `docs/ASSETS.md`: every model, texture, image, sound and voice line, with sources and Higgsfield prompts.
4. `data/*.json`: characters, interactions and endings. **Game content lives here, not in code.**

## How this team works

- **One builder.** All code is written here, by you, on this machine. Nobody else edits code, so there are no merge conflicts to plan around.
- **The person you are working with is the director.** They decide; you build. When something is ambiguous, prefer the simplest option that fits `GAME_DESIGN.md` and say what you chose. Ask only when the choice is expensive to undo.
- **Teammates outside VS Code:**
  - **Playtester**: plays every deploy and files **GitHub issues** (title, steps, expected, actual). Fix them by issue number when asked.
  - **Writer**: **owns all wording.** Edits the text values in `data/*.json` (names, prompts, barks, captions, plaques, hints) and owns `data/text.json`: every interface and ambient string (title menu, HUD labels, first-run hints, baseline intro, travel labels, photographer countdown, arrest screen, ending card, gallery, pause, settings, loading tips, ambient lines for Kearney/Alfie/crowd/police/present chatter, credits). Its structure is in `docs/WRITER_HANDOFF.md` §5. See "Text" below. Never rename `id` fields.
  - **Assets, sound and pitch**: **owns everything in `public/assets/` and all Higgsfield generation** (textures, images, voice lines), finds free models and sounds, and keeps the licence and generation logs in `docs/ASSETS.md` §6–7. See "Assets" below for what that means for you.
- **Commits and authorship.** Commit with the git identity already configured on this machine. **Do not add `Co-Authored-By` trailers, "Generated with Claude" lines or any other AI attribution to commit messages or pull request descriptions.** The team wants only its own names on the history. Use short, imperative messages: `Add interaction prompts`, `Fix arrest raycast through walls`.
- **Commit after every working step** (at least once per phase) and push to `main`. Render deploys `main` automatically, so **`main` must always build and run.** If you are trying something risky, use a branch.
- **Always `git pull --rebase` before pushing.** Teammates push to `main` too (assets in `public/assets/`, the writer's text in `data/*.json`). After the rebase, re-run `npm test` and `npm run build` if anything came in, then push.

## Tech stack (decided, do not change)

- **Three.js** (latest from npm) for 3D. **Vite** as dev server and bundler. **Plain JavaScript ES modules** (no TypeScript, no React, no game framework). JSDoc comments where types help.
- **cannon-es** only for the few physics props (ball, barrel, small crates, police helmets). The player and NPCs do **not** use the physics engine: use simple custom collision (capsule/cylinder vs axis-aligned boxes and circles) against a list of colliders built with the level.
- Models: **glTF/GLB**, loaded with `GLTFLoader` (+ `DRACOLoader`/`MeshoptDecoder` if compressed). Animations via `AnimationMixer`.
- Post-processing: three's `EffectComposer` with a small custom colour-grade/vignette/grain pass. Keep it cheap.
- Audio: Web Audio through three's `AudioListener`/`Audio`/`PositionalAudio`, wrapped in one `audio.js` manager.
- Save data: `localStorage` only (found endings, ending photos, first-run flag, settings). Wrap every access in `try/catch`.
- Hosting: **Render Static Site**. Build command `npm ci && npm run build`, publish directory `dist`. Auto-deploy on push to `main`.

## Commands

```bash
npm install          # once
npm run dev          # local dev server (Vite), open the printed URL
npm run build        # production build into dist/
npm run preview      # serve dist/ locally to check the production build
npm test             # unit tests (node:test) — ending resolver, flags, item rules
```

## Project structure

```
/
├─ CLAUDE.md
├─ README.md
├─ index.html
├─ package.json
├─ vite.config.js
├─ docs/                 GAME_DESIGN.md, BUILD_PLAN.md, ASSETS.md
├─ data/                 characters.json, interactions.json, endings.json  (imported by code)
├─ public/assets/
│  ├─ models/            *.glb (characters, animals, props)
│  ├─ textures/          *.jpg/*.png, power-of-two, ≤1024 px
│  ├─ images/            UI art, plaques, posters, title, gallery frame (from Higgsfield)
│  ├─ audio/             sfx/, music/, voice/  (*.mp3 or *.ogg)
│  └─ fonts/
├─ src/
│  ├─ main.js            boot, renderer, resize, main loop
│  ├─ core/              game.js (state machine), input.js, clock.js, save.js, audio.js, assets.js (loader + cache), debug.js
│  ├─ player/            player.js (movement, collision, item slot, coin), camera.js (third-person follow + wall pull-in)
│  ├─ world/             layout.js (all coordinates from GAME_DESIGN §5), colliders.js, past.js (build 1926), present.js (baseline + dressing groups), lighting.js (past/present light rigs, fog), fx.js (post-processing, transitions)
│  ├─ npc/               npc.js (base: model, animation, route following, facing), behaviours/ (dog.js, horse.js, police.js, crowd.js, paperboy.js, lorry.js, crane.js)
│  ├─ gameplay/          flags.js, interactions.js (data-driven prompts + effects), items.js, arrest.js, photo.js (render-to-texture + sepia), endings.js (pure resolver)
│  └─ ui/                hud.js, prompt.js, caption.js, endingCard.js, gallery.js, title.js, pause.js, toast.js, styles.css
└─ tests/                endings.test.js, flags.test.js, items.test.js
```

Keep files small and single-purpose. If a file passes ~400 lines, split it.

## Architecture rules

1. **State machine first.** `core/game.js` owns the states from GAME_DESIGN §3: `TITLE`, `PRESENT_BASELINE`, `TRAVEL_OUT`, `PAST`, `SHUTTER`, `TRAVEL_BACK`, `PRESENT_CHANGED`, `PAUSED`. Each state has `enter()`, `update(dt)`, `exit()`. Nothing else switches scenes.
2. **Two scenes, one layout.** The past and present are built from the same `world/layout.js` coordinates. The present is built once as a baseline; each ending only toggles or adds **dressing groups** (named exactly as in `data/endings.json` → `dressing`). `docks_never_closed` has `replacesBaseline: true` and hides the flats/towers.
3. **The past resets completely each run.** Prefer rebuilding run-state (flags, items, NPC positions/states, physics props, the coin) from data over trying to undo changes. Static geometry can be reused.
4. **Content is data. Never hard-code player-facing text.** Names, prompts, barks, captions, plaques, hints, conditions, positions and routes come from `data/*.json`; every other interface or ambient string comes from `data/text.json` through `t()` in `src/core/text.js` (see "Text" below).
5. **Endings are decided only by flags.** `gameplay/endings.js` exports a **pure** `resolveEnding(flags, endings)` that walks endings in priority order and evaluates each `condition` (support `&&`, `||`, `!`, parentheses, flag names and `true`). No DOM, no Three.js in that file. It must have unit tests covering every ending and the priority conflicts (for example: `gang_has_key` + `crate_dropped` → `empire`; `doors_unlocked` without `camera_turned` → not `gin_scandal`).
6. **Visual consequences are a bonus.** If the timer ends mid-animation, the ending is still correct because it comes from flags.
7. **One update loop.** `main.js` runs `requestAnimationFrame`, clamps `dt` to ≤ 0.05 s and calls the current state's `update(dt)`. Physics steps at a fixed 60 Hz.
8. **No globals except a single `game` context object** passed to systems (scene, camera, player, flags, audio, data, ui).
9. **Asset loading** goes through `core/assets.js` (cache, progress callback for the loading bar). Every model or texture has a **placeholder fallback** (coloured box/capsule) so a missing file never crashes the game. Load assets **by the filenames listed in `docs/ASSETS.md`** and keep the placeholder until the file actually appears.

## Debug tools (build these early in Phase 1; they save hours)

- `?debug` in the URL shows a small panel: FPS, current state, time left, all flags (clickable to toggle), player position.
- Keys in debug mode: **T** = add 10 s to the timer, **Y** = end the run now, **1–9, 0, -, =** = jump straight to ending 1…12 in the present, **C** = show colliders, **V** = show police view cones, **P** = print player position (for placing things).
- `?ending=<id>` in the URL loads the present directly with that ending's dressing. Use it to check every ending quickly.
- Strip nothing for production; debug is just hidden unless `?debug` is present.

## Testing

- **Unit tests** (`npm test`, node's built-in `node:test`): ending resolver (all 12 + conflicts), condition parser, item rules (one slot, swap drops the old item, coin spent only once).
- **Play check** after every phase: start → play a run → reach the expected ending. Use the `?debug` keys to force cases.
- **Headless check (optional but useful):** if a Playwright or browser MCP is available to you, load `npm run preview`, take screenshots of the past, the present and a few endings, and check the browser console for errors before pushing.
- **Before every push:** `npm run build` must succeed and the console must be free of errors on load.

## Performance budget (the judges will play on ordinary laptops)

- 60 fps target, never below 30 on integrated graphics at 1080p.
- ≤ 150k triangles in view, ≤ 120 draw calls (merge static geometry, use `InstancedMesh` for crowd, bollards, lamps, crates, windows).
- Textures ≤ 1024 px (≤ 2048 only for the title art); compress models (`npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp`).
- Total download ≤ 40 MB. Show a loading bar.
- Shadows: one shadow-casting light per scene (the sun in the present, a dim moon/sky light in the past), small shadow map (1024–2048). Gas lamps are point lights **without** shadows; at most ~8 point lights.
- `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))`.

## Assets — owned by the assets teammate

The assets teammate owns `public/assets/` and **all Higgsfield generation** (textures, images, voice lines). For you, the builder:

- **Do not generate assets yourself** (no Higgsfield or other image/voice/video generation), even though the Higgsfield tools may be available in this session.
- **Do not edit, add, rename or delete anything in `public/assets/`**, and **do not edit the logs in `docs/ASSETS.md` §6–7** (licence log, Higgsfield generation log). Code reads from `public/assets/`; it never writes there.
- **Load assets by the filenames in `docs/ASSETS.md`** (for example `public/assets/models/human.glb`, `public/assets/textures/cobbles_wet_1926.jpg`). If a file isn't there yet, **keep the code placeholder** and pick the file up automatically once it appears. Never block a phase on a missing asset.
- **Read `public/assets/MANIFEST.md`** before wiring in assets (and after every `git pull`). It holds the teammate's notes: missing animation clips, which materials can be recoloured, scale/orientation quirks, files that are temporary. Adapt the code to it; if something in it blocks you, tell the director instead of changing the asset.
- If you need an asset that doesn't exist or has the wrong shape, **tell the director** what you need (filename, what it should be) so they can pass it on.

## Text — owned by the writer

- **The writer owns all wording.** **Never edit text values in `data/*.json` yourself**, not even to fix a typo; tell the director instead.
- **Every UI and ambient string is loaded from `data/text.json`**, using the structure in `docs/WRITER_HANDOFF.md` §5, via `t('section.key', vars)` (one string) or `t.list('section.key')` (an array of lines, e.g. ambient chatter) from `src/core/text.js`. Nothing player-facing is written as a literal in code or HTML (debug-only tools excepted).
- **Fallbacks:** until `data/text.json` exists, or when a key is missing from it, `t()` falls back to `src/core/textDefaults.js`, the only place where fallback wording may live. The game must work with the file absent, partial or malformed.
- **Placeholders** use `{name}` syntax and are filled by code, e.g. `{found}/{total}` on the title and gallery. Keep the writer's placeholder names exactly as they are.
- **Need a new string?** Add the key to `data/text.json` with a placeholder value (or to `textDefaults.js` while `text.json` doesn't exist yet) and **tell the director the key**, so the writer can fill it in. Adding keys is fine; changing the writer's values is not.
- Style the writer follows (for your placeholders too): British English, 1920s flavour in the past, crisp modern tone in the present, captions ≤ 12 words per beat, no real people's names, funny but never cruel; nobody dies, no animal is harmed. Length limits are in `docs/WRITING.md`.

## When you finish a phase

1. `npm test` and `npm run build` pass.
2. Play it once end to end.
3. Commit, **`git pull --rebase`**, re-run tests/build if anything came in, then push to `main` (no AI attribution in the message).
4. Tell the director: what works, the Render link to try, what the playtester should focus on, and what is next in `docs/BUILD_PLAN.md`.
