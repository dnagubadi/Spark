// Explore It: make a world from a seed and the kid's knobs. Pure JS (no DOM), so the
// tests run it in node. The AI never draws or places anything: this file decides every
// tile, where the explorer starts, and where the 4 landmarks and 3 hidden spots go.
//
// generateWorld({ seed, biome, explorer, knobs: { water, height, wild, warmth, time, size }, features })
//   -> { cols, rows, tiles: Uint8Array, start: {x,y}, spots: [{x,y} x4], hidden: [{x,y} x3], mode, biome }
//
// Same input, same world. `time` only tints (tiles.js timeTint), it never changes tiles.
// Every world is playable: landmarks and hidden spots are only placed where the explorer
// can walk to from the start, and cut-off land gets a bridge or a path.

import { createNoise2D } from "simplex-noise";
import { mulberry32, mixSeed } from "./seed.js";
import { T, canWalk, moveMode, isWater } from "./tiles.js";
import { WORLD, KNOB_DEFAULTS, FEATURE_IDS, MAX_FEATURE, BIOME_IDS } from "./menu.js";

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const SPOT_GAP = 8;

// Features change the ground in this order, so the same presses always make the same world.
const HEIGHT_FEATURES = ["mountain", "lake", "crater"];
const TILE_FEATURES = ["river", "canyon", "reef", "grove", "path"];

function quantile(sorted, q) {
  const i = Math.max(0, Math.min(sorted.length - 1, Math.floor(q * (sorted.length - 1))));
  return sorted[i];
}

export function knobValues(knobs = {}) {
  const out = {};
  for (const [k, d] of Object.entries(KNOB_DEFAULTS)) {
    const v = Number(knobs[k]);
    out[k] = Number.isFinite(v) ? Math.max(0, Math.min(100, v)) / 100 : d / 100;
  }
  return out;
}

export function generateWorld({ seed = 1, biome = "island", explorer = "kid", knobs = {}, features = {} } = {}) {
  const { cols, rows } = WORLD;
  const N = cols * rows;
  biome = BIOME_IDS.includes(biome) ? biome : "island";
  const k = knobValues(knobs);
  const mode = moveMode(biome, explorer);
  const idx = (x, y) => y * cols + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows;
  const counts = Object.fromEntries(FEATURE_IDS.map((f) => [f, Math.max(0, Math.min(MAX_FEATURE, Math.floor(Number(features[f]) || 0)))]));

  // 1. Height map: 2 octaves of seeded simplex noise. `size` zooms the noise.
  const n1 = createNoise2D(mulberry32(mixSeed(seed, "h1")));
  const n2 = createNoise2D(mulberry32(mixSeed(seed, "h2")));
  const n3 = createNoise2D(mulberry32(mixSeed(seed, "wild")));
  const freq = lerp(0.11, 0.035, k.size);
  const h = new Float32Array(N);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let v = n1(x * freq, y * freq) * 0.68 + n2(x * freq * 2.3, y * freq * 2.3) * 0.32;
      v = (v + 1) / 2;
      if (biome === "island" || biome === "ocean") {
        // An island: the ground sinks toward the edges.
        const dx = (x - cols / 2) / (cols / 2), dy = (y - rows / 2) / (rows / 2);
        v -= (dx * dx + dy * dy) * 0.45;
      }
      h[idx(x, y)] = v;
    }
  }

  const baseSorted = Float32Array.from(h).sort();
  const landPoint = (rand, minQ = 0.55) => {
    const floor = quantile(baseSorted, minQ);
    for (let tries = 0; tries < 80; tries++) {
      const x = 4 + Math.floor(rand() * (cols - 8)), y = 4 + Math.floor(rand() * (rows - 8));
      if (h[idx(x, y)] >= floor || tries > 60) return { x, y };
    }
    return { x: cols >> 1, y: rows >> 1 };
  };
  const bump = (cx, cy, r, amp, ring = false) => {
    for (let y = Math.max(0, cy - r * 2); y < Math.min(rows, cy + r * 2 + 1); y++) {
      for (let x = Math.max(0, cx - r * 2); x < Math.min(cols, cx + r * 2 + 1); x++) {
        const d = Math.hypot(x - cx, y - cy) / r;
        if (ring) h[idx(x, y)] += amp * (Math.exp(-((d - 1) ** 2) * 6) - 0.9 * Math.exp(-d * d * 2.2));
        else h[idx(x, y)] += amp * Math.exp(-d * d);
      }
    }
  };

  // 2. Features that shape the height map: mountains, lakes, craters.
  for (const f of HEIGHT_FEATURES) {
    for (let n = 0; n < counts[f]; n++) {
      const rand = mulberry32(mixSeed(seed, f, n));
      if (f === "mountain") { const p = landPoint(rand, 0.6); bump(p.x, p.y, 4 + Math.floor(rand() * 2), 0.55); }
      if (f === "lake") { const p = landPoint(rand, 0.55); bump(p.x, p.y, 3 + Math.floor(rand() * 2), -0.7); }
      if (f === "crater") { const p = landPoint(rand, 0.5); bump(p.x, p.y, 3 + Math.floor(rand() * 2), 0.35, true); }
    }
  }

  // 3. Turn heights into ground. Water, peaks and hills are set by share of the map,
  //    so a knob always does what it says whatever the seed.
  const sorted = Float32Array.from(h).sort();
  const waterShare = {
    island: lerp(0.12, 0.62, k.water), ocean: lerp(0.58, 0.9, k.water), forest: lerp(0.04, 0.45, k.water),
    desert: lerp(0.02, 0.3, k.water), ice: lerp(0.06, 0.5, k.water), moon: lerp(0.05, 0.45, k.water),
    cave: lerp(0.03, 0.35, k.water), city: lerp(0.04, 0.35, k.water),
  }[biome];
  const sea = quantile(sorted, waterShare);
  const deep = quantile(sorted, waterShare * 0.62);
  const beach = quantile(sorted, Math.min(0.99, waterShare + 0.04));
  const peakShare = lerp(0.0, 0.1, k.height);
  const hillShare = lerp(0.03, 0.22, k.height);
  const peak = quantile(sorted, 1 - peakShare);
  const hill = quantile(sorted, 1 - peakShare - hillShare);
  const tiles = new Uint8Array(N);
  const ground = { island: T.grass, ocean: T.sand, forest: T.jungleFloor, desert: T.dunes, ice: T.snow, moon: T.moonRock, cave: T.floor, city: T.floor }[biome];

  for (let i = 0; i < N; i++) {
    const v = h[i];
    // Warmth: cold makes snow and ice, hot makes sand. Higher ground is colder.
    const warm = k.warmth - Math.max(0, v - sea) * 0.6;
    let t;
    if (v < sea) {
      if (biome === "moon") t = T.moonDust;
      else t = v < deep ? T.deepWater : T.shallowWater;
      if (t !== T.moonDust && (biome === "ice" ? warm < 0.62 : warm < 0.14)) t = T.ice;
    } else if (peakShare > 0.004 && v >= peak) {
      t = biome === "cave" ? T.wall : biome === "city" ? T.building : T.mountainPeak;
    } else if (v >= hill) {
      t = biome === "cave" || biome === "city" ? ground : T.hills;
      if (warm < 0.2 && biome !== "cave") t = T.snow;
    } else if (v < beach && (biome === "island" || biome === "ocean" || biome === "forest")) {
      t = T.sand;
    } else {
      t = ground;
      if (biome !== "moon" && biome !== "cave" && biome !== "city") {
        if (warm < 0.22) t = T.snow;
        else if (warm > 0.8) t = biome === "desert" ? T.dunes : T.sand;
      }
    }
    tiles[i] = t;
  }

  // 4. Biome rules.
  if (biome === "cave") {
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const edge = Math.min(x, y, cols - 1 - x, rows - 1 - y);
      const wobble = (n2(x * 0.3, y * 0.3) + 1) * 1.2;
      if (edge < 1 + wobble) tiles[idx(x, y)] = T.wall;
    }
  }
  if (biome === "city") {
    // Streets every 8 tiles on flat ground; old buildings in between.
    const gr = mulberry32(mixSeed(seed, "city"));
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = idx(x, y);
      if (tiles[i] !== T.floor) continue;
      if (x % 8 === 3 || y % 8 === 3) tiles[i] = T.path;
      else if (x % 8 >= 5 && y % 8 >= 5 && gr() < 0.7) tiles[i] = T.building;
    }
  }

  // What's under each tile before plants and rocks go on top (for drawing decor tiles).
  const preScatter = Uint8Array.from(tiles);

  // 5. Wild: trees and rocks, in clumps. More wild, more stuff.
  const scatter = mulberry32(mixSeed(seed, "scatter"));
  const density = lerp(0.0, 0.34, k.wild);
  const plant = (t) => {
    if (biome === "moon" || biome === "ice" || biome === "desert") return T.rocks;
    if (biome === "cave") return T.crystals;
    if (biome === "city") return T.trees;
    return t === T.sand || t === T.dunes || t === T.snow ? T.rocks : T.trees;
  };
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = idx(x, y);
    const t = tiles[i];
    if (!(t === ground || t === T.grass || t === T.hills || t === T.sand || t === T.snow || t === T.dunes)) continue;
    const clump = (n3(x * 0.18, y * 0.18) + 1) / 2;
    if (scatter() < density * clump * 1.6) tiles[i] = plant(t);
  }

  // 6. Features drawn on the tiles: rivers, canyons, reefs, groves, paths.
  for (const f of TILE_FEATURES) {
    for (let n = 0; n < counts[f]; n++) {
      const rand = mulberry32(mixSeed(seed, f, n));
      if (f === "river") river(rand);
      if (f === "canyon") canyon(rand);
      if (f === "reef") reef(rand);
      if (f === "grove") grove(rand);
      if (f === "path") path(rand);
    }
  }

  function river(rand) {
    // From high ground, step downhill until we reach water (or the edge).
    let best = null;
    for (let tries = 0; tries < 60; tries++) {
      const x = 2 + Math.floor(rand() * (cols - 4)), y = 2 + Math.floor(rand() * (rows - 4));
      if (!best || h[idx(x, y)] > h[idx(best.x, best.y)]) best = { x, y };
    }
    let { x, y } = best;
    const seen = new Set();
    for (let step = 0; step < 160; step++) {
      const i = idx(x, y);
      if (isWater(tiles[i]) && tiles[i] !== T.river) break;
      tiles[i] = biome === "moon" ? T.canyonFloor : T.river;
      seen.add(i);
      let next = null;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (!inside(nx, ny) || seen.has(idx(nx, ny))) continue;
        const score = h[idx(nx, ny)] + rand() * 0.02;
        if (!next || score < next.score) next = { x: nx, y: ny, score };
      }
      if (!next) break;
      ({ x, y } = next);
    }
  }
  function canyon(rand) {
    let x = 4 + rand() * (cols - 8), y = 4 + rand() * (rows - 8);
    let a = rand() * Math.PI * 2;
    for (let step = 0; step < 18; step++) {
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) {
        const tx = Math.round(x) + dx, ty = Math.round(y) + dy;
        if (inside(tx, ty) && !isWater(tiles[idx(tx, ty)])) tiles[idx(tx, ty)] = T.canyonFloor;
      }
      a += (rand() - 0.5) * 0.7;
      x += Math.cos(a); y += Math.sin(a);
    }
  }
  function reef(rand) {
    // A coral patch in shallow water near the shore (or in any water).
    let spot = null;
    for (let tries = 0; tries < 200 && !spot; tries++) {
      const x = 1 + Math.floor(rand() * (cols - 2)), y = 1 + Math.floor(rand() * (rows - 2));
      if (tiles[idx(x, y)] === T.shallowWater || (tries > 120 && isWater(tiles[idx(x, y)]))) spot = { x, y };
    }
    if (!spot) return;
    for (let y = spot.y - 2; y <= spot.y + 2; y++) for (let x = spot.x - 3; x <= spot.x + 3; x++) {
      if (inside(x, y) && isWater(tiles[idx(x, y)]) && rand() < 0.7) tiles[idx(x, y)] = T.coralReef;
    }
  }
  function grove(rand) {
    const p = landPoint(rand, 0.5);
    const tree = biome === "moon" ? T.rocks : biome === "cave" ? T.crystals : T.trees;
    for (let y = p.y - 3; y <= p.y + 3; y++) for (let x = p.x - 3; x <= p.x + 3; x++) {
      if (!inside(x, y) || isWater(tiles[idx(x, y)])) continue;
      if (Math.hypot(x - p.x, y - p.y) < 3.2 && rand() < 0.55) tiles[idx(x, y)] = tree;
    }
  }
  function path(rand) {
    let x = 2 + rand() * (cols - 4), y = 2 + rand() * (rows - 4);
    let a = rand() * Math.PI * 2;
    for (let step = 0; step < 34; step++) {
      const tx = Math.round(x), ty = Math.round(y);
      if (!inside(tx, ty)) { a += Math.PI; x += Math.cos(a) * 2; y += Math.sin(a) * 2; continue; }
      const i = idx(tx, ty);
      tiles[i] = isWater(tiles[i]) || tiles[i] === T.deepWater ? T.bridge : T.path;
      a += (rand() - 0.5) * 0.6;
      x += Math.cos(a); y += Math.sin(a);
    }
  }

  // 7. Reachability. Start near the middle of the biggest walkable area, then join
  //    other big areas to it with a bridge or a path, so the world is one piece.
  const walk = (i) => canWalk(tiles[i], mode);
  const label = () => {
    const comp = new Int32Array(N).fill(-1);
    const sizes = [];
    for (let s = 0; s < N; s++) {
      if (comp[s] !== -1 || !walk(s)) continue;
      const id = sizes.length;
      let size = 0;
      const q = [s];
      comp[s] = id;
      while (q.length) {
        const i = q.pop(); size++;
        const x = i % cols, y = (i / cols) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (!inside(nx, ny)) continue;
          const j = idx(nx, ny);
          if (comp[j] === -1 && walk(j)) { comp[j] = id; q.push(j); }
        }
      }
      sizes.push(size);
    }
    return { comp, sizes };
  };

  let { comp, sizes } = label();
  if (!sizes.length) {
    // Nothing walkable (it can't really happen): lay a cross of paths.
    for (let x = 0; x < cols; x++) tiles[idx(x, rows >> 1)] = T.path;
    for (let y = 0; y < rows; y++) tiles[idx(cols >> 1, y)] = T.path;
    ({ comp, sizes } = label());
  }
  let main = sizes.indexOf(Math.max(...sizes));

  // Join each other area of 10+ tiles to the main one along the shortest line.
  for (let joins = 0; joins < 8; joins++) {
    const other = sizes.map((s, id) => ({ s, id })).filter((c) => c.id !== main && c.s >= 10).sort((a, b) => b.s - a.s)[0];
    if (!other) break;
    // BFS over any tile from the other area until we touch the main area.
    const from = new Int32Array(N).fill(-2);
    const q = [];
    for (let i = 0; i < N; i++) if (comp[i] === other.id) { from[i] = -1; q.push(i); }
    let hit = -1;
    for (let qi = 0; qi < q.length && hit < 0; qi++) {
      const i = q[qi];
      const x = i % cols, y = (i / cols) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (!inside(nx, ny)) continue;
        const j = idx(nx, ny);
        if (from[j] !== -2) continue;
        from[j] = i;
        if (comp[j] === main) { hit = j; break; }
        q.push(j);
      }
    }
    if (hit < 0) break;
    for (let i = from[hit]; i >= 0 && comp[i] !== other.id; i = from[i]) {
      if (!walk(i)) tiles[i] = isWater(tiles[i]) || tiles[i] === T.ice ? T.bridge : T.path;
    }
    ({ comp, sizes } = label());
    main = sizes.indexOf(Math.max(...sizes));
  }

  // Start: the main-area tile closest to the middle.
  let start = null;
  for (let i = 0, bestD = Infinity; i < N; i++) {
    if (comp[i] !== main) continue;
    const x = i % cols, y = (i / cols) | 0;
    const d = Math.hypot(x - cols / 2, (y - rows / 2) * 1.3);
    if (d < bestD) { bestD = d; start = { x, y }; }
  }

  // 8. Landmarks (4) and hidden spots (3): reachable, spread out, away from the start.
  const reach = [];
  for (let i = 0; i < N; i++) if (comp[i] === main) reach.push(i);
  const pr = mulberry32(mixSeed(seed, "spots"));
  for (let i = reach.length - 1; i > 0; i--) { const j = Math.floor(pr() * (i + 1)); [reach[i], reach[j]] = [reach[j], reach[i]]; }
  let picked = [];
  for (let gap = SPOT_GAP; gap >= 2 && picked.length < 7; gap -= 2) {
    picked = [];
    for (const i of reach) {
      const p = { x: i % cols, y: (i / cols) | 0 };
      if (Math.hypot(p.x - start.x, p.y - start.y) < Math.min(6, gap)) continue;
      if (picked.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= gap)) picked.push(p);
      if (picked.length === 7) break;
    }
  }
  while (picked.length < 7) picked.push({ ...start }); // only for a tiny broken world

  // The ground under decor tiles (trees, rocks, peaks…), so they can be drawn on top.
  const under = new Uint8Array(N);
  const decorUnder = { [T.trees]: ground, [T.rocks]: ground, [T.crystals]: T.floor, [T.mountainPeak]: T.hills, [T.building]: T.floor, [T.coralReef]: T.shallowWater, [T.bridge]: T.shallowWater };
  for (let i = 0; i < N; i++) {
    const t = tiles[i];
    if (!(t in decorUnder)) { under[i] = t; continue; }
    const before = preScatter[i];
    under[i] = before in decorUnder ? (t === T.mountainPeak && biome !== "cave" ? T.hills : decorUnder[t]) : before;
    if ((t === T.coralReef || t === T.bridge) && !isWater(under[i])) under[i] = T.shallowWater;
    if (t === T.bridge && under[i] === T.shallowWater && isWater(before)) under[i] = before;
  }

  // The Moon has no plants, grass or snow: swap any that crept in for Moon ground, and
  // draw its hills and peaks in gray. Walkability stays the same, so spots stay reachable.
  if (biome === "moon") {
    const MOON = { [T.hills]: T.highlands, [T.grass]: T.moonRock, [T.snow]: T.moonRock, [T.jungleFloor]: T.moonRock, [T.mountainPeak]: T.moonPeak, [T.trees]: T.rocks };
    for (let i = 0; i < N; i++) {
      if (tiles[i] in MOON) tiles[i] = MOON[tiles[i]];
      if (under[i] in MOON) under[i] = MOON[under[i]];
    }
  }

  return {
    cols, rows, tiles, under, start, mode, biome,
    spots: picked.slice(0, 4),
    hidden: picked.slice(4, 7),
    reachable: reach.length,
  };
}

// The shortest walk between two tiles (4-way), as a list of {x,y} from a (excluded) to b.
// Used for tap-to-walk, the journal's "Go to" buttons and "Show me". [] if no way.
export function findPath(world, a, b) {
  const { cols, rows, tiles, mode } = world;
  const N = cols * rows;
  const from = new Int32Array(N).fill(-2);
  const s = a.y * cols + a.x, goal = b.y * cols + b.x;
  if (s === goal) return [];
  from[s] = -1;
  const q = [s];
  for (let qi = 0; qi < q.length; qi++) {
    const i = q[qi];
    if (i === goal) break;
    const x = i % cols, y = (i / cols) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const j = ny * cols + nx;
      if (from[j] !== -2) continue;
      if (j !== goal && !canWalk(tiles[j], mode)) continue;
      from[j] = i;
      q.push(j);
    }
  }
  if (from[goal] === -2) return [];
  const out = [];
  for (let i = goal; i !== s; i = from[i]) out.push({ x: i % cols, y: (i / cols) | 0 });
  return out.reverse();
}

// A short fingerprint of the tiles, for tests ("same input, same world").
export function worldHash(world) {
  let h = 2166136261 >>> 0;
  for (const t of world.tiles) { h ^= t; h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(16);
}
