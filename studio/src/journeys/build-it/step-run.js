// Build It, step 3 "Run it": three tricky levels, each with a twist (Moon gravity,
// ice, only 3 pieces, bounce on a spring, ring the bell). A star for each one;
// "Skip" shows after 3 misses so nobody gets stuck. Then Ignite runs the show.
import { h } from "../../lib/dom.js";
import { controlStrip } from "../../ui/controls.js";
import { STAGES, TWISTS } from "../../../../shared/build-it/menu.js";
import { LEVELS } from "../../../../shared/build-it/levels.js";
import { knobSettings } from "../../../../shared/build-it/world.js";
import { PIECE_COLORS } from "./draw.js";
import { workbench } from "./bench.js";
import { buildControls } from "./step-build.js";

const TWIST_SAY = {
  none: "",
  moon: "Moon gravity: everything falls slowly.",
  slippery: "Everything is icy!",
  "few-pieces": "Only 3 pieces this time.",
  "must-bounce": "Your thing must bounce on a spring on the way.",
  "ring-bell": "Ring the 🔔 bell on the way to the goal.",
};

export function stepRun(ctx, bench) {
  const { spark } = ctx;
  const { content, controls } = spark;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const st = { rounds: [], i: 0, stars: spark.made?.stars || 0, misses: 0, finished: false, showing: false };

  const caption = h("p", { class: "caption", "aria-live": "polite" }, h("b", {}, "Run it! "), "Getting your levels ready…");
  const say = (lead, rest) => caption.replaceChildren(h("b", {}, lead), rest);
  const starsEl = h("p", { class: "step-count", "aria-live": "polite" });
  const twistEl = h("p", { class: "twist-tag" });
  const skip = h("button", { type: "button", class: "btn btn--small", hidden: true, onclick: () => nextRound(false) }, "Skip this one");
  const holder = h("div", { class: "build-row" });
  let wb = null;

  function paintStars() {
    starsEl.textContent = `${"★".repeat(st.stars)}${"☆".repeat(3 - st.stars)}`;
    starsEl.setAttribute("aria-label", `${st.stars} of 3 stars`);
  }
  const physics = () => knobSettings([controls.knobs[0]], [bench.extra]);

  const strip = controlStrip({
    controls: buildControls(spark, "Test it!"),
    buttonArt: (b) => PIECE_COLORS[b.does],
    onKnob: (i, v) => { if (i === 2) bench.extra = v; wb?.knob(i, v); },
    onButton: (i) => wb?.button(i),
    onIgnite: ignite,
    onStick: (x, y) => wb?.stick(x, y),
  });
  strip.setKnob(2, bench.extra);

  function loadRound() {
    wb?.cleanup();
    const r = st.rounds[st.i];
    st.misses = 0;
    skip.hidden = true;
    const level = LEVELS[r.level];
    twistEl.textContent = r.twist === "none" ? `Round ${st.i + 1} of 3` : `Round ${st.i + 1} of 3 · ${TWIST_SAY[r.twist]}`;
    wb = workbench({
      spark, level, twist: r.twist, maxPieces: r.twist === "few-pieces" ? 3 : 6, physics,
      stageColor: STAGES[content.stage], reduced,
      setStripKnob: (i, v) => strip.setKnob(i, v),
      say,
      onWin: () => {
        if (st.finished) { if (st.showing) say(content.reveal.title, ` ${content.reveal.after}`); return; }
        st.stars = Math.min(3, st.stars + 1);
        paintStars();
        ctx.saveMade({ stars: st.stars, build: wb.build });
        say("You did it! ", st.i < 2 ? "Here comes the next machine…" : "All three!");
        setTimeout(() => nextRound(true), 1600);
      },
      onMiss: () => {
        if (st.finished) return;
        st.misses++;
        if (st.misses >= 3) skip.hidden = false;
        say("Not yet! ", st.misses >= 3 ? "Change a piece and try again, or skip this one." : "Change a piece and test again.");
      },
    });
    holder.replaceChildren(h("div", { class: "stage build-stage", style: { "--stage-bg": STAGES[content.stage] } },
      wb.box, h("div", { class: "run-bar" }, twistEl, starsEl, skip), caption), wb.toolboxEl);
    say(`${r.say} `, TWIST_SAY[r.twist] || "Press a button to pick a piece.");
  }

  function nextRound() {
    if (st.i < 2) { st.i++; loadRound(); return; }
    st.finished = true;
    skip.hidden = true;
    twistEl.textContent = "The show";
    say(`${content.reveal.title} `, `${content.reveal.text} Press Ignite!`);
    ctx.done();
  }

  function ignite() {
    if (st.finished) {
      st.showing = true;
      wb.stopShow();
      const kind = reduced ? "blueprint" : controls.ignite.does;
      wb.show(kind, controls.buttons);
      say(`${content.reveal.title}! `, kind === "blueprint" ? "Here's the blueprint of your machine, with every piece labeled." : content.reveal.text);
      return;
    }
    if (wb?.test()) say("Testing! ", "Watch where it goes.");
    else say("Reset. ", "Change your machine, then test again.");
  }

  paintStars();
  ctx.stepsReady.then((steps) => {
    st.rounds = steps.run.rounds;
    loadRound();
  });

  const el = h("div", { class: "step step--build-run board-build" }, holder, strip.el);
  return { el, cleanup() { strip.cleanup(); wb?.cleanup(); } };
}
