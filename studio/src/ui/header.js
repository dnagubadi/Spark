import { h } from "../lib/dom.js";

// "Bigger text": everything is in rem, so one attribute on <html> scales the
// whole studio. Every Bigger text control (rail, top bar fallback, Quick
// Actions) stays in sync through the data-bigger attribute.
export function isBigger() {
  return document.documentElement.dataset.big === "true";
}

export function toggleBigger() {
  const on = !isBigger();
  document.documentElement.dataset.big = String(on);
  document.querySelectorAll("[data-bigger]").forEach((b) => b.setAttribute("aria-pressed", String(on)));
  return on;
}

// A Bigger text toggle. `attrs` can add a class or trusted icon markup (html).
export function biggerTextButton(attrs = {}, ...children) {
  return h("button", {
    class: "btn", type: "button", "data-bigger": "", "aria-pressed": String(isBigger()),
    onclick: toggleBigger,
    ...attrs,
  }, ...(children.length ? children : ["Bigger text"]));
}
