// The five Spark journeys. A journey is a coded game framework (Declan's code).
// The AI only fills in content and presentation, and picks behaviors from each
// journey's coded menu. It never writes mechanics.
//
// This file is shared by the browser (studio/) and the server functions (functions/).

export const JOURNEYS = [
  {
    id: "change-it",
    name: "Change It",
    verb: "Shape and style a thing, then reveal it",
    kid: "Shape it your way.", // the short line kids see on the overview
    engine: "p5.js",
    purpose: "one thing's shape and look: you design an object",
    steps: ["Make it", "Move it", "Show it"],
    icon: "shape",
    built: true,
  },
  {
    id: "hear-it",
    name: "Hear It",
    verb: "Make sounds, stack a song, train your ear",
    kid: "Play it. Stack it. Make a song.", // the short line kids see on the overview
    engine: "Tone.js",
    purpose: "sound: pitch, rhythm, layering and effects",
    steps: ["Play it", "Stack it", "Match it"],
    icon: "wave",
    built: true,
  },
  {
    id: "catch-it",
    name: "Catch It",
    verb: "Catch the good things, dodge the rest",
    kid: "Catch the good things.", // the short line kids see on the overview
    engine: "Phaser",
    purpose: "living things and trade-offs: every strength costs something",
    steps: ["Tune it", "Catch it", "Beat it"],
    icon: "catch",
    built: false,
  },
  {
    id: "explore-it",
    name: "Explore It",
    verb: "Travel through a world and find things out",
    kid: "Make the place. Walk it. Find things.", // the short line kids see on the overview
    engine: "Phaser + Tiled",
    purpose: "places: geography, habitats, why a place is like it is",
    steps: ["Shape it", "Walk it", "Find it"],
    icon: "map",
    built: true,
  },
  {
    id: "build-it",
    name: "Build It",
    verb: "Build a machine and watch the physics play out",
    kid: "Meet the parts. Build it. Test it.", // the short line kids see on the overview
    engine: "Matter.js",
    purpose: "how things work: build the real thing part by part, then test what each part does",
    steps: ["Meet the parts", "Build it", "Test it"],
    icon: "gear",
    built: true,
  },
];

export const JOURNEY_IDS = JOURNEYS.map((j) => j.id);

export function journeyById(id) {
  return JOURNEYS.find((j) => j.id === id) || null;
}

// Fit words shown on the Ranked screen, from 1 (could work) to 5 (great fit).
export function fitWord(fit) {
  if (fit >= 5) return "Great fit";
  if (fit >= 4) return "Good fit";
  if (fit >= 2) return "Could work";
  return "A stretch";
}
