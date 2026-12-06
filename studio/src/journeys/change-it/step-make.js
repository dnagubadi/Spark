// Change It, chapter 1 "Make it": shape one thing, one knob at a time, then pick
// a look. This is the reference layout for every play screen:
//
//   stage (the topic, as big as it can be)  ·  caption  ·  controller strip
//
// The controller strip is the only place the controls live (no side panels),
// and the chapter is cut into beats (shared/change-it/beats.js): one control is
// lit, one thing changes, and the caption ends on a true fact about the topic.
// Ignite moves to the next beat, then to chapter 2.
// (The Ignite reveal is in chapter 3, "Show it".)

import { h } from "../../lib/dom.js";
import { controlStrip, knobWords } from "../../ui/controls.js";
import { sparkPicture } from "../../ui/topic-picture.js";
import { createScene } from "./scene.js";
import { STAGES } from "../../../../shared/change-it/menu.js";
import { heroOf } from "../../../../shared/assets/normalize.js";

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

  // ----- the stage: the thing itself, as big as it can be -----
  // "Before" shows the AI's first draft for as long as it's switched on.
  const beforeBtn = h("button", { class: "btn stage__tool", type: "button", "aria-pressed": "false", onclick: () => setCompare(!state.before) }, "Before");
  function setCompare(before) {
    state.before = before;
    beforeBtn.setAttribute("aria-pressed", String(before));
  }
  // The canvas is a picture to a screen reader, with words that follow the knobs.
  const canvasBox = h("div", { class: "stage-canvas", role: "img" });
  const describe = () => canvasBox.setAttribute("aria-label",
    `Your ${content.thing}: ${controls.knobs.map((k, i) => `${k.label} ${knobWords(k, state.values[i])}`).join(", ")}.`);
  describe();
  const stage = h("div", { class: "stage", style: { "--stage-bg": STAGES[content.stage] } },
    canvasBox,
    // The topic picture stays beside the drawn thing, so the topic is never in doubt.
    h("div", { class: "stage__badge" }, sparkPicture(spark, { decorative: false })),
    beforeBtn,
  );

  const save = () => ctx.saveMade({ values: state.values, color: state.color, pattern: state.pattern, stickers: state.stickers });
  const changed = () => { save(); describe(); };

  // ----- actions -----
  const settle = controls.knobs.map(() => ({ timer: null, from: null }));
  let restoring = false;
  function turn(i, v) {
    if (restoring) return;
    if (state.before) setCompare(false);
    const s = settle[i];
    if (s.from === null) s.from = state.values[i];
    state.values[i] = v;
    if (state.revealDone) state.revealDone = null; // changed it again, reveal again
    clearTimeout(s.timer);
    s.timer = setTimeout(() => {
      const k = controls.knobs[i];
      const way = v > s.from ? "up" : "down";
      if (v !== s.from) {
        // The beat about this knob is done; any other time, just say what changed.
        if (ctx.beat?.focus === `knob${i + 1}`) ctx.beatDone(way);
        else if (!ctx.beat) ctx.caption.setResult(`${way === "up" ? k.high : k.low}!`, way === "up" ? k.up : k.down);
      }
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
    if (ctx.beat?.focus === "buttons") ctx.beatDone({ changed: `${b.label}!` });
    else if (!ctx.beat) ctx.caption.setResult(`${b.label}!`, "");
    changed();
  }

  const strip = controlStrip({
    controls,
    buttonArt: (b) => (b.does === "color" ? b.value : b.does === "pattern" ? "#FFD9C2" : "#FFD23F"),
    onKnob: turn,
    onButton: press,
    onIgnite: () => ctx.ignite(), // next beat, then on to chapter 2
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

  // Light the control this beat is about; when its result is in, Ignite says "Next".
  ctx.onBeat(({ beat, ready }) => {
    strip.setFocus(ready ? "ignite" : beat?.focus || null);
    strip.setIgnite(ready ? "Next" : controls.ignite.label, ready);
  });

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

  const el = h("div", { class: "step step--beats step--make" }, stage, ctx.caption.el, strip.el);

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
