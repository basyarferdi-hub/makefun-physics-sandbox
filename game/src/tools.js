// tools.js — the six pointer tools. One state machine over the canvas:
// drag moves parts with a soft constraint, rotate turns the part under
// the pointer, nail pins a part to the world (click again to pull the
// nail), rope springs two parts (or a part and the world) together,
// erase removes, and blast sets off an explosion where you click.
// Clicking a bomb with any tool but erase lights its fuse instead.

const { Bodies, Body, Composite, Constraint, Query } = window.Matter;
import { explode } from './effects.js';
import { chainLight, lightFuse } from './materials.js';
import * as sfx from './audio.js';

export function createPointer() {
  return {
    x: 0, y: 0, inside: false, down: false,
    drag: null,        // active drag constraint record
    rotate: null,      // active rotate record
    ropeFrom: null,    // first rope pick { body, point }
  };
}

function localPoint(body, worldPoint) {
  const cos = Math.cos(-body.angle);
  const sin = Math.sin(-body.angle);
  const dx = worldPoint.x - body.position.x;
  const dy = worldPoint.y - body.position.y;
  return { x: dx * cos - dy * sin, y: dx * sin + dy * cos };
}

function topBodyAt(game, point) {
  const bodies = Composite.allBodies(game.world).filter((b) => !b.isStatic);
  const hits = Query.point(bodies, point);
  return hits.length > 0 ? hits[hits.length - 1] : null;
}

function isExplosive(body) {
  const tw = body && body.plugin && body.plugin.tw;
  return !!tw && (tw.kind === 'bomb' || tw.kind === 'tnt');
}

export function pointerDown(game, point) {
  const p = game.pointer;
  p.down = true;
  sfx.ensureAudio();

  // An armed spawn shape places a part exactly here.
  if (game.armedSpawn) {
    game.spawnAt(game.armedSpawn, point.x, point.y);
    return;
  }

  const body = topBodyAt(game, point);

  if (game.tool === 'blast') {
    explode(game.fx, game.world, point.x, point.y, {});
    chainLight(game.world, point.x, point.y, 190);
    sfx.boomSound();
    return;
  }

  if (game.tool === 'erase') {
    if (body) game.eraseBody(body);
    return;
  }

  if (isExplosive(body) && game.tool !== 'nail') {
    lightFuse(body);
    sfx.fuseHiss();
    game.say('Fuse lit — stand back.');
    return;
  }

  switch (game.tool) {
    case 'drag': {
      if (!body) return;
      const constraint = Constraint.create({
        pointA: { x: point.x, y: point.y },
        bodyB: body,
        pointB: localPoint(body, point),
        stiffness: 0.12, damping: 0.06, length: 0,
      });
      Composite.add(game.world, constraint);
      p.drag = { constraint, body };
      Body.setVelocity(body, { x: body.velocity.x * 0.4, y: body.velocity.y * 0.4 });
      break;
    }
    case 'rotate': {
      if (!body) return;
      p.rotate = {
        body,
        startPointer: Math.atan2(point.y - body.position.y, point.x - body.position.x),
        startAngle: body.angle,
        moved: false,
      };
      break;
    }
    case 'nail': {
      if (!body) return;
      const existing = game.nails.get(body.id);
      if (existing) {
        Composite.remove(game.world, existing);
        game.nails.delete(body.id);
        sfx.nailClink();
        game.say('Nail pulled.');
        return;
      }
      const pin = Constraint.create({
        pointA: { x: point.x, y: point.y },
        bodyB: body,
        pointB: localPoint(body, point),
        stiffness: 0.9, length: 0, damping: 0.08,
      });
      Composite.add(game.world, pin);
      game.nails.set(body.id, pin);
      sfx.nailClink();
      game.say('Pinned. Click it again to pull the nail.');
      break;
    }
    case 'rope': {
      if (!p.ropeFrom) {
        p.ropeFrom = { body: body || null, point: { x: point.x, y: point.y } };
        game.say(body ? 'Rope tied here — click the other end.' : 'Rope anchored to the world — click a part to tie it to.');
        sfx.ropeCreak();
        return;
      }
      const from = p.ropeFrom;
      p.ropeFrom = null;
      const length = Math.hypot(point.x - from.point.x, point.y - from.point.y);
      if (length < 12) { game.say('Rope too short — picks cleared.'); return; }
      const rope = Constraint.create({
        bodyA: from.body || undefined,
        pointA: from.body ? localPoint(from.body, from.point) : from.point,
        bodyB: body || undefined,
        pointB: body ? localPoint(body, point) : { x: point.x, y: point.y },
        stiffness: 0.018, damping: 0.04, length: length * 0.96,
      });
      Composite.add(game.world, rope);
      game.ropes.add(rope);
      sfx.ropeCreak();
      game.say('Rope strung. It stretches, swings and can be erased by removing a part.');
      break;
    }
    default:
      break;
  }
}

export function pointerMove(game, point) {
  const p = game.pointer;
  p.x = point.x; p.y = point.y; p.inside = true;
  if (p.drag) {
    // With snap to grid on, the drag hand lands on grid points too, so a
    // part can be placed as precisely as it can be spawned.
    const gx = game.snapGrid ? Math.round(point.x / 23) * 23 : point.x;
    const gy = game.snapGrid ? Math.round(point.y / 23) * 23 : point.y;
    p.drag.constraint.pointA.x = gx;
    p.drag.constraint.pointA.y = gy;
  }
  if (p.rotate) {
    const { body } = p.rotate;
    const now = Math.atan2(point.y - body.position.y, point.x - body.position.x);
    let delta = now - p.rotate.startPointer;
    if (Math.abs(delta) > 0.02) p.rotate.moved = true;
    Body.setAngle(body, p.rotate.startAngle + delta);
    Body.setAngularVelocity(body, 0);
  }
  if (game.tool === 'erase' && p.down) {
    const body = topBodyAt(game, point);
    if (body) game.eraseBody(body);
  }
}

export function pointerUp(game) {
  const p = game.pointer;
  p.down = false;
  if (p.drag) {
    Composite.remove(game.world, p.drag.constraint);
    p.drag = null;
  }
  if (p.rotate) {
    if (!p.rotate.moved) {
      // A plain click nudges the part by 15 degrees.
      Body.setAngle(p.rotate.body, p.rotate.body.angle + Math.PI / 12);
    }
    p.rotate = null;
  }
}

// Throw away any half-finished rope pick (Esc, or switching tools).
export function cancelPicks(game) {
  game.pointer.ropeFrom = null;
  game.armedSpawn = null;
}
