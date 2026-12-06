// Change It, step 3 "Show it": a short game, then the big reveal.
// "Match it": a dashed outline shows a target shape; turn the 3 knobs to match it.
// 3 rounds, a star each. Then Ignite plays the reveal (fire, bake, sparkle, freeze).

import { h } from "../../lib/dom.js";
import { controlStrip } from "../../ui/controls.js";
import { createScene } from "./scene.js";
import { STAGES } from "../../../../shared/change-it/menu.js";
import { heroOf } from "../../../../shared/assets/normalize.js";
import { sfx } from "../../lib/sfx.js";

const CLOSE = 8; // within 8 points on every knob = a match

export function stepShow(ctx) {
  const { spark } = ctx;
  const { content, controls } = spark;
  const made = spark.made || {};
  const hero = heroOf(spark);
  const state = {
    values: made.values ? [...made.values] : controls.knobs.map((k) => k.start),
    round: 0,
    stars: 0,
    challenges: null,
    matched: false,
    finished: false,
    reveal: null,
    revealDone: null,
    spin: 0,
  };

  const movesFor = (values) => {
    const m = {};
    controls.knobs.forEach((k, i) => (m[k.does] = values[i] / 100));
    return m;
  };
  const target = () => state.challenges?.[state.round]?.targets;

  const sceneState = () => ({
    asset: hero,
    stand: content.stand,
    stageColor: STAGES[content.stage],
    color: made.color || hero.color,
    moves: movesFor(state.values),
    pattern: made.pattern || null,
    stickers: made.stickers || [],
    spin: state.spin,
    tilt: 0,
    reveal: state.reveal,
    revealDone: state.revealDone,
    ghost: !state.finished && target() ? { moves: movesFor(target()) } : null,
  });

  // ----- screen -----
  const stars = h("p", { class: "step-stars", "aria-live": "polite" });
  const say = h("p", { class: "step-say" });
  const meters = controls.knobs.map((k) => {
    const hint = h("span", { class: "closeness" });
    const row = h("div", { class: "readout" }, h("div", { class: "readout-top" }, h("b", {}, k.label), hint));
    return { row, hint };
  });
  const left = h("aside", { class: "side", "aria-label": "Match it" },
    h("section", { class: "card" }, h("h2", { class: "eyebrow" }, "Match it"), say, stars, meters.map((m) => m.row)),
  );
  const caption = h("p", { class: "caption", "aria-live": "polite" }, h("b", {}, "Getting the game ready… "));
  const canvasBox = h("div", { class: "stage-canvas", role: "img", "aria-label": `Your ${content.thing}, and a dashed outline to match` });
  const stage = h("div", { class: "stage", style: { "--stage-bg": STAGES[content.stage] } }, canvasBox, caption);

  function paintStars() {
    stars.textContent = `${"★".repeat(state.stars)}${"☆".repeat(3 - state.stars)}  ${state.stars} of 3 stars`;
  }

  function check() {
    const t = target();
    if (!t || state.finished) return;
    let all = true;
    controls.knobs.forEach((k, i) => {
      const d = t[i] - state.values[i];
      const ok = Math.abs(d) <= CLOSE;
      if (!ok) all = false;
      meters[i].hint.textContent = ok ? "Got it! ✓"
        : Math.abs(d) < 25 ? (d > 0 ? "Close! Up a bit" : "Close! Down a bit")
        : d > 0 ? `Turn up: ${k.high}` : `Turn down: ${k.low}`;
    });
    if (all && !state.matched) {
      state.matched = true;
      state.stars += 1;
      paintStars();
      sfx.ding();
      ctx.saveMade({ stars: state.stars });
      caption.replaceChildren(h("b", {}, "You matched it! "), state.round < 2 ? "Here comes the next one…" : "");
      setTimeout(nextRound, 1300);
    }
  }

  function startRound() {
    const c = state.challenges[state.round];
    state.matched = false;
    say.textContent = `Round ${state.round + 1} of 3: ${c.say}`;
    caption.replaceChildren(h("b", {}, c.say), " Turn the knobs to fit the dashed outline.");
    check();
  }

  function nextRound() {
    if (state.round < 2) {
      state.round += 1;
      startRound();
    } else {
      finish();
    }
  }

  function finish() {
    state.finished = true;
    say.textContent = "All done!";
    meters.forEach((m) => (m.hint.textContent = ""));
    caption.replaceChildren(h("b", {}, `${content.reveal.title}: `), `${content.reveal.text} Press Ignite!`);
  }

  function skip() {
    if (!state.finished) nextRound();
  }
  const skipBtn = h("button", { type: "button", class: "btn", onclick: skip }, "Skip this one");
  left.querySelector(".card").append(skipBtn);

  function ignite() {
    if (!state.finished) {
      caption.replaceChildren(h("b", {}, "Not yet! "), "Match the outline first, or skip it.");
      return;
    }
    if (state.reveal) return;
    sfx.whoosh();
    state.reveal = { kind: controls.ignite.does, t: 0 };
    caption.replaceChildren(h("b", {}, `${controls.ignite.label}! `), "Watch closely…");
  }

  const strip = controlStrip({
    controls,
    buttonArt: (b) => (b.does === "color" ? b.value : b.does === "pattern" ? "#FFD9C2" : "#FFD23F"),
    onKnob: (i, v) => {
      state.values[i] = v;
      check();
    },
    onButton: () => {},
    onIgnite: ignite,
    onStick: (x) => (state.spinVel = x * 0.12),
  });
  state.values.forEach((v, i) => strip.setKnob(i, v));

  let raf;
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.spin += state.spinVel || 0;
    state.spinVel = (state.spinVel || 0) * 0.93;
    if (state.reveal) {
      state.reveal.t += dt;
      if (state.reveal.t > 2.6) {
        state.revealDone = state.reveal.kind;
        state.reveal = null;
        caption.replaceChildren(h("b", {}, "Ta-da! "), content.reveal.after, " Save it or Remix it up top.");
        ctx.done();
      }
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  paintStars();
  ctx.stepsReady.then((steps) => {
    state.challenges = steps.show.challenges;
    startRound();
  });

  const el = h("div", { class: "step step--show" }, h("div", { class: "board board--two" }, left, stage), strip.el);
  let scene = null;
  queueMicrotask(() => requestAnimationFrame(() => (scene = createScene(canvasBox, sceneState))));
  return {
    el,
    cleanup() {
      cancelAnimationFrame(raf);
      strip.cleanup();
      scene?.remove();
    },
  };
}
