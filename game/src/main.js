// main.js — Tumbleworks bootstrap and simulation core. matter-js (loaded
// as a classic script before this module) does the physics; this file owns
// the shared game state, the fixed-step loop, bomb fuses, car driving,
// collision sounds and the wiring between the toolbar, the tools, the
// renderer and the scenes.

const { Engine, Composite, Events } = window.Matter;

import { createEffects, explode, stepEffects } from './effects.js';
import { makeBall, makeBomb, makeCrate, makePlank, makePolygon, makeWheel, makeRng, settleSpin } from './materials.js';
import { buildCar, buildWreckingBall, driveCar } from './vehicles.js';
import { addBounds, bridgeCrossed, layBridgeSpan, SCENE_BUILDERS } from './scenes.js';
import { createPointer, pointerDown, pointerMove, pointerUp } from './tools.js';
import { wireHud, refreshStats } from './hud.js';
import { wireKeys } from './input.js';
import { drawWorld } from './render.js';
import * as sfx from './audio.js';
import { stageShot } from './shots.js';

const STEP_MS = 1000 / 60;

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

const game = {
  canvas, ctx,
  W: 0, H: 0,
  engine: null, world: null,
  fx: createEffects(),
  pointer: createPointer(),
  nails: new Map(),
  ropes: new Set(),
  cars: [],
  tower: null,
  bridge: null,
  sceneKind: null,
  tool: 'drag',
  material: 'wood',
  armedSpawn: null,
  gravityDir: { x: 0, y: 1 },
  gravityStrength: 1,
  timeScale: 1,
  paused: false,
  dynamicCount: 0,
  fps: 60,
  frame: 0,
  messageEl: null,
  say(text) { if (this.messageEl) this.messageEl.textContent = text; },
};

// ---- world lifecycle ---------------------------------------------------

function resetWorld() {
  Composite.clear(game.world, false, true);
  game.cars = [];
  game.nails.clear();
  game.ropes.clear();
  game.tower = null;
  game.bridge = null;
  addBounds(game);
}

game.clearAll = function clearAll() {
  resetWorld();
  game.sceneKind = null;
};

game.loadScene = function loadScene(name) {
  resetWorld();
  const builder = SCENE_BUILDERS[name];
  if (!builder) return;
  const message = builder(game, makeRng(1234));
  game.say(message);
  refreshStats(game);
};

// ---- spawning and erasing ----------------------------------------------

game.spawnAt = function spawnAt(shape, x, y) {
  const mat = game.material;
  let body = null;
  switch (shape) {
    case 'crate': body = makeCrate(x, y, mat); break;
    case 'ball': body = makeBall(x, y, mat); break;
    case 'plank': body = makePlank(x, y, mat); break;
    case 'wheel': body = makeWheel(x, y, mat); break;
    case 'polygon': body = makePolygon(x, y, mat, Math.random); break;
    case 'bomb': body = makeBomb(x, y); break;
    case 'car': {
      const car = buildCar(x, y + 10, mat);
      Composite.add(game.world, car.all);
      game.cars.push(car);
      sfx.spawnPop();
      game.say('Car dropped. A and D drive it.');
      return;
    }
    case 'wrecking': {
      buildWreckingBall(game.world, x, Math.max(24, y - 120), 150, 27);
      sfx.spawnPop();
      game.say('Wrecking ball hung. Drag it back and let go.');
      return;
    }
    default: return;
  }
  settleSpin(body, Math.random);
  Composite.add(game.world, body);
  sfx.spawnPop();
};

game.requestSpawn = function requestSpawn(shape) {
  if (shape === 'car' || shape === 'wrecking') {
    game.armedSpawn = null;
    game.spawnAt(shape, game.W / 2, 90);
    return;
  }
  game.armedSpawn = shape;
  game.spawnAt(shape, game.W / 2 + (Math.random() * 60 - 30), 66);
  game.say(`${shape[0].toUpperCase() + shape.slice(1)} armed — click the stage to drop more, or pick a tool.`);
};

game.eraseBody = function eraseBody(body) {
  // Erasing any part of a car removes the whole car.
  const owner = game.cars.find((car) => car.all.includes(body));
  if (owner) {
    for (const part of owner.all) {
      if (part.position) Composite.remove(game.world, part);
      else Composite.remove(game.world, part);
    }
    game.cars = game.cars.filter((car) => car !== owner);
    sfx.eraseZap();
    return;
  }
  for (const c of Composite.allConstraints(game.world)) {
    if (c.bodyA === body || c.bodyB === body) {
      Composite.remove(game.world, c);
      game.ropes.delete(c);
    }
  }
  game.nails.delete(body.id);
  Composite.remove(game.world, body);
  sfx.eraseZap();
};

// ---- controls ------------------------------------------------------------

game.setTool = function setTool(tool) {
  game.tool = tool;
  game.armedSpawn = null;
  game.pointer.ropeFrom = null;
};

function applyGravity() {
  game.engine.gravity.x = game.gravityDir.x * game.gravityStrength;
  game.engine.gravity.y = game.gravityDir.y * game.gravityStrength;
}

game.setGravity = function setGravity(dir) {
  const dirs = {
    down: { x: 0, y: 1 }, up: { x: 0, y: -1 },
    left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, zero: { x: 0, y: 0 },
  };
  game.gravityDir = dirs[dir] || dirs.down;
  applyGravity();
  game.say(dir === 'zero' ? 'Zero-G: everything drifts.' : `Gravity pulls ${dir}.`);
};

game.setGravityStrength = function setGravityStrength(value) {
  game.gravityStrength = value;
  applyGravity();
};

game.setTime = function setTime(mode) {
  if (mode === 'pause') { game.paused = true; game.say('Paused. Space resumes.'); return; }
  game.paused = false;
  game.timeScale = mode === 'slow' ? 0.35 : mode === 'fast' ? 1.8 : 1;
};

game.togglePause = function togglePause() {
  game.paused = !game.paused;
  game.say(game.paused ? 'Paused. Space resumes.' : 'Rolling again.');
};

// ---- simulation ----------------------------------------------------------

function detonate(bomb) {
  const { x, y } = bomb.position;
  Composite.remove(game.world, bomb);
  explode(game.fx, game.world, x, y, { radius: 215, power: 30 });
  sfx.boomSound();
}

function stepPhysics() {
  Engine.update(game.engine, STEP_MS);
  for (const car of game.cars) driveCar(car);
  // Bomb fuses burn in steps; a lit bomb sparks as it goes.
  for (const body of Composite.allBodies(game.world)) {
    const tw = body.plugin && body.plugin.tw;
    if (tw && tw.kind === 'bomb' && tw.fuse >= 0) {
      tw.fuse -= 1;
      if (tw.fuse === 0) detonate(body);
    }
  }
  if (game.bridge && !game.bridge.crossed && game.frame % 12 === 0 && bridgeCrossed(game)) {
    sfx.successChime();
    game.say('It crossed! The bridge held. Now break it and build a better one.');
  }
  stepEffects(game.fx);
  game.frame += 1;
}

game.stepOnce = stepPhysics;

// ---- boot ------------------------------------------------------------------

function fitCanvas() {
  const wrap = document.getElementById('stage-wrap');
  const w = wrap.clientWidth;
  const h = wrap.clientHeight;
  if (w === game.W && h === game.H) return;
  game.W = w; game.H = h;
  canvas.width = w; canvas.height = h;
}

function init() {
  game.engine = Engine.create({ enableSleeping: false });
  game.engine.positionIterations = 8;
  game.engine.velocityIterations = 6;
  game.engine.constraintIterations = 4;
  game.world = game.engine.world;
  applyGravity();
  fitCanvas();
  resetWorld();

  Events.on(game.engine, 'collisionStart', (event) => {
    let hardest = 0;
    for (const pair of event.pairs) {
      const a = pair.bodyA; const b = pair.bodyB;
      const rel = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
      if (rel > hardest) hardest = rel;
    }
    if (hardest > 2.4) sfx.thud(hardest);
  });

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    pointerDown(game, { x: event.offsetX, y: event.offsetY });
  });
  canvas.addEventListener('pointermove', (event) => {
    pointerMove(game, { x: event.offsetX, y: event.offsetY });
  });
  canvas.addEventListener('pointerup', () => pointerUp(game));
  canvas.addEventListener('pointerleave', () => { game.pointer.inside = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  wireHud(game);
  wireKeys(game);
  window.__game = game; // dev affordance: inspect the live world from a console or a test script
  game.layBridgeSpan = layBridgeSpan; // same affordance for the staged span

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    stageShot(game, shot);
    drawWorld(game, game.frame);
    window.__shotReady = true;
    return;
  }

  game.loadScene('tower');
  game.say('Welcome to Tumbleworks. The tower is loaded and the bomb is placed — click the bomb at its base.');

  let last = performance.now();
  let accumulator = 0;
  const loop = (now) => {
    const delta = Math.min(100, now - last);
    last = now;
    if (delta > 0) game.fps += ((1000 / Math.max(1, delta)) - game.fps) * 0.06;
    if (!game.paused) {
      accumulator += delta * game.timeScale;
      let steps = 0;
      while (accumulator >= STEP_MS && steps < 5) {
        stepPhysics();
        accumulator -= STEP_MS;
        steps += 1;
      }
      if (steps === 5) accumulator = 0;
    }
    game.dynamicCount = Composite.allBodies(game.world).filter((b) => !b.isStatic).length;
    drawWorld(game, game.frame);
    if (game.frame % 15 === 0) refreshStats(game);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  window.__shotReady = true;
}

window.addEventListener('resize', () => {
  const had = game.sceneKind;
  fitCanvas();
  if (had) game.loadScene(had);
  else resetWorld();
});

init();
