// Build It: turn whatever came back (AI, Remix, a share link) into a safe, complete
// Build It Spark. Off-menu picks are replaced and numbers clamped.
//
// Step 1 body (what /api/draft returns):
// {
//   "title": "Coaster Works",
//   "content": {
//     "thing": "rollercoaster car", "action": "drive", "stage": "sky",
//     "tryThis": "Tap each part to see what it does.", "panelTitle": "PARTS",
//     "parts": [
//       { "label": "Car", "job": "hold", "does": "The car holds the riders…", "without": "" },
//       { "label": "Chain lift", "kind": "flame", "job": "power", "does": "…", "without": "The cars never get up the first hill." },
//       { "label": "Wheels", "kind": "wheels", "job": "move", "does": "…", "without": "…" },
//       { "label": "Brakes", "kind": "brakes", "job": "steer", "does": "…", "without": "…" }
//     ],
//     "reveal": { "title": "FIRST RIDE", "text": "…", "after": "…" },
//     "fact": "…"
//   },
//   "controls": {
//     "joystick": { "label": "Look around", "does": "cursor" },
//     "knobs": [ { "label": "Taller", "does": "tall", … }, { "does": "wide", … }, { "does": "place", … } ],
//     "buttons": [ the 4 parts, by label ],
//     "ignite": { "label": "Ride it!", "does": "drive" }
//   },
//   "assets": [ { "role": "machine", … } ]   the thing, drawn as itself; its 3 parts are parts 2 to 4
// }

import { text, pick, num } from "../clean.js";
import { normalizeAsset, findAsset } from "../assets/normalize.js";
import { PARTS as ASSET_PARTS, CLASHES } from "../assets/menu.js";
import { ACTION_IDS, ACTION_JOBS, DEFAULT_KIND, WITHOUT, STAGES } from "./menu.js";

const JOB_WORDS = {
  hold: "It holds everything together.",
  power: "It gives the push that makes it go.",
  move: "It helps it move.",
  steer: "It steers, stops or steadies it.",
  protect: "It keeps it safe from bumps and knocks.",
  sense: "It notices what's ahead.",
};

const KNOBS = [
  { does: "tall", label: "Tall", low: "Short", high: "Tall", start: 50 },
  { does: "wide", label: "Wide", low: "Thin", high: "Wide", start: 50 },
  { does: "place", label: "Move part", low: "Back", high: "Front", start: 50 },
];

function normalizeKnobs(raw) {
  const list = Array.isArray(raw) ? raw : [];
  return KNOBS.map((fallback) => {
    const k = list.find((x) => x?.does === fallback.does) || {};
    const label = text(k.label, fallback.label, 18);
    return {
      label,
      does: fallback.does,
      low: text(k.low, fallback.low, 14),
      high: text(k.high, fallback.high, 14),
      start: num(k.start, fallback.start, 0, 100),
      up: text(k.up, fallback.does === "place" ? "The part slides along." : `${label} went up. Look at the shape!`, 140),
      down: text(k.down, fallback.does === "place" ? "The part slides back." : `${label} went down. Look at the shape!`, 140),
    };
  });
}

const clashes = (a, b) => CLASHES.some((g) => g.includes(a) && g.includes(b));

// The 4 parts: the body, then 3 parts with 3 different jobs that matter for the test,
// each drawn as a different asset part.
export function normalizeParts(raw, action, thing) {
  const list = Array.isArray(raw) ? raw : [];
  const allowed = ACTION_JOBS[action];
  const body = list[0] || {};
  const out = [{
    label: text(body.label, thing.charAt(0).toUpperCase() + thing.slice(1), 20),
    job: "hold",
    does: text(body.does, JOB_WORDS.hold, 160),
    without: "",
  }];
  const usedJobs = new Set(), usedKinds = [];
  const rest = list.slice(1, 4);
  for (let i = 0; i < 3; i++) {
    const p = rest[i] || {};
    let job = pick(p.job, allowed, null);
    if (!job || usedJobs.has(job)) job = allowed.find((j) => !usedJobs.has(j));
    usedJobs.add(job);
    let kind = p.kind in ASSET_PARTS ? p.kind : DEFAULT_KIND[action][job];
    if (usedKinds.some((k) => k === kind || clashes(k, kind))) {
      kind = [DEFAULT_KIND[action][job], ...Object.keys(ASSET_PARTS)].find((k) => !usedKinds.some((u) => u === k || clashes(u, k)));
    }
    usedKinds.push(kind);
    const fallbackLabel = kind.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());
    out.push({
      label: text(p.job === job ? p.label : "", fallbackLabel, 20),
      kind,
      job,
      does: text(p.job === job ? p.does : "", JOB_WORDS[job], 160),
      without: text(p.job === job ? p.without : "", WITHOUT[job], 120),
    });
  }
  return out;
}

export function normalizeBuildIt(raw = {}) {
  const c = raw.content || {};
  const ctl = raw.controls || {};
  const thing = text(c.thing, "machine", 24).toLowerCase();
  const action = pick(c.action, ACTION_IDS, pick(ctl.ignite?.does, ACTION_IDS, "drive"));
  // The AI sends the body on its own and 3 parts; a saved Spark keeps all 4 in parts.
  const parts = normalizeParts(c.body ? [c.body, ...(Array.isArray(c.parts) ? c.parts : [])] : c.parts, action, thing);
  const machineRaw = findAsset(raw.assets, "machine") || raw.assets?.[0] || { preset: "box", color: "#FF7A1A", accent: "#1B2A4A" };
  // The machine's parts are exactly parts 2 to 4, kept where the AI put them.
  const rawParts = Array.isArray(machineRaw.parts) ? machineRaw.parts : [];
  const assetParts = parts.slice(1).map((p) => rawParts.find((q) => q?.kind === p.kind) || { kind: p.kind });
  const machine = normalizeAsset({ ...machineRaw, parts: assetParts }, { id: "machine", role: "machine", name: thing });
  // A part the shared renderer dropped (it can't happen with the checks above) falls back to its usual spot.
  for (const p of parts.slice(1)) {
    if (!machine.parts.some((q) => q.kind === p.kind)) machine.parts.push({ kind: p.kind, at: ASSET_PARTS[p.kind].at[machine.orientation] });
  }
  return {
    title: text(raw.title, "Build Lab", 32),
    content: {
      thing,
      action,
      stage: pick(c.stage, Object.keys(STAGES), "sky"),
      tryThis: text(c.tryThis, "Tap each part to see what it does.", 70),
      panelTitle: text(c.panelTitle, "PARTS", 18).toUpperCase(),
      parts,
      reveal: {
        title: text(c.reveal?.title, "TEST RUN", 22).toUpperCase(),
        text: text(c.reveal?.text, "Press Ignite to test your build.", 160),
        after: text(c.reveal?.after, "It works! Now try a what if.", 160),
      },
      fact: text(c.fact, "", 180),
    },
    controls: {
      joystick: { label: text(ctl.joystick?.label, "Look around", 22), does: "cursor" },
      knobs: normalizeKnobs(ctl.knobs),
      buttons: parts.map((p, i) => ({ label: p.label, does: i === 0 ? "body" : p.kind })),
      ignite: { label: text(ctl.ignite?.label, "Test it!", 14), does: action },
    },
    assets: [machine],
  };
}

// ---------- Steps 2 and 3 ----------
// {
//   "build": { "guides": [ { "say": "Start with the car: it's where the riders sit.", "why": "…" } x4 ] },
//   "test":  { "goal": "Get the car to the station!", "after": "…" }
// }
export function normalizeBuildItSteps(raw = {}, spark = {}) {
  const parts = spark?.content?.parts || normalizeParts([], "drive", "machine");
  const guides = Array.isArray(raw.build?.guides) ? raw.build.guides : [];
  return {
    build: {
      guides: parts.map((p, i) => ({
        say: text(guides[i]?.say, i === 0 ? `Start with the ${p.label.toLowerCase()}.` : `Now add the ${p.label.toLowerCase()}.`, 90),
        why: text(guides[i]?.why, p.does, 160),
      })),
    },
    test: {
      goal: text(raw.test?.goal, `Test your ${spark?.content?.thing || "build"}!`, 80),
      after: text(raw.test?.after, "Now try a what if: take a part away and guess what happens.", 140),
    },
  };
}

// ---------- What the kid made ----------
// { "tall": 60, "wide": 40, "at": [50, 70, 20], "built": 4, "met": [0, 1, 2, 3], "tried": ["power"], "stars": 1 }
export function normalizeBuildItMade(raw = {}, spark = {}) {
  const knobs = spark?.controls?.knobs || [];
  const startOf = (does) => knobs.find((k) => k.does === does)?.start ?? 50;
  const parts = spark?.content?.parts || [];
  const jobs = parts.slice(1).map((p) => p.job);
  const machine = findAsset(spark?.assets, "machine");
  const at = Array.isArray(raw.at) ? raw.at : [];
  return {
    tall: num(raw.tall, startOf("tall"), 0, 100),
    wide: num(raw.wide, startOf("wide"), 0, 100),
    at: [0, 1, 2].map((i) => num(at[i], Math.round((machine?.parts[i]?.at ?? 0.5) * 100), 0, 100)),
    built: num(raw.built, 0, 0, 4),
    met: [...new Set((Array.isArray(raw.met) ? raw.met : []).filter((v) => Number.isInteger(v) && v >= 0 && v <= 3))].sort(),
    tried: [...new Set((Array.isArray(raw.tried) ? raw.tried : []).filter((j) => jobs.includes(j)))],
    stars: num(raw.stars, 0, 0, 3),
  };
}

// The machine as the kid built it: their shape and part spots, and only the parts added so far.
export function builtMachine(spark, made, { upTo = 4, without = null } = {}) {
  const machine = structuredClone(findAsset(spark.assets, "machine"));
  const parts = spark.content.parts;
  machine.parts = machine.parts
    .map((p, i) => ({ ...p, at: (made?.at?.[i] ?? p.at * 100) / 100 }))
    .filter((p, i) => i + 1 < upTo && parts[i + 1]?.kind === p.kind && parts[i + 1].job !== without);
  return machine;
}

// The knob shape moves (shared asset pose) for the kid's tall and wide.
export function buildPose(made) {
  return { moves: { "stretch-tall": (made?.tall ?? 50) / 100, "stretch-wide": (made?.wide ?? 50) / 100 } };
}
