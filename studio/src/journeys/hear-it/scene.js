// Hear It: the pictures of the sound (p5.js). Draws the live wave from the Tone.js
// analyser in one of the coded VISUALS (waveform, air, rings), an optional dashed
// "target" wave for the Match it game, and the Ignite light show.
//
// createWaveScene(container, getState) -> { remove() }
// getState() each frame: { stageColor, visual, wave: Float32Array|null, level 0..1,
//   color, hits: [{pad, at}], compare: { yours, target } | null (cycles 1..12),
//   reveal: { kind, t } | null, frozen: bool, reduced: bool,
//   art: url | null (the topic picture), artPads: [pad indexes that make it jump] }
//
// The topic picture (an OpenMoji drawing, see shared/topic-art.js) sits in the middle
// of the stage and pulses with the sound, and jumps when its own voice pad plays.

import p5 from "p5";
import { artUrl } from "../../../../shared/topic-art.js";

// What the stage needs to draw the topic picture for a Spark.
export function topicArt(spark) {
  const pads = spark.controls.buttons.map((b, i) => (b.does === "voice" ? i : -1)).filter((i) => i >= 0);
  return { art: artUrl(spark.content.art), artPads: pads };
}

const images = new Map();
function image(url) {
  if (!images.has(url)) {
    const img = new Image();
    img.src = url;
    images.set(url, img);
  }
  const img = images.get(url);
  return img.complete && img.naturalWidth ? img : null;
}

export const PAD_COLORS = ["#FF7A1A", "#2F6FED", "#E0A800", "#5AA3F0"];
export const PAD_GLYPHS = ["●", "■", "▲", "◆"];

export function createWaveScene(container, getState) {
  let frozen = null;
  const bursts = [];

  const sketch = (p) => {
    p.setup = () => {
      const { width, height } = container.getBoundingClientRect();
      p.createCanvas(Math.max(200, width), Math.max(160, height));
      p.pixelDensity(Math.min(2, window.devicePixelRatio || 1));
    };
    p.windowResized = () => {
      const { width, height } = container.getBoundingClientRect();
      if (width && height) p.resizeCanvas(width, height);
    };
    p.draw = () => draw(p, getState());
  };

  function sine(ctx, W, H, cycles, amp, dashed, color) {
    ctx.save();
    ctx.lineWidth = dashed ? 4 : 6;
    ctx.strokeStyle = color;
    if (dashed) ctx.setLineDash([12, 10]);
    ctx.beginPath();
    for (let x = 0; x <= W; x += 4) {
      const y = H / 2 + Math.sin((x / W) * cycles * Math.PI * 2) * amp;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function draw(p, s) {
    const ctx = p.drawingContext;
    const W = p.width, H = p.height;
    p.background(s.stageColor || "#E3F0FF");
    drawArt(ctx, W, H, s);

    // Match it: Spark's sound (dashed) over yours (solid), so it works with the sound off.
    if (s.compare) {
      sine(ctx, W, H, s.compare.target, H * 0.28, true, "#1B2A4A");
      sine(ctx, W, H, s.compare.yours, H * 0.28 * (s.compare.amp ?? 1), false, s.color || "#2F6FED");
    }

    let wave = s.wave;
    if (s.frozen) {
      if (!frozen && wave) frozen = Float32Array.from(wave);
      wave = frozen;
    } else frozen = null;

    if (wave && !s.compare) {
      const color = s.color || "#2F6FED";
      if (s.visual === "air") {
        // Dots of air, squeezed together where the wave is high.
        const cols = 48, rows = 7;
        ctx.fillStyle = color;
        for (let c = 0; c < cols; c++) {
          const v = wave[Math.floor((c / cols) * wave.length)] || 0;
          for (let r = 0; r < rows; r++) {
            const x = ((c + 0.5) / cols) * W + Math.max(-1, Math.min(1, v * 3)) * 14;
            const y = H * 0.2 + (r / (rows - 1)) * H * 0.6;
            ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
          }
        }
      } else if (s.visual === "rings") {
        const r0 = Math.min(W, H) * 0.12;
        ctx.strokeStyle = color; ctx.lineWidth = 4;
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          for (let a = 0; a <= 64; a++) {
            const v = wave[(a * 8 + k * 32) % wave.length] || 0;
            const r = r0 * (1 + k * 0.7) + Math.max(-1, Math.min(1, v * 3)) * 40;
            const ang = (a / 64) * Math.PI * 2;
            const x = W / 2 + Math.cos(ang) * r, y = H / 2 + Math.sin(ang) * r;
            a === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.lineJoin = "round";
        ctx.beginPath();
        for (let i = 0; i < wave.length; i++) {
          const x = (i / (wave.length - 1)) * W;
          const y = H / 2 + Math.max(-1, Math.min(1, (wave[i] || 0) * 3)) * H * 0.42;
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // (Waves are drawn 3x taller than the signal so quiet sounds still show.)
      // The middle line: where the air rests.
      ctx.strokeStyle = "rgba(27,42,74,0.2)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
    }

    // Ignite light show: a burst for each new hit (at most 3 flashes a second).
    if (s.reveal) {
      const now = performance.now();
      for (const hit of s.hits || []) {
        if (hit.at > now - 60 && !hit.seen) {
          hit.seen = true;
          const last = bursts[bursts.length - 1];
          if (!last || now - last.at > 340) bursts.push({ at: now, pad: hit.pad, x: 0.15 + Math.random() * 0.7, y: 0.2 + Math.random() * 0.5 });
        }
      }
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        const t = (now - b.at) / 900;
        if (t > 1) { bursts.splice(i, 1); continue; }
        const color = PAD_COLORS[b.pad] || "#FFD23F";
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = color;
        const n = s.reduced ? 6 : 14;
        for (let k = 0; k < n; k++) {
          const ang = (k / n) * Math.PI * 2;
          const r = (s.reduced ? 30 : 90) * t + 6;
          const x = b.x * W + Math.cos(ang) * r, y = b.y * H + Math.sin(ang) * r;
          if (s.reveal.kind === "stars") drawStar(ctx, x, y, 7);
          else if (s.reveal.kind === "waves") { ctx.beginPath(); ctx.arc(b.x * W, b.y * H, r, 0, Math.PI * 2); ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.stroke(); break; }
          else if (s.reveal.kind === "confetti") ctx.fillRect(x, y + t * 40, 8, 12);
          else { ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.globalAlpha = 1;
      }
    }
  }

  let jump = 0, lastHit = 0, smooth = 0;
  function drawArt(ctx, W, H, s) {
    const img = s.art && image(s.art);
    if (!img) return;
    const now = performance.now();
    for (const hit of s.hits || []) {
      if (hit.at > lastHit && (s.artPads || []).includes(hit.pad)) { lastHit = hit.at; jump = 1; }
    }
    jump *= 0.88;
    smooth += ((s.level || 0) - smooth) * 0.3;
    const still = s.reduced ? 0 : 1;
    const size = Math.min(W, H) * 0.62 * (1 + still * (smooth * 0.25 + jump * 0.18));
    const bob = still * Math.sin(now / 600) * 4 - still * jump * 14;
    ctx.save();
    ctx.globalAlpha = s.compare ? 0.35 : 0.95;
    ctx.drawImage(img, W / 2 - size / 2, H / 2 - size / 2 + bob, size, size);
    ctx.restore();
  }

  function drawStar(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
  }

  const instance = new p5(sketch, container);
  const ro = new ResizeObserver(() => instance.windowResized());
  ro.observe(container);
  return { remove() { ro.disconnect(); instance.remove(); } };
}
