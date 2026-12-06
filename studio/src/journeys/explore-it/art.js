// Explore It art, all drawn in code (nothing to download, works offline):
// - tileAtlas(biome, size): every tile id side by side, for the map and Phaser's tilemap
// - drawMap(ctx, world, cell): the whole map, top-down (step 1, minimap, postcard)
// - landmarkCanvas(id, size), explorerCanvas(id, size), creatureCanvas(kind, size)
import { TILES, T } from "../../../../shared/explore-it/tiles.js";

const atlasCache = new Map();
// Tiles drawn on top of the ground under them (transparent around the edges).
export const DECOR = new Set([T.trees, T.rocks, T.crystals, T.mountainPeak, T.moonPeak, T.building, T.coralReef, T.bridge]);

function blob(ctx, x, y, r, color, edge) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = Math.max(1, r * 0.18); ctx.stroke(); }
}

function drawTile(ctx, id, x, y, s) {
  const t = TILES[id];
  const fill = (c) => { ctx.fillStyle = c; ctx.fillRect(x, y, s, s); };
  switch (id) {
    case T.trees:
      blob(ctx, x + s * 0.5, y + s * 0.55, s * 0.36, "#2E7D4A", "#1F5A35");
      blob(ctx, x + s * 0.4, y + s * 0.42, s * 0.12, "#4FA86A");
      break;
    case T.rocks:
      blob(ctx, x + s * 0.5, y + s * 0.58, s * 0.3, "#8A8F99", "#5D626B");
      blob(ctx, x + s * 0.42, y + s * 0.5, s * 0.08, "#B4B9C2");
      break;
    case T.mountainPeak:
      ctx.fillStyle = "#6B5B4E";
      ctx.beginPath(); ctx.moveTo(x + s * 0.08, y + s * 0.95); ctx.lineTo(x + s * 0.5, y + s * 0.08); ctx.lineTo(x + s * 0.92, y + s * 0.95); ctx.fill();
      ctx.fillStyle = "#F4F7FB";
      ctx.beginPath(); ctx.moveTo(x + s * 0.36, y + s * 0.36); ctx.lineTo(x + s * 0.5, y + s * 0.08); ctx.lineTo(x + s * 0.64, y + s * 0.36); ctx.fill();
      break;
    case T.moonPeak:
      ctx.fillStyle = "#7D828C";
      ctx.beginPath(); ctx.moveTo(x + s * 0.08, y + s * 0.95); ctx.lineTo(x + s * 0.5, y + s * 0.08); ctx.lineTo(x + s * 0.92, y + s * 0.95); ctx.fill();
      ctx.fillStyle = "#C9CDD4";
      ctx.beginPath(); ctx.moveTo(x + s * 0.36, y + s * 0.36); ctx.lineTo(x + s * 0.5, y + s * 0.08); ctx.lineTo(x + s * 0.64, y + s * 0.36); ctx.fill();
      break;
    case T.highlands:
      fill(t.color);
      ctx.strokeStyle = "#9A9FA8"; ctx.lineWidth = Math.max(1, s * 0.06);
      ctx.beginPath(); ctx.arc(x + s * 0.5, y + s * 0.8, s * 0.3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      break;
    case T.crystals:
      ctx.fillStyle = "#B98CF0"; ctx.strokeStyle = "#7A4FC0"; ctx.lineWidth = Math.max(1, s * 0.05);
      ctx.beginPath(); ctx.moveTo(x + s * 0.5, y + s * 0.1); ctx.lineTo(x + s * 0.75, y + s * 0.55); ctx.lineTo(x + s * 0.5, y + s * 0.92); ctx.lineTo(x + s * 0.25, y + s * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case T.wall:
      fill(t.color);
      blob(ctx, x + s * 0.3, y + s * 0.3, s * 0.08, "#62554B");
      blob(ctx, x + s * 0.7, y + s * 0.65, s * 0.1, "#62554B");
      break;
    case T.building:
      ctx.fillStyle = t.color; ctx.fillRect(x + s * 0.1, y + s * 0.2, s * 0.8, s * 0.72);
      ctx.fillStyle = "#8C4A32"; ctx.fillRect(x + s * 0.1, y + s * 0.2, s * 0.8, s * 0.14);
      ctx.fillStyle = "#FFE9A8"; ctx.fillRect(x + s * 0.25, y + s * 0.45, s * 0.16, s * 0.16); ctx.fillRect(x + s * 0.59, y + s * 0.45, s * 0.16, s * 0.16);
      break;
    case T.coralReef:
      blob(ctx, x + s * 0.3, y + s * 0.35, s * 0.16, "#F28C8C");
      blob(ctx, x + s * 0.68, y + s * 0.62, s * 0.18, "#FFB627");
      blob(ctx, x + s * 0.35, y + s * 0.75, s * 0.1, "#E86AA6");
      break;
    case T.bridge:
      ctx.fillStyle = t.color;
      for (let i = 0; i < 4; i++) ctx.fillRect(x + s * 0.06, y + s * (0.08 + i * 0.23), s * 0.88, s * 0.17);
      break;
    case T.hills:
      fill(t.color);
      ctx.strokeStyle = "#8C9A52"; ctx.lineWidth = Math.max(1, s * 0.06);
      ctx.beginPath(); ctx.arc(x + s * 0.5, y + s * 0.8, s * 0.3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      break;
    case T.deepWater:
    case T.shallowWater:
    case T.river:
      fill(t.color);
      if (s >= 12) {
        ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = Math.max(1, s * 0.05);
        ctx.beginPath(); ctx.moveTo(x + s * 0.2, y + s * 0.5); ctx.quadraticCurveTo(x + s * 0.35, y + s * 0.38, x + s * 0.5, y + s * 0.5); ctx.stroke();
      }
      break;
    case T.moonDust:
      fill(t.color);
      blob(ctx, x + s * 0.65, y + s * 0.4, s * 0.06, "#8A8F99");
      break;
    case T.path:
      fill(t.color);
      blob(ctx, x + s * 0.3, y + s * 0.3, s * 0.05, "#B9824E");
      break;
    default:
      fill(t?.color || "#FF00FF");
  }
}

// Every tile id side by side in one canvas (tile i at x = i * size).
export function tileAtlas(biome, size = 32) {
  const key = `${size}`;
  if (atlasCache.has(key)) return atlasCache.get(key);
  const c = document.createElement("canvas");
  c.width = TILES.length * size; c.height = size;
  const ctx = c.getContext("2d");
  TILES.forEach((t) => drawTile(ctx, t.id, t.id * size, 0, size));
  atlasCache.set(key, c);
  return c;
}

// The whole map at `cell` pixels per tile.
export function drawMap(ctx, world, cell) {
  const atlas = tileAtlas(world.biome, Math.max(8, Math.round(cell)));
  const s = atlas.height;
  for (let y = 0; y < world.rows; y++) {
    for (let x = 0; x < world.cols; x++) {
      const i = y * world.cols + x;
      const id = world.tiles[i];
      if (DECOR.has(id)) ctx.drawImage(atlas, world.under[i] * s, 0, s, s, x * cell, y * cell, cell, cell);
      ctx.drawImage(atlas, id * s, 0, s, s, x * cell, y * cell, cell, cell);
    }
  }
}

export function tintMap(ctx, tint, w, h) {
  if (!tint.alpha) return;
  ctx.save(); ctx.globalAlpha = tint.alpha; ctx.fillStyle = tint.color; ctx.fillRect(0, 0, w, h); ctx.restore();
}

// ---------- landmarks ----------
const INK = "#1B2A4A";
function icon(ctx, id, s) {
  const p = (v) => v * s;
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.strokeStyle = INK; ctx.lineWidth = p(0.04);
  const shape = (color, draw) => { ctx.fillStyle = color; ctx.beginPath(); draw(); ctx.fill(); ctx.stroke(); };
  switch (id) {
    case "nest":
      shape("#A0643A", () => ctx.ellipse(p(0.5), p(0.62), p(0.32), p(0.16), 0, 0, Math.PI * 2));
      [[0.4, 0.5], [0.5, 0.46], [0.6, 0.5]].forEach(([x, y]) => shape("#FFF6E9", () => ctx.ellipse(p(x), p(y), p(0.07), p(0.09), 0, 0, Math.PI * 2)));
      break;
    case "cave":
      shape("#8A8F99", () => { ctx.moveTo(p(0.1), p(0.85)); ctx.quadraticCurveTo(p(0.5), p(0.05), p(0.9), p(0.85)); ctx.closePath(); });
      shape("#2A2A35", () => { ctx.moveTo(p(0.34), p(0.85)); ctx.quadraticCurveTo(p(0.5), p(0.38), p(0.66), p(0.85)); ctx.closePath(); });
      break;
    case "ruin":
      [[0.22, 0.35], [0.45, 0.5], [0.68, 0.28]].forEach(([x, top]) => shape("#E8DCC6", () => ctx.rect(p(x), p(top), p(0.12), p(0.85 - top))));
      shape("#E8DCC6", () => ctx.rect(p(0.15), p(0.82), p(0.7), p(0.06)));
      break;
    case "tower":
      shape("#C9B79C", () => ctx.rect(p(0.38), p(0.28), p(0.24), p(0.6)));
      shape("#E4572E", () => { ctx.moveTo(p(0.3), p(0.3)); ctx.lineTo(p(0.5), p(0.08)); ctx.lineTo(p(0.7), p(0.3)); ctx.closePath(); });
      shape("#FFE9A8", () => ctx.rect(p(0.45), p(0.4), p(0.1), p(0.1)));
      break;
    case "wreck":
      shape("#A0643A", () => { ctx.moveTo(p(0.12), p(0.5)); ctx.lineTo(p(0.88), p(0.62)); ctx.lineTo(p(0.72), p(0.85)); ctx.lineTo(p(0.2), p(0.75)); ctx.closePath(); });
      shape("#E8DCC6", () => { ctx.moveTo(p(0.45), p(0.52)); ctx.lineTo(p(0.52), p(0.12)); ctx.lineTo(p(0.7), p(0.5)); ctx.closePath(); });
      break;
    case "crater":
      shape("#9EA3AD", () => ctx.ellipse(p(0.5), p(0.7), p(0.38), p(0.16), 0, 0, Math.PI * 2));
      shape("#6B707A", () => ctx.ellipse(p(0.5), p(0.7), p(0.22), p(0.08), 0, 0, Math.PI * 2));
      ctx.beginPath(); ctx.moveTo(p(0.5), p(0.7)); ctx.lineTo(p(0.5), p(0.15)); ctx.stroke();
      shape("#FF7A1A", () => { ctx.moveTo(p(0.5), p(0.15)); ctx.lineTo(p(0.75), p(0.24)); ctx.lineTo(p(0.5), p(0.33)); ctx.closePath(); });
      break;
    case "falls":
      shape("#8A8F99", () => ctx.rect(p(0.15), p(0.12), p(0.7), p(0.25)));
      shape("#6FA8F5", () => ctx.rect(p(0.35), p(0.37), p(0.3), p(0.45)));
      shape("#BFE3F2", () => ctx.ellipse(p(0.5), p(0.84), p(0.3), p(0.08), 0, 0, Math.PI * 2));
      break;
    case "camp":
      shape("#FF7A1A", () => { ctx.moveTo(p(0.1), p(0.82)); ctx.lineTo(p(0.38), p(0.2)); ctx.lineTo(p(0.66), p(0.82)); ctx.closePath(); });
      shape("#FFD23F", () => { ctx.moveTo(p(0.72), p(0.82)); ctx.quadraticCurveTo(p(0.8), p(0.5), p(0.82), p(0.62)); ctx.quadraticCurveTo(p(0.9), p(0.7), p(0.88), p(0.82)); ctx.closePath(); });
      break;
    case "temple":
      [[0.1, 0.7, 0.8], [0.2, 0.52, 0.6], [0.3, 0.34, 0.4], [0.4, 0.16, 0.2]].forEach(([x, y, w]) => shape("#E8C27A", () => ctx.rect(p(x), p(y), p(w), p(0.18))));
      break;
    case "arch":
      shape("#C4733F", () => {
        ctx.moveTo(p(0.12), p(0.88)); ctx.lineTo(p(0.12), p(0.4)); ctx.quadraticCurveTo(p(0.5), p(0.0), p(0.88), p(0.4)); ctx.lineTo(p(0.88), p(0.88));
        ctx.lineTo(p(0.66), p(0.88)); ctx.lineTo(p(0.66), p(0.5)); ctx.quadraticCurveTo(p(0.5), p(0.3), p(0.34), p(0.5)); ctx.lineTo(p(0.34), p(0.88)); ctx.closePath();
      });
      break;
    case "hole":
      shape("#F4F7FB", () => ctx.ellipse(p(0.5), p(0.68), p(0.38), p(0.18), 0, 0, Math.PI * 2));
      shape("#2F6FED", () => ctx.ellipse(p(0.5), p(0.68), p(0.16), p(0.07), 0, 0, Math.PI * 2));
      ctx.beginPath(); ctx.moveTo(p(0.2), p(0.15)); ctx.quadraticCurveTo(p(0.5), p(0.1), p(0.5), p(0.66)); ctx.stroke();
      break;
    case "treehouse":
      shape("#A0643A", () => ctx.rect(p(0.44), p(0.45), p(0.12), p(0.45)));
      shape("#2E7D4A", () => ctx.arc(p(0.5), p(0.35), p(0.3), 0, Math.PI * 2));
      shape("#E8C27A", () => ctx.rect(p(0.36), p(0.4), p(0.28), p(0.2)));
      break;
    case "vent":
      shape("#4A3F38", () => { ctx.moveTo(p(0.15), p(0.88)); ctx.lineTo(p(0.4), p(0.5)); ctx.lineTo(p(0.6), p(0.5)); ctx.lineTo(p(0.85), p(0.88)); ctx.closePath(); });
      [[0.5, 0.38, 0.1], [0.42, 0.24, 0.08], [0.56, 0.12, 0.07]].forEach(([x, y, r]) => shape("#F4F7FB", () => ctx.arc(p(x), p(y), p(r), 0, Math.PI * 2)));
      break;
    case "lab":
      shape("#F4F7FB", () => { ctx.moveTo(p(0.12), p(0.85)); ctx.lineTo(p(0.12), p(0.6)); ctx.quadraticCurveTo(p(0.5), p(0.2), p(0.88), p(0.6)); ctx.lineTo(p(0.88), p(0.85)); ctx.closePath(); });
      ctx.beginPath(); ctx.moveTo(p(0.62), p(0.36)); ctx.lineTo(p(0.74), p(0.1)); ctx.stroke();
      shape("#FF7A1A", () => ctx.arc(p(0.74), p(0.1), p(0.05), 0, Math.PI * 2));
      shape("#9CC3FF", () => ctx.rect(p(0.4), p(0.62), p(0.2), p(0.14)));
      break;
    default:
      shape("#FFB627", () => ctx.arc(p(0.5), p(0.5), p(0.3), 0, Math.PI * 2));
  }
}

// A landmark on its cream plinth, with its number (so it's never color alone).
export function landmarkCanvas(id, size = 96, number = null) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#FFF6E9"; ctx.strokeStyle = INK; ctx.lineWidth = size * 0.04;
  ctx.beginPath(); ctx.roundRect(size * 0.06, size * 0.06, size * 0.88, size * 0.88, size * 0.16); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(size * 0.14, size * 0.12); icon(ctx, id, size * 0.72); ctx.restore();
  if (number !== null) {
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(size * 0.82, size * 0.18, size * 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFFFFF"; ctx.font = `700 ${Math.round(size * 0.2)}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(number), size * 0.82, size * 0.19);
  }
  return c;
}

// ---------- explorer and creatures ----------
const EXPLORER_LOOK = {
  ranger: { body: "#2E7D4A", hat: "#A0643A" },
  diver: { body: "#FFB627", helmet: "#9CC3FF" },
  astronaut: { body: "#F4F7FB", helmet: "#9CC3FF" },
  robot: { body: "#8A94A6" },
  kid: { body: "#FF7A1A", pack: "#2F6FED" },
};

export function explorerCanvas(id, size = 48) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const look = EXPLORER_LOOK[id] || EXPLORER_LOOK.kid;
  const s = size;
  ctx.lineWidth = s * 0.05; ctx.strokeStyle = INK;
  // shadow
  ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.beginPath(); ctx.ellipse(s * 0.5, s * 0.9, s * 0.26, s * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  if (id === "robot") {
    ctx.fillStyle = look.body; ctx.beginPath(); ctx.roundRect(s * 0.22, s * 0.3, s * 0.56, s * 0.48, s * 0.08); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.5, s * 0.3); ctx.lineTo(s * 0.5, s * 0.12); ctx.stroke();
    blob(ctx, s * 0.5, s * 0.12, s * 0.06, "#FF7A1A", INK);
    blob(ctx, s * 0.38, s * 0.48, s * 0.07, "#9CC3FF", INK); blob(ctx, s * 0.62, s * 0.48, s * 0.07, "#9CC3FF", INK);
    ctx.fillStyle = INK; ctx.fillRect(s * 0.2, s * 0.78, s * 0.6, s * 0.08);
    return c;
  }
  if (look.pack) { ctx.fillStyle = look.pack; ctx.beginPath(); ctx.roundRect(s * 0.18, s * 0.42, s * 0.64, s * 0.34, s * 0.08); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = look.body; ctx.beginPath(); ctx.roundRect(s * 0.3, s * 0.45, s * 0.4, s * 0.4, s * 0.12); ctx.fill(); ctx.stroke();
  blob(ctx, s * 0.5, s * 0.32, s * 0.18, "#F2C9A0", INK);
  if (look.helmet) { ctx.globalAlpha = 0.55; blob(ctx, s * 0.5, s * 0.32, s * 0.25, look.helmet, INK); ctx.globalAlpha = 1; }
  if (look.hat) {
    ctx.fillStyle = look.hat; ctx.beginPath(); ctx.ellipse(s * 0.5, s * 0.2, s * 0.3, s * 0.07, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(s * 0.36, s * 0.06, s * 0.28, s * 0.14, s * 0.05); ctx.fill(); ctx.stroke();
  }
  blob(ctx, s * 0.44, s * 0.32, s * 0.025, INK); blob(ctx, s * 0.56, s * 0.32, s * 0.025, INK);
  return c;
}

const CREATURE_COLORS = { wander: "#A0643A", swim: "#FF7A1A", fly: "#1B2A4A", hop: "#7CC46A", hide: "#B98CF0" };
export function creatureCanvas(kind, size = 36) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const s = size;
  ctx.lineWidth = s * 0.06; ctx.strokeStyle = INK;
  const color = CREATURE_COLORS[kind] || "#FFB627";
  if (kind === "fly") {
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(s * 0.1, s * 0.4); ctx.quadraticCurveTo(s * 0.3, s * 0.25, s * 0.5, s * 0.5); ctx.quadraticCurveTo(s * 0.7, s * 0.25, s * 0.9, s * 0.4);
    ctx.quadraticCurveTo(s * 0.7, s * 0.4, s * 0.5, s * 0.62); ctx.quadraticCurveTo(s * 0.3, s * 0.4, s * 0.1, s * 0.4); ctx.fill();
    return c;
  }
  if (kind === "swim") {
    ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(s * 0.45, s * 0.5, s * 0.28, s * 0.18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.72, s * 0.5); ctx.lineTo(s * 0.92, s * 0.34); ctx.lineTo(s * 0.92, s * 0.66); ctx.closePath(); ctx.fill(); ctx.stroke();
    blob(ctx, s * 0.32, s * 0.46, s * 0.04, INK);
    return c;
  }
  blob(ctx, s * 0.5, s * 0.55, s * 0.3, color, INK);
  blob(ctx, s * 0.41, s * 0.48, s * 0.07, "#FFFFFF", INK); blob(ctx, s * 0.59, s * 0.48, s * 0.07, "#FFFFFF", INK);
  blob(ctx, s * 0.42, s * 0.49, s * 0.03, INK); blob(ctx, s * 0.6, s * 0.49, s * 0.03, INK);
  return c;
}
