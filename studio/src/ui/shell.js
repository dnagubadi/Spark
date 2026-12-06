// Every screen sits in the same frame: one top bar over <main>. There is no
// rail and no tab bar: navigation is hidden until needed, behind the Menu button
// (ui/menu.js). The drifting orange and blue background is on <body>.
//
//   studioShell({ title, picture, badges, actions, main, mainClass, busy, screenClass, bg })
//   title:     text for the screen's h1 in the top bar (Play, Remix, Today's Sparks).
//              Leave it out when the screen has its own big h1 (Ask, Making…).
//   picture:   the topic picture shown before the title (a node)
//   badges:    pills after the title (the journey)
//   actions:   the screen's own buttons, before the Menu button
//   mainClass: layout class for <main> ("ask", "center", "play"…)
//   busy:      true while Spark is thinking
//   bg:        "home" (Ask: moving shapes plus floating swatches), "lively" (Making, overview) or "calm" (default: work screens)

import { h, motionOK } from "../lib/dom.js";
import { logo, navIcon } from "./icons.js";
import { openMenu } from "./menu.js";

// Home background swatches: [shape, color, x%, y%, size px, depth, seconds, tilt from, tilt to, mid?]
// Kept to the outer edges so no bright color sits behind the question.
const SWATCHES = [
  ["", "var(--orange)", 4, 16, 92, 14, 9, -12, 8],
  ["is-dot", "var(--blue)", 11, 62, 64, -20, 11, 0, 0],
  ["is-dome", "var(--orange)", 2, 82, 120, 10, 13, -8, 6],
  ["is-ring", "var(--navy)", 7, 42, 44, 26, 8, 0, 40, 1],
  ["", "var(--sky)", 20, 88, 56, -12, 10, 10, -14, 1],
  ["", "var(--blue)", 90, 14, 84, -16, 12, 14, -6],
  ["is-dot", "var(--yellow)", 95, 31, 44, 22, 8, 0, 0, 1],
  ["is-dome", "var(--blue)", 88, 70, 128, 12, 14, 172, 186],
  ["", "var(--peach)", 78, 86, 68, -18, 10, -16, 10, 1],
  ["is-ring", "var(--orange)", 91, 52, 48, 28, 9, 0, -40],
  ["is-dot", "var(--yellow)", 30, 6, 30, 18, 7, 0, 0, 1],
  ["", "var(--yellow)", 66, 4, 36, -22, 9, 20, -10, 1],
];

function swatchLayer() {
  let layer = document.querySelector(".bg-swatches");
  if (layer) return layer;
  layer = h("div", { class: "bg-swatches", "aria-hidden": "true" },
    SWATCHES.map(([shape, c, x, y, s, d, t, r0, r1, mid], n) => h("i", {
      class: `${shape}${mid ? " is-mid" : ""}`,
      style: `--c:${c};--x:${x}%;--y:${y}%;--s:${s}px;--d:${d};--t:${t}s;--r0:${r0}deg;--r1:${r1}deg;--w:${n * 60}ms`,
    })));
  document.body.append(layer);
  window.addEventListener("pointermove", (e) => {
    if (document.body.dataset.bg !== "home" || !motionOK()) return;
    layer.style.setProperty("--px", (e.clientX / window.innerWidth - 0.5).toFixed(3));
    layer.style.setProperty("--py", (e.clientY / window.innerHeight - 0.5).toFixed(3));
  }, { passive: true });
  return layer;
}

export function studioShell({ title, picture, badges = [], actions = [], main, mainClass = "", busy = false, screenClass = "", bg = "calm" } = {}) {
  document.body.dataset.bg = bg;
  if (bg === "home") swatchLayer();
  const menuBtn = h("button", {
    class: "btn menu-btn", type: "button", "aria-haspopup": "dialog",
    onclick: () => openMenu(menuBtn),
  }, h("span", { html: navIcon("menu") }), "Menu");

  return h("div", { class: `screen shell${screenClass ? ` ${screenClass}` : ""}` },
    h("header", { class: `topbar${title ? " topbar--titled" : ""}` },
      h("a", { class: "topbar__brand", href: "#/ask", "aria-label": "Spark Studio, new Spark" },
        h("span", { html: logo(36) }),
        h("span", { class: "topbar__brand-name", "aria-hidden": "true" }, "Spark Studio"),
      ),
      h("div", { class: "topbar__title" },
        title && picture,
        title && h("h1", { class: "topbar__h1" }, title),
        badges,
      ),
      h("div", { class: "topbar__actions" }, actions, menuBtn),
    ),
    h("main", { id: "main", class: mainClass, "aria-busy": busy ? "true" : null }, main),
  );
}
