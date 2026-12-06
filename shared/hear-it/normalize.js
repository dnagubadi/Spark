// Hear It: turn whatever came back (AI, Remix, a share link) into a safe,
// complete Hear It Spark. Off-menu picks are replaced, numbers are clamped.
//
// Step 1 body (what /api/draft returns):
// {
//   "title": "Storm Band",
//   "content": {
//     "thing": "storm", "voice": "thunder", "art": "cloud-with-lightning-and-rain", "tryThis": "Tap Thunder, then turn Cave up.", "stage": "sky",
//     "tempo": 88, "scale": "spooky", "visual": "rings",
//     "lanes": [[0,-1,-1,-1, 3,-1,-1,-1, 0,-1,0,-1, 3,-1,-1,-1], [-1 x16], [-1 x16]],
//     "panelTitle": "STORM SOUNDS",
//     "reveal": { "title": "THE BIG STORM", "text": "…", "after": "…" },
//     "fact": "Light travels faster than sound, so you see lightning first."
//   },
//   "controls": {
//     "joystick": { "label": "Move around", "does": "cursor" },
//     "knobs": [ { "label": "Cave", "does": "hall", "low": "Small", "high": "Huge", "start": 30, "up": "…", "down": "…" } x3 ],
//     "buttons": [ { "label": "Thunder", "does": "drum", "value": 0 } x4 ],
//     "ignite": { "label": "Play the storm", "does": "stars" }
//   }
// }
// How to read it:
// - lanes: 3 lists of 16 numbers, one per step of the loop. -1 = quiet, 0..3 = play pad 1..4.
//   48 small numbers, so it fits in the Take it home QR code. Lane 1 is the AI's starter beat.
// - buttons[].does is the pad's sound; value is its note: a step 0..7 into the scale.
// - voice: the topic sound (shared/hear-it/voices.js) that "voice" pads play; "none" if no
//   voice fits. art: a picture id from shared/topic-art.js, shown on the stage (or null).
//   Both are re-picked from the topic words when missing, so old Sparks get them too.
// - knobs have the same shape as Change It's, so the control strip works unchanged.

import { text, pick, num, intList } from "../clean.js";
import { VOICES, VOICE_IDS, findVoice } from "./voices.js";
import { findArt } from "../topic-art.js";
import { SOUND_IDS, EFFECT_IDS, SCALES, VISUALS, REVEALS, STAGES, TEMPO, STEPS, LANES, ROUND_IDS } from "./menu.js";

const DEFAULT_BEAT = [0, -1, -1, -1, 0, -1, -1, -1, 0, -1, -1, -1, 0, -1, -1, -1];

const DEFAULT_KNOBS = [
  { label: "Size", does: "pitch", low: "Tiny", high: "Giant" },
  { label: "Echo", does: "echo", low: "Dry", high: "Canyon" },
  { label: "Clear", does: "filter", low: "Muffled", high: "Clear" },
];
const DEFAULT_PADS = [
  { label: "Boom", does: "drum", value: 0 },
  { label: "Tap", does: "tick", value: 4 },
  { label: "Shake", does: "shaker", value: 2 },
  { label: "Ding", does: "bell", value: 5 },
];

export function cleanLanes(raw, { starter = true } = {}) {
  const src = Array.isArray(raw) ? raw : [];
  const lanes = Array.from({ length: LANES }, (_, i) => intList(src[i], STEPS, -1, 3, -1));
  if (starter && lanes[0].every((v) => v === -1)) lanes[0] = [...DEFAULT_BEAT];
  return lanes;
}

function normalizeKnobs(raw) {
  const list = Array.isArray(raw) ? raw.slice(0, 3) : [];
  const used = new Set();
  const knobs = DEFAULT_KNOBS.map((fallback, i) => {
    const k = list[i] || {};
    let does = pick(k.does, EFFECT_IDS, fallback.does);
    if (used.has(does)) does = EFFECT_IDS.find((m) => !used.has(m));
    used.add(does);
    const label = text(k.label, fallback.label, 18);
    return {
      label,
      does,
      low: text(k.low, fallback.low, 14),
      high: text(k.high, fallback.high, 14),
      start: num(k.start, 50, 0, 100),
      up: text(k.up, `${label} went up. Listen to the change!`, 140),
      down: text(k.down, `${label} went down. Listen to the change!`, 140),
    };
  });
  // The wave lesson always has a knob: pitch or loud.
  if (!knobs.some((k) => k.does === "pitch" || k.does === "loud")) {
    knobs[2] = { ...knobs[2], label: "Size", does: "pitch", low: "Tiny", high: "Giant", start: 50,
      up: "Higher! The wave squeezes tighter.", down: "Lower! The wave stretches out." };
  }
  return knobs;
}

function normalizePads(raw, voice) {
  const list = Array.isArray(raw) ? raw.slice(0, 4) : [];
  const pads = DEFAULT_PADS.map((fallback, i) => {
    const b = list[i] || fallback;
    return {
      label: text(b.label, fallback.label, 16),
      does: pick(b.does, SOUND_IDS, fallback.does),
      value: num(b.value, fallback.value, 0, 7),
    };
  });
  // The topic sound is always on a pad (pad 1 unless the Spark put it elsewhere),
  // and with no voice there is nothing for a voice pad to play.
  if (voice === "none") {
    pads.forEach((p, i) => { if (p.does === "voice") p.does = DEFAULT_PADS[i].does; });
  } else if (!pads.some((p) => p.does === "voice")) {
    pads[0] = { label: VOICES[voice]?.call || "Topic", does: "voice", value: 0 };
  }
  return pads;
}

// The topic sound: the Spark's pick if it's on the menu, else the closest match to its words.
export function pickVoice(raw, ...words) {
  if (raw === "none") return "none";
  if (VOICE_IDS.includes(raw)) return raw;
  return findVoice(...words) || "none";
}

export function normalizeHearIt(raw = {}, topic = "") {
  const c = raw.content || {};
  const ctl = raw.controls || {};
  const thing = text(c.thing, "sound", 24);
  const voice = pickVoice(c.voice, thing, topic, raw.title);
  return {
    title: text(raw.title, "Sound Lab", 32),
    content: {
      thing,
      voice,
      art: findArt(c.art, thing, topic, raw.title),
      tryThis: text(c.tryThis, "Tap a pad, then turn Knob 1.", 60),
      stage: pick(c.stage, Object.keys(STAGES), "sky"),
      tempo: num(c.tempo, TEMPO.start, TEMPO.min, TEMPO.max),
      scale: pick(c.scale, Object.keys(SCALES), "happy"),
      visual: pick(c.visual, Object.keys(VISUALS), "waveform"),
      lanes: cleanLanes(c.lanes),
      panelTitle: text(c.panelTitle, "SOUNDS", 18).toUpperCase(),
      reveal: {
        title: text(c.reveal?.title, "THE BIG SHOW", 22).toUpperCase(),
        text: text(c.reveal?.text, "Press Ignite to play your song for everyone.", 160),
        after: text(c.reveal?.after, "What a song! Stack some more.", 160),
      },
      fact: text(c.fact, "", 180),
    },
    controls: {
      joystick: { label: text(ctl.joystick?.label, "Move around", 22), does: "cursor" },
      knobs: normalizeKnobs(ctl.knobs),
      buttons: normalizePads(ctl.buttons, voice),
      ignite: { label: text(ctl.ignite?.label, "Play it", 14), does: pick(ctl.ignite?.does, Object.keys(REVEALS), "stars") },
    },
  };
}

// ---------- Steps 2 and 3 ----------
// {
//   "stack": { "say": "Put the rain on lane 2!",
//              "facts": [ { "label": "Layers", "text": "Real songs stack many sounds." } x3 ] },
//   "match": { "rounds": [
//     { "kind": "copy-beat",  "say": "Copy the storm!",  "pattern": [0,-1,1,-1,0,0,-1,3] },
//     { "kind": "find-pitch", "say": "Find the high zap!", "pad": 3, "knob": 0, "target": 80 },
//     { "kind": "find-pedal", "say": "Make it a cave!",  "pad": 0, "knob": 1, "target": 85 } ] }
// }
// facts: one pops up the first time each lane gets a hit (lane 1, 2, 3).
// rounds: exactly 3, one of each kind, easy to harder. pattern: 8 numbers, -1 = rest,
// 0..3 = a pad, at least 3 hits. knob: which knob the round is about (0..2).
// target: the knob value 0..100 to match; never where the knob starts.

const FALLBACK_PATTERN = [0, -1, 1, -1, 0, -1, 1, -1];

function awayFrom(start, target) {
  if (Math.abs(target - start) >= 25) return target;
  return start > 50 ? Math.max(0, start - 45) : Math.min(100, start + 45);
}

export function normalizeHearItSteps(raw = {}, spark) {
  const knobs = spark?.controls?.knobs || DEFAULT_KNOBS.map((k) => ({ ...k, start: 50 }));
  const pads = spark?.controls?.buttons || DEFAULT_PADS;
  const facts = Array.isArray(raw?.stack?.facts) ? raw.stack.facts : [];
  const backup = [
    { label: "Did you know", text: text(spark?.content?.fact, "Sound is air wiggling back and forth.", 140) },
    { label: "Layers", text: "Real songs stack many sounds, called tracks, on top of each other." },
    { label: "Rhythm", text: "A steady beat helps everyone in a band play together." },
  ];
  const stack = {
    say: text(raw?.stack?.say, `Put ${pads[1].label} on lane 2!`, 60),
    facts: backup.map((b, i) => ({ label: text(facts[i]?.label, b.label, 18), text: text(facts[i]?.text, b.text, 140) })),
  };

  const usable = knobs.map((k, i) => (k.does === "speed" ? -1 : i)).filter((i) => i >= 0);
  const pitchKnob = knobs.findIndex((k) => k.does === "pitch");
  const list = Array.isArray(raw?.match?.rounds) ? raw.match.rounds : [];
  const byKind = Object.fromEntries(ROUND_IDS.map((k) => [k, list.find((r) => r?.kind === k) || { kind: k }]));
  const rounds = ROUND_IDS.map((kind) => {
    const r = byKind[kind];
    const pad = num(r.pad, kind === "find-pitch" ? 3 : 0, 0, 3);
    if (kind === "copy-beat") {
      let pattern = intList(r.pattern, 8, -1, 3, -1);
      if (pattern.filter((v) => v >= 0).length < 3) pattern = [...FALLBACK_PATTERN];
      return { kind, say: text(r.say, "Copy that beat!", 60), pattern };
    }
    let k = kind;
    let knob = kind === "find-pitch" ? pitchKnob : num(r.knob, usable[0] ?? 0, 0, 2);
    if (kind === "find-pitch" && pitchKnob < 0) {
      k = "find-pedal";
      knob = usable[0] ?? 0;
    }
    if (!usable.includes(knob)) knob = usable[0] ?? 0;
    const target = awayFrom(knobs[knob].start, num(r.target, 85, 0, 100));
    const say = text(r.say, k === "find-pitch" ? `Find ${pads[pad].label}'s note!` : `Turn ${knobs[knob].label} to match!`, 60);
    return { kind: k, say, pad, knob, target };
  });
  return { stack, match: { rounds } };
}

// ---------- What the kid made ----------
// { "lanes": [[…16] x3], "knobs": [30, 50, 70], "stars": 2 }
export function normalizeHearItMade(raw = {}, spark) {
  const knobs = spark?.controls?.knobs || [];
  return {
    lanes: cleanLanes(raw.lanes ?? spark?.content?.lanes, { starter: false }),
    knobs: [0, 1, 2].map((i) => num(raw.knobs?.[i], knobs[i]?.start ?? 50, 0, 100)),
    stars: num(raw.stars, 0, 0, 3),
  };
}
