// Build It: the coded menu. A Build It Spark is the kid's topic as a thing with
// 4 main parts: its body plus 3 parts that each do a job. The kid meets the parts,
// builds the thing one part at a time, then tests it and asks "what if this part
// was missing?". The AI picks jobs, parts and the test from these lists and writes
// the words; how each job changes the test is coded in test-sim.js.

// What each part does. Part 1 is always the body ("hold").
export const JOBS = {
  hold: "the main body: holds everything together",
  power: "makes it go (an engine, a flame, muscles, magma, a motor)",
  move: "helps it move well (wheels, wings, legs, fins, a sail, support legs)",
  steer: "steers, stops or steadies it (brakes, a rudder, a vent, cross beams)",
  protect: "keeps it safe (a shell, a heat shield, a roof, a helmet)",
  sense: "notices what's ahead (eyes, a headlight, an antenna, sensors)",
};
export const PART_JOBS = ["power", "move", "steer", "protect", "sense"];

// The test in step 3: what the thing does when it works.
export const ACTIONS = {
  drive: "rolls or drives along the ground (car, coaster, train, bike, skateboard)",
  walk: "walks or hops along (dog, robot, dinosaur, frog, horse)",
  fly: "takes off, flies and lands (plane, bird, bee, dragon, helicopter)",
  float: "floats and sails across water (boat, ship, duck, whale, submarine)",
  launch: "blasts straight up into the sky (rocket, firework, space shuttle)",
  erupt: "erupts and spills lava (volcano, geyser)",
  carry: "stays standing while heavy things land on it (bridge, tower, house, castle)",
};
export const ACTION_IDS = Object.keys(ACTIONS);

// The jobs that matter in each test. A Spark's 3 parts have 3 different jobs from its list.
export const ACTION_JOBS = {
  drive: ["power", "move", "steer", "sense", "protect"],
  walk: ["power", "move", "steer", "sense", "protect"],
  fly: ["power", "move", "steer", "sense", "protect"],
  float: ["power", "move", "steer", "protect"],
  launch: ["power", "move", "steer", "protect"],
  erupt: ["power", "move", "steer"],
  carry: ["move", "steer", "protect"],
};

// How each job's part usually looks (shared asset part kinds), per test.
export const DEFAULT_KIND = {
  drive: { power: "flame", move: "wheels", steer: "brakes", sense: "light", protect: "shield" },
  walk: { power: "spikes", move: "legs", steer: "tail", sense: "antenna", protect: "shield" },
  fly: { power: "propeller", move: "wings", steer: "tail-fin", sense: "light", protect: "shield" },
  float: { power: "propeller", move: "sail", steer: "tail-fin", protect: "shield" },
  launch: { power: "flame", move: "fins-side", steer: "antenna", protect: "shield" },
  erupt: { power: "flame", move: "spout", steer: "chimney" },
  carry: { move: "legs", steer: "beams", protect: "shield" },
};

// What goes wrong without each job: the choices when the kid guesses in "what if".
export const WITHOUT = {
  power: "It can't get going.",
  move: "It tries, but it hardly moves.",
  steer: "It can't stop or stay steady, so it crashes.",
  protect: "Things hit it and it gets damaged.",
  sense: "It bumps right into something.",
};

// The 3 knobs while building. The words are the Spark's; what they do is coded.
export const KNOB_MOVES = {
  tall: "makes the body taller or shorter",
  wide: "makes the body wider or thinner",
  place: "slides the part you're adding along the body",
};
export const KNOB_IDS = Object.keys(KNOB_MOVES);

export { STAGES } from "../change-it/menu.js";
