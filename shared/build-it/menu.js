// Build It: the coded behavior menu.
//
// Everything the AI (or a kid in Remix) can choose for a Build It Spark is listed
// here. The physics code (shared/build-it/world.js) knows how to make every item.
// The AI never places a piece, a goal or a wall and never writes a coordinate:
// levels are hand-made in ./levels.js, and only the kid places pieces.
//
// Build It's three steps: Tune it (drop things on a test bench and turn the knobs),
// Build it (place pieces to get your thing into the goal), Run it (3 tricky levels),
// then Ignite replays the last machine as a show.

export { STAGES } from "../change-it/menu.js";

// The things that roll, fall and fly. Each is a coded Matter.js body in world.js.
// "topic" is the kid's topic itself, with a body made from its outline (shared/assets).
export const THINGS = {
  topic: "the topic itself (its own shape, from the Spark's machine asset)",
  ball: "a ball that rolls and bounces",
  marble: "a small, heavy marble",
  cart: "a little cart on two wheels",
  crate: "a box that slides and tumbles",
  egg: "an egg: wobbles if it lands too hard",
  rocket: "a rocket that boosts upward for a moment after it's dropped",
};
export const THING_IDS = Object.keys(THINGS);

// Pieces the kid can place. Each Spark gets a toolbox of 4 different ones.
export const PIECES = {
  ramp: "a straight ramp",
  curve: "a curved ramp, like a skate bowl",
  spring: "a springy pad that bounces things up",
  seesaw: "a seesaw that tips when something lands",
  fan: "a fan that blows things the way it points",
  paddle: "a spinning paddle wheel",
  bucket: "a cup that catches things (tilt it to pour)",
  domino: "a domino that falls and knocks the next thing",
};
export const PIECE_IDS = Object.keys(PIECES);

// What a knob tunes in step 1 (and keeps tuning later). 3 different per Spark.
export const KNOB_MOVES = {
  gravity: "how hard things fall, from the Moon to Jupiter",
  bounce: "how bouncy things are",
  slide: "how slippery or grippy surfaces are",
  weight: "how heavy the thing is",
  size: "how big the thing is",
  wind: "a breeze blowing left or right",
};
export const KNOB_IDS = Object.keys(KNOB_MOVES);

// Twists that make a step 3 round harder. Coded in world.js and step-run.js.
export const TWISTS = {
  none: "no twist",
  moon: "Moon gravity: everything falls slowly",
  slippery: "everything is icy",
  "few-pieces": "only 3 pieces allowed",
  "must-bounce": "the thing has to touch a spring on the way",
  "ring-bell": "ring the bell on the way to the goal",
};
export const TWIST_IDS = Object.keys(TWISTS);

// What Ignite does at the end.
export const REVEALS = {
  "slow-mo": "your machine runs in slow motion with a trail",
  fireworks: "fireworks burst when the thing lands in the goal",
  parade: "all 4 things run your machine one after another",
  blueprint: "the screen turns into a blueprint of your machine, with labels",
};
export const REVEAL_IDS = Object.keys(REVEALS);

export const GRID = { cols: 24, rows: 14 }; // the build area, in cells
export const CELL = 40;                     // world units per cell (960 × 560 world)
export const MAX_PIECES = 6;
export const ANGLES = { min: -60, max: 60, step: 15 };
export const SIZES = { min: 2, max: 6 };    // piece length in cells
