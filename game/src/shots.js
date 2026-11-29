// shots.js — the staged scenes behind ?shot=tower|ramp|bridge|playground.
// Each one loads the real scene, then runs the actual simulation forward
// in fixed steps — lighting the real fuse, driving the real car — and
// stops at the frame the screenshot wants. Nothing is posed by hand, so
// what the camera sees is what a player would see a moment later.

const { Body, Composite } = window.Matter;
import { layBridgeSpan } from './scenes.js';

function run(game, steps) {
  for (let i = 0; i < steps; i += 1) game.stepOnce();
}

function stageTower(game) {
  game.loadScene('tower');
  run(game, 55); // let the stack settle into itself
  const bomb = game.tower.bombs[0];
  bomb.plugin.tw.fuse = 30; // light it, with the game's own fuse length
  run(game, 30 + 15); // the blast, plus 15 steps of the tower coming down
}

function stageRamp(game) {
  game.loadScene('ramp');
  const car = game.cars[0];
  car.drive = 1;
  const lipX = game.W * 0.69;
  const launchY = game.H - 112;
  for (let i = 0; i < 460; i += 1) {
    game.stepOnce();
    const p = car.chassis.position;
    if (p.x > lipX && p.y < launchY) break; // airborne, past the lip
  }
  run(game, 7); // a breath of flight before the shutter
}

function stageBridge(game) {
  game.loadScene('bridge');
  layBridgeSpan(game);
  run(game, 45); // the span settles onto its ledges
  const car = game.cars[0];
  car.drive = 1;
  const midSpan = game.W * 0.47;
  for (let i = 0; i < 460; i += 1) {
    game.stepOnce();
    if (car.chassis.position.x > midSpan) break;
  }
  run(game, 2);
}

function stagePlayground(game) {
  game.loadScene('playground');
  run(game, 110); // balls landing, seesaw tipping
  // Send the wrecking ball swinging toward the crate cottage, then catch
  // it on the way in.
  const ball = Composite.allBodies(game.world).find(
    (b) => b.plugin && b.plugin.tw && b.plugin.tw.kind === 'wrecking-ball',
  );
  if (ball) Body.setVelocity(ball, { x: 9.5, y: 0 });
  run(game, 30);
}

export function stageShot(game, name) {
  switch (name) {
    case 'ramp': stageRamp(game); break;
    case 'bridge': stageBridge(game); break;
    case 'playground': stagePlayground(game); break;
    case 'tower':
    default: stageTower(game); break;
  }
}
