// Run with: npm test
// Shared assets: whatever the AI sends for a thing's look, the asset that comes out
// only uses menu parts, a sensible profile and real colors, and old saves still work.

import { test } from "node:test";
import assert from "node:assert/strict";

import { normalizeAsset, cleanProfile, assetFromShape, heroOf } from "../shared/assets/normalize.js";
import { PART_IDS, MAX_PARTS, PROFILE, ASPECT, SHAPE_IDS } from "../shared/assets/menu.js";
import { bodyShape, outline, bounds, presetSamples, convexHull } from "../shared/assets/geometry.js";
import { assetSchema } from "../shared/assets/prompt.js";
import { normalizeChangeIt } from "../shared/change-it/normalize.js";
import { createSpark, normalizeSpark } from "../shared/spark-format.js";
import { offlineDraft } from "../shared/offline.js";
import { CHANGE_IT_SCHEMA } from "../shared/prompts.js";
import { checkJSON } from "../server/check-json.js";

const SHARK = {
  role: "hero", name: "Shark", preset: "custom", orientation: "lying",
  profile: [0.15, 0.45, 0.8, 1.0, 0.95, 0.7, 0.4, 0.2], aspect: 3,
  parts: [{ kind: "fin-top", at: 0.55 }, { kind: "tail-fin", at: 0 }, { kind: "face", at: 1 }],
  color: "#6fa8dc", accent: "#2E5E8C", belly: "#EAF4FF",
};

test("a good asset comes through as it was sent", () => {
  const a = normalizeAsset(SHARK);
  assert.equal(a.preset, "custom");
  assert.equal(a.orientation, "lying");
  assert.equal(a.name, "shark");
  assert.deepEqual(a.profile, SHARK.profile);
  assert.equal(a.aspect, 3);
  assert.deepEqual(a.parts.map((p) => p.kind), ["fin-top", "tail-fin", "face"]);
  assert.equal(a.color, "#6FA8DC");
  assert.equal(a.belly, "#EAF4FF");
});

test("short, long and silly profiles are resampled and clamped", () => {
  const short = cleanProfile([0.2, 0.9, 0.4]);
  assert.equal(short.length, PROFILE.min);
  const long = cleanProfile(Array.from({ length: 40 }, (_, i) => 0.1 + (i % 5) / 5));
  assert.equal(long.length, PROFILE.max);
  const silly = cleanProfile([-3, 99, "x", 0.5, 2, 0.001, NaN, 4]);
  assert.ok(silly.every((v) => v >= PROFILE.low && v <= PROFILE.high));
  assert.equal(Math.max(...silly), 1, "the widest point is 1");
  assert.equal(cleanProfile([1]), null);
  assert.equal(cleanProfile("wide"), null);
});

test("no usable profile falls back to a preset", () => {
  const a = normalizeAsset({ preset: "custom", profile: [] });
  assert.equal(a.preset, "round");
  assert.equal(a.profile.length, 10);
  assert.equal(normalizeAsset({ preset: "bottle" }).preset, "bottle");
  assert.equal(normalizeAsset({ preset: "spaceship", profile: [0.3, 0.6, 1, 0.6, 0.3, 0.2] }).preset, "custom");
  assert.ok(SHAPE_IDS.includes(normalizeAsset("junk").preset));
});

test("parts: menu only, no repeats, no clashes, at most 4, positions clamped", () => {
  const a = normalizeAsset({
    orientation: "upright",
    parts: ["laser", { kind: "tail" }, { kind: "tail-fin", at: 0 }, "ears", { kind: "horns" }, { kind: "ears", at: 0.2 },
      { kind: "face", at: 7 }, { kind: "wings", at: -2 }, { kind: "legs" }],
  });
  assert.ok(a.parts.length <= MAX_PARTS);
  assert.ok(a.parts.every((p) => PART_IDS.includes(p.kind) && p.at >= 0 && p.at <= 1));
  assert.deepEqual(a.parts.map((p) => p.kind), ["tail", "ears", "face", "wings"]);
  assert.equal(a.parts[0].at, 0.2, "a part with no spot gets its usual spot");
  assert.equal(a.parts[2].at, 1);
  assert.equal(a.parts[3].at, 0);
});

test("bad colors and aspect fall back", () => {
  const a = normalizeAsset({ color: "red", accent: 12, belly: "nope", aspect: 900 });
  assert.equal(a.color, "#2F6FED");
  assert.equal(a.accent, "#1B2A4A");
  assert.equal(a.belly, "");
  assert.equal(a.aspect, ASPECT.max);
});

test("an old Change It save (content.shape) becomes a hero asset that draws the same", () => {
  const old = {
    title: "Spin a Pot",
    content: { thing: "pot", shape: { base: "bottle", parts: ["lid", "face"], stand: "wheel", color: "#2f6fed", accent: "#1B2A4A" } },
    controls: {},
  };
  const out = normalizeChangeIt(old);
  assert.equal(out.content.shape, undefined);
  assert.equal(out.content.stand, "wheel");
  const hero = out.assets[0];
  assert.equal(hero.role, "hero");
  assert.equal(hero.preset, "bottle");
  assert.equal(hero.orientation, "upright");
  assert.deepEqual(hero.parts, [{ kind: "lid", at: 1 }, { kind: "face", at: 0.55 }]);
  assert.equal(hero.color, "#2F6FED");
  // Same size as the old drawing: a bottle is 1.1 units tall and 0.62 wide at neutral knobs.
  const shape = bodyShape(hero, {}, 100);
  assert.ok(Math.abs(shape.L - 110) < 0.01);
  assert.ok(Math.abs(shape.W - 62) < 0.01);
  // A whole old saved Spark loads, and its draft migrates too.
  const spark = createSpark({ topic: "pottery", journey: "change-it", body: offlineDraft("change-it", "pottery") });
  const legacy = JSON.parse(JSON.stringify(spark));
  delete legacy.assets;
  legacy.content.shape = { base: "vase", parts: [], stand: "wheel", color: "#2F6FED", accent: "#1B2A4A" };
  delete legacy.content.stand;
  legacy.draft = { title: legacy.title, content: legacy.content, controls: legacy.controls };
  const again = normalizeSpark(legacy);
  assert.equal(heroOf(again).preset, "vase");
  assert.equal(again.content.stand, "wheel");
  assert.deepEqual(again.draft.assets, again.assets);
});

test("Spark format keeps assets through a save and load", () => {
  const spark = createSpark({ topic: "sharks", journey: "change-it", body: offlineDraft("change-it", "sharks") });
  assert.equal(heroOf(spark).orientation, "lying");
  const again = normalizeSpark(JSON.parse(JSON.stringify(spark)));
  assert.deepEqual(again.assets, spark.assets);
});

test("lying bodies are long and flat, upright ones are tall", () => {
  const shark = normalizeAsset(SHARK);
  const box = bounds(outline(shark, {}, 100));
  assert.ok(box.w > box.h * 2, "a shark is longer than it is tall");
  assert.ok(Math.abs(box.y + box.h) < 1, "it rests on the ground (y = 0)");
  const rocket = normalizeAsset({ preset: "custom", orientation: "upright", profile: [0.7, 0.8, 0.8, 0.8, 0.6, 0.2], aspect: 2.6 });
  const rb = bounds(outline(rocket, {}, 100));
  assert.ok(rb.h > rb.w * 1.8);
});

test("every knob move changes a custom lying shape", () => {
  const shark = normalizeAsset(SHARK);
  const base = JSON.stringify(outline(shark, {}, 100));
  for (const [move, v] of [["stretch-tall", 0.9], ["stretch-wide", 0.9], ["bend-sides", 0.9], ["wobble", 0.8], ["taper", 0.9], ["puff-top", 0.8]]) {
    assert.notEqual(JSON.stringify(outline(shark, { moves: { [move]: v } }, 100)), base, move);
  }
});

test("physics outline is convex and finite", () => {
  for (const a of [normalizeAsset(SHARK), assetFromShape({ base: "vase" }), normalizeAsset({ preset: "box" })]) {
    const hull = convexHull(outline(a, {}, 120));
    assert.ok(hull.length >= 3);
    assert.ok(hull.flat().every(Number.isFinite));
  }
  assert.equal(presetSamples("box").every((v) => v === 1), true);
});

test("the AI asset schema only offers menu values, and the worked shark passes it", () => {
  const schema = assetSchema(["hero"]);
  assert.deepEqual(schema.properties.parts.items.properties.kind.enum, PART_IDS);
  assert.deepEqual(checkJSON(SHARK, schema), []);
  assert.ok(CHANGE_IT_SCHEMA.required.includes("assets"));
});

test("a full Change It draft with a hero asset matches the AI schema", () => {
  const body = normalizeChangeIt(offlineDraft("change-it", "sharks"));
  body.assets = body.assets.map(({ id, ...a }) => a); // the AI doesn't send ids
  assert.deepEqual(checkJSON(body, CHANGE_IT_SCHEMA), []);
});
