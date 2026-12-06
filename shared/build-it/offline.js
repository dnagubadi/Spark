// Build It without AI: hand-written starters for the topics the expo sees most,
// and a fill-in-the-blanks template for everything else. Steps 2 and 3 offline come
// from normalizeBuildItSteps({}) (first-drop, then over-wall, zigzag, tiny-cup).

const knob = (label, does, low, high, start, up, down) => ({ label, does, low, high, start, up, down });
const car = (color, accent) => ({
  role: "machine", name: "car", preset: "custom", orientation: "lying",
  profile: [0.55, 0.85, 1, 1, 1, 1, 0.95, 0.75, 0.5], aspect: 2,
  parts: [{ kind: "wheels", at: 0.5 }, { kind: "windows", at: 0.55 }], color, accent, belly: "",
});

const STARTERS = [
  {
    match: ["rollercoaster", "roller", "coaster", "theme", "amusement"],
    body: {
      title: "Coaster Lab",
      content: {
        thing: "coaster car", tryThis: "Drop the car, then turn Gravity up.", stage: "sky", panelTitle: "CARS", goalLabel: "Station",
        toolbox: [{ label: "Drop", does: "ramp" }, { label: "Loop", does: "curve" }, { label: "Boost", does: "spring" }, { label: "Tipper", does: "seesaw" }],
        reveal: { title: "THE BIG RIDE", text: "Press Ignite to ride your coaster in slow motion. Coasters have no engine on the drops: gravity does it.", after: "What a ride! Save your coaster to keep it." },
        fact: "Most rollercoasters only use a motor to climb the first hill. Gravity does the rest.",
      },
      controls: {
        joystick: { label: "Move the piece", does: "cursor" },
        knobs: [
          knob("Gravity", "gravity", "Moon", "Jupiter", 50, "Stronger gravity! The car speeds up faster.", "Weaker gravity, like the Moon. The car floats down."),
          knob("Grip", "slide", "Icy", "Sticky", 20, "Grippy track. Rubbing slows the car down.", "Icy track. Less rubbing, more speed."),
          knob("Riders", "weight", "Empty", "Full", 40, "A full car is heavier, but it falls just as fast!", "An empty car is lighter. It still falls the same speed."),
        ],
        buttons: [{ label: "Coaster", does: "topic", value: "#E4572E" }, { label: "Big car", does: "crate", value: "#2F6FED" }, { label: "Ball", does: "ball", value: "#FFD23F" }, { label: "Marble", does: "marble", value: "#1B2A4A" }],
        ignite: { label: "Ride!", does: "slow-mo" },
      },
      assets: [car("#E4572E", "#1B2A4A")],
    },
  },
  {
    match: ["marble", "marbles", "run", "maze", "pinball", "domino", "dominoes"],
    body: {
      title: "Marble Run",
      content: {
        thing: "marble", tryThis: "Drop a marble, then turn Bounce up.", stage: "cream", panelTitle: "MARBLES", goalLabel: "Jar",
        toolbox: [{ label: "Chute", does: "ramp" }, { label: "Swoop", does: "curve" }, { label: "Domino", does: "domino" }, { label: "Wheel", does: "paddle" }],
        reveal: { title: "THE GREAT RUN", text: "Press Ignite to send every marble through your run, one after another.", after: "Clink! Your run works. Save it to keep it." },
        fact: "A marble run turns height into speed: the higher it starts, the faster it goes at the bottom.",
      },
      controls: {
        joystick: { label: "Move the piece", does: "cursor" },
        knobs: [
          knob("Bounce", "bounce", "Clay", "Rubber", 40, "Bouncier! Rubber gives back more of the push.", "Floppier, like clay. The bounce turns into a squish."),
          knob("Gravity", "gravity", "Moon", "Jupiter", 50, "Stronger gravity pulls the marbles down harder.", "Weaker gravity. The marbles drift down."),
          knob("Size", "size", "Tiny", "Giant", 50, "Bigger marbles bump into more things.", "Tiny marbles squeeze through gaps."),
        ],
        buttons: [{ label: "Marble", does: "topic", value: "#2F6FED" }, { label: "Steelie", does: "marble", value: "#8A94A6" }, { label: "Bouncy", does: "ball", value: "#FF7A1A" }, { label: "Block", does: "crate", value: "#E0A800" }],
        ignite: { label: "Run it!", does: "parade" },
      },
      assets: [{ role: "machine", name: "marble", preset: "round", orientation: "upright", profile: [0.5, 0.85, 1, 1, 0.85, 0.5], aspect: 1, parts: [], color: "#2F6FED", accent: "#1B2A4A", belly: "#9CC3FF" }],
    },
  },
  {
    match: ["rocket", "rockets", "space", "launch", "astronaut"],
    body: {
      title: "Rocket Lab",
      content: {
        thing: "rocket", tryThis: "Drop the rocket, then turn Gravity down.", stage: "sky", panelTitle: "ROCKETS", goalLabel: "Pad",
        toolbox: [{ label: "Rail", does: "ramp" }, { label: "Launcher", does: "spring" }, { label: "Thruster", does: "fan" }, { label: "Arc", does: "curve" }],
        reveal: { title: "LIFTOFF", text: "Press Ignite to see your launch as a blueprint. Real rockets push gas down to go up.", after: "Mission complete! Save your launch." },
        fact: "A rocket pushes hot gas down, and the gas pushes the rocket up. That's Newton's third law.",
      },
      controls: {
        joystick: { label: "Move the piece", does: "cursor" },
        knobs: [
          knob("Gravity", "gravity", "Moon", "Jupiter", 50, "Stronger gravity. Rockets need more push to escape.", "Moon gravity. A small push goes a long way."),
          knob("Fuel", "weight", "Light", "Heavy", 40, "Heavier! More fuel means more weight to lift.", "Lighter. Burned fuel makes a rocket lighter."),
          knob("Wind", "wind", "West", "East", 50, "Wind pushes everything sideways. That's a force too.", "Wind from the other side pushes the other way."),
        ],
        buttons: [{ label: "Rocket", does: "topic", value: "#F2F4F8" }, { label: "Booster", does: "rocket", value: "#E4572E" }, { label: "Capsule", does: "egg", value: "#FFD23F" }, { label: "Satellite", does: "crate", value: "#5AA3F0" }],
        ignite: { label: "Launch!", does: "blueprint" },
      },
      assets: [{
        role: "machine", name: "rocket", preset: "custom", orientation: "upright",
        profile: [0.7, 0.76, 0.8, 0.8, 0.8, 0.8, 0.77, 0.66, 0.45, 0.2], aspect: 2.6,
        parts: [{ kind: "fins-side", at: 0.12 }, { kind: "windows", at: 0.62 }], color: "#F2F4F8", accent: "#E4572E", belly: "",
      }],
    },
  },
  {
    match: ["bridge", "bridges", "truck", "trucks", "car", "cars", "skateboard", "skateboards"],
    body: {
      title: "Bridge Builders",
      content: {
        thing: "truck", tryThis: "Drop the truck, then turn Load up.", stage: "sun", panelTitle: "TRUCKS", goalLabel: "Town",
        toolbox: [{ label: "Span", does: "ramp" }, { label: "Arch", does: "curve" }, { label: "Lift", does: "seesaw" }, { label: "Bounce pad", does: "spring" }],
        reveal: { title: "OPENING DAY", text: "Press Ignite to watch your bridge's first big crossing, with fireworks!", after: "Your bridge works! Save it to keep it." },
        fact: "Arch bridges push their weight out to the sides, so the arch gets squeezed, not bent.",
      },
      controls: {
        joystick: { label: "Move the piece", does: "cursor" },
        knobs: [
          knob("Load", "weight", "Empty", "Heavy", 40, "A heavy truck pushes down harder on the bridge.", "An empty truck is light and easy to hold up."),
          knob("Road", "slide", "Icy", "Grippy", 50, "Grippy road. Friction helps tires hold on.", "Icy road. Without friction, the truck slides."),
          knob("Bounce", "bounce", "Thud", "Boing", 20, "Bouncier! The truck springs back up when it lands.", "Thud. The landing soaks up the bounce."),
        ],
        buttons: [{ label: "Truck", does: "topic", value: "#FFD23F" }, { label: "Cart", does: "cart", value: "#FF7A1A" }, { label: "Crate", does: "crate", value: "#8A5A2B" }, { label: "Ball", does: "ball", value: "#2F6FED" }],
        ignite: { label: "Open it!", does: "fireworks" },
      },
      assets: [car("#FFD23F", "#1B2A4A")],
    },
  },
];

function template(t) {
  const word = (t.split(" ").slice(-1)[0] || "thing");
  const Word = word.charAt(0).toUpperCase() + word.slice(1);
  return {
    title: `${Word} Machine`,
    content: {
      thing: word, tryThis: `Drop the ${word}, then turn Gravity.`, stage: "sky", panelTitle: "THINGS", goalLabel: "Goal",
      toolbox: [{ label: "Ramp", does: "ramp" }, { label: "Curve", does: "curve" }, { label: "Spring", does: "spring" }, { label: "Seesaw", does: "seesaw" }],
      reveal: { title: "THE BIG RUN", text: `Press Ignite to watch your ${word} machine in slow motion.`, after: "What a machine! Save it to keep it." },
      fact: "Gravity pulls everything down at the same speed, heavy or light, if nothing else gets in the way.",
    },
    controls: {
      joystick: { label: "Move the piece", does: "cursor" },
      knobs: [
        knob("Gravity", "gravity", "Moon", "Jupiter", 50, "Stronger gravity. Things fall faster.", "Weaker gravity, like the Moon. Things float down."),
        knob("Bounce", "bounce", "Flop", "Boing", 50, "Bouncier! More of the fall comes back as a bounce.", "Floppier. The bounce gets soaked up."),
        knob("Grip", "slide", "Icy", "Sticky", 20, "Grippier. Friction slows things down.", "Icy! With less friction, things slide farther."),
      ],
      buttons: [{ label: Word.slice(0, 16), does: "topic", value: "#FF7A1A" }, { label: "Ball", does: "ball", value: "#2F6FED" }, { label: "Marble", does: "marble", value: "#1B2A4A" }, { label: "Crate", does: "crate", value: "#E0A800" }],
      ignite: { label: "Test it!", does: "slow-mo" },
    },
    assets: [{ role: "machine", name: word, preset: "round", orientation: "upright", profile: [0.5, 0.85, 1, 1, 0.85, 0.5], aspect: 1, parts: [{ kind: "face", at: 0.55 }], color: "#FF7A1A", accent: "#1B2A4A", belly: "#FFD9C2" }],
  };
}

export function buildItOfflineDraft(t) {
  const words = t.toLowerCase().split(/[^a-z]+/);
  const starter = STARTERS.find((s) => s.match.some((w) => words.includes(w) || words.includes(`${w}s`)));
  return structuredClone(starter ? starter.body : template(t));
}
