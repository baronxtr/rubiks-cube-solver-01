// Entry point: node /bot/main.ts
// Reads $MAKEFUN_INPUT_DIR/<id>/cube.txt (10 cubes), writes $MAKEFUN_OUTPUT_DIR/<id>/solution.txt.
// Plain JavaScript in a .ts file (Node 22 strips types; this file uses no TypeScript syntax).
// Deterministic: fixed node budgets, no clock, no randomness, no network.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables } from './twophase.mjs';
import { solveCube } from './solver.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  // par (scramble length - 2) is 14..16 but the scramble is never shown, so pass the
  // minimum, 14: the early stop (best <= par) then only fires on a solution of <= 14 moves,
  // which always scores the maximum 1000 points whatever the true par is. A 15- or
  // 16-move solution might still be improvable, so the search keeps going for those.
  const moves = solveCube(facelets, 14);
  const cube = Cube.fromFacelets(facelets);
  if (!cube.apply(moves).isSolved()) throw new Error(`${id}: solution does not solve the cube`);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
