// render.js — the blueprint renderer. matter-js does the physics; this
// file paints it: a drafting-table grid, hatched statics, and bodies drawn
// by material — wood with grain, metal with rivets, rubber with a sheen,
// ice with frost lines — plus ropes, nails, particles and blast rings.

const { Composite } = window.Matter;
import { MATERIALS } from './materials.js';
import { shakeOffset } from './effects.js';

function drawGrid(ctx, W, H) {
  ctx.fillStyle = '#0d2137';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(94, 168, 224, 0.07)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 32) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); }
  for (let y = 0; y <= H; y += 32) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(94, 168, 224, 0.13)';
  ctx.beginPath();
  for (let x = 0; x <= W; x += 128) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); }
  for (let y = 0; y <= H; y += 128) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); }
  ctx.stroke();
}

function pathOf(ctx, body) {
  const v = body.vertices;
  ctx.beginPath();
  ctx.moveTo(v[0].x, v[0].y);
  for (let i = 1; i < v.length; i += 1) ctx.lineTo(v[i].x, v[i].y);
  ctx.closePath();
}

function drawStatic(ctx, body) {
  const style = body.plugin.tw.style;
  pathOf(ctx, body);
  ctx.fillStyle = style === 'ground' ? '#17456e' : '#14365a';
  ctx.fill();
  ctx.save();
  ctx.clip();
  const b = body.bounds;
  ctx.strokeStyle = 'rgba(120, 190, 240, 0.20)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = b.min.x - (b.max.y - b.min.y); x < b.max.x; x += 16) {
    ctx.moveTo(x, b.max.y);
    ctx.lineTo(x + (b.max.y - b.min.y), b.min.y);
  }
  ctx.stroke();
  ctx.restore();
  pathOf(ctx, body);
  ctx.strokeStyle = '#3f83b8';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (style === 'ground') {
    ctx.strokeStyle = '#ffb340';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.min.x, b.min.y + 1);
    ctx.lineTo(b.max.x, b.min.y + 1);
    ctx.stroke();
  }
}

function drawMaterialBody(ctx, body) {
  const tw = body.plugin.tw;
  const mat = MATERIALS[tw.material] || MATERIALS.wood;
  pathOf(ctx, body);
  ctx.fillStyle = mat.fill;
  if (tw.material === 'ice') ctx.globalAlpha = 0.88;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = mat.edge;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.save();
  pathOf(ctx, body);
  ctx.clip();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  const r = Math.max(body.circleRadius || 0, 30);
  if (mat.kind === 'grain') {
    ctx.strokeStyle = mat.detail;
    ctx.lineWidth = 1.6;
    for (const off of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.moveTo(-r, off * r);
      ctx.bezierCurveTo(-r * 0.3, off * r + 3, r * 0.3, off * r - 3, r, off * r);
      ctx.stroke();
    }
  } else if (mat.kind === 'rivets') {
    ctx.fillStyle = mat.detail;
    for (const [dx, dy] of [[-0.62, -0.62], [0.62, -0.62], [-0.62, 0.62], [0.62, 0.62]]) {
      ctx.beginPath();
      ctx.arc(dx * r, dy * r, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mat.kind === 'sheen') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, Math.PI * 1.05, Math.PI * 1.5);
    ctx.stroke();
  } else if (mat.kind === 'frost') {
    ctx.strokeStyle = mat.detail;
    ctx.lineWidth = 1.4;
    for (const off of [-0.5, 0.05, 0.55]) {
      ctx.beginPath();
      ctx.moveTo(-r, off * r - r * 0.3);
      ctx.lineTo(r, off * r + r * 0.3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawBomb(ctx, body, frame) {
  const tw = body.plugin.tw;
  const { x, y } = body.position;
  const r = tw.r || 21;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#20242c';
  ctx.fill();
  ctx.strokeStyle = '#05070a';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = '#ffb340';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.66, body.angle, body.angle + Math.PI * 1.4);
  ctx.stroke();
  ctx.fillStyle = '#cfd8e0';
  ctx.font = 'bold 10px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('TNT', x, y + 3.5);
  // Fuse stub and, once lit, a sputtering spark and a shrinking ring.
  ctx.strokeStyle = '#8a6b3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + 5, y - r - 8, x + 10, y - r - 7);
  ctx.stroke();
  if (tw.fuse >= 0) {
    const sx = x + 10 + Math.sin(frame * 0.9) * 2;
    const sy = y - r - 7 + Math.cos(frame * 1.3) * 2;
    ctx.fillStyle = frame % 4 < 2 ? '#ffe66e' : '#ff9a3c';
    ctx.beginPath();
    ctx.arc(sx, sy, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 90, 60, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + (tw.fuse / 34) * Math.PI * 2);
    ctx.stroke();
  }
}

function drawCarPart(ctx, body) {
  const tw = body.plugin.tw;
  const { x, y } = body.position;
  if (tw.kind === 'car-wheel') {
    const r = tw.r || 19;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = '#1d2126';
    ctx.fill();
    ctx.strokeStyle = '#0a0c0e';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(body.angle);
    ctx.strokeStyle = '#aeb9c2';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, 0);
      ctx.lineTo(r * 0.7, 0);
      ctx.stroke();
      ctx.rotate(Math.PI / 3);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffb340';
    ctx.fill();
    return;
  }
  pathOf(ctx, body);
  ctx.fillStyle = tw.kind === 'car-cabin' ? '#7fb2dd' : '#e0563c';
  ctx.fill();
  ctx.strokeStyle = '#5d2318';
  if (tw.kind === 'car-cabin') ctx.strokeStyle = '#3c6488';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (tw.kind === 'car-chassis') {
    ctx.fillStyle = '#ffd9d0';
    ctx.beginPath();
    ctx.arc(x - 30, y - 2, 4, 0, Math.PI * 2);
    ctx.arc(x + 34, y - 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWreckingBall(ctx, body) {
  const { x, y } = body.position;
  const r = body.plugin.tw.r || 29;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#39424c';
  ctx.fill();
  ctx.strokeStyle = '#14181d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(x - r * 0.34, y - r * 0.36, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawConstraint(ctx, game, c) {
  const a = c.bodyA ? { x: c.bodyA.position.x + c.pointA.x, y: c.bodyA.position.y + c.pointA.y } : c.pointA;
  const b = c.bodyB ? { x: c.bodyB.position.x + c.pointB.x, y: c.bodyB.position.y + c.pointB.y } : c.pointB;
  if (game.ropes.has(c)) {
    // A rope sags: draw it as a shallow curve through a dipped midpoint.
    const midX = (a.x + b.x) / 2;
    const midY = (a.y + b.y) / 2 + Math.min(26, Math.hypot(b.x - a.x, b.y - a.y) * 0.08);
    ctx.strokeStyle = '#d8b36a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(midX, midY, b.x, b.y);
    ctx.stroke();
    return;
  }
  if ([...game.nails.values()].includes(c)) {
    ctx.fillStyle = '#e8eef4';
    ctx.strokeStyle = '#5a6a78';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(a.x, a.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(a.x - 3, a.y);
    ctx.lineTo(a.x + 3, a.y);
    ctx.moveTo(a.x, a.y - 3);
    ctx.lineTo(a.x, a.y + 3);
    ctx.stroke();
    return;
  }
  // Axles and joins: a short steel line.
  ctx.strokeStyle = 'rgba(200, 215, 228, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function drawBridgeFlag(ctx, game) {
  if (!game.bridge) return;
  const x = game.bridge.goalX + 16;
  const y = game.H * 0.60;
  ctx.strokeStyle = '#e8eef4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 64);
  ctx.stroke();
  for (let r = 0; r < 2; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      ctx.fillStyle = (r + c) % 2 ? '#10151c' : '#f2f5f8';
      ctx.fillRect(x + 2 + c * 7, y - 64 + r * 7, 7, 7);
    }
  }
}

export function drawWorld(game, frame) {
  const { ctx, W, H } = game;
  ctx.clearRect(0, 0, W, H);
  drawGrid(ctx, W, H);
  const off = shakeOffset(game.fx);
  ctx.save();
  ctx.translate(off.x, off.y);

  for (const c of Composite.allConstraints(game.world)) drawConstraint(ctx, game, c);

  const bodies = Composite.allBodies(game.world);
  for (const body of bodies) {
    const tw = body.plugin && body.plugin.tw;
    if (!tw) { pathOf(ctx, body); ctx.fillStyle = '#888'; ctx.fill(); continue; }
    if (tw.kind === 'static') drawStatic(ctx, body);
    else if (tw.kind === 'bomb') drawBomb(ctx, body, frame);
    else if (tw.kind === 'car-chassis' || tw.kind === 'car-cabin' || tw.kind === 'car-wheel') drawCarPart(ctx, body);
    else if (tw.kind === 'wrecking-ball') drawWreckingBall(ctx, body);
    else if (tw.kind === 'chain-link') {
      ctx.beginPath();
      ctx.arc(body.position.x, body.position.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#77828d';
      ctx.fill();
    } else drawMaterialBody(ctx, body);
  }

  drawBridgeFlag(ctx, game);

  // Blast flashes, rings and particles ride on top of everything.
  for (const f of game.fx.flashes) {
    ctx.globalAlpha = 0.5 * (f.life / f.maxLife);
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const r of game.fx.rings) {
    ctx.globalAlpha = 0.55 * (r.life / r.maxLife);
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const p of game.fx.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  // Ghost preview of the armed spawn shape under the pointer.
  if (game.armedSpawn && game.pointer.inside) {
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#ffb340';
    const { x, y } = game.pointer;
    if (game.armedSpawn === 'plank') ctx.fillRect(x - 64, y - 9, 128, 18);
    else if (game.armedSpawn === 'crate') ctx.fillRect(x - 23, y - 23, 46, 46);
    else { ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  // The rope tool's first pick, waiting for its second.
  if (game.pointer.ropeFrom) {
    const from = game.pointer.ropeFrom.point;
    ctx.strokeStyle = '#d8b36a';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(game.pointer.x, game.pointer.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}
