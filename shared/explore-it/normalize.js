// Explore It: turn whatever came back (AI, Remix, a share link) into a safe, complete
// Explore It Spark. Off-menu picks are replaced and numbers clamped. Nothing here holds
// a position: world-gen.js places everything from the seed and the knobs.
//
// Step 1 body (what /api/draft returns):
// {
//   "title": "Turtle Island",
//   "content": { "thing": "island", "biome": "island", "explorer": "ranger",
//     "tryThis": "Turn Ocean up and watch the beach shrink.", "panelTitle": "ADD",
//     "reveal": { "title": "FLY OVER", "text": "…", "after": "…" }, "fact": "…",
//     "goals": [ { "control": "knob", "index": 0, "want": "high", "say": "…", "why": "…" } x3 ] },
//   "controls": {
//     "joystick": { "label": "Walk", "does": "walk" },
//     "knobs": [ { "label": "Ocean", "does": "water", "low": "Dry", "high": "Flooded", "start": 50, "up": "…", "down": "…" } x3 ],
//     "buttons": [ { "label": "Reef", "does": "reef" } x4, all different ],
//     "ignite": { "label": "Fly over", "does": "flyover" }
//   },
//   "assets": [ { "role": "find", … } ]   the topic's thing, found at the hidden spots
// }
// goals: step 1's "Make it real" list. Each goal asks the kid to shape the world like the
// real place, using one control, and "why" teaches the true reason once it's done:
//   { "control": "knob",   "index": 0..2, "want": "low" | "high", "say": "The real Moon has
//     no water. Turn Seas down.", "why": "With no air, water on the Moon boils away." }
//   { "control": "button", "index": 0..3, "want": "add", "say": "…", "why": "…" }
// 3 goals, each on a different control, at least one knob. A knob goal never starts done
// (the knob's start is moved to the middle if it's already in the goal's zone).

import { text, pick, num } from "../clean.js";
import { normalizeAsset, findAsset } from "../assets/normalize.js";
import {
  BIOME_IDS, EXPLORER_IDS, KNOB_IDS, FEATURE_IDS, LANDMARK_IDS, CREATURE_IDS, REVEAL_IDS, MAX_FEATURE,
} from "./menu.js";

const DEFAULT_KNOBS = [
  { label: "Ocean", does: "water", low: "Dry", high: "Flooded", start: 45 },
  { label: "Hills", does: "height", low: "Flat", high: "Peaks", start: 45 },
  { label: "Wild", does: "wild", low: "Bare", high: "Thick", start: 40 },
];
const DEFAULT_BUTTONS = [
  { label: "River", does: "river" },
  { label: "Lake", does: "lake" },
  { label: "Trees", does: "grove" },
  { label: "Mountain", does: "mountain" },
];
// Explorers that fit each biome best, if the AI's pick is off-menu.
const BIOME_EXPLORER = { ocean: "diver", moon: "astronaut", cave: "robot", city: "kid" };

function uniqueList(raw, defaults, ids, make) {
  const list = Array.isArray(raw) ? raw.slice(0, defaults.length) : [];
  const used = new Set();
  return defaults.map((fallback, i) => {
    const item = list[i] || {};
    let does = pick(item.does, ids, fallback.does);
    if (used.has(does)) does = [fallback.does, ...ids].find((m) => !used.has(m));
    used.add(does);
    return make(item, fallback, does);
  });
}

function normalizeKnobs(raw) {
  return uniqueList(raw, DEFAULT_KNOBS, KNOB_IDS, (k, fallback, does) => {
    const label = text(k.label, does === fallback.does ? fallback.label : does.charAt(0).toUpperCase() + does.slice(1), 18);
    return {
      label,
      does,
      low: text(k.low, fallback.low, 14),
      high: text(k.high, fallback.high, 14),
      start: num(k.start, fallback.start, 0, 100),
      up: text(k.up, `${label} went up. Look at the map!`, 140),
      down: text(k.down, `${label} went down. Look at the map!`, 140),
    };
  });
}

function normalizeButtons(raw) {
  return uniqueList(raw, DEFAULT_BUTTONS, FEATURE_IDS, (b, fallback, does) => ({
    label: text(b.label, does === fallback.does ? fallback.label : does.charAt(0).toUpperCase() + does.slice(1), 16),
    does,
  }));
}

// A knob is "low" at or under 25 and "high" at or over 75.
export const GOAL_ZONE = { low: 25, high: 75 };
export function goalMet(goal, { knobs = [], features = {} } = {}, buttons = []) {
  if (goal.control === "knob") {
    const v = knobs[goal.index];
    return goal.want === "low" ? v <= GOAL_ZONE.low : v >= GOAL_ZONE.high;
  }
  return (features[buttons[goal.index]?.does] || 0) > 0;
}

function normalizeGoals(raw, knobs, buttons, thing) {
  const list = Array.isArray(raw) ? raw.slice(0, 6) : [];
  const used = new Set();
  const goals = [];
  for (const g of list) {
    if (goals.length >= 3) break;
    const control = g?.control === "button" ? "button" : g?.control === "knob" ? "knob" : null;
    const n = Number(g?.index);
    if (!control || !Number.isInteger(n) || n < 0 || n > (control === "knob" ? 2 : 3)) continue;
    const key = `${control}${n}`;
    if (used.has(key)) continue;
    used.add(key);
    const want = control === "button" ? "add" : pick(g.want, ["low", "high"], "high");
    const k = control === "knob" ? knobs[n] : null;
    const b = control === "button" ? buttons[n] : null;
    goals.push({
      control, index: n, want,
      say: text(g.say, k ? `Turn ${k.label} to ${want === "low" ? k.low : k.high}.` : `Add ${b.label}.`, 110),
      why: text(g.why, k ? (want === "low" ? k.down : k.up) : `${b.label} is part of a real ${thing}.`, 160),
    });
  }
  // Fill up to 3 with the knobs and buttons the AI didn't use.
  const backups = [
    { control: "knob", index: 0 }, { control: "button", index: 0 }, { control: "knob", index: 1 },
    { control: "button", index: 1 }, { control: "knob", index: 2 },
  ];
  for (const bk of backups) {
    if (goals.length >= 3) break;
    if (used.has(`${bk.control}${bk.index}`)) continue;
    used.add(`${bk.control}${bk.index}`);
    if (bk.control === "knob") {
      const k = knobs[bk.index];
      const want = k.start >= 50 ? "low" : "high";
      goals.push({ control: "knob", index: bk.index, want, say: `Turn ${k.label} to ${want === "low" ? k.low : k.high}.`, why: want === "low" ? k.down : k.up });
    } else {
      const b = buttons[bk.index];
      goals.push({ control: "button", index: bk.index, want: "add", say: `Add ${b.label} to your ${thing}.`, why: `${b.label} is part of a real ${thing}.` });
    }
  }
  if (!goals.some((g) => g.control === "knob")) {
    const k = knobs[0];
    const want = k.start >= 50 ? "low" : "high";
    goals[0] = { control: "knob", index: 0, want, say: `Turn ${k.label} to ${want === "low" ? k.low : k.high}.`, why: want === "low" ? k.down : k.up };
  }
  // A knob goal never starts done.
  for (const g of goals) {
    if (g.control !== "knob") continue;
    const k = knobs[g.index];
    if (g.want === "high" && k.start >= GOAL_ZONE.high) k.start = 45;
    if (g.want === "low" && k.start <= GOAL_ZONE.low) k.start = 55;
  }
  return goals;
}

export function normalizeExploreIt(raw = {}) {
  const c = raw.content || {};
  const ctl = raw.controls || {};
  const thing = text(c.thing, "world", 24).toLowerCase();
  const biome = pick(c.biome, BIOME_IDS, "island");
  const findRaw = findAsset(raw.assets, "find") || raw.assets?.[0];
  const find = normalizeAsset(findRaw || { preset: "round", color: "#FFB627", accent: "#1B2A4A" }, { id: "find", role: "find", name: thing });
  const knobs = normalizeKnobs(ctl.knobs);
  const buttons = normalizeButtons(ctl.buttons);
  const goals = normalizeGoals(c.goals, knobs, buttons, thing);
  return {
    title: text(raw.title, "My World", 32),
    content: {
      thing,
      biome,
      explorer: pick(c.explorer, EXPLORER_IDS, BIOME_EXPLORER[biome] || "kid"),
      tryThis: text(c.tryThis, "Turn Knob 1 and watch the map change.", 70),
      panelTitle: text(c.panelTitle, "ADD", 18).toUpperCase(),
      reveal: {
        title: text(c.reveal?.title, "FLY OVER", 22).toUpperCase(),
        text: text(c.reveal?.text, "Press Ignite to see your whole world.", 160),
        after: text(c.reveal?.after, "What a world! Save it to keep it.", 160),
      },
      fact: text(c.fact, "", 180),
      goals,
    },
    controls: {
      joystick: { label: text(ctl.joystick?.label, "Walk", 22), does: "walk" },
      knobs,
      buttons,
      ignite: { label: text(ctl.ignite?.label, "Fly over", 14), does: pick(ctl.ignite?.does, REVEAL_IDS, "flyover") },
    },
    assets: [find],
  };
}

// ---------- Steps 2 and 3 ----------
// {
//   "walk": { "landmarks": [ { "does": "nest", "label": "Turtle Beach", "text": "…" } x4, all different ],
//             "creatures": [ { "does": "swim", "label": "Baby turtle", "text": "…" } x2 ] },
//   "find": { "clues": [ { "say": "…", "answer": 0 | 1 | 2 | 3 | "hidden", "why": "…" } x3 ] }
// }
// Landmarks are the 4 key parts of the place; each "text" teaches one basic thing.
// A clue is a question the kid answers with what step 2 taught ("Where do baby turtles
// start their trip?"); "why" says the answer's reason once found. Landmark answers are
// different, and at least one clue is "hidden" (the topic's special thing).

const DEFAULT_LANDMARKS = {
  island: ["nest", "arch", "falls", "camp"], ocean: ["wreck", "arch", "vent", "lab"],
  forest: ["treehouse", "falls", "ruin", "camp"], desert: ["temple", "ruin", "arch", "camp"],
  ice: ["hole", "lab", "cave", "camp"], moon: ["crater", "lab", "cave", "tower"],
  cave: ["cave", "falls", "ruin", "vent"], city: ["temple", "ruin", "tower", "camp"],
};
const LANDMARK_FACTS = {
  nest: "Many animals build nests to keep their eggs warm and safe.",
  cave: "Most caves are carved by water slowly dissolving rock over thousands of years.",
  ruin: "Ruins are what is left of buildings from long ago. They help us learn how people lived.",
  tower: "From a tall tower you can see much farther, because the ground curves away.",
  wreck: "Old shipwrecks turn into homes for fish, coral and crabs.",
  crater: "Craters are made when space rocks crash into the ground.",
  falls: "A waterfall forms where a river flows over hard rock onto softer rock below.",
  camp: "Explorers set up camps to rest, eat and write down what they found.",
  temple: "People built temples as special places to gather, and some are thousands of years old.",
  arch: "Wind and water wear away soft rock and leave the hard rock standing as an arch.",
  hole: "People fish through holes in the ice, because the water below stays liquid.",
  treehouse: "Some trees are strong enough to hold a whole house in their branches.",
  vent: "Hot vents push out warm water and gas from deep inside the Earth.",
  lab: "Scientists build stations in faraway places to study them up close.",
};
const DEFAULT_CREATURES = [
  { does: "wander", label: "Explorer friend", text: "Animals move around to find food, water and shelter." },
  { does: "fly", label: "Bird", text: "Birds can see the land from high up, like a living map." },
];

const HIDDEN_SAY = "Something special is hidden here. Look for the sparkle!";

function clueFrom(c, answer, landmarks, spark) {
  const thing = text(spark?.content?.thing, "world", 24);
  if (answer === "hidden") {
    return {
      say: text(c.say, HIDDEN_SAY, 110),
      answer,
      why: text(c.why, text(spark?.content?.fact, `Explorers find new things in every ${thing}.`, 160), 160),
    };
  }
  const l = landmarks[answer];
  // Offline fallback: the clue repeats the start of the place's fact, so it still asks
  // "which place taught you this?" without naming it.
  const hint = l.text.split(/[,.;:!?]/)[0].trim();
  return {
    say: text(c.say, `Which place taught you this: "${hint}"?`, 110),
    answer,
    why: text(c.why, l.text, 160),
  };
}

export function landmarkName(id) {
  return id === "treehouse" ? "Tree house" : id.charAt(0).toUpperCase() + id.slice(1);
}

export function normalizeExploreItSteps(raw = {}, spark = {}) {
  const biome = pick(spark?.content?.biome, BIOME_IDS, "island");
  const defaults = DEFAULT_LANDMARKS[biome].map((does) => ({ does }));
  const landmarks = uniqueList(raw.walk?.landmarks, defaults, LANDMARK_IDS, (l, _fallback, does) => ({
    does,
    label: text(l.label, landmarkName(does), 24),
    text: text(l.text, LANDMARK_FACTS[does], 160),
  }));
  const creatures = DEFAULT_CREATURES.map((fallback, i) => {
    const c = (Array.isArray(raw.walk?.creatures) ? raw.walk.creatures : [])[i] || {};
    return {
      does: pick(c.does, CREATURE_IDS, fallback.does),
      label: text(c.label, fallback.label, 20),
      text: text(c.text, fallback.text, 140),
    };
  });

  const rawClues = Array.isArray(raw.find?.clues) ? raw.find.clues.slice(0, 3) : [];
  const usedAnswers = new Set();
  const clues = [0, 1, 2].map((i) => {
    const c = rawClues[i] || {};
    const n = typeof c.answer === "string" && /^[0-3]$/.test(c.answer) ? Number(c.answer) : c.answer;
    let answer = n === "hidden" ? "hidden" : Number.isInteger(n) && n >= 0 && n <= 3 ? n : null;
    if (answer === null || (answer !== "hidden" && usedAnswers.has(answer))) {
      answer = i === 2 ? "hidden" : [0, 1, 2, 3].find((a) => !usedAnswers.has(a));
    }
    if (answer !== "hidden") usedAnswers.add(answer);
    return clueFrom(c, answer, landmarks, spark);
  });
  if (!clues.some((c) => c.answer === "hidden")) {
    clues[2] = clueFrom({}, "hidden", landmarks, spark);
  }
  return { walk: { landmarks, creatures }, find: { clues } };
}

// ---------- What the kid made ----------
// { "seed": 48213, "knobs": [62, 40, 60], "features": { "reef": 2 }, "visited": [0, 2], "stars": 0 }
// The whole world rebuilds from these numbers, so a saved world fits in the share link.
export function normalizeExploreItMade(raw = {}, spark = {}) {
  const knobs = spark?.controls?.knobs || DEFAULT_KNOBS;
  const own = (spark?.controls?.buttons || DEFAULT_BUTTONS).map((b) => b.does);
  const features = {};
  for (const f of own) {
    const n = num(raw.features?.[f], 0, 0, MAX_FEATURE);
    if (n > 0) features[f] = n;
  }
  const visited = [...new Set((Array.isArray(raw.visited) ? raw.visited : []).filter((v) => Number.isInteger(v) && v >= 0 && v <= 3))].sort();
  return {
    seed: num(raw.seed, 1, 0, 999999),
    knobs: knobs.map((k, i) => num(raw.knobs?.[i], k.start, 0, 100)),
    features,
    visited,
    stars: num(raw.stars, 0, 0, 3),
  };
}

// The generator's input for a Spark and what the kid made.
export function worldInput(spark, made) {
  const m = made || normalizeExploreItMade({ seed: spark?.made?.seed ?? seedFor(spark) }, spark);
  const knobs = {};
  spark.controls.knobs.forEach((k, i) => { knobs[k.does] = m.knobs[i]; });
  return { seed: m.seed, biome: spark.content.biome, explorer: spark.content.explorer, knobs, features: m.features };
}

// A Spark's own starting seed, from its title, so the AI's first world is the same every time.
export function seedFor(spark) {
  const s = `${spark?.title || ""}|${spark?.content?.thing || ""}`;
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 999983;
  return h;
}
