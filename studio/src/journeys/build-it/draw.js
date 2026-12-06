// Build It drawing: the kid's thing (shared asset renderer) on a blueprint, and the
// step 3 test world (Matter.js bodies). One canvas per step, sized to its box.
import { drawAsset, assetBox } from "../../assets/render.js";
import { builtMachine, buildPose } from "../../../../shared/build-it/normalize.js";
import { STAGE } from "../../../../shared/build-it/test-sim.js";

const INK = "#1B2A4A";

// A canvas that fills its box and redraws every frame from draw(ctx, w, h).
export function liveCanvas(box, draw) {
  const canvas = document.createElement("canvas");
  box.append(canvas);
  const ctx = canvas.getContext("2d");
  let raf = 0;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    draw(ctx, w, h);
  };
  raf = requestAnimationFrame(frame);
  return { canvas, remove: () => { cancelAnimationFrame(raf); canvas.remove(); } };
}

// Blueprint paper: a soft grid.
export function blueprint(ctx, w, h, color = "#DCEBFF") {
  ctx.fillStyle = color; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(27,42,74,0.08)"; ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
}

// Where to draw the machine so it fits the box: { x, y, unit } (x, y = bottom middle).
export function fitMachine(asset, pose, w, h, fill = 0.62) {
  const { box: body } = assetBox(asset, pose, { x: 0, y: 0, unit: 100, legsLift: true });
  // Leave room for parts that stick out: legs and wheels below, flames and antennas around.
  const box = { x: body.x - body.w * 0.12, y: body.y - body.h * 0.25, w: body.w * 1.24, h: body.h * 1.7 };
  const unit = (100 * fill * Math.min(w / Math.max(1, box.w), h / Math.max(1, box.h)));
  const k = unit / 100;
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  return { x: w / 2 - cx * k, y: h / 2 - cy * k, unit };
}

// The machine: all of it, only what's built so far, or with one part lit up.
//   opts: { upTo (1..4 parts shown), focus (part index to light up, others fade), ghost (draw the full outline dashed) }
export function drawMachine(ctx, spark, made, w, h, opts = {}) {
  const pose = { ...buildPose(made), time: performance.now() };
  const full = builtMachine(spark, made, { upTo: 4 });
  const place = { ...fitMachine(full, pose, w, h, opts.fill), legsLift: true };
  if (opts.ghost || opts.upTo === 0) drawAsset(ctx, full, pose, { ...place, outline: true });
  if (opts.upTo === 0) return place;
  if (opts.focus !== undefined && opts.focus !== null) {
    ctx.save(); ctx.globalAlpha = 0.28; drawAsset(ctx, full, pose, place); ctx.restore();
    const only = structuredClone(full);
    only.parts = opts.focus === 0 ? [] : full.parts.filter((p) => p.kind === spark.content.parts[opts.focus].kind);
    drawAsset(ctx, only, pose, place);
    return place;
  }
  drawAsset(ctx, builtMachine(spark, made, { upTo: opts.upTo ?? 4 }), pose, place);
  return place;
}

// ---------- the test world ----------
const PIECE = { crate: "#C98B4E", debris: "#6B5B4E", lava: "#FF7A1A", rock: "#8A8F99", wall: "#1B2A4A", ground: "#7CC46A", floor: "#2F6FED" };

function poly(ctx, body, fill, stroke = INK) {
  ctx.beginPath();
  body.vertices.forEach((v, i) => (i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y)));
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
}

// Draw a running test (createTest) into a w x h box. machine: the asset as tested.
export function drawTest(ctx, w, h, test, machine, made, { goal = "", stageColor = "#DCEBFF", time = performance.now() } = {}) {
  const s = Math.min(w / STAGE.w, h / STAGE.h);
  ctx.save();
  ctx.fillStyle = stageColor; ctx.fillRect(0, 0, w, h);
  ctx.translate((w - STAGE.w * s) / 2, (h - STAGE.h * s) / 2);
  ctx.scale(s, s);
  ctx.beginPath(); ctx.rect(0, 0, STAGE.w, STAGE.h); ctx.clip();
  if (test.action === "launch") {
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fillRect(300, 0, 360, 26);
    label(ctx, "Orbit", 480, 18);
  }
  if (test.action === "float") {
    ctx.fillStyle = "rgba(47,111,237,0.55)"; ctx.fillRect(0, STAGE.water, STAGE.w, STAGE.h - STAGE.water);
  }
  const world = test.world();
  for (const st of world.statics) {
    if (st.kind === "floor") continue;
    poly(ctx, st.body, PIECE[st.kind] || "#7CC46A", st.kind === "ground" ? "#5FA35A" : INK);
  }
  if (test.zone) {
    const [a, b] = test.zone;
    const y = test.action === "float" ? STAGE.water : STAGE.ground;
    ctx.fillStyle = "rgba(255,210,63,0.55)"; ctx.fillRect(a - 60, y - 6, b - a + 120, 8);
    label(ctx, goal || "Stop here", (a + b) / 2, y + 26);
  }
  for (const c of world.crates) poly(ctx, c, PIECE.crate);
  for (const d of world.debris) poly(ctx, d, PIECE.debris);
  for (const l of world.lava) poly(ctx, l, PIECE.lava, "#C4461A");
  for (const p of world.pieces) poly(ctx, p, machine.color);

  const thing = world.thing;
  if (thing) {
    const shake = test.shake ? Math.sin(time / 20) * 3 : 0;
    ctx.save();
    ctx.translate(thing.position.x + shake, thing.position.y);
    ctx.rotate(thing.angle);
    ctx.translate(-test.centre.x, -test.centre.y);
    const { k, cx, y1 } = test.fit;
    drawAsset(ctx, machine, { ...buildPose(made), time }, { x: -cx * k, y: -y1 * k, unit: 100 * k, legsLift: false });
    if (test.damage) cracks(ctx, test.shape, test.damage);
    ctx.restore();
  }
  ctx.restore();
}

function cracks(ctx, shape, n) {
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  const pts = shape.slice(0, Math.min(shape.length, 2 + n * 2));
  pts.forEach(([x, y], i) => {
    ctx.beginPath();
    ctx.moveTo(x * 0.6, y * 0.6);
    ctx.lineTo(x * 0.4 + (i % 2 ? 8 : -8), y * 0.4 + 6);
    ctx.lineTo(x * 0.2, y * 0.2 - 4);
    ctx.stroke();
  });
}

function label(ctx, text, x, y) {
  ctx.font = "700 18px 'Atkinson Hyperlegible Next', 'Atkinson Hyperlegible', system-ui, sans-serif";
  ctx.textAlign = "center";
  const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = "#FFF6E9"; ctx.fillRect(x - w / 2, y - 18, w, 26);
  ctx.fillStyle = INK; ctx.fillText(text, x, y);
}
