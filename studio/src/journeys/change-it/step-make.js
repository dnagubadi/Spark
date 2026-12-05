// Change It, step 1 "Make it": shape one thing with 3 knobs, style it with 4
// buttons, turn it with the joystick. The Spark-Plug works like a keyboard of
// dials here. Done after the first change; then Ignite goes to step 2.
// (The Ignite reveal moved to step 3, "Show it".)

import { h } from "../../lib/dom.js";
import { controlStrip } from "../../ui/controls.js";
import { createScene } from "./scene.js";
import { STAGES } from "../../../../shared/change-it/menu.js";
import { heroOf } from "../../../../shared/assets/normalize.js";

const word = (k, v) => (v < 34 ? k.low : v > 66 ? k.high : "In between");

// A swatch shows what its button does: a color (the Spark's own value, passed
// in as --swatch), a pattern (a class per pattern), or a sticker on yellow.
const PATTERN_CLASSES = ["speckles", "stripes", "zigzag", "dots"];
function swatchAttrs(b) {
  if (b.does === "color") return { class: "swatch-dot", style: { "--swatch": b.value } };
  if (b.does === "pattern") return { class: `swatch-dot swatch-dot--${PATTERN_CLASSES.includes(b.value) ? b.value : "speckles"}` };
  return { class: "swatch-dot" };
}

export const STICKER_GLYPH = { star: "★", heart: "♥", spark: "✦", flower: "✿", bolt: "⚡" };

export function stepMake(ctx) {
  const { spark } = ctx;
  const { content, controls } = spark;
  const hero = heroOf(spark); // the thing itself: a shared asset (shared/assets/)
  const startColor = hero.color;
  const made = spark.made || {};

  // ----- play state: starts from what the kid made before (spark.made), else the recipe -----
  const state = {
    values: made.values ? [...made.values] : controls.knobs.map((k) => k.start),
    color: made.color || startColor,
    pattern: made.pattern || null,
    stickers: made.stickers ? [...made.stickers] : [],
    spin: 0,
    spinVel: 0,
    tilt: 0,
    tiltTarget: 0,
    reveal: null,
    revealDone: null,
    before: false,
  };

  const sceneState = () => {
    const values = state.before ? controls.knobs.map((k) => k.start) : state.values;
    const moves = {};
    controls.knobs.forEach((k, i) => (moves[k.does] = values[i] / 100));
    return {
      asset: hero,
      stand: content.stand,
      stageColor: STAGES[content.stage],
      color: state.before ? startColor : state.color,
      moves,
      pattern: state.before ? null : state.pattern,
      stickers: state.before ? [] : state.stickers,
      spin: state.spin,
      tilt: state.tilt,
      reveal: state.before ? null : state.reveal,
      revealDone: state.before ? null : state.revealDone,
    };
  };

  // ----- left: try this + readouts -----
  const meters = controls.knobs.map((k, i) => {
    const value = h("span", {}, word(k, state.values[i]));
    const bar = h("div", { style: { "--level": `${state.values[i]}%` } });
    const row = h("div", { class: "readout" },
      h("div", { class: "readout-top" }, h("b", {}, k.label), value),
      h("div", { class: "meter", "aria-hidden": "true" }, bar),
    );
    return { row, value, bar };
  });
  const left = h("aside", { class: "side", "aria-label": "Shape" },
    h("section", { class: "card" },
      h("h2", { class: "eyebrow" }, `Your ${content.thing}`),
      meters.map((m) => m.row),
    ),
  );

  // ----- middle: the stage -----
  const caption = h("p", { class: "caption", "aria-live": "polite" });
  const setWhatChanged = (sentence) => {
    caption.replaceChildren(h("b", {}, "What changed: "), sentence);
  };
  caption.replaceChildren(h("b", {}, "Try this: "), content.tryThis);

  const beforeBtn = h("button", { type: "button", "aria-pressed": "false", onclick: () => setCompare(true) }, "Before");
  const nowBtn = h("button", { type: "button", "aria-pressed": "true", onclick: () => setCompare(false) }, "Now");
  function setCompare(before) {
    state.before = before;
    beforeBtn.setAttribute("aria-pressed", String(before));
    nowBtn.setAttribute("aria-pressed", String(!before));
  }
  const canvasBox = h("div", { class: "stage-canvas", role: "img", "aria-label": `Your ${content.thing}` });
  const stage = h("div", { class: "stage", style: { "--stage-bg": STAGES[content.stage] } },
    canvasBox,
    h("div", { class: "compare", role: "group", "aria-label": "Compare" }, beforeBtn, nowBtn),
    caption,
  );

  // ----- right: button choices + the reveal -----
  const swatches = controls.buttons.map((b, i) =>
    h("button", { class: "swatch", type: "button", "aria-pressed": "false", onclick: () => press(i) },
      h("span", { ...swatchAttrs(b), "aria-hidden": "true" }, b.does === "sticker" ? STICKER_GLYPH[b.value] : ""),
      b.label,
    ),
  );
  const right = h("aside", { class: "side", "aria-label": content.panelTitle },
    h("section", { class: "card" }, h("h2", { class: "eyebrow" }, content.panelTitle), h("div", { class: "swatches" }, swatches)),
  );

  const save = () => ctx.saveMade({ values: state.values, color: state.color, pattern: state.pattern, stickers: state.stickers });
  let changes = 0;
  const changed = () => {
    save();
    changes += 1;
    if (changes === 1) setTimeout(() => !ctx.isDone() && ctx.done(), 900);
  };

  // ----- actions -----
  const settle = controls.knobs.map(() => ({ timer: null, from: null }));
  let restoring = false;
  function turn(i, v) {
    if (restoring) return;
    if (state.before) setCompare(false);
    const s = settle[i];
    if (s.from === null) s.from = state.values[i];
    state.values[i] = v;
    meters[i].value.textContent = word(controls.knobs[i], v);
    meters[i].bar.style.setProperty("--level", `${v}%`);
    if (state.revealDone) state.revealDone = null; // changed it again, reveal again
    clearTimeout(s.timer);
    s.timer = setTimeout(() => {
      const k = controls.knobs[i];
      if (v !== s.from) setWhatChanged(v > s.from ? k.up : k.down);
      s.from = null;
      changed();
    }, 280);
  }

  function refreshPressed() {
    controls.buttons.forEach((b, i) => {
      const on = b.does === "color" ? state.color === b.value
        : b.does === "pattern" ? state.pattern === b.value
        : state.stickers.includes(b.value);
      strip.setPressed(i, on);
      swatches[i].setAttribute("aria-pressed", String(on));
    });
  }

  function press(i) {
    if (state.before) setCompare(false);
    const b = controls.buttons[i];
    if (b.does === "color") {
      state.color = state.color === b.value ? startColor : b.value;
    } else if (b.does === "pattern") {
      state.pattern = state.pattern === b.value ? null : b.value;
    } else {
      state.stickers = state.stickers.includes(b.value)
        ? state.stickers.filter((x) => x !== b.value)
        : [...state.stickers, b.value].slice(-3);
    }
    state.revealDone = null;
    refreshPressed();
    setWhatChanged(`you picked ${b.label}.`);
    changed();
  }

  // Ignite: once the step is done, on to step 2.
  function ignite() {
    if (ctx.isDone()) return ctx.next();
    caption.replaceChildren(h("b", {}, "First, "), "turn a knob or press a button!");
  }

  const strip = controlStrip({
    controls,
    buttonArt: (b) => (b.does === "color" ? b.value : b.does === "pattern" ? "#FFD9C2" : "#FFD23F"),
    onKnob: turn,
    onButton: press,
    onIgnite: ignite,
    onStick: (x) => {
      if (controls.joystick.does === "spin") state.spinVel = x * 0.12;
      else state.tiltTarget = x;
    },
  });
  refreshPressed();
  // Put the knobs where the kid left them (coming back from step 2 or 3).
  restoring = true;
  state.values.forEach((v, i) => strip.setKnob(i, v));
  restoring = false;

  // ----- animation clock for spin, tilt and reveal -----
  let raf;
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.spin += state.spinVel;
    state.spinVel *= 0.93;
    if (content.stand === "wheel") state.spin += 0.004; // the wheel keeps turning
    state.tilt += (state.tiltTarget - state.tilt) * 0.12;
    state.tiltTarget *= 0.9;
    void dt;
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const el = h("div", { class: "step step--make" },
    h("div", { class: "board" }, left, stage, right),
    strip.el,
  );

  // p5 needs the stage in the page to measure it.
  let scene = null;
  queueMicrotask(() => requestAnimationFrame(() => (scene = createScene(canvasBox, sceneState))));

  return {
    el,
    cleanup() {
      cancelAnimationFrame(raf);
      strip.cleanup();
      scene?.remove();
      settle.forEach((s) => clearTimeout(s.timer));
    },
  };
}
