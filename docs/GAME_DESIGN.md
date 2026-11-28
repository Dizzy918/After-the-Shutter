# After the Shutter — Game Design Document

> Hackathon theme: **the butterfly effect**. Deadline: **Sunday 09:00 (Europe/Sofia)**. Deliverable: **a playable link** (Three.js in the browser, hosted on Render).
>
> This document is the single source of truth for *what* the game is. `docs/BUILD_PLAN.md` says *in what order* to build it, `docs/ASSETS.md` says *what assets* it needs, and `CLAUDE.md` says *how* to write the code. All agreed decisions are here. If something is not here, keep it simple and ask the team before inventing new features.

---

## 1. One-paragraph pitch

A time machine throws you **one hundred years into the past for exactly sixty seconds**: a foggy Limehouse wharf on the River Thames in **May 1926, during the General Strike**. Striking dockers face a line of police guarding a lorry; a newspaper photographer is setting up the shot that will go down in history. You can do anything with your minute — steal a whistle, untie a horse, bribe a paperboy, buy a bottle of gin. **At second 60 the camera's shutter fires** and you are yanked back to the **present day**, to the very same wharf, now bright, modern and **changed by what you did**. Walk around, read the plaque, find out the chain of consequences — then step back into the time machine and try again. There are **12 endings** to discover.

## 2. Pillars

1. **Small cause, huge effect.** Every action is tiny and local; every ending is big, absurd or touching. The gap between the two is the joke and the point.
2. **Same place, two times.** The past and present are the same map. The player *walks through* the consequence, standing on the exact spot where they caused it.
3. **Sixty seconds is not enough.** A player can do roughly 5–8 things per run. Choosing is the game; replaying is the reward.
4. **Dark past, bright present.** 1926 is fog, dusk, gaslight and tension (a "Peaky Blinders"-like colour mood). The present is sunny, saturated and clean. The contrast sells the jump.
5. **Fully working beats big.** 15 interactions and 12 endings, all working, all polished. Extra features only if everything else is done.

## 3. Core loop

```
TITLE
  └─► (first run only) PRESENT_BASELINE — walk out of the booth onto the normal modern wharf, then step back into the booth
        └─► TRAVEL_OUT — flash, whoosh, fog
              └─► PAST (60 s) — act, cause chains, collect/use items
                    ├─ arrested early ─► SHUTTER skipped, straight to TRAVEL_BACK (ending 1)
                    └─ t = 60 ─► SHUTTER — white flash, shutter click, the 1926 photo freezes
                          └─► TRAVEL_BACK
                                └─► PRESENT_CHANGED — caption with the chain, free roam, plaque, ending card unlocked
                                      └─► walk into the booth ─► "Travel again" ─► TRAVEL_OUT (past resets completely)
```

- **Run length:** about 60 s in the past + as long as the player likes in the present.
- **The past always resets fully** at the start of each run (all characters, items, flags, the coin).
- **First run** shows the unchanged present first so the player knows what "normal" looks like. Later runs (and "Continue" from the title screen) skip straight to TRAVEL_OUT. The first-run flag is saved in `localStorage`.

## 4. Setting and story

- **Place:** a fictional wharf in **Limehouse, East London**, on the north bank of the Thames.
- **Time:** **May 1926**, during the **General Strike** (a real nine-day national strike, 3–12 May 1926). Docks are idle; volunteers, many from wealthy families, drive lorries to keep food moving, escorted by police.
- **The moment:** late afternoon turning into dusk, thick fog off the river. A crowd of striking dockers listens to their leader. A police line guards a lorry being loaded from a barge at the quay. Newspaper photographer **Walter Whitlock** of the (fictional) *Evening Courier* has set up his tripod to photograph the stand-off. **At second 60 his flash fires.** Whatever that photo shows — and whatever the player set in motion — becomes history.
- **Real backdrop, fictional people.** The strike and Limehouse are real; every character, business and newspaper is invented. Never name real people.
- **The player:** an **unnamed traveller** in a long dark coat with a leather satchel and brass goggles pushed up on the forehead. No dialogue, no backstory needed.
- **The time machine:** a **brass-and-copper booth** (think a phone box crossed with a diving bell) that stands in the **alley in the south-west corner** in the present. In 1926 the traveller appears in the same alley in a burst of light and fog; the booth itself is not in the past.

## 5. The map

### 5.1 Coordinate system

- Three.js default: **Y is up, units are metres.**
- **North (the river) is −Z.** East is +X.
- The playable wharf is about **40 × 38 m**: `x ∈ [−20, 20]`, `z ∈ [−18, 20]`. Walking across takes ~10 s at normal speed, ~7 s sprinting.
- The edges are closed by: the river (north), the warehouse (west), the pub and terraced buildings (east and south), a cart barricade at the south street exit, and fog beyond.

### 5.2 Layout (1926)

All positions are the centre of the object at ground level unless noted. These are a starting point — adjust for readability and sightlines, but keep the relationships (who can see whom, what is near what).

| Element | Position / extent | Notes |
|---|---|---|
| **Quay edge** | line `z = −18`, from `x = −20` to `x = 20` | Low granite edge with iron bollards. **No bollards between `x = 5` and `x = 11`** so the lorry can roll into the river. |
| **River Thames** | `z < −18`, water surface at `y = −2` | Fogged, dark, slowly moving. Not walkable (invisible wall at the quay, except the lorry). |
| **Barge** | `x −2…12`, `z −24…−20` | Moored, sacks of flour being unloaded into the lorry. |
| **Crane** | base `x −15…−11`, `z −16…−12`; cab at `y ≈ 10` | Iron dock crane. Its jib reaches over the wharf; a **crate hangs from the hook ~8 m above `(−4.5, 4)`**, which is directly in front of the photographer's lens. |
| **Crane lever** | `(−11, −13)` | On the east side of the crane base. Interaction target. |
| **Crane operator** | in the cab, `y ≈ 10` | Visible, waving/eating a sandwich. Not directly interactable (the lever is). |
| **Warehouse** (Marlowe & Sons) | `x −20…−11`, `z −10…10`, height 12 m | Brick. **Loading doors on the east wall at `x = −11`, `z −1…3`**, a hoist arm above them. Locked. Inside: stacked crates of smuggled gin. |
| **Warehouse owner** Silas Marlowe | `(−9.5, 4.5)`, facing east (towards the crowd) | Nervous, rich. The **warehouse key** is in his coat pocket. |
| **Horse** Duchess | tied to a post at `(−8.5, 12)`, cart behind her at `(−8.5, 14.5)` | Calm unless the dog barks at her. |
| **Photographer** Walter Whitlock | standing on a cart at `(−6, 6)`; camera on tripod at height ~2.2 m | Camera faces **north-east, towards `(7, −10)`** (the crowd, police line and lorry). |
| **Pose mark** | chalk X on the cobbles at `(−3, 2)` | Inside the camera's frame. Interaction target for "pose". |
| **Crate landing spot** | `(−4.5, 4)` | Where the dropped crate smashes — right in front of the lens. |
| **Strike leader** Jack Kearney | standing on stacked crates at `(−2, −5)`, height 1.5 m, facing east | Gestures while speaking. |
| **Speech notes** | lying on a crate beside him at `(−2.8, −4.2)` | Interaction target. |
| **Crowd of strikers** | ~16 background dockers in `x 0…10`, `z −6…0`, facing north | Not interactable. They react (cheer, murmur, scatter) to events. |
| **Police line** | 6 constables along `z = −9`, `x 2…13`, **all facing south** (towards the crowd) | Not interactable, but they **can see thefts** (arrest rule). Helmets are physics objects. |
| **Sergeant** Albert Hobbs | `(7.5, −10.5)`, just behind the line, **facing south** | Has a **whistle** on a chain. Approach him from behind (from the north, the lorry side) to steal it. |
| **The strip behind the police** | `z −11…−16`, `x 2…13` | The police face away from it — a natural "sneak" zone. Reach it from the west along the quay, past the dog. |
| **Lorry** (1920s flatbed) | centre `(8, −14)`, cab at the south end, tail towards the river | Being loaded from the barge. **Handbrake** reachable at the cab door. |
| **Volunteer driver** the Hon. Rupert Pemberton | sitting in the cab, door at `(9.5, −12)` | Young, posh, out of his depth. Interaction target. |
| **Dog** Biscuit | asleep on flour sacks at `(−7, −15)` | Wakes up for the ball. |
| **Ball** | in the gutter at `(−12.5, 14)` | Small leather ball. Item + physics object. |
| **Pub** The Drowned Anchor | `x 11…20`, `z 6…20`, door on the west wall at `(11, 11)` | Warm windows. |
| **Landlady** Mrs Nell Doyle | in the doorway, `(10, 11)` | Sells gin. |
| **Gang man** Cornelius "Con" Hartigan | leaning in the pub's shadow at `(10, 17)` | Of the (fictional) Limehouse Hartigans. Watches everything. |
| **Paperboy** Alfie Muggs | runs a loop: `(−6, 16) → (6, 16) → (9, 4) → (0, 1) → (−7, 9) → repeat`, ~3 m/s | Shouts the real headline ("Strike enters its fourth day!"). Interact when close. |
| **Patrolling constable** PC Ned Barlow | patrols `(−9, −6) → (−9, 12) → (4, 14) → (−9, 12) → (−9, −6)`, walking pace | Watches the warehouse front, so **picking Marlowe's pocket needs timing**. |
| **Arrival alley** | `x −20…−14`, `z 14…20` | Player spawns at `(−16, 17)` facing north-east. |
| **Terraced buildings** | along the south edge, `z 18…22` | Gap for the street exit at `x −4…4`, blocked by a cart barricade at `z = 20`. |
| **Physics props** | barrel at `(−9, −3)`; stack of 5 small crates at `(13, 4)` | Just for fun. |
| **Gas lamps** | ~8, spread around the wharf edges | The main warm light sources. |

### 5.3 The present (same layout, bright and clean)

The **baseline present** (what you see on the first run, and the base for every ending):

| 1926 | Present day |
|---|---|
| Cobbled wharf | Clean paved riverside plaza, planters with trees, benches |
| Quay edge with bollards | Riverside walkway with a glass/steel railing; a few original bollards kept as heritage |
| Barge | A moored water taxi / small party boat |
| Crane | **Kept as a heritage ornament**, freshly painted, with a small info plaque |
| Warehouse (Marlowe & Sons) | Converted into **"Marlowe Wharf" luxury flats**: big windows, balconies |
| The Drowned Anchor pub | Bright modern **gastropub "The Anchor"** with outdoor tables |
| Terraced houses, alley | Small shops and a coffee kiosk; the **time machine booth** stands in the alley at `(−17.5, 18.5)` |
| Fog beyond | **Glass skyscrapers** on the skyline (Docklands-style), blue sky |
| Crowd, police | Joggers, cyclists, tourists, office workers (simple walking NPCs) |

Each ending adds or swaps a **dressing group** on top of the baseline (see §8). Characters in the present are ambient only (no interactions), except the booth.

## 6. Cast

| ID | Name | Role | Where | Interactions |
|---|---|---|---|---|
| `photographer` | Walter Whitlock | Press photographer, *Evening Courier* | On the cart with the camera | Pose (via the mark), turn the camera |
| `leader` | Jack Kearney | Strike leader | On the crates | Take his speech notes |
| `sergeant` | Sergeant Albert Hobbs | Commands the police line | Behind the line | Steal whistle, give gin |
| `driver` | the Hon. Rupert Pemberton | Volunteer lorry driver | In the lorry cab | Persuade (needs the notes) |
| `owner` | Silas Marlowe | Warehouse owner, secret gin smuggler | Warehouse front | Pick his pocket (key) |
| `crane_op` | "Big" Tom Dunne | Crane operator | Crane cab | (via the lever) |
| `landlady` | Mrs Nell Doyle | Pub landlady | Pub door | Buy gin |
| `gang` | Cornelius "Con" Hartigan | Local gang boss | Pub shadow | Give him the key |
| `paperboy` | Alfie Muggs | Paperboy | Running loop | Bribe him |
| `dog` | Biscuit | Dock dog | Asleep on sacks | (via the ball) |
| `horse` | Duchess | Cart horse | Tied to post | Untie her |
| `constable_patrol` | PC Ned Barlow | Patrolling constable | Patrol route | None (watches for thieves) |
| `constables` | — | 6 constables in the line | Police line | None (watch for thieves) |
| `crowd` | — | ~16 striking dockers | Crowd area | None (react) |

The writer may rename anyone — names live in `data/characters.json` only.

## 7. Controls, items and rules

### 7.1 Controls (keyboard + mouse)

| Input | Action |
|---|---|
| **W A S D** | Move (relative to camera) |
| **Mouse** | Orbit the third-person camera (pointer lock; click the canvas to lock) |
| **Shift** (hold) | Sprint |
| **E** | Interact with the highlighted target |
| **F** | Use the held item (throw ball, blow whistle) |
| **Q** | Drop the held item |
| **Esc** | Pause menu (resume, endings gallery, settings, quit to title) |

Camera: third person, behind and slightly above the right shoulder, ~4 m back, smooth follow, **pulls in when blocked by walls** (raycast). Movement speed ~4 m/s walk, ~6.5 m/s sprint. No jumping, no stamina.

### 7.2 Items

- The player carries **one item at a time**. Picking up a new item **swaps**: the old one drops at the player's feet (and can be picked up again).
- Items: **ball**, **speech notes**, **whistle**, **warehouse key**, **gin bottle**.
- The **coin** is separate from the item slot. The player starts every run with **exactly one coin**. It buys **either** the gin **or** the paperboy's bribe.
- The HUD always shows the held item (icon + name) and whether the coin is still available.

### 7.3 Interaction rules

- Walk within **~2 m** of a target and roughly face it → an on-screen prompt appears: **"E — Untie horse"**. If a requirement is missing, the prompt shows why, greyed out: "Needs: the key", "You've no money".
- Each interaction plays a short action (~1 s) during which the player cannot move. Short is important: there are only 60 s.
- Every interaction **sets a flag** (true/false). Endings are decided only from flags (+ one position check, see pose).
- Each interaction can be done **once per run** (the prompt disappears afterwards), except picking up dropped items.

### 7.4 Arrest rule

- Two actions are **thefts**: *steal the whistle* and *pick Marlowe's pocket*.
- When a theft happens, check every police officer (6 line constables, the sergeant, PC Barlow). An officer **sees** the theft if: distance **< 10 m**, the player is within **±35°** of the officer's facing direction, and **no wall or large object blocks the line of sight** (raycast against colliders).
- If any officer sees it: the officer shouts **"Oi! You there!"**, a whistle blows, the screen fades to black over ~1.5 s, and the run ends immediately with **ending 1** (no photo, no 60-second wait).
- Stealing from the sergeant **from behind** (approaching from the lorry side) is safe because the whole line faces south. PC Barlow's patrol makes the pickpocket a timing puzzle.
- Optional debug: show officers' view cones.

### 7.5 The 60-second timer

- Big, clear countdown at the top centre of the screen (`0:60` → `0:00`).
- Background ambience gets tenser in the last 15 s; **ticking clock in the last 10 s**; the photographer counts down out loud in the last 3 s ("Hold still… three… two…").
- At 0: **white flash + shutter click**, gameplay freezes, the **photo is captured** (see §9), then TRAVEL_BACK.

## 8. Interactions (the final 15)

Every interaction is data in `data/interactions.json`. IDs below are the canonical ones.

| # | ID | Target / where | Prompt | Requires | Effect (flag + what happens in 1926) |
|---|---|---|---|---|---|
| 1 | `pose_for_photo` | Pose mark `(−3, 2)` | "Pose for the photo" | — | `posed = true`. Player strikes a pose. **Counts only if the player is within 2.5 m of the mark at t = 60 and the camera was not turned.** |
| 2 | `turn_camera` | Camera on the cart | "Turn the camera" | — | `camera_turned = true`. The tripod swings to face the **warehouse doors** (west). Walter, busy with his plates, doesn't notice. |
| 3 | `take_notes` | Notes on the crate by Kearney | "Take the speech notes" | — | `notes_taken = true`, item = **notes**. Kearney stumbles, then starts improvising — louder, more passionate (crowd cheers). Not a theft for the arrest rule. |
| 4 | `steal_whistle` | Sergeant Hobbs | "Steal the whistle" | — | **Theft.** `has_whistle`, item = **whistle**. |
| 5 | `give_gin_sergeant` | Sergeant Hobbs | "Offer the gin" | item = gin | `sergeant_drunk = true`. Gin consumed. Hobbs takes a long swig, then another, then starts swaying and humming, finally dances a little jig. |
| 6 | `release_handbrake` | Lorry cab door `(9.5, −12)` | "Release the handbrake" | — | `lorry_released = true`. The lorry rolls backwards off the quay into the Thames (~3 s, big splash). Pemberton jumps clear and stands dripping. |
| 7 | `persuade_driver` | Pemberton at the cab door | "Give him the speech" | item = notes | `driver_joined = true`. Notes consumed. He reads, is visibly moved, climbs down and joins the strikers. |
| 8 | `pick_pocket_owner` | Silas Marlowe | "Pick his pocket" | — | **Theft.** Item = **key**. |
| 9 | `unlock_doors` | Warehouse doors `(−11, 1)` | "Unlock the doors" | item = key | `doors_unlocked = true`. Doors swing open revealing stacked crates stamped "TEA" — with gin bottles visible. **The key stays in the player's hand.** |
| 10 | `pull_lever` | Crane lever `(−11, −13)` | "Pull the lever" | — | `crate_dropped = true`. The hanging crate falls and smashes at `(−4.5, 4)`, right in front of the camera lens. Splinters, shouting. Big Tom yells from the cab. |
| 11 | `buy_gin` | Mrs Doyle | "Buy gin (1 coin)" | coin | Coin spent, item = **gin**. "What'll it be? …Gin it is." |
| 12 | `give_key_gang` | Con Hartigan | "Give him the key" | item = key | `gang_has_key = true`. Key consumed. He tips his cap, smiles, and strolls towards the warehouse. |
| 13 | `bribe_paperboy` | Alfie (anywhere on his loop) | "Bribe him (1 coin)" | coin | `headline_shouted = true`. Coin spent. Alfie runs through the crowd shouting **"STRIKE OVER! STRIKE OVER!"**; the crowd murmurs and starts to drift away. |
| 14 | `throw_ball` | Use (F) while holding the ball | "F — Throw" | item = ball | Ball is thrown (physics). If it lands **within 15 m of the dog**, `dog_chased_ball = true`: Biscuit wakes, chases the ball, then runs barking at the horse. Duchess rears. |
| 15 | `untie_horse` | Duchess's post | "Untie the horse" | — | `horse_untied = true`. If the dog then barks at her (or already did), she **bolts** along `(−8.5, 12) → (0, −2) → (7, −9)` straight through the police line, scattering constables. |

**Item-use extras (not separate interactions):**
- **Whistle, F — "Blow the whistle":** `whistle_blown = true`. The police line breaks and runs towards the sound (they do not arrest you for it). After ~4 s, the strikers push the now-unguarded lorry into the Thames (same splash as #6).
- **Picking up the ball** is a generic item pickup (prompt "E — Pick up ball"), not one of the 15.

**Chain-reaction notes for implementation:**
- The dog → horse chain: the dog always runs ball → horse (fixed route). If the horse is untied **at any moment while or after the dog barks**, she bolts.
- Visual consequences in the past are a **bonus**. Endings are decided from flags only, so if the 60 s ends mid-animation, the ending is still correct.

## 9. The photograph

- The photographer's camera is a real Three.js `PerspectiveCamera` at the tripod position and facing direction (it rotates when `camera_turned`).
- At t = 60 (the flash), **render one frame from that camera into a render target**, apply a **sepia + grain + vignette** look, and keep it as an image (`canvas.toDataURL('image/jpeg', 0.8)`, ~640 px wide).
- This photo is shown: in the TRAVEL_BACK transition (flutters onto the screen like a newspaper clipping), on the **ending card**, and as the **thumbnail in the ending gallery** (saved in `localStorage`, one per ending, the most recent).
- If the run ended by arrest, there is no photo — use a "WANTED"-style mugshot card instead.

## 10. Endings

### 10.1 Resolution

At the end of the run, evaluate the endings **in priority order** and pick the **first whose condition is true**. Only one main ending per run (combined endings are on the stretch list).

| Priority | ID | Name | Condition |
|---|---|---|---|
| 1 | `arrested` | The Limehouse Mystery Man | `arrested` |
| 2 | `empire` | The Empire | `gang_has_key` |
| 3 | `the_crate` | The Crate | `crate_dropped` |
| 4 | `gin_scandal` | Gin Scandal | `doors_unlocked && camera_turned` |
| 5 | `bolting_horse` | The Bolting Horse | `horse_untied && dog_chased_ball` |
| 6 | `prime_minister` | Prime Minister Pemberton | `driver_joined` |
| 7 | `docks_never_closed` | The Docks Never Closed | `lorry_released \|\| whistle_blown` |
| 8 | `strike_over` | STRIKE OVER | `headline_shouted` |
| 9 | `the_speech` | The Speech | `notes_taken` |
| 10 | `dancing_sergeant` | The Dancing Sergeant | `sergeant_drunk` |
| 11 | `famous_face` | Famous Face | `posed_in_frame` — computed by code at t = 60 as `posed && !camera_turned && player within 2.5 m of the pose mark` |
| 12 | `nothing_changed` | Nothing Changed… Almost | always true (fallback) |

The resolver is a **pure function** `resolveEnding(flags, endingsData) → endingId`, unit-tested for every ending and for priority conflicts.

### 10.2 What each ending looks like

For each ending: the **caption** (shown on arrival in the present, ~6 s, 3 short beats), the **plaque** (a readable sign in the world near the change), and the **present-day dressing** (what changes on the baseline present). Text is a first draft — the writer owns it in `data/endings.json`.

**1. The Limehouse Mystery Man** (`arrested`)
- Caption: *You were arrested in 1926. → You vanished from your cell that same night. → A hundred years later, they're still looking.*
- Plaque (outside a small museum): "THE LIMEHOUSE MYSTERY MAN — Arrested on this wharf, 7 May 1926. Escaped a locked cell without trace. Identity unknown."
- Dressing: the ground floor of Marlowe Wharf is a **museum** with a big window display: a **waxwork of the traveller** (same model, goggles, posed behind glass, spotlit), a crowd of tourists photographing it, a poster "THE MYSTERY MAN — Exhibition".

**2. The Empire** (`empire`)
- Caption: *You gave Con Hartigan the key. → He emptied the warehouse, then bought the docks. → Then he bought London.*
- Plaque (on the statue's plinth): "CORNELIUS HARTIGAN, 1889–1971. Founder of Hartigan Holdings. 'Never waste an open door.'"
- Dressing: the tallest skyscraper is **matte black glass** with **HARTIGAN** in huge letters; a **bronze statue of Con Hartigan** (cap tipped) in the middle of the plaza; every shop sign says "Hartigan's …"; NPCs in dark suits.

**3. The Crate** (`the_crate`)
- Caption: *The crate ruined the most important photo of 1926. → It became a national joke. → Then an icon. → Then a skyscraper.*
- Plaque: "THE CRATE (2009). Inspired by the famous 'Crate of '26' photograph, taken on this spot."
- Dressing: a **huge crate-shaped glass tower** dominates the skyline (wood-slat-patterned facade); a giant blow-up of the 1926 photo (just a crate) on a billboard; tourists posing in front of a replica crate.

**4. Gin Scandal** (`gin_scandal`)
- Caption: *The photo caught Marlowe's smuggled gin. → He was ruined by Monday. → The dockers took over his business.*
- Plaque: "MARLOWE'S DOCKERS' GIN — Owned by its workers since 1926. Est. on the day of the photograph."
- Dressing: the warehouse is a famous **gin distillery** ("DOCKERS' GIN" sign, copper stills visible through windows); gin bottles with the sepia photo on the label stacked outside; a queue for distillery tours.

**5. The Bolting Horse** (`bolting_horse`)
- Caption: *The dog chased the ball. → The horse bolted through the police line. → The strike won — and London never forgot Duchess.*
- Plaque: "DUCHESS, 1918–1941. The horse who broke the line."
- Dressing: a **giant bronze horse statue** (rearing) in the centre of the plaza; the area's street signs read **"HORSE WHARF"**; a horse-themed café; a dog sculpture at the statue's feet.

**6. Prime Minister Pemberton** (`prime_minister`)
- Caption: *The Hon. Rupert Pemberton read a docker's speech. → He joined the strike that day. → Twenty years later, he was Prime Minister.*
- Plaque: "RT HON RUPERT PEMBERTON, Prime Minister 1946–1955. 'I came here to break a strike. I left to join one.'"
- Dressing: a **statue of Pemberton** in a driving coat, hand raised; banners "THE DOCKER'S PRIME MINISTER — 100 YEARS"; the gastropub is renamed "The Pemberton Arms".

**7. The Docks Never Closed** (`docks_never_closed`)
- Caption: *The lorry ended up in the Thames. → The strike won the day. → The docks never closed.*
- Plaque: "LIMEHOUSE DOCK — Still working, a hundred years after the strike that saved it."
- Dressing: **no luxury flats and no skyscrapers.** Instead a bright, busy **modern working port**: container stacks, a working modern crane, hi-vis dock workers, a cargo ship at the quay. (Swap the baseline set rather than adding to it.)

**8. STRIKE OVER** (`strike_over`)
- Caption: *Alfie shouted "STRIKE OVER!" → The crowd went home. → The strike collapsed, and weekends were never invented.*
- Plaque: "OPEN 7 DAYS. OPEN 24 HOURS. OPEN ALWAYS. — Limehouse Business Council"
- Dressing: the same bright present, but every sign reads **"OPEN 24/7"**; office workers slumped with coffee; a calendar billboard with **no Saturday or Sunday**; desks set up outdoors on the plaza.

**9. The Speech** (`the_speech`)
- Caption: *Kearney lost his notes. → He gave the speech of his life instead. → Schoolchildren still learn it by heart.*
- Plaque: "On this spot, 7 May 1926, Jack Kearney spoke without notes."
- Dressing: a line from the speech carved in **huge letters down the side of a glass tower**: "WE ARE THE TIDE, AND THE TIDE COMES BACK"; a school group with a teacher in front of it; a statue of Kearney on his crates.

**10. The Dancing Sergeant** (`dancing_sergeant`)
- Caption: *Sergeant Hobbs drank the gin. → The photo showed him dancing with the strikers. → London's police have been the friendliest in the world ever since.*
- Plaque: "THE HOBBS JIG — Performed by the Metropolitan Police every 7th of May."
- Dressing: **police officers dancing** a jig in a circle on the plaza (looping animation), handing out tea from a cart; bunting; a "POLICE TEA — FREE" stand.

**11. Famous Face** (`famous_face`)
- Caption: *You were in the most famous photo of 1926. → Nobody ever found out who you were. → Now your face is everywhere.*
- Plaque: "WHO IS THE STRANGER? — The unidentified figure in the Whitlock photograph (1926)."
- Dressing: **your silhouette with goggles** on posters, a **huge mural** on the flats, t-shirts at a kiosk, a coin-sized commemorative medallion; tourists wearing brass goggles.

**12. Nothing Changed… Almost** (`nothing_changed`)
- Caption: *Nothing changed. → Almost.*
- Plaque (tiny, on the heritage crane): "This crane is home to Reginald."
- Dressing: the baseline present, plus **one pigeon in a tiny flat cap** sitting on the heritage crane (with a looping head-bob). Players should have to look for it.

### 10.3 After the ending

- On arrival: the caption plays over the scene, the 1926 photo flutters in, then the **ending card** ("ENDING 5 / 12 — The Bolting Horse", NEW if first time) slides out. The player then **free-roams**.
- The **plaque** sits next to the change, glowing slightly, with an "E — Read" prompt.
- The **booth** in the alley shows "E — Travel again". A small HUD hint after ~20 s: "The booth is waiting in the alley."
- **Ending gallery** (from the pause menu and title): 12 cards; found ones show the photo, name and caption; unfound ones are dark silhouettes with a one-line **hint** (for example: "A horse can do a lot with a little encouragement."). Progress "5 / 12" on the title screen.

## 11. Interface

- **Title screen:** "AFTER THE SHUTTER" over a slow, foggy 1926 wharf flyover. Buttons: **Start** (or **Continue**), **Endings (n/12)**, **Settings** (master volume, music volume, mouse sensitivity, invert Y), **Credits**.
- **HUD (past):** timer (top centre), held item + coin (bottom left), interaction prompt (bottom centre), a subtle film-grain overlay.
- **HUD (present):** no timer; held item hidden; prompt only.
- **Pause menu:** Resume, Endings, Settings, Quit to title.
- **First-run hints (only on the first past run):** short toasts — "60 seconds. Change something.", "E to interact. Shift to sprint." — gone after 6 s.
- Typography: a 1920s serif/display font for titles and captions (free Google Font such as "Playfair Display" or "Abril Fatface"), a clean sans for HUD numbers.

## 12. Art direction

- **Style:** stylised low-poly models (simple faceted shapes, flat or lightly textured), made cinematic by **lighting, fog and colour grading**. Mood targets (do not aim for this level of detail):
  - 1926: https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261127_223059_7b95ca32-ed4a-4a7d-b93c-0c61a09f0167.png
  - Present: https://d8j0ntlcm91z4.cloudfront.net/user_3MhyWz42MjEgManZENOLc3W5smN/hf_20261127_223101_e233132b-62ef-427c-b146-31ebee16d3b8.png
- **1926 look:** grey late-afternoon to dusk; dense exponential fog (blue-grey); low cold ambient light; **warm amber point lights** from gas lamps and pub windows; wet, slightly reflective cobbles; **desaturated colour grade**, slight vignette and film grain; drifting fog/particles near the river; chimney smoke.
- **Present look:** clear blue sky, strong warm sun with soft shadows, light or no fog, **saturated clean colours**, crisp; glass reflects the sky.
- **Transitions:** TRAVEL_OUT/BACK = bright flash, a short radial "tearing" distortion and whoosh, fog burst; ~1.5 s each.
- **Colour palette (1926):** slate blue-grey, soot brown, wet black, brick red, **amber highlights**. **(Present):** sky blue, white, warm sandstone, leaf green, glass teal.

## 13. Audio

See `docs/ASSETS.md` §4 for the full list and sources. Rules:
- 1926 ambience loop + crowd murmur that reacts (cheers, gasps, scatter).
- Every interaction has a sound; every chain reaction has a sound (splash, whinny, barking, smash).
- Music: dark, slow 1920s jazz/strings in the past; light, bright track in the present; a short sting on each ending reveal.
- Voice lines are short one-liners only.
- All volumes go through one audio manager with master/music/SFX sliders.

## 14. Stretch goals (only after everything above works and is deployed)

In this order:
1. **Combined endings:** the main ending plus smaller extra changes from other true flags visible around the present.
2. **Landlady gossip** = in-game hints (an extra interaction: "Ask for gossip").
3. Officers' visible view cones as an optional accessibility setting.
4. More interactions / endings.
5. Gamepad support.
6. A short trailer video (Higgsfield video, covered by the trial).

## 15. Out of scope

Multiplayer, saving mid-run, dialogue trees, inventory beyond one slot, jumping/climbing, mobile/touch controls, voice acting beyond the short lines listed, procedural content.
