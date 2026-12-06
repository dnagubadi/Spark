// Build It: turn whatever came back (AI, Remix, a share link) into a safe, complete
// Build It Spark. Off-menu picks are replaced, numbers are clamped, and nothing the
// AI sends can place a piece: only the kid's own `made.build` holds placed pieces.
//
// Step 1 body (what /api/draft returns):
// {
//   "title": "Coaster Lab",
//   "content": {
//     "thing": "coaster car", "tryThis": "Drop the car, then turn Gravity up.", "stage": "sky",
//     "panelTitle": "CARS", "goalLabel": "Station",
//     "toolbox": [ { "label": "Drop", "does": "ramp" } x4, all different ],
//     "reveal": { "title": "THE BIG RIDE", "text": "…", "after": "…" },
//     "fact": "Rollercoasters have no engine on the drops. Gravity does the work."
//   },
//   "controls": {
//     "joystick": { "label": "Move the piece", "does": "cursor" },
//     "knobs": [ { "label": "Gravity", "does": "gravity", "low": "Moon", "high": "Jupiter", "start": 50, "up": "…", "down": "…" } x3 ],
//     "buttons": [ { "label": "Coaster", "does": "topic", "value": "#FF7A1A" } x4 ],
//     "ignite": { "label": "Ride!", "does": "slow-mo" }
//   },
//   "assets": [ { "role": "machine", "name": "coaster car", … } ]   the topic, drawn as itself
// }
// How to read it:
// - buttons are the 4 things you can drop: a THINGS id and a color. Button 1 is
//   always "topic": the kid's topic itself, shaped by the machine asset.
// - toolbox is 4 different PIECES, with kid names, for steps 2 and 3.
// - knobs have the same shape as every journey's, so the control strip works unchanged.

import { text, pick, num, hex } from "../clean.js";
import { normalizeAsset, findAsset } from "../assets/normalize.js";
import {
  THING_IDS, PIECE_IDS, KNOB_IDS, TWIST_IDS, REVEAL_IDS, STAGES, GRID, MAX_PIECES, ANGLES, SIZES,
} from "./menu.js";
import { LEVELS, LEVEL_IDS, pieceAllowed } from "./levels.js";

const DEFAULT_KNOBS = [
  { label: "Gravity", does: "gravity", low: "Moon", high: "Jupiter", start: 50 },
  { label: "Bounce", does: "bounce", low: "Flop", high: "Boing", start: 50 },
  { label: "Grip", does: "slide", low: "Icy", high: "Sticky", start: 20 },
];
const DEFAULT_THINGS = [
  { label: "Mine", does: "topic", value: "#FF7A1A" },
  { label: "Ball", does: "ball", value: "#2F6FED" },
  { label: "Marble", does: "marble", value: "#1B2A4A" },
  { label: "Crate", does: "crate", value: "#E0A800" },
];
const DEFAULT_TOOLBOX = [
  { label: "Ramp", does: "ramp" },
  { label: "Curve", does: "curve" },
  { label: "Spring", does: "spring" },
  { label: "Seesaw", does: "seesaw" },
];

function normalizeKnobs(raw) {
  const list = Array.isArray(raw) ? raw.slice(0, 3) : [];
  const used = new Set();
  return DEFAULT_KNOBS.map((fallback, i) => {
    const k = list[i] || {};
    let does = pick(k.does, KNOB_IDS, fallback.does);
    if (used.has(does)) does = [fallback.does, ...KNOB_IDS].find((m) => !used.has(m));
    used.add(does);
    const label = text(k.label, fallback.label, 18);
    return {
      label,
      does,
      low: text(k.low, fallback.low, 14),
      high: text(k.high, fallback.high, 14),
      start: num(k.start, fallback.start, 0, 100),
      up: text(k.up, `${label} went up. Drop something and watch!`, 140),
      down: text(k.down, `${label} went down. Drop something and watch!`, 140),
    };
  });
}

function normalizeThings(raw, thing) {
  const list = Array.isArray(raw) ? raw.slice(0, 4) : [];
  const out = DEFAULT_THINGS.map((fallback, i) => {
    const b = list[i] || fallback;
    return { label: text(b.label, fallback.label, 16), does: pick(b.does, THING_IDS, fallback.does), value: hex(b.value, fallback.value) };
  });
  // Button 1 is always the topic itself.
  if (out[0].does !== "topic") {
    const name = String(thing || "").split(" ").slice(-1)[0];
    out[0] = { label: text(name.charAt(0).toUpperCase() + name.slice(1), "Mine", 16), does: "topic", value: out[0].value };
  }
  out.slice(1).forEach((b, i) => { if (b.does === "topic") out[i + 1] = { ...DEFAULT_THINGS[i + 1] }; });
  return out;
}

export function normalizeToolbox(raw) {
  const list = Array.isArray(raw) ? raw.slice(0, 4) : [];
  const used = new Set();
  return DEFAULT_TOOLBOX.map((fallback, i) => {
    const t = list[i] || {};
    let does = pick(t.does, PIECE_IDS, fallback.does);
    if (used.has(does)) does = [fallback.does, ...PIECE_IDS].find((m) => !used.has(m));
    used.add(does);
    return { label: text(t.label, does === t.does ? t.does : fallback.label, 14), does };
  });
}

export function normalizeBuildIt(raw = {}) {
  const c = raw.content || {};
  const ctl = raw.controls || {};
  const thing = text(c.thing, "thing", 24).toLowerCase();
  const toolbox = normalizeToolbox(c.toolbox ?? raw.toolbox);
  // Make sure a ramp or a curve is in the toolbox: every level is solvable with them.
  if (!toolbox.some((t) => t.does === "ramp" || t.does === "curve")) toolbox[0] = { label: "Ramp", does: "ramp" };
  const machineRaw = findAsset(raw.assets, "machine") || raw.assets?.[0];
  const machine = normalizeAsset(machineRaw || { preset: "round", color: "#FF7A1A", accent: "#1B2A4A" }, { id: "machine", role: "machine", name: thing });
  return {
    title: text(raw.title, "Build Lab", 32),
    content: {
      thing,
      tryThis: text(c.tryThis, "Drop something, then turn Knob 1.", 70),
      stage: pick(c.stage, Object.keys(STAGES), "sky"),
      panelTitle: text(c.panelTitle, "THINGS", 18).toUpperCase(),
      goalLabel: text(c.goalLabel, "Goal", 14),
      toolbox,
      reveal: {
        title: text(c.reveal?.title, "THE BIG RUN", 22).toUpperCase(),
        text: text(c.reveal?.text, "Press Ignite to run your machine one more time.", 160),
        after: text(c.reveal?.after, "What a machine! Save it to keep it.", 160),
      },
      fact: text(c.fact, "", 180),
    },
    controls: {
      joystick: { label: text(ctl.joystick?.label, "Move the piece", 22), does: "cursor" },
      knobs: normalizeKnobs(ctl.knobs),
      buttons: normalizeThings(ctl.buttons, thing),
      ignite: { label: text(ctl.ignite?.label, "Test it!", 14), does: pick(ctl.ignite?.does, REVEAL_IDS, "slow-mo") },
    },
    assets: [machine],
  };
}

// ---------- Steps 2 and 3 ----------
// {
//   "build": { "level": "first-drop", "say": "Get the car into the station!",
//              "facts": [ { "piece": "ramp", "text": "A steeper ramp turns height into speed." } x4 ] },
//   "run": { "rounds": [ { "level": "over-wall", "twist": "none", "say": "Jump the fence!" } x3 ] }
// }
// build.level is always an easy level. rounds: 3 different levels, getting harder.
// A twist or level that needs a piece the toolbox doesn't have becomes "none" / another level.

const FALLBACK_ROUNDS = [
  { level: "over-wall", twist: "none" },
  { level: "zigzag", twist: "slippery" },
  { level: "two-floors", twist: "moon" },
];
const PIECE_FACTS = {
  ramp: "A steeper ramp turns more height into more speed.",
  curve: "A curve changes which way something moves without stopping it.",
  spring: "A spring stores energy when it's squished and gives it back.",
  seesaw: "A seesaw is a lever: a push on one end lifts the other.",
  fan: "Moving air pushes on things. That push is called a force.",
  paddle: "A wheel turning around a middle point is called an axle.",
  bucket: "Tipping a cup lets gravity pour out what's inside.",
  domino: "One falling domino can knock over one bigger than itself.",
};

function levelOk(id, toolbox) {
  const lv = LEVELS[id];
  return Boolean(lv) && (!lv.needs || toolbox.some((t) => t.does === lv.needs));
}

const MOON_LEVELS = ["first-drop", "zigzag", "up-high", "two-floors"];

function twistOk(twist, level, toolbox) {
  if (twist === "must-bounce") return toolbox.some((t) => t.does === "spring");
  // Low gravity is only proven solvable (tests) on these levels.
  if (twist === "moon") return MOON_LEVELS.includes(level);
  // Ringing the bell on the way is not proven solvable yet, so it stays off.
  if (twist === "ring-bell") return false;
  return TWIST_IDS.includes(twist);
}

export function normalizeBuildItSteps(raw = {}, spark) {
  const toolbox = spark?.content?.toolbox || DEFAULT_TOOLBOX;
  const b = raw?.build || {};
  const level = LEVELS[b.level]?.difficulty === 1 ? b.level : "first-drop";
  const facts = Array.isArray(b.facts) ? b.facts : [];
  const build = {
    level,
    say: text(b.say, `Get the ${spark?.content?.thing || "thing"} into the ${spark?.content?.goalLabel || "goal"}!`, 60),
    facts: toolbox.map((t) => ({
      piece: t.does,
      text: text(facts.find((f) => f?.piece === t.does)?.text, PIECE_FACTS[t.does], 140),
    })),
  };

  // Rounds: 3 different levels (none of them step 2's), sorted so they never get easier.
  const list = Array.isArray(raw?.run?.rounds) ? raw.run.rounds.slice(0, 3) : [];
  const used = new Set([level]);
  const rounds = FALLBACK_ROUNDS.map((fb, i) => {
    const r = list[i] || {};
    const id = [r.level, fb.level, ...LEVEL_IDS].find((x) => levelOk(x, toolbox) && !used.has(x));
    used.add(id);
    let twist = pick(r.twist, TWIST_IDS, r.level ? "none" : fb.twist);
    if (!twistOk(twist, id, toolbox)) twist = "none";
    return { level: id, twist, say: text(r.say, "Build a new machine!", 60) };
  });
  rounds.sort((a, b) => LEVELS[a.level].difficulty - LEVELS[b.level].difficulty);
  return { build, run: { rounds } };
}

// ---------- What the kid made ----------
// { "knobs": [50, 50, 20], "build": [ { "piece": 0, "x": 6, "y": 4, "angle": 30, "size": 3 } ], "stars": 2 }
// piece: an index into the toolbox. x, y: cells in the grid. angle: -60..60 in 15s.
// size: 2..6 cells. At most MAX_PIECES; pieces on the start or in the goal are dropped.
export function cleanBuild(raw, level) {
  const out = [];
  for (const p of Array.isArray(raw) ? raw : []) {
    if (out.length >= MAX_PIECES) break;
    if (!p || typeof p !== "object") continue;
    const piece = num(p.piece, -1, -1, 3);
    if (piece < 0) continue;
    const q = {
      piece,
      x: num(p.x, 0, 0, GRID.cols - 1),
      y: num(p.y, 0, 0, GRID.rows - 1),
      angle: Math.round(num(p.angle, 0, ANGLES.min, ANGLES.max) / ANGLES.step) * ANGLES.step,
      size: num(p.size, 3, SIZES.min, SIZES.max),
    };
    if (level && !pieceAllowed(level, q)) continue;
    out.push(q);
  }
  return out;
}

export function normalizeBuildItMade(raw = {}, spark) {
  const knobs = spark?.controls?.knobs || [];
  const level = LEVELS[spark?.steps?.build?.level] || null;
  return {
    knobs: [0, 1, 2].map((i) => num(raw.knobs?.[i], knobs[i]?.start ?? 50, 0, 100)),
    build: cleanBuild(raw.build, level),
    stars: num(raw.stars, 0, 0, 3),
  };
}
