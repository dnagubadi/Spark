// Hear It: whatever the AI sends, a Hear It Spark only uses menu sounds and effects,
// its lanes are always 3 x 16 small numbers, and step 3 rounds are always playable.
import { test } from "node:test";
import assert from "node:assert/strict";

import { normalizeHearIt, normalizeHearItSteps, normalizeHearItMade } from "../shared/hear-it/normalize.js";
import { SOUND_IDS, EFFECT_IDS, SCALES, VISUALS, REVEALS, SOUNDS, EFFECTS, ROUNDS } from "../shared/hear-it/menu.js";
import { HEAR_IT_SCHEMA, HEAR_IT_STEPS_SCHEMA } from "../shared/hear-it/prompts.js";
import { createSpark, normalizeSpark } from "../shared/spark-format.js";
import { offlineDraft, offlineSteps } from "../shared/offline.js";
import { checkJSON, keywordsIn, KNOWN_KEYWORDS } from "../server/check-json.js";

const lanesOk = (lanes) =>
  lanes.length === 3 && lanes.every((l) => l.length === 16 && l.every((v) => Number.isInteger(v) && v >= -1 && v <= 3));

test("off-menu Hear It output is replaced with menu values", () => {
  const out = normalizeHearIt({
    content: { tempo: 999, scale: "jazz", visual: "laser", lanes: [["x", 9, 2], [1, 2]], stage: "lava" },
    controls: {
      knobs: [{ does: "explode" }, { does: "echo" }, { does: "echo" }],
      buttons: [{ does: "laser", value: 12 }, { does: "bell", value: -3 }],
      ignite: { does: "nuke" },
    },
  });
  assert.equal(out.content.tempo, 140);
  assert.ok(out.content.scale in SCALES);
  assert.ok(out.content.visual in VISUALS);
  assert.ok(lanesOk(out.content.lanes));
  assert.deepEqual(out.content.lanes[0].slice(0, 4), [-1, -1, 2, -1]);
  const effects = out.controls.knobs.map((k) => k.does);
  assert.equal(new Set(effects).size, 3);
  for (const e of effects) assert.ok(EFFECT_IDS.includes(e));
  assert.ok(effects.includes("pitch") || effects.includes("loud"), "wave lesson knob");
  assert.equal(out.controls.buttons.length, 4);
  for (const b of out.controls.buttons) {
    assert.ok(SOUND_IDS.includes(b.does));
    assert.ok(b.value >= 0 && b.value <= 7);
  }
  assert.ok(out.controls.ignite.does in REVEALS);
  assert.equal(out.controls.joystick.does, "cursor");
});

test("an empty lane 1 gets a starter beat so a Spark never starts silent", () => {
  const out = normalizeHearIt({ content: { lanes: [] } });
  assert.ok(out.content.lanes[0].some((v) => v >= 0));
});

test("steps: always 3 playable rounds, never already solved", () => {
  const sp = createSpark({ topic: "storm", journey: "hear-it", body: offlineDraft("hear-it", "thunderstorms") });
  const out = normalizeHearItSteps({ match: { rounds: [{ kind: "copy-beat", pattern: [0] }, { kind: "find-pitch", target: 50, pad: 9 }, { kind: "bogus" }] } }, sp);
  assert.equal(out.match.rounds.length, 3);
  assert.equal(out.stack.facts.length, 3);
  const [beat, pitch, pedal] = out.match.rounds;
  assert.equal(beat.pattern.length, 8);
  assert.ok(beat.pattern.filter((v) => v >= 0).length >= 3);
  assert.equal(pitch.kind, "find-pitch");
  assert.equal(sp.controls.knobs[pitch.knob].does, "pitch");
  assert.ok(pitch.pad <= 3);
  for (const r of [pitch, pedal]) {
    assert.ok(Math.abs(r.target - sp.controls.knobs[r.knob].start) >= 25, "already solved");
    assert.notEqual(sp.controls.knobs[r.knob].does, "speed");
  }
});

test("find-pitch without a pitch knob becomes find-pedal", () => {
  const body = offlineDraft("hear-it", "thunderstorms");
  body.controls.knobs = [
    { label: "A", does: "echo" }, { label: "B", does: "hall" }, { label: "C", does: "loud" },
  ];
  const sp = createSpark({ topic: "x", journey: "hear-it", body });
  const out = normalizeHearItSteps({}, sp);
  assert.ok(!out.match.rounds.some((r) => r.kind === "find-pitch"));
});

test("made is cleaned and a Hear It Spark round-trips", () => {
  const sp = createSpark({ topic: "drums", journey: "hear-it", body: offlineDraft("hear-it", "drums") });
  sp.steps = offlineSteps(sp);
  sp.made = normalizeHearItMade({ lanes: [[1, 1, "x"], "nope"], knobs: [900], stars: 7 }, sp);
  assert.ok(lanesOk(sp.made.lanes));
  assert.equal(sp.made.knobs[0], 100);
  assert.equal(sp.made.stars, 3);
  const back = normalizeSpark(JSON.parse(JSON.stringify(sp)));
  assert.deepEqual(back.made.lanes, sp.made.lanes);
  assert.equal(back.steps.match.rounds.length, 3);
});

test("offline Hear It drafts exist for the expo topics and anything else", () => {
  for (const t of ["drums", "thunderstorms", "birds", "the ocean", "", "popcorn"]) {
    const sp = createSpark({ topic: t, journey: "hear-it", body: offlineDraft("hear-it", t) });
    assert.ok(lanesOk(sp.content.lanes), t);
    assert.ok(sp.content.lanes[0].some((v) => v >= 0), t);
  }
});

test("Hear It schemas only offer menu values and use known keywords", () => {
  const knob = HEAR_IT_SCHEMA.properties.controls.properties.knobs.items;
  assert.deepEqual(knob.properties.does.enum, Object.keys(EFFECTS));
  assert.deepEqual(HEAR_IT_SCHEMA.properties.controls.properties.buttons.items.properties.does.enum, Object.keys(SOUNDS));
  assert.deepEqual(HEAR_IT_STEPS_SCHEMA.properties.match.properties.rounds.items.properties.kind.enum, Object.keys(ROUNDS));
  for (const s of [HEAR_IT_SCHEMA, HEAR_IT_STEPS_SCHEMA]) {
    for (const key of keywordsIn(s)) assert.ok(KNOWN_KEYWORDS.has(key), key);
  }
  const sample = offlineDraft("hear-it", "drums");
  assert.deepEqual(checkJSON(sample, HEAR_IT_SCHEMA), []);
});

// ---------- Topic sounds and pictures ----------
import { existsSync } from "node:fs";
import { VOICES, VOICE_IDS, voiceUrl, findVoice } from "../shared/hear-it/voices.js";
import { ART_IDS, artUrl, findArt } from "../shared/topic-art.js";
import { hearItOfflineDraft } from "../shared/hear-it/offline.js";

test("every recorded voice and topic picture has its file", () => {
  for (const id of VOICE_IDS) {
    if (VOICES[id].synth) continue;
    assert.ok(existsSync(`studio/public${voiceUrl(id)}`), id);
    assert.match(VOICES[id].from, /^https:\/\/www\.freesound\.org\//);
  }
  for (const id of ART_IDS) assert.ok(existsSync(`studio/public${artUrl(id)}`), id);
});

test("topics find a sound and a picture about them", () => {
  const cases = { dogs: ["dog", "dog"], volcanoes: ["rumble", "volcano"], "a thunderstorm": ["thunder", null], dinosaurs: ["roar", "t-rex"], space: ["zap", "ringed-planet"], trains: ["train", "train"] };
  for (const [topic, [voice, art]] of Object.entries(cases)) {
    assert.equal(findVoice(topic), voice, topic);
    if (art) assert.equal(findArt(topic), art, topic);
  }
  assert.equal(findVoice("pizza"), null);
});

test("a Hear It Spark always has its topic sound on a pad", () => {
  const sp = createSpark({ topic: "my dog", journey: "hear-it", body: { content: { thing: "dog" }, controls: { buttons: [{ label: "Boom", does: "drum", value: 0 }] } } });
  assert.equal(sp.content.voice, "dog");
  assert.equal(sp.content.art, "dog");
  assert.equal(sp.controls.buttons[0].does, "voice");
  assert.equal(sp.controls.buttons[0].label, "Bark");
  // An off-menu voice is re-picked from the words; "none" takes voice pads away.
  const odd = createSpark({ topic: "lions", journey: "hear-it", body: { content: { thing: "lion", voice: "kazoo" } } });
  assert.equal(odd.content.voice, "roar");
  const none = createSpark({ topic: "pizza", journey: "hear-it", body: { content: { voice: "none" }, controls: { buttons: [{ label: "X", does: "voice", value: 0 }] } } });
  assert.ok(none.controls.buttons.every((b) => b.does !== "voice"));
  // Round trip keeps the same picture and voice.
  assert.deepEqual(normalizeSpark(odd).content, odd.content);
});

test("offline Hear It drafts use the topic's sound", () => {
  for (const t of ["dogs", "volcano", "birds", "storm", "ocean"]) {
    const sp = createSpark({ topic: t, journey: "hear-it", body: hearItOfflineDraft(t) });
    assert.notEqual(sp.content.voice, "none", t);
    assert.ok(sp.controls.buttons.some((b) => b.does === "voice"), t);
    assert.ok(sp.content.art, t);
  }
});

test("the AI schema offers every voice", () => {
  assert.deepEqual(HEAR_IT_SCHEMA.properties.content.properties.voice.enum, [...VOICE_IDS, "none"]);
});
