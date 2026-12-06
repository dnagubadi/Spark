// Build It without AI: hand-written starters for the topics the expo sees most, and a
// fill-in-the-blanks template for everything else (it guesses the test from the topic's
// words). Steps 2 and 3 offline come from normalizeBuildItSteps({}), which uses each part's
// own "does" line.

const knob = (label, does, low, high, up, down, start = 50) => ({ label, does, low, high, start, up, down });
const part = (label, kind, job, does, without) => ({ label, kind, job, does, without });
const body = (label, does) => ({ label, does });

const STARTERS = [
  {
    match: ["rollercoaster", "rollercoasters", "roller", "coaster", "coasters", "theme", "amusement"],
    body: {
      title: "Coaster Works",
      content: {
        thing: "coaster car", action: "drive", stage: "sky", tryThis: "Tap each part to see its job.", panelTitle: "PARTS",
        body: body("Car", "The car holds the riders. It's built light and strong so gravity can pull it fast."),
        parts: [
          part("Wheels", "wheels", "move", "Coaster wheels hug the track from above, below and the side, so the car can't lift off.", "The car scrapes and grinds to a stop."),
          part("Brake fins", "brakes", "steer", "Fins under the car slide between brake pads at the end, which squeeze and slow it down.", "The car zooms past the station and crashes."),
          part("Lap bar", "shield", "protect", "The lap bar locks over each rider so they stay safe through drops and loops.", "Riders get bumped around."),
        ],
        reveal: { title: "FIRST RIDE", text: "Press Ignite to send the car down the track.", after: "Safe stop! Now take a part away and guess what happens." },
        fact: "Most coasters only use a motor to pull the cars up the first hill. Gravity does the rest.",
      },
      controls: {
        joystick: { label: "Look around", does: "cursor" },
        knobs: [
          knob("Long", "tall", "Short", "Long", "A longer car fits more riders, but it's heavier.", "A shorter car is lighter and quicker."),
          knob("Tall", "wide", "Low", "Tall", "Taller car. Real cars stay low so riders don't hit anything.", "Lower car, closer to the track."),
          knob("Slide part", "place", "Back", "Front", "The part slides toward the front.", "The part slides toward the back."),
        ],
        ignite: { label: "Ride it!", does: "drive" },
      },
      assets: [{ role: "machine", name: "coaster car", preset: "custom", orientation: "lying", profile: [0.55, 0.85, 1, 1, 1, 1, 0.95, 0.75, 0.5], aspect: 2, parts: [{ kind: "wheels", at: 0.5 }, { kind: "brakes", at: 0.5 }, { kind: "shield", at: 0.5 }], color: "#E4572E", accent: "#1B2A4A", belly: "" }],
    },
  },
  {
    match: ["volcano", "volcanoes", "volcanos", "lava", "magma", "eruption", "geyser"],
    body: {
      title: "Volcano Lab",
      content: {
        thing: "volcano", action: "erupt", stage: "sunset", tryThis: "Tap each part to see its job.", panelTitle: "PARTS",
        body: body("Cone", "The cone is a mountain made of old lava and ash, piled up from many eruptions."),
        parts: [
          part("Magma", "flame", "power", "Deep under the volcano, hot melted rock called magma pushes up with gas bubbles.", "Nothing comes out at all."),
          part("Vent", "chimney", "steer", "The vent is the pipe the magma travels up to the top.", "The pressure cracks the sides instead."),
          part("Lava flow", "spout", "move", "Runny lava pours down the slopes and can travel a long way.", "The lava stays stuck at the top."),
        ],
        reveal: { title: "ERUPTION", text: "Press Ignite to make your volcano erupt.", after: "Kaboom! Now take a part away and guess what happens." },
        fact: "Magma is called lava once it comes out of the ground.",
      },
      controls: {
        joystick: { label: "Look around", does: "cursor" },
        knobs: [
          knob("Height", "tall", "Low", "Tall", "Taller! Each eruption piles more rock on top.", "Lower. Young volcanoes start small."),
          knob("Width", "wide", "Steep", "Wide", "Wider and flatter, like volcanoes with runny lava.", "Steeper, like volcanoes with thick, sticky lava."),
          knob("Slide part", "place", "Low", "High", "The part slides up.", "The part slides down."),
        ],
        ignite: { label: "Erupt!", does: "erupt" },
      },
      assets: [{ role: "machine", name: "volcano", preset: "cone", orientation: "upright", profile: [1, 0.85, 0.7, 0.55, 0.4, 0.3], aspect: 0.9, parts: [{ kind: "flame", at: 1 }, { kind: "chimney", at: 1 }, { kind: "spout", at: 0.55 }], color: "#8A5A44", accent: "#4A3F38", belly: "" }],
    },
  },
  {
    match: ["rocket", "rockets", "space", "launch", "astronaut", "astronauts", "shuttle"],
    body: {
      title: "Rocket Shop",
      content: {
        thing: "rocket", action: "launch", stage: "space", tryThis: "Tap each part to see its job.", panelTitle: "PARTS",
        body: body("Body tube", "The long tube holds the fuel tanks, and the nose cone cuts through the air."),
        parts: [
          part("Engine", "flame", "power", "The engine burns fuel and blasts hot gas down, which pushes the rocket up.", "It sits on the pad and never lifts off."),
          part("Fins", "fins-side", "move", "Fins at the bottom keep the rocket pointing straight, like the feathers on an arrow.", "It wobbles and tumbles over."),
          part("Guidance", "antenna", "steer", "A computer checks which way it's going and tilts the engine to stay on course.", "Wind pushes it off course."),
        ],
        reveal: { title: "LIFTOFF", text: "Press Ignite to launch your rocket.", after: "To space! Now take a part away and guess what happens." },
        fact: "Rockets push hot gas down to go up. It works even in space, where there's no air to push on.",
      },
      controls: {
        joystick: { label: "Look around", does: "cursor" },
        knobs: [
          knob("Height", "tall", "Short", "Tall", "Taller holds more fuel, so it can fly farther.", "Shorter is lighter, but carries less fuel."),
          knob("Width", "wide", "Thin", "Wide", "Wider is heavier. Real rockets stay thin to slip through air.", "Thinner slips through the air more easily."),
          knob("Slide part", "place", "Low", "High", "The part slides up.", "The part slides down."),
        ],
        ignite: { label: "Launch!", does: "launch" },
      },
      assets: [{ role: "machine", name: "rocket", preset: "custom", orientation: "upright", profile: [0.6, 0.7, 0.72, 0.72, 0.72, 0.7, 0.6, 0.42, 0.2], aspect: 3, parts: [{ kind: "flame", at: 0 }, { kind: "fins-side", at: 0.12 }, { kind: "antenna", at: 1 }], color: "#F4F7FB", accent: "#E4572E", belly: "" }],
    },
  },
  {
    match: ["bridge", "bridges"],
    body: {
      title: "Bridge Builders",
      content: {
        thing: "bridge", action: "carry", stage: "sky", tryThis: "Tap each part to see its job.", panelTitle: "PARTS",
        body: body("Deck", "The deck is the flat road across the bridge, where cars and people go."),
        parts: [
          part("Piers", "legs", "move", "Piers are strong legs that carry the weight down into the ground.", "The deck sags and falls apart."),
          part("Trusses", "beams", "steer", "Triangles of beams keep the bridge stiff, because triangles don't bend out of shape.", "It wobbles and drops its load."),
          part("Rails", "shield", "protect", "Rails along the edges keep things from falling off and knocks from hurting the deck.", "Falling things damage it."),
        ],
        reveal: { title: "OPENING DAY", text: "Press Ignite to load up your bridge.", after: "It holds! Now take a part away and guess what happens." },
        fact: "Triangles are the strongest simple shape, so bridges are full of them.",
      },
      controls: {
        joystick: { label: "Look around", does: "cursor" },
        knobs: [
          knob("Length", "tall", "Short", "Long", "Longer bridges need more support in the middle.", "Shorter bridges are easier to hold up."),
          knob("Thickness", "wide", "Thin", "Thick", "A thicker deck is stiffer, but heavier.", "A thinner deck is lighter, but bends more."),
          knob("Slide part", "place", "Left", "Right", "The part slides right.", "The part slides left."),
        ],
        ignite: { label: "Load it!", does: "carry" },
      },
      assets: [{ role: "machine", name: "bridge", preset: "custom", orientation: "lying", profile: [1, 1, 1, 1, 1, 1], aspect: 6, parts: [{ kind: "legs", at: 0.5 }, { kind: "beams", at: 0.5 }, { kind: "shield", at: 0.5 }], color: "#E0A800", accent: "#1B2A4A", belly: "" }],
    },
  },
  {
    match: ["plane", "planes", "airplane", "airplanes", "flight", "flying", "pilot", "jet", "jets"],
    body: {
      title: "Hangar 7",
      content: {
        thing: "plane", action: "fly", stage: "sky", tryThis: "Tap each part to see its job.", panelTitle: "PARTS",
        body: body("Fuselage", "The fuselage is the plane's long body. It carries the pilot and passengers."),
        parts: [
          part("Propeller", "propeller", "power", "The spinning propeller pulls the plane forward through the air.", "It sits still on the runway."),
          part("Wings", "wings", "move", "Wings are curved so air pushes them up. That push is called lift.", "It rolls along but never takes off."),
          part("Tail", "tail-fin", "steer", "The tail has flaps the pilot moves to steer and to land gently.", "It can't slow down and crashes into the hangar."),
        ],
        reveal: { title: "FIRST FLIGHT", text: "Press Ignite to take off.", after: "Smooth landing! Now take a part away and guess what happens." },
        fact: "A plane's wings push air down, and the air pushes the wings up.",
      },
      controls: {
        joystick: { label: "Look around", does: "cursor" },
        knobs: [
          knob("Length", "tall", "Short", "Long", "A longer body carries more passengers.", "A shorter body is lighter."),
          knob("Width", "wide", "Thin", "Wide", "Wider is roomier, but pushes more air out of the way.", "Thinner slips through the air."),
          knob("Slide part", "place", "Back", "Front", "The part slides toward the nose.", "The part slides toward the tail."),
        ],
        ignite: { label: "Take off!", does: "fly" },
      },
      assets: [{ role: "machine", name: "plane", preset: "custom", orientation: "lying", profile: [0.3, 0.6, 0.85, 1, 1, 0.95, 0.8, 0.5], aspect: 3, parts: [{ kind: "propeller", at: 1 }, { kind: "wings", at: 0.55 }, { kind: "tail-fin", at: 0 }], color: "#2F6FED", accent: "#1B2A4A", belly: "#CFE8FF" }],
    },
  },
  {
    match: ["boat", "boats", "ship", "ships", "sailing", "sailboat", "pirate", "pirates"],
    body: {
      title: "Set Sail",
      content: {
        thing: "sailboat", action: "float", stage: "sky", tryThis: "Tap each part to see its job.", panelTitle: "PARTS",
        body: body("Hull", "The hull is the boat's body. Its shape pushes water aside, and the water pushes back up, so it floats."),
        parts: [
          part("Sail", "sail", "power", "The sail catches the wind, and the wind pushes the boat along.", "It just bobs in one place."),
          part("Keel", "fins-side", "move", "The keel is a fin under the boat that keeps it from sliding sideways.", "It slips around and hardly moves."),
          part("Rudder", "tail-fin", "steer", "The rudder at the back turns the boat and helps it stop at the dock.", "It can't stop and crashes into the dock."),
        ],
        reveal: { title: "MAIDEN VOYAGE", text: "Press Ignite to set sail.", after: "Docked! Now take a part away and guess what happens." },
        fact: "Even a giant steel ship floats, because its hull pushes aside a lot of water.",
      },
      controls: {
        joystick: { label: "Look around", does: "cursor" },
        knobs: [
          knob("Length", "tall", "Short", "Long", "A longer hull goes faster through the water.", "A shorter hull turns more easily."),
          knob("Width", "wide", "Narrow", "Wide", "A wider hull is steadier.", "A narrower hull slices through the water."),
          knob("Slide part", "place", "Back", "Front", "The part slides toward the front.", "The part slides toward the back."),
        ],
        ignite: { label: "Set sail!", does: "float" },
      },
      assets: [{ role: "machine", name: "sailboat", preset: "custom", orientation: "lying", profile: [0.6, 0.85, 1, 1, 0.95, 0.8, 0.55, 0.3], aspect: 2.6, parts: [{ kind: "sail", at: 0.5 }, { kind: "fins-side", at: 0.5 }, { kind: "tail-fin", at: 0 }], color: "#A0643A", accent: "#1B2A4A", belly: "" }],
    },
  },
  {
    match: ["robot", "robots", "robotics", "rover", "rovers"],
    body: {
      title: "Robot Workshop",
      content: {
        thing: "robot", action: "walk", stage: "cream", tryThis: "Tap each part to see its job.", panelTitle: "PARTS",
        body: body("Frame", "The frame is the robot's skeleton. Everything else bolts onto it."),
        parts: [
          part("Battery", "light", "power", "The battery stores energy and sends it to the motors that move the robot.", "It can't move at all."),
          part("Legs", "legs", "move", "Motors in the legs bend them, so the robot can step and hop.", "It wiggles but goes nowhere."),
          part("Sensors", "antenna", "sense", "Sensors are the robot's eyes. They spot things ahead so it can go around or over them.", "It walks right into things."),
        ],
        reveal: { title: "POWER ON", text: "Press Ignite to switch your robot on.", after: "It walks! Now take a part away and guess what happens." },
        fact: "Robots follow a loop: sense what's around, decide what to do, then act.",
      },
      controls: {
        joystick: { label: "Look around", does: "cursor" },
        knobs: [
          knob("Height", "tall", "Short", "Tall", "Taller robots can reach more, but tip over more easily.", "Shorter robots are steadier."),
          knob("Width", "wide", "Thin", "Wide", "A wider base is harder to knock over.", "A thinner robot fits through gaps."),
          knob("Slide part", "place", "Low", "High", "The part slides up.", "The part slides down."),
        ],
        ignite: { label: "Power on!", does: "walk" },
      },
      assets: [{ role: "machine", name: "robot", preset: "box", orientation: "upright", profile: [1, 1, 1, 1, 1, 1], aspect: 1.2, parts: [{ kind: "light", at: 0.5 }, { kind: "legs", at: 0 }, { kind: "antenna", at: 1 }], color: "#8A94A6", accent: "#1B2A4A", belly: "" }],
    },
  },
];

// Words that hint at the test, for the template.
const ACTION_WORDS = [
  ["fly", ["bird", "birds", "bee", "bees", "dragon", "dragons", "butterfly", "helicopter", "helicopters", "drone", "drones", "owl", "eagle", "bat", "bats"]],
  ["float", ["fish", "shark", "sharks", "whale", "whales", "submarine", "submarines", "canoe", "kayak", "duck", "ducks", "dolphin", "dolphins", "turtle", "turtles", "ocean", "sea"]],
  ["launch", ["firework", "fireworks", "satellite", "missile"]],
  ["erupt", ["geyser", "geysers", "fountain"]],
  ["carry", ["house", "houses", "castle", "castles", "tower", "towers", "building", "buildings", "skyscraper", "skyscrapers", "dam", "pyramid", "pyramids", "igloo", "tent"]],
  ["walk", ["dog", "dogs", "cat", "cats", "dinosaur", "dinosaurs", "horse", "horses", "frog", "frogs", "bug", "bugs", "spider", "lion", "elephant", "kangaroo"]],
  ["drive", ["car", "cars", "racecar", "race", "train", "trains", "truck", "trucks", "bike", "bikes", "skateboard", "bus", "tractor"]],
];
const TEMPLATE = {
  drive: { parts: [["Engine", "flame", "power"], ["Wheels", "wheels", "move"], ["Brakes", "brakes", "steer"]], preset: "box", orientation: "lying", aspect: 2.2 },
  walk: { parts: [["Muscles", "spikes", "power"], ["Legs", "legs", "move"], ["Tail", "tail", "steer"]], preset: "round", orientation: "lying", aspect: 1.8 },
  fly: { parts: [["Power", "propeller", "power"], ["Wings", "wings", "move"], ["Tail", "tail-fin", "steer"]], preset: "round", orientation: "lying", aspect: 2 },
  float: { parts: [["Tail power", "propeller", "power"], ["Fins", "fins-side", "move"], ["Tail fin", "tail-fin", "steer"]], preset: "round", orientation: "lying", aspect: 2.6 },
  launch: { parts: [["Engine", "flame", "power"], ["Fins", "fins-side", "move"], ["Guidance", "antenna", "steer"]], preset: "tower", orientation: "upright", aspect: 2.6 },
  erupt: { parts: [["Power", "flame", "power"], ["Flow", "spout", "move"], ["Vent", "chimney", "steer"]], preset: "cone", orientation: "upright", aspect: 0.9 },
  carry: { parts: [["Supports", "legs", "move"], ["Braces", "beams", "steer"], ["Roof", "shield", "protect"]], preset: "box", orientation: "upright", aspect: 1.2 },
};
const JOB_SAYS = {
  power: ["It gives the push that makes it go.", "It can't get going."],
  move: ["It helps it move well.", "It tries, but it hardly moves."],
  steer: ["It steers, stops or steadies it.", "It can't stop or stay steady, so it crashes."],
  protect: ["It keeps it safe from knocks.", "Things hit it and it gets damaged."],
  sense: ["It notices what's ahead.", "It bumps right into something."],
};

function template(t) {
  const words = t.split(/[^a-z]+/).filter(Boolean);
  const action = (ACTION_WORDS.find(([, list]) => list.some((w) => words.includes(w))) || ["drive"])[0];
  const word = words.filter((w) => !["a", "an", "the", "my", "of"].includes(w)).slice(-1)[0] || "machine";
  const Word = word.charAt(0).toUpperCase() + word.slice(1);
  const plan = TEMPLATE[action];
  return {
    title: `${Word} Workshop`.slice(0, 32),
    content: {
      thing: word, action, stage: "sky", tryThis: "Tap each part to see its job.", panelTitle: "PARTS",
      body: body("Body", `The body holds every part of the ${word} together.`),
      parts: plan.parts.map(([label, kind, job]) => part(label, kind, job, JOB_SAYS[job][0], JOB_SAYS[job][1])),
      reveal: { title: "TEST RUN", text: `Press Ignite to test your ${word}.`, after: "It works! Now take a part away and guess what happens." },
      fact: "Every part of a machine has a job. Take one away and you find out what it was.",
    },
    controls: {
      joystick: { label: "Look around", does: "cursor" },
      knobs: [
        knob("Size", "tall", "Small", "Big", "Bigger! Big things are heavier, too.", "Smaller and lighter."),
        knob("Width", "wide", "Thin", "Wide", "Wider and steadier.", "Thinner and lighter."),
        knob("Slide part", "place", "Back", "Front", "The part slides along.", "The part slides back."),
      ],
      ignite: { label: "Test it!", does: action },
    },
    assets: [{ role: "machine", name: word, preset: plan.preset, orientation: plan.orientation, aspect: plan.aspect, parts: plan.parts.map(([, kind]) => ({ kind })), color: "#FF7A1A", accent: "#1B2A4A", belly: "" }],
  };
}

export function buildItOfflineDraft(t) {
  const words = t.toLowerCase().split(/[^a-z]+/);
  const starter = STARTERS.find((s) => s.match.some((w) => words.includes(w)));
  return structuredClone(starter ? starter.body : template(t.toLowerCase()));
}
