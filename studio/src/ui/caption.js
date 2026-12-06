// The caption: the one home for teaching, right under the stage, in every
// journey. It has two states, and only one shows at a time:
//
//   Try this       what to do (one short line that names the control)
//   What changed   what just happened, plus one true fact about the topic
//                  (the fact sits on sky, because the AI wrote it)
//
// caption() -> { el,
//   setTry(text), setResult(changed, fact), hint(text),
//   setNext(label | null, onclick)   the "Next" button (same as pressing Ignite)
//   setSkip(onclick | null)          a quiet helper for a stuck kid, never a timer
// }
// The text is an aria-live region, so screen readers hear each change.

import { h } from "../lib/dom.js";
import { navIcon } from "./icons.js";

const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

export function caption() {
  const label = h("span", { class: "cap__label" }, "Try this");
  const text = h("span", {});
  const line = h("p", { class: "cap__line" }, label, text);
  const factText = h("span", {});
  const fact = h("p", { class: "cap__fact", hidden: true }, h("span", { html: navIcon("bulb", 20), "aria-hidden": "true" }), factText);
  const live = h("div", { class: "cap__text", "aria-live": "polite" }, line, fact);

  const speak = h("button", {
    class: "btn btn--icon", type: "button", "aria-label": "Read aloud", html: navIcon("speaker"), hidden: !canSpeak(),
    onclick: () => {
      window.speechSynthesis.cancel();
      const words = [text.textContent, fact.hidden ? "" : factText.textContent].filter(Boolean).join(". ");
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(words));
    },
  });
  const skip = h("button", { class: "btn btn--quiet", type: "button", hidden: true }, "Skip");
  const next = h("button", { class: "btn btn-primary btn-lg", type: "button", hidden: true });
  let onNext = null, onSkip = null;
  next.addEventListener("click", () => onNext?.());
  skip.addEventListener("click", () => onSkip?.());

  const el = h("section", { class: "cap", "aria-label": "What to try, and what changed" }, live, h("div", { class: "cap__tools" }, speak, skip, next));

  const show = (name, words, factWords = "") => {
    label.textContent = name;
    text.textContent = words;
    factText.textContent = factWords;
    fact.hidden = !factWords;
  };

  return {
    el,
    setTry: (words) => show("Try this", words),
    setResult: (changed, factWords) => show("What changed", changed, factWords),
    hint: (words) => show("Try this", words),
    setNext(text_, fn) { onNext = fn; next.textContent = text_ || ""; next.hidden = !text_; },
    setSkip(fn) { onSkip = fn; skip.hidden = !fn; },
    cleanup: () => { if (canSpeak()) window.speechSynthesis.cancel(); },
  };
}
