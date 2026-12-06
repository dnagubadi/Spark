// Build It: whatever the AI sends, a Build It Spark has a body plus 3 parts with 3
// different jobs, drawn with menu parts; saved builds are clamped; and in the real
// physics every full build passes its test while taking away any part makes it fail.
import { test } from "node:test";
import assert from "node:assert/strict";

import { normalizeBuildIt, normalizeBuildItMade, builtMachine, buildPose } from "../shared/build-it/normalize.js";
import { ACTION_IDS, ACTION_JOBS, PART_JOBS, KNOB_IDS, STAGES } from "../shared/build-it/menu.js";
import { PARTS as ASSET_PARTS, CLASHES } from "../shared/assets/menu.js";
import { findAsset } from "../shared/assets/normalize.js";
import { outline } from "../shared/assets/geometry.js";
import { runTest } from "../shared/build-it/test-sim.js";
import { BUILD_IT_SCHEMA, BUILD_IT_STEPS_SCHEMA } from "../shared/build-it/prompts.js";
import { createSpark, normalizeSpark } from "../shared/spark-format.js";
import { offlineDraft, offlineSteps } from "../shared/offline.js";
import { checkJSON, keywordsIn, KNOWN_KEYWORDS } from "../server/check-json.js";

const clash = (a, b) => CLASHES.some((g) => g.includes(a) && g.includes(b));

function checkParts(b) {
  const { parts, action } = b.content;
  assert.equal(parts.length, 4);
  assert.equal(parts[0].job, "hold");
  const jobs = parts.slice(1).map((p) => p.job);
  assert.equal(new Set(jobs).size, 3, "3 different jobs");
  for (const j of jobs) assert.ok(ACTION_JOBS[action].includes(j), `${j} fits ${action}`);
  const kinds = parts.slice(1).map((p) => p.kind);
  for (const k of kinds) assert.ok(k in ASSET_PARTS, k);
  for (let i = 0; i < 3; i++) for (let k = i + 1; k < 3; k++) assert.ok(kinds[i] !== kinds[k] && !clash(kinds[i], kinds[k]), `${kinds[i]} / ${kinds[k]}`);
  const machine = findAsset(b.assets, "machine");
  assert.deepEqual(machine.parts.map((p) => p.kind), kinds, "the drawing has exactly parts 2 to 4");
  assert.deepEqual(b.controls.knobs.map((k) => k.does), KNOB_IDS);
  assert.deepEqual(b.controls.buttons.map((x) => x.label), parts.map((p) => p.label));
  assert.equal(b.controls.ignite.does, action);
}

test("junk from the AI becomes a safe Build It Spark", () => {
  for (const raw of [{}, { content: { action: "explode", parts: "nope" } }, {
    content: {
      thing: "Rollercoaster car", action: "drive", stage: "lava-moon",
      body: { label: "Car", does: "Holds the riders." },
      parts: [
        { label: "Wheels", kind: "wheels", job: "move", does: "Roll on the track.", without: "Stuck." },
        { label: "More wheels", kind: "wheels", job: "move" },
        { label: "Laser", kind: "laser", job: "attack" },
      ],
    },
    controls: { knobs: [{ does: "gravity" }], ignite: { does: "fly" } },
    assets: [{ role: "machine", parts: [{ kind: "wheels", at: 9 }] }],
  }]) {
    const b = normalizeBuildIt(raw);
    assert.ok(ACTION_IDS.includes(b.content.action));
    assert.ok(b.content.stage in STAGES);
    checkParts(b);
  }
  const b = normalizeBuildIt({ content: { action: "drive", body: { label: "Car" }, parts: [{ label: "Wheels", kind: "wheels", job: "move", does: "Roll." }] } });
  assert.equal(b.content.parts[1].label, "Wheels");
  assert.equal(b.content.parts[1].does, "Roll.");
});

test("made is cleaned, and a built machine only shows the parts built so far", () => {
  const sp = createSpark({ topic: "rockets", journey: "build-it", body: offlineDraft("build-it", "rockets") });
  sp.made = normalizeBuildItMade({ tall: 900, wide: -4, at: ["x", 2, 0.5, 7], built: 12, met: [0, 0, 9, 2], tried: ["power", "laser"], stars: 9 }, sp);
  assert.equal(sp.made.tall, 100);
  assert.equal(sp.made.wide, 0);
  assert.equal(sp.made.at.length, 3);
  assert.equal(sp.made.built, 4);
  assert.ok(sp.made.met.every((i) => i >= 0 && i <= 3));
  assert.deepEqual(sp.made.tried, ["power"]);
  assert.equal(sp.made.stars, 3);
  assert.equal(builtMachine(sp, sp.made, { upTo: 2 }).parts.length, 1);
  assert.equal(builtMachine(sp, sp.made).parts.length, 3);
  assert.equal(builtMachine(sp, sp.made, { without: sp.content.parts[1].job }).parts.length, 2);
  const back = normalizeSpark(JSON.parse(JSON.stringify(sp)));
  assert.deepEqual(back.made, sp.made);
  assert.deepEqual(back.content, sp.content);
  assert.deepEqual(back.assets, sp.assets);
});

const TOPICS = ["rollercoasters", "volcanoes", "rockets", "bridges", "planes", "boats", "robots", "dogs", "castles", "pizza"];

test("offline topics get starters with real parts, and the template works for anything", () => {
  const sparks = TOPICS.map((t) => createSpark({ topic: t, journey: "build-it", body: offlineDraft("build-it", t) }));
  for (const sp of sparks) checkParts(sp);
  const action = Object.fromEntries(sparks.map((sp, i) => [TOPICS[i], sp.content.action]));
  assert.equal(action.rollercoasters, "drive");
  assert.equal(action.volcanoes, "erupt");
  assert.equal(action.rockets, "launch");
  assert.equal(action.bridges, "carry");
  assert.equal(action.boats, "float");
  assert.equal(action.robots, "walk");
});

test("the test: every full build works, and taking any part away makes it fail", () => {
  for (const t of TOPICS) {
    const sp = createSpark({ topic: t, journey: "build-it", body: offlineDraft("build-it", t) });
    const made = normalizeBuildItMade({ built: 4 }, sp);
    const hull = outline(builtMachine(sp, made), buildPose(made), 100);
    const jobs = sp.content.parts.slice(1).map((p) => p.job);
    const { action } = sp.content;
    for (const seed of [7, 3]) {
      const full = runTest({ action, jobs, hull, seed });
      assert.ok(full.ok, `${t} full build (${full.why})`);
      for (const j of jobs) assert.ok(!runTest({ action, jobs, removed: j, hull, seed }).ok, `${t} without ${j}`);
    }
  }
});

test("Build It schemas: known keywords, menu enums, and valid samples pass", () => {
  for (const s of [BUILD_IT_SCHEMA, BUILD_IT_STEPS_SCHEMA]) for (const key of keywordsIn(s)) assert.ok(KNOWN_KEYWORDS.has(key), key);
  const body = offlineDraft("build-it", "rollercoasters");
  assert.deepEqual(checkJSON(body, BUILD_IT_SCHEMA), []);
  const sp = createSpark({ topic: "rollercoasters", journey: "build-it", body });
  assert.deepEqual(checkJSON(offlineSteps(sp), BUILD_IT_STEPS_SCHEMA), []);
  const part = BUILD_IT_SCHEMA.properties.content.properties.parts.items.properties;
  assert.deepEqual(part.kind.enum, Object.keys(ASSET_PARTS));
  assert.deepEqual(part.job.enum, PART_JOBS);
  assert.deepEqual(BUILD_IT_SCHEMA.properties.content.properties.action.enum, ACTION_IDS);
});
