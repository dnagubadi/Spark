// Every screen sits in the same frame: the left rail, then a sticky top bar
// over <main>. The desert wallpaper is on <body> behind all of it.
//
//   studioShell({ title, badges, actions, main, mainClass, rail, busy, screenClass })
//   main:      the screen's content (a node or a list of nodes)
//   mainClass: layout class for <main> ("ask", "ranked", "center"…)
//   rail:      "full" (default) or "compact" (Play, Remix, Sorting, Build)
//   busy:      true while Spark is thinking; the rail mostly switches off

import { h } from "../lib/dom.js";
import { CONFIG } from "../config.js";
import { rail as buildRail, tabbar } from "./rail.js";
import { topbar } from "./topbar.js";

export function studioShell({ title, badges, actions, main, mainClass = "", rail = "full", busy = false, screenClass = "" } = {}) {
  return h("div", { class: `screen shell shell--${rail}${screenClass ? ` ${screenClass}` : ""}` },
    CONFIG.showRail && buildRail({ mode: rail, busy }),
    h("div", { class: "shell__body" },
      topbar({ title, badges, actions }),
      h("main", { id: "main", class: mainClass, "aria-busy": busy ? "true" : null }, main),
    ),
    CONFIG.showRail && tabbar({ busy }),
  );
}
