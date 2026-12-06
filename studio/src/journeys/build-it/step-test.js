// Build It, step 3 "Test it": Ignite runs the test (Matter.js). Then "what if?": pick a
// part to take away, guess what will happen, and watch. The physics shows what that part
// really does. A star for each right guess. Done after 2 what-ifs.
import { h } from "../../lib/dom.js";
import { sfx } from "../../lib/sfx.js";
import { controlStrip } from "../../ui/controls.js";
import { STAGES } from "../../../../shared/build-it/menu.js";
import { builtMachine, buildPose } from "../../../../shared/build-it/normalize.js";
import { createTest } from "../../../../shared/build-it/test-sim.js";
import { mulberry32 } from "../../../../shared/build-it/seed.js";
import { outline } from "../../../../shared/assets/geometry.js";
import { liveCanvas, drawTest } from "./draw.js";
import { partsPanel } from "./parts-panel.js";

const WHAT_IFS = 2;

export function stepTest(ctx, made) {
  const { spark } = ctx;
  const { content, controls } = spark;
  const parts = content.parts;
  const jobs = parts.slice(1).map((p) => p.job);
  const tried = new Set(made.tried);
  let goal = `Test your ${content.thing}!`;
  let after = "Now take a part away and guess what happens.";
  ctx.stepsReady.then((steps) => { goal = steps.test.goal; after = steps.test.after; if (mode === "ready" && !ran) intro(); });

  let mode = "ready";      // ready | running | guess
  let ran = tried.size > 0;
  let removed = null;      // the part index taken away in this test
  let guessRight = false;
  let test = null, machine = null, extra = 0;

  const caption = h("p", { class: "caption", "aria-live": "polite" });
  const guessBox = h("div", { class: "guess", hidden: true, role: "group", "aria-label": "Your guess" });
  const say = (lead, rest) => caption.replaceChildren(h("b", {}, lead), rest);
  const box = h("div", { class: "build-box", role: "img", "aria-label": `A test for your ${content.thing}.` });
  const stage = h("div", { class: "stage build-stage" }, box, caption, guessBox);
  const stars = h("p", { class: "run-bar", "aria-live": "polite" });
  const panel = partsPanel(spark, {
    title: "WHAT IF?",
    onPick: (i) => pickPart(i),
    status: (i) => (i === 0 ? "" : tried.has(parts[i].job) ? "✓ Tried" : ran ? "Take away" : ""),
  });
  panel.el.append(stars);

  function paint() {
    panel.paint({ disabled: (i) => i === 0 || !ran || mode !== "ready", selected: removed });
    stars.textContent = `What ifs: ${tried.size} of ${WHAT_IFS}. Right guesses: ${"★".repeat(made.stars)}${"☆".repeat(Math.max(0, WHAT_IFS - made.stars))}`;
  }

  function intro() { say(`${goal} `, `Press Ignite to test it.`); }

  function setup(without = null) {
    test?.stop();
    const job = without === null ? null : parts[without].job;
    machine = builtMachine(spark, made, { without: job });
    const hull = outline(builtMachine(spark, made), buildPose(made), 100);
    test = createTest({ action: content.action, jobs, removed: job, hull, seed: 7 });
    extra = 0;
  }

  function run(without = null) {
    setup(without);
    removed = without;
    mode = "running";
    sfx.whoosh();
    say(without === null ? "Testing… " : `Without the ${parts[without].label}… `, "watch!");
    paint();
  }

  function finished() {
    const r = test.result;
    mode = "ready";
    if (removed === null) {
      ran = true;
      if (r.ok) { sfx.ding(); say(`${r.text} `, tried.size >= WHAT_IFS ? content.reveal.after : after); }
      else say(`${r.text} `, "Press Ignite to try again.");
    } else {
      const p = parts[removed];
      tried.add(p.job);
      if (guessRight) { made.stars = Math.min(3, made.stars + 1); sfx.ding(); }
      say(`Without the ${p.label}: `, `${r.text} ${guessRight ? "You guessed right! ★" : `What really happens: ${p.without}`}`);
      made.tried = [...tried];
      removed = null;
      if (tried.size >= WHAT_IFS && !ctx.isDone()) {
        setTimeout(() => { say("You found out what the parts do! ", "Press Ignite to test the whole build again, or save it."); ctx.done(); }, 4200);
      }
    }
    ctx.saveMade(made);
    paint();
  }

  function pickPart(i) {
    if (i === 0 || !ran || mode !== "ready") return;
    removed = i;
    mode = "guess";
    const options = parts.slice(1).map((p, k) => ({ text: p.without, right: k + 1 === i }));
    const r = mulberry32(i * 31 + tried.size);
    options.sort(() => r() - 0.5);
    guessBox.replaceChildren(
      h("p", { class: "guess-q" }, `What will happen without the ${parts[i].label}?`),
      h("div", { class: "guess-row" }, options.map((o) => h("button", { type: "button", class: "btn guess-btn", onclick: () => { guessRight = o.right; guessBox.hidden = true; run(i); } }, o.text))),
    );
    guessBox.hidden = false;
    say(`Take away the ${parts[i].label}. `, "First, guess what will happen!");
    paint();
    guessBox.querySelector("button")?.focus();
  }

  setup();
  intro();
  paint();

  // The test runs at a steady 60 steps a second.
  let raf = 0, last = performance.now(), acc = 0;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    acc += Math.min(100, now - last); last = now;
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      if (mode !== "running") continue;
      test.tick();
      if (test.state === "done" && ++extra === 50) finished();
    }
  };
  raf = requestAnimationFrame(loop);

  const view = liveCanvas(box, (g, w, hgt) => drawTest(g, w, hgt, test, machine, made, { goal: content.action === "erupt" || content.action === "carry" ? "" : "Stop here", stageColor: STAGES[content.stage] }));

  const strip = controlStrip({
    controls,
    buttonArt: () => "#FFF6E9",
    onKnob: () => {},
    onButton: (i) => pickPart(i),
    onIgnite: () => { if (mode === "ready") run(null); },
    onStick: () => {},
  });
  strip.setKnob(0, made.tall); strip.setKnob(1, made.wide);
  strip.el.querySelectorAll(".knob input").forEach((input) => (input.disabled = true));

  const el = h("div", { class: "step step--build-test board-build" }, h("div", { class: "build-row" }, stage, panel.el), strip.el);
  return { el, cleanup() { cancelAnimationFrame(raf); view.remove(); strip.cleanup(); test?.stop(); } };
}
