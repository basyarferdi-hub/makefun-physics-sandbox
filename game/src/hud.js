// hud.js — wires the toolbar in index.html to the game: spawn and
// material pickers, the tool selector, gravity direction and strength,
// time controls, scene buttons, and the live readouts (object count,
// FPS, and the scene's own score line).

import * as sfx from './audio.js';
import { towerToppledPercent } from './scenes.js';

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

  all('[data-scene]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.ensureAudio(); sfx.uiClick();
      game.loadScene(btn.dataset.scene);
    });
  });
  document.getElementById('btn-clear').addEventListener('click', () => {
    sfx.uiClick();
    game.clearAll();
    game.say('Stage cleared. Empty streets — build something worth breaking.');
  });

  game.messageEl = document.getElementById('message');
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
