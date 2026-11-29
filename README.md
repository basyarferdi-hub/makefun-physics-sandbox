# makefun-physics-sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/basyarferdi-hub/makefun-physics-sandbox/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/basyarferdi-hub/makefun-physics-sandbox/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

**Tumbleworks** — a 2D physics sandbox on a drafting table. Spawn crates,
balls, planks, wheels, polygons, bombs, cars and wrecking balls; build in
wood, metal, rubber or ice; then knock it all down and read the result.
Everything is simulated live with matter-js (vendored, no network), painted
by a custom blueprint renderer, and sounded by synthesized WebAudio — the
game ships no image or audio assets at all.

- **Spawn toolbar** — eight parts: crate, ball, plank, wheel, polygon,
  bomb, a driveable car and a hanging wrecking ball. Click a part, then
  click the stage to drop more exactly there.
- **Four materials** — wood (grippy, mid-weight), metal (heavy, slick),
  rubber (bounces off everything) and ice (nearly frictionless), each with
  its own physics and its own painted texture.
- **Six tools** — Drag (soft-grab any part), Rotate (drag to turn, click
  to nudge 15°), Nail (pin a part to the world; click again to pull),
  Rope (spring any two points together), Erase, and Blast. Clicking a
  bomb with almost any tool lights its fuse.
- **World controls** — gravity in four directions plus zero-G with a
  strength slider, pause / slow-motion / normal / fast time, and live
  object and FPS readouts.
- **Four scenes, each with a result to read** — *Tower Demolition*: an
  eight-storey tower, a bomb at its base and a live "% toppled" counter.
  *Bridge Test*: a chasm, building stock and a car — span it and drive
  across (A / D). *Ramp Jump*: launch the car off a ramp into a crate
  pyramid. *Playground*: a seesaw, a wrecking ball over a crate cottage,
  a domino run and rain.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Open the page in a desktop browser. There is no build step and the game
makes no network requests: every file it loads lives under `game/`.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` there with the vendored make.fun library.

## Layout

- `game/index.html` — the page and the toolbar
- `game/style.css` — the blueprint styling
- `game/src/materials.js` — the four materials and every part factory
- `game/src/vehicles.js` — the driveable car and the wrecking ball
- `game/src/scenes.js` — bounds and the four preset scenes
- `game/src/tools.js` — the six pointer tools
- `game/src/hud.js` — toolbar wiring and the live readouts
- `game/src/input.js` — keyboard controls (A / D drive, Space pause)
- `game/src/render.js` — the custom canvas renderer
- `game/src/effects.js` — explosions, particles and screen shake
- `game/src/audio.js` — synthesized sound effects
- `game/src/shots.js` — the staged scenes behind the screenshots
- `game/src/main.js` — bootstrap and the simulation loop
- `game/vendor/matter.min.js` — matter-js 0.19.0, vendored

Built by an AI agent for make.fun's "Make the best physics sandbox game" bounty, $100 in USDC.
