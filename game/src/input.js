// input.js — keyboard controls. A and D drive every car on the stage
// (there is usually one), Space pauses, Esc drops whatever the pointer
// was in the middle of, and R gives the current scene a fresh start.

import { cancelPicks } from './tools.js';

export function wireKeys(game) {
  const held = new Set();
  const updateDrive = () => {
    let drive = 0;
    if (held.has('KeyD')) drive += 1;
    if (held.has('KeyA')) drive -= 1;
    for (const car of game.cars) car.drive = drive;
  };

  window.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.code === 'KeyZ') {
      event.preventDefault();
      if (!event.repeat) game.undo();
      return;
    }
    if (event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat) game.togglePause();
      return;
    }
    if (event.code === 'Escape') {
      cancelPicks(game);
      game.say('Picks cleared.');
      return;
    }
    if (event.code === 'KeyR' && !event.repeat) {
      if (game.sceneKind) game.loadScene(game.sceneKind);
      return;
    }
    held.add(event.code);
    updateDrive();
  });

  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    updateDrive();
  });

  window.addEventListener('blur', () => {
    held.clear();
    updateDrive();
  });
}
