// Explore It, step 3 "Find it": three clues, one at a time. The landmark clues are questions
// the kid answers with what Walk it taught; each answer shows its "why". Walking into the
// wrong place reminds them what that place taught, so a wrong guess still teaches. A line under the clue says
// warmer or colder as you walk; hidden spots sparkle when you're close. A star per clue
// solved without help; "Show me" appears after 60 seconds and draws the way.
// After clue 3, Ignite plays the finale (fly-over, a day passing, a postcard or a map).
import { h } from "../../lib/dom.js";
import { sfx } from "../../lib/sfx.js";
import { controlStrip } from "../../ui/controls.js";
import { findPath } from "../../../../shared/explore-it/world-gen.js";
import { findAsset } from "../../../../shared/assets/normalize.js";
import { toCanvas } from "../../assets/render.js";
import { worldStage, stickHandler } from "./walk-common.js";
import { paintMap } from "./step-shape.js";
import { landmarkCanvas } from "./art.js";

const HELP_AFTER = 60000;

export function stepFind(ctx, bench) {
  const { spark } = ctx;
  const root = h("div", { class: "step step--explore-find board-explore" }, h("p", { class: "caption" }, "Getting your clues ready…"));
  let inner = null;
  let gone = false;

  ctx.stepsReady.then((steps) => {
    if (gone) return;
    inner = build(steps);
    root.replaceChildren(...inner.nodes);
  });

  function build(steps) {
    const { landmarks } = steps.walk;
    const { clues } = steps.find;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ws = worldStage({ spark, bench, steps, visited: bench.visited, onTile: (p) => near(p), onVisit: (i) => wrongPlace(i) });
    const world = ws.world;
    const findThing = findAsset(spark.assets, "find");

    // Each "hidden" clue gets its own hidden spot, in order.
    let h_ = 0;
    const targets = clues.map((c) => (c.answer === "hidden" ? { hidden: h_++ } : { landmark: c.answer }));
    const spotOf = (t) => (t.hidden !== undefined ? world.hidden[t.hidden] : world.spots[t.landmark]);

    let index = 0;
    let stars = 0;
    let helped = false;
    let lastDist = null;
    let helpTimer = 0;
    let finished = false;
    let showing = false;

    const warm = h("p", { class: "warmth", "aria-live": "polite" });
    const showMe = h("button", { type: "button", class: "btn btn--small", hidden: true, onclick: () => help() }, "Show me");
    const clueItems = clues.map((c, i) => h("li", { class: "clue" }, h("span", { class: "journal-num", "aria-hidden": "true" }, String(i + 1)), h("span", { class: "journal-name" }, "?")));
    const starLine = h("p", { class: "run-bar", "aria-live": "polite" });
    const side = h("aside", { class: "journal", "aria-label": "Clues" },
      h("span", { class: "eyebrow" }, "CLUES"), h("ol", { class: "journal-list" }, clueItems), warm, showMe, starLine);

    function paint() {
      clueItems.forEach((li, i) => {
        li.classList.toggle("is-done", i < index);
        li.classList.toggle("is-current", i === index && !finished);
        li.querySelector(".journal-name").textContent = i <= index || finished ? clues[i].say : "Locked";
      });
      starLine.textContent = `Stars: ${"★".repeat(stars)}${"☆".repeat(3 - stars)} (${stars} of 3)`;
    }

    function startClue() {
      pausing = false;
      helped = false;
      lastDist = null;
      showMe.hidden = true;
      showMe.textContent = "Show me";
      clearTimeout(helpTimer);
      helpTimer = setTimeout(() => (showMe.hidden = false), HELP_AFTER);
      ws.say(`Clue ${index + 1}: `, clues[index].say);
      warm.textContent = "Walk around. I'll tell you if you're getting warmer.";
      ws.scene.then((s) => { s.clearPath(); s.setSparkle(true); });
      paint();
    }

    function near(p) {
      if (finished || pausing || index >= clues.length) return;
      const t = targets[index];
      const spot = spotOf(t);
      const d = Math.hypot(spot.x - p.x, spot.y - p.y);
      if (d <= 1.5) { solve(); return; }
      if (lastDist !== null && Math.abs(d - lastDist) >= 0.9) {
        warm.textContent = d < lastDist ? (d < 5 ? "Hot! Really close!" : "Warmer!") : "Colder…";
        lastDist = d;
      } else if (lastDist === null) lastDist = d;
    }

    // The scene calls onVisit every frame you stand at a landmark, so only say it once.
    let lastWrong = -1;
    let pausing = false; // between "Yes!" and the next clue
    function wrongPlace(i) {
      if (finished || pausing || index >= clues.length) return;
      const t = targets[index];
      if (t.landmark === i || lastWrong === i) return;
      lastWrong = i;
      ws.say(`Not here: this is ${landmarks[i].label}. `, `Here you learned: ${landmarks[i].text} Think about the clue again!`);
    }

    function solve() {
      const t = targets[index];
      // You're standing on the answer: don't call it the wrong place for the next clue.
      lastWrong = t.landmark ?? -1;
      pausing = true;
      if (!helped) stars++;
      sfx.ding();
      warm.textContent = "Right here!";
      if (t.hidden !== undefined) {
        ws.scene.then((s) => s.revealFind(t.hidden, toCanvas(findThing, 96)));
        ws.say(`You found a ${findThing?.name || spark.content.thing}! `, clues[index].why);
      } else {
        ws.say(`Yes, ${landmarks[t.landmark].label}! `, clues[index].why);
      }
      index++;
      bench.stars = stars;
      ctx.saveMade(bench.made());
      paint();
      if (index < clues.length) setTimeout(() => !gone && startClue(), 4200);
      else {
        finished = true;
        clearTimeout(helpTimer);
        showMe.hidden = true;
        ws.scene.then((s) => { s.clearPath(); s.setSparkle(false); });
        setTimeout(() => {
          if (gone) return;
          ws.say(`${spark.content.reveal.title}: `, `${spark.content.reveal.text} Press Ignite!`);
          warm.textContent = "";
          ctx.done();
        }, 4200);
      }
    }

    // First press draws the way; a second press walks you there (for switch and
    // keyboard-only explorers). Either way, no star for this clue.
    function help() {
      const spot = spotOf(targets[index]);
      if (helped) {
        ws.scene.then((s) => s.goTo(spot));
        warm.textContent = "Walking there…";
        return;
      }
      helped = true;
      ws.scene.then((s) => s.showPath(findPath(world, s.tile(), spot)));
      warm.textContent = "Follow the dots!";
      showMe.textContent = "Walk me there";
    }

    // The finale.
    async function finale() {
      if (showing) return;
      showing = true;
      const kind = reduced ? "postcard" : spark.controls.ignite.does;
      const s = await ws.scene;
      if (kind === "flyover") await s.flyover();
      if (kind === "timelapse") await s.timelapse();
      // Every finale ends on the card: your map, your stamps and what you learned.
      await overlay(kind === "unfold" ? "unfold" : "postcard");
      ws.say("", spark.content.reveal.after);
      showing = false;
    }

    function overlay(kind) {
      return new Promise((resolve) => {
        const map = h("canvas", { class: "postcard-map", role: "img", "aria-label": `A map of your whole ${spark.content.thing}` });
        paintMap(map, world, 10, { time: bench.time(), explorer: spark.content.explorer });
        const mctx = map.getContext("2d");
        world.spots.forEach((p, i) => mctx.drawImage(landmarkCanvas(landmarks[i].does, 64, i + 1), p.x * 10 - 22, p.y * 10 - 22, 44, 44));
        const close = h("button", { type: "button", class: "btn btn--primary", onclick: () => { card.remove(); resolve(); } }, "Back to my world");
        const card = h("div", { class: `postcard postcard--${kind}`, role: "dialog", "aria-label": spark.title },
          h("h2", { class: "postcard-title" }, spark.title),
          map,
          h("ul", { class: "postcard-stamps" }, landmarks.map((l, i) => h("li", {}, landmarkCanvas(l.does, 40, i + 1), h("span", {}, l.label)))),
          h("p", {}, `${"★".repeat(stars)}${"☆".repeat(3 - stars)}`),
          h("details", { class: "postcard-learned" },
            h("summary", {}, "What you learned"),
            h("ul", {}, [...spark.content.goals.map((g) => g.why), ...landmarks.map((l) => `${l.label}: ${l.text}`), clues[clues.length - 1].why].map((t) => h("li", {}, t)))),
          close);
        ws.el.querySelector(".explore-box").append(card);
        close.focus();
      });
    }

    const strip = controlStrip({
      controls: spark.controls,
      buttonArt: () => "#FFF6E9",
      onKnob: () => {},
      onButton: (i) => { const p = world.spots[i]; ws.scene.then((s) => s.goTo(p)); },
      onIgnite: () => (finished && ctx.isDone() ? finale() : ws.say("Not yet! ", "Solve all 3 clues first.")),
      onStick: stickHandler(ws),
    });
    strip.el.querySelectorAll(".plug-btn span").forEach((s, i) => (s.textContent = landmarks[i].label));
    bench.knobs.forEach((v, i) => strip.setKnob(i, v));
    strip.el.querySelectorAll(".knob input").forEach((input) => (input.disabled = true));

    startClue();
    return {
      nodes: [h("div", { class: "explore-row" }, ws.el, side), strip.el],
      cleanup() { clearTimeout(helpTimer); strip.cleanup(); ws.cleanup(); },
    };
  }

  return {
    el: root,
    cleanup() { gone = true; inner?.cleanup(); },
  };
}
