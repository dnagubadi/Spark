// The one place Spark talks to Claude. Runs on the server only (Cloudflare Pages
// Functions in production, the Vite dev server locally), so the API key never
// reaches the browser.
//
// Set ANTHROPIC_API_KEY in .dev.vars locally, or as a secret in Cloudflare Pages.
// Optional: SPARK_MODEL to try a different model, SPARK_EFFORT (low | medium | high).

// Only the SDK's main entry point is imported. Deep imports like
// "@anthropic-ai/sdk/helpers/json-schema" broke the Cloudflare Pages Functions
// bundle, so we send the schema ourselves and check the reply in check-json.js.
import Anthropic from "@anthropic-ai/sdk";
import { checkJSON, forAPI } from "./check-json.js";

export const DEFAULT_MODEL = "claude-opus-5-5";

export function hasKey(env) {
  return Boolean(env?.ANTHROPIC_API_KEY);
}

export class SparkAIError extends Error {
  constructor(message, { status = 502, kind = "ai_error" } = {}) {
    super(message);
    this.status = status;
    this.kind = kind;
  }
}

// ---- Station guard -------------------------------------------------------------
// Once Spark Studio is online, anyone who finds the URL could call /api/draft and
// spend the API credit. The expo has one station, so the fix is a "station code":
// a short passphrase stored as the SPARK_STATION_CODE secret on Cloudflare, which a
// grown-up types once into the station's browser (#/station). The browser then
// sends it with every AI request in the `x-spark-station` header.
//
// No SPARK_STATION_CODE set (local dev, `npm run dev`)? Then everything is allowed.

export const STATION_HEADER = "x-spark-station";

// True when a station code is set and this request doesn't carry it.
export function isLocked(request, env) {
  const code = env?.SPARK_STATION_CODE;
  if (!code) return false;
  return request.headers.get(STATION_HEADER) !== code;
}

// Call at the top of every endpoint that spends AI credit. Throws a SparkAIError
// (which the endpoint turns into JSON) when the request isn't allowed.
export function checkStation(request, env) {
  // Browsers add an Origin header to cross-site requests. If it's there and it
  // isn't Spark Studio's own address, another website is trying to call us.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    throw new SparkAIError("Requests have to come from Spark Studio", { status: 403, kind: "wrong_origin" });
  }
  if (isLocked(request, env)) {
    throw new SparkAIError("This station isn't unlocked", { status: 401, kind: "station_locked" });
  }
}

// Ask Claude for one JSON object that matches `schema`. Returns the parsed object.
export async function askForJSON(env, { system, user, schema, maxTokens = 8000 }) {
  if (!hasKey(env)) throw new SparkAIError("No ANTHROPIC_API_KEY set", { status: 503, kind: "no_key" });

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 60_000 });
  try {
    const response = await client.beta.messages.create({
      model: env.SPARK_MODEL || DEFAULT_MODEL,
      max_tokens: maxTokens,
      // If the main model declines, the API retries on a fallback model in the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      // Low effort keeps the wait short for a kid standing at the station.
      // format: structured outputs, so the reply has to be JSON matching `schema`.
      output_config: {
        effort: env.SPARK_EFFORT || "low",
        format: { type: "json_schema", schema: forAPI(schema) },
      },
      system,
      messages: [{ role: "user", content: user }],
    });

    if (response.stop_reason === "refusal") {
      throw new SparkAIError("The AI declined this topic", { status: 422, kind: "refusal" });
    }

    // The JSON arrives as text. Join the text blocks, parse, then check it.
    const text = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("");
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new SparkAIError(`No JSON came back (stop reason: ${response.stop_reason})`);
    }
    const problems = checkJSON(data, schema);
    if (problems.length) {
      throw new SparkAIError(`The AI's reply didn't match the schema: ${problems.slice(0, 3).join("; ")}`);
    }
    return data;
  } catch (err) {
    if (err instanceof SparkAIError) throw err;
    if (err instanceof Anthropic.AuthenticationError) {
      throw new SparkAIError("The API key was rejected", { status: 503, kind: "bad_key" });
    }
    if (err instanceof Anthropic.RateLimitError) {
      throw new SparkAIError("Too many requests, try again in a moment", { status: 429, kind: "rate_limit" });
    }
    if (err instanceof Anthropic.APIError) {
      throw new SparkAIError(`AI request failed (${err.status}): ${err.message}`);
    }
    throw new SparkAIError(`AI request failed: ${err?.message || err}`);
  }
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

export async function readBody(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}
