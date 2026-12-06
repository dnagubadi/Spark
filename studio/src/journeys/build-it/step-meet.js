// Build It, step 1 "Meet the parts": the whole thing on a blueprint. Tap a part (or
// press its button) and the others fade while the caption says what it really does.
// Done when all 4 parts have been met.
import { h } from "../../lib/dom.js";
import { sfx } from "../../lib/sfx.js";
import { controlStrip } from "../../ui/controls.js";
import { STAGES } from "../../../../shared/build-it/menu.js";
import { liveCanvas, blueprint, drawMachine } from "./draw.js";
import { partsPanel, jobName } from "./parts-panel.js";

export function stepMeet(ctx, made) {
  const { spark } = ctx;
  const { content, controls } = spark;
  const parts = content.parts;
  const met = new Set(made.met);
  let selected = null;

  const caption = h("p", { class: "caption", "aria-live": "polite" }, h("b", {}, "Meet the parts: "), `A ${content.thing} has 4 main parts. ${content.tryThis}`);
  const say = (lead, rest) => caption.replaceChildren(h("b", {}, lead), rest);
  const box = h("div", { class: "build-box", role: "img", "aria-label": `A blueprint of a ${content.thing} with its 4 main parts: ${parts.map((p) => p.label).join(", ")}.` });
  const stage = h("div", { class: "stage build-stage" }, box, caption);
  const panel = partsPanel(spark, { title: content.panelTitle, onPick: (i) => pick(i), status: (i) => (met.has(i) ? "✓ Met" : "") });

  function pick(i) {
    selected = i;
    met.add(i);
    sfx.pop();
    const p = parts[i];
    say(`${i + 1}. ${p.label} (${jobName(p.job, spark.content.action).toLowerCase()}): `, p.does);
    panel.paint({ selected });
    made.met = [...met].sort();
    ctx.saveMade(made);
    if (met.size === 4 && !ctx.isDone()) {
      setTimeout(() => { say("You know all 4 parts! ", "Press Ignite to build one yourself."); ctx.done(); }, 2600);
    }
  }
  panel.paint({});
  if (met.size === 4) ctx.done();

  const view = liveCanvas(box, (g, w, hgt) => {
    blueprint(g, w, hgt, STAGES[content.stage]);
    drawMachine(g, spark, made, w, hgt, { focus: selected });
  });

  const strip = controlStrip({
    controls,
    buttonArt: () => "#FFF6E9",
    onKnob: () => {},
    onButton: (i) => pick(i),
    onIgnite: () => (ctx.isDone() ? ctx.next() : say("First, ", `meet all 4 parts. ${4 - met.size} to go!`)),
    onStick: (x) => { const next = selected === null ? 0 : (selected + (x > 0 ? 1 : 3)) % 4; pick(next); },
  });
  strip.el.querySelectorAll(".knob input").forEach((input) => (input.disabled = true));

  const el = h("div", { class: "step step--build-meet board-build" }, h("div", { class: "build-row" }, stage, panel.el), strip.el);
  return { el, cleanup() { view.remove(); strip.cleanup(); } };
}
