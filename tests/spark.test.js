// Run with: npm test
// These check the rule that matters most: whatever comes back from the AI, a
// Spark only ever uses moves from the coded menu.

import { test } from "node:test";
import assert from "node:assert/strict";

import { normalizeChangeIt } from "../shared/change-it/normalize.js";
import { KNOB_IDS, BUTTON_IDS, PATTERNS, STICKERS } from "../shared/change-it/menu.js";
import { MAX_PARTS } from "../shared/assets/menu.js";
import { createSpark, normalizeSpark } from "../shared/spark-format.js";
import { normalizeRank, looksUnsafe } from "../shared/rank.js";
import { offlineRank, offlineDraft, singular } from "../shared/offline.js";
import { JOURNEY_IDS } from "../shared/journeys.js";
import { CHANGE_IT_SCHEMA, RANK_SCHEMA } from "../shared/prompts.js";

test("off-menu AI output is replaced with menu moves", () => {
  const out = normalizeChangeIt({
    title: "x".repeat(200),
    content: { shape: { base: "spaceship", parts: ["laser", "lid", "lid", "face", "legs", "wings"], stand: "lava", color: "red" } },
    controls: {
      knobs: [{ does: "explode" }, { does: "stretch-tall" }, { does: "stretch-tall" }],
      buttons: [{ does: "delete", value: "?" }, { does: "pattern", value: "plaid" }, { does: "sticker", value: "skull" }],
      ignite: { does: "nuke" },
      joystick: { does: "fly" },
    },
  });
  assert.equal(out.title.length, 32);
  // (An old-style content.shape: it becomes the hero asset.)
  const hero = out.assets[0];
  assert.equal(hero.preset, "vase");
  assert.equal(out.content.stand, "plate");
  assert.equal(hero.color, "#2F6FED");
  assert.deepEqual(hero.parts.map((p) => p.kind), ["lid", "face", "legs", "wings"]);
  assert.ok(hero.parts.length <= MAX_PARTS);
  const moves = out.controls.knobs.map((k) => k.does);
  assert.ok(moves.every((m) => KNOB_IDS.includes(m)));
  assert.equal(new Set(moves).size, 3, "three knobs, three different moves");
  assert.equal(out.controls.buttons.length, 4);
  for (const b of out.controls.buttons) {
    assert.ok(BUTTON_IDS.includes(b.does));
    if (b.does === "pattern") assert.ok(PATTERNS.includes(b.value));
    if (b.does === "sticker") assert.ok(STICKERS.includes(b.value));
    if (b.does === "color") assert.match(b.value, /^#[0-9A-F]{6}$/);
  }
  assert.equal(out.controls.ignite.does, "sparkle");
  assert.equal(out.controls.joystick.does, "spin");
});

test("a Spark round-trips through the Spark format", () => {
  const spark = createSpark({ topic: "pottery", journey: "change-it", body: offlineDraft("change-it", "pottery"), source: "offline" });
  assert.equal(spark.format, "spark/1");
  assert.equal(spark.title, "Spin a Pot");
  assert.deepEqual(spark.draft.controls, spark.controls);
  const again = normalizeSpark(JSON.parse(JSON.stringify(spark)));
  assert.deepEqual(again.controls, spark.controls);
  assert.throws(() => normalizeSpark({ format: "nope" }));
  assert.throws(() => createSpark({ topic: "x", journey: "catch-it", body: {} }), /No coded framework/);
});

test("ranking always lists all five journeys, best first", () => {
  const r = normalizeRank({ ok: true, ideas: [{ journey: "hear-it", fit: 5, title: "Band", pitch: "Play" }, { journey: "fake", fit: 5 }] }, "drums");
  assert.deepEqual(r.ideas.map((i) => i.journey).sort(), [...JOURNEY_IDS].sort());
  assert.equal(r.ideas[0].journey, "hear-it");
  assert.ok(r.ideas.every((i, n) => n === 0 || r.ideas[n - 1].fit >= i.fit));
});

test("unsafe topics get a gentle try-another", () => {
  assert.equal(looksUnsafe("guns"), true);
  assert.equal(looksUnsafe("volcanoes"), false);
  assert.equal(offlineRank("pottery").ok, true);
  assert.equal(normalizeRank({ ok: true, ideas: [] }, "a bomb").ok, false);
});

test("offline drafts exist for any topic", () => {
  for (const t of ["pottery", "cake", "robots", "a water bottle", "sea turtles", ""]) {
    const s = createSpark({ topic: t, journey: "change-it", body: offlineDraft("change-it", t) });
    assert.equal(s.controls.knobs.length, 3);
  }
});

test("AI schemas only offer menu values", () => {
  const knob = CHANGE_IT_SCHEMA.properties.controls.properties.knobs.items.properties.does;
  assert.deepEqual(knob.enum, KNOB_IDS);
  assert.deepEqual(RANK_SCHEMA.properties.ideas.items.properties.journey.enum, JOURNEY_IDS);
});

// ---- Station guard (server/claude.js) ----
// On the live site, only the unlocked station may spend AI credit.
import { checkStation, isLocked } from "../server/claude.js";

const stationRequest = (headers = {}) => new Request("https://x.pages.dev/api/rank", { headers });
const kindOf = (fn) => {
  try {
    fn();
    return "allowed";
  } catch (err) {
    return err.kind;
  }
};

test("no station code set: everything is allowed", () => {
  assert.equal(kindOf(() => checkStation(stationRequest(), {})), "allowed");
  assert.equal(isLocked(stationRequest(), {}), false);
});

test("wrong or missing station code is rejected as station_locked", () => {
  const env = { SPARK_STATION_CODE: "comet-clay-river" };
  assert.equal(kindOf(() => checkStation(stationRequest(), env)), "station_locked");
  assert.equal(kindOf(() => checkStation(stationRequest({ "x-spark-station": "nope" }), env)), "station_locked");
  try {
    checkStation(stationRequest(), env);
  } catch (err) {
    assert.equal(err.status, 401);
  }
});

test("the right station code is allowed", () => {
  const env = { SPARK_STATION_CODE: "comet-clay-river" };
  const req = stationRequest({ "x-spark-station": "comet-clay-river", origin: "https://x.pages.dev" });
  assert.equal(kindOf(() => checkStation(req, env)), "allowed");
  assert.equal(isLocked(req, env), false);
});

test("a request from another website is rejected as wrong_origin", () => {
  const req = stationRequest({ origin: "https://evil.example" });
  assert.equal(kindOf(() => checkStation(req, {})), "wrong_origin");
  try {
    checkStation(req, {});
  } catch (err) {
    assert.equal(err.status, 403);
  }
});

// ---- Checking the AI's JSON ourselves (server/check-json.js) ----
import { checkJSON, forAPI, keywordsIn, KNOWN_KEYWORDS } from "../server/check-json.js";

const goodRank = () => ({
  ok: true,
  topic: "pottery",
  ideas: JOURNEY_IDS.map((journey, i) => ({ journey, fit: 5 - i, title: "Clay pot", pitch: "Shape a pot." })),
});

test("checkJSON knows every keyword our schemas use", () => {
  for (const schema of [RANK_SCHEMA, CHANGE_IT_SCHEMA]) {
    for (const key of keywordsIn(schema)) assert.ok(KNOWN_KEYWORDS.has(key), `checkJSON doesn't handle "${key}"`);
  }
});

test("a reply that matches the schema passes", () => {
  assert.deepEqual(checkJSON(goodRank(), RANK_SCHEMA), []);
});

test("checkJSON catches missing, extra, off-menu and wrong-type fields", () => {
  const missing = goodRank();
  delete missing.topic;
  assert.match(checkJSON(missing, RANK_SCHEMA).join(), /topic is missing/);

  const extra = { ...goodRank(), code: "alert(1)" };
  assert.match(checkJSON(extra, RANK_SCHEMA).join(), /code isn't allowed/);

  const offMenu = goodRank();
  offMenu.ideas[0].journey = "write-a-game";
  assert.match(checkJSON(offMenu, RANK_SCHEMA).join(), /journey should be one of/);

  const wrongType = { ...goodRank(), ok: "yes" };
  assert.match(checkJSON(wrongType, RANK_SCHEMA).join(), /ok should be boolean/);

  const notAList = { ...goodRank(), ideas: "five ideas" };
  assert.match(checkJSON(notAList, RANK_SCHEMA).join(), /ideas should be array/);
});

test("forAPI drops type beside enum and leaves the original alone", () => {
  const sent = forAPI(RANK_SCHEMA);
  assert.equal(sent.properties.ideas.items.properties.journey.type, undefined);
  assert.deepEqual(sent.properties.ideas.items.properties.journey.enum, JOURNEY_IDS);
  assert.equal(sent.properties.topic.type, "string");
  assert.equal(RANK_SCHEMA.properties.ideas.items.properties.journey.type, "string");
});

// ---- Offline template titles (shared/offline.js) ----
test("offline template titles read like English", () => {
  const title = (topic) => offlineDraft("change-it", topic).title;
  assert.equal(title("volcanoes"), "Design a Volcano");
  assert.equal(title("sea turtles"), "Design a Turtle");
  assert.equal(title("octopus"), "Design an Octopus");
  assert.equal(title("puppies"), "Design a Puppy");
  for (const [word, one] of [["boxes", "box"], ["glass", "glass"], ["tennis", "tennis"], ["cats", "cats"], ["dinosaurs", "dinosaur"]]) {
    assert.equal(singular(word), one, word);
  }
});
