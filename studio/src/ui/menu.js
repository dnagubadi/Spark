// The Menu: the only navigation in Spark Studio, hidden until it's needed.
// Kid items first (New Spark, Play, Remix, Today's Sparks, Start over, Bigger
// text), then one labeled, folded "Grown-ups" group for everything else.
//
// It's a native <dialog>, so the browser traps focus inside it, closes it on
// Esc and gives focus back to the Menu button.
//
// The Spark-Plug never drives the menu (the joystick belongs to the Spark).

import { h } from "../lib/dom.js";
import { go, currentPath, render } from "../lib/router.js";
import { session } from "../lib/session.js";
import { navIcon } from "./icons.js";
import { isBigger, toggleBigger } from "./header.js";

// Set before going to #/sparks so the gallery opens its share-code box.
export const menuIntent = { openCodeBox: false };

// The Spark this screen is about, for the Play and Remix links.
function workingRouteId(path) {
  const m = path.match(/^\/(?:play|remix)\/([^/]+)$/);
  return m ? m[1] : "working";
}

export function openMenu(opener) {
  const path = currentPath();
  const hasSpark = Boolean(session.working);
  const id = workingRouteId(path);
  const onPlay = path.startsWith("/play/");

  const dialog = h("dialog", { class: "menu", "aria-labelledby": "menu-title" });
  const close = () => dialog.close();
  dialog.addEventListener("close", () => {
    delete document.body.dataset.modal;
    dialog.remove();
    opener?.focus?.();
  });
  // A click on the dimmed area closes it.
  dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });

  const item = ({ icon, label, href, onclick, current = false, quiet = false, pressed = null }) => {
    const attrs = {
      class: `menu__item${quiet ? " menu__item--quiet" : ""}`,
      "aria-current": current ? "page" : null,
      "aria-pressed": pressed === null ? null : String(pressed),
    };
    const kids = [h("span", { html: navIcon(icon), "aria-hidden": "true" }), h("span", {}, label)];
    const el = href
      ? h("a", { ...attrs, href, onclick: (e) => { close(); if (onclick) { e.preventDefault(); onclick(); } } }, kids)
      : h("button", { ...attrs, type: "button", onclick: () => onclick(el) }, kids);
    return h("li", {}, el);
  };

  const kid = [
    item({ icon: "spark", label: "New Spark", href: "#/ask", current: path === "/ask" }),
    hasSpark && item({ icon: "play", label: "Play", href: `#/play/${id}`, current: onPlay }),
    hasSpark && item({ icon: "pencil", label: "Remix", href: `#/remix/${id}`, current: path.startsWith("/remix/") }),
    item({ icon: "grid", label: "Today's Sparks", href: "#/sparks", current: path.startsWith("/sparks") }),
    // Start over: play this Spark again from its first beat.
    onPlay && hasSpark && item({
      icon: "back", label: "Start over",
      onclick: () => { close(); delete session.working.made; render(); },
    }),
    item({
      icon: "text", label: "Bigger text", pressed: isBigger(),
      onclick: (el) => el.setAttribute("aria-pressed", String(toggleBigger())),
    }),
  ];

  const grown = [
    item({ quiet: true, icon: "gear", label: "Station setup", href: "#/station", current: path === "/station" }),
    item({ quiet: true, icon: "hash", label: "Open a share code", href: "#/sparks", onclick: () => { menuIntent.openCodeBox = true; go("/sparks"); } }),
    item({ quiet: true, icon: "search", label: "Jump to…", onclick: () => { close(); setTimeout(async () => (await import("./quick-actions.js")).openQuickActions(opener), 60); } }),
    item({ quiet: true, icon: "book", label: "Docs", href: "/docs/" }),
    item({ quiet: true, icon: "grid", label: "Design system", href: "/docs/design.html" }),
    item({ quiet: true, icon: "share", label: "Credits", href: "/credits.txt" }),
  ];

  dialog.append(
    h("div", { class: "menu__head" },
      h("h2", { id: "menu-title" }, "Menu"),
      h("button", { class: "btn btn--icon", type: "button", "aria-label": "Close menu", html: navIcon("close"), onclick: close }),
    ),
    h("nav", { "aria-label": "Spark Studio" }, h("ul", { class: "menu__list" }, kid)),
    h("details", { class: "menu__grown" },
      h("summary", {}, "Grown-ups"),
      h("ul", { class: "menu__list" }, grown),
    ),
  );
  document.body.append(dialog);
  document.body.dataset.modal = "open"; // the Spark-Plug does nothing while it's open
  dialog.showModal();
}
