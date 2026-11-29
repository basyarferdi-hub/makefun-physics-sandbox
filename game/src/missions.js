// missions.js — every scene is a job. A mission has an objective, a live
// progress reading and a star result: finish the job and the banner at
// the top of the stage fills in its stars. Progress is recomputed from
// the world after every simulation step, so the staged screenshots show
// the same banner a player would see mid-job.

import { towerToppledPercent } from './scenes.js';
import * as sfx from './audio.js';

function clamp01(v) { return Math.max(0, Math.min(1, v)); }

function freshMission(kind, title, objective) {
  return {
    kind, title, objective,
    progress: 0, display: '0%', stars: 0, done: false, announced: false,
    maxX: -Infinity, sawAir: false,
  };
}

export function createMission(game) {
  switch (game.sceneKind) {
    case 'tower': return freshMission('tower', 'DEMOLITION JOB', 'Topple 90% of the tower');
    case 'bridge': return freshMission('bridge', 'BRIDGE RUN', 'Get the car across the chasm');
    case 'ramp': return freshMission('ramp', 'RAMP JUMP', 'Land the car past the marker');
    case 'playground': {
      const m = freshMission('playground', 'FREE PLAY', 'No job tonight — break something beautiful');
      m.progress = null;
      m.display = 'open yard';
      return m;
    }
    default: return null;
  }
}

function finish(game, mission, stars) {
  mission.done = true;
  mission.stars = stars;
  mission.progress = 1;
  if (!mission.announced) {
    mission.announced = true;
    sfx.successChime();
    game.say(`Job done — ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}. Pick another scene, or wreck this one some more.`);
  }
}

export function updateMission(game) {
  const m = game.mission;
  if (!m || m.done) return;

  if (m.kind === 'tower') {
    const pct = towerToppledPercent(game) || 0;
    m.progress = clamp01(pct / 100);
    m.display = `${pct}% toppled`;
    if (pct >= 90) finish(game, m, pct >= 98 ? 3 : pct >= 94 ? 2 : 1);
    return;
  }

  if (m.kind === 'bridge') {
    const car = game.cars[0];
    if (!car || !game.bridge) return;
    const startX = game.bridge.startX ?? car.chassis.position.x;
    const span = Math.max(1, game.bridge.goalX - startX);
    m.progress = clamp01((car.chassis.position.x - startX) / span);
    m.display = `${Math.round(m.progress * 100)}% across`;
    if (game.bridge.crossed) {
      const tilt = Math.abs(((car.chassis.angle % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
      finish(game, m, tilt < 0.6 ? 3 : 2);
    }
    return;
  }

  if (m.kind === 'ramp') {
    const car = game.cars[0];
    if (!car || !game.ramp) return;
    const { baseX, markerX } = game.ramp;
    const p = car.chassis.position;
    m.maxX = Math.max(m.maxX, p.x);
    if (p.y < game.H - 170) m.sawAir = true;
    m.progress = clamp01((m.maxX - baseX) / Math.max(1, markerX - baseX));
    m.display = m.sawAir && p.y < game.H - 90 ? 'AIRBORNE!' : `${Math.round(m.progress * 100)}%`;
    // Landed: back near street level, past the marker, after real air.
    if (m.sawAir && p.x > markerX && p.y > game.H - 78) {
      const over = p.x - markerX;
      finish(game, m, over > 150 ? 3 : over > 50 ? 2 : 1);
    }
  }
}
