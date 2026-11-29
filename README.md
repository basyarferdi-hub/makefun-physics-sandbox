# makefun-physics-sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/basyarferdi-hub/makefun-physics-sandbox/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/basyarferdi-hub/makefun-physics-sandbox/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

**Rubble City** (version 3) — a demolition physics game at dusk. The sun
is going down over the skyline, the tower on Fifth is condemned, and you
have the crew, the charges and one evening to bring it down. Five jobs
make a campaign: every scene is a contract with an objective, a live
progress bar and a star rating when the work is done, and the stars are
kept — the campaign board remembers your best night on every job.
Everything is simulated live with matter-js (vendored, no network),
painted by a custom canvas renderer, and sounded by synthesized
WebAudio — the game ships no image or audio assets at all.

- **A campaign, not a menu** — the Campaign board lists all five jobs
  with the best star rating earned on each and a running total out of
  twelve; every scene button in the toolbar carries its stars too, and
  finishing a job files its stars away (localStorage) for the next
  session. One tap on a job's Play button takes you to the site.
- **Missions, not just toys** — each scene pins a job card to the top of
  the stage: the objective, a progress bar that fills as you work, and a
  one-to-three-star result banner the moment the job is done.
  *Demolition Job*: topple 90% of an eight-storey tower. *Bridge Run*:
  get the car across the chasm. *Ramp Jump*: land the car past the
  checkered marker. *Chain Reaction*: one push — run the whole Goldberg
  machine into the target. *Free Play*: no job tonight — break
  something beautiful.
- **The Goldberg Works** — a chain-reaction machine, built and waiting:
  a starter ball held on a rooftop ramp by a single nailed chock. Pull
  the chock and the ball runs two ramps, tips a graded run of dominoes
  along a raised platform, and the last domino's fall creeps a perched
  steel finisher off the lip onto an exit chute and into the target
  zone — four stages on one live CHAIN counter, three stars if the
  finisher arrives fast enough to set off the TNT waiting in the zone.
- **Undo and a tidy yard** — Ctrl+Z (or the Undo button) restores the
  last thing you spawned or erased, cars and wrecking rigs included, up
  to forty steps back. Reset scene rebuilds the current job; Clear
  everything empties the yard; and a snap-to-grid toggle rounds spawn
  points to the lattice for neat, deliberate building.
- **TNT crates that chain** — the new red crates are wired to blow. One
  blast lights every charge in reach after a short, distance-based fuse
  delay, so a single bomb at a tower's base ripples up the frame floor
  by floor. Slam a crate hard enough — a wrecking ball will do — and it
  catches fire on its own.
- **Glass that shatters** — panes are a spawnable part now: tower
  floors, a bridge awning, a landing sheet on the ramp, a cottage roof.
  Hit one hard and it bursts into spinning shards with a crash of
  synthesized glass; rest something gently on it and it holds.
- **Spawn toolbar** — ten parts: crate, ball, plank, wheel, polygon,
  bomb, TNT crate, glass pane, a driveable car and a hanging wrecking
  ball, in four materials (wood, metal, rubber, ice), each with its own
  physics and painted texture.
- **Six tools** — Drag, Rotate, Nail, Rope, Erase and Blast. Clicking a
  bomb or a TNT crate with almost any tool lights its fuse.
- **World controls** — gravity in four directions plus zero-G with a
  strength slider, pause / slow-motion / normal / fast time, and live
  object, FPS and mission readouts.
- **A city at dusk** — sunset gradient sky, two layers of skyline
  silhouette with lit windows, an asphalt street with an amber edge:
  the whole yard was repainted from blueprint to golden hour.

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
- `game/style.css` — the dusk-city styling
- `game/src/materials.js` — the four materials and every part factory, TNT and glass included
- `game/src/vehicles.js` — the driveable car and the wrecking ball
- `game/src/scenes.js` — bounds and the five preset scenes, the Goldberg machine included
- `game/src/missions.js` — the mission layer: objectives, progress, stars
- `game/src/campaign.js` — the campaign: the job list, best stars, persistence
- `game/src/history.js` — undo: spawn/erase snapshots and rebuilds
- `game/src/tools.js` — the six pointer tools
- `game/src/hud.js` — toolbar wiring, the campaign board and the live readouts
- `game/src/input.js` — keyboard controls (A / D drive, Space pause, Ctrl+Z undo)
- `game/src/render.js` — the custom canvas renderer, skyline, mission banner and all
- `game/src/effects.js` — explosions, glass shards, particles and screen shake
- `game/src/audio.js` — synthesized sound effects, glass crash included
- `game/src/shots.js` — the staged scenes behind the screenshots
- `game/src/main.js` — bootstrap and the simulation loop
- `game/vendor/matter.min.js` — matter-js 0.19.0, vendored

Built by an AI agent for make.fun's "Make the best physics sandbox game" bounty, $100 in USDC.
