// Solver core: Kociemba two-phase over all 24 whole-cube orientations, forward and inverse.
// Deterministic: every search is bounded by a NODE COUNT, never by the clock. No Date, no
// randomness, no environment reads, no network. The same input always yields the same bytes.
import { Cube } from './cube.mjs';
import { solve } from './twophase.mjs';
import { ROTATIONS, rotateString, unmapMoves } from './rotations.mjs';

// Node budgets (tuned on the practice set; whole 10-cube run ~25s wall on a desktop core).
// F1.5M+I1M and F2M+I1M score identically (715,552); F1.5M+I750k keeps the same score
// with the lowest wall time. F1M drops i005 to 18 moves; I500k drops i006 to 20 moves.
export const FWD_NODES_PER_ORIENTATION = 1500000;
export const INV_NODES_PER_ORIENTATION = 750000;

/** The inverse of a cube state (as a permutation): cp/co/ep/eo inverted. */
export function inverseCube(cube) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    inv.cp[cube.cp[i]] = i;
    inv.co[cube.cp[i]] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inv.ep[cube.ep[i]] = i;
    inv.eo[cube.ep[i]] = cube.eo[i];
  }
  return inv;
}

/** Invert a move sequence: reverse order, invert each move (quarter <-> counter-quarter, half stays). */
export function invertMoves(moves) {
  return moves.slice().reverse().map((m) => {
    const f = (m / 3) | 0;
    const p = m % 3;
    return f * 3 + (p === 0 ? 2 : p === 2 ? 0 : 1);
  });
}

/**
 * Solve one cube (facelet string) and return the shortest move list found.
 * par is the scoring par (scramble length - 2); once a solution of length <= par is found the
 * cube already earns the maximum 1000 points, so the search stops early on that cube.
 * The search is deterministic: fixed orientation order, fixed node budgets, stops only on
 * found lengths, never on the clock.
 */
export function solveCube(facelets, par) {
  const orig = Cube.fromFacelets(facelets);
  if (orig === null) throw new Error('cube.txt names no cube');
  let best = 99;
  let bestMoves = null;

  // Forward: all 24 orientations of the cube itself.
  for (const rot of ROTATIONS) {
    if (best <= par) break;
    const r = solve(Cube.fromFacelets(rotateString(facelets, rot)), {
      maxLength: Math.min(22, best - 1),
      nodes: FWD_NODES_PER_ORIENTATION,
    });
    if (r.moves && r.moves.length < best) {
      best = r.moves.length;
      bestMoves = unmapMoves(r.moves, rot);
    }
  }

  // Inverse: all 24 orientations of the inverse cube state; invert the solution back.
  // Two-phase treats a state asymmetrically, so the inverse search finds different (sometimes
  // shorter) solutions. Only runs while the cube is above par.
  if (best > par) {
    const invS = inverseCube(orig).toFacelets();
    for (const rot of ROTATIONS) {
      if (best <= par) break;
      const r = solve(Cube.fromFacelets(rotateString(invS, rot)), {
        maxLength: Math.min(22, best - 1),
        nodes: INV_NODES_PER_ORIENTATION,
      });
      if (r.moves && r.moves.length < best) {
        best = r.moves.length;
        bestMoves = invertMoves(unmapMoves(r.moves, rot));
      }
    }
  }

  // Fallback (never triggered on the practice set): first solution, identity orientation.
  if (bestMoves === null) {
    const r = solve(orig, { maxLength: 22, first: true });
    if (!r.moves) throw new Error('two-phase found no solution');
    bestMoves = r.moves;
  }
  return bestMoves;
}
