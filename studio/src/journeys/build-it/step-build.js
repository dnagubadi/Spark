// Build It, step 2 "Build it": an empty blueprint. Add the 4 parts in order, each with a
// guide line and why real ones have it. The knobs shape the body (tall, wide) and slide
// the part you just added. Done when all 4 parts are on.
import { h } from "../../lib/dom.js";
import { sfx } from "../../lib/sfx.js";
import { controlStrip } from "../../ui/controls.js";
import { STAGES } from "../../../../shared/build-it/menu.js";
import { liveCanvas, blueprint, drawMachine } from "./draw.js";
import { partsPanel } from "./parts-panel.js";

export function stepBuild(ctx, made) {
  const { spark } = ctx;
  const { content, controls } = spark;
  const parts = content.parts;
  let guides = parts.map((p, i) => ({ say: i === 0 ? `Start with the ${p.label.toLowerCase()}.` : `Now add the ${p.label.toLowerCase()}.`, why: p.does }));
  ctx.stepsReady.then((steps) => { guides = steps.build.guides; if (made.built < 4) prompt(); });

  const caption = h("p", { class: "caption", "aria-live": "polite" });
  const say = (lead, rest) => caption.replaceChildren(h("b", {}, lead), rest);
  const box = h("div", { class: "build-box", role: "img", "aria-label": `Your ${content.thing}, being built.` });
  const stage = h("div", { class: "stage build-stage" }, box, caption);
  const panel = partsPanel(spark, {
    title: "BUILD ORDER",
    onPick: (i) => add(i),
    status: (i) => (i < made.built ? "✓ On" : i === made.built ? "Add next" : ""),
  });
  const paint = () => {
    panel.paint({ hint: made.built < 4 ? made.built : null });
    box.setAttribute("aria-label", `Your ${content.thing}: ${made.built} of 4 parts on${made.built ? ` (${parts.slice(0, made.built).map((p) => p.label).join(", ")})` : ""}.`);
  };

  function prompt() {
    if (made.built >= 4) return;
    say(`Step ${made.built + 1} of 4: `, guides[made.built].say);
  }

  function add(i) {
    if (made.built >= 4) { say(`${parts[i].label}: `, parts[i].does); return; }
    if (i !== made.built) { say("Not yet! ", `${guides[made.built].say} It's part ${made.built + 1}.`); return; }
    made.built++;
    sfx.pop();
    say(`${parts[i].label} on! `, guides[i].why);
    paint();
    ctx.saveMade(made);
    if (made.built === 4 && !ctx.isDone()) {
      setTimeout(() => { say(`Your ${content.thing} is built! `, "Turn the knobs to shape it, then press Ignite to test it."); ctx.done(); }, 3200);
    } else setTimeout(() => made.built < 4 && prompt(), 3600);
  }

  // Knobs: tall, wide, and slide the newest part along the body.
  const settle = controls.knobs.map(() => ({ timer: null, from: null }));
  function knob(i, v) {
    const k = controls.knobs[i];
    const s = settle[i];
    if (k.does === "tall" || k.does === "wide") {
      if (s.from === null) s.from = made[k.does];
      made[k.does] = v;
    } else {
      const part = Math.max(0, made.built - 2); // the asset part index of the newest part
      if (made.built < 2) return;
      if (s.from === null) s.from = made.at[part];
      made.at[part] = v;
    }
    clearTimeout(s.timer);
    s.timer = setTimeout(() => {
      if (s.from !== null && v !== s.from) { say(`${k.label}: `, v > s.from ? k.up : k.down); ctx.saveMade(made); }
      s.from = null;
    }, 280);
  }

  const view = liveCanvas(box, (g, w, hgt) => {
    blueprint(g, w, hgt, STAGES[content.stage]);
    if (made.built === 0) {
      drawMachine(g, spark, made, w, hgt, { upTo: 0 });
    } else drawMachine(g, spark, made, w, hgt, { ghost: made.built < 4, upTo: made.built });
  });

  const strip = controlStrip({
    controls,
    buttonArt: () => "#FFF6E9",
    onKnob: knob,
    onButton: (i) => add(i),
    onIgnite: () => (ctx.isDone() ? ctx.next() : made.built < 4 ? add(made.built) : null),
    onStick: () => {},
  });
  strip.setKnob(0, made.tall); strip.setKnob(1, made.wide); strip.setKnob(2, made.at[Math.max(0, made.built - 2)]);
  settle.forEach((s) => { clearTimeout(s.timer); s.from = null; });

  paint();
  if (made.built >= 4) { say("All 4 parts are on! ", "Turn the knobs to shape it, then press Ignite to test it."); ctx.done(); } else prompt();

  const el = h("div", { class: "step step--build-build board-build" }, h("div", { class: "build-row" }, stage, panel.el), strip.el);
  return { el, cleanup() { view.remove(); strip.cleanup(); settle.forEach((s) => clearTimeout(s.timer)); } };
}
