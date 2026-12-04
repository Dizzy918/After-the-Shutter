# Writing notes — After the Shutter

Owned by the writer. Voices, decisions, alternatives and open questions.

## Fixed facts

- Date in the past: **7 May 1926**. The strike began at midnight on 3 May, so 7 May is its **fourth full day** (Alfie's headline is correct). Use the date everywhere.
- Place: a fictional wharf in Limehouse, East London, north bank of the Thames.
- Everyone and everything named is fictional: people, companies, pubs, newspapers.
- Fictional names in use: the *Evening Lantern* (newspaper), Marlowe & Sons (warehouse), the Drowned Anchor (pub, 1926) / The Anchor (gastropub, today), the Limehouse Hartigans (gang), Hartigan Holdings, Dockers' Gin, Limehouse Business Council.
- **Kearney's line (one wording everywhere):** "We are the tide, and the tide comes back." Used in the `take_notes` bark, `vo_kearney_improvise`, the I21 carved letters and the `the_speech` plaque.

## Voices

| Character | Voice | Notes |
|---|---|---|
| Walter Whitlock (photographer) | Fussy, impatient | Talks to his camera more than to people. |
| Jack Kearney (strike leader) | Passionate, rousing | Short, punchy, rhythmic lines. |
| Sgt Albert Hobbs | Gruff, tired, secretly soft | Wants a quiet afternoon and a cup of tea. |
| the Hon. Rupert Pemberton | Posh, flustered, decent | "I say", "frightfully", apologises a lot. |
| Silas Marlowe | Nervous, shifty | Over-explains; touches his pocket. |
| "Big" Tom Dunne | Booming | Mouth full of sandwich. |
| Mrs Nell Doyle | Sharp, warm | Calls everyone "love", misses nothing. |
| Con Hartigan | Smooth, quietly menacing | Polite. Never raises his voice. |
| Alfie Muggs | Fast, cheeky | Always selling, always moving. |
| PC Ned Barlow | Young, earnest | — |
| Biscuit (dog), Duchess (horse) | No lines | Barks and whinnies only. |

**1926 style:** British English, light slang only ("Oi", "love", "blimey", "guv'nor"), at most a dropped "h". Always readable.
**Present style:** crisp, modern, deadpan. Plaques read like real blue plaques; corporate signs like real marketing.

## Length limits (quick reference)

prompt ≤ 28 chars · blocked ≤ 32 chars · bark ≤ 12 words · caption beat ≤ 12 words (2–3 beats) · plaque.title ≤ 45 chars · plaque.text ≤ 140 chars · hint ≤ 70 chars (nudge, don't tell) · toasts ≤ 60 chars.

## Decisions

- 28 Nov: all character and place names kept as they are.
- 28 Nov: Kearney's take-notes bark and voice line are "Forget the paper. We are the tide, and the tide comes back!" (12 words).
- 28 Nov: I13 poster reads "THE LIMEHOUSE MYSTERY MAN — Exhibition Now Open" to match the ending name.
- 28 Nov: I18 banner says "DOCKERS'" (plural: he was the dockers' PM), not "DOCKER'S".
- 28 Nov: Gin plaque title is "DOCKERS' GIN" to match the sign (Marlowe lost the business, so his name doesn't go on it).
- 28 Nov: The Hobbs Jig happens **daily at 3pm**. The plaque and the I22 sign now agree. Before, the plaque said "every 7th of May" and the sign said "at 3pm".

- 28 Nov: Voice lines locked (ASSETS.md §4.3). Kearney's opener is "Brothers! They say we're holding London to ransom. London's holding us!". Big Tom says "OI! Who touched my lever? I'm on me lunch!" (bark updated too). Alfie's headline names the *Evening Lantern*. Walter's pose line stays.
- Voice ↔ text links to keep in sync later: `vo_alfie_headline` = first `ambient.alfieCalls` line, `vo_kearney_speech_1` = first `ambient.kearneySpeech` line, `vo_whitlock_countdown` = `countdown.photographer` (all in `data/text.json`, task 5). `vo_hobbs_oi` = `arrest.bark` (any constable can arrest, but the voice is Hobbs).

- 28 Nov: **Barks are spoken words only.** No "Name:" prefix, no quote marks, no stage directions. The game shows each bark in a speech bubble above the speaker's head (`src/ui/speech.js`), so a prefix would show up literally. Delivery notes live in ASSETS.md §4.3 only.
- 28 Nov: New barks: `steal_whistle` (Hobbs) "Lovely and quiet. Just how I like it."; `pick_pocket_owner` (Marlowe) "Did someone just… no. Nerves, Silas. Nerves."; `untie_horse` (narration) "Duchess snorts, but doesn't budge." `throw_ball` stays silent.
- 28 Nov: Prompts, blocked messages and item names reviewed and kept. All are within the limits.

- 28 Nov: `data/text.json` created. It holds the keys the code reads (`src/core/textDefaults.js`) plus every key from the handoff. Where the two disagreed, the code's meaning won: `title.endings` is the progress line "{found} of {total} endings found", and the menu label moved to `title.endingsMenu`; `hud.coin` is "{count} coin". The ambient lists exist under both names (`kearney` = `kearneySpeech`, and so on) and **must be kept identical**.
- First lines that must match the voice files: `ambient.kearney[0]` = `vo_kearney_speech_1`, `ambient.alfie[0]` = `vo_alfie_headline`, `countdown.photographer` = `vo_whitlock_countdown`.

## Renames

- 28 Nov: **Evening Courier → Evening Lantern** (a real *Halifax Evening Courier* exists). Changed in characters.json and ASSETS.md I3. Still to do: Alfie's call in `data/text.json` (task 5). GAME_DESIGN.md §4 and §6 still say "Courier"; that's the director's doc, and the data files are what count.

## Alternative captions (for the writer to pick)

Endings written 28 Nov. Picked versions are in `data/endings.json`; the options not chosen are kept here in case the in-game read changes our mind.

- **gin_scandal, beat 3:** ✔ "Now the dockers make the gin." · "The dockers took over. The gin got much better." · "The dockers took over his business."
- **docks_never_closed, beat 3:** ✔ "The docks never closed. Sorry, no luxury flats." · "The docks never closed. Limehouse still smells of tar." · "The docks never closed."
- **arrested, hint:** ✔ "Every constable wants an arrest before teatime." · "Light fingers. Heavy boots. Bad timing." · "The police are watching. Mostly."
- **nothing_changed:** ✔ plaque "HERITAGE CRANE / Restored 2011. Home to Reginald.", hint "Change nothing. Then look up." · old: empty title, "This crane is home to Reginald.", hint "Look up."

Other ending edits (28 Nov, writer may veto):
- prime_minister plaque title shortened to "RUPERT PEMBERTON, PRIME MINISTER 1946–55" (it was 49 chars; the limit is 45).
- empire plaque adds "owner of most of what you can see".
- the_crate plaque: nested single quotes replaced with "Crate of '26".
- gin_scandal plaque: "Founded the day a photograph caught the boss smuggling."
- bolting_horse plaque adds "And Biscuit, the dog who started it." (a dog sculpture stands at the statue's feet).
- strike_over plaque adds "Rest is a privilege, not a right." (aimed at the bosses).

## Requests for the director

- **I2 logo prompt bug (for assets):** it says the shutter iris replaces "the letter O in SHUTTER", but there's no O in AFTER THE SHUTTER. Suggestion: "a small camera-shutter iris symbol replacing the letter U in SHUTTER" (or set the iris between THE and SHUTTER).
- **Missing sign: "The Pemberton Arms"** (`pemberton_pub_sign` dressing in the `prime_minister` ending). No image is listed in ASSETS.md §3. Either the builder draws the text in code, or assets adds an image (e.g. I26 `sign_pemberton_arms.png`, modern pub fascia, text "THE PEMBERTON ARMS").
- **"Hartigan's …" shop signs** (`hartigan_signs`): only I14 exists. Suggested shop names, if they're drawn in code: "HARTIGAN'S COFFEE", "HARTIGAN'S BANK", "HARTIGAN'S GYM".
- **Bark speakers (for the builder, `src/npc/cast.js` → `BARK_SPEAKERS`):** please add `steal_whistle: 'sergeant'` and `pick_pocket_owner: 'owner'`, so those lines appear above Hobbs's and Marlowe's heads. Today they'd fall back to a toast. `untie_horse` should stay a toast (it's narration).
- **`untie_horse` bark:** "Duchess snorts, but doesn't budge." is only true when she *doesn't* bolt. Please skip that line when untying makes her bolt (the dog is already barking).
- **Optional:** `itemUses.blow_whistle` has no `bark` key (adding one is structural). The code already supports `use.bark`. If wanted: Hobbs, "That's not my whistle! …Is it?"
- **text.json, for the builder:**
  1. `ambient.kearneyImprovised` is new. It holds louder, improvised lines for **after** the notes are taken. Today `cast.js` uses `ambient.kearney` both before and after. Please switch to `kearneyImprovised` once `notesTaken` is true.
  2. `textDefaults.js` has Alfie saying "fifth day". text.json overrides it with "fourth day", but please fix the fallback too.
  3. These text.json keys aren't used by code yet: `title.gameTitle/endingsMenu/settings/credits/quit`, `hud.interactKey/useKey/dropKey/read/travel/travelAgain/boothReminder/noItem`, `firstRunHints`, `baselineIntro`, `travel.out/back`, `countdown`, `arrest`, `endingCard`, `gallery`, `settings`, `loading`, `credits`. Please read them from there instead of adding new fallback strings.
  4. Ambient lists are duplicated (code names + handoff names). If the builder settles on one set of names, tell the writer and the other set gets deleted.
- GAME_DESIGN.md still says "Evening Courier" (§4, §6). Update it if you want the doc to stay in sync.

## Open questions

- Team names and roles for the README and credits.

## Submission drafts

### One-sentence pitch

> After the Shutter is a 3D browser game in which sixty seconds of mischief on a 1926 London wharf rewrite the next hundred years, and a single photograph decides how.

### 100-word description (exactly 100 words, for the submission form)

> After the Shutter is a third-person 3D browser game about the butterfly effect. A time traveller has sixty seconds on a foggy Limehouse wharf in May 1926, during the General Strike. Untie a horse, steal a whistle, bribe a paperboy, pinch a speech. When the press photographer's flash fires, you're pulled back to the same wharf today, transformed by what you did: a gangster's skyscraper, a workers' gin distillery, a statue of a horse, a world without weekends. Fifteen small actions, twelve endings, all decided by cause and effect. Every run takes just one minute. Can you find them all?

### Five talking points (for the slides)

1. **The butterfly effect, made literal.** You get sixty seconds and one photograph. Every ending is a chain the player can read: a tiny action, what happened next, what that means today. Example: one coin to a paperboy → a fake "STRIKE OVER!" headline → the crowd goes home → weekends were never invented.
2. **One place, two times.** The 1926 wharf and today's riverside are built from the same map. You come back to the exact spot where you made the change and see it there: a statue, a skyscraper, a plaque telling the history you just wrote.
3. **Favourite ending: The Bolting Horse.** Throw a ball near a sleeping dog and untie the cart horse. The dog wakes, chases, barks; Duchess bolts straight through the police line and the strike is won. Today she stands in bronze, rearing, in the middle of the plaza. Two harmless actions, one historic result.
4. **Favourite ending: Nothing Changed… Almost.** Do nothing at all and the present looks the same, except for one pigeon in a tiny flat cap on the old crane. His name is Reginald, and there's a plaque. Even doing nothing has consequences.
5. **How we built it.** Four people, 36 hours, a browser link anyone can play. Three.js and Vite, no game engine. All story content (characters, interactions, endings, every line of text) lives in data files, so writing, art and code moved in parallel. Endings are decided by a small, unit-tested rule engine over game flags. 2D art and voices were generated with Higgsfield; 3D models and sounds come from free libraries. Every push to `main` deploys automatically.
