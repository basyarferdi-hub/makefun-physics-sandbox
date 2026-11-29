// hud.js — wires the toolbar in index.html to the game: spawn and
// material pickers, the tool selector, gravity direction and strength,
// time controls, scene buttons, and the live readouts (object count,
// FPS, and the scene's own score line).

import * as sfx from './audio.js';
import { towerToppledPercent } from './scenes.js';
import { JOB_LIST, MAX_STARS, starText, totalStars } from './campaign.js';

function markOn(buttons, active) {
  buttons.forEach((b) => b.classList.toggle('on', b === active));
}

function all(selector) { return [...document.querySelectorAll(selector)]; }

export function wireHud(game) {
  const spawnButtons = all('[data-spawn]');
  spawnButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.ensureAudio(); sfx.uiClick();
      const shape = btn.dataset.spawn;
      game.requestSpawn(shape);
      markOn(spawnButtons, btn);
    });
  });
  game.onSpawnPlaced = () => { /* spawn buttons stay armed for more drops */ };

  const materialButtons = all('[data-material]');
  materialButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.uiClick();
      game.material = btn.dataset.material;
      markOn(materialButtons, btn);
      game.say(`Material: ${btn.textContent}. New spawns use it.`);
    });
  });

  const toolButtons = all('[data-tool]');
  toolButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.uiClick();
      game.setTool(btn.dataset.tool);
      markOn(toolButtons, btn);
    });
  });
  game.toolButtons = toolButtons;

  const gravityButtons = all('[data-gravity]');
  gravityButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.uiClick();
      game.setGravity(btn.dataset.gravity);
      markOn(gravityButtons, btn);
    });
  });
  const strength = document.getElementById('gravity-strength');
  strength.addEventListener('input', () => {
    game.setGravityStrength(Number(strength.value));
  });

  const timeButtons = all('[data-time]');
  timeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.uiClick();
      game.setTime(btn.dataset.time);
      markOn(timeButtons, btn);
    });
  });
  game.timeButtons = timeButtons;

  const sceneButtons = all('[data-scene]');
  sceneButtons.forEach((btn) => {
    btn.dataset.label = btn.textContent;
    btn.addEventListener('click', () => {
      sfx.ensureAudio(); sfx.uiClick();
      game.closeCampaign();
      game.loadScene(btn.dataset.scene);
    });
  });
  document.getElementById('btn-clear').addEventListener('click', () => {
    sfx.uiClick();
    game.clearAll();
    game.say('Stage cleared. Empty streets — build something worth breaking.');
  });
  document.getElementById('btn-reset').addEventListener('click', () => {
    sfx.uiClick();
    if (game.sceneKind) {
      game.loadScene(game.sceneKind);
      game.say('Scene reset — fresh parts, same job.');
    } else {
      game.clearAll();
      game.say('Nothing to reset — pick a scene first.');
    }
  });
  document.getElementById('btn-undo').addEventListener('click', () => {
    sfx.uiClick();
    game.undo();
  });
  const snapButton = document.getElementById('btn-snap');
  snapButton.addEventListener('click', () => {
    sfx.uiClick();
    game.snapGrid = !game.snapGrid;
    snapButton.classList.toggle('on', game.snapGrid);
    snapButton.setAttribute('aria-pressed', String(game.snapGrid));
    snapButton.textContent = game.snapGrid ? 'Snap to grid: on' : 'Snap to grid: off';
    game.say(game.snapGrid ? 'Snap to grid on — spawns and drags land on the grid.' : 'Snap to grid off.');
  });

  wireCampaign(game, sceneButtons);

  game.messageEl = document.getElementById('message');
}

// ---- the campaign board -------------------------------------------------
// The scene buttons carry each job's best stars in the toolbar itself,
// so the campaign's progress shows in every screenshot; the board
// overlay is the full contract: every job, its objective, its stars and
// a button that loads it.
function wireCampaign(game, sceneButtons) {
  const overlay = document.getElementById('campaign-overlay');
  const jobsEl = document.getElementById('campaign-jobs');
  const totalEl = document.getElementById('campaign-total');

  function refresh() {
    for (const btn of sceneButtons) {
      const stars = game.campaign ? game.campaign.stars[btn.dataset.scene] || 0 : 0;
      btn.textContent = stars > 0 ? `${btn.dataset.label} ${starText(stars)}` : btn.dataset.label;
    }
    const statEl = document.getElementById('stat-campaign');
    if (statEl && game.campaign) statEl.textContent = `★ ${totalStars(game.campaign)}/${MAX_STARS}`;
    if (!overlay.hidden) renderBoard();
  }

  function renderBoard() {
    totalEl.textContent = `Best stars so far — ${totalStars(game.campaign)} of ${MAX_STARS}`;
    jobsEl.innerHTML = '';
    for (const job of JOB_LIST) {
      const stars = game.campaign.stars[job.kind] || 0;
      const row = document.createElement('div');
      row.className = 'campaign-job';
      const main = document.createElement('div');
      main.className = 'job-main';
      const name = document.createElement('div');
      name.className = 'job-name';
      name.textContent = job.name;
      const objective = document.createElement('div');
      objective.className = 'job-objective';
      objective.textContent = job.objective;
      main.append(name, objective);
      const starEl = document.createElement('div');
      if (job.kind === 'playground') {
        starEl.className = 'job-stars none';
        starEl.textContent = 'NO STARS — FREE PLAY';
      } else {
        starEl.className = 'job-stars';
        starEl.textContent = starText(stars);
      }
      const play = document.createElement('button');
      play.type = 'button';
      play.textContent = 'Play';
      play.addEventListener('click', () => {
        sfx.ensureAudio(); sfx.uiClick();
        game.closeCampaign();
        game.loadScene(job.kind);
      });
      row.append(main, starEl, play);
      jobsEl.append(row);
    }
  }

  game.openCampaign = function openCampaign() {
    renderBoard();
    overlay.hidden = false;
  };
  game.closeCampaign = function closeCampaign() {
    overlay.hidden = true;
  };
  game.refreshCampaignUI = refresh;

  document.getElementById('btn-campaign').addEventListener('click', () => {
    sfx.uiClick();
    if (overlay.hidden) game.openCampaign();
    else game.closeCampaign();
  });
  document.getElementById('btn-campaign-close').addEventListener('click', () => {
    sfx.uiClick();
    game.closeCampaign();
  });
  refresh();
}

export function refreshStats(game) {
  const objectsEl = document.getElementById('stat-objects');
  const fpsEl = document.getElementById('stat-fps');
  const extraEl = document.getElementById('stat-extra');
  const extraLabel = document.getElementById('stat-extra-label');
  if (objectsEl) objectsEl.textContent = String(game.dynamicCount);
  if (fpsEl) fpsEl.textContent = String(Math.round(game.fps));
  if (!extraEl) return;
  if (game.mission) {
    extraLabel.textContent = 'Mission';
    const m = game.mission;
    extraEl.textContent = m.done ? `${'★'.repeat(m.stars)}${'☆'.repeat(3 - m.stars)}` : m.display;
  } else if (game.sceneKind === 'tower') {
    extraLabel.textContent = 'Toppled';
    const pct = towerToppledPercent(game);
    extraEl.textContent = pct === null ? '—' : `${pct}%`;
  } else if (game.sceneKind === 'bridge') {
    extraLabel.textContent = 'Bridge';
    extraEl.textContent = game.bridge && game.bridge.crossed ? 'Crossed!' : 'Not yet';
  } else if (game.sceneKind === 'ramp') {
    extraLabel.textContent = 'Cars';
    extraEl.textContent = String(game.cars.length);
  } else {
    extraLabel.textContent = 'Parts';
    extraEl.textContent = String(game.dynamicCount);
  }
}
