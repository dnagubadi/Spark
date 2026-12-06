// Shared assets: the drawing. Draws one asset (the kid's topic, as itself) onto any
// 2D canvas context, so every journey shows the same shark, rocket or pot:
//   drawAsset(ctx, asset, pose, place)  draws it; returns { shape, box }
//   assetBox(asset, pose, place)        where it will be, without drawing (for stands, glows)
//   toCanvas(asset, size, pose)         an offscreen canvas, e.g. for a Phaser sprite
//
// asset: a normalized asset (shared/assets/normalize.js)
// pose:  live changes. { moves, spin, tilt, squash, color, pattern, stickers,
//                        reveal: { kind, t } | null, revealDone, time }
//        moves are the Change It knob moves (see shared/assets/geometry.js),
//        color replaces the body color (a button press), time is in ms (animations).
// place: where and how big. { x, y, unit, angle?, pivot?, outline?, legsLift? }
//        (x, y) is the middle of the bottom, where it touches the ground.
//        angle turns it around pivot (default: its middle), e.g. a physics body.
//        outline: true draws only a dashed outline (Change It's match-the-shape ghost).
//
// The outline comes from shared/assets/geometry.js; this file only paints it and
// adds the parts, patterns, stickers and reveal colors.

import { bodyShape, placement, toScreen, bounds } from "../../../shared/assets/geometry.js";

// ---------- little color helpers ----------
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// Darker, richer version of the same color (used for the kiln firing).
export function deepen(hex, t) {
  const [r, g, b] = hexToRgb(hex);
  const f = 1 - 0.35 * t;
  return `rgb(${Math.round(r * f)},${Math.round(g * f)},${Math.round(b * (1 - 0.2 * t))})`;
}
export function mixHex(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`;
}
export const ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

// A seeded random list so speckles don't jump around every frame.
function seeded(n, seed = 7) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: n }, () => [r(), r(), r()]);
}
const SPECKS = seeded(90);
const SNOW = seeded(40, 11);
const INK = "#1B2A4A";
const EDGE = "rgba(27,42,74,0.55)";

const has = (asset, kind) => asset.parts.find((p) => p.kind === kind);

// Reveal progress 0..1 (the reveal animation lasts about 2.2 s).
function revealK(pose) {
  if (pose.reveal) return ease(pose.reveal.t / 2.2);
  return pose.revealDone ? 1 : 0;
}

function shapeFor(asset, pose, place) {
  const grow = pose.reveal?.kind === "bake" ? 1 + 0.08 * revealK(pose) : 1;
  return bodyShape(asset, { ...pose, grow }, place.unit);
}

// Lift the body when it stands on legs or wheels, so they touch the ground.
function lift(asset, place) {
  if (place.legsLift === false) return 0;
  return (has(asset, "legs") ? 18 : 0) + (has(asset, "wheels") ? 14 : 0);
}

// Where it will be on screen (before any turn): { shape, at, box }.
export function assetBox(asset, pose = {}, place) {
  const shape = shapeFor(asset, pose, place);
  const at = placement(shape, place.x, place.y - lift(asset, place));
  const box = bounds(shape.points.map((p) => toScreen(p, at)));
  return { shape, at, box };
}

export function drawAsset(ctx, asset, pose = {}, place) {
  const { shape, at, box } = assetBox(asset, pose, place);
  const { L, W, r, cap0, cap1 } = shape;
  const lying = shape.orientation === "lying";
  const time = pose.time ?? performance.now();
  const spin = pose.spin || 0;

  const body = new Path2D();
  shape.points.forEach(([x, y], i) => (i ? body.lineTo(x, y) : body.moveTo(x, y)));
  body.closePath();

  ctx.save();
  // Turn: a physics angle around its middle, or the joystick tilt around its base.
  if (place.angle !== undefined) {
    const pv = place.pivot || { x: box.x + box.w / 2, y: box.y + box.h / 2 };
    ctx.translate(pv.x, pv.y); ctx.rotate(place.angle); ctx.translate(-pv.x, -pv.y);
  } else if (pose.tilt) {
    ctx.translate(place.x, place.y); ctx.rotate(pose.tilt * 0.22); ctx.translate(-place.x, -place.y);
  }
  // From here on we draw in the body's own frame: the spine goes up from (0, 0)
  // to (0, -L). A lying body is the same drawing turned a quarter to the right.
  ctx.translate(at.ox, at.oy);
  ctx.rotate(at.rot);

  if (place.outline) {
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke(body);
    ctx.restore();
    return { shape, box };
  }

  const g = { asset, pose, shape, L, W, r, cap0, cap1, lying, time, spin, color: pose.color || asset.color, accent: asset.accent };
  drawBackParts(ctx, g);

  // ----- body color, after any reveal -----
  const kind = pose.reveal?.kind || pose.revealDone;
  const kk = revealK(pose);
  let fill = g.color;
  if (kind === "fire") fill = deepen(g.color, kk);
  else if (kind === "bake") fill = mixHex(g.color, "#D9963F", 0.45 * kk);
  else if (kind === "freeze") fill = mixHex(g.color, "#CFE8FF", 0.5 * kk);
  ctx.fillStyle = fill;
  ctx.fill(body);

  // Belly, pattern and shading, clipped to the body.
  ctx.save();
  ctx.clip(body);
  if (asset.belly) {
    ctx.fillStyle = asset.belly;
    ctx.beginPath();
    if (lying) {
      // The underside: a soft band along the bottom edge (local +x is down).
      ctx.ellipse(shape.maxR * 0.95, -L / 2, shape.maxR * 0.75, L * 0.62 + cap0 + cap1, 0, 0, Math.PI * 2);
    } else {
      ctx.ellipse(0, -L * 0.42, Math.max(6, r(0.42) * 0.6), L * 0.28, 0, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  drawPattern(ctx, g, pose.pattern);
  const shade = ctx.createLinearGradient(-W / 2, 0, W / 2, 0);
  const gloss = kind === "fire" ? 0.25 + 0.3 * kk : kind === "freeze" ? 0.35 : 0.22;
  shade.addColorStop(0, "rgba(255,255,255,0)");
  shade.addColorStop(0.22, `rgba(255,255,255,${gloss})`);
  shade.addColorStop(0.38, "rgba(255,255,255,0)");
  shade.addColorStop(0.75, "rgba(15,26,48,0.05)");
  shade.addColorStop(1, "rgba(15,26,48,0.28)");
  ctx.fillStyle = shade;
  ctx.fillRect(-W, -L - cap1 - W, W * 2, L + cap0 + cap1 + W * 2);
  if (kind === "freeze") drawFrost(ctx, g, kk);
  ctx.restore();

  ctx.lineWidth = 3;
  ctx.strokeStyle = EDGE;
  ctx.stroke(body);

  if (shape.openTop) {
    const topR = r(1);
    ctx.fillStyle = g.accent;
    ctx.beginPath();
    ctx.ellipse(0, -L, topR, Math.max(4, topR * 0.22), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawFrontParts(ctx, g);
  drawStickers(ctx, g, pose.stickers || []);
  ctx.restore();
  return { shape, box };
}

// An offscreen canvas with the asset centred in it (cached). For sprites.
const cache = new Map();
export function toCanvas(asset, size = 128, pose = {}) {
  const key = `${JSON.stringify(asset)}|${size}|${JSON.stringify(pose)}`;
  if (cache.has(key)) return cache.get(key);
  const { box } = assetBox(asset, pose, { x: 0, y: 0, unit: 100 });
  const s = (size * 0.72) / Math.max(box.w, box.h);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const x = size / 2 - (box.x + box.w / 2) * s;
  const y = size / 2 - (box.y + box.h / 2) * s;
  drawAsset(ctx, asset, { time: 0, ...pose }, { x, y: y + 0, unit: 100 * s, legsLift: false });
  if (cache.size > 60) cache.clear();
  cache.set(key, canvas);
  return canvas;
}

// ---------- parts ----------
// Helpers in the body's frame. "Top side" means the back of a lying body (local -x,
// which is up on screen) and the top end of an upright one.

// A curvy stroke with an outline, for tails.
function rope(ctx, pts, width, color, edge) {
  const [p0, c1, c2, p3] = pts;
  for (const [w, c] of [[width + 5, edge], [width, color]]) {
    ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(...p0); ctx.bezierCurveTo(...c1, ...c2, ...p3); ctx.stroke();
  }
}
const add = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k];

// A spot on the top side at t: { B: point, u: outward, f: toward the front/right }.
function topSide(g, t) {
  if (g.lying) return { B: [-g.r(t) * 0.9, -t * g.L], u: [-1, 0], f: [0, -1] };
  return { B: [0, -g.L - g.cap1 * 0.7], u: [0, -1], f: [1, 0] };
}

// A pointy triangle sticking out of B along u, leaning back by `lean`.
function spike(ctx, B, u, f, h, half, lean = 0) {
  ctx.beginPath();
  ctx.moveTo(...add(B, f, half));
  ctx.lineTo(...add(add(B, u, h), f, -lean));
  ctx.lineTo(...add(B, f, -half));
  ctx.closePath();
  ctx.fill(); ctx.stroke();
}

function drawBackParts(ctx, g) {
  const { asset, L, W, r, lying, time } = g;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const part of asset.parts) {
    const at = part.at;
    switch (part.kind) {
      case "wings": {
        const flap = Math.sin(time / 220) * 0.15;
        ctx.fillStyle = mixHex(g.color, "#FFFFFF", 0.55);
        ctx.strokeStyle = g.accent; ctx.lineWidth = 3;
        if (!lying) {
          const y = -at * L, rr = r(at);
          for (const dir of [-1, 1]) {
            ctx.save();
            ctx.translate(dir * rr * 0.8, y);
            ctx.rotate(dir * (-0.5 + flap));
            ctx.beginPath(); ctx.ellipse(dir * L * 0.18, 0, L * 0.22, L * 0.1, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.restore();
          }
        } else {
          ctx.save();
          ctx.translate(-r(at) * 0.6, -at * L);
          ctx.rotate(0.5 + flap); // up on screen, swept back
          ctx.beginPath(); ctx.ellipse(-W * 0.45, 0, W * 0.5, W * 0.2, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.restore();
        }
        break;
      }
      case "legs": {
        ctx.strokeStyle = g.accent; ctx.lineWidth = 8;
        if (!lying) {
          const r0 = r(0);
          for (const dx of [-0.5, 0, 0.5]) {
            ctx.beginPath(); ctx.moveTo(dx * r0 * 1.4, -2); ctx.lineTo(dx * r0 * 1.6, 18); ctx.stroke();
          }
        } else {
          for (const d of [-0.3, -0.1, 0.1, 0.3]) {
            const t = Math.min(0.92, Math.max(0.08, at + d));
            ctx.beginPath(); ctx.moveTo(r(t) * 0.7, -t * L); ctx.lineTo(r(t) + 18, -t * L + 3); ctx.stroke();
          }
        }
        break;
      }
      case "handles": {
        const y = -at * L, rr = r(at);
        const rx = lying ? W * 0.18 : L * 0.09, ry = lying ? W * 0.3 : L * 0.12;
        for (const dir of lying ? [-1] : [-1, 1]) {
          const a0 = dir < 0 ? Math.PI / 2 : -Math.PI / 2, a1 = dir < 0 ? (3 * Math.PI) / 2 : Math.PI / 2;
          ctx.strokeStyle = g.color; ctx.lineWidth = 12;
          ctx.beginPath(); ctx.ellipse(dir * rr, y, rx, ry, 0, a0, a1); ctx.stroke();
          ctx.strokeStyle = "rgba(27,42,74,0.35)"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(dir * rr, y, rx + 6, ry + 6, 0, a0, a1); ctx.stroke();
        }
        break;
      }
      case "spout": {
        const y = -at * L, rr = r(at), len = lying ? W * 1.4 : L;
        ctx.save();
        if (lying) ctx.scale(-1, 1); // on the top side
        ctx.fillStyle = g.color; ctx.strokeStyle = EDGE; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(rr - 6, y + len * 0.12);
        ctx.quadraticCurveTo(rr + len * 0.15, y + len * 0.05, rr + len * 0.25, y - len * 0.18);
        ctx.lineTo(rr + len * 0.2, y - len * 0.2);
        ctx.quadraticCurveTo(rr + len * 0.08, y - len * 0.02, rr - 6, y - len * 0.04);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
        break;
      }
      case "tail": {
        // Upright: out of the right side, curling up. Lying: out of the back end, curling up.
        const B = lying ? [-r(at) * 0.2, -at * L + g.cap0 * 0.5] : [r(at) * 0.9, -at * L];
        const b = lying ? [0, 1] : [1, 0], u = lying ? [-1, 0] : [0, -1];
        const s = Math.max(W, L * 0.35);
        rope(ctx, [B, add(B, b, s * 0.5), add(add(B, b, s * 0.75), u, s * 0.45), add(add(B, b, s * 0.45), u, s * 0.8)],
          Math.max(6, s * 0.09), g.color, g.accent);
        break;
      }
      case "tail-fin": {
        const B = lying ? [0, -at * L + g.cap0 * 0.4] : [0, -at * L + g.cap0 * 0.4];
        const b = [0, 1], u = lying ? [-1, 0] : [1, 0];
        const s = Math.max(W, 30);
        ctx.fillStyle = g.color; ctx.strokeStyle = EDGE; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(...add(B, u, s * 0.15));
        ctx.quadraticCurveTo(...add(add(B, b, s * 0.3), u, s * 0.3), ...add(add(B, b, s * 0.62), u, s * 0.62));
        ctx.quadraticCurveTo(...add(add(B, b, s * 0.38), u, s * 0.1), ...add(B, b, s * 0.34));
        ctx.quadraticCurveTo(...add(add(B, b, s * 0.4), u, -s * 0.08), ...add(add(B, b, s * 0.55), u, -s * 0.45));
        ctx.quadraticCurveTo(...add(add(B, b, s * 0.2), u, -s * 0.2), ...add(B, u, -s * 0.12));
        ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      }
      case "fin-top": {
        const { B, u, f } = topSide(g, at);
        const s = Math.max(W, 30);
        ctx.fillStyle = g.color; ctx.strokeStyle = EDGE; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(...add(add(B, f, s * 0.3), u, -s * 0.05));
        ctx.quadraticCurveTo(...add(add(B, f, s * 0.05), u, s * 0.3), ...add(add(B, f, -s * 0.22), u, s * 0.55));
        ctx.quadraticCurveTo(...add(add(B, f, -s * 0.2), u, s * 0.2), ...add(add(B, f, -s * 0.32), u, -s * 0.05));
        ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      }
      case "fins-side": {
        if (lying) break; // a lying body's side fin is drawn in front
        const y = -at * L, rr = r(at), s = Math.max(W * 0.45, 24);
        ctx.fillStyle = g.accent; ctx.strokeStyle = EDGE; ctx.lineWidth = 3;
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(dir * rr * 0.85, y - s * 0.7);
          ctx.lineTo(dir * (rr + s * 0.55), y + s * 0.45);
          ctx.lineTo(dir * rr * 0.85, y + s * 0.25);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        break;
      }
      case "spikes": {
        ctx.fillStyle = g.accent; ctx.strokeStyle = EDGE; ctx.lineWidth = 2;
        const n = 5, span = lying ? 0.5 : 0.4;
        const h = Math.max(12, W * 0.3), half = Math.max(5, (L * span) / n / 2);
        for (let i = 0; i < n; i++) {
          const t = Math.min(0.97, Math.max(0.03, at - span / 2 + (span * (i + 0.5)) / n));
          for (const dir of lying ? [-1] : [-1, 1]) {
            spike(ctx, [dir * r(t) * 0.85, -t * L], [dir, 0], [0, -1], h * (1 - Math.abs(i - 2) * 0.15), half, h * 0.25);
          }
        }
        break;
      }
      case "mane": {
        const cx = lying ? -r(at) * 0.1 : 0, cy = -at * L;
        const R = Math.max(r(at) * 1.15, W * 0.3), blob = R * 0.32;
        ctx.fillStyle = g.accent;
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, blob, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case "ears":
      case "horns": {
        const horn = part.kind === "horns";
        ctx.fillStyle = horn ? "#F4E6C8" : g.color;
        ctx.strokeStyle = horn ? g.accent : EDGE; ctx.lineWidth = 3;
        const h = Math.max(14, W * (horn ? 0.32 : 0.28)), half = Math.max(7, W * 0.1);
        if (!lying) {
          const rr = g.shape.openTop || g.asset.preset !== "custom" ? r(1) : r(0.97);
          for (const dir of [-1, 1]) {
            const B = [dir * rr * 0.55, -L - g.cap1 * 0.45];
            spike(ctx, B, [dir * 0.35, -1], [1, 0], h, half, horn ? -dir * h * 0.25 : 0);
            if (!horn) {
              ctx.save(); ctx.fillStyle = "#FFB3C7"; ctx.strokeStyle = "transparent";
              spike(ctx, add(B, [0, -1], 3), [dir * 0.35, -1], [1, 0], h * 0.6, half * 0.5, 0);
              ctx.restore();
            }
          }
        } else {
          for (const d of [0, -0.07]) {
            const t = Math.min(0.97, Math.max(0.03, at + d));
            spike(ctx, [-r(t) * 0.85, -t * L], [-1, 0.25], [0, -1], h, half, horn ? -h * 0.3 : 0);
          }
        }
        break;
      }
      case "sail": {
        const { B, u, f } = topSide(g, at);
        const h = Math.max(L * 0.7, W * 1.1);
        ctx.strokeStyle = INK; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(...B); ctx.lineTo(...add(B, u, h)); ctx.stroke();
        ctx.fillStyle = "#FFF6E9"; ctx.strokeStyle = EDGE; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(...add(B, u, h * 0.95)); ctx.quadraticCurveTo(...add(add(B, u, h * 0.5), f, h * 0.45), ...add(add(B, u, h * 0.1), f, h * 0.5));
        ctx.lineTo(...add(B, u, h * 0.1)); ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      }
      case "chimney": {
        const { B, u, f } = topSide(g, at);
        const w = Math.max(14, W * 0.16), h = Math.max(22, W * 0.32);
        ctx.fillStyle = g.accent; ctx.strokeStyle = EDGE; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(...add(B, f, -w / 2)); ctx.lineTo(...add(add(B, f, -w / 2), u, h)); ctx.lineTo(...add(add(B, f, w / 2), u, h)); ctx.lineTo(...add(B, f, w / 2));
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(244,247,251,0.85)";
        for (let i = 0; i < 3; i++) {
          const k = ((time / 900 + i / 3) % 1);
          const P = add(add(B, u, h + 8 + k * 40), f, Math.sin(k * 6 + i) * 6);
          ctx.beginPath(); ctx.arc(P[0], P[1], 5 + k * 9, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case "beams": {
        ctx.strokeStyle = g.accent; ctx.lineWidth = 6;
        if (lying) {
          const depth = Math.max(26, W * 0.6), n = 4;
          for (let i = 0; i <= n; i++) {
            const t = 0.1 + (0.8 * i) / n;
            ctx.beginPath(); ctx.moveTo(r(t) * 0.8, -t * L); ctx.lineTo(r(t) * 0.8 + depth, -t * L); ctx.stroke();
            if (i < n) {
              const t2 = 0.1 + (0.8 * (i + 1)) / n;
              ctx.beginPath(); ctx.moveTo(r(t) * 0.8, -t * L); ctx.lineTo(r(t2) * 0.8 + depth, -t2 * L); ctx.stroke();
            }
          }
        } else {
          const r0 = r(0), h = Math.max(24, L * 0.25);
          for (const dx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(dx * r0 * 0.8, 0); ctx.lineTo(dx * r0 * 1.1, h); ctx.stroke(); }
          ctx.beginPath(); ctx.moveTo(-r0 * 0.8, 0); ctx.lineTo(r0 * 1.1, h); ctx.moveTo(r0 * 0.8, 0); ctx.lineTo(-r0 * 1.1, h); ctx.stroke();
        }
        break;
      }
      case "flame": {
        const top = at >= 0.5;
        const B = top ? [0, -L - g.cap1 * 0.5] : [0, g.cap0 * 0.5];
        const d = top ? -1 : 1; // which way along the spine the fire points
        const end = r(top ? 1 : 0);
        const wide = Math.max(end * 1.2, W * 0.18);
        const len = Math.max(W * 0.55, 30) * (1 + 0.15 * Math.sin(time / 70));
        for (const [c, k] of [["#FF7A1A", 1], ["#FFD23F", 0.55]]) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.moveTo(B[0] - wide * 0.5 * k, B[1]);
          ctx.quadraticCurveTo(B[0] - wide * 0.6 * k, B[1] + d * len * 0.5 * k, B[0] + Math.sin(time / 90) * 4, B[1] + d * len * k);
          ctx.quadraticCurveTo(B[0] + wide * 0.6 * k, B[1] + d * len * 0.5 * k, B[0] + wide * 0.5 * k, B[1]);
          ctx.closePath(); ctx.fill();
        }
        break;
      }
      default:
        break;
    }
  }
}

function drawFrontParts(ctx, g) {
  const { asset, L, W, r, lying, time, spin } = g;
  for (const part of asset.parts) {
    const at = part.at;
    switch (part.kind) {
      case "wheels": {
        const spots = lying
          ? [at - 0.3, at + 0.3].map((t) => Math.min(0.9, Math.max(0.1, t))).map((t) => [r(t) * 0.85, -t * L])
          : [-1, 1].map((dir) => [dir * r(0) * 0.75, 10]);
        const rad = lying ? Math.max(16, W * 0.17) : 16;
        for (const [x, y] of spots) {
          ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#8A97B0"; ctx.beginPath(); ctx.arc(x, y, rad * 0.4, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#C9CED8"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(spin * 4) * rad * 0.75, y + Math.sin(spin * 4) * rad * 0.75); ctx.stroke();
        }
        break;
      }
      case "lid":
      case "antenna":
      case "leaf":
      case "candles": {
        // Drawn as if on top of an upright body: rim at yRim, peak at topY, top width topR.
        ctx.save();
        let yRim = -L, topY = -L - g.cap1, topR = r(1);
        if (lying) {
          ctx.translate(-r(at) * 0.92, -at * L);
          ctx.rotate(-Math.PI / 2); // now "up" points out of the top side
          yRim = 0; topY = 0; topR = Math.min(r(at) * 0.6, W * 0.3);
        }
        drawTopThing(ctx, part.kind, g, yRim, topY, topR, time);
        ctx.restore();
        break;
      }
      case "propeller": {
        const P = lying ? (at >= 0.5 ? [0, -L - g.cap1 - 4] : [0, g.cap0 + 4]) : (at >= 0.5 ? [0, -L - g.cap1 - 4] : [0, g.cap0 + 4]);
        const len = Math.max(22, W * 0.45), a = time / 60;
        ctx.fillStyle = mixHex(g.accent, "#FFFFFF", 0.3); ctx.strokeStyle = INK; ctx.lineWidth = 2;
        for (const k of [0, Math.PI]) {
          ctx.save(); ctx.translate(...P); ctx.rotate(lying ? 0 : Math.PI / 2);
          ctx.beginPath(); ctx.ellipse(len * 0.5 * Math.cos(a + k), 0, len * 0.5 * Math.abs(Math.cos(a + k)) + 3, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(P[0], P[1], 6, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case "brakes": {
        ctx.fillStyle = "#E4572E"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
        const spots = lying ? [at - 0.25, at + 0.25].map((t) => Math.min(0.9, Math.max(0.1, t))).map((t) => [r(t) * 0.95, -t * L]) : [-1, 1].map((d) => [d * r(0) * 0.6, 2]);
        for (const [x, y] of spots) roundRect(ctx, x - 8, y - 6, 16, 12, 3);
        break;
      }
      case "light": {
        const P = lying ? [-r(at) * 0.1, -at * L - (at > 0.9 ? g.cap1 * 0.6 : 0)] : [0, -at * L];
        const glow = 0.6 + 0.4 * Math.sin(time / 300);
        ctx.fillStyle = `rgba(255,210,63,${0.25 * glow})`;
        ctx.beginPath(); ctx.arc(P[0], P[1], Math.max(22, W * 0.3), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#FFD23F"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(P[0], P[1], Math.max(9, W * 0.1), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }
      case "shield": {
        ctx.strokeStyle = g.accent; ctx.lineWidth = Math.max(8, W * 0.1); ctx.lineCap = "round";
        ctx.beginPath();
        if (lying) {
          for (let i = 0; i <= 12; i++) {
            const t = Math.min(0.95, Math.max(0.05, at - 0.3 + (0.6 * i) / 12));
            const x = -r(t) * 0.92, y = -t * L;
            if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
          }
        } else {
          const t0 = Math.max(0.3, at - 0.25);
          for (let i = 0; i <= 16; i++) {
            const t = t0 + ((1 - t0) * i) / 16;
            const x = -r(t) * 0.92, y = -t * L;
            if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
          }
          ctx.lineTo(0, -L - g.cap1 * 0.9);
          for (let i = 16; i >= 0; i--) { const t = t0 + ((1 - t0) * i) / 16; ctx.lineTo(r(t) * 0.92, -t * L); }
        }
        ctx.stroke();
        break;
      }
      case "fins-side": {
        if (!lying) break; // drawn behind for upright bodies
        const y = -at * L, rr = r(at), s = Math.max(W * 0.5, 24);
        ctx.fillStyle = g.accent; ctx.strokeStyle = EDGE; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(rr * 0.15, y - s * 0.15);
        ctx.quadraticCurveTo(rr * 0.6, y + s * 0.1, rr + s * 0.35, y + s * 0.75);
        ctx.quadraticCurveTo(rr * 0.55, y + s * 0.45, rr * 0.2, y + s * 0.3);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      }
      case "windows": {
        ctx.fillStyle = "#CFE8FF"; ctx.strokeStyle = g.accent; ctx.lineWidth = 3;
        if (lying) {
          const n = Math.max(2, Math.min(5, Math.round(L / (W * 0.45))));
          const side = Math.max(12, W * 0.24);
          for (let i = 0; i < n; i++) {
            const t = Math.min(0.88, Math.max(0.12, at - 0.32 + (0.64 * (i + 0.5)) / n));
            const x = -r(t) * 0.35;
            roundRect(ctx, x - side / 2, -t * L - side / 2, side, side, side * 0.2);
          }
        } else {
          for (const [t, k] of [[at, 1], [at - 0.2, 0.7]]) {
            if (t < 0.08) continue;
            const rad = Math.max(8, r(t) * 0.32 * k);
            ctx.beginPath(); ctx.arc(0, -t * L, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          }
        }
        break;
      }
      case "face": {
        if (lying) {
          // Side view: one eye near the front and a smile, drawn upright on screen.
          const rr = r(at);
          ctx.save();
          ctx.translate(-rr * 0.3, -at * L);
          ctx.rotate(-Math.PI / 2);
          const e = Math.max(6, W * 0.07);
          ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.ellipse(0, 0, e * 1.25, e * 1.4, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(e * 0.3, 0, e * 0.75, e * 0.95, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = "round";
          ctx.beginPath(); ctx.arc(e * 1.6, rr * 0.45, rr * 0.35, 0.1 * Math.PI, 0.7 * Math.PI); ctx.stroke();
          ctx.restore();
          break;
        }
        const a = Math.sin(spin), facing = Math.cos(spin);
        if (facing > 0.1) {
          const rr = r(at);
          const fx = a * rr * 0.7, fy = -at * L;
          const sx = Math.max(0.3, facing);
          const e = Math.min(1, rr / 34); // smaller eyes on a thin spot (a mushroom stem)
          ctx.fillStyle = INK;
          for (const dx of [-1, 1]) {
            ctx.beginPath(); ctx.ellipse(fx + dx * rr * 0.28 * sx, fy, 7 * sx * e, 9 * e, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.strokeStyle = INK; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.ellipse(fx, fy + 14, rr * 0.22 * sx, 9, 0, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        }
        break;
      }
      default:
        break;
    }
  }
}

function roundRect(ctx, x, y, w, h, rad) {
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}

// Lid, antenna, leaf and candles, drawn on top of an upright body (x = 0 is the middle).
function drawTopThing(ctx, kind, g, yRim, topY, topR, time) {
  if (kind === "lid") {
    ctx.fillStyle = g.accent;
    ctx.beginPath(); ctx.ellipse(0, yRim - 4, topR * 1.08, Math.max(6, topR * 0.25), 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, yRim - 14, Math.max(6, topR * 0.2), 0, Math.PI * 2); ctx.fill();
  } else if (kind === "antenna") {
    const h = g.lying ? Math.max(30, g.W * 0.45) : g.L * 0.22;
    const sway = Math.sin(time / 400) * 4;
    ctx.strokeStyle = g.accent; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, topY); ctx.lineTo(sway, topY - h); ctx.stroke();
    ctx.fillStyle = "#FF7A1A";
    ctx.beginPath(); ctx.arc(sway, topY - h, 9, 0, Math.PI * 2); ctx.fill();
  } else if (kind === "leaf") {
    ctx.strokeStyle = "#3F7D3A"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, topY); ctx.quadraticCurveTo(4, topY - 20, -2, topY - 34); ctx.stroke();
    ctx.fillStyle = "#5FAE4E";
    ctx.beginPath(); ctx.ellipse(16, topY - 26, 18, 8, -0.5, 0, Math.PI * 2); ctx.fill();
  } else if (kind === "candles") {
    const span = Math.min(topR * 1.2, 70);
    for (const dx of [-0.6, 0, 0.6]) {
      const x = dx * span, y = topY + 4;
      ctx.fillStyle = dx === 0 ? "#2F6FED" : "#FFFFFF";
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.fillRect(x - 5, y - 32, 10, 32); ctx.strokeRect(x - 5, y - 32, 10, 32);
      const fl = 1 + Math.sin(time / 90 + dx * 5) * 0.15;
      ctx.fillStyle = "#FF7A1A";
      ctx.beginPath(); ctx.ellipse(x, y - 42, 5 * fl, 9 * fl, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFD23F";
      ctx.beginPath(); ctx.ellipse(x, y - 40, 2.5, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// ---------- patterns, frost, stickers ----------
function drawPattern(ctx, g, pattern) {
  if (!pattern) return;
  const { L, W, cap0, cap1, spin } = g;
  const ink = g.accent;
  const shift = (spin * W * 0.25) % 40;
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  const x0 = -W, x1 = W, yTop = -L - cap1 - L * 0.1, yBot = cap0;
  if (pattern === "speckles") {
    for (const [a, b, c] of SPECKS) {
      const x = -W / 2 + ((a * W + shift * 3) % W + W) % W;
      ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.arc(x, yBot - b * (yBot - yTop), 1.5 + c * 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (pattern === "stripes") {
    ctx.globalAlpha = 0.85;
    for (let y = yBot - 18; y > yTop; y -= 36) ctx.fillRect(x0, y - 7, x1 - x0, 12);
    ctx.globalAlpha = 1;
  } else if (pattern === "zigzag") {
    ctx.lineWidth = 5; ctx.globalAlpha = 0.85;
    for (let y = yBot - 26; y > yTop; y -= 46) {
      ctx.beginPath();
      for (let x = x0 - 40 + shift, i = 0; x < x1 + 40; x += 18, i++) ctx.lineTo(x, y + (i % 2 ? -9 : 9));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (pattern === "dots") {
    const colors = ["#FFD23F", "#FF7A1A", "#2F6FED", "#FFFFFF"];
    let i = 0;
    for (let y = yBot - 14; y > yTop; y -= 26) {
      for (let x = x0 + ((i % 2) * 14) + shift; x < x1; x += 28) {
        ctx.fillStyle = colors[(i + Math.round(x)) % colors.length];
        ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
      }
      i++;
    }
  }
}

function drawFrost(ctx, g, k) {
  ctx.fillStyle = `rgba(255,255,255,${0.75 * k})`;
  for (const [a, b, c] of SNOW) {
    const edge = a < 0.5 ? a * 0.3 : 1 - (1 - a) * 0.3;
    ctx.beginPath(); ctx.arc(-g.W / 2 + edge * g.W, -b * g.L, 2 + c * 3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawStickers(ctx, g, stickers) {
  stickers.forEach((name, i) => {
    if (g.lying) {
      const t = 0.3 + i * 0.18;
      ctx.save();
      ctx.translate(g.r(t) * 0.1, -t * g.L);
      ctx.rotate(-Math.PI / 2);
      sticker(ctx, name, 18);
      ctx.restore();
      return;
    }
    const off = (i - (stickers.length - 1) / 2) * 0.7;
    const ang = g.spin + off;
    const facing = Math.cos(ang);
    if (facing < 0.15) return;
    const t = 0.35 + (i % 2) * 0.12;
    const x = Math.sin(ang) * g.r(t) * 0.8, y = -t * g.L;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(Math.max(0.25, facing), 1);
    sticker(ctx, name, 18);
    ctx.restore();
  });
}

export function sticker(ctx, name, r) {
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#FFFFFF";
  ctx.beginPath();
  if (name === "star" || name === "spark") {
    const spikes = name === "star" ? 5 : 4;
    const inner = name === "star" ? r * 0.45 : r * 0.28;
    for (let i = 0; i < spikes * 2; i++) {
      const rad = i % 2 ? inner : r;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = "#FFD23F";
  } else if (name === "heart") {
    ctx.moveTo(0, r * 0.8);
    ctx.bezierCurveTo(-r * 1.3, -r * 0.1, -r * 0.6, -r * 1.1, 0, -r * 0.4);
    ctx.bezierCurveTo(r * 0.6, -r * 1.1, r * 1.3, -r * 0.1, 0, r * 0.8);
    ctx.fillStyle = "#FF5C8A";
  } else if (name === "flower") {
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5;
      ctx.moveTo(Math.cos(a) * r * 0.55 + r * 0.42, Math.sin(a) * r * 0.55);
      ctx.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.42, 0, Math.PI * 2);
    }
    ctx.fillStyle = "#FF9EC4";
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
    ctx.fillStyle = "#FFD23F";
  } else {
    // bolt
    ctx.moveTo(r * 0.2, -r); ctx.lineTo(-r * 0.6, r * 0.1); ctx.lineTo(0, r * 0.1);
    ctx.lineTo(-r * 0.2, r); ctx.lineTo(r * 0.6, -r * 0.15); ctx.lineTo(0, -r * 0.15); ctx.closePath();
    ctx.fillStyle = "#FFD23F";
  }
  ctx.fill();
  ctx.stroke();
}
