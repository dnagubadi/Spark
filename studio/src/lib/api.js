// Talks to the server functions in functions/api. If the AI isn't set up (no key,
// no Wi-Fi), falls back to offline mode so the station keeps working.

import { offlineRank, offlineDraft, offlineClassify, offlineSteps } from "../../../shared/offline.js";
import { normalizeSteps } from "../../../shared/spark-format.js";
import { normalizeRank, normalizeClassify } from "../../../shared/rank.js";

// ---- Station code ---------------------------------------------------------------
// On the live site, AI calls only work from the unlocked station. A grown-up types
// the code once at #/station; it's kept in this browser's localStorage and sent as
// the x-spark-station header. (The next-explorer reset never clears it.)
const STATION_KEY = "spark.stationCode";

export function getStationCode() {
  try {
    return localStorage.getItem(STATION_KEY) || "";
  } catch {
    return ""; // storage blocked (private window): act like there's no code
  }
}

export function setStationCode(code) {
  try {
    if (code) localStorage.setItem(STATION_KEY, code);
    else localStorage.removeItem(STATION_KEY);
    return true;
  } catch {
    return false;
  }
}

function stationHeaders() {
  const code = getStationCode();
  return code ? { "x-spark-station": code } : {};
}

let health = null;

// Forget the saved health answer, so the next getHealth() asks the server again
// (after the station code changes).
export function resetHealth() {
  health = null;
}

export async function getHealth() {
  if (health) return health;
  try {
    const res = await fetch("/api/health", { cache: "no-store", headers: stationHeaders() });
    health = res.ok ? await res.json() : { ai: false };
  } catch {
    health = { ai: false };
  }
  return health;
}

async function post(path, body) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json", ...stationHeaders() },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.kind = data.kind || "http";
    throw err;
  }
  return data;
}

// Kinds of failure where offline mode is the right answer. station_locked and
// wrong_origin mean "this browser isn't the station" (a phone, say), so it
// quietly plays offline drafts instead.
const OFFLINE_OK = new Set([
  "no_key", "bad_key", "rate_limit", "ai_error", "http", "server_error",
  "station_locked", "wrong_origin",
]);

export async function rankTopic(topic) {
  const { ai } = await getHealth();
  if (!ai) return { ...offlineRank(topic), source: "offline" };
  try {
    const data = await post("/api/rank", { topic });
    return { ...normalizeRank(data, topic), source: "ai" };
  } catch (err) {
    if (err.kind === "refusal") return { ...normalizeRank({ ok: false }, topic), source: "ai" };
    if (OFFLINE_OK.has(err.kind) || err instanceof TypeError) {
      console.warn("[spark] ranking offline:", err.message);
      return { ...offlineRank(topic), source: "offline" };
    }
    throw err;
  }
}

export async function classifyTopic(topic) {
  const { ai } = await getHealth();
  if (!ai) return { ...offlineClassify(topic), source: "offline" };
  try {
    const data = await post("/api/classify", { topic });
    return { ...normalizeClassify(data, topic), source: "ai" };
  } catch (err) {
    if (err.kind === "refusal") return { ...normalizeClassify({ ok: false }, topic), source: "ai" };
    if (OFFLINE_OK.has(err.kind) || err instanceof TypeError) {
      console.warn("[spark] classify offline:", err.message);
      return { ...offlineClassify(topic), source: "offline" };
    }
    throw err;
  }
}

export async function draftSpark({ topic, journey, idea }) {
  const { ai } = await getHealth();
  if (!ai) return { body: offlineDraft(journey, topic), source: "offline" };
  try {
    const data = await post("/api/draft", { topic, journey, idea });
    return { body: data.body, source: "ai" };
  } catch (err) {
    if (OFFLINE_OK.has(err.kind) || err instanceof TypeError) {
      console.warn("[spark] drafting offline:", err.message);
      return { body: offlineDraft(journey, topic), source: "offline" };
    }
    throw err;
  }
}

// Steps 2 and 3, fetched in the background while the kid plays step 1. Never
// fails: no AI, an error, or more than `waitMs` -> offline steps.
export async function fetchSteps(spark, { waitMs = 8000 } = {}) {
  const offline = () => offlineSteps(spark);
  const { ai } = await getHealth();
  if (!ai) return { steps: offline(), source: "offline" };
  const slim = { title: spark.title, journey: spark.journey, content: spark.content, controls: spark.controls };
  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), waitMs));
  try {
    const data = await Promise.race([post("/api/steps", { topic: spark.topic, journey: spark.journey, spark: slim }), timeout]);
    if (!data) return { steps: offline(), source: "offline" };
    return { steps: normalizeSteps(spark, data.steps), source: "ai" };
  } catch (err) {
    console.warn("[spark] steps offline:", err.message);
    return { steps: offline(), source: "offline" };
  }
}
