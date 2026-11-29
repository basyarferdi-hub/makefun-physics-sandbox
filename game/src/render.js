// render.js — the Rubble City renderer. matter-js does the physics; this
// file paints it: a dusk-city backdrop (sunset gradient, a low sun, two
// skyline silhouettes with lit windows), asphalt and dark construction
// statics, and bodies drawn by material — wood with grain, metal with
// rivets, rubber with a sheen, ice with frost lines — plus ropes, nails,
// particles, blast rings and the mission banner.

const { Composite } = window.Matter;
import { MATERIALS } from './materials.js';
import { shakeOffset } from './effects.js';

// Deterministic 0..1 hash of an integer, so the skyline's lit windows and
// the stars are the same on every frame and in every screenshot.
function hash01(n) {
  let x = (n ^ 61) ^ (n >>> 16);
  x = (x + (x << 3)) >>> 0;
  x ^= x >>> 4;
  x = Math.imul(x, 0x27d4eb2d);
  x ^= x >>> 15;
  return (x >>> 0) / 4294967296;
}

// One skyline layer: a row of building silhouettes of hashed widths and
// heights standing on the ground line, their windows lit by hash.
function drawSkyline(ctx, W, groundY, base, heightMin, heightMax, fill, winA, winB, seed) {
  ctx.fillStyle = fill;
  let x = -20;
  let i = 0;
  while (x < W + 20) {
    const bw = 46 + hash01(seed + i * 3) * 70;
    const bh = heightMin + hash01(seed + i * 3 + 1) * (heightMax - heightMin);
    const top = groundY - bh;
    ctx.fillRect(x, top, bw, bh + 2);
    if (hash01(seed + i * 3 + 2) > 0.72) ctx.fillRect(x + bw * 0.3, top - 9, bw * 0.4, 9); // rooftop block
    // Lit windows in a loose grid; roughly half the windows are lit.
    const cols = Math.max(2, Math.floor(bw / 15));
    const rows = Math.max(2, Math.floor(bh / 19));
    for (let c = 0; c < cols; c += 1) {
      for (let r = 0; r < rows; r += 1) {
        const h = hash01(seed + i * 131 + c * 17 + r * 7);
        if (h < 0.42) continue;
        ctx.fillStyle = h > 0.85 ? winB : winA;
        ctx.globalAlpha = 0.55 + h * 0.45;
        ctx.fillRect(x + 6 + c * 15, top + 8 + r * 19, 7, 9);
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = fill;
    x += bw + 4 + hash01(seed + i * 7) * 22;
    i += 1;
  }
}

function drawBackdrop(ctx, W, H) {
  const groundY = H - 6;
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#1c1440');
  sky.addColorStop(0.38, '#4b2158');
  sky.addColorStop(0.66, '#a03d5c');
  sky.addColorStop(0.88, '#e2703a');
  sky.addColorStop(1, '#f7a54b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, groundY + 1);

  // Early stars, only where the sky is still dark.
  ctx.fillStyle = '#ffe9c9';
  for (let i = 0; i < 46; i += 1) {
    const sx = hash01(9000 + i * 13) * W;
    const sy = hash01(9100 + i * 13) * H * 0.30;
    ctx.globalAlpha = 0.25 + hash01(9200 + i) * 0.5;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // The low sun, half sunk behind the far skyline.
  const sunX = W * 0.80;
  const sunY = groundY - H * 0.33;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.55)');
  glow.addColorStop(1, 'rgba(255, 150, 70, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 190, sunY - 190, 380, 380);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  drawSkyline(ctx, W, groundY, 0, H * 0.16, H * 0.42, '#2a1740', '#ffb45e', '#ffe6a3', 3100);
  drawSkyline(ctx, W, groundY, 0, H * 0.07, H * 0.24, '#180d2a', '#ff9e45', '#ffd98a', 7300);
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
  ctx.fillStyle = style === 'ground' ? '#241d26' : '#2e2138';
  ctx.fill();
  ctx.save();
  ctx.clip();
  const b = body.bounds;
  ctx.strokeStyle = 'rgba(255, 170, 100, 0.13)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = b.min.x - (b.max.y - b.min.y); x < b.max.x; x += 16) {
    ctx.moveTo(x, b.max.y);
    ctx.lineTo(x + (b.max.y - b.min.y), b.min.y);
  }
  ctx.stroke();
  ctx.restore();
  pathOf(ctx, body);
  ctx.strokeStyle = '#54406b';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (style === 'ground') {
    // The asphalt's sunlit top edge, and a faint dashed centre line.
    ctx.strokeStyle = '#ffb340';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.min.x, b.min.y + 1);
    ctx.lineTo(b.max.x, b.min.y + 1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 220, 160, 0.30)';
    ctx.lineWidth = 2;
    ctx.setLineDash([26, 30]);
    ctx.beginPath();
    ctx.moveTo(b.min.x, b.min.y + 16);
    ctx.lineTo(b.max.x, b.min.y + 16);
    ctx.stroke();
    ctx.setLineDash([]);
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

function drawTntCrate(ctx, body, frame) {
  const tw = body.plugin.tw;
  pathOf(ctx, body);
  ctx.fillStyle = '#a03d2e';
  ctx.fill();
  ctx.strokeStyle = '#5f2119';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.save();
  pathOf(ctx, body);
  ctx.clip();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  const s = (tw.w || 44) / 2;
  // Crossed wooden slats over the red packing, and the stencil label.
  ctx.strokeStyle = 'rgba(60, 20, 12, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-s, -s); ctx.lineTo(s, s);
  ctx.moveTo(s, -s); ctx.lineTo(-s, s);
  ctx.stroke();
  ctx.fillStyle = '#ffe9c9';
  ctx.font = `bold ${Math.round(s * 0.72)}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText('TNT', 0, s * 0.26);
  ctx.restore();
  if (tw.fuse >= 0) {
    const { x, y } = body.position;
    ctx.fillStyle = frame % 4 < 2 ? '#ffe66e' : '#ff9a3c';
    ctx.beginPath();
    ctx.arc(x + Math.sin(frame * 0.9) * 2, y - (tw.h || 44) / 2 - 4, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGlassPane(ctx, body) {
  pathOf(ctx, body);
  ctx.fillStyle = 'rgba(185, 228, 255, 0.34)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(230, 248, 255, 0.9)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.save();
  pathOf(ctx, body);
  ctx.clip();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  const w = (body.plugin.tw.w || 96) / 2;
  const h = (body.plugin.tw.h || 10) / 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-w * 0.7, h);
  ctx.lineTo(-w * 0.1, -h);
  ctx.moveTo(w * 0.15, h);
  ctx.lineTo(w * 0.75, -h);
  ctx.stroke();
  ctx.restore();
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

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

// The mission banner: a job card pinned to the top centre of the stage.
// It shows the objective, a live progress bar, and — once the job is
// done — the stars it earned. This is the game's face in screenshots.
function drawMissionBanner(ctx, game) {
  const m = game.mission;
  if (!m) return;
  const W = game.W;
  const w = 470;
  const x = (W - w) / 2;
  const y = 10;
  const h = m.done ? 74 : 62;
  roundRectPath(ctx, x, y, w, h, 9);
  ctx.fillStyle = 'rgba(22, 11, 38, 0.86)';
  ctx.fill();
  ctx.strokeStyle = m.done ? '#ffd23e' : '#ff9e45';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  if (m.done) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 21px Arial';
    ctx.fillText('★'.repeat(m.stars) + '☆'.repeat(3 - m.stars), W / 2, y + 27);
    ctx.fillStyle = '#ffeedd';
    ctx.font = 'bold 13px Arial';
    ctx.fillText(`JOB DONE — ${m.objective}`, W / 2, y + 48);
  } else {
    ctx.fillStyle = '#ff9e45';
    ctx.font = 'bold 14px Arial';
    ctx.fillText(m.title, W / 2, y + 24);
    ctx.fillStyle = '#ffeedd';
    ctx.font = '13px Arial';
    ctx.fillText(m.objective, W / 2, y + 43);
  }

  if (m.progress !== null && m.progress !== undefined) {
    const bw = 250;
    const bx = (W - bw) / 2;
    const by = y + h - 13;
    ctx.fillStyle = 'rgba(255, 238, 221, 0.22)';
    ctx.fillRect(bx, by, bw, 6);
    ctx.fillStyle = m.done ? '#8fe6ae' : '#ffb340';
    ctx.fillRect(bx, by, bw * Math.max(0, Math.min(1, m.progress)), 6);
    ctx.fillStyle = '#ffeedd';
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(m.display, bx + bw + 10, by + 6);
    ctx.textAlign = 'center';
  }
}

// The ramp's landing marker: a checkered strip on the street with a
// tall flag — land past this line and the jump counts. The flag flies
// high and to the left so the crate pyramid never hides it.
function drawRampMarker(ctx, game) {
  if (!game.ramp) return;
  const x = game.ramp.markerX;
  const groundY = game.H - 6;
  for (let i = 0; i < 8; i += 1) {
    for (let c = 0; c < 2; c += 1) {
      ctx.fillStyle = (i + c) % 2 ? '#10151c' : '#f2f5f8';
      ctx.fillRect(x + c * 8, groundY - 8 - i * 8, 8, 8);
    }
  }
  ctx.strokeStyle = '#e8eef4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 8, groundY - 64);
  ctx.lineTo(x + 8, groundY - 232);
  ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(x + 8, groundY - 232);
  ctx.lineTo(x - 30, groundY - 221);
  ctx.lineTo(x + 8, groundY - 210);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffeedd';
  ctx.font = 'bold 11px Arial';
  ctx.textAlign = 'right';
  ctx.fillText('LAND PAST HERE', x - 2, groundY - 244);
  ctx.textAlign = 'center';
}

// The Goldberg machine's target zone: a dashed gold bay on the street
// with a checkered lip — the finisher ball has to end up in here.
function drawGoldbergZone(ctx, game) {
  if (!game.goldberg) return;
  const { x0, x1 } = game.goldberg.zone;
  const groundY = game.H - 6;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 210, 62, 0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 6]);
  ctx.strokeRect(x0 - 5, groundY - 58, x1 - x0 + 10, 58);
  ctx.setLineDash([]);
  for (let i = 0; i < 10; i += 1) {
    ctx.fillStyle = i % 2 ? '#10151c' : '#f2f5f8';
    ctx.fillRect(x0 + i * ((x1 - x0) / 10), groundY - 8, (x1 - x0) / 10, 8);
  }
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 11px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('TARGET ZONE', (x0 + x1) / 2, groundY - 66);
  ctx.restore();
}

export function drawWorld(game, frame) {
  const { ctx, W, H } = game;
  ctx.clearRect(0, 0, W, H);
  drawBackdrop(ctx, W, H);
  const off = shakeOffset(game.fx);
  ctx.save();
  ctx.translate(off.x, off.y);

  drawRampMarker(ctx, game);
  drawGoldbergZone(ctx, game);

  for (const c of Composite.allConstraints(game.world)) drawConstraint(ctx, game, c);

  const bodies = Composite.allBodies(game.world);
  for (const body of bodies) {
    const tw = body.plugin && body.plugin.tw;
    if (!tw) { pathOf(ctx, body); ctx.fillStyle = '#888'; ctx.fill(); continue; }
    if (tw.kind === 'static') drawStatic(ctx, body);
    else if (tw.kind === 'bomb') drawBomb(ctx, body, frame);
    else if (tw.kind === 'tnt') drawTntCrate(ctx, body, frame);
    else if (tw.kind === 'glass') drawGlassPane(ctx, body);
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
    if (p.shard) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.beginPath();
      ctx.moveTo(-p.size, 0);
      ctx.lineTo(p.size * 0.4, -p.size * 0.42);
      ctx.lineTo(p.size, p.size * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
  }
  ctx.globalAlpha = 1;

  // Ghost preview of the armed spawn shape under the pointer.
  if (game.armedSpawn && game.pointer.inside) {
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#ffb340';
    const { x, y } = game.pointer;
    if (game.armedSpawn === 'plank') ctx.fillRect(x - 64, y - 9, 128, 18);
    else if (game.armedSpawn === 'glass') ctx.fillRect(x - 48, y - 5, 96, 10);
    else if (game.armedSpawn === 'crate' || game.armedSpawn === 'tnt') ctx.fillRect(x - 23, y - 23, 46, 46);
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

  // Screen-space, unshaken: the mission banner rides above everything.
  drawMissionBanner(ctx, game);
}
