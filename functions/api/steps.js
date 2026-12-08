// POST /api/steps  { topic, journey, spark }  ->  { steps }
// Writes the content for steps 2 and 3 of a Spark, in the background while the kid
// plays step 1. Every journey has its own schema and prompt; the answer is checked
// by that journey's steps normalizer (shared/spark-format.js normalizeSteps).
import { askForJSON, checkStation, json, readBody, SparkAIError } from "../../server/claude.js";
import { CHANGE_IT_STEPS_SCHEMA, changeItStepsPrompt } from "../../shared/prompts.js";
import { HEAR_IT_STEPS_SCHEMA, hearItStepsPrompt } from "../../shared/hear-it/prompts.js";
import { BUILD_IT_STEPS_SCHEMA, buildItStepsPrompt } from "../../shared/build-it/prompts.js";
import { EXPLORE_IT_STEPS_SCHEMA, exploreItStepsPrompt } from "../../shared/explore-it/prompts.js";
import { cleanTopic, hasUnsafeText, looksUnsafe } from "../../shared/rank.js";
import { normalizeSpark, normalizeSteps } from "../../shared/spark-format.js";

export const STEP_DRAFTERS = {
  "change-it": { prompt: changeItStepsPrompt, schema: CHANGE_IT_STEPS_SCHEMA },
  "hear-it": { prompt: hearItStepsPrompt, schema: HEAR_IT_STEPS_SCHEMA },
  "build-it": { prompt: buildItStepsPrompt, schema: BUILD_IT_STEPS_SCHEMA },
  "explore-it": { prompt: exploreItStepsPrompt, schema: EXPLORE_IT_STEPS_SCHEMA },
};

export async function onRequestPost({ request, env }) {
  try {
    checkStation(request, env);
    const { topic, journey, spark } = await readBody(request);
    const t = cleanTopic(topic);
    const drafter = STEP_DRAFTERS[journey];
    if (!t) return json({ error: "Type a topic first", kind: "empty" }, 400);
    if (!drafter) return json({ error: `The ${journey} journey isn't built yet`, kind: "not_built" }, 400);
    if (looksUnsafe(t)) return json({ error: "Let's try a different topic", kind: "unsafe" }, 422);

    let clean;
    try {
      clean = normalizeSpark({ ...spark, journey, format: "spark/1" });
    } catch {
      return json({ error: "That isn't a Spark", kind: "bad_spark" }, 400);
    }
    const { system, user } = drafter.prompt(t, clean);
    const raw = await askForJSON(env, { system, user, schema: drafter.schema, maxTokens: 900 });
    const steps = normalizeSteps(clean, raw);
    // Check the AI's own words too. The studio swaps in safe offline steps.
    if (hasUnsafeText(steps)) return json({ error: "The steps didn't pass the word check", kind: "unsafe_output" }, 422);
    return json({ steps });
  } catch (err) {
    const e = err instanceof SparkAIError ? err : new SparkAIError(String(err));
    return json({ error: e.message, kind: e.kind }, e.status);
  }
}
