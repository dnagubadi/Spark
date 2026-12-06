// Shared assets: what we tell the AI about describing a thing's look, and the JSON
// schema for one asset. Every journey's prompt includes ASSET_RULES and asks for
// one asset per role it needs (see ROLES in ./menu.js).

import { SHAPE_IDS, PRESETS, ORIENTATIONS, ORIENTATION_IDS, PARTS, PART_IDS, MAX_PARTS, PROFILE, ASPECT } from "./menu.js";

const lines = (obj, say = (v) => v) => Object.entries(obj).map(([k, v]) => `  ${k}: ${say(v)}`).join("\n");

// Three worked examples, so the AI sees what a good outline looks like.
const EXAMPLES = [
  {
    role: "hero", name: "shark", preset: "custom", orientation: "lying",
    profile: [0.12, 0.3, 0.55, 0.8, 0.95, 1, 0.9, 0.7, 0.45, 0.2], aspect: 3.2,
    parts: [{ kind: "tail-fin", at: 0 }, { kind: "fin-top", at: 0.55 }, { kind: "fins-side", at: 0.62 }, { kind: "face", at: 0.86 }],
    color: "#6FA8DC", accent: "#2E5E8C", belly: "#EAF4FF",
  },
  {
    role: "hero", name: "rocket", preset: "custom", orientation: "upright",
    profile: [0.7, 0.76, 0.8, 0.8, 0.8, 0.8, 0.77, 0.66, 0.45, 0.2], aspect: 2.6,
    parts: [{ kind: "fins-side", at: 0.12 }, { kind: "windows", at: 0.62 }, { kind: "flame", at: 0 }],
    color: "#F2F4F8", accent: "#E4572E", belly: "",
  },
  {
    role: "hero", name: "cat", preset: "custom", orientation: "upright",
    profile: [0.85, 1, 0.95, 0.78, 0.6, 0.55, 0.68, 0.78, 0.72, 0.5], aspect: 1.5,
    parts: [{ kind: "ears", at: 1 }, { kind: "tail", at: 0.2 }, { kind: "face", at: 0.8 }],
    color: "#F4A259", accent: "#8C4A1E", belly: "#FFE9D2",
  },
];

export const ASSET_RULES = `How to describe a thing's look (an "asset"). Our code draws it from your numbers;
you never draw, write SVG or write code.
- orientation:
${lines(ORIENTATIONS)}
- profile: ${PROFILE.min} to ${PROFILE.max} numbers from ${PROFILE.low} to ${PROFILE.high}. Each is half the width of the
  body at an evenly spaced point along it (upright: bottom to top; lying: back end to front end).
  Think of tracing the thing's outline from the side. The widest point is 1.
- aspect: how long the body is compared to its widest point (${ASPECT.min} to ${ASPECT.max}). A ball is 1, a cat
  sitting 1.5, a rocket 2.6, a shark 3, a bus 2.6, a snake 6.
- preset: "custom" to use your profile. Or one of these stored shapes, if it truly fits better:
${lines(PRESETS)}
- parts: 0 to ${MAX_PARTS}, each { kind, at }. "at" is where along the body it goes (0 = bottom or back,
  1 = top or front). Parts:
${lines(PARTS, (p) => p.says)}
- color: main body color, accent: darker detail color, belly: a lighter color for the underside
  or tummy ("" for none). All #RRGGBB.
Make it recognizable at a glance: a kid should say "that's a shark!" from the outline and parts alone.
Worked examples:
${EXAMPLES.map((e) => JSON.stringify(e)).join("\n")}`;

// The JSON schema for one asset, for the given roles.
export function assetSchema(roles) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["role", "name", "preset", "orientation", "profile", "aspect", "parts", "color", "accent", "belly"],
    properties: {
      role: { type: "string", enum: roles },
      name: { type: "string", description: "what it is, 1 or 2 words, like 'shark'" },
      preset: { type: "string", enum: SHAPE_IDS },
      orientation: { type: "string", enum: ORIENTATION_IDS },
      profile: {
        type: "array",
        description: `${PROFILE.min} to ${PROFILE.max} half-widths, ${PROFILE.low} to ${PROFILE.high}, bottom/back to top/front`,
        items: { type: "number" },
      },
      aspect: { type: "number", description: `length ÷ widest width, ${ASPECT.min} to ${ASPECT.max}` },
      parts: {
        type: "array",
        description: `0 to ${MAX_PARTS} parts`,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["kind", "at"],
          properties: {
            kind: { type: "string", enum: PART_IDS },
            at: { type: "number", description: "0 = bottom/back, 1 = top/front" },
          },
        },
      },
      color: { type: "string", description: "body color as #RRGGBB" },
      accent: { type: "string", description: "darker detail color as #RRGGBB" },
      belly: { type: "string", description: "lighter underside/tummy color as #RRGGBB, or empty" },
    },
  };
}
