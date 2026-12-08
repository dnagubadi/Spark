// POST /api/classify  { topic }  ->  { ok, topic, journey, fits, hook, route }
// Picks ONE journey for the kid's topic (smaller and faster than /api/rank).
// `route` is the journey to open: the best fit if it's built, else the best built one.
import { askForJSON, checkStation, json, readBody, SparkAIError } from "../../server/claude.js";
import { CLASSIFY_SCHEMA, classifyPrompt } from "../../shared/prompts.js";
import { cleanTopic, hasUnsafeText, looksUnsafe, normalizeClassify } from "../../shared/rank.js";

export async function onRequestPost({ request, env }) {
  try {
    checkStation(request, env);
    const { topic } = await readBody(request);
    const t = cleanTopic(topic);
    if (!t) return json({ error: "Type a topic first", kind: "empty" }, 400);
    if (looksUnsafe(t)) return json(normalizeClassify({ ok: false }, t));

    const { system, user } = classifyPrompt(t);
    const raw = await askForJSON(env, { system, user, schema: CLASSIFY_SCHEMA, maxTokens: 600 });
    // If the AI's hook or topic words fail the word check, keep its journey pick
    // but use the plain coded wording instead.
    if (hasUnsafeText([raw?.hook, raw?.topic])) return json(normalizeClassify({ ...raw, hook: null, topic: null }, t));
    return json(normalizeClassify(raw, t));
  } catch (err) {
    const e = err instanceof SparkAIError ? err : new SparkAIError(String(err));
    return json({ error: e.message, kind: e.kind }, e.status);
  }
}
