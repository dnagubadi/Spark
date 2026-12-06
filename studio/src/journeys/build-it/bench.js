// Build It: the workbench that steps 2 and 3 share. A level on a 24 × 14 grid, the
// toolbox down the side, and the kid's machine. The AI never places anything here:
// every piece comes from the kid.
//
// workbench({ spark, level, twist, maxPieces, build, physics, onWin, onMiss, onTouch,
//             onChange, say }) -> { el, toolboxEl, strip handlers, cleanup(), … }
//
// Controls (every one also works by touch, mouse and keyboard):
//   Button N      pick toolbox piece N (a dashed ghost appears); press it again to put it down.
//                 With nothing picked, it picks up a placed piece of that kind under the cursor.
//   Joystick      moves the ghost (or the cursor) one cell at a time.
//   Knob 1 / 2    turn the ghost / make it longer or shorter.  Knob 3: the Spark's physics knob.
//   Ignite        Test it! drops your thing at the start. Press again to reset the run.
//   Grid (Tab to it): arrow keys move, Space puts down, [ ] turn, - + length, Delete cancels.

import { h } from "../../lib/dom.js";
import { sfx } from "../../lib/sfx.js";
import { GRID, ANGLES, SIZES } from "../../../../shared/build-it/menu.js";
import { pieceAllowed } from "../../../../shared/build-it/levels.js";
import { createRun } from "../../../../shared/build-it/world.js";
import { createCanvas, PIECE_COLORS } from "./draw.js";
import { topicShape } from "./topic.js";

const angleToKnob = (a) => Math.round(((a - ANGLES.min) / (ANGLES.max - ANGLES.min)) * 100);
const knobToAngle = (v) => Math.round((ANGLES.min + (v / 100) * (ANGLES.max - ANGLES.min)) / ANGLES.step) * ANGLES.step;
const sizeToKnob = (s) => Math.round(((s - SIZES.min) / (SIZES.max - SIZES.min)) * 100);
const knobToSize = (v) => Math.round(SIZES.min + (v / 100) * (SIZES.max - SIZES.min));

export function workbench({ spark, level, twist = "none", maxPieces = 6, build = [], physics, stageColor, reduced,
  onWin, onMiss, onTouch, onChange, say, setStripKnob }) {
  const { content } = spark;
  const toolbox = content.toolbox;
  const topic = topicShape(spark);
  const st = {
    build: build.map((p) => ({ ...p })),
    sel: null,
    cursor: { x: Math.min(GRID.cols - 1, level.start.x + 2), y: Math.min(GRID.rows - 1, level.start.y + 3) },
    testing: false,
    run: null,
    lastAngle: 30,
    lastSize: 4,
    slow: 1,
    trail: null,
    bursts: [],
    blueprint: false,
    labels: false,
    touched: new Set(),
  };

  function rebuild() {
    st.run?.stop();
    st.run = createRun({ level, toolbox, build: st.build, settings: physics(), twist, outline: "round" });
    st.testing = false;
    st.trail = null;
  }
  rebuild();

  // ----- toolbox column -----
  const cards = toolbox.map((t, i) => h("button", {
    type: "button", class: "tool-card", style: { "--piece": PIECE_COLORS[t.does] }, "aria-pressed": "false",
    onclick: () => button(i),
  }, h("span", { class: "tool-card__num", "aria-hidden": "true" }, String(i + 1)), h("span", { class: "tool-card__swatch", "aria-hidden": "true" }), h("b", {}, t.label)));
  const count = h("p", { class: "tool-count", "aria-live": "polite" });
  const tools = h("div", { class: "tool-edit", hidden: true },
    h("button", { type: "button", class: "btn btn--small", onclick: () => turn(-1), "aria-label": "Turn left" }, "↺ Turn"),
    h("button", { type: "button", class: "btn btn--small", onclick: () => turn(1), "aria-label": "Turn right" }, "Turn ↻"),
    h("button", { type: "button", class: "btn btn--small", onclick: () => grow(-1) }, "Shorter"),
    h("button", { type: "button", class: "btn btn--small", onclick: () => grow(1) }, "Longer"),
    h("button", { type: "button", class: "btn btn--small btn--primary", onclick: () => place() }, "Put it here"),
    h("button", { type: "button", class: "btn btn--small", onclick: () => cancel() }, "Cancel"),
  );
  const clear = h("button", { type: "button", class: "btn btn--small", onclick: () => { st.build = []; st.sel = null; changed(); } }, "Clear machine");
  const toolboxEl = h("aside", { class: "toolbox", "aria-label": "Toolbox" },
    h("span", { class: "eyebrow" }, "Toolbox"), h("div", { class: "tool-cards" }, cards), count, tools, clear);

  function paintTools() {
    cards.forEach((c, i) => c.setAttribute("aria-pressed", String(st.sel?.piece === i)));
    tools.hidden = !st.sel;
    count.textContent = `${st.build.length} of ${maxPieces} pieces`;
  }

  // ----- canvas -----
  const box = h("div", { class: "build-box", tabindex: "0", role: "application",
    "aria-label": `Build area, ${GRID.cols} by ${GRID.rows} squares. Arrow keys move, Space puts a piece down, [ and ] turn it, minus and plus change its length.` });
  let view = null;
  queueMicrotask(() => requestAnimationFrame(() => (view = createCanvas(box, drawState))));

  function drawState() {
    const sel = st.sel;
    return {
      run: st.run, stageColor, goalLabel: content.goalLabel, toolbox, asset: topic.asset, outlineCentre: topic.centre, assetUnit: topic.unit,
      ghost: sel ? { kind: toolbox[sel.piece].does, x: sel.x, y: sel.y, angle: sel.angle, size: sel.size, bad: !okHere(sel) } : null,
      cursor: sel ? null : st.cursor,
      trail: st.trail, bursts: st.bursts, blueprint: st.blueprint, labels: st.labels || st.blueprint,
    };
  }

  const okHere = (p) => pieceAllowed(level, p);
  function changed() {
    rebuild();
    paintTools();
    onChange?.(st.build);
  }

  function button(i) {
    if (st.testing) rebuild();
    if (st.sel?.piece === i) return place();
    if (!st.sel) {
      // Pick up a placed piece of this kind near the cursor.
      const at = st.build.findIndex((p) => p.piece === i && Math.abs(p.x - st.cursor.x) <= 1 && Math.abs(p.y - st.cursor.y) <= 1);
      if (at >= 0) {
        st.sel = { ...st.build[at] };
        st.build.splice(at, 1);
        rebuild();
        syncKnobs();
        paintTools();
        say("Picked it up. ", "Move it, then put it down again.");
        return;
      }
    }
    if (!st.sel && st.build.length >= maxPieces) {
      say("That's the most! ", `This machine can only have ${maxPieces} pieces. Pick one up to move it.`);
      return;
    }
    st.sel = { piece: i, x: st.cursor.x, y: st.cursor.y, angle: st.lastAngle, size: st.lastSize };
    syncKnobs();
    paintTools();
    say(`${toolbox[i].label}! `, "Move it with the joystick or arrow keys. Press the same button again to put it down.");
  }

  function syncKnobs() {
    if (!st.sel) return;
    setStripKnob(0, angleToKnob(st.sel.angle));
    setStripKnob(1, sizeToKnob(st.sel.size));
  }

  function place() {
    const s = st.sel;
    if (!s) return;
    if (!okHere(s)) { say("Not there! ", "Pieces can't go on the start or inside the goal."); return; }
    st.build.push({ piece: s.piece, x: s.x, y: s.y, angle: s.angle, size: s.size });
    st.lastAngle = s.angle; st.lastSize = s.size;
    st.cursor = { x: s.x, y: s.y };
    st.sel = null;
    sfx.pop();
    changed();
    say("Placed! ", "Press Ignite to test it.");
  }
  function cancel() { st.sel = null; paintTools(); }

  function move(dx, dy) {
    const t = st.sel || st.cursor;
    t.x = Math.max(0, Math.min(GRID.cols - 1, t.x + dx));
    t.y = Math.max(0, Math.min(GRID.rows - 1, t.y + dy));
    if (st.sel) st.cursor = { x: t.x, y: t.y };
  }
  function turn(dir) {
    if (!st.sel) return;
    st.sel.angle = Math.max(ANGLES.min, Math.min(ANGLES.max, st.sel.angle + dir * ANGLES.step));
    syncKnobs();
  }
  function grow(dir) {
    if (!st.sel) return;
    st.sel.size = Math.max(SIZES.min, Math.min(SIZES.max, st.sel.size + dir));
    syncKnobs();
  }

  // Keyboard on the grid.
  box.addEventListener("keydown", (e) => {
    const k = e.key;
    const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (moves[k]) move(...moves[k]);
    else if (k === " ") { if (st.sel) place(); }
    else if (k === "[") turn(-1);
    else if (k === "]") turn(1);
    else if (k === "-" || k === "_") grow(-1);
    else if (k === "=" || k === "+") grow(1);
    else if (k === "Delete" || k === "Backspace" || k === "Escape") cancel();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });

  // Mouse and touch: tap a square to move there, tap the ghost again to put it down,
  // drag to slide it. With nothing picked, tapping a placed piece picks it up.
  let dragging = false;
  box.addEventListener("pointerdown", (e) => {
    const cell = view?.toCell(e.clientX, e.clientY);
    if (!cell) return;
    box.focus();
    if (st.testing) rebuild();
    if (st.sel) {
      if (cell.x === st.sel.x && cell.y === st.sel.y) { place(); return; }
      st.sel.x = cell.x; st.sel.y = cell.y;
      dragging = true;
    } else {
      st.cursor = cell;
      const at = st.build.findIndex((p) => Math.abs(p.x - cell.x) <= 1 && Math.abs(p.y - cell.y) <= 1);
      if (at >= 0) button(st.build[at].piece);
      dragging = Boolean(st.sel);
    }
    box.setPointerCapture?.(e.pointerId);
  });
  box.addEventListener("pointermove", (e) => {
    if (!dragging || !st.sel) return;
    const cell = view?.toCell(e.clientX, e.clientY);
    if (cell) { st.sel.x = cell.x; st.sel.y = cell.y; st.cursor = { ...cell }; }
  });
  const up = () => (dragging = false);
  box.addEventListener("pointerup", up);
  box.addEventListener("pointercancel", up);

  // ----- testing -----
  let raf = 0;
  let missTimer = 0;
  let paradeTimer = 0;
  function test(kind, color) {
    if (st.testing) { rebuild(); return false; }
    if (st.sel) cancel();
    rebuild();
    st.run.drop(kind || spark.controls.buttons[0].does, color || spark.controls.buttons[0].value);
    st.testing = true;
    st.touchedThisRun = new Set();
    if (st.trail) st.trail = [];
    sfx.whoosh();
    return true;
  }

  let acc = 0, last = performance.now();
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (!st.testing || !st.run) { last = now; return; }
    acc += Math.min(100, now - last) * st.slow;
    last = now;
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      const s = st.run.tick();
      for (const kind of s.touched) {
        if (!st.touched.has(kind)) { st.touched.add(kind); onTouch?.(kind); }
      }
      const thing = st.run.things().slice(-1)[0];
      if (st.trail && thing) { st.trail.push({ x: thing.position.x, y: thing.position.y }); if (st.trail.length > 90) st.trail.shift(); }
      if (s.won) {
        st.testing = false;
        const g = st.run.goal;
        st.bursts.push({ x: (g.x0 + g.x1) / 2, y: g.y0, at: performance.now() });
        sfx.ding();
        onWin?.();
        break;
      }
      if (s.missed) {
        st.testing = false;
        clearTimeout(missTimer);
        missTimer = setTimeout(() => onMiss?.(), 300);
        break;
      }
    }
  }
  raf = requestAnimationFrame(loop);
  paintTools();

  return {
    box,
    toolboxEl,
    get build() { return st.build; },
    get selected() { return st.sel; },
    button,
    test,
    reset: rebuild,
    isTesting: () => st.testing,
    // The strip's handlers.
    knob(i, v) {
      if (i === 0 && st.sel) st.sel.angle = knobToAngle(v);
      if (i === 1 && st.sel) st.sel.size = knobToSize(v);
      if (i === 2) rebuild();
    },
    stick(x, y) {
      const dx = Math.abs(x) > 0.4 ? Math.sign(x) : 0;
      const dy = Math.abs(y) > 0.4 ? Math.sign(y) : 0;
      if (dx || dy) move(dx, dy);
    },
    // The Ignite show on the finished machine.
    show(kind, things) {
      st.blueprint = kind === "blueprint";
      st.slow = kind === "slow-mo" ? 0.35 : 1;
      st.trail = kind === "slow-mo" && !reduced ? [] : null;
      if (kind === "parade") {
        let n = 0;
        const next = () => {
          if (n >= things.length) return;
          const t = things[n++];
          if (n === 1) test(t.does, t.value); else { st.run.drop(t.does, t.value); st.testing = true; }
          paradeTimer = setTimeout(next, 1500);
        };
        next();
      } else test();
    },
    stopShow() { clearTimeout(paradeTimer); st.blueprint = false; st.slow = 1; st.trail = null; },
    cleanup() {
      cancelAnimationFrame(raf);
      clearTimeout(missTimer);
      clearTimeout(paradeTimer);
      view?.remove();
      st.run?.stop();
    },
  };
}
