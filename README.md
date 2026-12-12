# makefun-tidebound-reliquary

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/dedecuy/makefun-tidebound-reliquary/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/dedecuy/makefun-tidebound-reliquary/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Tidebound Reliquary** — an original roguelike deckbuilder beneath the waves. You are a relic diver descending nine drowned chambers: a branching map of guardian battles, elites, air pockets, a salvage stall run by an old turtle, mysteries and relic chests, ending at the vault of the Drowned Curator.

## How it plays

- **Deck:** start with 10 cards (Harpoon Jab, Shell Guard, Riptide, Lantern Flare). Draft 1 of 3 after every battle from a 20-card pool — attacks, skills and powers with Breath costs, rarities and upgrades.
- **Battle:** 3 Breath per turn, draw 5. Every guardian shows its next move as an **intent badge** (attack for N, raise Shell, gain Might, sap you with Weak), so each turn is a real decision. Statuses: Shell (block), Might, Weak, Exposed and Brine Rot damage-over-time.
- **Run:** choose your route on the chamber map, collect 6 possible relics, heal or hone cards at air pockets, buy and remove cards at the shop, and face elites and the 118-HP boss. Seeded runs (`?seed=123`), best-descent tracking, synthesised sound, keyboard play (1–9 cards, E end turn, Esc cancel, M mute).
- **Art:** every guardian is an original layered-SVG portrait; cards, map and UI are pure CSS/emoji. No image or audio files, no network requests.

## Run it

```sh
# play in a desktop browser (any static server works)
python3 -m http.server 8080 --directory game
# then open http://localhost:8080

# headless rule checks (map reachability, damage maths, battle simulation)
node tests/test-game.mjs

# build the make.fun dossier exactly as the grader does
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell and all styling
- `game/src/data.js` — cards, enemies, relics, map generation, pure rules (shared with tests)
- `game/src/main.js` — screens and battle/map/shop/event flow
- `game/src/art.js` — SVG guardian portraits and WebAudio sound effects
- `main.ts` + `vendor/makefun-game.ts` — make.fun hand-in program and vendored dossier library
- `screenshots/` — real browser renders of the game (cover battle, map, reward draft, victory)

MIT licensed.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
