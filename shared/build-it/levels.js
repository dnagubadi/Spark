// Build It: the hand-made levels. The AI picks levels by name; it never makes them.
//
// All numbers are grid cells (GRID: 24 columns × 14 rows, row 0 at the top).
//   start: where the thing is dropped (the middle of that cell)
//   goal:  a cup whose inside is cells x .. x+w-1 on row y; it has a lip on each side
//          and sits on whatever is below it (the floor, or a wall)
//   walls: fixed blocks { x, y, w, h }
//   bell:  where the bell hangs for the "ring-bell" twist (levels without one never get it)
//   needs: a piece the level can't be solved without ("spring")
//
// Every level has a tested solution in tests/build-it.test.js: a machine that
// gets a ball into the goal in the real physics. Change a level, re-solve it there.

import { GRID } from "./menu.js";

export const LEVELS = {
  // ---- easy ----
  "first-drop": {
    difficulty: 1, start: { x: 2, y: 1 }, goal: { x: 16, y: 13, w: 5 }, walls: [],
    bell: { x: 10, y: 6 },
  },
  "over-wall": {
    difficulty: 1, start: { x: 2, y: 1 }, goal: { x: 17, y: 13, w: 6 }, walls: [{ x: 12, y: 9, w: 1, h: 5 }],
    bell: { x: 9, y: 5 },
  },
  "the-shelf": {
    difficulty: 1, start: { x: 2, y: 1 }, goal: { x: 14, y: 13, w: 5 }, walls: [{ x: 0, y: 5, w: 7, h: 1 }],
  },
  // ---- medium ----
  "the-gap": {
    difficulty: 2, start: { x: 2, y: 1 }, goal: { x: 17, y: 9, w: 5 }, walls: [{ x: 16, y: 10, w: 8, h: 4 }],
    bell: { x: 10, y: 4 },
  },
  zigzag: {
    difficulty: 2, start: { x: 21, y: 1 }, goal: { x: 1, y: 13, w: 5 },
    walls: [{ x: 14, y: 5, w: 10, h: 1 }, { x: 0, y: 9, w: 9, h: 1 }],
  },
  "up-high": {
    difficulty: 2, start: { x: 2, y: 1 }, goal: { x: 19, y: 5, w: 3 }, walls: [{ x: 18, y: 6, w: 6, h: 8 }],
    needs: "spring",
  },
  // ---- hard ----
  "tiny-cup": {
    difficulty: 3, start: { x: 2, y: 1 }, goal: { x: 19, y: 13, w: 3 }, walls: [{ x: 13, y: 10, w: 1, h: 4 }],
    bell: { x: 8, y: 4 },
  },
  "two-floors": {
    difficulty: 3, start: { x: 21, y: 1 }, goal: { x: 1, y: 13, w: 4 },
    walls: [{ x: 12, y: 5, w: 12, h: 1 }, { x: 4, y: 9, w: 20, h: 1 }],
  },
};

// Is a placed piece somewhere it may go? Inside the grid, not on the start cell or
// inside the goal cup. (The normalizer uses this too, for saved machines.)
export function pieceAllowed(level, p) {
  if (p.x < 0 || p.y < 0 || p.x >= GRID.cols || p.y >= GRID.rows) return false;
  if (level.start && p.x === level.start.x && p.y === level.start.y) return false;
  const g = level.goal;
  if (g && p.y === g.y && p.x >= g.x && p.x < g.x + g.w) return false;
  return true;
}

export const LEVEL_IDS = Object.keys(LEVELS);
export const levelsOf = (difficulty) => LEVEL_IDS.filter((id) => LEVELS[id].difficulty === difficulty);
