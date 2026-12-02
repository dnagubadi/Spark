// GET /api/health  tells the studio whether AI drafting is switched on.
//   ai:     true only when there's an API key AND this browser is allowed to use it
//   locked: true when a station code is set and this request didn't send it
// A locked browser sees ai: false, so it goes straight to offline mode instead of
// failing on every call. The station code itself is never sent back.
import { hasKey, isLocked, json, DEFAULT_MODEL } from "../../server/claude.js";

export async function onRequestGet({ request, env }) {
  const locked = isLocked(request, env);
  // TEMPORARY debug: envNames lists which variables this deployment can see
  // (names only, never values). Remove once the live site's secrets are sorted.
  return json({ ok: true, ai: hasKey(env) && !locked, model: env.SPARK_MODEL || DEFAULT_MODEL, locked, envNames: Object.keys(env) });
}
