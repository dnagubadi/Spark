// Run with: npm test
// Quick Actions (⌘K): how the list is filtered and what extra rows appear.

import { test } from "node:test";
import assert from "node:assert/strict";

import { buildActions, filterActions, quickResults, showsEmptyNote, CODE_RE } from "../studio/src/ui/quick-actions.js";
import { JOURNEYS } from "../shared/journeys.js";

const noop = () => {};
const run = { go: noop, tryAnother: noop, save: noop, takeHome: noop, nextExplorer: noop, toggleBigger: noop, sparkIt: noop, lockJourney: noop };
const make = {
  code: (code) => ({ group: "Share code", label: `Open code ${code}` }),
  sparkIt: (topic) => ({ group: "Spark it", label: `Spark it: ${topic}` }),
};

const ctx = (over = {}) => ({
  topic: "",
  working: null,
  ideas: ["volcanoes", "pottery"],
  journeys: JOURNEYS,
  sparks: [{ id: "sp_1", title: "Spin a Pot", journey: "change-it", journeyName: "Change It", hint: "Change It" }],
  bigger: false,
  ...over,
});

const labels = (list) => list.map((a) => a.label);

test("matches rank: label starts with it, then a word starts with it, then anywhere", () => {
  const actions = [
    { label: "Unsparkly thing" }, // "sp" only inside a word
    { label: "Today's Sparks" },  // a word starts with "sp"
    { label: "Spark it: volcanoes" }, // the label starts with "sp"
    { label: "Station setup" },   // no "sp" at all
  ];
  assert.deepEqual(labels(filterActions(actions, "sp")), ["Spark it: volcanoes", "Today's Sparks", "Unsparkly thing"]);
});

test("case doesn't matter, and an empty query lists everything visible", () => {
  const actions = buildActions(ctx(), run);
  assert.deepEqual(labels(filterActions(actions, "NEW")), ["New Spark"]);
  assert.equal(filterActions(actions, "").length, actions.length - 1); // all but the hidden Station row
});

test("a query that matches nothing offers 'Spark it: {query}' first", () => {
  const actions = buildActions(ctx(), run);
  const { results, nothing } = quickResults(actions, "  narwhals ", make);
  assert.equal(nothing, true);
  assert.deepEqual(labels(results), ["Spark it: narwhals"]);
  assert.equal(results[0].fallback, true);
});

test("no 'Nothing matches' note above the 'Spark it: {query}' row", () => {
  const { results } = quickResults(buildActions(ctx(), run), "narwhals", make);
  assert.equal(results.length, 1);
  assert.equal(showsEmptyNote(results), false);
  assert.equal(showsEmptyNote([]), true);
});

test("something that looks like a share code gets an 'Open code' row", () => {
  assert.ok(CODE_RE.test("COMET-CLAY-42"));
  assert.ok(CODE_RE.test("comet-clay-42"));
  assert.ok(!CODE_RE.test("comet clay"));
  const { results, nothing } = quickResults(buildActions(ctx(), run), "comet-clay-42", make);
  assert.equal(nothing, false);
  assert.equal(results[0].label, "Open code COMET-CLAY-42");
});

test("Station setup only shows up when you type station or setup", () => {
  const actions = buildActions(ctx(), run);
  assert.ok(!labels(filterActions(actions, "")).includes("Station setup"));
  assert.ok(!labels(filterActions(actions, "sta")).includes("Station setup"));
  assert.ok(labels(filterActions(actions, "station")).includes("Station setup"));
  assert.ok(labels(filterActions(actions, "setup")).includes("Station setup"));
});

test("Spark actions only appear when there's a Spark in progress", () => {
  const none = labels(buildActions(ctx(), run));
  assert.ok(!none.includes("Save this Spark"));
  assert.ok(!none.includes("Remix this Spark"));
  const some = labels(buildActions(ctx({ working: { id: "sp_1", journey: "change-it", saved: true } }), run));
  for (const l of ["Save this Spark", "Remix this Spark", "Play this Spark", "Take it home"]) assert.ok(some.includes(l), l);
});

test("today's Sparks and journeys are findable by name", () => {
  const actions = buildActions(ctx(), run);
  assert.deepEqual(labels(filterActions(actions, "spin")), ["Spin a Pot"]);
  assert.ok(labels(filterActions(actions, "hear")).includes("Start with Hear It"));
});
