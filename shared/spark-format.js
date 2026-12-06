// The Spark format: one JSON shape every Spark is saved in, whatever the journey.
// The controller, Spark Studio, Today's Sparks and sharing all read this.
//
// {
//   "format": "spark/1",
//   "id": "sp_…",                 unique id on this station
//   "journey": "change-it",       which coded framework plays it
//   "topic": "pottery",           what the kid typed
//   "title": "Spin a Pot",
//   "content":  { … },            journey-specific look and words (AI-filled)
//   "controls": {                 what each Spark-Plug control is called and does
//     "joystick": { "label", "does" },
//     "knobs":   [ { "label", "does", … } x3 ],
//     "buttons": [ { "label", "does", "value" } x4 ],
//     "ignite":  { "label", "does" }
//   },
//   "assets": [ { "id": "hero", "role": "hero", "name": "shark", "preset", "orientation",
//                "profile": [...], "aspect", "parts": [...], "color", "accent", "belly" } ]
//                                 the topic drawn as itself: one asset per role the journey
//                                 needs (shared/assets/). Change It has a "hero".
//   "draft": { title, content, controls, assets }   the AI's first version, kept so Remix
//                                           can show "AI drafted this" vs "You changed this"
//   "createdAt", "updatedAt", "shareCode", "source": "ai" | "offline"
//   "steps": { … }               optional: content for steps 2 and 3 (from /api/steps or
//                                 offlineSteps). Saved so a Spark replays without AI.
//   "made":  { … }               optional: what the kid made while playing (knob values,
//                                 lanes, placed pieces…). Always re-checked by the
//                                 journey's made normalizer; never trusted raw.
//   "bestFit": "hear-it"          optional: the journey the AI thought fit best
//                                 (it may not be built yet; Remix mentions it)
// }
//
// "does" values always come from the journey's coded menu (shared/<journey>/menu.js).

import { normalizeChangeIt, normalizeChangeItSteps, normalizeChangeItMade } from "./change-it/normalize.js";

import { JOURNEY_IDS } from "./journeys.js";
import { normalizeHearIt, normalizeHearItSteps, normalizeHearItMade } from "./hear-it/normalize.js";
import { normalizeBuildIt, normalizeBuildItSteps, normalizeBuildItMade } from "./build-it/normalize.js";
import { normalizeExploreIt, normalizeExploreItSteps, normalizeExploreItMade } from "./explore-it/normalize.js";

export const FORMAT = "spark/1";

// Each journey's coded clean-up: body (step 1), steps (2 and 3), made (the kid's play).
const JOURNEY_CODE = {
  "change-it": { body: normalizeChangeIt, steps: normalizeChangeItSteps, made: normalizeChangeItMade },
  "hear-it": { body: normalizeHearIt, steps: normalizeHearItSteps, made: normalizeHearItMade },
  "build-it": { body: normalizeBuildIt, steps: normalizeBuildItSteps, made: normalizeBuildItMade },
  "explore-it": { body: normalizeExploreIt, steps: normalizeExploreItSteps, made: normalizeExploreItMade },
};

export function canPlay(journey) {
  return journey in JOURNEY_CODE;
}

export function normalizeBody(journey, body, topic = "") {
  const code = JOURNEY_CODE[journey];
  if (!code) throw new Error(`No coded framework for journey "${journey}" yet`);
  return code.body(body, topic);
}

// Steps 2 and 3 for a Spark (needs the Spark: steps use its knobs and words).
export function normalizeSteps(spark, raw) {
  return JOURNEY_CODE[spark.journey].steps(raw || {}, spark);
}

export function normalizeMade(spark, raw) {
  return JOURNEY_CODE[spark.journey].made(raw || {}, spark);
}

function newId() {
  const rand = Math.random().toString(36).slice(2, 8);
  return `sp_${Date.now().toString(36)}${rand}`;
}

// Wrap a drafted body into a full Spark.
export function createSpark({ topic, journey, body, source = "ai", bestFit }) {
  const clean = normalizeBody(journey, body, topic);
  const now = new Date().toISOString();
  return {
    format: FORMAT,
    id: newId(),
    journey,
    topic: String(topic || "").slice(0, 60),
    title: clean.title,
    content: clean.content,
    controls: clean.controls,
    ...(clean.assets ? { assets: clean.assets } : {}),
    draft: structuredClone(clean),
    source,
    ...(bestFit ? { bestFit } : {}),
    shareCode: null,
    createdAt: now,
    updatedAt: now,
  };
}

// Re-check a whole Spark (after a remix, or loading one from a link).
export function normalizeSpark(spark) {
  if (!spark || spark.format !== FORMAT) throw new Error("That isn't a Spark file");
  const clean = normalizeBody(spark.journey, spark, spark.topic);
  const draft = spark.draft ? normalizeBody(spark.journey, spark.draft, spark.topic) : structuredClone(clean);
  const out = {
    ...spark,
    title: clean.title,
    content: clean.content,
    controls: clean.controls,
    draft,
  };
  if (clean.assets) out.assets = clean.assets;
  if (spark.steps) out.steps = normalizeSteps(out, spark.steps);
  if (spark.made) out.made = normalizeMade(out, spark.made);
  if (spark.bestFit && !JOURNEY_IDS.includes(spark.bestFit)) delete out.bestFit;
  return out;
}
