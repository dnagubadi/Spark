// Explore It without AI: hand-written starters for the topics the expo sees most,
// and a fill-in-the-blanks template for everything else (it guesses the biome from
// the topic's words). Steps 2 and 3 offline come from normalizeExploreItSteps({}),
// which picks 4 landmarks that fit the biome, with true general facts.

const knob = (label, does, low, high, start, up, down) => ({ label, does, low, high, start, up, down });
const find = (name, extra) => ({ role: "find", name, preset: "round", orientation: "upright", profile: [0.5, 0.85, 1, 1, 0.85, 0.5], aspect: 1, parts: [], color: "#FFB627", accent: "#1B2A4A", belly: "", ...extra });

const STARTERS = [
  {
    match: ["ocean", "oceans", "sea", "seas", "underwater", "fish", "shark", "sharks", "whale", "whales", "coral", "reef", "turtle", "turtles", "octopus"],
    body: {
      title: "Deep Blue",
      content: {
        thing: "ocean", biome: "ocean", explorer: "diver", tryThis: "Turn Deep up and watch the sea grow.", panelTitle: "ADD",
        reveal: { title: "DIVE TOUR", text: "Press Ignite to swim over your whole ocean. The ocean covers about 7 parts out of 10 of Earth.", after: "What an ocean! Save it to keep it." },
        fact: "More than half of the oxygen we breathe comes from tiny ocean plants called phytoplankton.",
      },
      controls: {
        joystick: { label: "Swim", does: "walk" },
        knobs: [
          knob("Deep", "water", "Shallow", "Deep", 50, "More sea! Deep water looks darker because less light gets down there.", "Less sea. Shallow water near land is where most sea life lives."),
          knob("Warm", "warmth", "Icy", "Tropical", 70, "Warmer water. Coral reefs only grow in warm, clear seas.", "Colder! Near the poles the sea can freeze into sea ice."),
          knob("Kelp", "wild", "Sandy", "Jungle", 40, "More kelp and rocks. Kelp forests can grow 50 cm in a day!", "A sandy sea floor, open and flat."),
        ],
        buttons: [{ label: "Reef", does: "reef" }, { label: "Trench", does: "canyon" }, { label: "Island", does: "mountain" }, { label: "Lagoon", does: "lake" }],
        ignite: { label: "Dive tour", does: "flyover" },
      },
      assets: [find("pearl", { color: "#F4F1EA", accent: "#9CC3FF" })],
    },
  },
  {
    match: ["moon", "space", "mars", "planet", "planets", "astronaut", "astronauts", "lunar"],
    body: {
      title: "Moon Base",
      content: {
        thing: "moon", biome: "moon", explorer: "astronaut", tryThis: "Turn Craters up and watch the ground.", panelTitle: "ADD",
        reveal: { title: "MOON TOUR", text: "Press Ignite to fly over your Moon. Footprints on the Moon can last for millions of years.", after: "One small step! Save your Moon to keep it." },
        fact: "The Moon has no wind, so the footprints astronauts left in 1969 are still there.",
      },
      controls: {
        joystick: { label: "Moon walk", does: "walk" },
        knobs: [
          knob("Seas", "water", "Few", "Many", 40, "More dark 'seas'. They're old lava plains, not water!", "Fewer dark seas, more bright highlands."),
          knob("Peaks", "height", "Flat", "Peaky", 50, "Taller peaks! Some Moon mountains are as tall as Everest.", "Flatter ground, easier for a rover."),
          knob("Rocks", "wild", "Smooth", "Bumpy", 40, "More rocks: bits blasted out when space rocks hit.", "Smoother dust, called regolith."),
        ],
        buttons: [{ label: "Crater", does: "crater" }, { label: "Rille", does: "canyon" }, { label: "Peak", does: "mountain" }, { label: "Rover track", does: "path" }],
        ignite: { label: "Fly over", does: "flyover" },
      },
      assets: [find("moon rock", { color: "#C9CDD4", accent: "#1B2A4A" })],
    },
  },
  {
    match: ["rainforest", "rainforests", "jungle", "jungles", "forest", "forests", "amazon", "monkey", "monkeys", "sloth", "parrot"],
    body: {
      title: "Rainforest Trek",
      content: {
        thing: "rainforest", biome: "forest", explorer: "ranger", tryThis: "Turn Jungle up and watch it grow.", panelTitle: "ADD",
        reveal: { title: "DAY IN THE JUNGLE", text: "Press Ignite to watch a whole day pass in your rainforest.", after: "What a trek! Save your rainforest to keep it." },
        fact: "Rainforests cover a small part of Earth but are home to more than half of all land animals and plants.",
      },
      controls: {
        joystick: { label: "Trek", does: "walk" },
        knobs: [
          knob("Jungle", "wild", "Clearing", "Thick", 60, "Thicker jungle! Trees grow tall to reach the sunlight.", "A clearing. Sunlight reaches the forest floor here."),
          knob("Rain", "water", "Dry", "Soaked", 40, "More rivers and swamps. Some rainforests get rain almost every day.", "Drier. Without rain, the forest turns to grassland."),
          knob("Time", "time", "Day", "Night", 20, "Night falls. Lots of jungle animals wake up in the dark.", "Daytime. Birds and monkeys are busy."),
        ],
        buttons: [{ label: "River", does: "river" }, { label: "Big trees", does: "grove" }, { label: "Trail", does: "path" }, { label: "Pool", does: "lake" }],
        ignite: { label: "Day passes", does: "timelapse" },
      },
      assets: [find("frog", { color: "#7CC46A", accent: "#1B2A4A", parts: [{ kind: "face", at: 0.6 }, { kind: "legs", at: 0 }] })],
    },
  },
  {
    match: ["egypt", "egyptian", "pyramid", "pyramids", "pharaoh", "mummy", "mummies", "sphinx", "ancient"],
    body: {
      title: "Sands of Egypt",
      content: {
        thing: "desert", biome: "desert", explorer: "ranger", tryThis: "Turn River up and watch the green.", panelTitle: "BUILD",
        reveal: { title: "TREASURE MAP", text: "Press Ignite to unfold your map like an old treasure map.", after: "What an expedition! Save your map to keep it." },
        fact: "Ancient Egyptians built their cities along the Nile, because the river made the desert land good for farming.",
      },
      controls: {
        joystick: { label: "Explore", does: "walk" },
        knobs: [
          knob("River", "water", "Dry", "Flooding", 30, "The Nile floods! Every year its water left rich mud for farms.", "Drier. Without the river, it's sand as far as you can see."),
          knob("Dunes", "height", "Flat", "Tall", 40, "Taller dunes. Wind piles sand into hills that slowly move.", "Flat sand. Easier walking!"),
          knob("Heat", "warmth", "Cool", "Scorching", 80, "Hotter! Desert sand can get hot enough to cook an egg.", "Cooler. Deserts can get cold at night."),
        ],
        buttons: [{ label: "Oasis", does: "lake" }, { label: "Nile", does: "river" }, { label: "Valley", does: "canyon" }, { label: "Road", does: "path" }],
        ignite: { label: "Unfold map", does: "unfold" },
      },
      assets: [find("scarab", { color: "#2F9E8F", accent: "#FFB627", orientation: "lying", aspect: 1.4, profile: [0.5, 0.85, 1, 1, 0.9, 0.6], parts: [{ kind: "legs", at: 0.5 }] })],
    },
  },
];

// Words that hint at a biome, for the template.
const BIOME_WORDS = [
  ["ocean", ["sea", "beach", "fish", "shark", "whale", "dolphin", "reef", "coral", "turtle", "octopus", "submarine", "boat", "ship", "pirate"]],
  ["moon", ["moon", "mars", "space", "planet", "star", "alien", "rocket", "comet", "asteroid"]],
  ["ice", ["ice", "arctic", "antarctic", "penguin", "polar", "snow", "winter", "glacier", "iceberg", "north"]],
  ["desert", ["desert", "sand", "camel", "cactus", "egypt", "dune", "sahara", "lizard"]],
  ["cave", ["cave", "caves", "crystal", "bat", "underground", "mine", "gem", "dragon"]],
  ["city", ["city", "castle", "town", "rome", "ruin", "ruins", "knight", "street", "building", "maya"]],
  ["forest", ["forest", "jungle", "tree", "wood", "woods", "bear", "deer", "owl", "dinosaur", "dinosaurs", "backyard", "garden", "bug", "bugs"]],
];
const EXPLORER_FOR = { ocean: "diver", moon: "astronaut", cave: "robot", ice: "ranger", desert: "ranger", city: "kid", forest: "ranger", island: "kid" };

function template(t) {
  const words = t.split(/[^a-z]+/).filter(Boolean);
  const has = (w) => words.includes(w) || words.includes(`${w}s`) || words.includes(`${w}es`);
  const biome = (BIOME_WORDS.find(([, list]) => list.some(has)) || ["island"])[0];
  const word = words.filter((w) => !["a", "an", "the", "my", "of"].includes(w)).slice(-1)[0] || "world";
  const Word = word.charAt(0).toUpperCase() + word.slice(1);
  return {
    title: `${Word} World`.slice(0, 32),
    content: {
      thing: word, biome, explorer: EXPLORER_FOR[biome], tryThis: "Turn Water and watch the map change.", panelTitle: "ADD",
      reveal: { title: "FLY OVER", text: `Press Ignite to fly over your whole ${word} world.`, after: "What a world! Save it to keep it." },
      fact: "Every place on Earth is shaped by water, height and warmth.",
    },
    controls: {
      joystick: { label: "Walk", does: "walk" },
      knobs: [
        knob("Water", "water", "Dry", "Flooded", 45, "More water! Most living things need to live near water.", "Drier. Less water means fewer plants can grow."),
        knob("Hills", "height", "Flat", "Peaks", 45, "Taller hills. High up, it gets colder and windier.", "Flatter land, easier to walk and to farm."),
        knob("Wild", "wild", "Bare", "Thick", 40, "Wilder! More plants and rocks to explore around.", "Barer ground. You can see far."),
      ],
      buttons: [{ label: "River", does: "river" }, { label: "Lake", does: "lake" }, { label: "Trees", does: "grove" }, { label: "Mountain", does: "mountain" }],
      ignite: { label: "Fly over", does: "flyover" },
    },
    assets: [find(word, { parts: [{ kind: "face", at: 0.55 }] })],
  };
}

export function exploreItOfflineDraft(t) {
  const words = t.toLowerCase().split(/[^a-z]+/);
  const starter = STARTERS.find((s) => s.match.some((w) => words.includes(w)));
  return structuredClone(starter ? starter.body : template(t.toLowerCase()));
}
