// Change It, step 2 "Move it": the thing you made drops into a little playground
// (Matter.js physics, drawn by the same p5 scene). The joystick rolls it, a button
// (or pushing the joystick up) makes it hop. Touch the 3 glowing sparks to collect
// a fact each. All 3 collected = done.

import { h } from "../../lib/dom.js";
import { controlStrip } from "../../ui/controls.js";
import { createScene, physicsOutline, VIEW, POSE_UNIT } from "./scene.js";
import { STAGES } from "../../../../shared/change-it/menu.js";
import { heroOf } from "../../../../shared/assets/normalize.js";
import { createWorld, driveWithStick, stopWorld, Matter } from "../../lib/physics.js";
import { sfx } from "../../lib/sfx.js";

const { Bodies, Body, Events } = Matter;

// The playground, in VIEW units (1000 × 560). Hand-made: the AI never places anything.
const BLOCKS = [
  { kind: "block", x: 230, y: 470, w: 300, h: 22, angle: -0.32 },
  { kind: "block", x: 770, y: 430, w: 300, h: 22, angle: 0.38 },
  { kind: "pad", x: 500, y: 548, w: 160, h: 24, angle: 0, color: "#FF7A1A" },
];
const SPARK_SPOTS = [
  { x: 110, y: 300 },
  { x: 500, y: 200 },
  { x: 900, y: 270 },
];

export function stepMove(ctx) {
  const { spark } = ctx;
  const { content, controls } = spark;
  const made = spark.made || {};
  const moves = {};
  controls.knobs.forEach((k, i) => (moves[k.does] = (made.values?.[i] ?? k.start) / 100));
  const hero = heroOf(spark);
  const look = {
    asset: hero,
    stand: "none",
    stageColor: STAGES[content.stage],
    color: made.color || hero.color,
    moves,
    pattern: made.pattern || null,
    stickers: made.stickers || [],
    spin: 0,
    tilt: 0,
    reveal: null,
    revealDone: null,
  };

  // ----- physics -----
  const world = createWorld(VIEW);
  // The physics body is the thing's own outline (made convex), so a ball rolls, a
  // box slides and a long shark lies flat, without a list of special cases.
  // Very big shapes are drawn a little smaller here so they fit the playground.
  const first = physicsOutline(look);
  look.unit = POSE_UNIT * Math.min(1, 300 / Math.max(first.box.w, first.box.h));
  const shapeInfo = physicsOutline(look, look.unit);
  // Start clear of the left wall, however long it is.
  const START = { x: Math.max(140, shapeInfo.box.w / 2 + 30), y: Math.max(120, shapeInfo.box.h / 2 + 30) };
  const thing = Bodies.fromVertices(START.x, START.y, [shapeInfo.points], {
    restitution: 0.28, friction: 0.05, frictionAir: 0.01,
  });
  // Long, lying things (a shark, a bus) gently turn back belly-down, like a fish
  // righting itself, so they tilt on ramps but don't end up standing on their nose.
  const selfRight = hero.orientation === "lying";
  world.add(thing);
  for (const b of BLOCKS) {
    world.add(Bodies.rectangle(b.x, b.y, b.w, b.h, {
      isStatic: true, angle: b.angle, friction: 0.3,
      restitution: b.kind === "pad" ? 1.1 : 0.1, label: b.kind,
    }));
  }
  const facts = [];
  const sparks = SPARK_SPOTS.map((p, i) => {
    const body = Bodies.circle(p.x, p.y, 28, { isStatic: true, isSensor: true, label: `spark-${i}` });
    world.add(body);
    return { ...p, body, taken: false };
  });
  ctx.stepsReady.then((steps) => {
    steps.move.facts.forEach((f, i) => (facts[i] = f));
  });

  let drive = 0;
  let driveTimer;
  let onGround = false;
  Events.on(world.engine, "beforeUpdate", () => {
    if (drive) driveWithStick(thing, drive);
    if (selfRight) {
      const a = Math.atan2(Math.sin(thing.angle), Math.cos(thing.angle)); // -π..π
      Body.setAngularVelocity(thing, thing.angularVelocity * 0.9 - a * 0.012);
    }
  });
  Events.on(world.engine, "collisionActive", (e) => {
    for (const pair of e.pairs) {
      if ((pair.bodyA === thing || pair.bodyB === thing) && !pair.bodyA.isSensor && !pair.bodyB.isSensor) onGround = true;
    }
  });
  Events.on(world.engine, "collisionStart", (e) => {
    for (const pair of e.pairs) {
      const other = pair.bodyA === thing ? pair.bodyB : pair.bodyB === thing ? pair.bodyA : null;
      if (!other) continue;
      if (other.label?.startsWith("spark-")) collect(Number(other.label.slice(6)));
      else if (other.label === "pad") sfx.pop();
    }
  });

  function hop() {
    if (!onGround) return;
    onGround = false;
    Body.setVelocity(thing, { x: thing.velocity.x, y: -14 });
  }

  // ----- screen -----
  const count = h("p", { class: "step-count", "aria-live": "polite" }, "Sparks: 0 of 3");
  const caption = h("p", { class: "caption", "aria-live": "polite" },
    h("b", {}, "Move it! "), "Roll with the joystick, hop with a button. Touch the 3 sparks.");
  const canvasBox = h("div", { class: "stage-canvas", role: "img", "aria-label": `Your ${content.thing} in a playground with ramps and 3 sparks` });
  const stage = h("div", { class: "stage stage--wide", style: { "--stage-bg": STAGES[content.stage] } }, canvasBox, count, caption);

  function collect(i) {
    const s = sparks[i];
    if (!s || s.taken) return;
    s.taken = true;
    sfx.pop();
    const n = sparks.filter((x) => x.taken).length;
    count.textContent = `Sparks: ${n} of 3`;
    const f = facts[i];
    caption.replaceChildren(h("b", {}, `${f?.label || "Spark"}! `), f?.text || "Getting your facts ready…");
    if (n === 3) {
      setTimeout(() => {
        caption.replaceChildren(h("b", {}, "All 3! "), "Press Ignite for the last step.");
        ctx.done();
      }, 1200);
    }
  }

  const strip = controlStrip({
    controls: {
      ...controls,
      joystick: { ...controls.joystick, label: "Roll it" },
      buttons: controls.buttons.map(() => ({ label: "Hop", does: "hop" })),
      ignite: { ...controls.ignite, label: "Next / Hop" },
    },
    buttonArt: () => "#FFD23F",
    onKnob: () => {},
    onButton: () => hop(),
    onIgnite: () => (ctx.isDone() ? ctx.next() : hop()),
    onStick: (x, y) => {
      drive = Math.abs(x) > 0.2 ? Math.sign(x) * Math.min(1, Math.abs(x)) : 0;
      if (y < -0.5) hop();
      clearTimeout(driveTimer);
      driveTimer = setTimeout(() => (drive = 0), 180);
    },
  });

  const sceneState = () => ({
    ...look,
    pose: { x: thing.position.x, y: thing.position.y, angle: thing.angle, centre: shapeInfo.centre },
    world: [
      ...BLOCKS,
      ...sparks.filter((s) => !s.taken).map((s, i) => ({ kind: "spark", x: s.x, y: s.y, r: 28, label: facts[sparks.indexOf(s)]?.label })),
    ],
  });

  // Fell off somewhere odd? Put it back.
  const rescue = setInterval(() => {
    const p = thing.position;
    if (p.y > VIEW.h + 200 || p.x < -100 || p.x > VIEW.w + 100) {
      Body.setPosition(thing, START);
      Body.setAngle(thing, 0);
      Body.setVelocity(thing, { x: 0, y: 0 });
    }
  }, 500);

  const el = h("div", { class: "step step--move" }, stage, strip.el);
  let scene = null;
  queueMicrotask(() => requestAnimationFrame(() => (scene = createScene(canvasBox, sceneState))));

  return {
    el,
    cleanup() {
      clearInterval(rescue);
      clearTimeout(driveTimer);
      strip.cleanup();
      scene?.remove();
      Events.off(world.engine);
      stopWorld(world);
    },
  };
}
