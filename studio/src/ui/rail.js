// The left rail: every way around Spark Studio in one predictable place,
// grouped and labeled (Make, Journeys, My Spark, Share, Station).
//
// It's rebuilt with every screen and reads everything from `session`, so it
// never keeps state of its own: after the next-explorer reset it simply comes
// back in its starting shape.
//
//   rail({ mode: "full" | "compact", busy })
//   full:    15rem, icons with full labels and group headings
//   compact: 6rem, icon on top of a one-word label (Play, Remix, Sorting)
//   busy:    while Spark is thinking, everything but New Spark and Bigger text
//            is aria-disabled ("only one thing changes at a time")
//
// The Spark-Plug never drives the rail (the joystick belongs to the boards).
// It's touch, mouse and Tab only.

import { h } from "../lib/dom.js";
import { go, currentPath } from "../lib/router.js";
import { session } from "../lib/session.js";
import { getSpark } from "../lib/store.js";
import { JOURNEYS } from "../../../shared/journeys.js";
import { journeyIcon, navIcon, logo } from "./icons.js";
import { biggerTextButton } from "./header.js";
import { CONFIG } from "../config.js";

// Set before going to #/sparks so the gallery opens its share-code box.
export const railIntent = { openCodeBox: false };

const SHORT = { "change-it": "Change", "hear-it": "Hear", "catch-it": "Catch", "explore-it": "Explore", "build-it": "Build" };

// The Spark this screen is about, for the My Spark links.
function workingRouteId(path) {
  const m = path.match(/^\/(?:play|remix)\/([^/]+)$/);
  return m ? m[1] : "working";
}

function item({ icon, label, short, href = "#", onclick, current = false, extra = false, soon = false, keep = false, quiet = false, busy }) {
  const disabled = busy && !keep;
  return h("li", { class: extra ? "rail__extra" : null },
    h("a", {
      class: `rail__item${soon ? " rail__item--soon" : ""}${quiet ? " rail__item--quiet" : ""}`,
      href,
      "aria-current": current ? "page" : null,
      "aria-disabled": disabled ? "true" : null,
      onclick: (e) => {
        if (disabled) return e.preventDefault();
        if (onclick) { e.preventDefault(); onclick(); }
      },
    },
      h("span", { class: "rail__icon", html: icon }),
      h("span", { class: "rail__label" }, label, soon && h("span", { class: "pill pill--soon" }, "soon")),
      h("span", { class: "rail__short", "aria-hidden": "true" }, short),
    ),
  );
}

function group(id, title, items) {
  return h("section", { class: "rail__group", "aria-labelledby": `rail-${id}` },
    h("h2", { class: "rail__heading", id: `rail-${id}` }, title),
    h("ul", { class: "rail__list" }, items),
  );
}

// Phones and small tablets (under 720px): the rail becomes a bottom tab bar
// with the five most-used places. More opens Quick Actions for the rest.
// Play and Remix stay in place but switch off when there's no Spark yet.
export function tabbar({ busy = false } = {}) {
  const path = currentPath();
  const working = session.working;
  const sparkId = workingRouteId(path);
  const tab = ({ icon, label, href, current, off, onclick }) => {
    const disabled = off || (busy && label !== "New");
    return h("li", {},
      h("a", {
        class: "tabbar__item", href,
        "aria-current": current ? "page" : null,
        "aria-disabled": disabled ? "true" : null,
        onclick: (e) => {
          if (disabled) return e.preventDefault();
          if (onclick) { e.preventDefault(); onclick(); }
        },
      }, h("span", { class: "rail__icon", html: navIcon(icon) }), h("span", {}, label)),
    );
  };
  return h("nav", { class: "tabbar", "aria-label": "Studio" },
    h("ul", {},
      tab({ icon: "spark", label: "New", href: "#/ask", current: path === "/ask" }),
      tab({ icon: "play", label: "Play", href: `#/play/${sparkId}`, current: path.startsWith("/play/"), off: !working }),
      tab({ icon: "pencil", label: "Remix", href: `#/remix/${sparkId}`, current: path.startsWith("/remix/"), off: !working }),
      tab({ icon: "grid", label: "Sparks", href: "#/sparks", current: path.startsWith("/sparks") }),
      CONFIG.quickActions !== false && tab({
        icon: "more", label: "More", href: "#",
        onclick: async () => { const { openQuickActions } = await import("./quick-actions.js"); openQuickActions(); },
      }),
    ),
  );
}

export function rail({ mode = "full", busy = false } = {}) {
  const path = currentPath();
  const working = session.working;
  const sparkId = workingRouteId(path);
  const thisJourney = working?.journey || session.lockedJourney || (path.match(/^\/(?:soon|build)\/([^/]+)/) || [])[1];
  const opts = { busy };

  const make = [
    item({ ...opts, keep: true, icon: navIcon("spark"), label: "New Spark", short: "New", href: "#/ask", current: path === "/ask" }),
    session.topic && item({
      ...opts, icon: navIcon("refresh"), label: "Try another topic", short: "Another", href: "#/ask",
      onclick: () => { session.topic = ""; go("/ask"); },
    }),
  ];

  const journeys = JOURNEYS.map((j) => item({
    ...opts,
    icon: journeyIcon(j.id, 22),
    label: j.name,
    short: SHORT[j.id] || j.name,
    soon: !j.built,
    // In the compact rail only the journey you're in stays listed.
    extra: j.id !== thisJourney,
    current: path === `/soon/${j.id}`,
    href: j.built ? "#/ask" : `#/soon/${j.id}`,
    onclick: j.built ? () => { session.lockedJourney = j.id; go("/ask"); } : null,
  }));

  const mySpark = working && [
    item({ ...opts, icon: navIcon("play"), label: "Play", short: "Play", href: `#/play/${sparkId}`, current: path.startsWith("/play/") }),
    item({ ...opts, icon: navIcon("pencil"), label: "Remix", short: "Remix", href: `#/remix/${sparkId}`, current: path.startsWith("/remix/") }),
    item({
      ...opts, icon: navIcon("share"), label: "Take it home", short: "Home", href: "#/sparks",
      onclick: async () => {
        // Saved already? Show its share card. If not, save first (same as Save).
        if (getSpark(working.id)) return go(`/sparks/${working.id}`);
        const { saveAndShow } = await import("../screens/play.js");
        saveAndShow(working);
      },
    }),
  ];

  const share = [
    item({ ...opts, icon: navIcon("grid"), label: "Today's Sparks", short: "Sparks", href: "#/sparks", current: path.startsWith("/sparks") }),
    item({
      ...opts, icon: navIcon("hash"), label: "Open a share code", short: "Code", href: "#/sparks",
      onclick: () => { railIntent.openCodeBox = true; go("/sparks"); },
    }),
  ];

  const bigger = biggerTextButton({ class: "rail__item" },
    h("span", { class: "rail__icon", html: navIcon("text") }),
    h("span", { class: "rail__label" }, "Bigger text"),
    h("span", { class: "rail__short", "aria-hidden": "true" }, "Bigger"),
  );
  bigger.setAttribute("aria-label", "Bigger text");

  return h("nav", { class: `rail rail--${mode}`, "aria-label": "Studio" },
    h("a", { class: "rail__brand", href: "#/ask", "aria-label": "Spark Studio, start a new Spark", html: `${logo(40)}<span class="rail__brand-name">Spark Studio</span>` }),
    h("div", { class: "rail__groups" },
      group("make", "Make", make),
      group("journeys", "Journeys", journeys),
      mySpark && group("my-spark", "My Spark", mySpark),
      group("share", "Share", share),
    ),
    h("section", { class: "rail__group rail__group--station", "aria-labelledby": "rail-station" },
      h("h2", { class: "rail__heading", id: "rail-station" }, "Station"),
      h("ul", { class: "rail__list" },
        h("li", {}, bigger),
        item({ ...opts, icon: navIcon("gear"), quiet: true, label: "Station setup", short: "Station", href: "#/station", current: path === "/station" }),
      ),
    ),
  );
}
