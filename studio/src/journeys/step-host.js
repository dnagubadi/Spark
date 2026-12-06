// The step host: every journey is 3 chapters, and a chapter is 2 to 4 beats
// (docs/redesign/journey-template-v2.md). The host owns everything that is the
// same in every journey: the chapter strip, the beats, the caption, "Next",
// "Skip" and the finish card. A journey only supplies its three step functions.
//
// Chapter 1 comes with the draft; chapters 2 and 3 are written in the background
// (/api/steps) while the kid plays chapter 1.
//
// stepHost(spark, { shell, steps: [step1, step2, step3], beats, learned })
//   -> { el, cleanup() }
//   beats:   optional, from shared/<journey>/beats.js: one list of beats per
//            chapter, or null for a chapter that still plays as one whole step.
//   learned: optional, spark -> extra facts for the finish card.
//
// A step is a function step(ctx) -> { el, cleanup() }, where ctx is:
//   spark          the Spark (read content/controls/steps/made)
//   stepsReady     Promise of spark.steps (AI or offline; always resolves)
//   saveMade(p)    merge p into spark.made (re-checked by the journey's normalizer)
//   index          0, 1 or 2
//   next()         go to the next chapter
//
//  In a chapter with beats:
//   caption        the shared caption (ui/caption.js); the step puts caption.el
//                  between its stage and its controller strip
//   beat           the current beat { id, focus, try, changed, fact }, or null
//                  once every beat is done (free play)
//   beatDone(r)    the beat's result happened. r: "up" / "down" to pick a line,
//                  or { changed, fact } to say it in the step's own words
//   onBeat(fn)     fn({ beat, ready }) when the beat changes or becomes ready,
//                  so the step can light the right control and Ignite
//   ignite()       Ignite was pressed: moves on if the beat is done (true),
//                  otherwise repeats what to try (false)
//
//  In a chapter without beats (not re-cut yet):
//   done()         the chapter's goal is met: shows "Next", and Ignite will advance
//   isDone()       has done() been called for this chapter?

import { h, toast } from "../lib/dom.js";
import { currentPath } from "../lib/router.js";
import { session } from "../lib/session.js";
import { fetchSteps } from "../lib/api.js";
import { saveAndShow } from "../lib/save.js";
import { journeyById } from "../../../shared/journeys.js";
import { normalizeMade } from "../../../shared/spark-format.js";
import { sfx } from "../lib/sfx.js";
import { caption } from "../ui/caption.js";
import { ctaButton } from "../ui/cta.js";
import { navIcon } from "../ui/icons.js";
import { sparkPicture } from "../ui/topic-picture.js";

import { stepState } from "./step-state.js";
export { stepState };

const SKIP_AFTER = 45000; // a stuck kid gets a quiet "Skip". It's a helper, never a countdown.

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

// One line out of a beat's words: a string, or { up, down }.
const pickLine = (words, key) => (typeof words === "string" ? words : words?.[key] || words?.up || "");

export function stepHost(spark, { shell, steps, beats = [null, null, null], learned = () => [] }) {
  const names = journeyById(spark.journey)?.steps || ["Step 1", "Step 2", "Step 3"];
  const saved = Boolean(spark.made);
  let state = saved ? stepState({ type: "restoreSaved" }) : stepState({ type: "init" });
  const stepsReady = stepsFor(spark);
  let current = null;
  let cap = null;
  let skipTimer = null;
  let beatListeners = [];
  const facts = []; // true things the kid met, for the finish card

  // Where each chapter's beats stand. A saved Spark opens with every beat done.
  const beatAt = beats.map((list) => (list && saved ? list.length : 0));
  const beatsDone = beats.map((list) => (list ? list.map(() => saved) : []));

  // ----- the chapter strip -----
  const pills = names.map((name, i) => {
    const btn = h("button", { type: "button", class: "chapter", onclick: () => go(i) },
      h("span", { class: "chapter__num", "aria-hidden": "true" }),
      h("span", { class: "chapter__name", "aria-hidden": "true" }, name),
      h("span", { class: "chapter__dots", "aria-hidden": "true", hidden: true }),
      h("span", { class: "chapter__lock", "aria-hidden": "true", html: navIcon("lock", 18), hidden: true }),
    );
    return btn;
  });
  const nowName = h("p", { class: "chapters__now", "aria-hidden": "true" });
  const nextBtn = h("button", { type: "button", class: "btn btn-primary progress-next", hidden: true, onclick: () => (state.current < 2 ? next() : finish()) });
  const bar = h("nav", { class: "chapters", "aria-label": "Chapters" }, h("ol", {}, pills.map((s) => h("li", {}, s))), nextBtn, nowName);
  const holder = h("div", { class: "step-holder" });

  function paint() {
    pills.forEach((pill, i) => {
      const isNow = i === state.current;
      const locked = !state.visited[i];
      pill.classList.toggle("is-current", isNow);
      pill.classList.toggle("is-done", state.done[i]);
      if (isNow) pill.setAttribute("aria-current", "step"); else pill.removeAttribute("aria-current");
      // Locked chapters stay focusable and say why when tapped (never silently dead).
      if (locked) pill.setAttribute("aria-disabled", "true"); else pill.removeAttribute("aria-disabled");
      pill.querySelector(".chapter__num").textContent = state.done[i] ? "✓" : String(i + 1);
      pill.querySelector(".chapter__lock").hidden = !locked;
      const dots = pill.querySelector(".chapter__dots");
      const list = beats[i];
      dots.hidden = !(isNow && list);
      if (isNow && list) dots.replaceChildren(...list.map((_, b) => h("i", { class: beatsDone[i][b] ? "is-on" : null })));
      // The name a screen reader hears always holds the visible number and name.
      const stateWord = state.done[i] ? "done" : isNow ? "now" : locked ? "locked" : "";
      const beatWord = isNow && list ? `, ${beatsDone[i].filter(Boolean).length} of ${list.length} beats done` : "";
      pill.setAttribute("aria-label", `${i + 1} ${names[i]}${stateWord ? `, ${stateWord}` : ""}${beatWord}`);
    });
    nowName.textContent = `${state.current + 1}. ${names[state.current]}`;
    // Chapters that aren't beats yet keep the "Next" button up here.
    const legacy = !beats[state.current];
    const canNext = legacy && state.done[state.current];
    nextBtn.hidden = !canNext;
    if (canNext) nextBtn.textContent = state.current < 2 ? `Next: ${names[state.current + 1]}` : "Finish";
  }

  // ----- beats -----
  const beatNow = () => beats[state.current]?.[beatAt[state.current]] || null;
  const tell = (ready) => beatListeners.forEach((fn) => fn({ beat: beatNow(), ready }));
  const nextLabel = () => (state.current < 2 ? `Next: ${names[state.current + 1]}` : "Finish");

  function showBeat() {
    clearTimeout(skipTimer);
    cap.setSkip(null);
    const beat = beatNow();
    if (!beat) {
      // Every beat is done: free play, and the way on.
      cap.setTry("Keep playing, or go on.");
      cap.setNext(nextLabel(), ignite);
      tell(true);
      return;
    }
    cap.setTry(beat.try);
    cap.setNext(null);
    tell(false);
    skipTimer = setTimeout(() => cap.setSkip(() => beatDone({ changed: "Skipped.", fact: "" })), SKIP_AFTER);
  }

  function beatDone(result) {
    const ch = state.current, i = beatAt[ch], beat = beatNow();
    if (!beat || beatsDone[ch][i]) return;
    clearTimeout(skipTimer);
    cap.setSkip(null);
    beatsDone[ch][i] = true;
    const own = result && typeof result === "object" ? result : {};
    const key = typeof result === "string" ? result : "up";
    const fact = own.fact ?? pickLine(beat.fact, key);
    cap.setResult(own.changed ?? pickLine(beat.changed, key), fact);
    if (fact && !facts.includes(fact)) facts.push(fact);
    const last = i === beats[ch].length - 1;
    if (last && !state.done[ch]) state = stepState({ type: "markDone" }, state);
    cap.setNext(last ? nextLabel() : "Next", ignite);
    sfx.ding();
    paint();
    tell(true);
  }

  // Ignite (or the caption's Next button). true = it moved on.
  function ignite() {
    const ch = state.current, list = beats[ch];
    if (!list) return false;
    const i = beatAt[ch];
    if (i < list.length && !beatsDone[ch][i]) { cap.hint(list[i].try); return false; }
    if (i < list.length - 1) {
      beatAt[ch] = i + 1;
      sfx.whoosh();
      showBeat();
      paint();
    } else {
      beatAt[ch] = list.length;
      if (ch < 2) next(); else finish();
    }
    return true;
  }

  // ----- mounting a chapter -----
  function unmount() {
    clearTimeout(skipTimer);
    current?.cleanup?.();
    cap?.cleanup?.();
    current = null; cap = null; beatListeners = [];
  }

  function mount() {
    unmount();
    const index = state.current;
    const hasBeats = Boolean(beats[index]);
    cap = hasBeats ? caption() : null;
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
      caption: cap,
      get beat() { return beatNow(); },
      beatDone,
      onBeat: (fn) => beatListeners.push(fn),
      ignite,
    };
    current = steps[index](ctx);
    holder.replaceChildren(current.el);
    paint();
    if (hasBeats) showBeat();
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
    if (!state.visited[i]) return toast(`Finish ${names[state.current]} first!`);
    const before = state.current;
    state = stepState({ type: "goTo", index: i }, state);
    if (state.current !== before) mount();
  }

  // ----- the finish card: what you made, what you learned, what next -----
  function finish() {
    unmount();
    const list = [...facts, ...learned(spark)].filter((f, i, all) => f && all.indexOf(f) === i).slice(0, 3);
    const remixHref = `#${currentPath().replace(/^\/play\//, "/remix/")}`;
    const heading = h("h2", { tabindex: "-1" }, "You made it!");
    holder.replaceChildren(h("div", { class: "finish-wrap" },
      h("section", { class: "card card--feature finish" },
        sparkPicture(spark),
        h("div", { class: "finish__body" },
          heading,
          list.length > 0 && h("p", { class: "eyebrow" }, "You learned"),
          list.length > 0 && h("ul", { class: "finish__facts" }, list.map((f) => h("li", {}, f))),
          h("div", { class: "btn-row" },
            ctaButton({ label: "Save it", onclick: () => saveAndShow(spark) }),
            h("a", { class: "btn btn-lg", href: remixHref }, "Change it"),
            h("a", { class: "btn btn-lg", href: "#/ask" }, "New Spark"),
          ),
        ),
      ),
    ));
    nextBtn.hidden = true;
    heading.focus();
  }

  const el = shell([bar, holder]);
  mount();
  return {
    el,
    cleanup: unmount,
  };
}
