// Hear It, step 3 "Match it" ("Copy that!"): Spark plays a sound, you make it again.
//   copy-beat:  Spark plays a short beat with your pads; press them back in the same order
//               (order only, not timing: it's a loud room and kids).
//   find-pitch: Spark plays a note; turn the pitch knob until yours matches.
//   find-pedal: Spark plays a pad through a mystery pedal setting; turn that knob to match.
// Every round shows itself on screen too (lit dots, dashed vs solid wave, words), so it
// works with the sound off. A star per round, Skip always there. Then Ignite plays the
// kid's whole song twice with the light show.
import { h } from "../../lib/dom.js";
import { controlStrip } from "../../ui/controls.js";
import { STAGES } from "../../../../shared/hear-it/menu.js";
import { createWaveScene, topicArt, PAD_COLORS, PAD_GLYPHS } from "./scene.js";
import { soundGate } from "./parts.js";
import { sfx } from "../../lib/sfx.js";

const CLOSE = 8;
const cyclesFor = (v) => 2 + (v / 100) * 8;

export function stepMatch(ctx, audio) {
  const { spark } = ctx;
  const { content, controls } = spark;
  const st = { rounds: null, i: 0, stars: 0, progress: 0, matched: false, finished: false, reveal: null, busy: false };
  audio.sound?.stopLoop();

  const stars = h("p", { class: "step-stars", "aria-live": "polite" });
  const sayBox = h("p", { class: "step-say" });
  const dots = h("div", { class: "beat-dots", "aria-hidden": "true" });
  const hint = h("p", { class: "closeness", "aria-live": "polite" });
  const replay = h("button", { type: "button", class: "btn", onclick: () => playRound() }, "🔊 Play it again");
  const skip = h("button", { type: "button", class: "btn", onclick: () => !st.finished && nextRound() }, "Skip this one");
  const left = h("aside", { class: "side", "aria-label": "Copy that" },
    h("section", { class: "card" }, h("h2", { class: "eyebrow" }, "Copy that!"), sayBox, stars, dots, hint, h("div", { class: "btn-row" }, replay, skip)),
  );
  const caption = h("p", { class: "caption", "aria-live": "polite" }, h("b", {}, "Getting the game ready… "));
  const say = (lead, rest) => caption.replaceChildren(h("b", {}, lead), rest || "");
  const canvasBox = h("div", { class: "stage-canvas", role: "img", "aria-label": "Spark's sound as a dashed wave, yours as a solid wave" });
  const stage = h("div", { class: "stage", style: { "--stage-bg": STAGES[content.stage] } }, canvasBox, caption);
  const stopGate = soundGate(stage, audio);

  const round = () => st.rounds?.[st.i];
  const paintStars = () => (stars.textContent = `${"★".repeat(st.stars)}${"☆".repeat(3 - st.stars)}  ${st.stars} of 3 stars`);

  function paintDots(lit = -1) {
    const r = round();
    if (!r || r.kind !== "copy-beat") return dots.replaceChildren();
    const hitsOnly = r.pattern.filter((v) => v >= 0);
    dots.replaceChildren(...hitsOnly.map((pad, k) =>
      h("span", { class: `beat-dot${k < st.progress ? " is-done" : ""}${k === lit ? " is-lit" : ""}`, style: { "--pad": PAD_COLORS[pad] } }, PAD_GLYPHS[pad])));
  }

  async function playRound() {
    const r = round();
    const sound = await audio.ready;
    if (!r || !sound || st.busy) return;
    st.busy = true;
    if (r.kind === "copy-beat") {
      let k = -1;
      await sound.playPattern(r.pattern, (_, pad) => { if (pad >= 0) paintDots(++k); });
      paintDots();
    } else {
      await sound.previewKnob(r.knob, r.target, r.pad);
    }
    st.busy = false;
  }

  function startRound() {
    const r = round();
    st.progress = 0;
    st.matched = false;
    sayBox.textContent = `Round ${st.i + 1} of 3: ${r.say}`;
    hint.textContent = "";
    if (r.kind === "copy-beat") say("Listen, ", "then press the pads in the same order.");
    else say("Listen, ", `then turn ${controls.knobs[r.knob].label} until yours sounds the same. Press a pad to hear yours.`);
    paintDots();
    checkKnob();
    setTimeout(playRound, 500);
  }

  function win() {
    if (st.matched) return;
    st.matched = true;
    st.stars += 1;
    paintStars();
    sfx.ding();
    ctx.saveMade({ stars: st.stars, knobs: audio.knobs });
    say("You copied it! ", st.i < 2 ? "Next one coming…" : "");
    setTimeout(nextRound, 1300);
  }
  function nextRound() {
    if (st.i < 2) {
      st.i += 1;
      startRound();
    } else finish();
  }
  function finish() {
    st.finished = true;
    sayBox.textContent = "All done!";
    dots.replaceChildren();
    hint.textContent = "";
    say(`${content.reveal.title}: `, `${content.reveal.text} Press Ignite!`);
  }

  function pad(i) {
    audio.sound?.play(i);
    const r = round();
    if (!r || st.finished || r.kind !== "copy-beat" || st.matched) return;
    const want = r.pattern.filter((v) => v >= 0);
    if (want[st.progress] === i) {
      st.progress += 1;
      paintDots();
      if (st.progress === want.length) win();
    } else {
      st.progress = 0;
      paintDots();
      say("Oops! ", "Try again from the start. Press Play it again to listen.");
    }
  }

  function checkKnob() {
    const r = round();
    if (!r || st.finished || r.kind === "copy-beat") return;
    const d = r.target - audio.knobs[r.knob];
    if (Math.abs(d) <= CLOSE) {
      hint.textContent = "Got it! ✓";
      win();
    } else hint.textContent = Math.abs(d) < 25 ? (d > 0 ? "Close! Up a bit" : "Close! Down a bit") : d > 0 ? "Turn it up" : "Turn it down";
  }

  function turn(i, v) {
    audio.knobs[i] = v;
    audio.sound?.setKnob(i, v);
    checkKnob();
  }

  async function ignite() {
    if (!st.finished) return say("Not yet! ", "Copy the sound first, or skip it.");
    if (st.reveal) return;
    const sound = await audio.ready;
    if (!sound) return;
    sfx.whoosh();
    st.reveal = { kind: controls.ignite.does, t: 0 };
    say(`${controls.ignite.label}! `, "Listen to your whole song…");
    sound.startLoop();
    let steps = 0;
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      off();
      clearTimeout(st.revealTimer);
      sound.stopLoop();
      st.reveal = null;
      say("Ta-da! ", `${content.reveal.after} Save it or Remix it up top.`);
      ctx.done();
    };
    const off = sound.onStep(() => {
      steps += 1;
      if (steps >= 32) end();
    });
    // Twice through the song; a backup timer in case the sound is off.
    st.revealTimer = setTimeout(end, (32 * 30) / content.tempo * 1000 + 1500);
    st.offReveal = off;
  }

  const strip = controlStrip({
    controls,
    buttonArt: (_, i) => PAD_COLORS[i],
    onKnob: turn,
    onButton: pad,
    onIgnite: ignite,
    onStick: () => {},
  });
  [...audio.knobs].forEach((v, i) => strip.setKnob(i, v));

  const art = topicArt(spark);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = () => {
    const r = round();
    const knobRound = r && !st.finished && r.kind !== "copy-beat";
    return {
      stageColor: STAGES[content.stage],
      ...art,
      level: audio.sound?.level() ?? 0,
      visual: content.visual,
      wave: audio.sound?.waveform(),
      color: PAD_COLORS[r?.pad ?? 0],
      compare: knobRound ? { target: cyclesFor(r.target), yours: cyclesFor(audio.knobs[r.knob]) } : null,
      hits: audio.sound?.hits,
      reveal: st.reveal,
      reduced,
    };
  };

  paintStars();
  ctx.stepsReady.then((steps) => {
    st.rounds = steps.match.rounds;
    startRound();
  });

  const el = h("div", { class: "step step--hear-match board-hear" }, h("div", { class: "board board--two" }, left, stage), strip.el);
  let scene = null;
  queueMicrotask(() => requestAnimationFrame(() => (scene = createWaveScene(canvasBox, state))));
  return {
    el,
    cleanup() {
      stopGate();
      st.offReveal?.();
      clearTimeout(st.revealTimer);
      audio.sound?.stopLoop();
      strip.cleanup();
      scene?.remove();
    },
  };
}
