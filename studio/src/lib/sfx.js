// Little sound effects shared by every journey, made with Tone.js (synthesized,
// so there are no sound files to license and it works offline).
//
//   sfx.pop()     something collected
//   sfx.ding()    a match, or a step done
//   sfx.whoosh()  Ignite
//
// Browsers only allow sound after a real tap or key press, so the audio context
// starts on the first pointerdown/keydown. CONFIG.sound = false mutes everything.
// Tone is loaded only when first needed, so screens without sound stay light.

import { CONFIG } from "../config.js";

let Tone = null;
let loading = null;
let voices = null;
let started = false;

function load() {
  if (!loading) loading = import("tone").then((m) => (Tone = m));
  return loading;
}

// The shared Tone.js module, started. Hear It uses this so there's one context.
export async function getAudio() {
  await load();
  if (!started) {
    try { await Tone.start(); started = true; } catch { /* needs a gesture first */ }
  }
  return Tone;
}

function unlock() {
  getAudio();
  window.removeEventListener("pointerdown", unlock, true);
  window.removeEventListener("keydown", unlock, true);
}
export function armAudio() {
  window.addEventListener("pointerdown", unlock, true);
  window.addEventListener("keydown", unlock, true);
}

function ensureVoices() {
  if (voices || !Tone) return voices;
  const out = new Tone.Volume(-10).toDestination();
  voices = {
    pop: new Tone.MembraneSynth({ pitchDecay: 0.02, octaves: 3, envelope: { attack: 0.001, decay: 0.12, sustain: 0 } }).connect(out),
    ding: new Tone.FMSynth({ harmonicity: 3, modulationIndex: 6, envelope: { attack: 0.005, decay: 0.4, sustain: 0, release: 0.4 } }).connect(out),
    whoosh: new Tone.NoiseSynth({ noise: { type: "pink" }, envelope: { attack: 0.15, decay: 0.5, sustain: 0 } }).connect(new Tone.Filter(1200, "bandpass").connect(out)),
  };
  return voices;
}

function play(fn) {
  if (CONFIG.sound === false || !started) return;
  try {
    const v = ensureVoices();
    if (v) fn(v, Tone.now());
  } catch (err) {
    console.warn("[spark] sfx:", err.message);
  }
}

export const sfx = {
  pop: () => play((v, t) => v.pop.triggerAttackRelease("C5", "16n", t)),
  ding: () => play((v, t) => { v.ding.triggerAttackRelease("E5", "8n", t); v.ding.triggerAttackRelease("B5", "8n", t + 0.12); }),
  whoosh: () => play((v, t) => v.whoosh.triggerAttackRelease("2n", t)),
};
