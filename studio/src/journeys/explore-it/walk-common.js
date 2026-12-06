// Shared by Walk it and Find it: the Phaser world with a minimap and a caption,
// arrow keys / J L I K / joystick / tap to walk, and the field journal column.
import { h } from "../../lib/dom.js";
import { createPhaserStage } from "../../lib/phaser-stage.js";
import { makeWorldScene } from "./scene.js";
import { paintMap } from "./step-shape.js";

const KEY_DIRS = {
  arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1],
  j: [-1, 0], l: [1, 0], i: [0, -1], k: [0, 1],
};

function typing(t) {
  if (!t) return false;
  if (t.isContentEditable || t.tagName === "TEXTAREA" || t.tagName === "SELECT") return true;
  return t.tagName === "INPUT";
}

// worldStage({ spark, bench, steps, visited, onVisit, onCreature, onTile })
//   -> { el (stage), caption, say(lead, rest), scene: Promise, cleanup() }
export function worldStage({ spark, bench, steps, visited = [], ...callbacks }) {
  const world = bench.world();
  const caption = h("p", { class: "caption", "aria-live": "polite" });
  const say = (lead, rest) => caption.replaceChildren(h("b", {}, lead), rest);
  const game = h("div", { class: "explore-game", role: "application", "aria-label": `Your ${spark.content.thing}. Use the arrow keys or the joystick to walk, or tap a spot to walk there.` });
  const mini = h("canvas", { class: "explore-mini", "aria-hidden": "true" });
  const holder = h("div", { class: "explore-box explore-box--walk" }, game, mini);
  const el = h("div", { class: "stage explore-stage" }, holder, caption);

  let sceneRef = null;
  const paintMini = (dot) => paintMap(mini, world, 3, { time: bench.time(), start: false, dot });
  paintMini(world.start);

  let stage = null;
  const scene = new Promise((resolve) => {
    requestAnimationFrame(() => {
      stage = createPhaserStage(game, makeWorldScene, {
        world,
        explorer: spark.content.explorer,
        landmarks: steps.walk.landmarks,
        creatures: steps.walk.creatures,
        visited,
        time: bench.time(),
        onVisit: (i) => callbacks.onVisit?.(i),
        onCreature: (i) => callbacks.onCreature?.(i),
        onTile: (p) => { paintMini(p); callbacks.onTile?.(p); },
      });
      stage.ready.then((s) => { sceneRef = s; resolve(s); });
    });
  });

  // Held keys walk smoothly (the Spark-Plug's stick comes in through the scene's plug events).
  const held = new Map();
  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (!sceneRef || !held.size) return;
    let x = 0, y = 0;
    for (const [dx, dy] of held.values()) { x += dx; y += dy; }
    sceneRef.setStick(Math.sign(x), Math.sign(y));
  };
  raf = requestAnimationFrame(loop);
  const down = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
    if (e.target.closest?.(".strip")) return; // the on-screen joystick and knobs handle their own keys
    const dir = KEY_DIRS[e.key.toLowerCase()];
    if (!dir) return;
    held.set(e.key.toLowerCase(), dir);
    if (e.key.startsWith("Arrow")) e.preventDefault();
  };
  const up = (e) => held.delete(e.key.toLowerCase());
  const blur = () => held.clear();
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", blur);

  return {
    el,
    caption,
    say,
    scene,
    world,
    send: (e) => stage?.send(e),
    cleanup() {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      stage?.destroy();
    },
  };
}

// The joystick on the on-screen strip walks too (left/right only on screen; the real one does both).
export function stickHandler(ws) {
  return (x, y) => ws.scene.then((s) => s.setStick(x, y || 0));
}

export function loadingNote(text = "Getting your world ready…") {
  return h("div", { class: "step board-explore" }, h("p", { class: "caption" }, text));
}
