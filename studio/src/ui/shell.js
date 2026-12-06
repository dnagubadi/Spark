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
//   bg:        "lively" (Ask, Making, overview) or "calm" (default: work screens)

import { h } from "../lib/dom.js";
import { logo, navIcon } from "./icons.js";
import { openMenu } from "./menu.js";

export function studioShell({ title, picture, badges = [], actions = [], main, mainClass = "", busy = false, screenClass = "", bg = "calm" } = {}) {
  document.body.dataset.bg = bg;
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
