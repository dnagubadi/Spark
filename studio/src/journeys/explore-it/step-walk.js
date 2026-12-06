// Explore It, step 2 "Walk it": walk your world and visit its 4 landmarks. Each one
// stamps the field journal and shows its fact. The journal's "Go to" buttons walk you
// there, so keyboard-only and switch users can finish too. Done when all 4 are stamped.
import { h } from "../../lib/dom.js";
import { sfx } from "../../lib/sfx.js";
import { controlStrip } from "../../ui/controls.js";
import { worldStage, stickHandler } from "./walk-common.js";
import { landmarkCanvas } from "./art.js";

export function stepWalk(ctx, bench) {
  const { spark } = ctx;
  const root = h("div", { class: "step step--explore-walk board-explore" }, h("p", { class: "caption" }, "Getting your world ready…"));
  let inner = null;
  let gone = false;

  ctx.stepsReady.then((steps) => {
    if (gone) return;
    inner = build(steps);
    root.replaceChildren(...inner.nodes);
  });

  function build(steps) {
    const { landmarks, creatures } = steps.walk;
    const visited = new Set(bench.visited);
    const ws = worldStage({
      spark, bench, steps, visited: [...visited],
      onVisit: (i) => visit(i),
      onCreature: (i) => ws.say(`${creatures[i].label}! `, creatures[i].text),
    });
    ws.say("Walk it: ", `Visit all 4 places on your ${spark.content.thing}. Use the arrows, the joystick, or tap the map.`);

    const stamps = landmarks.map((l, i) => {
      const status = h("span", { class: "journal-status" });
      const btn = h("button", { type: "button", class: "journal-item", onclick: () => goTo(i) },
        h("span", { class: "journal-stamp" }, landmarkCanvas(l.does, 48, i + 1)),
        h("span", { class: "journal-name" }, l.label), status);
      return { btn, status, li: h("li", {}, btn) };
    });
    const paintJournal = () => stamps.forEach((s, i) => {
      const done = visited.has(i);
      s.li.classList.toggle("is-done", done);
      s.status.textContent = done ? "✓ Visited" : "Go to";
      s.btn.setAttribute("aria-label", `${landmarks[i].label}: ${done ? "visited. Walk there again" : "not visited yet. Walk there"}`);
    });
    paintJournal();
    const side = h("aside", { class: "journal", "aria-label": "Field journal" },
      h("span", { class: "eyebrow" }, "FIELD JOURNAL"), h("ul", { class: "journal-list" }, stamps.map((s) => s.li)));

    function goTo(i) {
      const p = ws.world.spots[i];
      ws.scene.then((s) => s.goTo(p));
      ws.say("Walking ", `to ${landmarks[i].label}…`);
    }

    function visit(i) {
      if (visited.has(i)) return;
      visited.add(i);
      bench.visited = [...visited].sort();
      ws.scene.then((s) => s.markVisited(i));
      sfx.ding();
      ws.say(`${landmarks[i].label}: `, landmarks[i].text);
      paintJournal();
      ctx.saveMade(bench.made());
      if (visited.size === 4 && !ctx.isDone()) {
        setTimeout(() => {
          ws.say("Journal full! ", "Press Ignite to solve the clues.");
          ctx.done();
        }, 2400);
      }
    }

    const strip = controlStrip({
      controls: { ...spark.controls, joystick: spark.controls.joystick },
      buttonArt: () => "#FFF6E9",
      onKnob: () => {},
      onButton: (i) => goTo(i),
      onIgnite: () => (ctx.isDone() ? ctx.next() : ws.say("Keep exploring! ", `${4 - visited.size} more ${4 - visited.size === 1 ? "place" : "places"} to visit.`)),
      onStick: stickHandler(ws),
    });
    // In this step the 4 buttons take you to the 4 landmarks.
    strip.el.querySelectorAll(".plug-btn span").forEach((s, i) => (s.textContent = landmarks[i].label));
    bench.knobs.forEach((v, i) => strip.setKnob(i, v));
    strip.el.querySelectorAll(".knob input").forEach((input) => (input.disabled = true));
    if (visited.size === 4) ctx.done();

    return {
      nodes: [h("div", { class: "explore-row" }, ws.el, side), strip.el],
      cleanup() { strip.cleanup(); ws.cleanup(); },
    };
  }

  return {
    el: root,
    cleanup() { gone = true; inner?.cleanup(); },
  };
}
