// The step host: every journey is 3 steps, shown with a progress bar.
// Step 1 comes with the draft; steps 2 and 3 are written in the background
// (/api/steps) while the kid plays step 1.
//
// stepHost(spark, { shell, steps: [step1, step2, step3] }) -> { el, cleanup() }
//
// A step is a function step(ctx) -> { el, cleanup() }, where ctx is:
//   spark          the Spark (read content/controls/steps/made)
//   stepsReady     Promise of spark.steps (AI or offline; always resolves)
//   done()         the step's goal is met: shows "Next", and Ignite will advance
//   isDone()       has done() been called for this step?
//   next()         go to the next step (the step's own Ignite handler calls this)
//   saveMade(p)    merge p into spark.made (re-checked by the journey's normalizer)
//   index          0, 1 or 2

import { h } from "../lib/dom.js";
import { session } from "../lib/session.js";
import { fetchSteps } from "../lib/api.js";
import { journeyById } from "../../../shared/journeys.js";
import { normalizeMade } from "../../../shared/spark-format.js";
import { sfx } from "../lib/sfx.js";

import { stepState } from "./step-state.js";
export { stepState };

// Steps 2 and 3 content for this Spark: already saved, already on the way, or fetch now.
function stepsFor(spark) {
  if (spark.steps) return Promise.resolve(spark.steps);
  if (session.stepsFor === spark.id && session.stepsPromise) return session.stepsPromise;
  session.stepsFor = spark.id;
  session.stepsPromise = fetchSteps(spark).then(({ steps }) => {
    spark.steps = steps;
    return steps;
  });
  return session.stepsPromise;
}

export function stepHost(spark, { shell, steps }) {
  const names = journeyById(spark.journey)?.steps || ["Step 1", "Step 2", "Step 3"];
  const saved = Boolean(spark.made);
  let state = saved ? stepState({ type: "restoreSaved" }) : stepState({ type: "init" });
  const stepsReady = stepsFor(spark);
  let current = null;

  const segs = names.map((name, i) => {
    const btn = h("button", { type: "button", class: "progress-seg", onclick: () => go(i) },
      h("span", { class: "progress-num", "aria-hidden": "true" }),
      h("span", { class: "progress-name" }, name),
    );
    return btn;
  });
  const nextBtn = h("button", { type: "button", class: "btn btn--primary progress-next", hidden: true, onclick: () => next() });
  const bar = h("nav", { class: "progress", "aria-label": "Steps" }, h("ol", {}, segs.map((s) => h("li", {}, s))), nextBtn);
  const holder = h("div", { class: "step-holder" });

  function paint() {
    segs.forEach((seg, i) => {
      const isNow = i === state.current;
      seg.classList.toggle("is-current", isNow);
      seg.classList.toggle("is-done", state.done[i]);
      seg.disabled = !state.visited[i] || isNow;
      if (isNow) seg.setAttribute("aria-current", "step");
      else seg.removeAttribute("aria-current");
      seg.querySelector(".progress-num").textContent = state.done[i] ? "✓" : String(i + 1);
      seg.setAttribute("aria-label", `Step ${i + 1}: ${names[i]}${state.done[i] ? ", done" : isNow ? ", now" : ""}`);
    });
    const canNext = state.done[state.current] && state.current < 2;
    nextBtn.hidden = !canNext;
    if (canNext) nextBtn.textContent = `Next: ${names[state.current + 1]}`;
  }

  function mount() {
    current?.cleanup?.();
    const index = state.current;
    const ctx = {
      spark,
      index,
      stepsReady,
      done: () => {
        if (state.done[index]) return;
        state = stepState({ type: "markDone" }, state);
        sfx.ding();
        paint();
      },
      isDone: () => state.done[index],
      next,
      saveMade: (patch) => {
        spark.made = normalizeMade(spark, { ...(spark.made || {}), ...patch });
      },
    };
    current = steps[index](ctx);
    holder.replaceChildren(current.el);
    paint();
  }

  function next() {
    const before = state.current;
    state = stepState({ type: "next" }, state);
    if (state.current !== before) {
      sfx.whoosh();
      mount();
    }
  }
  function go(i) {
    const before = state.current;
    state = stepState({ type: "goTo", index: i }, state);
    if (state.current !== before) mount();
  }

  const el = shell([bar, holder]);
  mount();
  return {
    el,
    cleanup() {
      current?.cleanup?.();
      current = null;
    },
  };
}
