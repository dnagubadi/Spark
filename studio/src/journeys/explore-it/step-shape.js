// Explore It, step 1 "Shape it": the whole map, top-down. Knobs reshape it (more
// water, taller hills, wilder…), buttons add features (up to 3 of each), and
// "New world" rolls a new seed. Done after 2 knobs were turned and 1 feature added.
import { h } from "../../lib/dom.js";
import { sfx } from "../../lib/sfx.js";
import { controlStrip } from "../../ui/controls.js";
import { timeTint } from "../../../../shared/explore-it/tiles.js";
import { MAX_FEATURE } from "../../../../shared/explore-it/menu.js";
import { freshSeed } from "../../../../shared/explore-it/seed.js";
import { drawMap, tintMap, explorerCanvas } from "./art.js";

export function mapCanvas(world, cell, { time = 25, start = true, explorer = "kid" } = {}) {
  const c = h("canvas", { class: "explore-map" });
  paintMap(c, world, cell, { time, start, explorer });
  return c;
}

export function paintMap(canvas, world, cell, { time = 25, start = true, explorer = "kid", dot = null } = {}) {
  canvas.width = world.cols * cell;
  canvas.height = world.rows * cell;
  const ctx = canvas.getContext("2d");
  drawMap(ctx, world, cell);
  tintMap(ctx, timeTint(time), canvas.width, canvas.height);
  if (start) {
    const s = Math.max(16, cell * 2.2);
    ctx.drawImage(explorerCanvas(explorer, 64), world.start.x * cell + cell / 2 - s / 2, world.start.y * cell + cell / 2 - s * 0.6, s, s);
  }
  if (dot) {
    ctx.fillStyle = "#FFFFFF"; ctx.strokeStyle = "#1B2A4A"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(dot.x * cell + cell / 2, dot.y * cell + cell / 2, Math.max(4, cell * 1.2), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

export function describeWorld(world, spark) {
  let water = 0;
  for (const t of world.tiles) if (t === 0 || t === 1 || t === 7 || t === 17) water++;
  const share = Math.round((water / world.tiles.length) * 10);
  return `A map of your ${spark.content.thing}, seen from above. About ${share} parts out of 10 are water or ice.`;
}

export function stepShape(ctx, bench) {
  const { spark } = ctx;
  const { content, controls } = spark;
  const turnedKnobs = new Set();
  let added = false;

  const caption = h("p", { class: "caption", "aria-live": "polite" }, h("b", {}, "Try this: "), content.tryThis);
  const say = (lead, rest) => caption.replaceChildren(h("b", {}, lead), rest);
  const canvas = h("canvas", { class: "explore-map", role: "img" });
  const holder = h("div", { class: "explore-box" }, canvas);
  const stage = h("div", { class: "stage explore-stage" }, holder, caption);

  const counts = controls.buttons.map((b) => h("span", { class: "feature-count" }));
  const featureList = h("ul", { class: "journal-list" }, controls.buttons.map((b, i) => h("li", {},
    h("button", { type: "button", class: "journal-item", onclick: () => addFeature(i) },
      h("span", { class: "journal-num", "aria-hidden": "true" }, String(i + 1)),
      h("span", { class: "journal-name" }, b.label), counts[i]))));
  const side = h("aside", { class: "journal", "aria-label": content.panelTitle },
    h("span", { class: "eyebrow" }, content.panelTitle),
    featureList,
    h("button", { type: "button", class: "btn btn--small", onclick: () => newWorld() }, "New world"));

  let cell = 14;
  function paint() {
    const world = bench.world();
    paintMap(canvas, world, cell, { time: bench.time(), explorer: content.explorer });
    canvas.setAttribute("aria-label", describeWorld(world, spark));
    controls.buttons.forEach((b, i) => {
      const n = bench.features[b.does] || 0;
      counts[i].textContent = `${n} of ${MAX_FEATURE}`;
    });
  }
  let paintTimer = 0;
  const repaint = () => { clearTimeout(paintTimer); paintTimer = setTimeout(paint, 120); };

  function save() { ctx.saveMade(bench.made()); }
  function check() {
    if (!ctx.isDone() && turnedKnobs.size >= 2 && added) {
      setTimeout(() => { say("What a world! ", "Press Ignite to go walk around it."); ctx.done(); }, 900);
    }
  }

  function addFeature(i) {
    const b = controls.buttons[i];
    const n = bench.features[b.does] || 0;
    if (n >= MAX_FEATURE) { say(`${b.label}: `, `That's the most this world can hold!`); return; }
    bench.features[b.does] = n + 1;
    added = true;
    sfx.pop();
    say(`${b.label}! `, n === 0 ? "Look for it on the map." : `Now there ${n + 1 === 1 ? "is" : "are"} ${n + 1}.`);
    paint();
    save();
    check();
  }

  function newWorld() {
    bench.seed = freshSeed();
    sfx.whoosh();
    say("A new world! ", "Same knobs, a new shape.");
    paint();
    save();
  }

  const settle = controls.knobs.map(() => ({ timer: null, from: null }));
  function knob(i, v) {
    const s = settle[i];
    if (s.from === null) s.from = bench.knobs[i];
    bench.knobs[i] = v;
    repaint();
    clearTimeout(s.timer);
    s.timer = setTimeout(() => {
      if (v !== s.from) {
        const k = controls.knobs[i];
        say(`${k.label}: `, v > s.from ? k.up : k.down);
        turnedKnobs.add(i);
        save();
        check();
      }
      s.from = null;
    }, 280);
  }

  const strip = controlStrip({
    controls,
    buttonArt: () => "#FFF6E9",
    onKnob: knob,
    onButton: addFeature,
    onIgnite: () => (ctx.isDone() ? ctx.next() : say("First, ", "turn two knobs and add something with a button!")),
    onStick: () => {},
  });
  [...bench.knobs].forEach((v, i) => strip.setKnob(i, v));
  settle.forEach((s) => { clearTimeout(s.timer); s.from = null; });

  const fit = () => {
    const w = holder.clientWidth || 900;
    const hgt = holder.clientHeight || 520;
    cell = Math.max(6, Math.min(24, Math.floor(Math.min(w / 64, hgt / 40))));
    paint();
  };
  const ro = new ResizeObserver(() => fit());
  queueMicrotask(() => { ro.observe(holder); fit(); });

  const el = h("div", { class: "step step--explore-shape board-explore" }, h("div", { class: "explore-row" }, stage, side), strip.el);
  return {
    el,
    cleanup() {
      ro.disconnect();
      clearTimeout(paintTimer);
      settle.forEach((s) => clearTimeout(s.timer));
      strip.cleanup();
    },
  };
}
