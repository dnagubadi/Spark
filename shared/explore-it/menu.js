// Explore It: the coded menu. The AI picks from these lists and writes the words;
// it never draws the map or chooses positions (world-gen.js does that from a seed).

// What kind of world it is. Each biome has coded tile colors and walk rules (tiles.js, world-gen.js).
export const BIOMES = {
  island: "a sunny island with beaches",
  ocean: "the ocean, with reefs and deep water (you swim)",
  forest: "a forest or jungle",
  desert: "a desert with dunes and canyons",
  ice: "an icy land with snow and frozen lakes",
  moon: "the Moon or another planet, with craters",
  cave: "an underground cave with crystals",
  city: "an old city or ruins",
};

// The explorer you walk as. Drawn in code.
export const EXPLORERS = {
  ranger: "a park ranger with a hat",
  diver: "a diver (can swim in deep water)",
  astronaut: "an astronaut (bouncy low-gravity walk)",
  robot: "a little rover robot",
  kid: "a kid with a backpack",
};

// What a knob shapes in step 1. 3 different per Spark.
export const KNOB_MOVES = {
  water: "how much is water and how much is land",
  height: "flat land or tall hills and mountains",
  wild: "bare ground or full of plants and rocks",
  warmth: "icy cold or hot and dry",
  time: "day, sunset or night",
  size: "a small world or a big one",
};

// What a button adds in step 1. 4 different per Spark. Each press adds one more (max 3).
export const FEATURES = {
  river: "a river from high ground to the water",
  lake: "a lake",
  mountain: "a mountain",
  grove: "a patch of trees",
  canyon: "a canyon",
  crater: "a crater",
  reef: "a coral reef",
  path: "a winding path",
};
export const MAX_FEATURE = 3;

// Places to visit in step 2. Placed by code where they can be reached.
export const LANDMARKS = {
  nest: "a nest", cave: "a cave mouth", ruin: "old ruins", tower: "a lookout tower",
  wreck: "a shipwreck", crater: "a crater with a flag", falls: "a waterfall", camp: "a campsite",
  temple: "a temple", arch: "a rock or coral arch", hole: "an ice fishing hole", treehouse: "a tree house",
  vent: "a steaming vent", lab: "a science station",
};

// Things that move around the world. Coded movement patterns.
export const CREATURES = {
  wander: "walks around slowly",
  swim: "swims in water",
  fly: "flies in circles",
  hop: "hops from spot to spot",
  hide: "hides and peeks out when you get close",
};

export const REVEALS = {
  flyover: "the camera flies over your whole world",
  timelapse: "a whole day passes: sunrise, noon, sunset, stars",
  postcard: "your world turns into a postcard with your journal stamps",
  unfold: "the map unfolds like a paper treasure map",
};

export const WORLD = { cols: 64, rows: 40, tile: 32 };

export const BIOME_IDS = Object.keys(BIOMES);
export const EXPLORER_IDS = Object.keys(EXPLORERS);
export const KNOB_IDS = Object.keys(KNOB_MOVES);
export const FEATURE_IDS = Object.keys(FEATURES);
export const LANDMARK_IDS = Object.keys(LANDMARKS);
export const CREATURE_IDS = Object.keys(CREATURES);
export const REVEAL_IDS = Object.keys(REVEALS);

// Where each knob sits when the Spark doesn't have it (0..100).
export const KNOB_DEFAULTS = { water: 45, height: 45, wild: 40, warmth: 50, time: 25, size: 50 };
