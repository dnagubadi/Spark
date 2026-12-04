// Auto-pick: classify picks one journey, and routing never opens an unbuilt one.
import { test } from "node:test";
import assert from "node:assert/strict";

import { normalizeClassify } from "../shared/rank.js";
import { offlineClassify } from "../shared/offline.js";
import { JOURNEYS, JOURNEY_IDS } from "../shared/journeys.js";
import { CLASSIFY_SCHEMA, classifyPrompt } from "../shared/prompts.js";
import { TOPIC_EXAMPLES } from "../shared/topic-examples.js";
import { checkJSON } from "../server/check-json.js";

const built = (id) => JOURNEYS.find((j) => j.id === id)?.built;

test("an unbuilt best fit routes to the best built journey", () => {
  const unbuilt = JOURNEYS.find((j) => !j.built);
  if (!unbuilt) return; // every journey is built
  const fits = Object.fromEntries(JOURNEY_IDS.map((id) => [id, 1]));
  fits[unbuilt.id] = 5;
  const out = normalizeClassify({ ok: true, topic: "drums", journey: unbuilt.id, fits, hook: "Boom!" }, "drums");
  assert.equal(out.journey, unbuilt.id);
  assert.ok(built(out.route), `route ${out.route} must be built`);
});

test("a built best fit is opened directly", () => {
  const out = normalizeClassify({ ok: true, journey: "change-it", fits: {}, hook: "Hi" }, "pottery");
  assert.equal(out.route, "change-it");
});

test("unsafe or not-ok topics come back ok: false", () => {
  assert.equal(normalizeClassify({ ok: true, journey: "change-it" }, "a gun").ok, false);
  assert.equal(normalizeClassify({ ok: false }, "asdf").ok, false);
});

test("missing fits are filled with 2 and junk journeys are replaced", () => {
  const out = normalizeClassify({ ok: true, journey: "laser-tag", fits: { "hear-it": 9 } }, "x");
  for (const id of JOURNEY_IDS) assert.ok(out.fits[id] >= 1 && out.fits[id] <= 5);
  assert.equal(out.fits["hear-it"], 2);
  assert.ok(JOURNEY_IDS.includes(out.journey));
  assert.ok(built(out.route));
});

test("offline classify uses the worked examples", () => {
  assert.equal(offlineClassify("drums").journey, "hear-it");
  assert.equal(offlineClassify("the moon").journey, "explore-it");
  assert.equal(offlineClassify("toes").journey, "change-it");
  assert.ok(built(offlineClassify("drums").route));
  assert.ok(built(offlineClassify("").route));
});

test("every worked example names a real journey", () => {
  for (const e of TOPIC_EXAMPLES) assert.ok(JOURNEY_IDS.includes(e.journey), e.topic);
});

test("classify schema: journeys enum and a valid sample passes checkJSON", () => {
  assert.deepEqual(CLASSIFY_SCHEMA.properties.journey.enum, JOURNEY_IDS);
  const sample = { ok: true, topic: "drums", journey: "hear-it", fits: Object.fromEntries(JOURNEY_IDS.map((id) => [id, 3])), hook: "Boom!" };
  assert.deepEqual(checkJSON(sample, CLASSIFY_SCHEMA), []);
  assert.match(classifyPrompt("drums").system, /drums -> hear-it/);
});
