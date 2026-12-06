// Build It, step 2 "Build it": place pieces to get your thing into the goal.
// Buttons pick toolbox pieces, the joystick moves them, knob 1 turns and knob 2
// lengthens; Ignite tests the machine. Done when the thing lands in the goal once.
import { h } from "../../lib/dom.js";
import { controlStrip } from "../../ui/controls.js";
import { STAGES } from "../../../../shared/build-it/menu.js";
import { LEVELS } from "../../../../shared/build-it/levels.js";
import { knobSettings } from "../../../../shared/build-it/world.js";
import { PIECE_COLORS } from "./draw.js";
import { workbench } from "./bench.js";

// The strip in steps 2 and 3: knobs 1 and 2 shape the piece, knob 3 is the Spark's
// first physics knob, buttons are the toolbox, Ignite tests.
export function buildControls(spark, igniteLabel = "Test it!") {
  const { controls, content } = spark;
  const k = controls.knobs[0];
  return {
    joystick: { label: "Move the piece", does: "cursor" },
    knobs: [
      { label: "Turn", does: "turn", low: "Up", high: "Down", start: 75 },
      { label: "Length", does: "length", low: "Short", high: "Long", start: 50 },
      { ...k, label: k.label },
    ],
    buttons: content.toolbox.map((t) => ({ label: t.label, does: t.does })),
    ignite: { label: igniteLabel, does: "test" },
  };
}

export function stepBuild(ctx, bench) {
  const { spark } = ctx;
  const { content, controls } = spark;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const caption = h("p", { class: "caption", "aria-live": "polite" }, h("b", {}, "Build it! "), "Getting your level ready…");
  const say = (lead, rest) => caption.replaceChildren(h("b", {}, lead), rest);
  const holder = h("div", { class: "build-row" });
  let wb = null;
  let misses = 0;
  let facts = [];
  let strip = null;

  const physics = () => knobSettings([controls.knobs[0]], [bench.extra]);

  const sc = buildControls(spark);
  strip = controlStrip({
    controls: sc,
    buttonArt: (b) => PIECE_COLORS[b.does],
    onKnob: (i, v) => {
      if (i === 2) bench.extra = v;
      wb?.knob(i, v);
    },
    onButton: (i) => wb?.button(i),
    onIgnite: () => {
      if (ctx.isDone() && !wb?.isTesting()) return ctx.next();
      if (wb?.test()) say("Testing! ", "Watch where it goes.");
      else say("Reset. ", "Change your machine, then press Ignite to test again.");
    },
    onStick: (x, y) => wb?.stick(x, y),
  });
  strip.setKnob(2, bench.extra);

  ctx.stepsReady.then((steps) => {
    const b = steps.build;
    facts = b.facts;
    const level = LEVELS[b.level];
    wb = workbench({
      spark, level, build: spark.made?.build || [], physics, stageColor: STAGES[content.stage], reduced,
      setStripKnob: (i, v) => strip.setKnob(i, v),
      say,
      onChange: (build) => ctx.saveMade({ build }),
      onTouch: (kind) => {
        const f = facts.find((x) => x.piece === kind);
        const t = content.toolbox.find((x) => x.does === kind);
        if (f) say(`${t?.label || kind}: `, f.text);
      },
      onWin: () => {
        say(`Into the ${content.goalLabel}! `, ctx.isDone() ? "It works again. Press Ignite for Run it." : "Your machine works. Press Ignite for the last step.");
        ctx.done();
      },
      onMiss: () => {
        misses++;
        if (misses >= 5) {
          say("Hint: ", "Try a ramp from the start toward the goal.");
          wb.toolboxEl.querySelector(".tool-card")?.classList.add("is-hint");
        } else say("So close! ", "Move a piece, then press Ignite to test again.");
      },
    });
    holder.replaceChildren(h("div", { class: "stage build-stage", style: { "--stage-bg": STAGES[content.stage] } }, wb.box, caption), wb.toolboxEl);
    say(`${b.say} `, "Press a button to pick a piece.");
  });

  const el = h("div", { class: "step step--build-build board-build" }, holder, strip.el);
  return {
    el,
    cleanup() { strip.cleanup(); wb?.cleanup(); },
  };
}
