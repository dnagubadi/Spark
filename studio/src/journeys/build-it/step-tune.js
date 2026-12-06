// Build It, step 1 "Tune it": the test bench. Buttons drop things down a long ramp
// onto a spring pad; the 3 knobs change the physics live (gravity, bounce, grip…).
// Done after 2 different things were dropped and a knob was turned.
import { h } from "../../lib/dom.js";
import { controlStrip } from "../../ui/controls.js";
import { STAGES } from "../../../../shared/build-it/menu.js";
import { createRun, BENCH, knobSettings } from "../../../../shared/build-it/world.js";
import { createCanvas } from "./draw.js";
import { topicShape } from "./topic.js";

export function stepTune(ctx, bench) {
  const { spark } = ctx;
  const { content, controls } = spark;
  const topic = topicShape(spark);
  const dropped = new Set();
  let turned = false;

  let run = createRun({ level: BENCH, settings: knobSettings(controls.knobs, bench.knobs), outline: topic.outline, maxTime: 1e9 });
  const caption = h("p", { class: "caption", "aria-live": "polite" }, h("b", {}, "Try this: "), content.tryThis);
  const say = (lead, rest) => caption.replaceChildren(h("b", {}, lead), rest);
  const box = h("div", { class: "build-box", role: "img", "aria-label": `A test bench: a long ramp down to a spring pad. Drop things and watch them roll.` });
  const stage = h("div", { class: "stage build-stage", style: { "--stage-bg": STAGES[content.stage] } }, box, caption);

  const cards = controls.buttons.map((b, i) => h("button", { type: "button", class: "tool-card", style: { "--piece": b.value }, onclick: () => drop(i) },
    h("span", { class: "tool-card__num", "aria-hidden": "true" }, String(i + 1)), h("span", { class: "tool-card__swatch", "aria-hidden": "true" }), h("b", {}, b.label)));
  const side = h("aside", { class: "toolbox", "aria-label": content.panelTitle },
    h("span", { class: "eyebrow" }, content.panelTitle), h("div", { class: "tool-cards" }, cards),
    h("button", { type: "button", class: "btn btn--small", onclick: () => { run.stop(); run = createRun({ level: BENCH, settings: knobSettings(controls.knobs, bench.knobs), outline: topic.outline, maxTime: 1e9 }); } }, "Clear the bench"));

  function check() {
    if (!ctx.isDone() && dropped.size >= 2 && turned) {
      setTimeout(() => {
        say("Nice tuning! ", "Press Ignite to build a machine.");
        ctx.done();
      }, 1200);
    }
  }

  function drop(i) {
    const b = controls.buttons[i];
    run.drop(b.does, b.value);
    dropped.add(i);
    say(`${b.label}! `, dropped.size === 1 ? "Watch it roll. Now drop a different one." : "Different things roll, bounce and slide differently.");
    check();
  }

  // Knobs change the world live. Gravity and wind act at once; the rest on the next drop.
  const settle = controls.knobs.map(() => ({ timer: null, from: null }));
  function knob(i, v) {
    const s = settle[i];
    if (s.from === null) s.from = bench.knobs[i];
    bench.knobs[i] = v;
    const set = knobSettings(controls.knobs, bench.knobs);
    run.setSettings(set);
    clearTimeout(s.timer);
    s.timer = setTimeout(() => {
      if (v !== s.from) {
        const k = controls.knobs[i];
        say(`${k.label}: `, v > s.from ? k.up : k.down);
        turned = true;
        ctx.saveMade({ knobs: bench.knobs });
        check();
      }
      s.from = null;
    }, 280);
  }

  const strip = controlStrip({
    controls: { ...controls, joystick: { ...controls.joystick, label: "Joystick" } },
    buttonArt: (b) => b.value,
    onKnob: knob,
    onButton: drop,
    onIgnite: () => (ctx.isDone() ? ctx.next() : say("First, ", "drop two different things and turn a knob!")),
    onStick: () => {},
  });
  [...bench.knobs].forEach((v, i) => strip.setKnob(i, v));
  settle.forEach((s) => { clearTimeout(s.timer); s.from = null; });

  let raf = 0, last = performance.now(), acc = 0;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    acc += Math.min(100, now - last); last = now;
    while (acc >= 1000 / 60) { acc -= 1000 / 60; run.tick(); }
  };
  raf = requestAnimationFrame(loop);

  let view = null;
  const state = () => ({ run, stageColor: STAGES[content.stage], toolbox: [], asset: topic.asset, outlineCentre: topic.centre, assetUnit: topic.unit, showGrid: false });
  queueMicrotask(() => requestAnimationFrame(() => (view = createCanvas(box, state))));

  const el = h("div", { class: "step step--build-tune board-build" }, h("div", { class: "build-row" }, stage, side), strip.el);
  return {
    el,
    cleanup() {
      cancelAnimationFrame(raf);
      settle.forEach((s) => clearTimeout(s.timer));
      strip.cleanup();
      view?.remove();
      run.stop();
    },
  };
}
