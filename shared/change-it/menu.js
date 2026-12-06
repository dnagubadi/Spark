// Change It: the coded behavior menu.
//
// Everything the AI (or a kid in Remix) can choose for a Change It Spark is listed
// here. The drawing code (scene.js, plus the shared renderer in studio/src/assets/) knows how to do
// every item. If something isn't on this menu, it can't happen, so a Spark can't break.
//
// To add a new move: add it here, then teach scene.js how to draw it.

// What the thing looks like (its outline, which way it lies, its parts and colors)
// is a shared asset now, so every journey can draw the kid's topic the same way.
// See shared/assets/menu.js. Change It keeps only its own things here: the stand,
// the knob and button moves, the joystick, the reveals and the stage.

// What the thing sits on.
export const STANDS = {
  wheel: "a spinning potter's wheel",
  plate: "a plate",
  pedestal: "a museum pedestal",
  table: "a tabletop",
  none: "nothing, it floats",
};

// What a knob can do. Each Spark gives its 3 knobs 3 different moves.
export const KNOB_MOVES = {
  "stretch-tall": "makes it taller or shorter (longer or shorter if it lies down)",
  "stretch-wide": "makes it wider or thinner (fatter or slimmer if it lies down)",
  "bend-sides": "bends the sides from straight to round",
  wobble: "adds wiggly bumps to the outline",
  taper: "makes the top (or front) narrower or wider than the bottom (or back)",
  "puff-top": "puffs the top part (or the front) out",
};

// What a button can do.
export const BUTTON_MOVES = {
  color: "paints the whole thing one color",
  pattern: "adds a pattern on top",
  sticker: "sticks a sticker on the front",
};
export const PATTERNS = ["speckles", "stripes", "zigzag", "dots"];
export const STICKERS = ["star", "heart", "spark", "flower", "bolt"];

// What the joystick does.
export const JOYSTICK_MOVES = {
  spin: "spins it around",
  tilt: "tilts it side to side",
};

// What Ignite does: the big reveal at the end.
export const REVEALS = {
  fire: "fires it in a kiln: colors deepen and it turns shiny",
  bake: "bakes it: it rises a little, turns golden and steams",
  sparkle: "magic sparkles swirl around it and it glows",
  freeze: "freezes it: frost and icy blue shimmer",
};

// The stage behind the thing. Named Spark palette colors only.
export const STAGES = {
  peach: "#FFE9DA",
  sky: "#E3F0FF",
  cream: "#FFF6EA",
  sun: "#FFF0B3",
};

export const KNOB_IDS = Object.keys(KNOB_MOVES);
export const BUTTON_IDS = Object.keys(BUTTON_MOVES);
