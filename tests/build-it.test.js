// Build It: whatever the AI sends, a Build It Spark only uses menu things, pieces and
// knob moves; saved machines are clamped; and every hand-made level is solvable in
// the real physics (the machines below are tested solutions).
import { test } from "node:test";
import assert from "node:assert/strict";

import { normalizeBuildIt, normalizeBuildItSteps, normalizeBuildItMade, cleanBuild } from "../shared/build-it/normalize.js";
import { THING_IDS, PIECE_IDS, KNOB_IDS, GRID, MAX_PIECES, THINGS, PIECES, KNOB_MOVES, TWISTS, REVEALS } from "../shared/build-it/menu.js";
import { LEVELS, LEVEL_IDS, pieceAllowed } from "../shared/build-it/levels.js";
import { simulate, BENCH, knobSettings } from "../shared/build-it/world.js";
import { BUILD_IT_SCHEMA, BUILD_IT_STEPS_SCHEMA } from "../shared/build-it/prompts.js";
import { createSpark, normalizeSpark } from "../shared/spark-format.js";
import { offlineDraft, offlineSteps } from "../shared/offline.js";
import { checkJSON, keywordsIn, KNOWN_KEYWORDS } from "../server/check-json.js";

const TOOLBOX = [{ label: "Ramp", does: "ramp" }, { label: "Curve", does: "curve" }, { label: "Spring", does: "spring" }, { label: "Seesaw", does: "seesaw" }];

// One tested machine per level (piece = index into TOOLBOX). These were picked as the
// sturdiest of many that work: most still work with a piece moved one square, or with
// gravity a bit up or down. If you change a level, find a new machine and paste it here.
const SOLUTIONS = {
  "first-drop": [{ piece: 0, x: 3, y: 5, angle: 30, size: 5 }],
  "over-wall": [{ piece: 1, x: 2, y: 3, angle: 0, size: 6 }, { piece: 0, x: 8, y: 7, angle: 0, size: 4 }],
  "the-shelf": [{ piece: 0, x: 2, y: 3, angle: 30, size: 3 }],
  "the-gap": [{ piece: 1, x: 4, y: 7, angle: -15, size: 6 }, { piece: 0, x: 13, y: 10, angle: -15, size: 3 }],
  zigzag: [{ piece: 0, x: 21, y: 2, angle: -45, size: 6 }, { piece: 0, x: 12, y: 10, angle: -30, size: 3 }],
  "up-high": [{ piece: 2, x: 1, y: 2, angle: 45, size: 3 }],
  "tiny-cup": [{ piece: 1, x: 4, y: 7, angle: -15, size: 6 }, { piece: 0, x: 10, y: 9, angle: -15, size: 4 }],
  "two-floors": [{ piece: 0, x: 19, y: 3, angle: -30, size: 6 }, { piece: 0, x: 10, y: 7, angle: -15, size: 4 }],
};

test("every level is in the grid, and its start and goal are clear of walls", () => {
  assert.equal(LEVEL_IDS.length, 8);
  const inWall = (lv, x, y) => lv.walls.some((w) => x >= w.x && x < w.x + w.w && y >= w.y && y < w.y + w.h);
  for (const [id, lv] of Object.entries(LEVELS)) {
    const { start, goal } = lv;
    assert.ok(start.x >= 0 && start.x < GRID.cols && start.y >= 0 && start.y < GRID.rows, id);
    assert.ok(goal.x >= 0 && goal.x + goal.w <= GRID.cols && goal.y >= 0 && goal.y < GRID.rows, id);
    assert.ok(!inWall(lv, start.x, start.y), `${id} start`);
    for (let x = goal.x; x < goal.x + goal.w; x++) assert.ok(!inWall(lv, x, goal.y), `${id} goal`);
    for (const w of lv.walls) assert.ok(w.x >= 0 && w.y >= 0 && w.x + w.w <= GRID.cols && w.y + w.h <= GRID.rows, `${id} wall`);
  }
  assert.deepEqual(LEVEL_IDS.map((id) => LEVELS[id].difficulty).sort().join(""), "11122233");
});

test("no level is won with an empty board", () => {
  for (const [id, level] of Object.entries(LEVELS)) assert.equal(simulate({ level, toolbox: TOOLBOX, build: [] }).won, false, id);
});

test("every level is solvable: its tested machine gets a ball into the goal", () => {
  for (const [id, level] of Object.entries(LEVELS)) {
    const build = SOLUTIONS[id];
    assert.ok(build, `no solution for ${id}`);
    for (const p of build) assert.ok(pieceAllowed(level, p), `${id} piece in the way`);
    assert.equal(simulate({ level, toolbox: TOOLBOX, build }).won, true, id);
    // Steps 2 and 3 drop the topic as a round body, so the same machine works for any topic.
    assert.equal(simulate({ level, toolbox: TOOLBOX, build, outline: "round" }, "topic").won, true, `${id} (topic)`);
  }
});

test("the test bench drops things without ending", () => {
  const r = simulate({ level: BENCH, toolbox: TOOLBOX, build: [], maxTime: 3 });
  assert.equal(r.won, false);
  assert.ok(r.touched.includes("ramp"));
});

test("off-menu Build It output is replaced with menu values", () => {
  const out = normalizeBuildIt({
    title: "x".repeat(99),
    content: { thing: "Coaster Car", toolbox: [{ label: "A", does: "laser" }, { label: "B", does: "spring" }, { label: "C", does: "spring" }] },
    controls: {
      knobs: [{ does: "gravity" }, { does: "gravity" }, { does: "teleport" }],
      buttons: [{ label: "Car", does: "ball", value: "red" }, { does: "topic" }, {}, {}],
      ignite: { does: "explode" },
    },
    assets: [{ role: "machine", preset: "nope" }],
  });
  assert.equal(out.title.length, 32);
  assert.equal(new Set(out.content.toolbox.map((t) => t.does)).size, 4);
  for (const t of out.content.toolbox) assert.ok(PIECE_IDS.includes(t.does));
  assert.ok(out.content.toolbox.some((t) => t.does === "ramp" || t.does === "curve"));
  assert.equal(new Set(out.controls.knobs.map((k) => k.does)).size, 3);
  for (const k of out.controls.knobs) assert.ok(KNOB_IDS.includes(k.does));
  assert.equal(out.controls.buttons[0].does, "topic");
  assert.equal(out.controls.buttons.filter((b) => b.does === "topic").length, 1);
  for (const b of out.controls.buttons) { assert.ok(THING_IDS.includes(b.does)); assert.match(b.value, /^#[0-9A-F]{6}$/); }
  assert.ok(REVEALS[out.controls.ignite.does]);
  assert.equal(out.assets.length, 1);
  assert.equal(out.assets[0].role, "machine");
});

test("steps: step 2 is easy, rounds are 3 different levels that never get easier", () => {
  const sp = createSpark({ topic: "x", journey: "build-it", body: offlineDraft("build-it", "x") });
  const out = normalizeBuildItSteps({
    build: { level: "two-floors", facts: [{ piece: "ramp", text: "Ramps!" }] },
    run: { rounds: [{ level: "two-floors", twist: "ring-bell" }, { level: "first-drop", twist: "bogus" }, { level: "nope" }] },
  }, sp);
  assert.equal(LEVELS[out.build.level].difficulty, 1);
  assert.equal(out.build.facts.length, 4);
  assert.equal(out.build.facts[0].text, "Ramps!");
  const ids = out.run.rounds.map((r) => r.level);
  assert.equal(new Set([...ids, out.build.level]).size, 4);
  const d = ids.map((id) => LEVELS[id].difficulty);
  assert.ok(d[0] <= d[1] && d[1] <= d[2], d.join());
  for (const r of out.run.rounds) {
    assert.ok(TWISTS[r.twist]);
    if (r.twist === "ring-bell") assert.ok(LEVELS[r.level].bell);
  }
});

test("must-bounce and spring levels need a spring in the toolbox", () => {
  const sp = createSpark({ topic: "marble run", journey: "build-it", body: offlineDraft("build-it", "marble run") });
  assert.ok(!sp.content.toolbox.some((t) => t.does === "spring"));
  const out = normalizeBuildItSteps({ run: { rounds: [{ level: "up-high", twist: "must-bounce" }, { level: "zigzag", twist: "must-bounce" }, { level: "two-floors" }] } }, sp);
  for (const r of out.run.rounds) {
    assert.notEqual(r.level, "up-high");
    assert.notEqual(r.twist, "must-bounce");
  }
});

test("a saved machine is clamped, capped and kept off the start and goal", () => {
  const lv = LEVELS["first-drop"];
  const out = cleanBuild([
    { piece: 0, x: 99, y: -4, angle: 37, size: 40 },
    { piece: 9, x: 3, y: 3 },
    "junk",
    { piece: 1, x: lv.start.x, y: lv.start.y },
    { piece: 1, x: lv.goal.x, y: lv.goal.y },
    ...Array.from({ length: 10 }, (_, i) => ({ piece: 2, x: i, y: 8, angle: 0, size: 3 })),
  ], lv);
  assert.equal(out.length, MAX_PIECES);
  assert.deepEqual(out[0], { piece: 0, x: GRID.cols - 1, y: 0, angle: 30, size: 6 });
  assert.ok(out.every((p) => pieceAllowed(lv, p)));
});

test("a Build It Spark with steps and made round-trips", () => {
  const sp = createSpark({ topic: "rollercoasters", journey: "build-it", body: offlineDraft("build-it", "rollercoasters") });
  sp.steps = offlineSteps(sp);
  sp.made = normalizeBuildItMade({ knobs: [10, 20, 30], build: SOLUTIONS["first-drop"], stars: 2 }, sp);
  const again = normalizeSpark(JSON.parse(JSON.stringify(sp)));
  assert.deepEqual(again.made, sp.made);
  assert.deepEqual(again.steps, sp.steps);
  assert.deepEqual(again.content, sp.content);
});

test("offline topics get their own starters, and the template works for anything", () => {
  const titles = ["rollercoasters", "a marble run", "rockets", "bridges", "volcanoes"].map((t) => createSpark({ topic: t, journey: "build-it", body: offlineDraft("build-it", t) }).title);
  assert.deepEqual(titles, ["Coaster Lab", "Marble Run", "Rocket Lab", "Bridge Builders", "Volcanoes Machine"]);
});

test("knob settings stay in safe ranges", () => {
  const knobs = [{ does: "gravity" }, { does: "bounce" }, { does: "slide" }];
  for (const v of [0, 50, 100]) {
    const s = knobSettings(knobs, [v, v, v]);
    assert.ok(s.gravity >= 0.17 && s.gravity <= 2.5);
    assert.ok(s.bounce >= 0 && s.bounce < 1);
    assert.ok(s.slide > 0 && s.slide <= 0.8);
  }
  assert.equal(knobSettings(knobs, [50, 50, 50]).gravity, 1);
});

test("Build It schemas: known keywords, and valid samples pass", () => {
  for (const s of [BUILD_IT_SCHEMA, BUILD_IT_STEPS_SCHEMA]) for (const key of keywordsIn(s)) assert.ok(KNOWN_KEYWORDS.has(key), key);
  const body = offlineDraft("build-it", "rollercoasters");
  assert.deepEqual(checkJSON(body, BUILD_IT_SCHEMA), []);
  const sp = createSpark({ topic: "rollercoasters", journey: "build-it", body });
  const steps = offlineSteps(sp);
  steps.build = { level: steps.build.level, say: steps.build.say, facts: steps.build.facts };
  assert.deepEqual(checkJSON(steps, BUILD_IT_STEPS_SCHEMA), []);
  assert.deepEqual(BUILD_IT_SCHEMA.properties.content.properties.toolbox.items.properties.does.enum, Object.keys(PIECES));
  assert.deepEqual(BUILD_IT_SCHEMA.properties.controls.properties.buttons.items.properties.does.enum, Object.keys(THINGS));
  assert.deepEqual(BUILD_IT_SCHEMA.properties.controls.properties.knobs.items.properties.does.enum, Object.keys(KNOB_MOVES));
});
