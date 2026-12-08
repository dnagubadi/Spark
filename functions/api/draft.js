// POST /api/draft  { topic, journey, idea? }  ->  { body: { title, content, controls } }
// Fills in a journey's content and picks its behaviors from the coded menu.
// The browser wraps the body into a full Spark (shared/spark-format.js).
import { askForJSON, checkStation, json, readBody, SparkAIError } from "../../server/claude.js";
import { CHANGE_IT_SCHEMA, changeItPrompt } from "../../shared/prompts.js";
import { HEAR_IT_SCHEMA, hearItPrompt } from "../../shared/hear-it/prompts.js";
import { BUILD_IT_SCHEMA, buildItPrompt } from "../../shared/build-it/prompts.js";
import { EXPLORE_IT_SCHEMA, exploreItPrompt } from "../../shared/explore-it/prompts.js";
import { cleanTopic, hasUnsafeText, looksUnsafe } from "../../shared/rank.js";
import { normalizeBody } from "../../shared/spark-format.js";

const DRAFTERS = {
  "change-it": { prompt: changeItPrompt, schema: CHANGE_IT_SCHEMA },
  "hear-it": { prompt: hearItPrompt, schema: HEAR_IT_SCHEMA },
  "build-it": { prompt: buildItPrompt, schema: BUILD_IT_SCHEMA },
  "explore-it": { prompt: exploreItPrompt, schema: EXPLORE_IT_SCHEMA },
};

export async function onRequestPost({ request, env }) {
  try {
    // First: is this the unlocked station? (Throws, and becomes JSON below.)
    checkStation(request, env);

    const { topic, journey, idea } = await readBody(request);
    const t = cleanTopic(topic);
    const drafter = DRAFTERS[journey];
    if (!t) return json({ error: "Type a topic first", kind: "empty" }, 400);
    if (!drafter) return json({ error: `The ${journey} journey isn't built yet`, kind: "not_built" }, 400);
    if (looksUnsafe(t)) return json({ error: "Let's try a different topic", kind: "unsafe" }, 422);

    const { system, user } = drafter.prompt(t, idea);
    const raw = await askForJSON(env, { system, user, schema: drafter.schema });
    const body = normalizeBody(journey, raw);
    // Check the AI's own words too. The studio swaps in a safe offline draft.
    if (hasUnsafeText(body)) return json({ error: "The draft didn't pass the word check", kind: "unsafe_output" }, 422);
    return json({ body });
  } catch (err) {
    const e = err instanceof SparkAIError ? err : new SparkAIError(String(err));
    return json({ error: e.message, kind: e.kind }, e.status);
  }
}
