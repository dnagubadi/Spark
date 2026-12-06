// Build It, step 3: the test. A small Matter.js world where the kid's thing does its
// action (drive, walk, fly, float, launch, erupt, carry). Each part's job changes the
// test in a coded way, so taking a part away shows what that part really does:
//   power    makes it go           (without: it can't get going)
//   move     makes moving work     (without: it hardly moves / tumbles / collapses)
//   steer    stops, aims, steadies (without: it crashes / goes off course / cracks)
//   protect  blocks falling rocks  (without: it gets damaged)
//   sense    spots what's ahead    (without: it bumps into it)
// Pure JS with no DOM, so tests/build-it.test.js runs every action with every job removed.
//
// createTest({ action, jobs, hull, seed }) -> test
//   jobs: the jobs of the parts it has (a Set or array). hull: the body's outline,
//   [[x, y], ...] around (0, 0) = the middle of its bottom, in px.
//   test.tick() steps 1/60 s; test.state is "running" or "done"; test.result is
//   { ok, why } when done. test.world() lists what to draw.

import Matter from "matter-js";
import { mulberry32 } from "./seed.js";

const { Engine, Bodies, Body, Composite, Events, Vertices } = Matter;

export const STAGE = { w: 960, h: 540, ground: 470, water: 400, wallX: 900 };
export const DT = 1000 / 60;
const MAX_TICKS = 60 * 11;

// What went wrong, in kid words (shown under the test).
export const WHY = {
  ok: "It worked!",
  stuck: "It couldn't get going.",
  barely: "It hardly moved.",
  crashed: "It couldn't stop, so it crashed.",
  bumped: "It bumped right into something.",
  damaged: "Falling rocks damaged it.",
  tumbled: "It tumbled over.",
  "off-course": "It drifted off course.",
  quiet: "Nothing came out.",
  stayed: "The lava stayed stuck on top.",
  cracked: "The lava had no way out, so the sides cracked.",
  collapsed: "It sagged and fell apart.",
  wobbled: "It wobbled and dropped what it carried.",
  slow: "It ran out of time.",
};

// The hull, scaled so its longest side is `size` px. Returns convex [[x, y]] around the bottom middle.
export function scaleHull(points, size) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of points) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const k = size / Math.max(1, x1 - x0, y1 - y0);
  const cx = (x0 + x1) / 2;
  const out = hull(points.map(([x, y]) => [(x - cx) * k, (y - y1) * k]));
  out.fit = { k, cx, y1 }; // how to draw the asset on top: unit 100 * k, at (-cx * k, -y1 * k)
  return out;
}

function hull(points) {
  const p = points.map(([x, y]) => [x, y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return [[-40, 0], [40, 0], [0, -60]];
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [], upper = [];
  for (const q of p) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop(); lower.push(q); }
  for (const q of [...p].reverse()) { while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop(); upper.push(q); }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

export const SIZES = { carry: 300, erupt: 240 };
export const thingSize = (action) => SIZES[action] || 130;

export function createTest({ action = "drive", jobs = [], removed = null, hull: rawHull, seed = 1 }) {
  // A job works unless its part was taken away. Power, move and steer the body can do on
  // its own; protect and sense only show up when the thing has a part for them.
  const own = new Set(jobs);
  const has = { has: (j) => j !== removed && (j === "protect" || j === "sense" ? own.has(j) : true) };
  const rand = mulberry32(seed);
  const engine = Engine.create();
  engine.gravity.y = 1;
  const world = engine.world;
  const { ground: G, w: W } = STAGE;

  let shape = scaleHull(rawHull?.length > 2 ? rawHull : [[-50, 0], [50, 0], [50, -60], [-50, -60]], thingSize(action));
  const fit = shape.fit;
  if (action === "carry") {
    // Things that carry loads get a flat top (a deck, a roof), so the load can rest on it.
    const top = Math.min(...shape.map((p) => p[1]));
    shape = hull(shape.map(([x, y]) => [x, Math.max(y, top * 0.88)]));
  }
  const width = Math.max(...shape.map((p) => p[0])) - Math.min(...shape.map((p) => p[0]));
  const height = -Math.min(...shape.map((p) => p[1]));

  const statics = [];
  const addStatic = (x, y, w, h, kind) => { const b = Bodies.rectangle(x + w / 2, y + h / 2, w, h, { isStatic: true, friction: 0.6, label: kind }); statics.push({ body: b, kind, x, y, w, h }); Composite.add(world, b); return b; };

  // The stage for each test.
  const gap = action === "carry" && width >= 260;
  if (action === "float") addStatic(-100, STAGE.h + 40, W + 200, 40, "floor");
  else if (gap) { addStatic(-60, G, 420, 200, "ground"); addStatic(600, G, 420, 200, "ground"); }
  else addStatic(-60, G, W + 120, 200, "ground");
  let wall = null;
  if (["drive", "walk", "fly"].includes(action)) wall = addStatic(STAGE.wallX, G - 220, 60, 220, "wall");
  if (action === "float") wall = addStatic(STAGE.wallX, STAGE.water - 70, 60, 260, "wall");
  // Something to notice ahead (only when the thing has a "sense" part to show what it does).
  let rock = null;
  if (own.has("sense")) {
    if (action === "drive") rock = addStatic(400, G - 50, 44, 50, "rock");
    if (action === "walk") rock = addStatic(400, G - 70, 50, 70, "rock");
    if (action === "fly") rock = addStatic(450, G - 240, 50, 240, "rock");
  }
  const zone = { drive: [640, 840], walk: [620, 840], fly: [620, 840], float: [620, 840] }[action] || null;

  // The thing.
  const startX = { drive: 140, walk: 140, fly: 130, float: 140 }[action] ?? 480;
  const startY = action === "float" ? STAGE.water + height * 0.25 : G;
  const verts = shape.map(([x, y]) => ({ x, y }));
  const centre = Vertices.centre(verts);
  const thing = Bodies.fromVertices(startX + centre.x, startY + centre.y, [verts], {
    friction: 0.05, frictionAir: 0.01, restitution: 0.05, density: 0.002, label: "thing",
    isStatic: action === "erupt",
  });
  Composite.add(world, thing);
  const spinFree = (action === "launch") || (action === "walk" && !has.has("steer"));
  if (!spinFree && action !== "erupt") Body.setInertia(thing, Infinity);

  const crates = [], debris = [], lava = [], pieces = [];
  let sp = 0; // the thing's own driving speed (so ground friction doesn't eat it)
  let damage = 0, bumped = false, crashed = false, t = 0, airborne = false, broke = false, shake = 0;
  let state = "running", result = null;
  const finish = (ok, why) => { if (state === "done") return; state = "done"; result = { ok, why, text: WHY[why] }; };

  Events.on(engine, "collisionStart", (e) => {
    for (const { bodyA, bodyB } of e.pairs) {
      const other = bodyA === thing ? bodyB : bodyB === thing ? bodyA : null;
      if (!other) continue;
      const speed = Math.hypot(thing.velocity.x, thing.velocity.y);
      if (other.label === "debris" && !other.plugin.hit) { other.plugin.hit = true; if (!has.has("protect")) damage++; }
      if (other.label === "rock" && speed > 1) bumped = true;
      if (other.label === "wall" && speed > 2.5) crashed = true;
    }
  });

  const bottom = () => thing.bounds.max.y;
  const onGround = () => bottom() >= G - 3 && Math.abs(thing.velocity.y) < 1.2;
  const setV = (x, y) => Body.setVelocity(thing, { x, y });
  const inZone = () => zone && thing.position.x >= zone[0] && thing.position.x <= zone[1];

  function dropDebris() {
    if (!own.has("protect")) return;
    if (t % 70 !== 40 || debris.length >= 4) return;
    const y = action === "launch" ? thing.position.y - 360 : Math.max(-30, thing.bounds.min.y - 170);
    const fall = Math.sqrt((2 * Math.max(40, thing.bounds.min.y - y)) / 0.28);
    const lead = action === "launch" ? 0 : thing.velocity.x * fall * 0.9;
    const d = Bodies.circle(thing.position.x + lead, y, 11, { restitution: 0.6, density: 0.004, label: "debris" });
    d.plugin = { hit: false };
    debris.push(d); Composite.add(world, d);
  }

  function step() {
    t++;
    const v = thing.velocity, p = thing.position;
    if (wall && !broke && thing.bounds.max.x > wall.bounds.min.x - 4 && Math.abs(v.x) > 2) crashed = true;
    dropDebris();
    if (action === "drive") {
      const top = has.has("move") ? 8 : 0.45;
      if (has.has("power") && !(has.has("steer") && p.x > 600)) sp = Math.min(top, sp + 0.25);
      if (has.has("steer") && p.x > 600) sp *= 0.9;
      if (bumped || crashed) sp = Math.min(sp, Math.abs(v.x));
      const vx = sp;
      let vy = v.y;
      if (has.has("sense") && rock && onGround() && rock.position.x - thing.bounds.max.x < 70 && rock.position.x > p.x) vy = -10;
      setV(vx, vy);
    } else if (action === "walk") {
      if (Math.abs(thing.velocity.y) < 0.5 && t % 42 === 0 && has.has("power") && !(has.has("steer") && inZone())) {
        let vy = has.has("move") ? -5.5 : -3;
        if (has.has("sense") && rock && rock.position.x > p.x && rock.position.x - thing.bounds.max.x < 210) vy = -12;
        setV(has.has("move") ? 4.6 : 0, vy);
        if (!has.has("steer")) Body.setAngularVelocity(thing, thing.angularVelocity + 0.06 + rand() * 0.06);
      } else if (has.has("steer") && inZone() && onGround()) setV(v.x * 0.8, v.y);
    } else if (action === "fly") {
      let vy = v.y;
      const landing = has.has("steer") && p.x > 520;
      if (has.has("power") && !landing) sp = Math.min(has.has("move") ? 6.5 : 0.6, sp + 0.12);
      if (landing) sp *= 0.965;
      if (bumped || crashed) sp = Math.min(sp, Math.abs(v.x));
      const vx = sp;
      if (has.has("move") && vx > 3 && !landing) {
        let target = 200;
        if (has.has("sense") && rock && rock.position.x > p.x - 30 && rock.position.x - p.x < 260) target = 80;
        vy = vy * 0.85 + (target - p.y) * 0.012;
        airborne = airborne || bottom() < G - 60;
      }
      if (landing && bottom() < G - 4) vy = Math.min(vy + 0.1, 2.2);
      setV(vx, vy);
    } else if (action === "float") {
      const target = STAGE.water + height * 0.25;
      let vy = v.y * 0.8 + (target - bottom()) * 0.06;
      let vx = v.x * (has.has("move") ? 0.995 : 0.9);
      if (has.has("power") && !(has.has("steer") && p.x > 560)) vx = Math.min(has.has("move") ? 6.5 : 0.5, vx + 0.2);
      if (has.has("steer") && p.x > 560) vx *= 0.92;
      setV(vx, vy);
    } else if (action === "launch") {
      let w = thing.angularVelocity;
      if (t % 20 === 0) w += (rand() - 0.5) * 0.12;  // gusts
      w += 0.0035;                                    // a steady side wind
      w *= has.has("move") ? 0.8 : 0.999;             // fins calm the wobble...
      if (!has.has("move")) w += thing.angle * 0.07;  // ...and without them a tilt gets worse
      if (has.has("steer")) w -= thing.angle * 0.05;  // guidance points it back up
      Body.setAngularVelocity(thing, w);
      if (has.has("power")) {
        sp = Math.min(7, sp + 0.22);
        setV(Math.sin(thing.angle) * sp, -Math.cos(thing.angle) * sp);
      }
    } else if (action === "erupt") {
      if (has.has("power") && t < 170 && t % 3 === 0 && lava.length < 70) {
        const top = { x: p.x, y: G - height };
        let at, vel;
        if (has.has("steer")) { at = { x: top.x + (rand() - 0.5) * 16, y: top.y - 10 }; vel = { x: (rand() - 0.5) * 7, y: -9 - rand() * 3 }; }
        else {
          const side = rand() < 0.5 ? -1 : 1;
          at = { x: p.x + side * width * 0.22, y: G - height * 0.45 };
          vel = { x: side * 1.5, y: -2 };
          shake = 12;
        }
        const flows = has.has("move");
        const b = Bodies.circle(at.x, at.y, 7, { friction: flows ? 0.001 : 1, frictionStatic: flows ? 0.1 : 8, frictionAir: flows ? 0.005 : 0.08, restitution: 0.1, density: 0.001, label: "lava" });
        Body.setVelocity(b, flows ? vel : { x: vel.x * 0.3, y: vel.y * 0.55 });
        lava.push(b); Composite.add(world, b);
      }
      if (!has.has("move")) for (const b of lava) Body.setVelocity(b, { x: b.velocity.x * 0.86, y: b.velocity.y < 0 ? b.velocity.y : b.velocity.y * 0.86 });
      if (shake) shake--;
    } else if (action === "carry") {
      if (t % 45 === 20 && crates.length < 6) {
        const topW = Math.min(70, width * 0.3);
        const c = Bodies.rectangle(480 + ((crates.length % 3) - 1) * topW, -40 - (crates.length > 2 ? 30 : 0), 36, 36, { friction: 0.4, density: 0.003, label: "crate" });
        crates.push(c); Composite.add(world, c);
      }
      if (!has.has("steer")) setV(Math.sin(t * 0.11) * 9, thing.velocity.y);
      else setV(0, thing.velocity.y);
      const landed = crates.filter((c) => c.position.y < G && c.speed < 0.5 && c.position.y > 0).length;
      if (!has.has("move") && !broke && landed >= 3) breakApart();
    }
  }

  function breakApart() {
    broke = true;
    const mid = thing.position.x;
    const halves = [shape.filter(([x]) => x <= 0).concat([[0, 0], [0, -height]]), shape.filter(([x]) => x >= 0).concat([[0, 0], [0, -height]])];
    Composite.remove(world, thing);
    halves.forEach((hp, i) => {
      const hv = hull(hp).map(([x, y]) => ({ x, y }));
      const c = Vertices.centre(hv);
      const b = Bodies.fromVertices(mid + c.x, G + c.y - 2, [hv], { density: 0.002, label: "piece" });
      Body.setAngularVelocity(b, i ? 0.05 : -0.05);
      Body.setVelocity(b, { x: i ? 1.2 : -1.2, y: -1 });
      pieces.push(b); Composite.add(world, b);
    });
  }

  function judge() {
    const p = thing.position;
    if (action === "launch") {
      if (Math.abs(thing.angle) > 1.3) return finish(false, "tumbled");
      if (p.y < -40) return finish(damage ? false : p.x > 300 && p.x < 660, damage ? "damaged" : p.x > 300 && p.x < 660 ? "ok" : "off-course");
      if (p.x < -60 || p.x > W + 60) return finish(false, "off-course");
      if (t > 90 && p.y > G - height * 0.3) return finish(false, "stuck");
    } else if (action === "erupt") {
      if (t >= 300) {
        if (!lava.length) return finish(false, "quiet");
        if (!has.has("steer")) return finish(false, "cracked");
        const far = lava.filter((b) => Math.abs(b.position.x - 480) > width * 0.5 + 40).length;
        return finish(far >= 8, far >= 8 ? "ok" : "stayed");
      }
    } else if (action === "carry") {
      const fell = crates.filter((c) => c.position.y > G + 10 || c.position.x < 330 && gap || c.position.x > 630 && gap && c.position.y > G).length;
      if (broke && t > 260) return finish(false, "collapsed");
      if (t >= 380) {
        if (damage) return finish(false, "damaged");
        const onTop = crates.filter((c) => c.position.y < G - 10 && Math.abs(c.position.x - thing.position.x) < width * 0.6).length;
        if (onTop < 4 || fell >= 2) return finish(false, has.has("steer") ? "collapsed" : "wobbled");
        return finish(true, "ok");
      }
    } else {
      if (crashed) return finish(false, "crashed");
      if (bumped && rock && thing.position.x < rock.position.x) {
        if (t > 200 || thing.speed < 0.2) return finish(false, "bumped");
      }
      if (action === "walk" && Math.abs(thing.angle) > 1.2) return finish(false, "tumbled");
      const still = thing.speed < 0.15;
      if (t > 60 && still && inZone() && (action !== "fly" || airborne)) {
        return finish(!damage, damage ? "damaged" : "ok");
      }
      if (t > 150 && still && !inZone()) {
        if (t > 240 || !has.has("power")) return finish(false, has.has("power") ? (thing.position.x < 300 ? "barely" : "slow") : "stuck");
      }
    }
    if (t >= MAX_TICKS) {
      if (damage) return finish(false, "damaged");
      const moved = thing.position.x - startX;
      return finish(false, !has.has("power") ? "stuck" : moved < 300 ? "barely" : "slow");
    }
  }

  return {
    action,
    shape,
    fit,
    height,
    width,
    gap,
    zone,
    get state() { return state; },
    get result() { return result; },
    get damage() { return damage; },
    get shake() { return shake; },
    get broke() { return broke; },
    tick() {
      if (state === "done") { Engine.update(engine, DT); return; }
      step();
      Engine.update(engine, DT);
      judge();
    },
    world: () => ({ thing: broke ? null : thing, statics, crates, debris, lava, pieces, rock, wall }),
    centre,
    stop() { Engine.clear(engine); Events.off(engine); },
  };
}

// Run a test to the end, headless (tests and a quick check).
export function runTest(opts) {
  const test = createTest(opts);
  for (let i = 0; i < MAX_TICKS + 5 && test.state === "running"; i++) test.tick();
  const r = test.result || { ok: false, why: "slow" };
  test.stop();
  return r;
}
