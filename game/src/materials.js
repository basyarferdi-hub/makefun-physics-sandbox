// materials.js — the four build materials and the factory for every
// spawnable part. Each material is a bundle of matter-js physics options
// plus the colours the renderer paints with, so a wooden crate and an ice
// crate behave as differently as they look.

const { Bodies, Body } = window.Matter;

export const MATERIALS = {
  wood: {
    label: 'Wood',
    density: 0.0012, friction: 0.62, frictionStatic: 0.9, restitution: 0.08,
    fill: '#b57e40', edge: '#7c5322', detail: '#8f6127', kind: 'grain',
  },
  metal: {
    label: 'Metal',
    density: 0.0042, friction: 0.38, frictionStatic: 0.6, restitution: 0.22,
    fill: '#a7bccb', edge: '#66798a', detail: '#8299ab', kind: 'rivets',
  },
  rubber: {
    label: 'Rubber',
    density: 0.0009, friction: 0.92, frictionStatic: 1.0, restitution: 0.94,
    fill: '#d94f6a', edge: '#9c2f47', detail: '#ef8299', kind: 'sheen',
  },
  ice: {
    label: 'Ice',
    density: 0.0008, friction: 0.02, frictionStatic: 0.05, restitution: 0.28,
    fill: '#b9e6ff', edge: '#6fb3dd', detail: '#e6f7ff', kind: 'frost',
  },
};

export const SHAPES = ['crate', 'ball', 'plank', 'wheel', 'polygon', 'bomb', 'car', 'wrecking'];

// Tag a body as a Tumbleworks part so the renderer, the tools and the
// scene trackers can tell what it is and what it is made of.
function tag(body, kind, materialKey, extra = {}) {
  body.plugin = body.plugin || {};
  body.plugin.tw = { kind, material: materialKey, born: performance.now(), ...extra };
  return body;
}

function physicsFor(materialKey) {
  const m = MATERIALS[materialKey] || MATERIALS.wood;
  return {
    density: m.density,
    friction: m.friction,
    frictionStatic: m.frictionStatic,
    restitution: m.restitution,
    frictionAir: 0.008,
  };
}

export function makeCrate(x, y, materialKey, size = 46) {
  const body = Bodies.rectangle(x, y, size, size, { ...physicsFor(materialKey), chamfer: { radius: 3 } });
  return tag(body, 'crate', materialKey, { w: size, h: size });
}

export function makeBall(x, y, materialKey, radius = 22) {
  const body = Bodies.circle(x, y, radius, { ...physicsFor(materialKey) });
  return tag(body, 'ball', materialKey, { r: radius });
}

export function makePlank(x, y, materialKey, length = 128) {
  const body = Bodies.rectangle(x, y, length, 18, { ...physicsFor(materialKey), chamfer: { radius: 4 } });
  return tag(body, 'plank', materialKey, { w: length, h: 18 });
}

export function makeWheel(x, y, materialKey, radius = 27) {
  // A wheel is a ball that grips: same round body, but the material's
  // friction is boosted so a driven wheel bites instead of spinning.
  const opts = physicsFor(materialKey);
  opts.friction = Math.min(1.4, opts.friction + 0.55);
  const body = Bodies.circle(x, y, radius, opts);
  return tag(body, 'wheel', materialKey, { r: radius });
}

export function makePolygon(x, y, materialKey, rng, radius = 31) {
  const sides = 5 + Math.floor(rng() * 3); // 5, 6 or 7 sides
  const body = Bodies.polygon(x, y, sides, radius, { ...physicsFor(materialKey) });
  return tag(body, 'polygon', materialKey, { r: radius, sides });
}

export function makeBomb(x, y, radius = 21) {
  const body = Bodies.circle(x, y, radius, {
    density: 0.0026, friction: 0.5, frictionStatic: 0.7, restitution: 0.3, frictionAir: 0.006,
  });
  return tag(body, 'bomb', 'bomb', { r: radius, fuse: -1 });
}

// Light a bomb's fuse: fuse counts down in simulation steps, then the
// bomb goes off. A bomb that is already lit ignores a second lighting.
export function lightFuse(bombBody) {
  const tw = bombBody.plugin && bombBody.plugin.tw;
  if (tw && tw.kind === 'bomb' && tw.fuse < 0) tw.fuse = 34;
}

// Small deterministic RNG (mulberry32) so staged scenes and screenshots
// come out the same on every run.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Give a body a nudge of spin so fresh spawns do not land in a dead,
// perfectly balanced pose.
export function settleSpin(body, rng) {
  Body.setAngularVelocity(body, (rng() - 0.5) * 0.06);
}
