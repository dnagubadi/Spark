// Change It: turn whatever came back (from the AI, from a remix, from an old save)
// into a safe, complete Change It Spark body. Anything off-menu is replaced with a
// menu item, every string is trimmed to a sensible length, and missing fields get
// defaults. Run this on every Spark before playing it.

import {
  STANDS, KNOB_IDS, BUTTON_IDS, PATTERNS, STICKERS, JOYSTICK_MOVES, REVEALS, STAGES,
} from "./menu.js";
import { normalizeAsset, assetFromShape, findAsset } from "../assets/normalize.js";

import { text, pick, hex, num } from "../clean.js";

// Kept so older imports of text() from here still work.
export { text };

const DEFAULT_KNOBS = [
  { label: "Height", does: "stretch-tall", low: "Short", high: "Tall" },
  { label: "Width", does: "stretch-wide", low: "Thin", high: "Wide" },
  { label: "Curve", does: "bend-sides", low: "Straight", high: "Round" },
];

const DEFAULT_BUTTONS = [
  { label: "Blue", does: "color", value: "#2F6FED" },
  { label: "Orange", does: "color", value: "#FF7A1A" },
  { label: "Cream", does: "color", value: "#FFF6EA" },
  { label: "Speckles", does: "pattern", value: "speckles" },
];

function normalizeKnobs(raw) {
  const list = Array.isArray(raw) ? raw.slice(0, 3) : [];
  const used = new Set();
  return DEFAULT_KNOBS.map((fallback, i) => {
    const k = list[i] || {};
    let does = pick(k.does, KNOB_IDS, fallback.does);
    // Three knobs, three different moves.
    if (used.has(does)) does = KNOB_IDS.find((m) => !used.has(m));
    used.add(does);
    const label = text(k.label, fallback.label, 18);
    return {
      label,
      does,
      low: text(k.low, fallback.low, 14),
      high: text(k.high, fallback.high, 14),
      start: num(k.start, 50, 0, 100),
      up: text(k.up, `Your ${label.toLowerCase()} went up.`, 140),
      down: text(k.down, `Your ${label.toLowerCase()} went down.`, 140),
    };
  });
}

function buttonValue(does, value, fallback) {
  if (does === "color") return hex(value, fallback.does === "color" ? fallback.value : "#2F6FED");
  if (does === "pattern") return pick(value, PATTERNS, "speckles");
  return pick(value, STICKERS, "star");
}

function normalizeButtons(raw) {
  const list = Array.isArray(raw) ? raw.slice(0, 4) : [];
  return DEFAULT_BUTTONS.map((fallback, i) => {
    const b = list[i] || fallback;
    const does = pick(b.does, BUTTON_IDS, fallback.does);
    return {
      label: text(b.label, fallback.label, 16),
      does,
      value: buttonValue(does, b.value, fallback),
    };
  });
}

// Takes { title, content, controls, assets } in any state and returns a clean copy.
//
// The thing's look is the "hero" asset (shared/assets/). Sparks saved before shared
// assets kept it in content.shape ({ base, parts, stand, color, accent }); those are
// turned into a hero that draws exactly the same, and the stand moves to content.stand.
export function normalizeChangeIt(raw = {}) {
  const c = raw.content || {};
  const ctl = raw.controls || {};
  const thing = text(c.thing, "thing", 20).toLowerCase();
  const heroRaw = findAsset(raw.assets, "hero") || raw.assets?.[0];
  const hero = heroRaw
    ? normalizeAsset(heroRaw, { id: "hero", role: "hero", name: thing })
    : assetFromShape(c.shape, thing);

  return {
    title: text(raw.title, "My Spark", 32),
    content: {
      thing,
      tryThis: text(c.tryThis, "Turn Knob 1 all the way up.", 70),
      stage: pick(c.stage, Object.keys(STAGES), "peach"),
      stand: pick(c.stand ?? c.shape?.stand, Object.keys(STANDS), "plate"),
      panelTitle: text(c.panelTitle, "COLORS", 18).toUpperCase(),
      reveal: {
        title: text(c.reveal?.title, "THE BIG REVEAL", 22).toUpperCase(),
        text: text(c.reveal?.text, "When it looks right, press Ignite.", 160),
        after: text(c.reveal?.after, "Ta-da! It's finished.", 160),
      },
      fact: text(c.fact, "", 180),
    },
    controls: {
      joystick: {
        label: text(ctl.joystick?.label, "Spin it", 22),
        does: pick(ctl.joystick?.does, Object.keys(JOYSTICK_MOVES), "spin"),
      },
      knobs: normalizeKnobs(ctl.knobs),
      buttons: normalizeButtons(ctl.buttons),
      ignite: {
        label: text(ctl.ignite?.label, "Reveal it", 14),
        does: pick(ctl.ignite?.does, Object.keys(REVEALS), "sparkle"),
      },
    },
    assets: [hero],
  };
}

// ---------- Steps 2 and 3 (from /api/steps, or offlineSteps) ----------
//
// {
//   "move": { "facts": [ { "label": "Hot rock", "text": "Lava is rock so hot it flows." } x3 ] },
//   "show": { "challenges": [ { "say": "Make it tall and skinny!", "targets": [90, 10, 50] } x3 ] }
// }
// facts: one pops up for each spark collected in step 2 ("Move it").
// challenges: step 3 ("Show it"). targets are knob values 0..100, one per knob.

export function normalizeChangeItSteps(raw = {}, spark) {
  const knobs = spark?.controls?.knobs || DEFAULT_KNOBS.map((k) => ({ ...k, start: 50 }));
  const facts = Array.isArray(raw?.move?.facts) ? raw.move.facts : [];
  const backup = [
    { label: "Did you know", text: text(spark?.content?.fact, "Every thing is made of tiny parts called atoms.", 140) },
    { label: knobs[0].label, text: text(knobs[0].up, "Bigger things are often stronger.", 140) },
    { label: knobs[1].label, text: text(knobs[1].up, "Shapes change how things work.", 140) },
  ];
  const outFacts = backup.map((b, i) => ({
    label: text(facts[i]?.label, b.label, 18),
    text: text(facts[i]?.text, b.text, 140),
  }));
  const ch = Array.isArray(raw?.show?.challenges) ? raw.show.challenges : [];
  const outCh = [0, 1, 2].map((i) => {
    const c = ch[i] || {};
    const targets = knobs.map((k, j) => num(c.targets?.[j], defaultTarget(i, j), 0, 100));
    // Never already solved: at least one knob is 25+ away from where it starts.
    if (!targets.some((t, j) => Math.abs(t - knobs[j].start) >= 25)) {
      const j = i % 3;
      targets[j] = knobs[j].start > 50 ? Math.max(0, knobs[j].start - 40) : Math.min(100, knobs[j].start + 40);
    }
    return { say: text(c.say, defaultSay(knobs, targets), 60), targets };
  });
  return { move: { facts: outFacts }, show: { challenges: outCh } };
}

function defaultTarget(round, knob) {
  return [[90, 15, 50], [15, 85, 70], [70, 70, 10]][round][knob];
}
function defaultSay(knobs, targets) {
  const words = knobs
    .map((k, j) => (targets[j] > 66 ? k.high : targets[j] < 34 ? k.low : null))
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.toLowerCase());
  return words.length ? `Make it ${words.join(" and ")}!` : "Match the shape!";
}

// ---------- What the kid made in step 1 ----------
// { "values": [45, 80, 20], "color": "#2F6FED", "pattern": "dots", "stickers": ["star"], "stars": 2 }
export function normalizeChangeItMade(raw = {}, spark) {
  const knobs = spark?.controls?.knobs || [];
  const buttons = spark?.controls?.buttons || [];
  const colors = buttons.filter((b) => b.does === "color").map((b) => b.value);
  const start = findAsset(spark?.assets, "hero")?.color || "#2F6FED";
  const color = hex(raw.color, start);
  return {
    values: [0, 1, 2].map((i) => num(raw.values?.[i], knobs[i]?.start ?? 50, 0, 100)),
    color: colors.includes(color) || color === start ? color : start,
    pattern: PATTERNS.includes(raw.pattern) ? raw.pattern : null,
    stickers: (Array.isArray(raw.stickers) ? raw.stickers : []).filter((x) => STICKERS.includes(x)).slice(0, 3),
    stars: num(raw.stars, 0, 0, 3),
  };
}
