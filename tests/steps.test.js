// The 3-step framework and Change It's steps 2 and 3.
import { test } from "node:test";
import assert from "node:assert/strict";

import { stepState } from "../studio/src/journeys/step-state.js";
import { normalizeChangeItSteps, normalizeChangeItMade } from "../shared/change-it/normalize.js";
import { offlineDraft, offlineSteps } from "../shared/offline.js";
import { createSpark, normalizeSpark } from "../shared/spark-format.js";
import { CHANGE_IT_STEPS_SCHEMA } from "../shared/prompts.js";
import { checkJSON, keywordsIn, KNOWN_KEYWORDS } from "../server/check-json.js";
import { JOURNEYS } from "../shared/journeys.js";

const spark = () => createSpark({ topic: "pottery", journey: "change-it", body: offlineDraft("change-it", "pottery"), source: "offline" });

test("you can't skip ahead, and you can go back", () => {
  let s = stepState({ type: "init" });
  assert.equal(s.current, 0);
  s = stepState({ type: "next" }, s);
  assert.equal(s.current, 0, "not done yet");
  s = stepState({ type: "goTo", index: 2 }, s);
  assert.equal(s.current, 0, "never visited");
  s = stepState({ type: "markDone" }, s);
  s = stepState({ type: "next" }, s);
  assert.equal(s.current, 1);
  s = stepState({ type: "goTo", index: 0 }, s);
  assert.equal(s.current, 0);
  s = stepState({ type: "goTo", index: 1 }, s);
  assert.equal(s.current, 1);
});

test("a saved Spark opens with every step visitable", () => {
  const s = stepState({ type: "restoreSaved" });
  assert.deepEqual(s.visited, [true, true, true]);
  assert.equal(stepState({ type: "goTo", index: 2 }, s).current, 2);
});

test("every journey names 3 steps", () => {
  for (const j of JOURNEYS) assert.equal(j.steps.length, 3, j.id);
});

test("Change It steps: junk becomes 3 facts and 3 challenges that aren't already solved", () => {
  const sp = spark();
  const out = normalizeChangeItSteps({ move: { facts: [{ label: 7 }] }, show: { challenges: [{ targets: [999, -4, "x"] }, { targets: sp.controls.knobs.map((k) => k.start) }] } }, sp);
  assert.equal(out.move.facts.length, 3);
  for (const f of out.move.facts) assert.ok(f.label && f.text);
  assert.equal(out.show.challenges.length, 3);
  for (const c of out.show.challenges) {
    assert.equal(c.targets.length, 3);
    for (const t of c.targets) assert.ok(Number.isInteger(t) && t >= 0 && t <= 100);
    assert.ok(c.targets.some((t, j) => Math.abs(t - sp.controls.knobs[j].start) >= 25), "already solved");
    assert.ok(c.say.length > 0);
  }
  assert.deepEqual(out.show.challenges[0].targets.slice(0, 2), [100, 0]);
});

test("offline steps exist for any Change It Spark", () => {
  for (const t of ["pottery", "volcano", ""]) {
    const sp = createSpark({ topic: t, journey: "change-it", body: offlineDraft("change-it", t) });
    const st = offlineSteps(sp);
    assert.equal(st.move.facts.length, 3);
    assert.equal(st.show.challenges.length, 3);
  }
});

test("made is cleaned: off-menu colors, patterns and stickers are dropped", () => {
  const sp = spark();
  const m = normalizeChangeItMade({ values: [500, "x"], color: "#123456", pattern: "plaid", stickers: ["skull", "star"], stars: 9 }, sp);
  assert.deepEqual(m.values, [100, sp.controls.knobs[1].start, sp.controls.knobs[2].start]);
  assert.equal(m.color, sp.content.shape.color);
  assert.equal(m.pattern, null);
  assert.deepEqual(m.stickers, ["star"]);
  assert.equal(m.stars, 3);
});

test("a Spark with steps, made and bestFit round-trips", () => {
  const sp = { ...spark(), bestFit: "hear-it" };
  sp.steps = offlineSteps(sp);
  sp.made = { values: [10, 20, 30], stars: 2 };
  const back = normalizeSpark(JSON.parse(JSON.stringify(sp)));
  assert.deepEqual(back.made.values, [10, 20, 30]);
  assert.equal(back.steps.show.challenges.length, 3);
  assert.equal(back.bestFit, "hear-it");
  assert.equal(normalizeSpark({ ...sp, bestFit: "laser-tag" }).bestFit, undefined);
});

test("Change It steps schema: known keywords and a valid sample passes", () => {
  for (const key of keywordsIn(CHANGE_IT_STEPS_SCHEMA)) assert.ok(KNOWN_KEYWORDS.has(key), key);
  const sample = { move: { facts: [{ label: "Clay", text: "Clay is mud." }] }, show: { challenges: [{ say: "Tall!", targets: [90, 10, 50] }] } };
  assert.deepEqual(checkJSON(sample, CHANGE_IT_STEPS_SCHEMA), []);
});
