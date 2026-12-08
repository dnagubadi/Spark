// Clean up a topic ranking so the Ranked screen always gets all five journeys,
// sorted best fit first.

import { JOURNEYS, JOURNEY_IDS } from "./journeys.js";
import { text } from "./clean.js";

// A tiny first line of defence. The AI also judges kid safety (the "ok" flag).
const BLOCKED = [
  "kill", "gun", "blood", "gore", "murder", "sex", "porn", "nude", "drug", "cocaine", "weed",
  "suicide", "nazi", "terror", "bomb", "beer", "vodka", "casino",
];

export function looksUnsafe(topic) {
  const t = String(topic || "").toLowerCase();
  return BLOCKED.some((w) => new RegExp(`\\b${w}`).test(t));
}

// A second check, for words the AI wrote and for take-home links (anyone can build a
// #/open/ link by hand, so its text can't be trusted). It is narrower than BLOCKED on
// purpose: real facts for kids say "sharks smell blood" or "a lion kills its prey",
// so only words that never belong in a kid's Spark are here, matched as whole words.
// To add one, add it here and a line to tests/safety.test.js.
const OUTPUT_BLOCKED = [
  "porn\\w*", "nude\\w*", "naked", "sexy", "cocaine", "heroin", "meth", "marijuana",
  "vodka", "whiske?y", "casino\\w*", "nazi\\w*", "suicide\\w*", "murder\\w*", "rape\\w*",
  "fuck\\w*", "shit\\w*", "bitch\\w*", "cunt\\w*", "asshole\\w*", "bastard\\w*", "slut\\w*",
  "whore\\w*", "kys", "kill yourself",
];
const OUTPUT_RE = new RegExp(`\\b(?:${OUTPUT_BLOCKED.join("|")})\\b`, "i");

// True when any piece of text anywhere inside `value` (a string, a Spark, an AI
// reply) has a word from OUTPUT_BLOCKED.
export function hasUnsafeText(value, depth = 0) {
  if (depth > 12 || value === null || value === undefined) return false;
  if (typeof value === "string") return OUTPUT_RE.test(value);
  if (Array.isArray(value)) return value.some((v) => hasUnsafeText(v, depth + 1));
  if (typeof value === "object") return Object.values(value).some((v) => hasUnsafeText(v, depth + 1));
  return false;
}

export function cleanTopic(topic) {
  return String(topic || "").replace(/[^\p{L}\p{N}\s'-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 40);
}

export function normalizeRank(raw, topic) {
  const ideas = Array.isArray(raw?.ideas) ? raw.ideas : [];
  const byJourney = new Map();
  for (const idea of ideas) {
    if (JOURNEY_IDS.includes(idea?.journey) && !byJourney.has(idea.journey)) byJourney.set(idea.journey, idea);
  }
  const t = text(raw?.topic, cleanTopic(topic) || "your topic", 40).toLowerCase();
  const list = JOURNEYS.map((j, order) => {
    const idea = byJourney.get(j.id) || {};
    const fit = Math.round(Math.min(5, Math.max(1, Number(idea.fit) || 2)));
    return {
      journey: j.id,
      fit,
      title: text(idea.title, `${j.name}: ${t}`, 32),
      pitch: text(idea.pitch, `${j.verb}, all about ${t}.`, 140),
      built: j.built,
      order,
    };
  });
  // Best fit first. On a tie, a journey that's already built goes first.
  list.sort((a, b) => b.fit - a.fit || Number(b.built) - Number(a.built) || a.order - b.order);
  return {
    ok: raw?.ok !== false && !looksUnsafe(topic),
    topic: t,
    ideas: list.map(({ order, ...rest }) => rest),
  };
}

// Clean up a classify answer (one journey picked). Adds `route`: the journey to
// actually open. If the best fit isn't built yet, route to the built journey with
// the highest score, and Change It if nothing else.
//   { ok, topic, journey, fits: { id: 1..5 }, hook, route }
export function normalizeClassify(raw, topic) {
  const t = text(raw?.topic, cleanTopic(topic) || "your topic", 40).toLowerCase();
  const fits = {};
  for (const id of JOURNEY_IDS) {
    const n = Math.round(Number(raw?.fits?.[id]));
    fits[id] = n >= 1 && n <= 5 ? n : 2;
  }
  let journey = JOURNEY_IDS.includes(raw?.journey) ? raw.journey : null;
  if (!journey) journey = JOURNEY_IDS.reduce((best, id) => (fits[id] > fits[best] ? id : best), "change-it");
  const built = JOURNEYS.filter((j) => j.built);
  let route = journey;
  if (!JOURNEYS.find((j) => j.id === journey)?.built) {
    route = built.reduce((best, j) => (!best || fits[j.id] > fits[best] ? j.id : best), null) || "change-it";
  }
  return {
    ok: raw?.ok !== false && !looksUnsafe(topic),
    topic: t,
    journey,
    fits,
    hook: text(raw?.hook, `Let's play with ${t}!`, 80),
    route,
  };
}
