// Shared assets: the geometry. No drawing and no DOM here, only numbers, so the
// same outline can be drawn (studio/src/assets/render.js), turned into a physics
// body (Matter.js), or used as a sprite's hit area (Phaser).
//
// How a body is described
// -----------------------
// Every body is a spine with a width at each point along it, mirrored on both
// sides, like a potter's profile:
//   r(t) = half the width at a point t along the body (t = 0 bottom/back, 1 top/front)
//   L    = how long the spine is, W = the full width where r is 1
// "upright" bodies stand on their bottom end; "lying" bodies lie along the ground
// with the back on the left and the front on the right. Both use the same numbers:
// a lying body is an upright one turned on its side.
//
// The pose: live changes, on top of the recipe
// --------------------------------------------
// pose.moves holds the Change It knob moves (0..1 each, 0.5 = no change):
//   stretch-tall  longer/shorter spine        stretch-wide  wider/thinner
//   bend-sides    flatter/curvier outline     wobble        wiggly bumps
//   taper         narrower/wider top end      puff-top      puffs the top/front end out
// plus pose.squash (0..1, squashes it flat for a beat in Hear It), pose.grow (a
// multiplier for the spine, used by the "bake" reveal) and pose.spin (wobble phase).

import { ASPECT } from "./menu.js";

export const NEUTRAL = { "stretch-tall": 0.5, "stretch-wide": 0.5, "bend-sides": 0.5, wobble: 0, taper: 0.5, "puff-top": 0.15 };

const smooth = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

// ---------- Stored presets (the original 7 Change It bodies, unchanged) ----------
// fn: half-width at t. straight: the width "bend-sides" bends around (null = scale
// instead). height: spine length in units. openTop: draws a rim instead of a dome.
export const PRESET_SHAPES = {
  vase: { fn: (t) => 0.55 + 0.45 * Math.sin(Math.PI * (0.15 + t * 0.8)) - (t > 0.82 ? (t - 0.82) * 1.2 : 0), straight: 0.8, height: 1, openTop: true },
  bowl: { fn: (t) => 0.55 + 0.45 * Math.sqrt(t), straight: 0.8, height: 0.5, openTop: true },
  round: { fn: (t) => Math.max(0.18, Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))), straight: 0.75, height: 0.8, openTop: false },
  box: { fn: () => 1, straight: 1, height: 0.8, openTop: false },
  cone: { fn: (t) => 1 - 0.88 * t, straight: null, height: 1, openTop: false },
  tower: { fn: () => 0.62, straight: 0.62, height: 1.25, openTop: false },
  bottle: { fn: (t) => (t < 0.6 ? 1 : t < 0.8 ? 1 - ((t - 0.6) / 0.2) * 0.62 : 0.38), straight: null, height: 1.1, openTop: true },
};

// A preset as a list of n widths, scaled so the widest is 1 (what a profile looks like).
export function presetSamples(name, n = 10) {
  const fn = (PRESET_SHAPES[name] || PRESET_SHAPES.round).fn;
  const raw = Array.from({ length: n }, (_, i) => fn(i / (n - 1)));
  const top = Math.max(...raw);
  return raw.map((v) => Math.round(Math.max(0.05, v / top) * 100) / 100);
}

// A smooth curve through evenly spaced widths (Catmull-Rom), so 8 numbers make a
// smooth outline instead of a zigzag.
export function profileCurve(samples) {
  const n = samples.length;
  if (n === 1) return () => samples[0];
  const at = (i) => samples[Math.min(n - 1, Math.max(0, i))];
  return (t) => {
    const x = Math.min(1, Math.max(0, t)) * (n - 1);
    const i = Math.min(n - 2, Math.floor(x));
    const u = x - i;
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const v = 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
    return Math.max(0.03, v);
  };
}

// ---------- The body at this moment ----------
// Returns { orientation, L, W, r(t) in px, cap0, cap1, openTop, maxR, points, place }
//   points: the closed outline in the body's own frame (spine going up from 0,0)
//   cap0/cap1: how far the rounded ends stick out past the spine's bottom/top
export function bodyShape(asset, pose = {}, unit = 100) {
  const m = { ...NEUTRAL, ...pose.moves };
  const lying = asset.orientation === "lying";
  const preset = asset.preset !== "custom" ? PRESET_SHAPES[asset.preset] : null;

  // Spine length and width before knobs.
  let L0, W0;
  if (preset) {
    L0 = unit * preset.height * (lying ? 1.3 : 1);
    W0 = unit * 0.62;
  } else {
    const A = Math.min(ASPECT.max, Math.max(ASPECT.min, asset.aspect || (lying ? ASPECT.lying : ASPECT.upright)));
    const long = lying ? 1.35 : 1.1, thick = lying ? 0.8 : 1;
    if (A >= 1) { L0 = unit * long; W0 = Math.min(unit * thick, L0 / A); }
    else { W0 = unit * thick; L0 = W0 * A; }
  }
  const squash = pose.squash || 0;
  const L = L0 * (0.55 + m["stretch-tall"] * 0.9) * (pose.grow || 1) * (1 - 0.25 * squash);
  const W = W0 * (0.5 + m["stretch-wide"] * 1.0) * (1 + 0.2 * squash);

  // Half-width (0..1-ish) at t, after the knob moves.
  const prof = asset.profile?.length ? asset.profile : presetSamples("round");
  const base = preset ? preset.fn : profileCurve(prof);
  // Custom bodies bend around their average width, so "bend-sides" makes the
  // outline flatter (low) or more exaggerated (high).
  const straight = preset ? preset.straight : prof.reduce((a, b) => a + b, 0) / prof.length;
  const spin = pose.spin || 0;
  const unitR = (t) => {
    let r = base(t);
    if (straight !== null) r = straight + (r - straight) * (0.2 + m["bend-sides"] * 1.6);
    else r = r * (0.85 + m["bend-sides"] * 0.3);
    if (asset.preset === "box") r += (m["bend-sides"] - 0.35) * 0.35 * Math.sin(Math.PI * t);
    r *= 1 + (m.taper - 0.5) * 1.6 * t;
    r += m["puff-top"] * 0.5 * smooth(0.55, 0.95, t) * (1 - t) * 3;
    r += m.wobble * 0.12 * Math.sin(t * 26 + spin * 3);
    return Math.max(0.06, r);
  };
  const r = (t) => (unitR(t) * W) / 2;

  // The ends. Presets keep their old look: a flat bottom and either an open rim or
  // a dome on top. Custom bodies get rounded ends (only the top when upright).
  const r0 = r(0), r1 = r(1);
  let cap0 = 0, cap1 = 0, openTop = false;
  if (preset) {
    openTop = preset.openTop && !lying;
    cap1 = openTop ? 0 : (0.06 + m["puff-top"] * 0.3) * L;
  } else if (lying) {
    cap0 = r0 * 0.9;
    cap1 = r1 * 0.9 + m["puff-top"] * 0.08 * L;
  } else {
    cap1 = r1 * 0.8 + m["puff-top"] * 0.12 * L;
  }

  // Outline in the body's own frame: spine from (0,0) up to (0,-L).
  const N = 48;
  const pts = [];
  let maxR = 0;
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = r(t);
    maxR = Math.max(maxR, w);
    pts.push([-w, -t * L]);
  }
  const curve = (x0, y0, cx, cy, x1, y1) => {
    for (let i = 1; i < 12; i++) {
      const u = i / 12;
      pts.push([(1 - u) ** 2 * x0 + 2 * (1 - u) * u * cx + u * u * x1, (1 - u) ** 2 * y0 + 2 * (1 - u) * u * cy + u * u * y1]);
    }
  };
  if (cap1 > 0) curve(-r1, -L, 0, -L - cap1 * 2, r1, -L);
  for (let i = N; i >= 0; i--) pts.push([r(i / N), -(i / N) * L]);
  if (cap0 > 0) curve(r0, 0, 0, cap0 * 2, -r0, 0);

  return { orientation: lying ? "lying" : "upright", L, W, r, cap0, cap1, openTop, maxR, points: pts };
}

// Where the body's own frame goes on screen, for a body whose bottom middle sits
// at (x, y). Upright: no turn. Lying: turned a quarter so the spine points right,
// centred on x, with its belly on y. Returns { ox, oy, rot }.
export function placement(shape, x, y) {
  if (shape.orientation !== "lying") return { ox: x, oy: y, rot: 0 };
  return { ox: x - (shape.L + shape.cap1 - shape.cap0) / 2, oy: y - shape.maxR, rot: Math.PI / 2 };
}

// A point in the body's own frame -> screen, using a placement.
export function toScreen([x, y], { ox, oy, rot }) {
  return rot ? [ox - y, oy + x] : [ox + x, oy + y];
}

// The outline as screen-style points around (0, 0) = the middle of the bottom
// (where it touches the ground). Used for physics bodies and hit areas.
export function outline(asset, pose = {}, unit = 100) {
  const shape = bodyShape(asset, pose, unit);
  const at = placement(shape, 0, 0);
  return shape.points.map((p) => toScreen(p, at));
}

// The box around a list of points: { x, y, w, h }.
export function bounds(points) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of points) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

// The smallest convex outline around the points (physics engines like convex shapes).
export function convexHull(points) {
  const p = points.map(([x, y]) => [x, y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [], upper = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  for (const q of [...p].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}
