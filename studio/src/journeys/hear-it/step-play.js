// Hear It, step 1 "Play it": tap 4 sound pads and watch each one's wave.
// The 3 knobs are pedals (chained in order). The Spark-Plug works like a keyboard
// of dials. Done after 2 different pads and a knob turn; then Ignite goes on.
import { h } from "../../lib/dom.js";
import { controlStrip } from "../../ui/controls.js";
import { STAGES } from "../../../../shared/hear-it/menu.js";
import { createWaveScene, topicArt, PAD_COLORS, PAD_GLYPHS } from "./scene.js";
import { pedalRow, soundGate, knobSentence } from "./parts.js";

export function stepPlay(ctx, audio) {
  const { spark } = ctx;
  const { content, controls } = spark;
  const art = topicArt(spark);
  const played = new Set();
  let turned = false;
  let color = PAD_COLORS[0];
  let frozen = false;

  const pedals = pedalRow(spark, audio);
  const caption = h("p", { class: "caption", "aria-live": "polite" }, h("b", {}, "Try this: "), content.tryThis);
  const say = (lead, rest) => caption.replaceChildren(h("b", {}, lead), rest);
  const slow = h("button", { type: "button", class: "btn slow-btn", "aria-pressed": "false" }, "Freeze the wave");
  slow.addEventListener("click", () => {
    frozen = !frozen;
    slow.setAttribute("aria-pressed", String(frozen));
    slow.textContent = frozen ? "Let it move" : "Freeze the wave";
  });
  const canvasBox = h("div", { class: "stage-canvas", role: "img", "aria-label": "The sound's wave" });
  const stage = h("div", { class: "stage stage--wide", style: { "--stage-bg": STAGES[content.stage] } }, canvasBox, slow, caption);
  const stopGate = soundGate(stage, audio);

  function check() {
    if (!ctx.isDone() && played.size >= 2 && turned) {
      setTimeout(() => {
        say("Nice! ", "Press Ignite to stack your sounds into a song.");
        ctx.done();
      }, 1400);
    }
  }

  function pad(i) {
    audio.sound?.play(i);
    color = PAD_COLORS[i];
    padBtns[i].classList.add("is-hit");
    setTimeout(() => padBtns[i].classList.remove("is-hit"), 160);
    played.add(i);
    const b = controls.buttons[i];
    say(`${b.label}! `, played.size === 1 ? "Look at its wave. Now try another pad." : "Every sound has its own wave shape.");
    check();
  }

  const padBtns = controls.buttons.map((b, i) =>
    h("button", { type: "button", class: "sound-pad", style: { "--pad": PAD_COLORS[i] }, onclick: () => pad(i) },
      b.does === "voice" && art.art
        ? h("img", { class: "sound-pad__art", src: art.art, alt: "" })
        : h("span", { class: "sound-pad__glyph", "aria-hidden": "true" }, PAD_GLYPHS[i]),
      h("span", {}, b.label),
    ),
  );

  const settle = controls.knobs.map(() => ({ timer: null, from: null }));
  function turn(i, v) {
    const s = settle[i];
    if (s.from === null) s.from = audio.knobs[i];
    audio.knobs[i] = v;
    audio.sound?.setKnob(i, v);
    pedals.paint();
    clearTimeout(s.timer);
    s.timer = setTimeout(() => {
      if (v !== s.from) {
        say(`${controls.knobs[i].label}: `, knobSentence(controls.knobs[i], v > s.from));
        turned = true;
        ctx.saveMade({ knobs: audio.knobs, lanes: audio.lanes });
        check();
      }
      s.from = null;
    }, 280);
  }

  const strip = controlStrip({
    controls,
    buttonArt: (_, i) => PAD_COLORS[i] || "#FFD23F",
    onKnob: turn,
    onButton: pad,
    onIgnite: () => (ctx.isDone() ? ctx.next() : say("First, ", "tap two pads and turn a knob!")),
    onStick: () => {},
  });
  // Show the knobs where the kid left them.
  const restoring = [...audio.knobs];
  restoring.forEach((v, i) => strip.setKnob(i, v));
  settle.forEach((s) => { clearTimeout(s.timer); s.from = null; });

  const state = () => ({
    stageColor: STAGES[content.stage],
    ...art,
    level: audio.sound?.level() ?? 0,
    hits: audio.sound?.hits,
    visual: content.visual,
    wave: audio.sound?.waveform(),
    color,
    frozen,
  });

  const el = h("div", { class: "step step--hear-play board-hear" },
    pedals.el,
    stage,
    h("div", { class: "sound-pads", role: "group", "aria-label": content.panelTitle }, padBtns),
    strip.el,
  );
  let scene = null;
  queueMicrotask(() => requestAnimationFrame(() => (scene = createWaveScene(canvasBox, state))));
  return {
    el,
    cleanup() {
      stopGate();
      strip.cleanup();
      scene?.remove();
      settle.forEach((s) => clearTimeout(s.timer));
    },
  };
}
