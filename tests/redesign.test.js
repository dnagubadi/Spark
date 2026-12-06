// The redesign's shared pieces (handoff 07): topic pictures and beats.
import { test } from "node:test";
import assert from "node:assert/strict";

import { offlineDraft } from "../shared/offline.js";
import { createSpark, normalizeSpark, iconFor } from "../shared/spark-format.js";
import { findArt, ART_IDS } from "../shared/topic-art.js";
import { beatsFor, learned } from "../shared/change-it/beats.js";
import { JOURNEYS } from "../shared/journeys.js";

const spark = (journey, topic) => createSpark({ topic, journey, body: offlineDraft(journey, topic), source: "offline" });

test("every new Spark gets a topic picture from the library", () => {
  for (const [journey, topic, icon] of [
    ["change-it", "sharks", "shark"],
    ["hear-it", "thunderstorms", "cloud-with-lightning-and-rain"],
    ["explore-it", "the Moon", "full-moon"],
    ["build-it", "rockets", "rocket"],
  ]) {
    const s = spark(journey, topic);
    assert.equal(s.icon, icon, `${journey} ${topic}`);
    assert.ok(ART_IDS.includes(s.icon));
  }
});

test("an old save with no icon gets one on load, and a bad icon is replaced", () => {
  const s = spark("change-it", "sharks");
  delete s.icon;
  assert.equal(normalizeSpark(s).icon, "shark");
  assert.equal(normalizeSpark({ ...s, icon: "../../etc/passwd" }).icon, "shark");
  assert.equal(normalizeSpark({ ...s, icon: "rocket" }).icon, "rocket"); // a valid pick is kept
});

test("a topic with no picture is null, never a made-up file", () => {
  assert.equal(findArt("qwertyuiop"), null);
  assert.equal(iconFor({ topic: "qwertyuiop", content: {} }), null);
});

test("the last word says what the topic is", () => {
  assert.equal(findArt("sea turtles"), "turtle");
  assert.equal(findArt("rollercoasters"), "roller-coaster");
});

test("the Ask ideas and common kid topics find a picture", () => {
  for (const t of ["sharks", "volcanoes", "cats", "the Moon", "pizza", "dinosaurs", "rockets", "skateboards", "sea turtles",
    "thunderstorms", "drums", "guitars", "robots", "rollercoasters", "butterflies", "trains", "rainforests", "soccer"]) {
    assert.ok(findArt(t), t);
  }
});

test("Change It: chapter 1 is 2 to 4 beats, each with one control, a try line, a result and a fact", () => {
  for (const topic of ["sharks", "pottery", "a birthday cake", "robots", "a water bottle", "zebras"]) {
    const s = spark("change-it", topic);
    const [make, move, show] = beatsFor(s);
    assert.ok(make.length >= 2 && make.length <= 4, topic);
    assert.equal(move, null); // not re-cut yet: plays as a whole step
    assert.equal(show, null);
    const ids = new Set();
    for (const b of make) {
      assert.match(b.focus, /^(knob[123]|buttons)$/);
      assert.ok(b.try && b.try.length <= 70, `${topic} ${b.id} try`);
      assert.ok(b.changed, `${topic} ${b.id} changed`);
      ids.add(b.id);
    }
    assert.equal(ids.size, make.length);
    // Each knob gets its own beat, in order, and names the knob by its label.
    s.controls.knobs.forEach((k, i) => {
      assert.equal(make[i].focus, `knob${i + 1}`);
      assert.ok(make[i].try.toLowerCase().includes(k.label.toLowerCase()), `${topic}: "${make[i].try}" names ${k.label}`);
      assert.equal(make[i].fact.up, k.up);
    });
  }
});

test("beats come from the Spark's own words, so an old save gets them too", () => {
  const s = spark("change-it", "sharks");
  const old = JSON.parse(JSON.stringify(s));
  delete old.icon;
  assert.deepEqual(beatsFor(normalizeSpark(old))[0].map((b) => b.id), beatsFor(s)[0].map((b) => b.id));
  assert.deepEqual(learned(s), []); // no steps yet: nothing extra to list
});

test("every journey has a short line for kids, and three chapters", () => {
  for (const j of JOURNEYS) {
    assert.ok(j.kid && j.kid.split(" ").length <= 8, j.id);
    assert.equal(j.steps.length, 3);
  }
});
