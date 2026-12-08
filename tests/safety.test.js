// The word check on the AI's replies and on take-home links (shared/rank.js hasUnsafeText).
import { test } from "node:test";
import assert from "node:assert/strict";
import { hasUnsafeText } from "../shared/rank.js";
import { normalizeSpark } from "../shared/spark-format.js";
import { offlineDraft } from "../shared/offline.js";

test("blocked words are caught anywhere in a Spark", () => {
  assert.equal(hasUnsafeText("a nazi volcano"), true);
  assert.equal(hasUnsafeText({ content: { facts: ["ok", "this is SHIT"] } }), true);
  assert.equal(hasUnsafeText([{ label: "kys" }]), true);
});

test("real kid facts pass", () => {
  for (const fact of [
    "Sharks can smell blood from far away.",
    "A lion kills its prey with one bite.",
    "Volcanoes shoot gas full of methane.",
    "Seaweed grows fast.",
    "Sea turtles: the sand's warmth decides if a baby is a boy or a girl.",
    "A bombardier beetle sprays hot liquid.",
  ]) assert.equal(hasUnsafeText(fact), false, fact);
});

test("every offline draft passes the check", () => {
  for (const journey of ["change-it", "hear-it", "build-it", "explore-it"]) {
    for (const topic of ["sharks", "volcanoes", "drums", "rockets", "space"]) {
      const body = offlineDraft(journey, topic);
      assert.equal(hasUnsafeText(body), false, `${journey} ${topic}`);
    }
  }
});

test("a hand-made take-home link with a bad word is caught after normalizing", () => {
  const spark = normalizeSpark({ format: "spark/1", journey: "change-it", topic: "sharks", title: "Fuck sharks" });
  assert.equal(hasUnsafeText(spark), true);
});
