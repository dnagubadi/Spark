// Shared assets: turn whatever came back (from the AI, a remix, an old save) into a
// safe, complete asset. Unknown parts are dropped, the profile is resampled and
// clamped, colors are checked, and anything missing falls back to a preset.
// Every journey's normalizer calls normalizeAsset() once per role.

import {
  SHAPE_IDS, PRESET_IDS, ORIENTATION_IDS, PROFILE, ASPECT, PARTS, MAX_PARTS, CLASHES,
} from "./menu.js";
import { presetSamples, profileCurve } from "./geometry.js";
import { text, pick, hex } from "../clean.js";

// A number clamped to lo..hi, rounded to 2 decimals, or the fallback.
function frac(value, fallback, lo, hi) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(Math.min(hi, Math.max(lo, n)) * 100) / 100;
}

// Clean a profile: keep the numbers, resample to 6..12 evenly spaced widths, and
// scale so the widest point is 1 (how long it is compared to how wide lives in
// `aspect`, not in the profile). Returns null if there's nothing usable.
export function cleanProfile(raw) {
  const nums = (Array.isArray(raw) ? raw : []).map(Number).filter((n) => Number.isFinite(n) && n > 0);
  if (nums.length < 2) return null;
  const n = Math.min(PROFILE.max, Math.max(PROFILE.min, nums.length));
  const curve = nums.length === n ? (t) => nums[Math.round(t * (n - 1))] : profileCurve(nums.map((v) => Math.min(v, 10)));
  const out = Array.from({ length: n }, (_, i) => curve(i / (n - 1)));
  const top = Math.max(...out);
  return out.map((v) => frac(v / top, PROFILE.low, PROFILE.low, PROFILE.high));
}

// Parts: known kinds only, no repeats, no clashing pairs, at most MAX_PARTS, each
// with a position along the body. Old saves list parts as plain names.
export function cleanParts(raw, orientation) {
  const seen = new Set();
  const out = [];
  for (const p of Array.isArray(raw) ? raw : []) {
    const kind = typeof p === "string" ? p : p?.kind;
    if (!(kind in PARTS) || seen.has(kind)) continue;
    if (CLASHES.some((group) => group.includes(kind) && group.some((k) => seen.has(k)))) continue;
    seen.add(kind);
    const usual = PARTS[kind].at[orientation];
    out.push({ kind, at: frac(typeof p === "string" ? usual : p.at, usual, 0, 1) });
    if (out.length === MAX_PARTS) break;
  }
  return out;
}

// raw: anything. opts: { id, role, name } for the fallbacks.
export function normalizeAsset(raw = {}, { id = "hero", role = "hero", name = "thing" } = {}) {
  const a = raw && typeof raw === "object" ? raw : {};
  const orientation = pick(a.orientation, ORIENTATION_IDS, "upright");
  const profile = cleanProfile(a.profile);
  // "custom" needs a usable profile; without one, use the preset named, else round.
  let preset = pick(a.preset, SHAPE_IDS, profile ? "custom" : "round");
  if (preset === "custom" && !profile) preset = "round";
  return {
    id: text(a.id, id, 16),
    role: text(a.role, role, 16),
    name: text(a.name, name, 20).toLowerCase(),
    preset,
    orientation,
    // Presets carry a sampled copy, so switching to "custom" in Remix starts from it.
    profile: profile || presetSamples(PRESET_IDS.includes(preset) ? preset : "round"),
    aspect: frac(a.aspect, ASPECT[orientation], ASPECT.min, ASPECT.max),
    parts: cleanParts(a.parts, orientation),
    color: hex(a.color, "#2F6FED"),
    accent: hex(a.accent, "#1B2A4A"),
    belly: hex(a.belly, ""),
  };
}

// Old Change It saves (before shared assets) kept the look in content.shape:
// { base, parts, stand, color, accent }. This turns it into a hero asset that
// draws exactly the same.
export function assetFromShape(shape = {}, name = "thing") {
  return normalizeAsset({
    id: "hero",
    role: "hero",
    name,
    preset: PRESET_IDS.includes(shape.base) ? shape.base : "vase",
    orientation: "upright",
    parts: Array.isArray(shape.parts) ? shape.parts : [],
    color: shape.color,
    accent: shape.accent,
  }, { name });
}

// The asset for a role in a list (or undefined).
export function findAsset(assets, role) {
  return Array.isArray(assets) ? assets.find((a) => a && a.role === role) : undefined;
}

// The hero of a Spark: what the kid typed, as itself.
export function heroOf(spark) {
  return findAsset(spark?.assets, "hero") || spark?.assets?.[0];
}
