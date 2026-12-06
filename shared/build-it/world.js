// Build It: the physics (Matter.js, MIT). Shared by the studio and the tests, so the
// tests can prove every hand-made level is solvable in the real physics.
// No drawing here: studio/src/journeys/build-it/draw.js draws what this builds.
//
// createRun({ level, toolbox, build, thing, settings, twist, outline }) -> run
//   level:    a level from ./levels.js (or BENCH for step 1)
//   toolbox:  the Spark's 4 pieces [{ label, does }]
//   build:    placed pieces [{ piece: toolbox index, x, y, angle, size }]
//   settings: from knobSettings(): gravity, bounce, slide, weight, size, wind
//   twist:    a TWISTS id
//   outline:  points for the "topic" thing's body (from shared/assets/geometry.js), or
//             "round": in steps 2 and 3 the topic rolls like a ball (drawn as itself), so
//             every level's tested solution works whatever the topic is
// run.drop(kind, color)  drops a thing at the start
// run.tick()             one 1/60 s step; returns run.state
// run.state              { won, missed, bell, touched: Set of piece kinds, time }
// run.bodies()           everything to draw: [{ kind, body, ... }]
// run.stop()             frees the world

import Matter from "matter-js";
import { CELL, GRID } from "./menu.js";
import { convexHull } from "../assets/geometry.js";
import { pieceAllowed } from "./levels.js";
export { pieceAllowed };

const { Engine, Bodies, Body, Composite, Constraint, Events, Vertices, Query } = Matter;

export const WORLD = { w: GRID.cols * CELL, h: GRID.rows * CELL };
export const DT = 1000 / 60;
const RAD = Math.PI / 180;

// Step 1's test bench: one long ramp down to a spring pad. Not a level: no goal.
export const BENCH = {
  start: { x: 2, y: 1 }, goal: null, walls: [],
  fixed: [
    { piece: "ramp", x: 7, y: 7, angle: 30, size: 13 },
    { piece: "spring", x: 20, y: 13, angle: -15, size: 3 },
  ],
};

export const center = (x, y) => ({ x: (x + 0.5) * CELL, y: (y + 0.5) * CELL });
const mix = (a, b, t) => a + (b - a) * t;

// Knob values (0..100, by move) -> physics numbers. Missing moves use the defaults.
export function knobSettings(knobs = [], values = []) {
  const v = {};
  knobs.forEach((k, i) => (v[k.does] = (values[i] ?? k.start ?? 50) / 100));
  const g = v.gravity ?? 0.5;
  return {
    gravity: g < 0.5 ? mix(0.17, 1, g / 0.5) : mix(1, 2.5, (g - 0.5) / 0.5),
    bounce: v.bounce === undefined ? null : v.bounce * 0.95,
    slide: v.slide === undefined ? null : mix(0.001, 0.8, v.slide),
    weight: v.weight === undefined ? 1 : Math.pow(6, (v.weight - 0.5) * 2), // ×1/6 .. ×6
    size: v.size === undefined ? 1 : mix(0.6, 1.6, v.size),
    wind: v.wind === undefined ? 0 : (v.wind - 0.5) * 2,
  };
}

// ---------- things ----------
const THING_BASE = {
  ball: { restitution: 0.5, friction: 0.02, density: 0.0012 },
  marble: { restitution: 0.3, friction: 0.01, density: 0.006 },
  cart: { restitution: 0.15, friction: 0.005, density: 0.0015 },
  crate: { restitution: 0.1, friction: 0.25, density: 0.0015 },
  egg: { restitution: 0.25, friction: 0.04, density: 0.0012 },
  rocket: { restitution: 0.2, friction: 0.03, density: 0.001 },
  topic: { restitution: 0.3, friction: 0.03, density: 0.0012 },
};

function ellipse(rx, ry, n = 14) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return { x: Math.cos(a) * rx, y: Math.sin(a) * ry * (Math.sin(a) < 0 ? 1.15 : 1) };
  });
}

export function makeThing(kind, at, settings = {}, outline = null) {
  const base = THING_BASE[kind] || THING_BASE.ball;
  const s = settings.size ?? 1;
  const opts = {
    restitution: settings.bounce ?? base.restitution,
    friction: settings.slide ?? base.friction,
    // Air drag is per step, so slow (low gravity) worlds would lose more; scale it.
    frictionAir: 0.002 * Math.sqrt(Math.max(0.17, settings.gravity ?? 1)),
    density: base.density * (settings.weight ?? 1),
    label: "thing",
  };
  let body;
  if (kind === "marble") body = Bodies.circle(at.x, at.y, 10 * s, opts);
  else if (kind === "cart") body = Bodies.rectangle(at.x, at.y, 40 * s, 20 * s, { ...opts, chamfer: { radius: [4, 4, 9 * s, 9 * s] } });
  else if (kind === "crate") body = Bodies.rectangle(at.x, at.y, 28 * s, 28 * s, opts);
  else if (kind === "egg") body = Bodies.fromVertices(at.x, at.y, [ellipse(11 * s, 14 * s)], opts);
  else if (kind === "rocket") body = Bodies.rectangle(at.x, at.y, 14 * s, 34 * s, { ...opts, chamfer: { radius: [7 * s, 7 * s, 2, 2] } });
  else if (kind === "topic" && outline === "round") body = Bodies.circle(at.x, at.y, 14 * s, { ...opts, restitution: settings.bounce ?? THING_BASE.ball.restitution, friction: settings.slide ?? THING_BASE.ball.friction });
  else if (kind === "topic" && outline?.length > 2) {
    const hull = convexHull(outline.map(([x, y]) => [x * s, y * s])).map(([x, y]) => ({ x, y }));
    body = Bodies.fromVertices(at.x, at.y, [hull], opts);
  } else body = Bodies.circle(at.x, at.y, 14 * s, opts);
  body.thingKind = kind;
  body.sizeScale = s;
  return body;
}

// ---------- pieces ----------
// A placed piece: cell (x, y) is its middle, size its length in cells, angle in degrees
// (0 = flat; positive tips the right end down). Returns { kind, bodies, parts, ... }.
export function makePiece(kind, { x, y, angle = 0, size = 3 }, settings = {}) {
  const c = center(x, y);
  const a = angle * RAD;
  const L = size * CELL;
  const T = CELL * 0.4;
  const friction = settings.slide ?? 0.05;
  const still = { isStatic: true, friction, restitution: 0.1, label: `piece:${kind}` };
  const out = { kind, x, y, angle, size, center: c, bodies: [], constraints: [] };

  if (kind === "ramp") {
    out.bodies.push(Bodies.rectangle(c.x, c.y, L, T, { ...still, angle: a }));
  } else if (kind === "curve") {
    // A quarter pipe: steep at the left end, flat at the right, then turned by angle.
    const r = L * 0.75;
    const n = 7;
    const parts = [];
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const th = Math.PI - (i / n) * (Math.PI / 2); // 180° .. 90°
      pts.push({ x: Math.cos(th) * r + r / 2, y: Math.sin(th) * r - r / 2 });
    }
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[i + 1];
      const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
      const len = Math.hypot(q.x - p.x, q.y - p.y) + 4;
      const ang = Math.atan2(q.y - p.y, q.x - p.x);
      const rx = mx * Math.cos(a) - my * Math.sin(a), ry = mx * Math.sin(a) + my * Math.cos(a);
      parts.push(Bodies.rectangle(c.x + rx, c.y + ry, len, T, { ...still, angle: ang + a }));
    }
    out.bodies.push(Body.create({ ...still, parts }));
  } else if (kind === "spring") {
    const w = Math.max(2, size) * CELL * 0.6;
    out.bodies.push(Bodies.rectangle(c.x, c.y, w, T, { ...still, angle: a, restitution: 0.9, label: "piece:spring" }));
    out.normal = { x: Math.sin(a), y: -Math.cos(a) };
  } else if (kind === "seesaw") {
    const plank = Bodies.rectangle(c.x, c.y, L, T, { friction, density: 0.003, angle: a, label: "piece:seesaw" });
    out.bodies.push(plank);
    out.constraints.push(Constraint.create({ pointA: { ...c }, bodyB: plank, length: 0, stiffness: 1 }));
  } else if (kind === "fan") {
    // The fan box, and a sensor in front of it (the wind), pointing along angle.
    out.bodies.push(Bodies.rectangle(c.x, c.y, CELL * 0.8, CELL * 0.8, { ...still, angle: a }));
    const reach = L * 1.5;
    const dir = { x: Math.cos(a), y: Math.sin(a) };
    out.dir = dir;
    out.zone = Bodies.rectangle(c.x + dir.x * (reach / 2 + CELL * 0.4), c.y + dir.y * (reach / 2 + CELL * 0.4), reach, CELL * 1.6,
      { isStatic: true, isSensor: true, angle: a, label: "zone:fan" });
    out.bodies.push(out.zone);
  } else if (kind === "paddle") {
    const arm = L * 0.5;
    const bar1 = Bodies.rectangle(c.x, c.y, arm * 2, T * 0.7);
    const bar2 = Bodies.rectangle(c.x, c.y, T * 0.7, arm * 2);
    const wheel = Body.create({ parts: [bar1, bar2], friction, density: 0.02, label: "piece:paddle" });
    Body.setAngle(wheel, a);
    out.bodies.push(wheel);
    out.constraints.push(Constraint.create({ pointA: { ...c }, bodyB: wheel, length: 0, stiffness: 1 }));
    out.spin = angle >= 0 ? 0.05 : -0.05;
  } else if (kind === "bucket") {
    const w = Math.max(2, size) * CELL * 0.7;
    const hgt = CELL * 1.1;
    const parts = [
      Bodies.rectangle(c.x, c.y + hgt / 2, w, T * 0.6),
      Bodies.rectangle(c.x - w / 2, c.y, T * 0.6, hgt),
      Bodies.rectangle(c.x + w / 2, c.y, T * 0.6, hgt),
    ];
    const cup = Body.create({ ...still, parts });
    Body.setAngle(cup, a);
    out.bodies.push(cup);
  } else if (kind === "domino") {
    const hgt = Math.min(4, Math.max(2, size)) * CELL * 0.7;
    out.bodies.push(Bodies.rectangle(c.x, c.y, CELL * 0.3, hgt, { friction: 0.4, density: 0.002, angle: a, label: "piece:domino" }));
  }
  return out;
}

// ---------- a level ----------
function levelBodies(level) {
  const W = WORLD.w, H = WORLD.h, t = 60;
  const wall = { isStatic: true, friction: 0.4, restitution: 0.1, label: "wall" };
  const list = [
    Bodies.rectangle(W / 2, H + t / 2, W + 2 * t, t, wall),
    Bodies.rectangle(-t / 2, H / 2, t, H * 4, wall),
    Bodies.rectangle(W + t / 2, H / 2, t, H * 4, wall),
  ];
  for (const w of level.walls || []) {
    list.push(Bodies.rectangle((w.x + w.w / 2) * CELL, (w.y + w.h / 2) * CELL, w.w * CELL, w.h * CELL, wall));
  }
  let goal = null;
  if (level.goal) {
    const g = level.goal;
    const x0 = g.x * CELL, x1 = (g.x + g.w) * CELL, bottom = (g.y + 1) * CELL;
    const lip = 6, th = 6;
    list.push(
      Bodies.rectangle(x0 - th / 2, bottom - lip / 2, th, lip, { ...wall, label: "goal-lip" }),
      Bodies.rectangle(x1 + th / 2, bottom - lip / 2, th, lip, { ...wall, label: "goal-lip" }),
      Bodies.rectangle((x0 + x1) / 2, bottom - th / 2, x1 - x0 + th * 2, th, { ...wall, label: "goal-lip" }),
    );
    goal = { x0, x1, y0: bottom - CELL * 1.2, y1: bottom };
  }
  let bell = null;
  if (level.bell) {
    const b = center(level.bell.x, level.bell.y);
    bell = Bodies.circle(b.x, b.y, CELL * 0.55, { isStatic: true, isSensor: true, label: "bell" });
    list.push(bell);
  }
  return { list, goal, bell };
}

export function createRun({ level, toolbox = [], build = [], settings = knobSettings(), twist = "none", outline = null, maxTime = 14 }) {
  const engine = Engine.create({ enableSleeping: false });
  engine.gravity.y = twist === "moon" ? 0.17 : settings.gravity;
  const icy = twist === "slippery";
  const s = { ...settings, slide: icy ? 0.001 : settings.slide };
  const lv = levelBodies(level);
  Composite.add(engine.world, lv.list);

  const pieces = [];
  for (const f of level.fixed || []) pieces.push(makePiece(f.piece, f, s));
  for (const p of build) {
    const kind = toolbox[p.piece]?.does;
    if (kind) pieces.push({ ...makePiece(kind, p, s), index: p.piece });
  }
  for (const p of pieces) Composite.add(engine.world, [...p.bodies, ...p.constraints]);

  const state = { won: false, missed: false, bell: false, touched: new Set(), time: 0, settled: 0 };
  const things = [];
  let boost = 0;

  function drop(kind = "ball", color) {
    const at = center(level.start.x, level.start.y);
    const body = makeThing(kind, at, { ...s, gravity: engine.gravity.y }, outline);
    body.color = color;
    Composite.add(engine.world, body);
    things.push(body);
    if (things.length > 6) Composite.remove(engine.world, things.shift());
    if (kind === "rocket") boost = 70;
    state.won = false; state.missed = false; state.time = 0; state.settled = 0; state.inGoal = 0;
    return body;
  }

  Events.on(engine, "collisionStart", (e) => {
    for (const pair of e.pairs) {
      for (const [me, other] of [[pair.bodyA, pair.bodyB], [pair.bodyB, pair.bodyA]]) {
        if (me.label !== "thing") continue;
        const label = other.parent?.label || other.label;
        if (label === "bell") state.bell = true;
        if (label.startsWith("piece:")) state.touched.add(label.slice(6));
        if (label === "piece:spring") {
          const sp = pieces.find((p) => p.bodies.includes(other) || p.bodies.includes(other.parent));
          const n = sp?.normal || { x: 0, y: -1 };
          const k = 13 * Math.sqrt(engine.gravity.y / 1 + 0.15);
          Body.setVelocity(me, { x: me.velocity.x * 0.6 + n.x * k, y: n.y * k });
          me.springHit = true;
        }
        if (me.thingKind === "egg" && Math.hypot(me.velocity.x, me.velocity.y) > 11) me.wobble = 30;
      }
    }
  });

  function tick() {
    const thing = things[things.length - 1];
    // Engines and wind.
    for (const p of pieces) {
      if (p.spin !== undefined) Body.setAngularVelocity(p.bodies[0], p.spin);
      if (p.zone) {
        for (const t of things) {
          if (Query.point([p.zone], t.position).length) Body.applyForce(t, t.position, { x: p.dir.x * 0.0011 * t.mass, y: p.dir.y * 0.0011 * t.mass });
        }
      }
    }
    if (s.wind) for (const t of things) Body.applyForce(t, t.position, { x: s.wind * 0.0004 * t.mass, y: 0 });
    if (boost > 0 && thing) {
      boost--;
      Body.applyForce(thing, thing.position, { x: 0, y: -0.0016 * thing.mass * Math.max(0.3, engine.gravity.y) });
    }
    Engine.update(engine, DT);
    state.time += DT / 1000;

    if (thing && !state.won && !state.missed) {
      const g = lv.goal;
      const p = thing.position;
      const speed = Math.hypot(thing.velocity.x, thing.velocity.y);
      const inGoal = g && p.x > g.x0 && p.x < g.x1 && p.y > g.y0 && p.y < g.y1 + 4;
      const rulesOk = (twist !== "must-bounce" || thing.springHit) && (twist !== "ring-bell" || state.bell);
      if (inGoal && rulesOk) {
        // In the cup for a moment = landed (a fast bounce straight back out doesn't count).
        state.inGoal = (state.inGoal || 0) + 1;
        if (state.inGoal > 4) state.won = true;
      } else if (speed < 0.15 * Math.sqrt(Math.max(0.17, engine.gravity.y))) {
        state.settled++;
        if (g && state.settled > 70) state.missed = true;
      } else state.settled = 0;
      if (p.y > WORLD.h + 100 || p.x < -100 || p.x > WORLD.w + 100 || state.time > maxTime) state.missed = Boolean(g);
    }
    return state;
  }

  return {
    engine, state, drop, tick, pieces, goal: lv.goal, bellBody: lv.bell, level,
    boosting: () => boost > 0,
    setSettings(next) {
      Object.assign(s, next, icy ? { slide: 0.001 } : {});
      engine.gravity.y = twist === "moon" ? 0.17 : next.gravity;
    },
    things: () => things,
    stop() {
      Events.off(engine);
      Composite.clear(engine.world, false);
      Engine.clear(engine);
    },
  };
}

// Run a machine headless until it wins or misses (tests, and to check a level).
export function simulate(opts, kind = "ball") {
  const run = createRun(opts);
  run.drop(kind);
  let st = run.state;
  for (let i = 0; i < 60 * (opts.maxTime ?? 14) + 10 && !st.won && !st.missed; i++) st = run.tick();
  const out = { won: st.won, missed: st.missed, time: st.time, touched: [...st.touched], bell: st.bell };
  run.stop();
  return out;
}

export { Vertices };
