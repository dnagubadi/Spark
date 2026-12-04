// Small clean-up helpers shared by every journey's normalizer. Whatever comes back
// from the AI, a remix or a share link goes through these before it's played.

const HEX = /^#[0-9a-fA-F]{6}$/;

// A trimmed string, or the fallback, cut to max characters.
export function text(value, fallback, max = 80) {
  const s = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  return (s || fallback).slice(0, max);
}

// value if it's one of allowed, else fallback.
export function pick(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}
export const oneOf = pick;

// "#RRGGBB" (upper case) or the fallback.
export function hex(value, fallback) {
  return typeof value === "string" && HEX.test(value) ? value.toUpperCase() : fallback;
}

// A whole number clamped to lo..hi, or the fallback.
export function num(value, fallback, lo, hi) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(Math.min(hi, Math.max(lo, n)));
}

// Exactly len whole numbers in min..max. Missing or junk entries become fill.
export function intList(list, len, min, max, fill) {
  const src = Array.isArray(list) ? list : [];
  return Array.from({ length: len }, (_, i) => {
    const n = Number(src[i]);
    return Number.isInteger(n) && n >= min && n <= max ? n : fill;
  });
}
