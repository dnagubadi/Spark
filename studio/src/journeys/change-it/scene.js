// Change It: the drawing. p5.js runs the canvas; the thing itself (the kid's topic)
// is drawn by the shared asset renderer (studio/src/assets/render.js), so the same
// shark or pot can show up in every journey. This file adds what only Change It has:
// the stand, the reveal glow and particles, the step 2 playground and the step 3 ghost.
//
// createScene(container, getState) -> { remove() }
// getState() is called every frame and returns:
//   { asset, stand, stageColor, color, moves: { "stretch-tall": 0..1, ... },
//     pattern, stickers: [], spin, tilt, reveal: { kind, t } | null, revealDone,
//     pose?: { x, y, angle } (step 2: where physics put it), world?: [...],
//     ghost?: { moves } (step 3: the dashed shape to match) }

import p5 from "p5";
import { drawAsset, assetBox, mixHex } from "../../assets/render.js";
import { outline, bounds, convexHull } from "../../../../shared/assets/geometry.js";

// ---------- Playground (step 2) ----------
export const VIEW = { w: 1000, h: 560 }; // logical size of the step 2 playground
export const POSE_UNIT = 120;           // how big the thing is drawn in the playground

// The thing's outline for physics: a convex outline around its body, in playground
// units, plus where its middle is compared to the bottom-middle point the drawing uses.
// Step 2 turns this into a Matter.js body, so the physics matches the drawing for
// any shape, standing or lying.
export function physicsOutline(s, unit = POSE_UNIT) {
  const pts = convexHull(outline(s.asset, { moves: s.moves }, unit));
  const box = bounds(pts);
  // Matter.js puts a body's position at its centre of mass; for a convex outline
  // the middle of the area is close to this average of the corners.
  let cx = 0, cy = 0, area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
    const c = x0 * y1 - x1 * y0;
    area += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c;
  }
  const centre = area ? { x: cx / (3 * area), y: cy / (3 * area) } : { x: 0, y: -box.h / 2 };
  return { points: pts.map(([x, y]) => ({ x, y })), centre, box };
}

// world items: { kind: "block", x, y, w, h, angle, color } (x, y = center)
//              { kind: "pad", ... same, bouncy }
//              { kind: "spark", x, y, r, label }
function drawWorld(p, ctx, world) {
  for (const it of world) {
    if (it.kind === "spark") {
      const pulse = 1 + 0.12 * Math.sin(p.millis() / 250 + it.x);
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.fillStyle = "rgba(255,210,63,0.35)";
      ctx.beginPath(); ctx.arc(0, 0, it.r * 1.5 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#FFD23F"; ctx.strokeStyle = "#1B2A4A"; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4, r = i % 2 ? it.r * 0.45 : it.r;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      if (it.label) {
        ctx.font = "600 20px 'Atkinson Hyperlegible Next', sans-serif";
        ctx.textAlign = "center";
        const w = ctx.measureText(it.label).width + 16;
        ctx.fillStyle = "#FFF6EA"; ctx.fillRect(-w / 2, it.r + 8, w, 28);
        ctx.fillStyle = "#1B2A4A"; ctx.fillText(it.label, 0, it.r + 29);
      }
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.rotate(it.angle || 0);
      ctx.fillStyle = it.color || (it.kind === "pad" ? "#FF7A1A" : "#33415C");
      ctx.fillRect(-it.w / 2, -it.h / 2, it.w, it.h);
      if (it.kind === "pad") {
        ctx.strokeStyle = "#1B2A4A"; ctx.lineWidth = 3;
        for (let x = -it.w / 2 + 12; x < it.w / 2; x += 24) {
          ctx.beginPath(); ctx.moveTo(x, -it.h / 2); ctx.lineTo(x + 8, it.h / 2); ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
}

export function createScene(container, getState) {
  let particles = [];

  const sketch = (p) => {
    p.setup = () => {
      const { width, height } = container.getBoundingClientRect();
      p.createCanvas(Math.max(200, width), Math.max(200, height));
      p.pixelDensity(Math.min(2, window.devicePixelRatio || 1));
      p.frameRate(60);
    };
    p.windowResized = () => {
      const { width, height } = container.getBoundingClientRect();
      if (width && height) p.resizeCanvas(width, height);
    };
    p.draw = () => draw(p, getState());
  };

  function look(p, s, extra = {}) {
    return {
      moves: s.moves, spin: s.spin, tilt: s.tilt, color: s.color, pattern: s.pattern,
      stickers: s.stickers, reveal: s.reveal, revealDone: s.revealDone, time: p.millis(), ...extra,
    };
  }

  function draw(p, s) {
    const W = p.width, H = p.height;
    const ctx = p.drawingContext;
    p.clear();
    p.background(s.stageColor);

    // Playground mode (Change It step 2): the world is in fixed logical units
    // (VIEW), scaled to fit the canvas, and the thing is drawn at its physics pose.
    if (s.pose) {
      const sc = Math.min(W / VIEW.w, H / VIEW.h);
      ctx.save();
      ctx.translate((W - VIEW.w * sc) / 2, (H - VIEW.h * sc) / 2);
      ctx.scale(sc, sc);
      drawWorld(p, ctx, s.world || []);
      const c = s.pose.centre || { x: 0, y: 0 };
      drawAsset(ctx, s.asset, look(p, s, { tilt: 0 }), {
        x: s.pose.x - c.x, y: s.pose.y - c.y, unit: s.unit || POSE_UNIT, angle: s.pose.angle,
        pivot: { x: s.pose.x, y: s.pose.y }, legsLift: false,
      });
      ctx.restore();
      return;
    }

    const groundY = H * 0.74;
    const unit = Math.min(W * 0.42, H * 0.5);
    drawThing(p, s, { cx: W / 2, groundY, unit, W, H });
    // Step 3's "match it" target: the same thing at the target knob values,
    // drawn as a dashed outline only.
    if (s.ghost) {
      const lift = standLift(s, H) + bob(p, s);
      drawAsset(ctx, s.asset, { moves: s.ghost.moves, spin: s.spin }, { x: W / 2, y: groundY - lift, unit, outline: true });
    }
  }

  const standLift = (s, H) => (s.stand === "pedestal" ? H * 0.12 : s.stand === "wheel" ? 10 : s.stand === "plate" ? 6 : 0);
  const bob = (p, s) => (s.stand === "none" ? Math.sin(p.millis() / 600) * 6 : 0);

  // Draw the thing on its stand, with the reveal glow and particles.
  function drawThing(p, s, { cx, groundY, unit, W, H }) {
    const ctx = p.drawingContext;
    const pose = look(p, s);
    const lift = standLift(s, H);
    const place = { x: cx, y: groundY - lift - bob(p, s), unit };
    const { box, shape } = assetBox(s.asset, pose, place);

    // ----- glow behind (reveals) -----
    const reveal = s.reveal;
    if (reveal || s.revealDone) {
      const glow = reveal ? Math.sin(Math.min(1, reveal.t / 2.2) * Math.PI) : 0.25;
      const g = { fire: "#FF7A1A", bake: "#FFD23F", sparkle: "#FFD23F", freeze: "#9FD0FF" }[reveal?.kind || s.revealDone] || "#FFD23F";
      const mx = box.x + box.w / 2, my = box.y + box.h / 2;
      const grad = ctx.createRadialGradient(mx, my, 10, mx, my, Math.max(box.w, box.h));
      grad.addColorStop(0, mixHex(g, "#FFFFFF", 0.2).replace("rgb", "rgba").replace(")", `,${0.65 * glow})`));
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }

    // The stand is as wide as the bottom of the thing (or the whole thing if it lies down).
    const lying = shape.orientation === "lying";
    drawStand(p, ctx, s, cx, groundY, lift, lying ? box.w * 0.8 : shape.W, lying ? box.w * 0.3 : shape.r(0));
    drawAsset(ctx, s.asset, pose, place);
    drawRevealParticles(p, ctx, s, reveal, box);
  }

  // ----- stand -----
  function drawStand(p, ctx, s, cx, groundY, lift, bodyW, bottomR) {
    const w = Math.max(bodyW * 0.75, bottomR * 2.4);
    ctx.fillStyle = "rgba(27,42,74,0.12)";
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 8, w * 0.75, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    if (s.stand === "wheel") {
      ctx.fillStyle = "#33415C";
      ctx.beginPath(); ctx.ellipse(cx, groundY + 2, w * 0.95, 30, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#8A97B0";
      ctx.beginPath(); ctx.ellipse(cx, groundY - 8, w * 0.9, 24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#C9CED8"; ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const a = s.spin * 2 + (i * Math.PI) / 3;
        if (Math.sin(a) < 0) continue;
        const x = cx + Math.cos(a) * w * 0.8;
        ctx.beginPath(); ctx.moveTo(x, groundY - 14); ctx.lineTo(x, groundY - 2); ctx.stroke();
      }
    } else if (s.stand === "plate") {
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#C9B6A6"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, groundY - 4, w * 0.85, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (s.stand === "pedestal") {
      const top = groundY - lift;
      ctx.fillStyle = "#FFFFFF"; ctx.strokeStyle = "#C9B6A6"; ctx.lineWidth = 3;
      ctx.fillRect(cx - w * 0.55, top, w * 1.1, lift);
      ctx.strokeRect(cx - w * 0.55, top, w * 1.1, lift);
      ctx.fillStyle = "#F0DCCB";
      ctx.fillRect(cx - w * 0.65, top - 8, w * 1.3, 10);
    } else if (s.stand === "table") {
      ctx.fillStyle = "#C98A5B";
      ctx.fillRect(0, groundY - 2, p.width, 18);
      ctx.fillStyle = "#A9693F";
      ctx.fillRect(0, groundY + 16, p.width, 6);
    }
  }

  function drawRevealParticles(p, ctx, s, reveal, box) {
    if (reveal && reveal.t < 2.4 && p.frameCount % 2 === 0) {
      const n = reveal.kind === "sparkle" ? 4 : 2;
      for (let i = 0; i < n; i++) {
        particles.push({
          kind: reveal.kind,
          x: box.x + box.w / 2 + (Math.random() - 0.5) * box.w * 1.3,
          y: box.y + Math.random() * box.h,
          vx: (Math.random() - 0.5) * 1.2,
          vy: -0.6 - Math.random() * 1.4,
          life: 1,
        });
      }
    }
    particles = particles.filter((q) => (q.life -= 0.012) > 0);
    for (const q of particles) {
      q.x += q.vx; q.y += q.vy;
      ctx.globalAlpha = Math.max(0, q.life);
      if (q.kind === "bake") {
        ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 6; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.quadraticCurveTo(q.x + 8 * Math.sin(q.life * 9), q.y - 10, q.x, q.y - 20); ctx.stroke();
      } else if (q.kind === "freeze") {
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath(); ctx.arc(q.x, q.y, 3, 0, Math.PI * 2); ctx.fill();
      } else if (q.kind === "fire") {
        ctx.fillStyle = q.life > 0.5 ? "#FFD23F" : "#FF7A1A";
        ctx.beginPath(); ctx.arc(q.x, q.y, 3 + q.life * 4, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = "#FFD23F";
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.life * 6);
        ctx.fillRect(-1.5, -7, 3, 14); ctx.fillRect(-7, -1.5, 14, 3);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  const instance = new p5(sketch, container);
  const ro = new ResizeObserver(() => instance.windowResized());
  ro.observe(container);
  return {
    remove() {
      ro.disconnect();
      instance.remove();
    },
  };
}
