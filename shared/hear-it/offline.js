// Hear It without AI: hand-written starters for the topics the expo sees most,
// and a fill-in-the-blanks template for everything else.
import { VOICES, findVoice } from "./voices.js";
import { findArt } from "../topic-art.js";
const Q = -1;
const quiet = () => Array(16).fill(Q);

const STARTERS = [
  {
    match: ["drum", "beat", "band", "music", "rhythm"],
    body: {
      title: "Drum Circle",
      content: {
        thing: "drums", voice: "none", art: "drum", tryThis: "Tap Boom, then turn Size down.", stage: "sun", tempo: 100, scale: "happy", visual: "waveform",
        lanes: [[0, Q, 2, Q, 1, Q, 2, Q, 0, 0, 2, Q, 1, Q, 2, Q], quiet(), quiet()],
        panelTitle: "DRUM KIT",
        reveal: { title: "THE BIG JAM", text: "Press Ignite to play your beat. Drums are one of the oldest instruments people ever made.", after: "What a jam! Add another lane." },
        fact: "A drum makes sound when its skin wiggles back and forth hundreds of times a second.",
      },
      controls: {
        joystick: { label: "Move around", does: "cursor" },
        knobs: [
          { label: "Size", does: "pitch", low: "Tiny", high: "Giant", start: 40, up: "Higher! Small drums wiggle faster.", down: "Lower! Big drums wiggle slowly and boom." },
          { label: "Room", does: "hall", low: "Closet", high: "Stadium", start: 20, up: "Now it echoes like a big room.", down: "Now it's close and dry." },
          { label: "Loud", does: "loud", low: "Soft", high: "Loud", start: 60, up: "Louder! The wave got taller.", down: "Softer! The wave got shorter." },
        ],
        buttons: [
          { label: "Boom", does: "drum", value: 0 }, { label: "Clap", does: "snap", value: 0 },
          { label: "Tss", does: "tick", value: 0 }, { label: "Bass", does: "bass", value: 2 },
        ],
        ignite: { label: "Jam!", does: "fireworks" },
      },
    },
  },
  {
    match: ["storm", "rain", "thunder", "weather", "lightning"],
    body: {
      title: "Storm Band",
      content: {
        thing: "storm", voice: "thunder", art: "cloud with lightning and rain", tryThis: "Tap Thunder, then turn Cave up.", stage: "sky", tempo: 88, scale: "spooky", visual: "rings",
        lanes: [[0, Q, Q, Q, 1, Q, 1, Q, 0, Q, 0, Q, 1, Q, Q, Q], quiet(), quiet()],
        panelTitle: "STORM SOUNDS",
        reveal: { title: "THE BIG STORM", text: "Press Ignite to play your storm song. Thunder is air heated by lightning, expanding fast.", after: "Your storm rolled through. Stack some more." },
        fact: "Light travels faster than sound, so you see lightning before you hear thunder.",
      },
      controls: {
        joystick: { label: "Move around", does: "cursor" },
        knobs: [
          { label: "Cave", does: "hall", low: "Small", high: "Huge", start: 30, up: "Your storm echoes like a cave. Sound bounces off hard walls.", down: "Your storm got close and dry." },
          { label: "Size", does: "pitch", low: "Tiny", high: "Giant", start: 50, up: "Higher! The wave squeezes tighter.", down: "Lower! Far-off thunder rumbles low." },
          { label: "Wind", does: "filter", low: "Muffled", high: "Clear", start: 70, up: "Clearer, like the storm is right here.", down: "Muffled, like hearing it from inside." },
        ],
        buttons: [
          { label: "Thunder", does: "voice", value: 0 }, { label: "Rain", does: "shaker", value: 4 },
          { label: "Wind", does: "whoosh", value: 2 }, { label: "Zap", does: "bell", value: 7 },
        ],
        ignite: { label: "Play storm", does: "stars" },
      },
    },
  },
  {
    match: ["bird", "song", "tweet", "owl"],
    body: {
      title: "Bird Chorus",
      content: {
        thing: "birds", voice: "birds", art: "bird", tryThis: "Tap Tweet, then turn Size up.", stage: "peach", tempo: 110, scale: "happy", visual: "air",
        lanes: [[1, Q, Q, 1, Q, Q, 2, Q, 1, Q, Q, 1, Q, 3, Q, Q], quiet(), quiet()],
        panelTitle: "BIRD CALLS",
        reveal: { title: "DAWN CHORUS", text: "Press Ignite for the dawn chorus. Many birds sing most at sunrise.", after: "The whole forest woke up! Add more birds." },
        fact: "Some birds can sing two different notes at the same time.",
      },
      controls: {
        joystick: { label: "Move around", does: "cursor" },
        knobs: [
          { label: "Size", does: "pitch", low: "Big bird", high: "Tiny bird", start: 60, up: "Higher! Small birds have high voices.", down: "Lower! Bigger birds sing lower." },
          { label: "Forest", does: "echo", low: "Open", high: "Deep", start: 30, up: "Echoes, like a deep forest.", down: "Dry, like an open field." },
          { label: "Flutter", does: "wobble", low: "Still", high: "Flutter", start: 20, up: "It flutters and shimmers.", down: "Steady and still." },
        ],
        buttons: [
          { label: "Hoot", does: "bass", value: 1 }, { label: "Tweet", does: "voice", value: 0 },
          { label: "Chirp", does: "pluck", value: 4 }, { label: "Wings", does: "whoosh", value: 0 },
        ],
        ignite: { label: "Sing!", does: "confetti" },
      },
    },
  },
  {
    match: ["ocean", "sea", "whale", "wave", "beach"],
    body: {
      title: "Ocean Song",
      content: {
        thing: "ocean", voice: "waves", art: "water wave", tryThis: "Tap Whale, then turn Deep down.", stage: "sky", tempo: 76, scale: "dreamy", visual: "waveform",
        lanes: [[2, Q, Q, Q, Q, Q, Q, Q, 2, Q, Q, Q, 0, Q, Q, Q], quiet(), quiet()],
        panelTitle: "SEA SOUNDS",
        reveal: { title: "DEEP SONG", text: "Press Ignite to play your ocean song. Whale songs can travel for miles underwater.", after: "The ocean sang back! Stack another lane." },
        fact: "Sound travels about four times faster in water than in air.",
      },
      controls: {
        joystick: { label: "Swim around", does: "cursor" },
        knobs: [
          { label: "Deep", does: "pitch", low: "Deep", high: "Shallow", start: 40, up: "Higher, like a little fish.", down: "Lower, like a giant whale." },
          { label: "Water", does: "filter", low: "Underwater", high: "Above", start: 30, up: "Clear, like you came up for air.", down: "Muffled, like you're underwater." },
          { label: "Waves", does: "echo", low: "Calm", high: "Rolling", start: 40, up: "The sound rolls like waves.", down: "Calm water, no echo." },
        ],
        buttons: [
          { label: "Whale", does: "bass", value: 0 }, { label: "Bubble", does: "pluck", value: 5 },
          { label: "Wave", does: "voice", value: 0 }, { label: "Shell", does: "bell", value: 3 },
        ],
        ignite: { label: "Play sea", does: "waves" },
      },
    },
  },
];

function template(t) {
  const word = (t.split(" ").slice(-1)[0] || "sound");
  const voice = findVoice(t) || "none";
  const call = VOICES[voice]?.call;
  return {
    title: `${word[0].toUpperCase()}${word.slice(1)} Sounds`,
    content: {
      thing: word, voice, art: t, tryThis: call ? `Tap ${call}, then turn Size.` : "Tap Boom, then turn Size.", stage: "sun", tempo: 96, scale: "happy", visual: "waveform",
      lanes: [call ? [0, Q, 2, Q, 1, Q, 2, Q, 2, Q, Q, Q, 1, Q, 2, Q] : [0, Q, Q, Q, 1, Q, Q, Q, 0, Q, 0, Q, 1, Q, Q, Q], quiet(), quiet()],
      panelTitle: call ? `${word.toUpperCase()} JAM` : "SOUNDS",
      reveal: { title: "THE BIG SHOW", text: `Press Ignite to play your ${word} song.`, after: "What a song! Stack some more." },
      fact: "Every sound is air wiggling back and forth, very fast.",
    },
    controls: {
      joystick: { label: "Move around", does: "cursor" },
      knobs: [
        { label: "Size", does: "pitch", low: "Tiny", high: "Giant", start: 50, up: "Higher! The wave squeezes tighter.", down: "Lower! The wave stretches out." },
        { label: "Echo", does: "echo", low: "Dry", high: "Canyon", start: 20, up: "It repeats, like a canyon.", down: "No echo now." },
        { label: "Clear", does: "filter", low: "Muffled", high: "Clear", start: 80, up: "Bright and clear.", down: "Muffled, like under a blanket." },
      ],
      buttons: [
        call ? { label: call, does: "voice", value: 0 } : { label: "Boom", does: "drum", value: 0 },
        { label: "Tap", does: "tick", value: 4 },
        call ? { label: "Boom", does: "drum", value: 0 } : { label: "Shake", does: "shaker", value: 2 },
        { label: "Ding", does: "bell", value: 5 },
      ],
      ignite: { label: "Play it", does: "stars" },
    },
  };
}

export function hearItOfflineDraft(t) {
  const words = t.toLowerCase().split(/[^a-z]+/);
  const starter = STARTERS.find((s) => s.match.some((w) => words.some((x) => x === w || x === `${w}s`)));
  if (!starter) return template(t);
  const body = structuredClone(starter.body);
  // "rain" lands on the storm starter: make its Rain pad the real rain recording.
  const voice = findVoice(t);
  const call = VOICES[voice]?.call;
  const pad = body.controls.buttons.findIndex((b) => b.label === call);
  if (voice && voice !== body.content.voice && pad >= 0) {
    body.controls.buttons.forEach((b) => { if (b.does === "voice") b.does = "drum"; });
    body.controls.buttons[pad] = { ...body.controls.buttons[pad], does: "voice", value: 0 };
    body.content.voice = voice;
  }
  if (findArt(t)) body.content.art = t; // a whale picture for "whales", not the ocean's
  return body;
}
