// Explore It without AI: hand-written starters for the topics the expo sees most,
// and a fill-in-the-blanks template for everything else (it guesses the biome from
// the topic's words). Each starter has hand-written steps 2 and 3 (STEPS below) that teach
// the topic's basics; the template's steps come from normalizeExploreItSteps({}), which
// picks 4 landmarks that fit the biome, with true general facts.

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
        goals: [
          { control: "knob", index: 0, want: "high", say: 'Most of Earth is ocean. Turn Deep all the way up.', why: 'Oceans cover about 7 parts out of 10 of our planet.' },
          { control: "button", index: 0, want: "add", say: 'Corals need warm, sunny, shallow water. Add a Reef.', why: 'Reefs are built by tiny animals called coral polyps. About 1 in 4 sea creatures lives on one.' },
          { control: "button", index: 1, want: "add", say: 'The deepest places are long cracks in the sea floor. Add a Trench.', why: 'The deepest trench is about 11 km down, deeper than Mount Everest is tall.' },
        ],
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
    match: ["moon", "space", "planet", "planets", "astronaut", "astronauts", "lunar"],
    body: {
      title: "Moon Base",
      content: {
        thing: "moon", biome: "moon", explorer: "astronaut", tryThis: "Turn Craters up and watch the ground.", panelTitle: "ADD",
        reveal: { title: "MOON TOUR", text: "Press Ignite to fly over your Moon. Footprints on the Moon can last for millions of years.", after: "One small step! Save your Moon to keep it." },
        fact: "The Moon has no wind, so the footprints astronauts left in 1969 are still there.",
        goals: [
          { control: "knob", index: 0, want: "low", say: "The Moon's dark 'seas' hold no water at all. Turn Seas down.", why: "The Moon has no air, so liquid water can't stay on it. Its 'seas' are old lava." },
          { control: "button", index: 0, want: "add", say: 'Space rocks hit the Moon all the time. Add a Crater.', why: 'With no air to burn them up and no rain to wear craters away, the Moon keeps every crater.' },
          { control: "knob", index: 2, want: "high", say: 'Moon ground is covered in broken rock. Turn Rocks up.', why: 'When space rocks crash in, they blast out rocks and dust that cover the ground.' },
        ],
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
    match: ["mars", "martian", "rover", "rovers"],
    body: {
      title: "Mars Rover",
      content: {
        thing: "Mars", biome: "moon", explorer: "robot", tryThis: "Add a Volcano and look at the map.", panelTitle: "ADD",
        reveal: { title: "MARS TOUR", text: "Press Ignite to fly over your Mars. A day on Mars is only about 40 minutes longer than a day on Earth.", after: "Mission complete! Save your Mars to keep it." },
        fact: "Mars has two tiny moons, called Phobos and Deimos.",
        goals: [
          { control: "button", index: 2, want: "add", say: "Mars has the biggest volcano of any planet. Add a Volcano.", why: "Olympus Mons is about two and a half times as tall as Mount Everest." },
          { control: "button", index: 1, want: "add", say: "A giant canyon stretches across Mars. Add a Canyon.", why: "Valles Marineris is about as long as the United States is wide." },
          { control: "knob", index: 2, want: "high", say: "Rovers drive over rocks everywhere. Turn Rocks up.", why: "Some Mars rocks formed in water long ago, so Mars was once wetter than it is now." },
        ],
      },
      controls: {
        joystick: { label: "Drive", does: "walk" },
        knobs: [
          knob("Lowlands", "water", "Few", "Many", 40, "More low, flat plains. Some may once have been the floors of lakes.", "Fewer plains, more high ground."),
          knob("Peaks", "height", "Flat", "Peaky", 45, "Taller peaks! Mars' low gravity lets mountains grow huge.", "Flatter ground, easier for a rover."),
          knob("Rocks", "wild", "Smooth", "Rocky", 35, "More rocks for the rover to study.", "Smoother dust. Mars dust storms can cover the whole planet."),
        ],
        buttons: [{ label: "Crater", does: "crater" }, { label: "Canyon", does: "canyon" }, { label: "Volcano", does: "mountain" }, { label: "Rover track", does: "path" }],
        ignite: { label: "Fly over", does: "flyover" },
      },
      assets: [find("Mars rock", { color: "#C1563A", accent: "#1B2A4A" })],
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
        goals: [
          { control: "knob", index: 1, want: "high", say: 'Rainforests get rain almost every day. Turn Rain up.', why: "Many rainforests get more than 2 meters of rain a year. That's taller than a grown-up!" },
          { control: "knob", index: 0, want: "high", say: 'Plants crowd together, racing for sunlight. Turn Jungle up.', why: 'Trees grow very tall to reach the light, so the ground below stays dim and shady.' },
          { control: "button", index: 1, want: "add", say: 'The tallest trees poke out above all the rest. Add Big trees.', why: 'These giants are called emergent trees. Eagles and butterflies live up at the top.' },
        ],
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
        goals: [
          { control: "button", index: 1, want: "add", say: 'Egypt grew up along one great river. Add the Nile.', why: 'The Nile flooded every year and left rich mud, so farms could grow in the desert.' },
          { control: "knob", index: 1, want: "high", say: 'Wind piles desert sand into hills. Turn Dunes up.', why: 'Dunes slowly move as wind blows sand up one side and down the other.' },
          { control: "button", index: 0, want: "add", say: 'Travelers rested where water comes up from underground. Add an Oasis.', why: 'An oasis is a spot where underground water reaches the surface, so palm trees can grow.' },
        ],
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

// Offline template sets per biome: knobs, buttons and "Make it real" goals with true,
// general facts about that kind of place. (Ocean and Moon words use those starters.)
const B = (label, does) => ({ label, does });
const BIOME_SETS = {
  island: {
    knobs: [
      knob("Water", "water", "Dry", "Flooded", 45, "More water! The beach shrinks as the sea comes in.", "Less water. More land shows."),
      knob("Hills", "height", "Flat", "Peaks", 40, "Taller hills. High up, it gets colder and windier.", "Flatter land, easier to walk."),
      knob("Plants", "wild", "Bare", "Lush", 40, "More plants! Warm rain makes islands green.", "Barer ground, like a new island."),
    ],
    buttons: [B("River", "river"), B("Lagoon", "lake"), B("Palms", "grove"), B("Volcano", "mountain")],
    goals: [
      { control: "knob", index: 0, want: "high", say: "An island has water all around it. Turn Water up.", why: "An island is land with water on every side. Some are tiny, some are as big as a country." },
      { control: "button", index: 3, want: "add", say: "Many islands began as volcanoes under the sea. Add a Volcano.", why: "Hawaii's islands are the tops of volcanoes that grew up from the sea floor." },
      { control: "knob", index: 2, want: "high", say: "Seeds travel to islands. Turn Plants up.", why: "Seeds reach islands on the wind, on birds and floating in the sea, then grow." },
    ],
  },
  forest: {
    knobs: [
      knob("Rain", "water", "Dry", "Rainy", 35, "More rain! Streams and ponds fill up.", "Drier. Fewer plants can grow."),
      knob("Hills", "height", "Flat", "Hilly", 40, "Hillier. Water runs down the slopes.", "Flatter forest floor."),
      knob("Trees", "wild", "Few", "Thick", 40, "More trees! Thick forests are shady and cool.", "Fewer trees. Sunlight reaches the ground."),
    ],
    buttons: [B("Stream", "river"), B("Pond", "lake"), B("Big trees", "grove"), B("Trail", "path")],
    goals: [
      { control: "knob", index: 2, want: "high", say: "A forest is full of trees. Turn Trees up.", why: "Trees make the oxygen we breathe and give animals food and homes." },
      { control: "knob", index: 0, want: "high", say: "Trees need lots of water. Turn Rain up.", why: "A big tree can drink hundreds of liters of water on a hot day." },
      { control: "button", index: 0, want: "add", say: "Rain runs downhill into streams. Add a Stream.", why: "Water always flows downhill, so streams start high and run down to ponds, lakes and the sea." },
    ],
  },
  desert: {
    knobs: [
      knob("Water", "water", "Dry", "Wet", 35, "More water. Plants crowd around it.", "Drier. Only tough plants and animals live here."),
      knob("Dunes", "height", "Flat", "Tall", 40, "Taller dunes. Wind piles sand into hills.", "Flat sand, easier walking."),
      knob("Heat", "warmth", "Cool", "Scorching", 60, "Hotter! Desert sand can get hotter than a bath.", "Cooler. Deserts can get cold at night."),
    ],
    buttons: [B("Oasis", "lake"), B("Canyon", "canyon"), B("Cactus", "grove"), B("Road", "path")],
    goals: [
      { control: "knob", index: 0, want: "low", say: "Deserts get very little rain. Turn Water down.", why: "A desert gets less than 25 cm of rain a year. That's less than the length of a ruler!" },
      { control: "knob", index: 2, want: "high", say: "Many deserts bake in the sun. Turn Heat up.", why: "With no clouds to block it, the sun heats desert sand fast. At night it cools just as fast." },
      { control: "button", index: 1, want: "add", say: "Wind and old rivers carve deep valleys. Add a Canyon.", why: "Canyons are carved by water and wind wearing rock away over millions of years." },
    ],
  },
  ice: {
    knobs: [
      knob("Water", "water", "Dry", "Sea", 45, "More sea. In the cold it freezes into sea ice.", "More land, under snow."),
      knob("Warm", "warmth", "Freezing", "Mild", 50, "Warmer. Some ice melts into water.", "Colder! Water freezes into ice."),
      knob("Hills", "height", "Flat", "Peaks", 40, "Taller, snowy peaks.", "Flat, open ice."),
    ],
    buttons: [B("Frozen lake", "lake"), B("Glacier", "mountain"), B("Sled trail", "path"), B("Ice crack", "canyon")],
    goals: [
      { control: "knob", index: 1, want: "low", say: "The poles are the coldest places on Earth. Turn Warm down.", why: "Near the poles the sun stays low in the sky, so its light is weak and spread out." },
      { control: "knob", index: 0, want: "high", say: "The Arctic is mostly a frozen ocean. Turn Water up.", why: "The North Pole sits on floating sea ice. The South Pole is land under thick ice." },
      { control: "button", index: 1, want: "add", say: "Snow piled up for thousands of years makes glaciers. Add a Glacier.", why: "A glacier is a river of ice that slides very slowly downhill." },
    ],
  },
  cave: {
    knobs: [
      knob("Water", "water", "Dry", "Flooded", 30, "More water. Water slowly carves caves bigger.", "Drier tunnels."),
      knob("Rock", "height", "Open", "Rocky", 40, "More rock walls and pillars.", "Bigger, open caverns."),
      knob("Crystals", "wild", "Few", "Many", 40, "More crystals! Minerals in dripping water build them.", "Fewer crystals, plain rock."),
    ],
    buttons: [B("River", "river"), B("Pool", "lake"), B("Tunnel", "path"), B("Sinkhole", "crater")],
    goals: [
      { control: "knob", index: 0, want: "high", say: "Most caves are carved by water. Turn Water up.", why: "Rainwater is a tiny bit acidic, so over thousands of years it dissolves rock like limestone." },
      { control: "knob", index: 2, want: "high", say: "Dripping water grows rock shapes. Turn Crystals up.", why: "Drip by drip, minerals pile up into stalactites hanging down and stalagmites growing up." },
      { control: "button", index: 0, want: "add", say: "Some caves have rivers inside. Add a River.", why: "Underground rivers keep carving caves bigger, one tiny bit of rock at a time." },
    ],
  },
  city: {
    knobs: [
      knob("River", "water", "Dry", "Wide", 35, "More water. Boats can bring food and goods.", "Less water. People must dig wells."),
      knob("Hills", "height", "Flat", "Hilly", 40, "Hillier. High ground is easy to guard.", "Flat land, easy to build on."),
      knob("Parks", "wild", "Few", "Many", 30, "More parks and trees.", "More stone and streets."),
    ],
    buttons: [B("River", "river"), B("Road", "path"), B("Lake", "lake"), B("Hill", "mountain")],
    goals: [
      { control: "button", index: 0, want: "add", say: "Most old cities grew up next to a river. Add a River.", why: "Rivers gave cities water to drink, fish to eat and a way to move things by boat." },
      { control: "knob", index: 1, want: "high", say: "Castles were often built up high. Turn Hills up.", why: "From high ground, guards could see visitors and enemies coming from far away." },
      { control: "button", index: 1, want: "add", say: "Roads join a city to other towns. Add a Road.", why: "People built roads to trade food and goods between towns." },
    ],
  },
};

function template(t) {
  const words = t.split(/[^a-z]+/).filter(Boolean);
  const has = (w) => words.includes(w) || words.includes(`${w}s`) || words.includes(`${w}es`);
  const biome = (BIOME_WORDS.find(([, list]) => list.some(has)) || ["island"])[0];
  if (biome === "ocean") return STARTERS[0].body;
  if (biome === "moon") return STARTERS[1].body;
  const set = BIOME_SETS[biome] || BIOME_SETS.island;
  const word = words.filter((w) => !["a", "an", "the", "my", "of"].includes(w)).slice(-1)[0] || "world";
  const Word = word.charAt(0).toUpperCase() + word.slice(1);
  return {
    title: `${Word} World`.slice(0, 32),
    content: {
      thing: word, biome, explorer: EXPLORER_FOR[biome], tryThis: `Turn ${set.knobs[0].label} and watch the map change.`, panelTitle: "ADD",
      reveal: { title: "FLY OVER", text: `Press Ignite to fly over your whole ${word} world.`, after: "What a world! Save it to keep it." },
      fact: "Every place on Earth is shaped by water, height and warmth.",
      goals: set.goals,
    },
    controls: {
      joystick: { label: "Walk", does: "walk" },
      knobs: set.knobs,
      buttons: set.buttons,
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

// ---------- Hand-written steps 2 and 3 for the starters ----------
// Same shape as /api/steps (see normalize.js). The 4 landmarks are the 4 key parts of the
// place; the 2 landmark clues can only be answered with what those places taught.
const L = (does, label, text) => ({ does, label, text });
const STEPS = {
  "Deep Blue": {
    walk: {
      landmarks: [
        L("arch", "Coral Reef", "Coral reefs are built by tiny animals. About a quarter of all sea life lives on them."),
        L("vent", "Hot Vent", "Deep down, hot water bursts from the sea floor. Tube worms live here with no sunlight."),
        L("wreck", "Shipwreck", "Sunken ships turn into new reefs. Fish, crabs and coral move in."),
        L("lab", "Deep Sea Lab", "Sunlight only reaches about 200 meters down. Below that, the ocean is dark and cold."),
      ],
      creatures: [
        { does: "swim", label: "Sea turtle", text: "Sea turtles breathe air, so they swim up to the surface to breathe." },
        { does: "hide", label: "Octopus", text: "An octopus can change color in under a second to hide." },
      ],
    },
    find: {
      clues: [
        { say: "Where can tube worms live without any sunlight?", answer: 1, why: "Hot vents bring energy up from inside the Earth, so life can live in the dark." },
        { say: "Where could a quarter of all sea life live?", answer: 0, why: "Reefs are full of food and hiding spots, so they're the busiest places in the sea." },
        { say: "Oysters hide something shiny. Find the sparkle!", answer: "hidden", why: "An oyster makes a pearl by coating a grain of sand in smooth layers, over years." },
      ],
    },
  },
  "Moon Base": {
    walk: {
      landmarks: [
        L("crater", "Big Crater", "Craters form when space rocks smash into the Moon. Some are wider than a city."),
        L("lab", "Moon Base", "A day on the Moon lasts about two Earth weeks. Then night lasts two more."),
        L("tower", "Earth View", "From the Moon, Earth hangs in a black sky, and you can see it change shape like the Moon does."),
        L("cave", "Lava Tube", "Long ago, lava flowed on the Moon and left tunnels underground."),
      ],
      creatures: [
        { does: "wander", label: "Rover", text: "Rovers drive on the Moon so scientists can explore from far away." },
        { does: "hop", label: "Astronaut", text: "On the Moon you weigh about one sixth of what you do on Earth, so you bounce." },
      ],
    },
    find: {
      clues: [
        { say: "Where did a space rock leave its mark?", answer: 0, why: "No wind or rain wears craters away, so they can last billions of years." },
        { say: "Where did hot lava once flow underground?", answer: 3, why: "Lava tubes could one day shelter astronauts from heat, cold and space rocks." },
        { say: "Astronauts brought rocks home to study. Find one!", answer: "hidden", why: "Apollo astronauts brought about 382 kilograms of Moon rock back to Earth." },
      ],
    },
  },
  "Mars Rover": {
    walk: {
      landmarks: [
        L("crater", "Gale Crater", "Gale Crater once held a lake. The Curiosity rover has been exploring it since 2012."),
        L("vent", "Lava Fields", "Long ago, lava from giant volcanoes flowed across huge parts of Mars."),
        L("lab", "Rover Base", "Rovers are robots. A message from Earth takes several minutes to reach them."),
        L("cave", "Ice Cave", "Mars has ice at its poles and frozen under the ground."),
      ],
      creatures: [
        { does: "wander", label: "Rover", text: "The Perseverance rover collects rock samples for scientists to study." },
        { does: "fly", label: "Helicopter", text: "Ingenuity was the first helicopter to fly on another planet." },
      ],
    },
    find: {
      clues: [
        { say: "Where did a lake once fill a giant hole?", answer: 0, why: "Rivers carried mud into Gale Crater, and it slowly turned into layers of rock." },
        { say: "Where would a message from Earth take minutes to arrive?", answer: 2, why: "Radio signals are as fast as light, but Mars is so far away that it still takes minutes." },
        { say: "Find a rock that formed in water long ago!", answer: "hidden", why: "Rocks like this show that Mars once had lakes and rivers." },
      ],
    },
  },
  "Rainforest Trek": {
    walk: {
      landmarks: [
        L("treehouse", "Canopy", "The canopy is the leafy roof of the forest. Most rainforest animals live up here."),
        L("falls", "Rain Falls", "All that rain runs into rivers. The Amazon River carries more water than any other river."),
        L("camp", "Forest Floor", "The forest floor is dark. Fallen leaves rot fast and feed the trees."),
        L("lab", "Research Station", "Scientists find new kinds of plants and bugs in rainforests every year."),
      ],
      creatures: [
        { does: "fly", label: "Toucan", text: "A toucan's huge beak helps it reach fruit and stay cool." },
        { does: "hide", label: "Sloth", text: "Sloths move so slowly that green algae grows on their fur." },
      ],
    },
    find: {
      clues: [
        { say: "Where do most rainforest animals live?", answer: 0, why: "The canopy has the most sunlight, fruit and flowers, so animals live up high." },
        { say: "Where is it dark, with leaves rotting fast?", answer: 2, why: "Warm, wet air helps fungi and bugs break down fallen leaves in just weeks." },
        { say: "Some tiny frogs wear bright colors as a warning. Find one!", answer: "hidden", why: "A poison dart frog's bright colors tell hungry animals: don't eat me!" },
      ],
    },
  },
  "Sands of Egypt": {
    walk: {
      landmarks: [
        L("temple", "Great Temple", "Egyptians built huge stone temples for their gods along the Nile."),
        L("ruin", "Pyramids", "The pyramids were tombs for kings called pharaohs, built over 4,000 years ago."),
        L("camp", "Farm Village", "Farmers grew wheat and barley in the black mud the Nile left behind."),
        L("lab", "Scribe School", "Scribes wrote with picture signs called hieroglyphs, on paper made from papyrus reeds."),
      ],
      creatures: [
        { does: "wander", label: "Cat", text: "Egyptians loved cats and kept them to catch mice in the grain stores." },
        { does: "fly", label: "Ibis", text: "The ibis is a wading bird. Egyptians linked it to Thoth, the god of writing." },
      ],
    },
    find: {
      clues: [
        { say: "Where were the pharaohs buried?", answer: 1, why: "Pharaohs were buried in pyramids with things they'd need in the next life." },
        { say: "Where did people learn to write with picture signs?", answer: 3, why: "Hieroglyphs used hundreds of picture signs, so scribes trained for years." },
        { say: "Egyptians wore lucky beetle charms. Find a scarab!", answer: "hidden", why: "Scarab beetles roll balls of dung, and Egyptians pictured the sun being rolled across the sky the same way." },
      ],
    },
  },
};

// Steps 2 and 3 offline: the starter's own, or {} (the normalizer fills in biome defaults).
export function exploreItOfflineSteps(spark) {
  const own = STEPS[spark?.draft?.title] || STEPS[spark?.title];
  return own ? structuredClone(own) : {};
}
