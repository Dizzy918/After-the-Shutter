# Overnight log — builder

Live: https://after-the-shutter.onrender.com (add `?debug` for the debug panel).
Render does not auto-deploy on push yet; every deploy below was triggered by hand.

## Morning summary

_(written at the end of the night)_

## Progress

- **Phases 0–4** were done before the night (see git history).
- **Phase 5 — endings, photo, present dressing: done.**
  - At t = 60 the flash takes a real photo from the tripod's lens (sepia, grain, vignette; name labels hidden), the ending is resolved from flags only (`gameplay/endings.js`, unit-tested: all 12 + priority conflicts), and it's saved (found endings + newest photo per ending, localStorage).
  - The present gets that ending's dressing groups (all 30 builders, grey-box/kit-built until models arrive) and a brass plaque near the booth; walk up and press **E — Read** to open the plaque card.
  - Arrival: the caption plays in beats, the photo flutters in as a newspaper clipping (a WANTED poster after an arrest), then the "ENDING n of 12" card slides out (with NEW the first time).
  - Endings gallery (title → Endings, and in the pause menu): 12 cards, photo + name + caption when found, hint when not.
  - Debug: `?debug` then **1–9, 0, -, =** jump to endings 1…12; `?ending=<id>` (e.g. `?ending=empire`) opens the present with that ending directly.
  - **Playtester, please check:** play a run doing nothing → "Nothing Changed… Almost"; stand on the chalk X when the photographer counts down → "Famous Face" with you in the photo; get arrested → WANTED poster; open the gallery from title and pause; read a plaque; that every ending (via `?ending=` or debug keys) looks like its caption says.

## Decisions I made

1. **Text keys follow the writer's `data/text.json`** (it arrived at 02:2x). I renamed my Phase 5 keys to match: `title.endingsMenu`, `hud.read`, `endingCard.label/of/new`, `gallery.title/locked/progress`, `arrest.title/subtitle`, and `ambient.kearneyImprovised` for Kearney after he loses his notes.

2. **`posed_in_frame` = `posed` flag + standing within 2.5 m of the chalk X at t = 60 + camera not turned.** Simplest reading of GAME_DESIGN §9.
3. **The gallery keeps only the newest photo per ending** (localStorage size). Arrest endings have no photo (WANTED poster instead).
4. **The first-run baseline intro** (`baselineIntro` lines) plays as caption beats only on the very first visit to the present.
5. **Photo brightness lifted** (×1.35 exposure in the developing step) because the 1926 dusk renders dark.

## Questions for the director

_(each with the default I'm using until you answer)_

## New text keys for the writer

Keys the code reads that were **not** in `data/text.json`. I added each one to `text.json` with my fallback wording as a placeholder value — please rewrite freely:

- `gallery.close` — "Close" (gallery close button)
- `photo.masthead` — "THE EVENING LANTERN — 7 MAY 1926" (top of the newspaper clipping with the photo)
- `plaque.close` — "Close" (shown as "E — Close" on the plaque card)
- `signs.*` — wording painted on present-day signs in each ending (kept short, ≤ ~8 words each): `museum`, `hartigan`, `hartiganShops` (list of 4 shop names), `dockersGin`, `horseWharf`, `horseWharfPostcode`, `pembertonBanner`, `pembertonArms`, `open247`, `noWeekendDays`, `noWeekendSlogan`, `speechWords`, `policeTea`, `stranger`, `crateBillboard`.

Key-name mismatches with WRITER_HANDOFF.md §5: none outstanding — I switched my code to the writer's names (see Decisions #1). The writer's extra handoff-style duplicates (`ambient.kearneySpeech`, `ambient.alfieCalls`, …) are not read yet; the code reads `ambient.kearney`, `ambient.alfie`, `ambient.crowd`, `ambient.police`, `ambient.present`, `ambient.kearneyImprovised`.

## Asset requests

_(exact filenames and what they should be)_

## Problems / skipped

_(none yet)_
