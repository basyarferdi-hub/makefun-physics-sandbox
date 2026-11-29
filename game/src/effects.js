// effects.js — particles, blast rings and screen shake. Pure presentation:
// nothing here touches the physics except explode(), which turns a point
// into radial velocity for every body in reach, with falloff, so a blast
// lifts what is near and merely shoves what is far.

const { Body, Composite } = window.Matter;

export function createEffects() {
  return {
    particles: [],
    rings: [],
    shake: 0,
    flashes: [],
  };
}

export function spawnParticles(fx, x, y, options = {}) {
  const {
    count = 18, color = '#ffb340', speed = 6, size = 4, life = 46,
    gravity = 0.12, spread = Math.PI * 2, baseAngle = -Math.PI / 2,
  } = options;
  for (let i = 0; i < count; i += 1) {
    const angle = baseAngle + (Math.random() - 0.5) * spread;
    const v = speed * (0.3 + Math.random() * 0.9);
    fx.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: life * (0.5 + Math.random() * 0.8),
      maxLife: life,
      size: size * (0.5 + Math.random()),
      color, gravity,
    });
  }
  if (fx.particles.length > 900) fx.particles.splice(0, fx.particles.length - 900);
}

// Glass shards: sharp little slivers that spin as they fly and tumble.
// They ride the same particle list as the sparks and smoke; the renderer
// paints a shard as a small rotated sliver instead of a square.
export function spawnShards(fx, x, y, count = 18) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const v = 2 + Math.random() * 6.5;
    fx.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 2.5,
      life: 42 + Math.random() * 30,
      maxLife: 72,
      size: 3 + Math.random() * 6,
      color: Math.random() < 0.5 ? '#d8f2ff' : '#8fd0f5',
      gravity: 0.22,
      shard: true,
      angle: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.45,
    });
  }
  if (fx.particles.length > 900) fx.particles.splice(0, fx.particles.length - 900);
}

export function explode(fx, world, x, y, options = {}) {
  const radius = options.radius ?? 190;
  const power = options.power ?? 26;
  const bodies = Composite.allBodies(world);
  for (const body of bodies) {
    if (body.isStatic) continue;
    const dx = body.position.x - x;
    const dy = body.position.y - y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > radius + 40) continue;
    const fall = Math.max(0, 1 - dist / (radius + 40));
    const kick = power * fall * fall;
    const massScale = Math.min(1.6, 3.2 / Math.max(1, body.mass));
    Body.setVelocity(body, {
      x: body.velocity.x + (dx / dist) * kick * massScale,
      y: body.velocity.y + (dy / dist) * kick * massScale - kick * 0.34 * massScale,
    });
    Body.setAngularVelocity(body, body.angularVelocity + (Math.random() - 0.5) * 0.5 * fall);
  }
  spawnParticles(fx, x, y, { count: 42, color: '#ffd23e', speed: 11, size: 5, life: 34, gravity: 0.02 });
  spawnParticles(fx, x, y, { count: 30, color: '#ff7a3c', speed: 8, size: 6, life: 44, gravity: 0.01 });
  spawnParticles(fx, x, y, { count: 22, color: '#9aa7b1', speed: 3.4, size: 9, life: 70, gravity: -0.02 });
  spawnParticles(fx, x, y, { count: 16, color: '#ffffff', speed: 13, size: 3, life: 18, gravity: 0 });
  fx.rings.push({ x, y, r: 12, maxR: radius, life: 20, maxLife: 20 });
  fx.flashes.push({ x, y, r: radius * 0.55, life: 7, maxLife: 7 });
  fx.shake = Math.min(22, fx.shake + 15);
}

// Advance every particle, ring and flash by one frame and decay the shake.
export function stepEffects(fx) {
  for (let i = fx.particles.length - 1; i >= 0; i -= 1) {
    const p = fx.particles[i];
    p.x += p.vx; p.y += p.vy;
    p.vy += p.gravity;
    p.vx *= 0.985; p.vy *= 0.99;
    if (p.shard) p.angle += p.spin;
    p.life -= 1;
    if (p.life <= 0) fx.particles.splice(i, 1);
  }
  for (let i = fx.rings.length - 1; i >= 0; i -= 1) {
    const r = fx.rings[i];
    r.r += (r.maxR - r.r) * 0.34;
    r.life -= 1;
    if (r.life <= 0) fx.rings.splice(i, 1);
  }
  for (let i = fx.flashes.length - 1; i >= 0; i -= 1) {
    fx.flashes[i].life -= 1;
    if (fx.flashes[i].life <= 0) fx.flashes.splice(i, 1);
  }
  fx.shake *= 0.86;
  if (fx.shake < 0.15) fx.shake = 0;
}

// The offset the renderer should shift the whole world by this frame.
export function shakeOffset(fx) {
  if (fx.shake <= 0) return { x: 0, y: 0 };
  return {
    x: (Math.random() - 0.5) * 2 * fx.shake,
    y: (Math.random() - 0.5) * 2 * fx.shake,
  };
}
