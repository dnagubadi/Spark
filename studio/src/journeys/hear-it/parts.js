// Hear It: pieces every step shares: the pedal chain row, the "turn on sound"
// button, and the knob wording.
import { h } from "../../lib/dom.js";

export const word = (k, v) => (v < 34 ? k.low : v > 66 ? k.high : "In between");

// The caption for a knob turn. pitch and loud lead with the wave lesson.
export function knobSentence(k, up) {
  if (k.does === "pitch") return `${up ? "Higher! The wave squeezes tighter." : "Lower! The wave stretches out."} ${up ? k.up : k.down}`;
  if (k.does === "loud") return `${up ? "Louder! The wave gets taller." : "Softer! The wave gets shorter."} ${up ? k.up : k.down}`;
  return up ? k.up : k.down;
}

// pads -> Pedal 1 -> Pedal 2 -> Pedal 3 -> speakers, with a Pedals off / on switch.
export function pedalRow(spark, audio, { compact = false } = {}) {
  const cards = spark.controls.knobs.map((k, i) => {
    const val = h("span", { class: "pedal-val" });
    const card = h("div", { class: "pedal" }, h("span", { class: "eyebrow" }, `Pedal ${i + 1}`), h("b", {}, k.label), val);
    return { card, val, k };
  });
  const paint = () => cards.forEach(({ val, k }, i) => (val.textContent = `${word(k, audio.knobs[i])} · ${audio.knobs[i]}`));
  const off = h("button", { type: "button", "aria-pressed": "false", onclick: () => setBypass(true) }, "Pedals off");
  const on = h("button", { type: "button", "aria-pressed": "true", onclick: () => setBypass(false) }, "Pedals on");
  function setBypass(b) {
    audio.bypass = b;
    audio.sound?.setBypass(b);
    off.setAttribute("aria-pressed", String(b));
    on.setAttribute("aria-pressed", String(!b));
  }
  const chain = [h("span", { class: "pedal-end" }, "Pads")];
  cards.forEach(({ card }) => chain.push(h("span", { class: "pedal-arrow", "aria-hidden": "true" }, "→"), card));
  chain.push(h("span", { class: "pedal-arrow", "aria-hidden": "true" }, "→"), h("span", { class: "pedal-end" }, "🔊 Out"));
  const el = h("div", { class: `pedal-row${compact ? " pedal-row--compact" : ""}`, role: "group", "aria-label": "Pedal chain, in order" },
    h("div", { class: "pedal-chain" }, chain),
    h("div", { class: "compare compare--inline", role: "group", "aria-label": "Pedals" }, off, on),
  );
  paint();
  return { el, paint };
}

// Browsers only allow sound after a tap or key press. If it's still off, show one
// big button over the stage.
export function soundGate(stage, audio) {
  const btn = h("button", { type: "button", class: "btn btn--primary sound-gate", hidden: true }, "Tap to turn on sound");
  btn.addEventListener("click", async () => {
    await audio.start();
    check();
  });
  const check = () => (btn.hidden = audio.running());
  stage.append(btn);
  const t = setInterval(check, 800);
  setTimeout(check, 300);
  return () => clearInterval(t);
}
