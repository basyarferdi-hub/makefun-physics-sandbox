// scenes.js — the five preset scenes. Each one is a small physics problem
// with a visible result: a tower and a bomb, a gap and the parts to bridge
// it, a ramp and a car, and a playground where everything is already
// moving. Scenes are laid out from the stage size so they frame well at
// any window size.

const { Bodies, Body, Composite, Constraint } = window.Matter;
import { makeBall, makeBomb, makeCrate, makeGlassPane, makePlank, makeTntCrate } from './materials.js';
import { buildCar, buildWreckingBall } from './vehicles.js';

function addStatic(game, body, style) {
  body.isStatic = true;
  body.plugin = body.plugin || {};
  body.plugin.tw = { kind: 'static', material: 'static', style };
  Composite.add(game.world, body);
  return body;
}

// The stage's floor, walls and ceiling: thick static slabs just outside
// the visible edges so nothing ever leaves the world.
export function addBounds(game) {
  const { W, H } = game;
  const t = 60;
  addStatic(game, Bodies.rectangle(W / 2, H + t / 2 - 6, W + t * 2, t), 'ground');
  addStatic(game, Bodies.rectangle(W / 2, -t / 2 + 4, W + t * 2, t), 'beam');
  addStatic(game, Bodies.rectangle(-t / 2 + 4, H / 2, t, H * 2), 'beam');
  addStatic(game, Bodies.rectangle(W + t / 2 - 4, H / 2, t, H * 2), 'beam');
}

function floorTop(game) { return game.H - 6; }

// ---- Tower Demolition -------------------------------------------------
// Eight storeys of crate columns and plank floors, a bomb at the base and
// a pyramid of steel balls waiting to roll through the wreckage.
export function buildTowerScene(game) {
  const { W } = game;
  const baseY = floorTop(game);
  const cx = W * 0.60;
  const tower = [];
  const add = (body) => { Composite.add(game.world, body); tower.push({ body, x: body.position.x, y: body.position.y }); return body; };

  const storeys = 8;
  const crateSize = 44;
  const gap = 118; // distance between the two columns of a storey
  let y = baseY;
  add(makePlank(cx, y - 9, 'wood', gap + 120));
  y -= 18;
  for (let s = 0; s < storeys; s += 1) {
    // Three of the column blocks are TNT crates, spread up the tower so
    // one good blast at the base chains through all of them; two of the
    // floors are glass panes that shatter as the storeys come down.
    add(s === 4
      ? makeTntCrate(cx - gap / 2, y - crateSize / 2, crateSize)
      : makeCrate(cx - gap / 2, y - crateSize / 2, s % 3 === 2 ? 'metal' : 'wood', crateSize));
    add(s === 1 || s === 6
      ? makeTntCrate(cx + gap / 2, y - crateSize / 2, crateSize)
      : makeCrate(cx + gap / 2, y - crateSize / 2, s % 3 === 1 ? 'metal' : 'wood', crateSize));
    y -= crateSize;
    if (s === 2 || s === 5) add(makeGlassPane(cx, y - 5, gap + 110, 10));
    else add(makePlank(cx, y - 9, 'wood', gap + 110));
    y -= 18;
  }
  add(makeBall(cx, y - 22, 'rubber', 21)); // the cherry on top

  const bomb = makeBomb(cx, baseY - 24);
  Composite.add(game.world, bomb);
  const bomb2 = makeBomb(cx + gap / 2 + 66, baseY - 22);
  Composite.add(game.world, bomb2);

  // A pyramid of metal balls on the left, ammunition for the aftermath.
  const px = W * 0.16;
  for (let row = 0; row < 3; row += 1) {
    for (let i = 0; i < 3 - row; i += 1) {
      Composite.add(game.world, makeBall(px + i * 46 + row * 23, baseY - 23 - row * 42, 'metal', 21));
    }
  }
  game.tower = { blocks: tower, bombs: [bomb, bomb2] };
  game.sceneKind = 'tower';
  return 'Demolition Job: topple 90% of the tower. Click the bomb at its base — the blast chains through the TNT crates hidden in the frame.';
}

// What share of the tower's parts have been knocked out of place.
export function towerToppledPercent(game) {
  if (!game.tower) return null;
  const blocks = game.tower.blocks;
  if (blocks.length === 0) return 0;
  let down = 0;
  for (const rec of blocks) {
    if (rec.gone) { down += 1; continue; } // destroyed outright counts double-quick
    const p = rec.body.position;
    const moved = Math.hypot(p.x - rec.x, p.y - rec.y);
    const tilted = Math.abs(((rec.body.angle % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
    if (moved > 52 || tilted > 0.5) down += 1;
  }
  return Math.round((down / blocks.length) * 100);
}

// ---- Bridge Test ------------------------------------------------------
// Two cliffs, a chasm, a pile of parts and a car that wants the far side.
export function buildBridgeScene(game) {
  const { W, H } = game;
  const bankY = H * 0.60;
  const leftW = W * 0.30;
  const rightX = W * 0.68;
  addStatic(game, Bodies.rectangle(leftW / 2, (bankY + H) / 2, leftW, H - bankY), 'cliff');
  addStatic(game, Bodies.rectangle((rightX + W) / 2, (bankY + H) / 2, W - rightX, H - bankY), 'cliff');
  // Abutment ledges jutting from each cliff face, a hand's breadth below
  // bank level: something for a bridge deck — the player's or the staged
  // one — to rest its ends on.
  addStatic(game, Bodies.rectangle(leftW + 17, bankY + 25, 34, 14), 'cliff');
  addStatic(game, Bodies.rectangle(rightX - 17, bankY + 25, 34, 14), 'cliff');

  // Building stock on the left bank, parked behind the car so its lane
  // to the edge stays clear: a flat stack of planks, two crates and a
  // ball, all clear of the car's spawn footprint.
  for (let i = 0; i < 6; i += 1) {
    Composite.add(game.world, makePlank(leftW * 0.23, bankY - 12 - i * 19, 'wood'));
  }
  Composite.add(game.world, makeCrate(leftW * 0.55, bankY - 23, 'wood'));
  Composite.add(game.world, makeCrate(leftW * 0.55, bankY - 70, 'metal'));
  Composite.add(game.world, makeBall(leftW * 0.55, bankY - 114, 'rubber'));

  const car = buildCar(leftW * 0.80, bankY - 40);
  Composite.add(game.world, car.all);
  game.cars.push(car);
  game.bridge = { goalX: rightX + 30, crossed: false, startX: leftW * 0.80 };

  // The far bank is a little street front: a glass awning on two
  // brackets over the road the car rolls in on, and a TNT crate parked
  // past the goal as a bonus for anyone who arrives too hot.
  addStatic(game, Bodies.rectangle(rightX + 58, bankY - 118, 10, 16), 'post');
  addStatic(game, Bodies.rectangle(rightX + 202, bankY - 118, 10, 16), 'post');
  Composite.add(game.world, makeGlassPane(rightX + 130, bankY - 130, 154, 8));
  Composite.add(game.world, makeTntCrate(rightX + 268, bankY - 22));
  game.sceneKind = 'bridge';
  return 'Bridge Run: span the chasm with planks, then drive the car across with A and D. Mind the shop windows.';
}

// A ready-made span across the bridge gap — used by the staged screenshot
// so the crossing it shows is a real one. The deck is a single rigid plank
// whose top sits flush with the banks and whose ends rest on the cliffs'
// abutment ledges, with a chord plank pinned beneath it for depth. Every
// pin is placed by world anchor point, converted to each body's local
// frame, so a length-0 pin starts with nothing to snap shut.
export function layBridgeSpan(game) {
  const { W, H } = game;
  const bankY = H * 0.60;
  const deckFrom = W * 0.302;
  const deckTo = W * 0.678;
  const mid = (deckFrom + deckTo) / 2;

  const toLocal = (body, wx, wy) => {
    const cos = Math.cos(-body.angle);
    const sin = Math.sin(-body.angle);
    const dx = wx - body.position.x;
    const dy = wy - body.position.y;
    return { x: dx * cos - dy * sin, y: dx * sin + dy * cos };
  };
  const pinAt = (bodyA, wx, wy, bodyB) => {
    const c = Constraint.create({
      bodyA, pointA: toLocal(bodyA, wx, wy),
      bodyB, pointB: toLocal(bodyB, wx, wy),
      stiffness: 1, length: 0, damping: 0.1,
    });
    Composite.add(game.world, c);
    return c;
  };
  const deck = makePlank(mid, bankY + 6, 'wood', deckTo - deckFrom);
  Composite.add(game.world, deck);
  const chord = makePlank(mid, bankY + 28, 'wood', (deckTo - deckFrom) * 0.62);
  Composite.add(game.world, chord);
  const halfChord = (deckTo - deckFrom) * 0.31;
  for (const t of [-0.85, 0, 0.85]) {
    pinAt(deck, mid + t * halfChord, bankY + 17, chord);
  }
  // Diagonal braces were tried here and cut: pinned at the top alone
  // each brace is a pendulum whose swing levers the span off its ledges,
  // and pinned at both ends the solver still walks them loose under the
  // car's weight. The pinned chord gives the deck its built depth
  // without putting the crossing at risk.
}

export function bridgeCrossed(game) {
  if (!game.bridge || game.bridge.crossed || game.cars.length === 0) return false;
  const car = game.cars[0];
  if (car.chassis.position.x > game.bridge.goalX && Math.abs(car.chassis.velocity.y) < 3.2) {
    game.bridge.crossed = true;
    return true;
  }
  return false;
}

// ---- Ramp Jump --------------------------------------------------------
// A launch ramp, a car at the top of a run-up, and a pyramid of crates
// waiting on the landing side.
export function buildRampScene(game) {
  const { W } = game;
  const baseY = floorTop(game);
  // One long slab, sunk at the low end until its top face meets the
  // ground almost flush — a wheel that meets a tall step face just spins
  // against it — and long enough that its own top end is the lip.
  const ramp = Bodies.rectangle(W * 0.52, baseY - 40, 400, 26, { angle: -0.30 });
  addStatic(game, ramp, 'ramp');

  // Target pyramid on the landing side.
  const tx = W * 0.86;
  const rows = [4, 3, 2, 1];
  rows.forEach((count, r) => {
    for (let i = 0; i < count; i += 1) {
      Composite.add(game.world, makeCrate(tx + (i - (count - 1) / 2) * 47, baseY - 23 - r * 46, r % 2 ? 'metal' : 'wood'));
    }
  });
  Composite.add(game.world, makeBall(tx, baseY - 23 - 4 * 46 - 4, 'rubber', 20));

  // A glass sheet lies flat in the landing zone past the marker — a
  // good landing smashes straight through it — and a TNT crate waits
  // at the pyramid's flank.
  Composite.add(game.world, makeGlassPane(W * 0.815, baseY - 5, 120, 10));
  Composite.add(game.world, makeTntCrate(tx + 128, baseY - 22));

  const car = buildCar(W * 0.16, baseY - 44);
  Composite.add(game.world, car.all);
  game.cars.push(car);
  game.ramp = { baseX: W * 0.30, markerX: W * 0.78 };
  game.sceneKind = 'ramp';
  return 'Ramp Jump: hold D and launch the car off the ramp. Land it past the marker — bonus style through the glass.';
}

// ---- Playground -------------------------------------------------------
// Everything moving at once: a seesaw, a wrecking ball over a cottage of
// crates, a domino run and a rain of rubber balls.
export function buildPlaygroundScene(game, rng) {
  const { W } = game;
  const baseY = floorTop(game);

  // Seesaw with a load on one end.
  const sx = W * 0.20;
  const fulcrum = Bodies.polygon(sx, baseY - 20, 3, 30);
  addStatic(game, fulcrum, 'ramp');
  const seesaw = makePlank(sx, baseY - 52, 'wood', 230);
  Composite.add(game.world, seesaw);
  Composite.add(game.world, makeCrate(sx - 92, baseY - 92, 'wood'));
  Composite.add(game.world, makeBall(sx + 96, baseY - 190, 'rubber', 20));

  // Gantry with a wrecking ball beside a cottage of crates.
  const gx = W * 0.52;
  addStatic(game, Bodies.rectangle(gx - 130, baseY - 150, 18, 300), 'post');
  addStatic(game, Bodies.rectangle(gx + 130, baseY - 150, 18, 300), 'post');
  addStatic(game, Bodies.rectangle(gx, baseY - 306, 300, 18), 'beam');
  buildWreckingBall(game.world, gx - 40, baseY - 296, 150, 29);
  for (let r = 0; r < 3; r += 1) {
    for (let i = 0; i < 3 - r; i += 1) {
      // The cottage hides a TNT crate in its ground floor: swing the
      // ball hard enough to crush it and the whole cottage goes up.
      if (r === 0 && i === 1) Composite.add(game.world, makeTntCrate(gx + 66 + i * 47 + r * 23, baseY - 23 - r * 46));
      else Composite.add(game.world, makeCrate(gx + 66 + i * 47 + r * 23, baseY - 23 - r * 46, 'wood'));
    }
  }
  // A glass roof over the cottage, resting on the top crate and a
  // scaffold pole, waiting for the ball.
  addStatic(game, Bodies.rectangle(gx + 196, baseY - 69, 10, 138), 'post');
  Composite.add(game.world, makeGlassPane(gx + 113, baseY - 143, 190, 10));

  // Domino run on the right: thin slabs standing on end.
  const dx = W * 0.76;
  for (let i = 0; i < 6; i += 1) {
    const standing = Bodies.rectangle(dx + i * 44, baseY - 33, 14, 66, {
      density: 0.0011, friction: 0.5, frictionStatic: 0.7, restitution: 0.05,
    });
    standing.plugin = standing.plugin || {};
    standing.plugin.tw = { kind: 'domino', material: 'metal', w: 14, h: 66 };
    Composite.add(game.world, standing);
  }
  Composite.add(game.world, makeBall(dx - 44, baseY - 120, 'rubber', 19));

  // A few balls already in the air.
  for (let i = 0; i < 5; i += 1) {
    const b = makeBall(W * (0.3 + rng() * 0.5), 60 + rng() * 120, i % 2 ? 'rubber' : 'ice', 15 + rng() * 9);
    Composite.add(game.world, b);
  }
  game.sceneKind = 'playground';
  return 'Playground: a bit of everything. Grab the wrecking ball and let it swing.';
}

// ---- Goldberg Works ---------------------------------------------------
// A chain-reaction machine, built and waiting: one starter ball held on
// a ramp by a wooden chock. Pull the chock and the ball runs the ramp,
// tips a line of dominoes along a raised platform, the last domino's
// fall creeps a perched steel finisher off the platform's lip onto an
// exit chute, and the finisher rolls into the target zone — where
// a TNT crate rewards a fast arrival. Four stages, one push.
export function buildGoldbergScene(game) {
  const { W } = game;
  const baseY = floorTop(game);
  const shelfTop = baseY - 320;

  // The starter shelf, high on the left.
  addStatic(game, Bodies.rectangle(W * 0.10, shelfTop + 15, W * 0.20, 30), 'beam');

  // The ramp from the shelf's edge: a steep drop, then a shallow exit
  // chute that levels out onto a raised platform, so the starter ball
  // arrives at the dominoes rolling fast at their mid-height — a ball
  // rolling on the street only ever pushes a domino's ankles.
  const rampFrom = { x: W * 0.20, y: shelfTop };
  const rampMid = { x: W * 0.47, y: baseY - 120 };
  const rampEnd = { x: W * 0.63, y: baseY - 30 };
  const rampAngle = Math.atan2(rampMid.y - rampFrom.y, rampMid.x - rampFrom.x);
  const dropLen = Math.hypot(rampMid.x - rampFrom.x, rampMid.y - rampFrom.y) + 20;
  addStatic(game, Bodies.rectangle(
    (rampFrom.x + rampMid.x) / 2, (rampFrom.y + rampMid.y) / 2, dropLen, 22, { angle: rampAngle },
  ), 'ramp');
  const chuteAngle = Math.atan2(rampEnd.y - rampMid.y, rampEnd.x - rampMid.x);
  const chuteLen = Math.hypot(rampEnd.x - rampMid.x, rampEnd.y - rampMid.y) + 16;
  addStatic(game, Bodies.rectangle(
    (rampMid.x + rampEnd.x) / 2, (rampMid.y + rampEnd.y) / 2, chuteLen, 20, { angle: chuteAngle },
  ), 'ramp');

  // The starter ball rests on the ramp near its top, held by the chock.
  const dir = { x: Math.cos(rampAngle), y: Math.sin(rampAngle) };
  const up = { x: Math.sin(rampAngle), y: -Math.cos(rampAngle) };
  const onRamp = (s, lift) => ({
    x: rampFrom.x + dir.x * s + up.x * lift,
    y: rampFrom.y + dir.y * s + up.y * lift,
  });
  const starterPos = onRamp(46, 32);
  const starter = makeBall(starterPos.x, starterPos.y, 'metal', 21);
  Composite.add(game.world, starter);
  const chockPos = onRamp(92, 23);
  const chock = makeCrate(chockPos.x, chockPos.y, 'wood', 24);
  Body.setAngle(chock, rampAngle);
  Composite.add(game.world, chock);
  // The chock is nailed to the ramp: on a slope this steep a loose
  // crate would slide away on its own. Pulling the nail (the Nail
  // tool's second click) or erasing the chock releases the ball.
  const chockPin = Constraint.create({
    pointA: { x: chockPos.x, y: chockPos.y },
    bodyB: chock, pointB: { x: 0, y: 0 },
    stiffness: 0.9, length: 0, damping: 0.08,
  });
  Composite.add(game.world, chockPin);
  game.nails.set(chock.id, chockPin);

  // Spares on the shelf, for rebuilding the machine your own way.
  Composite.add(game.world, makeCrate(W * 0.055, shelfTop - 23, 'wood'));
  Composite.add(game.world, makeBall(W * 0.135, shelfTop - 20, 'metal', 19));

  // The domino run, along a raised platform at the chute's exit level.
  // Tall, thin and spaced at just under half their height — the spacing
  // a falling domino needs to strike the next one already past its
  // tipping point, so the wave runs instead of leaning (probed live:
  // shorter, wider slabs stall as a leaning pack). They are also graded
  // taller as the run goes on, so the wave gains energy instead of
  // losing it: the last domino falls hardest of all, right where the
  // finisher ball is perched.
  addStatic(game, Bodies.rectangle(W * 0.745, baseY - 13, W * 0.24, 26), 'beam');
  const dominoes = [];
  for (let i = 0; i < 6; i += 1) {
    const h = 60 + i * 3;
    const standing = Bodies.rectangle(W * 0.655 + i * W * 0.0282, baseY - 26 - h / 2, 10, h, {
      density: 0.0013, friction: 0.45, frictionStatic: 0.4, restitution: 0.05,
    });
    standing.plugin = standing.plugin || {};
    standing.plugin.tw = { kind: 'domino', material: 'metal', w: 10, h };
    Composite.add(game.world, standing);
    dominoes.push(standing);
  }

  // The finisher: a steel ball perched at the platform's very edge,
  // centre three pixels inside the lip, with a short exit chute
  // waiting just below the lip. The last domino falls flat along the
  // platform and its tip catches the ball's flank — the few pixels of
  // creep that buys tips it onto the chute, and gravity runs it down
  // to the street and into the target zone.
  const finisher = makeBall(W * 0.8615, baseY - 26 - 18, 'metal', 18);
  Composite.add(game.world, finisher);
  const lipFrom = { x: W * 0.857, y: baseY - 24 };
  const lipTo = { x: W * 0.925, y: baseY - 2 };
  const lipAngle = Math.atan2(lipTo.y - lipFrom.y, lipTo.x - lipFrom.x);
  const lipLen = Math.hypot(lipTo.x - lipFrom.x, lipTo.y - lipFrom.y) + 12;
  addStatic(game, Bodies.rectangle(
    (lipFrom.x + lipTo.x) / 2, (lipFrom.y + lipTo.y) / 2, lipLen, 12, { angle: lipAngle },
  ), 'ramp');

  // The target zone: an open bay marked on the street, walled only on
  // the far side so a rolling finisher is stopped, not shut out. A TNT
  // crate waits inside as the bonus for a fast arrival.
  addStatic(game, Bodies.rectangle(W * 0.985, baseY - 14, 10, 28), 'post');
  const tnt = makeTntCrate(W * 0.94, baseY - 22);
  Composite.add(game.world, tnt);

  game.goldberg = {
    starter, chock, dominoes, finisher, tnt,
    finisherStart: { x: finisher.position.x, y: finisher.position.y },
    rampEndX: W * 0.55,
    zone: { x0: W * 0.875, x1: W * 0.985 },
    stages: 0,
  };
  game.sceneKind = 'goldberg';
  return 'Chain Reaction: the starter ball is held by a nailed chock — pull the nail (Nail tool) or erase the chock, and one ball runs the whole machine.';
}

export const SCENE_BUILDERS = {
  tower: buildTowerScene,
  bridge: buildBridgeScene,
  ramp: buildRampScene,
  playground: buildPlaygroundScene,
  goldberg: buildGoldbergScene,
};
