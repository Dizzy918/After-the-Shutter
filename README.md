# After the Shutter

**Sixty seconds in 1926. One photograph. A hundred years of consequences.**

A time machine drops you onto a foggy Limehouse wharf on 7 May 1926, in the middle of the General Strike, for exactly sixty seconds. Steal a sergeant's whistle, untie a cart horse, bribe a paperboy, buy a bottle of gin. Then the press photographer's flash goes off, and you're pulled back to the same wharf today, changed by what you did. A thrown ball can win a strike. A stolen key can build an empire. Fifteen small actions, twelve endings: can you find them all?

Made in 33 hours for **Amusnet Hackathon 2.0** on the theme **the butterfly effect**, where it took **1st place**. A desktop version in Unity 6, with 19 endings, followed.

**Play:** https://after-the-shutter.onrender.com (Chrome, Edge or Firefox on a laptop/desktop; keyboard and mouse)

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look (click the game to capture the mouse) |
| Shift | Sprint |
| E | Interact |
| F | Use held item |
| Q | Drop held item |
| Esc | Pause |
| R | Go back again (on the ending screen: straight into a new run) |

**Gamepad** (standard layout): left stick move, right stick look, A interact, X use item, B drop, Y ask for gossip (in front of the landlady), LB/RB sprint, Start pause, Back/Select go back again from the ending screen. In menus: D-pad to choose, A to press.

**G** asks the landlady for gossip (hints for endings you haven't found). Settings has volume, mouse sensitivity, invert Y, and "Show where police can see".

## Built with

Three.js, Vite, cannon-es. 2D art and voices generated with Higgsfield. 3D models and sounds from free libraries — see `docs/ASSETS.md` for full credits and licences.

## Credits

Asset licences (from the licence log in `docs/ASSETS.md` §6):

- “Wild West Cart” by Anonymous (via Poly Pizza) (poly.pizza), CC-BY 3.0
- “Old Truck” by Don Carson (poly.pizza), CC-BY 3.0
- “Lamp post” by Poly by Google (poly.pizza), CC-BY 3.0
- “Crane” by J-Toastie (poly.pizza), CC-BY 3.0
- “Bicycle” by jeremy (poly.pizza), CC-BY 3.0
- team (AI-generated) — team-generated, Higgsfield trial: textures, images, voice
- Kenney — CC0 1.0: sfx, Nature Kit pot_large + tree_default
- The Playfair Display Project Authors — SIL OFL 1.1 (`fonts/OFL-PlayfairDisplay.txt`): fonts/PlayfairDisplay-latin.woff2
- The Inter Project Authors — SIL OFL 1.1 (`fonts/OFL-Inter.txt`): fonts/Inter-latin.woff2
- Quaternius — CC0 1.0: Man in Long Sleeves, Man in Suit, Woman in Dress, Woman Casual, Horse, Shiba Inu, Crate, Barrel, Bags, Cart, Boat, Container Red, Bench, Table Round Small, Chair
- ambientCG (Lennart Demes) — CC0 1.0: textures
- team (derived) — same as T1–T6: textures/{cobbles_wet_1926,granite_quay,brick_soot_1926,brick_red_1926,timber_dock,crate_wood}_normal.jpg

The Credits screen in the game (title → Credits) lists the same.

## Team

Made by a team of four for **Amusnet Hackathon 2.0**, where it took **1st place**.

## For developers

See `CLAUDE.md` and `docs/` (`GAME_DESIGN.md`, `BUILD_PLAN.md`, `ASSETS.md`).
