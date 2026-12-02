# Rubik's Cube solver

Two-phase (Kociemba) solver for make.fun's "Build the best Rubik's Cube solver, 29 November 2026" bounty.

How it works: the kit's two-phase search (`twophase.mjs`) is run over all 24 whole-cube orientations of the cube, plus all 24 orientations of the inverse cube state (inverted back), each with a fixed node budget. The search is deterministic: every budget is a node count, never the clock, so two runs write identical bytes.

Practice set score (kit scorer): **715,552 / 1,000,000** (house baseline two-phase 1.0.0: 564,967), all 10 cubes solved, ~27 s wall for the set.

Run: `node main.ts` with `MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR` set (defaults `/input` and `/output`).
