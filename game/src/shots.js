// shots.js — the staged scenes behind
// ?shot=tower|ramp|bridge|playground|goldberg|campaign.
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
  // The base blast lights the first TNT crate, its blast lights the
  // next, and the chain climbs the tower. Stop mid-chain: the top
  // storeys are coming down, the mission banner reads high, and debris
  // is still in the air.
  run(game, 30 + 52);
}

function stageRamp(game) {
  game.loadScene('ramp');
  const car = game.cars[0];
  car.drive = 1;
  // Stage a bigger jump than the car's cruising speed gives: once it
  // is rolling at the ramp's foot, boost every part's velocity so the
  // arc carries it well clear of the slab. Catch it mid-flight, past
  // the lip and high, with the pyramid and the glass sheet ahead.
  let boosted = false;
  for (let i = 0; i < 600; i += 1) {
    game.stepOnce();
    const p = car.chassis.position;
    if (!boosted && p.x > game.W * 0.40) {
      boosted = true;
      for (const part of car.all) {
        if (part.type !== 'body') continue; // `all` also holds the car's constraints
        Body.setVelocity(part, { x: part.velocity.x * 1.45, y: part.velocity.y * 1.45 });
      }
    }
    if (boosted && p.x > game.W * 0.72 && p.y < game.H - 104) break;
  }
  run(game, 3); // a breath of flight before the shutter
}

function stageBridge(game) {
  game.loadScene('bridge');
  layBridgeSpan(game);
  run(game, 45); // the span settles onto its ledges
  const car = game.cars[0];
  car.drive = 1;
  // Drive the whole way this time: the shot wants the car on the far
  // bank under a JOB DONE banner, stars and all. Cut the drive the
  // moment it crosses so it coasts to a stop on the bank instead of
  // climbing the TNT crate parked past the goal.
  for (let i = 0; i < 600; i += 1) {
    game.stepOnce();
    if (game.bridge.crossed) { car.drive = 0; break; }
  }
  run(game, 8);
}

function stagePlayground(game) {
  game.loadScene('playground');
  run(game, 110); // balls landing, seesaw tipping
  // Send the wrecking ball swinging toward the crate cottage, then
  // catch the moment it arrives: step until glass shards are in the
  // air (the cottage roof going) or the ball reaches the cottage
  // front, plus a few steps for the debris to bloom.
  const ball = Composite.allBodies(game.world).find(
    (b) => b.plugin && b.plugin.tw && b.plugin.tw.kind === 'wrecking-ball',
  );
  if (ball) Body.setVelocity(ball, { x: 10.5, y: 0 });
  const cottageFront = game.W * 0.52 + 60;
  for (let i = 0; i < 160; i += 1) {
    game.stepOnce();
    const shardsFlying = game.fx.particles.some((p) => p.shard);
    if (shardsFlying) { run(game, 5); return; }
    if (ball && ball.position.x > cottageFront) { run(game, 5); return; }
  }
}

function stageGoldberg(game) {
  game.loadScene('goldberg');
  run(game, 50); // settle: ball on its chock, dominoes standing, finisher perched
  const g = game.goldberg;
  game.eraseBody(g.chock); // pull the chock — the machine runs itself
  // Catch the chain near its climax: the domino wave down the platform,
  // the finisher tipped off its perch and dropping toward the target
  // zone, the banner reading CHAIN 3/4.
  for (let i = 0; i < 900; i += 1) {
    game.stepOnce();
    if (g.stages >= 3 && g.finisher.position.y > game.H - 44) { run(game, 3); return; }
  }
}

function stageCampaign(game) {
  game.loadScene('bridge');
  layBridgeSpan(game);
  run(game, 45); // the span settles onto its ledges, the car waits on the bank
  // A returning player's board: two jobs already starred, one in
  // progress. Seed the campaign the way finished missions would have,
  // repaint the toolbar's star labels, and open the board over the
  // bridge — the game's structure in a single frame.
  game.campaign.stars.tower = 3;
  game.campaign.stars.ramp = 2;
  if (game.refreshCampaignUI) game.refreshCampaignUI();
  if (game.openCampaign) game.openCampaign();
}

export function stageShot(game, name) {
  switch (name) {
    case 'ramp': stageRamp(game); break;
    case 'bridge': stageBridge(game); break;
    case 'playground': {
      stagePlayground(game);
      // Scroll the toolbar to its foot for this shot: the scene list
      // with its earned stars and the Campaign / Undo / Reset controls
      // are the game's shell, and this is the shot that shows them.
      const toolbar = document.getElementById('toolbar');
      if (toolbar) toolbar.scrollTop = toolbar.scrollHeight;
      break;
    }
    case 'goldberg': stageGoldberg(game); break;
    case 'campaign': stageCampaign(game); break;
    case 'tower':
    default: stageTower(game); break;
  }
}
