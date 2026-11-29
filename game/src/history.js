// history.js — undo for the builder's two destructive verbs: spawning
// and erasing. Every spawn and every erase is recorded as a small
// snapshot; Undo (the toolbar button, or Ctrl+Z) reverses the most
// recent one: a spawned part is taken back out, an erased part is
// rebuilt where it lay with the velocity it had. Cars are recorded as
// whole cars. Nails and ropes tied to a rebuilt part are not restored —
// the snapshot holds the part, not its rigging.

const { Bodies, Body, Composite } = window.Matter;
import {
  makeBall, makeBomb, makeCrate, makeGlassPane, makePlank, makePolygon,
  makeTntCrate, makeWheel,
} from './materials.js';
import { buildCar } from './vehicles.js';
import * as sfx from './audio.js';

const MAX_HISTORY = 40;

export function createHistory() {
  return { stack: [] };
}

function push(game, entry) {
  game.history.stack.push(entry);
  if (game.history.stack.length > MAX_HISTORY) game.history.stack.shift();
}

function snapOf(body) {
  const tw = body.plugin && body.plugin.tw;
  if (!tw) return null;
  return {
    kind: tw.kind, material: tw.material, w: tw.w, h: tw.h, r: tw.r, sides: tw.sides,
    x: body.position.x, y: body.position.y, angle: body.angle,
    vx: body.velocity.x, vy: body.velocity.y, av: body.angularVelocity,
  };
}

export function recordSpawnBody(game, body) {
  if (game.historyGuard) return;
  push(game, { type: 'spawn', body });
}

export function recordSpawnCar(game, car) {
  if (game.historyGuard) return;
  push(game, { type: 'spawn-car', car });
}

export function recordSpawnWrecking(game, parts) {
  if (game.historyGuard) return;
  push(game, { type: 'spawn-wrecking', parts });
}

export function recordEraseBody(game, body) {
  if (game.historyGuard) return;
  const snap = snapOf(body);
  if (snap) push(game, { type: 'erase', snap });
}

export function recordEraseCar(game, car) {
  if (game.historyGuard) return;
  push(game, {
    type: 'erase-car',
    x: car.chassis.position.x, y: car.chassis.position.y,
    material: (car.chassis.plugin.tw && car.chassis.plugin.tw.material) || 'metal',
  });
}

// Rebuild a body from its snapshot, factory-made where a factory exists
// so the part comes back with its real physics and paint.
function rebuild(snap) {
  let body = null;
  switch (snap.kind) {
    case 'crate': body = makeCrate(snap.x, snap.y, snap.material, snap.w || 46); break;
    case 'ball': body = makeBall(snap.x, snap.y, snap.material, snap.r || 22); break;
    case 'plank': body = makePlank(snap.x, snap.y, snap.material, snap.w || 128); break;
    case 'wheel': body = makeWheel(snap.x, snap.y, snap.material, snap.r || 27); break;
    case 'polygon':
      // makePolygon draws its side count from the rng; feed it the
      // midpoint of the band that yields the snapshot's side count.
      body = makePolygon(snap.x, snap.y, snap.material, () => ((snap.sides || 6) - 5 + 0.5) / 3, snap.r || 31);
      break;
    case 'bomb': body = makeBomb(snap.x, snap.y, snap.r || 21); break;
    case 'tnt': body = makeTntCrate(snap.x, snap.y, snap.w || 44); break;
    case 'glass': body = makeGlassPane(snap.x, snap.y, snap.w || 96, snap.h || 10); break;
    case 'domino': {
      body = Bodies.rectangle(snap.x, snap.y, snap.w || 14, snap.h || 66, {
        density: 0.0011, friction: 0.5, frictionStatic: 0.7, restitution: 0.05,
      });
      body.plugin = body.plugin || {};
      body.plugin.tw = { kind: 'domino', material: 'metal', w: snap.w || 14, h: snap.h || 66 };
      break;
    }
    default: return null;
  }
  Body.setAngle(body, snap.angle);
  Body.setVelocity(body, { x: snap.vx, y: snap.vy });
  Body.setAngularVelocity(body, snap.av);
  return body;
}

export function undoLast(game) {
  const entry = game.history.stack.pop();
  if (!entry) {
    game.say('Nothing to undo yet.');
    return;
  }
  game.historyGuard = true;
  try {
    if (entry.type === 'spawn') {
      if (Composite.allBodies(game.world).includes(entry.body)) game.eraseBody(entry.body);
      game.say('Undid the spawn.');
    } else if (entry.type === 'spawn-car') {
      const part = entry.car.all.find((p) => p.position);
      if (part && Composite.allBodies(game.world).includes(part)) game.eraseBody(part);
      game.say('Undid the car.');
    } else if (entry.type === 'spawn-wrecking') {
      for (const part of entry.parts) Composite.remove(game.world, part);
      game.say('Undid the wrecking ball.');
    } else if (entry.type === 'erase') {
      const body = rebuild(entry.snap);
      if (body) {
        Composite.add(game.world, body);
        game.say('Undid the erase — part restored where it lay.');
      }
    } else if (entry.type === 'erase-car') {
      const car = buildCar(entry.x, entry.y, entry.material);
      Composite.add(game.world, car.all);
      game.cars.push(car);
      game.say('Undid the erase — car restored.');
    }
  } finally {
    game.historyGuard = false;
  }
  sfx.uiClick();
}
