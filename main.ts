// Ember Clash — the entry program.
//
// Copies the playable game and its screenshots into the output directory
// and writes the dossier the gate compares against its own build. It runs
// on Node 22 with the standard library only, reads nothing from the
// network, and writes the same bytes on every run.

import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));

// The grader hands us /output; outside it, MAKEFUN_OUTPUT_DIR stands in.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTreeInto(srcDir, destDir) {
  mkdirSync(destDir, { recursive: true });
  cpSync(srcDir, destDir, { recursive: true });
}

// Empty the output directory without removing the directory itself: the
// grader owns it and refuses to let our process delete it. Files copied
// in by an earlier run can be read-only, so loosen each entry before
// removing it, otherwise a second run cannot clear the first run's files.
function loosenEntry(entry) {
  const info = lstatSync(entry);
  if (info.isSymbolicLink()) return;
  if (info.isDirectory()) {
    chmodSync(entry, 0o755);
    for (const name of readdirSync(entry)) loosenEntry(join(entry, name));
    return;
  }
  chmodSync(entry, 0o644);
}

function clearContents(dir) {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    const entry = join(dir, name);
    loosenEntry(entry);
    rmSync(entry, { recursive: true, force: true });
  }
}

function handIn() {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(gameDir)) throw new Error('game/: no such directory in this repository');
  if (!existsSync(shotsDir)) throw new Error('screenshots/: no such directory in this repository');

  // Start from a clean slate so a stale file can never leak into the entry.
  clearContents(outputDir);

  copyTreeInto(gameDir, join(outputDir, 'game'));
  copyTreeInto(shotsDir, join(outputDir, 'screenshots'));

  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
}

handIn();
