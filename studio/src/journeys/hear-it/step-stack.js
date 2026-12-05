// Hear It, step 2 "Stack it": a 3-lane, 16-step loop. The joystick drives the
// cursor around the grid (left/right = step, up/down = lane); buttons 1 to 4 drop
// that pad at the cursor. Lane 1 starts with the AI's beat. The first hit in each
// lane shows a fact. Done when lanes 2 and 3 have sounds in them.
import { h } from "../../lib/dom.js";
import { controlStrip } from "../../ui/controls.js";
import { STEPS, LANES } from "../../../../shared/hear-it/menu.js";
import { topicArt, PAD_COLORS, PAD_GLYPHS } from "./scene.js";
import { pedalRow, soundGate, knobSentence } from "./parts.js";

export function stepStack(ctx, audio) {
  const { spark } = ctx;
  const { content, controls } = spark;
  const lanes = audio.lanes;
  const cursor = { lane: 1, step: 0 };
  let lastPad = 0;
  let playhead = -1;
  const factShown = [lanes[0].some((v) => v >= 0), false, false];
  let facts = null;
  ctx.stepsReady.then((st) => (facts = st.stack));

  const pedals = pedalRow(spark, audio, { compact: true });
  const caption = h("p", { class: "caption", "aria-live": "polite" }, h("b", {}, "Stack it! "), "Move with the joystick, drop sounds with the buttons.");
  const say = (lead, rest) => caption.replaceChildren(h("b", {}, lead), rest);
  ctx.stepsReady.then((st) => say("Stack it! ", st.stack.say));

  const padName = (v) => (v >= 0 ? controls.buttons[v].label : "quiet");
  const cells = lanes.map((lane, li) =>
    lane.map((_, si) => h("button", {
      type: "button", class: "cell", tabindex: "-1",
      onclick: () => { moveTo(li, si); tap(); },
    })),
  );
  function paintCell(li, si) {
    const v = lanes[li][si];
    const c = cells[li][si];
    c.textContent = v >= 0 ? PAD_GLYPHS[v] : "";
    c.style.setProperty("--pad", v >= 0 ? PAD_COLORS[v] : "transparent");
    c.classList.toggle("is-on", v >= 0);
    c.classList.toggle("is-cursor", li === cursor.lane && si === cursor.step);
    c.classList.toggle("is-playing", si === playhead);
    c.setAttribute("aria-label", `Lane ${li + 1}, step ${si + 1}, ${padName(v)}`);
    c.tabIndex = li === cursor.lane && si === cursor.step ? 0 : -1;
  }
  const paintAll = () => lanes.forEach((l, li) => l.forEach((_, si) => paintCell(li, si)));
  const laneLabels = lanes.map((_, li) => h("span", { class: "lane-label" }, `Lane ${li + 1}`));
  const grid = h("div", { class: "stack-grid", role: "grid", "aria-label": "Your song: 3 lanes of 16 steps" },
    lanes.map((_, li) => h("div", { class: "stack-lane", role: "row" }, laneLabels[li], h("div", { class: "lane-cells" }, cells[li]),
      h("button", { type: "button", class: "btn btn--small", onclick: () => clearLane(li) }, "Clear"))),
  );
  grid.addEventListener("keydown", (e) => {
    const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
    if (!d) return;
    e.preventDefault();
    moveBy(d[0], d[1]);
    cells[cursor.lane][cursor.step].focus();
  });

  function paintLanes() {
    laneLabels.forEach((l, li) => {
      l.textContent = `${li === cursor.lane ? "▶ " : ""}Lane ${li + 1}`;
      l.classList.toggle("is-focus", li === cursor.lane);
    });
  }
  function moveTo(lane, step) {
    const old = { ...cursor };
    cursor.lane = Math.max(0, Math.min(LANES - 1, lane));
    cursor.step = (step + STEPS) % STEPS;
    paintCell(old.lane, old.step);
    paintCell(cursor.lane, cursor.step);
    paintLanes();
  }
  const moveBy = (dl, ds) => moveTo(cursor.lane + dl, cursor.step + ds);

  function changed(li) {
    audio.sound?.setLanes(lanes);
    ctx.saveMade({ lanes, knobs: audio.knobs });
    if (!factShown[li] && lanes[li].some((v) => v >= 0)) {
      factShown[li] = true;
      const f = facts?.facts?.[li];
      if (f) say(`${f.label}: `, f.text);
    }
    const n = (i) => lanes[i].filter((v) => v >= 0).length;
    if (!ctx.isDone() && ((n(1) >= 2 && n(2) >= 2) || n(1) >= 4)) {
      setTimeout(() => {
        say("That's a song! ", "Press Ignite for the last step.");
        ctx.done();
      }, 1200);
    }
  }

  function place(pad) {
    lastPad = pad;
    audio.sound?.play(pad);
    const cur = lanes[cursor.lane][cursor.step];
    lanes[cursor.lane][cursor.step] = cur === pad ? -1 : pad;
    paintCell(cursor.lane, cursor.step);
    if (cur !== pad) say("", `You added ${controls.buttons[pad].label} to lane ${cursor.lane + 1}.`);
    changed(cursor.lane);
    start();
  }
  // Tap a cell: quiet -> the last pad -> quiet.
  function tap() {
    const cur = lanes[cursor.lane][cursor.step];
    if (cur >= 0) {
      lanes[cursor.lane][cursor.step] = -1;
      paintCell(cursor.lane, cursor.step);
      changed(cursor.lane);
    } else place(lastPad);
  }
  function clearLane(li) {
    lanes[li] = lanes[li].map(() => -1);
    lanes[li].forEach((_, si) => paintCell(li, si));
    changed(li);
  }

  async function start() {
    const sound = await audio.ready;
    if (!sound || sound.looping) return;
    sound.startLoop();
  }

  // The joystick: one move per push (a held stick repeats every 220ms).
  let lastStick = 0;
  function stick(x, y) {
    const now = performance.now();
    if (now - lastStick < 220) return;
    lastStick = now;
    if (Math.abs(x) >= Math.abs(y) && Math.abs(x) > 0.4) moveBy(0, Math.sign(x));
    else if (Math.abs(y) > 0.4) moveBy(Math.sign(y), 0);
  }

  const settle = controls.knobs.map(() => ({ timer: null, from: null }));
  function turn(i, v) {
    const s = settle[i];
    if (s.from === null) s.from = audio.knobs[i];
    audio.knobs[i] = v;
    audio.sound?.setKnob(i, v);
    pedals.paint();
    clearTimeout(s.timer);
    s.timer = setTimeout(() => {
      if (v !== s.from) say(`${controls.knobs[i].label}: `, knobSentence(controls.knobs[i], v > s.from));
      s.from = null;
    }, 280);
  }

  const strip = controlStrip({
    controls: { ...controls, joystick: { ...controls.joystick, label: controls.joystick.label || "Move around" } },
    buttonArt: (_, i) => PAD_COLORS[i],
    onKnob: turn,
    onButton: place,
    onIgnite: () => (ctx.isDone() ? ctx.next() : say("Keep going! ", "Add sounds to lanes 2 and 3.")),
    onStick: stick,
  });
  [...audio.knobs].forEach((v, i) => strip.setKnob(i, v));
  settle.forEach((s) => { clearTimeout(s.timer); s.from = null; });

  let offStep = null;
  audio.ready.then((sound) => {
    if (!sound) return;
    offStep = sound.onStep((step) => {
      const old = playhead;
      playhead = step;
      if (old >= 0) for (let li = 0; li < LANES; li++) paintCell(li, old);
      for (let li = 0; li < LANES; li++) paintCell(li, step);
      if (artImg && audio.lanes.some((lane) => art.artPads.includes(lane[step]))) {
        artImg.classList.remove("is-hop");
        void artImg.offsetWidth;
        artImg.classList.add("is-hop");
      }
    });
    start();
  });

  const art = topicArt(spark);
  const artImg = art.art ? h("img", { class: "stack-art", src: art.art, alt: "" }) : null;
  const stage = h("div", { class: "stage stage--grid" }, artImg, grid, caption);
  const stopGate = soundGate(stage, audio);
  paintAll();
  paintLanes();

  const el = h("div", { class: "step step--hear-stack board-hear" }, pedals.el, stage, strip.el);
  return {
    el,
    cleanup() {
      stopGate();
      offStep?.();
      audio.sound?.stopLoop();
      strip.cleanup();
      settle.forEach((s) => clearTimeout(s.timer));
    },
  };
}
