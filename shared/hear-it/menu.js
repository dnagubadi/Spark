// Hear It: the coded behavior menu.
//
// Everything the AI (or a kid in Remix) can choose for a Hear It Spark is listed
// here. The sound code (studio/src/journeys/hear-it/sound.js) knows how to make
// every item. If something isn't on this menu, it can't happen.
//
// Hear It's three steps: Play it (pads + waves), Stack it (a 3-lane loop),
// Match it ("Copy that!" game), then Ignite plays the song with a light show.

export { STAGES } from "../change-it/menu.js";

// What a pad can sound like. "voice" plays the Spark's topic sound (shared/hear-it/voices.js);
// the rest are Tone.js synths defined in sound.js.
export const SOUNDS = {
  voice: "the Spark's own topic sound: a real recording of the topic (see voices.js), played at the pad's note",
  drum: "a deep boom, like a big drum",
  snap: "a short snap or clap",
  tick: "a tiny metal tick, like a hi-hat",
  shaker: "a soft shhh, like a shaker or rain",
  bell: "a bright bell",
  pluck: "a plucked string",
  bass: "a low hum, like a bass guitar",
  whoosh: "a swooshing wind sound",
};
// Sounds that play a real note (the others ignore the note).
export const PITCHED = ["voice", "drum", "bell", "pluck", "bass"];

// The notes a pad can play. Each scale has 8 steps, so any pick sounds nice.
// A pad's note is a step number 0..7 into the Spark's scale, never a raw note.
export const SCALES = {
  happy: { says: "bright and cheerful", notes: ["C4", "D4", "E4", "G4", "A4", "C5", "D5", "E5"] },
  spooky: { says: "dark and mysterious", notes: ["A3", "C4", "D4", "E4", "G4", "A4", "C5", "D5"] },
  dreamy: { says: "soft and floaty", notes: ["C4", "E4", "G4", "B4", "D5", "E5", "G5", "B5"] },
};

// What a knob (pedal) can do. Each Spark gives its 3 knobs 3 different moves.
// The knob order is the pedal chain order: pads -> knob 1 -> knob 2 -> knob 3.
export const EFFECTS = {
  pitch: "makes the sound tiny and squeaky, or giant and deep (the wave squeezes or stretches)",
  loud: "makes it quieter or louder (the wave gets shorter or taller)",
  echo: "repeats the sound, like shouting in a canyon",
  hall: "makes it sound like a big empty hall",
  filter: "makes it sound muffled, like underwater, or bright and clear",
  crunch: "makes it fuzzy and crunchy, like a robot",
  wobble: "makes it wobble and shimmer",
  speed: "makes the whole loop slower or faster",
};

// What Ignite does: the show at the end. The music is the kid's stack.
export const REVEALS = {
  fireworks: "fireworks burst on every beat",
  waves: "waves roll across with the music",
  stars: "stars twinkle with every note",
  confetti: "confetti pops on every hit",
};

// How the sound is drawn while you play.
export const VISUALS = {
  waveform: "a wavy line that moves with the sound",
  air: "dots of air squeezed together and pulled apart",
  rings: "rings that ripple out from the middle",
};

// Step 3 rounds. Each is coded in step-match.js.
export const ROUNDS = {
  "copy-beat": "Spark plays a short beat with your pads; tap it back in the same order",
  "find-pitch": "Spark plays one note; turn the pitch knob until yours sounds the same",
  "find-pedal": "Spark plays a pad through a mystery pedal setting; turn that knob to match",
};

export const STEPS = 16; // steps in the loop (2 bars of 8th notes)
export const LANES = 3; // loops you can stack
export const TEMPO = { min: 70, max: 140, start: 96 };

export const SOUND_IDS = Object.keys(SOUNDS);
export const EFFECT_IDS = Object.keys(EFFECTS);
export const ROUND_IDS = Object.keys(ROUNDS);
