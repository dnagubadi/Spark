// Shared assets: the coded menu for "the thing the kid typed", drawn on screen.
//
// Every journey needs to show the kid's topic as itself: the pot you shape in
// Change It, the character that bops to the beat in Hear It, the sprites in
// Catch It and Explore It, the bodies in Build It. They all use ONE asset format,
// described here, and ONE renderer (studio/src/assets/render.js).
//
// The AI never draws anything. It describes the thing as plain data that our code
// can check and clamp: an outline as a list of widths, which way it lies, a few
// parts from this menu, and colors. Our code does the drawing.
//
// An asset looks like this (shared/assets/normalize.js makes sure of it):
// {
//   "id": "hero", "role": "hero", "name": "shark",
//   "preset": "custom",            "custom" = use profile; or a stored preset (vase, bottle...)
//   "orientation": "lying",        "upright" (stands up) or "lying" (lies along the ground)
//   "profile": [0.15, 0.45, 0.8, 1, 0.95, 0.7, 0.4, 0.2],
//                                  6 to 12 half-widths (0.05 to 1), evenly spaced along the
//                                  body: bottom to top when upright, back to front when lying
//   "aspect": 3,                   how long the body is compared to its widest point
//   "parts": [ { "kind": "fin-top", "at": 0.55 }, ... ],   up to 4; "at" is 0..1 along the body
//   "color": "#6FA8DC", "accent": "#2E5E8C",
//   "belly": "#EAF4FF"             a second color for the underside or front ("" = none)
// }

// Stored outlines. These are the 7 body shapes Change It started with, kept exactly
// so old Sparks look the same. "custom" means "use the asset's own profile".
export const PRESETS = {
  vase: "a vase or pot with a curvy belly",
  bowl: "a wide, low bowl",
  round: "a round ball or blob",
  box: "a box or block with straight sides",
  cone: "a cone, wide at the bottom, pointy at the top",
  tower: "a tall tower or tube",
  bottle: "a bottle with a narrow neck",
};
export const PRESET_IDS = Object.keys(PRESETS);
export const SHAPE_IDS = ["custom", ...PRESET_IDS];

export const ORIENTATIONS = {
  upright: "stands up: the profile goes from the bottom to the top (pot, rocket, cat sitting, tree)",
  lying: "lies along the ground: the profile goes from the back to the front (shark, car, bus, caterpillar)",
};
export const ORIENTATION_IDS = Object.keys(ORIENTATIONS);

// Profile limits: how many widths, and how thin or wide each can be.
export const PROFILE = { min: 6, max: 12, low: 0.05, high: 1 };
// Body length ÷ widest width. A ball is about 1, a shark about 3, a snake 6.
export const ASPECT = { min: 0.4, max: 6, upright: 1.4, lying: 3 };

// Parts. Each one sits at a spot along the body ("at": 0 = bottom/back, 1 = top/front),
// so it follows the body when a knob reshapes it. `at` gives the usual spot when the
// asset stands up and when it lies down.
export const PARTS = {
  face: { says: "eyes and a smile", at: { upright: 0.55, lying: 0.85 } },
  ears: { says: "two pointy ears on top of the head", at: { upright: 1, lying: 0.85 } },
  horns: { says: "two horns on top of the head", at: { upright: 1, lying: 0.88 } },
  mane: { says: "a fluffy mane or hair around the head", at: { upright: 0.8, lying: 0.85 } },
  "fin-top": { says: "one fin sticking up from the back (shark, dolphin)", at: { upright: 1, lying: 0.55 } },
  "fins-side": { says: "fins low on the sides (rocket fins, fish fins)", at: { upright: 0.12, lying: 0.65 } },
  tail: { says: "a long curvy tail (cat, dog, dragon, monkey)", at: { upright: 0.2, lying: 0 } },
  "tail-fin": { says: "a fish or shark tail fin at the back end", at: { upright: 0, lying: 0 } },
  spikes: { says: "a row of spikes or plates along the back (dragon, dinosaur, hedgehog)", at: { upright: 0.6, lying: 0.5 } },
  wings: { says: "a wing on each side (bird, dragon, plane, bee)", at: { upright: 0.6, lying: 0.55 } },
  legs: { says: "little legs underneath", at: { upright: 0, lying: 0.5 } },
  wheels: { says: "wheels at the bottom (car, bus, train, skateboard)", at: { upright: 0, lying: 0.5 } },
  windows: { says: "a row of windows, or portholes on a rocket", at: { upright: 0.6, lying: 0.5 } },
  flame: { says: "fire coming out of one end (rocket engine at 0, volcano top at 1)", at: { upright: 0, lying: 0 } },
  handles: { says: "a handle on each side (mug, pot, trophy)", at: { upright: 0.62, lying: 0.5 } },
  lid: { says: "a lid with a knob on top", at: { upright: 1, lying: 0.5 } },
  spout: { says: "a spout on one side (teapot, watering can)", at: { upright: 0.55, lying: 0.6 } },
  antenna: { says: "an antenna on top (robot, bug)", at: { upright: 1, lying: 0.9 } },
  candles: { says: "candles on top (cake)", at: { upright: 1, lying: 0.5 } },
  leaf: { says: "a stem and a leaf on top (fruit, plant)", at: { upright: 1, lying: 0.5 } },
  propeller: { says: "a spinning propeller or fan at one end (plane nose, boat back, windmill top)", at: { upright: 1, lying: 1 } },
  sail: { says: "a mast with a sail on top (sailboat)", at: { upright: 0.7, lying: 0.5 } },
  brakes: { says: "brake pads near the bottom (coaster car, bike, train)", at: { upright: 0, lying: 0.5 } },
  light: { says: "a bright lamp or headlight (lighthouse top, car front, robot chest)", at: { upright: 0.85, lying: 0.95 } },
  chimney: { says: "a pipe or vent on top that lets smoke, steam or lava out (volcano vent, train, factory)", at: { upright: 1, lying: 0.75 } },
  shield: { says: "a tough plate or shell over the top (heat shield, turtle shell, helmet, roof)", at: { upright: 0.8, lying: 0.5 } },
  beams: { says: "criss-cross support beams underneath (bridge, tower, stilts)", at: { upright: 0, lying: 0.5 } },
};
export const PART_IDS = Object.keys(PARTS);
export const MAX_PARTS = 4;

// Parts that can't sensibly go together: keep the first one the AI listed.
export const CLASHES = [
  ["tail", "tail-fin"],
  ["legs", "wheels"],
  ["ears", "horns"],
  ["lid", "candles", "leaf"],
];

// Which assets each journey asks for. Each role is one asset in a Spark's `assets`.
export const ROLES = {
  "change-it": { hero: "the one thing the kid shapes" },
  "hear-it": { hero: "a character for the topic that bops to the music" },
  "catch-it": { player: "what the kid moves", good: "a thing to catch", bad: "a thing to dodge" },
  "explore-it": { player: "the kid's explorer", landmark: "a big place on the map", find: "a small thing to discover" },
  "build-it": { machine: "the main machine or body", piece: "a piece to build with" },
};
export const MAX_ASSETS = 4;
