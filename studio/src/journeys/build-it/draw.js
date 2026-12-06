// Build It: the drawing. One canvas, side view, 24 × 14 cells. Draws whatever
// shared/build-it/world.js built (walls, goal cup, bell, pieces, things), plus the
// grid dots, the start chute, the ghost of the piece being placed and the cursor.
//
// createCanvas(container, getState) -> { remove(), toWorld(clientX, clientY) }
// getState() each frame: {
//   run, stageColor, goalLabel, toolbox, asset, outlineCentre,
//   ghost: { kind, x, y, angle, size } | null, cursor: { x, y } | null, showGrid,
//   blueprint: bool, trail: [{x, y}], bursts: [{x, y, at}], labels: bool, selected: index | null
// }

import { CELL, GRID } from "../../../../shared/build-it/menu.js";
import { WORLD, makePiece } from "../../../../shared/build-it/world.js";
import { drawAsset } from "../../assets/render.js";

export const PIECE_COLORS = {
  ramp: "#FF7A1A", curve: "#2F6FED", spring: "#E0A800", seesaw: "#8A5A2B",
  fan: "#5AA3F0", paddle: "#9B59B6", bucket: "#2E9E6A", domino: "#1B2A4A",
};
const INK = "#1B2A4A";
const BLUE = "#1F4E9C";

export function createCanvas(container, getState) {
  const canvas = document.createElement("canvas");
  canvas.className = "build-canvas";
  container.append(canvas);
  const ctx = canvas.getContext("2d");
  let scale = 1, ox = 0, oy = 0, raf = 0, alive = true;

  function fit() {
    const { width, height } = container.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    scale = Math.min(width / WORLD.w, height / WORLD.h) * dpr;
    ox = (canvas.width - WORLD.w * scale) / 2;
    oy = (canvas.height - WORLD.h * scale) / 2;
  }
  const ro = new ResizeObserver(fit);
  ro.observe(container);
  fit();

  function frame() {
    if (!alive) return;
    draw(getState());
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  function polygon(vertices) {
    ctx.beginPath();
    vertices.forEach((v, i) => (i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y)));
    ctx.closePath();
  }
  function drawBody(body, fill, stroke = INK) {
    const parts = body.parts.length > 1 ? body.parts.slice(1) : [body];
    for (const p of parts) {
      polygon(p.vertices);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.lineWidth = 3; ctx.strokeStyle = stroke; ctx.stroke(); }
    }
  }

  function draw(s) {
    const bp = s.blueprint;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    ctx.fillStyle = bp ? BLUE : s.stageColor || "#E3F0FF";
    ctx.fillRect(0, 0, WORLD.w, WORLD.h);
    const line = bp ? "#FFFFFF" : INK;

    // Grid dots (or blueprint lines).
    ctx.fillStyle = bp ? "rgba(255,255,255,0.35)" : "rgba(27,42,74,0.18)";
    for (let x = 0; x <= GRID.cols; x++) for (let y = 0; y <= GRID.rows; y++) {
      if (bp) { ctx.fillRect(x * CELL - 0.5, 0, 1, WORLD.h); ctx.fillRect(0, y * CELL - 0.5, WORLD.w, 1); } else if (s.showGrid !== false) ctx.fillRect(x * CELL - 2, y * CELL - 2, 4, 4);
    }

    const run = s.run;
    if (!run) return;
    const level = run.level;

    // Walls and the floor.
    ctx.fillStyle = bp ? "rgba(255,255,255,0.15)" : "#C9B49A";
    for (const w of level.walls || []) {
      ctx.fillRect(w.x * CELL, w.y * CELL, w.w * CELL, w.h * CELL);
      ctx.lineWidth = 3; ctx.strokeStyle = line; ctx.strokeRect(w.x * CELL, w.y * CELL, w.w * CELL, w.h * CELL);
    }
    ctx.fillStyle = line; ctx.fillRect(0, WORLD.h - 4, WORLD.w, 4);

    // The start chute.
    const st = level.start;
    ctx.save();
    ctx.strokeStyle = line; ctx.lineWidth = 4; ctx.setLineDash([8, 6]);
    ctx.strokeRect(st.x * CELL + 2, st.y * CELL - CELL * 0.6, CELL - 4, CELL * 1.4);
    ctx.restore();
    ctx.fillStyle = line; ctx.font = "bold 15px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("START", (st.x + 0.5) * CELL, st.y * CELL + CELL * 1.25);

    // Goal cup and its name.
    if (run.goal) {
      const g = run.goal;
      ctx.fillStyle = bp ? "rgba(255,255,255,0.2)" : "rgba(255,210,63,0.55)";
      ctx.fillRect(g.x0, g.y0, g.x1 - g.x0, g.y1 - g.y0);
      ctx.strokeStyle = line; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(g.x0 - 3, g.y1 - 10); ctx.lineTo(g.x0 - 3, g.y1 - 2); ctx.lineTo(g.x1 + 3, g.y1 - 2); ctx.lineTo(g.x1 + 3, g.y1 - 10); ctx.stroke();
      ctx.fillStyle = line; ctx.font = "bold 17px system-ui, sans-serif";
      ctx.fillText(`★ ${s.goalLabel || "Goal"}`, (g.x0 + g.x1) / 2, g.y0 - 8);
    }
    if (run.bellBody) {
      const b = run.bellBody.position;
      ctx.font = "34px system-ui, sans-serif"; ctx.textBaseline = "middle";
      ctx.globalAlpha = run.state.bell ? 0.4 : 1;
      ctx.fillText("🔔", b.x, b.y);
      ctx.globalAlpha = 1; ctx.textBaseline = "alphabetic";
    }

    // Pieces.
    for (const p of run.pieces) {
      const color = bp ? null : PIECE_COLORS[p.kind] || INK;
      for (const body of p.bodies) {
        if (body.isSensor) {
          ctx.save(); ctx.globalAlpha = 0.18; drawBody(body, bp ? "#FFFFFF" : PIECE_COLORS.fan, null); ctx.restore();
          continue;
        }
        drawBody(body, color, line);
      }
      if (p.kind === "seesaw" || p.kind === "paddle") {
        ctx.fillStyle = line; ctx.beginPath(); ctx.arc(p.center.x, p.center.y, 6, 0, Math.PI * 2); ctx.fill();
      }
      const isSel = s.selected !== null && s.selected !== undefined && p.index === s.selected && s.selectedAt && p.x === s.selectedAt.x && p.y === s.selectedAt.y;
      if (s.labels || isSel) {
        ctx.fillStyle = line; ctx.font = "bold 15px system-ui, sans-serif"; ctx.textAlign = "center";
        const name = p.index !== undefined ? s.toolbox?.[p.index]?.label : p.kind;
        ctx.fillText(name || p.kind, p.center.x, p.center.y - CELL * 0.6);
      }
    }

    // The ghost of the piece being placed.
    if (s.ghost) {
      const gp = makePiece(s.ghost.kind, s.ghost, {});
      ctx.save();
      ctx.setLineDash([8, 6]);
      for (const body of gp.bodies) if (!body.isSensor) drawBody(body, "rgba(255,255,255,0.55)", s.ghost.bad ? "#C0392B" : line);
      ctx.restore();
    }
    if (s.cursor) {
      ctx.strokeStyle = bp ? "#FFFFFF" : "#2F6FED"; ctx.lineWidth = 3;
      ctx.strokeRect(s.cursor.x * CELL + 2, s.cursor.y * CELL + 2, CELL - 4, CELL - 4);
    }

    // Trail (slow-mo reveal).
    if (s.trail?.length) {
      ctx.fillStyle = bp ? "#FFFFFF" : "#FF7A1A";
      s.trail.forEach((p, i) => { ctx.globalAlpha = (i / s.trail.length) * 0.6; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill(); });
      ctx.globalAlpha = 1;
    }

    // Things.
    for (const t of run.things()) {
      if (t.thingKind === "topic" && s.asset && !bp) {
        const c = s.outlineCentre || { x: 0, y: 0 };
        const k = t.sizeScale || 1;
        ctx.save();
        ctx.translate(t.position.x, t.position.y);
        ctx.rotate(t.angle);
        ctx.scale(k, k);
        drawAsset(ctx, s.asset, { time: performance.now() }, { x: -c.x, y: -c.y, unit: s.assetUnit, legsLift: false });
        ctx.restore();
        continue;
      }
      const color = bp ? null : t.color || "#2F6FED";
      if (t.circleRadius) {
        ctx.beginPath(); ctx.arc(t.position.x, t.position.y, t.circleRadius, 0, Math.PI * 2);
        if (color) { ctx.fillStyle = color; ctx.fill(); }
        ctx.lineWidth = 3; ctx.strokeStyle = line; ctx.stroke();
        // A stripe so you can see it roll.
        ctx.beginPath(); ctx.moveTo(t.position.x, t.position.y);
        ctx.lineTo(t.position.x + Math.cos(t.angle) * t.circleRadius, t.position.y + Math.sin(t.angle) * t.circleRadius); ctx.stroke();
      } else {
        const wob = t.wobble ? Math.sin(t.wobble--) * 0.08 : 0;
        ctx.save();
        if (wob) { ctx.translate(t.position.x, t.position.y); ctx.rotate(wob); ctx.translate(-t.position.x, -t.position.y); }
        drawBody(t, color, line);
        ctx.restore();
        if (t.thingKind === "rocket" && run.boosting?.()) {
          ctx.fillStyle = "#FF7A1A"; ctx.beginPath(); ctx.arc(t.position.x, t.position.y + 22, 7, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Fireworks bursts.
    const now = performance.now();
    for (const b of s.bursts || []) {
      const t = (now - b.at) / 900;
      if (t < 0 || t > 1) continue;
      ctx.globalAlpha = 1 - t;
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        ctx.fillStyle = ["#FF7A1A", "#2F6FED", "#FFD23F"][k % 3];
        ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 90 * t, b.y + Math.sin(a) * 90 * t, 6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  return {
    canvas,
    // Screen point -> grid cell (or null outside the grid).
    toCell(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      const dpr = canvas.width / r.width;
      const wx = ((clientX - r.left) * dpr - ox) / scale;
      const wy = ((clientY - r.top) * dpr - oy) / scale;
      const x = Math.floor(wx / CELL), y = Math.floor(wy / CELL);
      return x >= 0 && y >= 0 && x < GRID.cols && y < GRID.rows ? { x, y } : null;
    },
    remove() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); canvas.remove(); },
  };
}
