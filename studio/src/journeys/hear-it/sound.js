// Hear It: the sound, made with Tone.js (MIT). Pads are synthesizers, except the
// "voice" pad, which plays the Spark's topic sound: a short CC0 recording from
// /sounds/topic/ (see shared/hear-it/voices.js) or, for synth voices, a little Tone.js
// recipe below (roar, rumble, robot, zap, whale). The voice's note sets how fast the
// recording plays, so it can be tuned like any other pad.
//
// createSound(spark, Tone) -> {
//   play(pad), setKnob(i, 0..100), setBypass(bool), setLanes(lanes),
//   startLoop(), stopLoop(), onStep(fn), playPattern(pattern) -> Promise,
//   previewKnob(i, value) -> Promise   (plays a pad with knob i at value, then restores it)
//   waveform() -> Float32Array, level() -> 0..1, hits: [{pad, at}], dispose()
// }
//
// The chain: pads -> pedal 1 -> pedal 2 -> pedal 3 -> Limiter(-6 dB) -> Volume -> speakers.
// The limiter is a kid-safety rule: nothing gets painfully loud, whatever the knobs do.
// dispose() stops the loop and frees every node: every reset must go silent at once.

import { SCALES, STEPS } from "../../../../shared/hear-it/menu.js";
import { VOICES, voiceUrl } from "../../../../shared/hear-it/voices.js";

const VOLUME_DB = -8;

const VOICE_MAX = 1.4; // seconds a recording plays, so loops don't pile up

// A recorded voice: a fresh buffer source per hit (so hits can overlap), sped up or
// slowed down by the pad's note, with a short fade at the end.
function makeClipVoice(Tone, url, root) {
  const buffer = new Tone.ToneAudioBuffer(url, undefined, (err) => console.warn("[spark] voice:", err?.message || err));
  const out = new Tone.Gain(0.9);
  const play = (note, t) => {
    if (!buffer.loaded) return;
    const semis = Math.max(-12, Math.min(12, Tone.Frequency(note).toMidi() - root));
    const rate = Math.pow(2, semis / 12);
    const src = new Tone.ToneBufferSource({ url: buffer, playbackRate: rate, fadeOut: 0.15 }).connect(out);
    src.onended = () => { try { src.dispose(); } catch { /* gone */ } };
    src.start(t, 0, Math.min(VOICE_MAX, buffer.duration / rate));
  };
  return { node: out, out, play, extra: [buffer] };
}

// Synth voices, for topics no recording fits.
function makeSynthVoice(Tone, id) {
  const out = new Tone.Gain(1);
  const keep = [];
  const n = (x) => (keep.push(x), x);
  const f = (note, k = 1) => Tone.Frequency(note).toFrequency() * k;
  let play;
  if (id === "roar") {
    const lp = n(new Tone.Filter(900, "lowpass").connect(out));
    const noise = n(new Tone.NoiseSynth({ noise: { type: "brown" }, envelope: { attack: 0.06, decay: 0.9, sustain: 0 }, volume: 2 }).connect(lp));
    const growl = n(new Tone.FMSynth({ harmonicity: 0.5, modulationIndex: 14, oscillator: { type: "sawtooth" }, envelope: { attack: 0.08, decay: 0.8, sustain: 0.2, release: 0.3 }, volume: -6 }).connect(lp));
    play = (note, t) => {
      const hz = f(note, 0.25);
      noise.triggerAttackRelease(0.9, t);
      growl.triggerAttackRelease(hz, 0.8, t);
      growl.frequency.setValueAtTime(hz * 1.3, t);
      growl.frequency.exponentialRampToValueAtTime(hz * 0.7, t + 0.9);
    };
  } else if (id === "rumble") {
    const lp = n(new Tone.Filter(220, "lowpass").connect(out));
    const noise = n(new Tone.NoiseSynth({ noise: { type: "brown" }, envelope: { attack: 0.15, decay: 1.3, sustain: 0 }, volume: 8 }).connect(lp));
    const boom = n(new Tone.MembraneSynth({ pitchDecay: 0.2, octaves: 4, volume: 0 }).connect(out));
    play = (note, t) => { noise.triggerAttackRelease(1.3, t); boom.triggerAttackRelease(f(note, 0.125), "4n", t); };
  } else if (id === "robot") {
    const beep = n(new Tone.Synth({ oscillator: { type: "square" }, envelope: { attack: 0.002, decay: 0.05, sustain: 0.3, release: 0.03 }, volume: -14 }).connect(out));
    play = (note, t) => [1, 1.5, 1.25].forEach((k, i) => beep.triggerAttackRelease(f(note, k), 0.06, t + i * 0.08));
  } else if (id === "zap") {
    const zap = n(new Tone.Synth({ oscillator: { type: "triangle" }, envelope: { attack: 0.002, decay: 0.3, sustain: 0, release: 0.05 }, volume: -6 }).connect(out));
    play = (note, t) => {
      zap.triggerAttackRelease(f(note, 4), 0.3, t);
      zap.frequency.setValueAtTime(f(note, 4), t);
      zap.frequency.exponentialRampToValueAtTime(f(note, 0.5), t + 0.3);
    };
  } else {
    // whale: a slow, sliding song
    const vib = n(new Tone.Vibrato(5, 0.2).connect(out));
    const song = n(new Tone.Synth({ oscillator: { type: "sine" }, envelope: { attack: 0.25, decay: 0.2, sustain: 0.8, release: 0.5 }, volume: -4 }).connect(vib));
    play = (note, t) => {
      const hz = f(note, 0.5);
      song.triggerAttackRelease(hz, 1.1, t);
      song.frequency.setValueAtTime(hz, t);
      song.frequency.exponentialRampToValueAtTime(hz * 1.5, t + 0.5);
      song.frequency.exponentialRampToValueAtTime(hz * 0.9, t + 1.2);
    };
  }
  return { node: out, out, play, extra: keep };
}

function makeVoice(Tone, voice, root) {
  const v = VOICES[voice];
  if (!v) return { node: new Tone.MembraneSynth({ volume: -2 }), shift: -24, dur: "8n" };
  return v.synth ? makeSynthVoice(Tone, voice) : makeClipVoice(Tone, voiceUrl(voice), root);
}

function makeInstrument(Tone, does, spark, root) {
  switch (does) {
    case "voice": return makeVoice(Tone, spark.content.voice, root);
    case "drum": return { node: new Tone.MembraneSynth({ volume: -2 }), shift: -24, dur: "8n" };
    case "snap": return { node: new Tone.NoiseSynth({ noise: { type: "white" }, envelope: { attack: 0.001, decay: 0.08, sustain: 0 }, volume: -8 }), unpitched: true };
    case "tick": return { node: new Tone.MetalSynth({ envelope: { attack: 0.001, decay: 0.08, release: 0.02 }, volume: -22 }), unpitched: true, metal: true };
    case "shaker": {
      const hp = new Tone.Filter(3000, "highpass");
      const node = new Tone.NoiseSynth({ noise: { type: "pink" }, envelope: { attack: 0.01, decay: 0.18, sustain: 0 }, volume: -10 });
      node.connect(hp);
      return { node, out: hp, unpitched: true };
    }
    case "bell": return { node: new Tone.FMSynth({ harmonicity: 3.01, modulationIndex: 8, envelope: { attack: 0.002, decay: 0.6, sustain: 0, release: 0.6 }, volume: -10 }), dur: "8n" };
    case "pluck": return { node: new Tone.PluckSynth({ volume: -2 }), dur: "8n" };
    case "bass": return { node: new Tone.MonoSynth({ oscillator: { type: "sawtooth" }, filter: { Q: 1, type: "lowpass" }, envelope: { attack: 0.01, decay: 0.3, sustain: 0.2, release: 0.3 }, volume: -10 }), shift: -12, dur: "8n" };
    case "whoosh": {
      const af = new Tone.AutoFilter({ frequency: 2, baseFrequency: 300, octaves: 4 }).start();
      const node = new Tone.NoiseSynth({ noise: { type: "pink" }, envelope: { attack: 0.08, decay: 0.4, sustain: 0 }, volume: -8 });
      node.connect(af);
      return { node, out: af, unpitched: true, extra: [af] };
    }
    default: return { node: new Tone.Synth(), dur: "8n" };
  }
}

// One pedal: a Tone node and how a knob value 0..100 sets it.
function makeEffect(Tone, does, tempo, transport) {
  const ramp = (param, value) => param.rampTo(value, 0.05);
  switch (does) {
    case "echo": { const n = new Tone.FeedbackDelay("8n", 0.35); return { node: n, set: (v) => ramp(n.wet, (v / 100) * 0.7), off: () => ramp(n.wet, 0) }; }
    case "hall": { const n = new Tone.Reverb({ decay: 4 }); return { node: n, set: (v) => ramp(n.wet, (v / 100) * 0.8), off: () => ramp(n.wet, 0) }; }
    case "pitch": { const n = new Tone.PitchShift(); return { node: n, set: (v) => (n.pitch = Math.round(((v - 50) / 50) * 12)), off: () => (n.pitch = 0) }; }
    case "loud": { const n = new Tone.Volume(0); return { node: n, set: (v) => ramp(n.volume, -24 + (v / 100) * 24), off: () => ramp(n.volume, -6) }; }
    case "filter": { const n = new Tone.Filter(12000, "lowpass"); return { node: n, set: (v) => ramp(n.frequency, 200 * Math.pow(60, v / 100)), off: () => ramp(n.frequency, 20000) }; }
    case "crunch": { const n = new Tone.Distortion(0.4); return { node: n, set: (v) => { n.distortion = (v / 100) * 0.8; ramp(n.wet, v > 2 ? 1 : 0); }, off: () => ramp(n.wet, 0) }; }
    case "wobble": { const n = new Tone.Chorus(4, 2.5, 0.5).start(); return { node: n, set: (v) => ramp(n.wet, v / 100), off: () => ramp(n.wet, 0) }; }
    case "speed": { const n = new Tone.Gain(1); return { node: n, set: (v) => (transport.bpm.value = Math.max(60, Math.min(160, tempo * (0.6 + (v / 100) * 0.8)))), off: () => (transport.bpm.value = tempo) }; }
    default: { const n = new Tone.Gain(1); return { node: n, set: () => {}, off: () => {} }; }
  }
}

export function createSound(spark, Tone) {
  const { content, controls } = spark;
  const scale = SCALES[content.scale] || SCALES.happy;
  const transport = Tone.getTransport();
  transport.bpm.value = content.tempo;

  const nodes = [];
  const keep = (n) => (nodes.push(n), n);
  const out = keep(new Tone.Volume(VOLUME_DB)).toDestination();
  const limiter = keep(new Tone.Limiter(-6));
  limiter.connect(out);
  const analyser = keep(new Tone.Waveform(512));
  const meter = keep(new Tone.Meter({ normalRange: true, smoothing: 0.7 }));
  limiter.connect(analyser);
  limiter.connect(meter);

  // Pedals in knob order.
  const pedals = controls.knobs.map((k) => {
    const fx = makeEffect(Tone, k.does, content.tempo, transport);
    keep(fx.node);
    return fx;
  });
  pedals.forEach((fx, i) => fx.node.connect(i < pedals.length - 1 ? pedals[i + 1].node : limiter));
  const values = controls.knobs.map((k) => k.start);
  let bypass = false;
  const applyKnob = (i) => (bypass ? pedals[i].off() : pedals[i].set(values[i]));
  values.forEach((_, i) => applyKnob(i));

  // Pads.
  const root = Tone.Frequency(scale.notes[0]).toMidi();
  const pads = controls.buttons.map((b) => {
    const inst = makeInstrument(Tone, b.does, spark, root);
    keep(inst.node);
    (inst.extra || []).forEach(keep);
    if (inst.out && inst.out !== inst.node) keep(inst.out);
    (inst.out || inst.node).connect(pedals[0].node);
    return { ...inst, note: Tone.Frequency(scale.notes[b.value] || "C4").transpose(inst.shift || 0).toNote() };
  });

  const hits = [];
  function trigger(i, time) {
    const p = pads[i];
    if (!p) return;
    const t = time ?? Tone.now();
    try {
      if (p.play) p.play(p.note, t);
      else if (p.unpitched && !p.metal) p.node.triggerAttackRelease("16n", t);
      else if (p.metal) p.node.triggerAttackRelease("C6", "32n", t);
      else p.node.triggerAttackRelease(p.note, p.dur || "8n", t);
    } catch (err) {
      console.warn("[spark] pad:", err.message);
    }
    const mark = () => { hits.push({ pad: i, at: performance.now() }); if (hits.length > 40) hits.shift(); };
    if (time === undefined) mark();
    else Tone.getDraw().schedule(mark, t);
  }

  // The 16-step loop.
  let lanes = content.lanes.map((l) => [...l]);
  const stepListeners = new Set();
  const seq = keep(new Tone.Sequence((time, step) => {
    for (const lane of lanes) if (lane[step] >= 0) trigger(lane[step], time);
    Tone.getDraw().schedule(() => stepListeners.forEach((fn) => fn(step)), time);
  }, Array.from({ length: STEPS }, (_, i) => i), "8n"));
  let looping = false;

  return {
    play: (i) => trigger(i),
    setKnob(i, v) { values[i] = v; applyKnob(i); },
    setBypass(b) { bypass = b; values.forEach((_, i) => applyKnob(i)); },
    setLanes(next) { lanes = next.map((l) => [...l]); },
    startLoop() {
      if (looping) return;
      looping = true;
      seq.start(0);
      transport.position = 0;
      transport.start("+0.05");
    },
    stopLoop() {
      if (!looping) return;
      looping = false;
      seq.stop();
      transport.stop();
    },
    get looping() { return looping; },
    onStep(fn) { stepListeners.add(fn); return () => stepListeners.delete(fn); },
    // Play 8 eighth-notes of pads (-1 = rest), for the "copy the beat" round.
    playPattern(pattern, onBeat) {
      const gap = 60 / content.tempo / 2;
      const t0 = Tone.now() + 0.1;
      pattern.forEach((pad, i) => {
        if (pad >= 0) trigger(pad, t0 + i * gap);
        Tone.getDraw().schedule(() => onBeat?.(i, pad), t0 + i * gap);
      });
      return new Promise((r) => setTimeout(r, (pattern.length * gap + 0.4) * 1000));
    },
    // Play pad with knob i set to value (Spark's mystery sound), then put the kid's value back.
    previewKnob(i, value, pad) {
      const was = values[i];
      values[i] = value;
      applyKnob(i);
      trigger(pad);
      return new Promise((r) => setTimeout(() => { values[i] = was; applyKnob(i); r(); }, 1100));
    },
    waveform: () => analyser.getValue(),
    level: () => Math.min(1, Number(meter.getValue()) || 0),
    hits,
    dispose() {
      looping = false;
      try { seq.stop(); transport.stop(); transport.cancel(); } catch { /* already stopped */ }
      stepListeners.clear();
      for (const n of nodes.reverse()) {
        try { n.dispose(); } catch { /* already gone */ }
      }
    },
  };
}
