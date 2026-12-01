// The primary call to action: one per screen, the forward step in the workflow.
// On hover, keyboard focus, a touch press or Ignite it swaps to a friendly "win"
// label and a paper plane flies off and glides back.
//
//   ctaButton({ label, win, type, onclick, href, size })  -> element, plus
//     el.fire(action?)  show the win state, then act ~350ms later (Spark-Plug)
//     el.setBusy(on)    "Sparking…", no win state, plane hidden
//
// Screen readers always hear the plain label (aria-label), never the swap.

import { h } from "../lib/dom.js";
import { CONFIG } from "../config.js";
import { planeIcon } from "./icons.js";

const WIN_HOLD = 600; // keep the win state this long after a touch lifts
const ACT_DELAY = 350; // and act this long after a touch, so the kid sees it

export function ctaButton({ label, win = CONFIG.ctaWins?.[label] || label, type = "button", onclick, href, size = "lg" }) {
  const tag = href ? "a" : "button";
  const el = h(tag, {
    class: `cta cta--${size}`,
    type: href ? null : type,
    href: href || null,
    "aria-label": label,
    onclick,
  },
    h("span", { class: "cta__labels", "aria-hidden": "true" },
      h("span", { class: "cta__label" }, label),
      h("span", { class: "cta__win" }, win),
    ),
    h("span", { class: "cta__icon", "aria-hidden": "true", html: planeIcon() }),
  );

  let touched = false; // the last press came from a finger or pen
  let replaying = false; // our own delayed click is going through
  let holdTimer;

  const winNow = () => { clearTimeout(holdTimer); el.classList.add("is-winning"); };
  const winOff = (after = WIN_HOLD) => { clearTimeout(holdTimer); holdTimer = setTimeout(() => el.classList.remove("is-winning"), after); };

  el.addEventListener("pointerdown", (e) => {
    touched = e.pointerType !== "mouse";
    if (touched) winNow();
  });
  el.addEventListener("pointerup", () => touched && winOff());
  el.addEventListener("pointercancel", () => winOff(0));

  // A tap shows the win state first, then does its job a beat later. Capture
  // phase, so this runs before the button's own click handler.
  el.addEventListener("click", (e) => {
    if (replaying || !touched || el.classList.contains("is-busy")) return;
    touched = false;
    e.preventDefault();
    e.stopImmediatePropagation();
    winNow();
    setTimeout(replay, ACT_DELAY);
  }, true);

  function replay() {
    replaying = true;
    el.click(); // runs onclick, submits the form or follows the link
    replaying = false;
    winOff();
  }

  // Spark-Plug (Ignite): show the win state, then act.
  el.fire = (action) => {
    if (el.classList.contains("is-busy")) return;
    winNow();
    setTimeout(() => { if (action) { action(); winOff(); } else replay(); }, ACT_DELAY);
  };

  el.setBusy = (on) => {
    el.classList.toggle("is-busy", on);
    el.classList.remove("is-winning");
    if (tag === "button") el.disabled = on;
    el.setAttribute("aria-label", on ? "Sparking…" : label);
    el.querySelector(".cta__label").textContent = on ? "Sparking…" : label;
  };

  return el;
}
