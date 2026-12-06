// Explore It: every generated world is playable and the same input makes the same world;
// whatever the AI sends, a Spark only uses menu values and never holds a position.
import { test } from "node:test";
import assert from "node:assert/strict";

import { generateWorld, worldHash, findPath } from "../shared/explore-it/world-gen.js";
import { normalizeExploreIt, normalizeExploreItSteps, normalizeExploreItMade, worldInput } from "../shared/explore-it/normalize.js";
import {
  BIOME_IDS, EXPLORER_IDS, FEATURE_IDS, KNOB_IDS, LANDMARK_IDS, CREATURE_IDS, REVEAL_IDS, BIOMES, FEATURES, LANDMARKS, KNOB_MOVES,
} from "../shared/explore-it/menu.js";
import { mulberry32 } from "../shared/explore-it/seed.js";
import { canWalk } from "../shared/explore-it/tiles.js";
import { EXPLORE_IT_SCHEMA, EXPLORE_IT_STEPS_SCHEMA } from "../shared/explore-it/prompts.js";
import { createSpark, normalizeSpark } from "../shared/spark-format.js";
import { offlineDraft, offlineSteps } from "../shared/offline.js";
import { checkJSON, keywordsIn, KNOWN_KEYWORDS } from "../server/check-json.js";

function randomInput(r) {
  const features = {};
  for (const f of FEATURE_IDS) features[f] = Math.floor(r() * 4);
  const knobs = {};
  for (const k of KNOB_IDS) knobs[k] = Math.round(r() * 100);
  return {
    seed: Math.floor(r() * 1e6),
    biome: BIOME_IDS[Math.floor(r() * BIOME_IDS.length)],
    explorer: EXPLORER_IDS[Math.floor(r() * EXPLORER_IDS.length)],
    knobs,
    features,
  };
}

test("200 random worlds are all playable: 4 landmarks and 3 hidden spots you can walk to, 8+ tiles apart", () => {
  const r = mulberry32(2026);
  for (let n = 0; n < 200; n++) {
    const input = randomInput(r);
    const w = generateWorld(input);
    assert.equal(w.spots.length, 4);
    assert.equal(w.hidden.length, 3);
    assert.ok(canWalk(w.tiles[w.start.y * w.cols + w.start.x], w.mode), `start walkable ${JSON.stringify(input)}`);
    const pts = [...w.spots, ...w.hidden];
    for (let i = 0; i < pts.length; i++) {
      assert.ok(findPath(w, w.start, pts[i]).length > 0, `reachable ${JSON.stringify(input)}`);
      for (let j = i + 1; j < pts.length; j++) {
        assert.ok(Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) >= 8, `spread out ${JSON.stringify(input)}`);
      }
    }
  }
});

test("same input, same world; time only tints; a new seed makes a new world", () => {
  const input = { seed: 48213, biome: "island", explorer: "ranger", knobs: { water: 62, height: 40, wild: 60 }, features: { reef: 2, river: 1 } };
  const a = generateWorld(input);
  const b = generateWorld(structuredClone(input));
  assert.equal(worldHash(a), worldHash(b));
  assert.deepEqual(a.spots, b.spots);
  const night = generateWorld({ ...input, knobs: { ...input.knobs, time: 95 } });
  assert.equal(worldHash(night), worldHash(a));
  assert.notEqual(worldHash(generateWorld({ ...input, seed: 48214 })), worldHash(a));
});

test("knobs do what they say: more water knob, more water", () => {
  const water = (v) => {
    const w = generateWorld({ seed: 5, biome: "island", knobs: { water: v } });
    return w.tiles.filter((t) => t === 0 || t === 1).length;
  };
  assert.ok(water(90) > water(50) && water(50) > water(10));
});

test("a world is made in under 50ms", () => {
  const r = mulberry32(9);
  const t0 = performance.now();
  for (let n = 0; n < 20; n++) generateWorld(randomInput(r));
  assert.ok((performance.now() - t0) / 20 < 50);
});

test("off-menu Explore It output is replaced with menu values", () => {
  const out = normalizeExploreIt({
    content: { biome: "lava", explorer: "dragon" },
    controls: {
      knobs: [{ does: "explode" }, { does: "water" }, { does: "water" }],
      buttons: [{ does: "volcano" }, { does: "river" }, { does: "river" }],
      ignite: { does: "nuke" },
      joystick: { does: "fly" },
    },
    assets: [{ role: "find", preset: "nope" }],
  });
  assert.ok(BIOME_IDS.includes(out.content.biome));
  assert.ok(EXPLORER_IDS.includes(out.content.explorer));
  const knobs = out.controls.knobs.map((k) => k.does);
  assert.equal(new Set(knobs).size, 3);
  knobs.forEach((k) => assert.ok(KNOB_IDS.includes(k)));
  const buttons = out.controls.buttons.map((b) => b.does);
  assert.equal(new Set(buttons).size, 4);
  buttons.forEach((b) => assert.ok(FEATURE_IDS.includes(b)));
  assert.ok(REVEAL_IDS.includes(out.controls.ignite.does));
  assert.equal(out.controls.joystick.does, "walk");
  assert.equal(out.assets.length, 1);
  assert.equal(out.assets[0].role, "find");
});

test("steps: 4 different landmarks, 2 creatures, 3 clues with different landmark answers and one hidden", () => {
  const spark = { content: { biome: "ocean" } };
  const steps = normalizeExploreItSteps({
    walk: {
      landmarks: [{ does: "wreck", label: "Old Ship" }, { does: "wreck" }, { does: "castle" }],
      creatures: [{ does: "swim", label: "Turtle" }, { does: "teleport" }],
    },
    find: { clues: [{ say: "a", answer: "1" }, { say: "b", answer: 1 }, { say: "c", answer: 2 }] },
  }, spark);
  const ids = steps.walk.landmarks.map((l) => l.does);
  assert.equal(ids.length, 4);
  assert.equal(new Set(ids).size, 4);
  ids.forEach((id) => assert.ok(LANDMARK_IDS.includes(id)));
  assert.equal(steps.walk.landmarks[0].label, "Old Ship");
  steps.walk.landmarks.forEach((l) => assert.ok(l.text.length > 10));
  assert.equal(steps.walk.creatures.length, 2);
  steps.walk.creatures.forEach((c) => assert.ok(CREATURE_IDS.includes(c.does)));
  const answers = steps.find.clues.map((c) => c.answer);
  assert.equal(answers.length, 3);
  assert.ok(answers.includes("hidden"));
  const marks = answers.filter((a) => a !== "hidden");
  assert.equal(new Set(marks).size, marks.length);
  marks.forEach((a) => assert.ok(a >= 0 && a <= 3));
  assert.equal(answers[0], 1);
});

test("made is cleaned: seed, knobs, only this Spark's features, visited 0..3", () => {
  const sp = createSpark({ topic: "the ocean", journey: "explore-it", body: offlineDraft("explore-it", "the ocean") });
  const made = normalizeExploreItMade({ seed: "x", knobs: [500, -3], features: { reef: 9, volcano: 2, river: 1 }, visited: [0, 0, 7, 2], stars: 9 }, sp);
  assert.equal(made.seed, 1);
  assert.deepEqual(made.knobs, [100, 0, sp.controls.knobs[2].start]);
  assert.deepEqual(made.features, { reef: 3 });
  assert.deepEqual(made.visited, [0, 2]);
  assert.equal(made.stars, 3);
  // The world rebuilds from these numbers.
  const a = generateWorld(worldInput(sp, made));
  const b = generateWorld(worldInput(sp, normalizeExploreItMade(made, sp)));
  assert.equal(worldHash(a), worldHash(b));
});

test("an Explore It Spark survives a round trip (save, share link, load)", () => {
  const sp = createSpark({ topic: "the Moon", journey: "explore-it", body: offlineDraft("explore-it", "the Moon") });
  sp.steps = offlineSteps(sp);
  sp.made = { seed: 7, knobs: [10, 20, 30], features: { crater: 2 }, visited: [1], stars: 1 };
  const back = normalizeSpark(JSON.parse(JSON.stringify(sp)));
  assert.deepEqual(back.made, sp.made);
  assert.deepEqual(back.steps, sp.steps);
  assert.equal(back.content.biome, "moon");
});

test("offline Explore It drafts exist for the expo topics and anything else", () => {
  const expect = { "the ocean": "ocean", "the Moon": "moon", rainforests: "forest", "ancient Egypt": "desert", "the Arctic": "ice", caves: "cave", "a castle": "city", volcanoes: "island" };
  for (const [t, biome] of Object.entries(expect)) {
    const sp = createSpark({ topic: t, journey: "explore-it", body: offlineDraft("explore-it", t) });
    assert.equal(sp.content.biome, biome, t);
    const steps = offlineSteps(sp);
    assert.equal(steps.walk.landmarks.length, 4);
    assert.ok(steps.find.clues.some((c) => c.answer === "hidden"));
  }
});

test("Explore It schemas only offer menu values, use known keywords, and never ask for positions", () => {
  const ctl = EXPLORE_IT_SCHEMA.properties.controls.properties;
  assert.deepEqual(ctl.knobs.items.properties.does.enum, Object.keys(KNOB_MOVES));
  assert.deepEqual(ctl.buttons.items.properties.does.enum, Object.keys(FEATURES));
  assert.deepEqual(EXPLORE_IT_SCHEMA.properties.content.properties.biome.enum, Object.keys(BIOMES));
  assert.deepEqual(EXPLORE_IT_STEPS_SCHEMA.properties.walk.properties.landmarks.items.properties.does.enum, Object.keys(LANDMARKS));
  for (const s of [EXPLORE_IT_SCHEMA, EXPLORE_IT_STEPS_SCHEMA]) {
    for (const key of keywordsIn(s)) assert.ok(KNOWN_KEYWORDS.has(key), key);
    const words = JSON.stringify(s);
    for (const bad of ['"x"', '"y"', '"tiles"', '"seed"']) assert.ok(!words.includes(bad), bad);
  }
  assert.deepEqual(checkJSON(offlineDraft("explore-it", "the ocean"), EXPLORE_IT_SCHEMA), []);
  const steps = { walk: { landmarks: [0, 1, 2, 3].map((i) => ({ does: LANDMARK_IDS[i], label: "A", text: "B" })), creatures: [{ does: "swim", label: "C", text: "D" }, { does: "fly", label: "E", text: "F" }] }, find: { clues: [{ say: "a", answer: "0" }, { say: "b", answer: "1" }, { say: "c", answer: "hidden" }] } };
  assert.deepEqual(checkJSON(steps, EXPLORE_IT_STEPS_SCHEMA), []);
});
