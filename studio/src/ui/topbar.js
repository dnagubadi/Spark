// The top bar over every screen: page title and pills on the left, then the
// "Jump to…" slot and the screen's actions on the right, primary last.
//
//   topbar({ title, badges, actions })
//   title:   text for the screen's h1 (Play, Remix, Ranked, Today's Sparks).
//            Leave it out when the screen has its own big h1 (Ask, Soon…).
//   badges:  pills after the title (journey, "Offline draft")
//   actions: buttons, in workflow order, the primary one last

import { h } from "../lib/dom.js";
import { CONFIG } from "../config.js";
import { logo } from "./icons.js";
import { biggerTextButton } from "./header.js";

// Filled in by Quick Actions (step 7) with the "Jump to…" button.
export const topbarSlots = { jump: () => null };

export function topbar({ title, badges = [], actions = [] } = {}) {
  // With the rail switched off, the few links it carried come back up here.
  const fallback = !CONFIG.showRail && [
    h("a", { class: "btn", href: "#/ask" }, "New Spark"),
    h("a", { class: "btn", href: "#/sparks" }, "Today's Sparks"),
    biggerTextButton(),
  ];

  return h("header", { class: "topbar" },
    h("div", { class: "topbar__title" },
      !CONFIG.showRail && h("a", { class: "topbar__logo", href: "#/ask", "aria-label": "Spark Studio, start a new Spark", html: logo(36) }),
      title && h("h1", { class: "topbar__h1" }, title),
      badges,
    ),
    h("div", { class: "topbar__actions" },
      topbarSlots.jump(),
      fallback,
      actions,
    ),
  );
}
