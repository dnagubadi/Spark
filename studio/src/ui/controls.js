// The Spark-Plug controller strip: joystick, 3 knobs, 4 buttons and Ignite, laid
// out like the real controller. It is the ONLY place controls live on a Play
// screen (no side panels with the same controls), and it doubles as the legend
// for the physical Spark-Plug. Every control works with touch, mouse, keyboard
// and the Spark-Plug, so the controller is a bonus, never required.
//
// controlStrip({ controls, buttonArt, onKnob, onButton, onIgnite, onStick })
//   -> { el,
//        setKnob(i, value), setPressed(i, bool),
//        setFocus(id),        light the one control this beat is about:
//                             "knob1".."knob3", "button1".."button4", "buttons",
//                             "joystick", "ignite", or null for none
//        setIgnite(label, ready)  what Ignite says ("Next") and whether it pulses
//        cleanup() }
//
// What each card shows:
//   knob      1, 2 or 3 dots (like the marks on the real knobs), its name, a dial
//             and its two words. Tap a word to turn it a step that way (so
//             nothing needs dragging). Never "KNOB 1", never "In between".
//   button    a letter (A to D), a color cap and its label, wrapped, never cut off
//   joystick  the stick and its job
//   Ignite    the orange dome with its label under it (orange is never behind text)

import { h } from "../lib/dom.js";
import { onPlug } from "../lib/plug.js";
import { knobSVG, stickSVG, capSVG } from "./icons.js";

const LETTERS = ["A", "B", "C", "D"];
const STEP = 15; // how far tapping a knob's word turns it

// The words a screen reader hears for a knob's position.
export function knobWords(k, v) {
  return v < 34 ? k.low : v > 66 ? k.high : `between ${k.low} and ${k.high}`;
}

export function controlStrip({ controls, buttonArt = () => "#FFFFFF", onKnob, onButton, onIgnite, onStick }) {
  const knobs = controls.knobs.map((k, i) => {
    const input = h("input", {
      id: `knob-${i}`, type: "range", min: "0", max: "100", value: String(k.start),
      "aria-label": `${k.label}, knob ${i + 1}`, "aria-valuetext": "",
    });
    const face = h("div", { class: "knob", html: knobSVG() });
    face.append(input);
    const lowBtn = h("button", { type: "button", "aria-label": `${k.low}: turn ${k.label} down`, onclick: () => step(-STEP) }, k.low);
    const highBtn = h("button", { type: "button", "aria-label": `${k.high}: turn ${k.label} up`, onclick: () => step(STEP) }, k.high);
    const box = h("div", { class: "ctl ctl-knob", "data-ctl": `knob${i + 1}` },
      h("div", { class: "knob-top" },
        face,
        h("div", { class: "knob-id" },
          h("span", { class: "knob-dots", "aria-hidden": "true" }, Array.from({ length: i + 1 }, () => h("i"))),
          h("label", { class: "ctl-name", for: `knob-${i}` }, k.label),
        ),
      ),
      h("div", { class: "knob-words" }, lowBtn, highBtn),
    );
    const paint = (v) => {
      face.querySelector(".needle").setAttribute("transform", `rotate(${-135 + v * 2.7})`);
      face.querySelectorAll(".tick").forEach((t) => t.setAttribute("stroke", Number(t.dataset.i) * 10 <= v ? "#1B2A4A" : "#E3D3C3"));
      input.setAttribute("aria-valuetext", knobWords(k, v));
      lowBtn.classList.toggle("is-near", v < 34);
      highBtn.classList.toggle("is-near", v > 66);
    };
    function step(delta) {
      const v = Math.min(100, Math.max(0, +input.value + delta));
      input.value = String(v); paint(v); onKnob(i, v);
    }
    input.addEventListener("input", () => { paint(+input.value); onKnob(i, +input.value); });

    // Drag up/down or around the knob with a finger, like turning a real one.
    let drag = null;
    face.addEventListener("pointerdown", (e) => {
      drag = { y: e.clientY, x: e.clientX, v: +input.value };
      face.setPointerCapture(e.pointerId);
      input.focus();
      e.preventDefault();
    });
    face.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const v = Math.round(Math.min(100, Math.max(0, drag.v + (drag.y - e.clientY) * 0.6 + (e.clientX - drag.x) * 0.6)));
      if (v !== +input.value) { input.value = String(v); paint(v); onKnob(i, v); }
    });
    const end = () => (drag = null);
    face.addEventListener("pointerup", end);
    face.addEventListener("pointercancel", end);

    paint(k.start);
    return { box, input, paint };
  });

  // One <span> per button holds its label (journeys relabel it through that span).
  const buttons = controls.buttons.map((b, i) =>
    h("button", {
      class: "plug-btn", type: "button", "aria-pressed": "false", "data-ctl": `button${i + 1}`,
      html: `<b aria-hidden="true">${LETTERS[i]}</b>${capSVG(buttonArt(b, i))}<span></span>`,
      onclick: () => onButton(i),
    }),
  );
  buttons.forEach((btn, i) => (btn.querySelector("span").textContent = controls.buttons[i].label));

  // Joystick: drag left/right, or focus it and use the arrow keys.
  const stick = h("button", {
    class: "stick", type: "button", html: stickSVG(),
    "aria-label": `${controls.joystick.label}: joystick. Use the left and right arrow keys.`,
  });
  let stickDrag = null;
  const lean = (x) => stick.querySelector(".stick-top").setAttribute("transform", `rotate(${x * 18} 38 46)`);
  stick.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const x = e.key === "ArrowLeft" ? -1 : 1;
      lean(x); onStick(x, 0); e.preventDefault();
    }
  });
  stick.addEventListener("keyup", () => lean(0));
  stick.addEventListener("pointerdown", (e) => { stickDrag = e.clientX; stick.setPointerCapture(e.pointerId); });
  stick.addEventListener("pointermove", (e) => {
    if (stickDrag === null) return;
    const x = Math.max(-1, Math.min(1, (e.clientX - stickDrag) / 40));
    lean(x); onStick(x, 0);
  });
  const stickEnd = () => { stickDrag = null; lean(0); };
  stick.addEventListener("pointerup", stickEnd);
  stick.addEventListener("pointercancel", stickEnd);

  const igniteName = h("b", { class: "ctl-name" }, controls.ignite.label);
  const ignite = h("button", { class: "ignite", type: "button", "aria-label": `${controls.ignite.label}: Ignite`, onclick: () => onIgnite() });
  const stickBox = h("div", { class: "ctl ctl-stick", "data-ctl": "joystick" }, stick, h("b", { class: "ctl-name" }, controls.joystick.label));
  const buttonsBox = h("div", { class: "ctl ctl-buttons", "data-ctl": "buttons" }, h("div", { class: "plug-buttons" }, buttons));
  const igniteBox = h("div", { class: "ctl ignite-ctl", "data-ctl": "ignite" },
    h("div", { class: "ignite-stack" }, ignite, h("span", { class: "ignite-base", "aria-hidden": "true" })),
    igniteName,
  );

  const el = h("footer", { class: "strip", "aria-label": "Controls, on screen or on the Spark-Plug" },
    stickBox, knobs.map((k) => k.box), buttonsBox, igniteBox,
  );

  function setKnob(i, v) {
    const k = knobs[i];
    k.input.value = String(v);
    k.paint(v);
    onKnob(i, v);
  }

  // Light the one control the current beat is about. The rest stay usable.
  function setFocus(id) {
    el.classList.toggle("has-focus", Boolean(id));
    const boxId = id && /^button\d$/.test(id) ? "buttons" : id;
    el.querySelectorAll(".ctl").forEach((c) => c.classList.toggle("is-focus", c.dataset.ctl === boxId));
  }

  function setIgnite(label = controls.ignite.label, ready = false) {
    igniteName.textContent = label;
    ignite.setAttribute("aria-label", `${label}: Ignite`);
    igniteBox.classList.toggle("is-ready", ready);
  }

  const flash = (node) => { node.classList.add("is-down"); setTimeout(() => node.classList.remove("is-down"), 140); };

  // The physical Spark-Plug (or its keyboard stand-in).
  let stickRelease;
  const off = onPlug((e) => {
    if (e.type === "knob") setKnob(e.index, e.value);
    if (e.type === "nudge") setKnob(e.index, Math.min(100, Math.max(0, +knobs[e.index].input.value + e.delta)));
    if (e.type === "button") { flash(buttons[e.index]); onButton(e.index); }
    if (e.type === "ignite") { flash(ignite); onIgnite(); }
    if (e.type === "stick") {
      lean(e.x); onStick(e.x, e.y);
      clearTimeout(stickRelease); stickRelease = setTimeout(() => lean(0), 150);
    }
  });

  return {
    el,
    setKnob,
    setPressed: (i, on) => buttons[i].setAttribute("aria-pressed", String(on)),
    setFocus,
    setIgnite,
    cleanup: off,
  };
}
