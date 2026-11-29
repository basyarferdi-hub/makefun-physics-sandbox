// Rubble City — hand-in program (Node 22, standard library only).
//
// The game itself is the static site in game/ (open game/index.html in a
// browser, no build step, no network). This program delivers it: it copies
// game/ and screenshots/ into the output directory and writes dossier.json
// there with buildDossier from the vendored make.fun library, so the judge
// reads exactly the files that were handed in.
//
//   node serve.ts                                  play it locally
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   hand it in locally

import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy a directory tree file by file. Names starting with a dot are skipped
// on purpose: the grader's own copy rejects a path that is not a plain
// relative name, and a stray .gitkeep or .DS_Store would sink the whole run.
function copyTree(sourceDir: string, targetDir: string): number {
  mkdirSync(targetDir, { recursive: true });
  let copied = 0;
  for (const entry of readdirSync(sourceDir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const from = join(sourceDir, entry.name);
    const to = join(targetDir, entry.name);
    if (entry.isDirectory()) copied += copyTree(from, to);
    else if (entry.isFile()) {
      copyFileSync(from, to);
      copied += 1;
    }
  }
  return copied;
}

const gameFiles = copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
let shotFiles = 0;
const shotsSource = join(repoRoot, 'screenshots');
if (existsSync(shotsSource)) {
  shotFiles = copyTree(shotsSource, join(outputDir, 'screenshots'));
} else {
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
}

// The caps mirror the sealed scorer's gate: at most 4 screenshots of at most
// 256 KiB each, at most 993 entries and 48 MiB under game/, paths of at most
// 1000 bytes, and the dossier text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const bytes = statSync(join(outputDir, 'dossier.json')).size;
  console.log(`rubble-city: handed in ${gameFiles} game files and ${shotFiles} screenshots; dossier.json is ${bytes} bytes`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`rubble-city: the dossier library refused this entry: ${err.message}`);
  } else {
    console.error('rubble-city: hand-in failed before the dossier could be written');
  }
  process.exitCode = 1;
}
