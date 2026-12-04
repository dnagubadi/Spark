// "Try it another way": the five journeys, at the bottom of Remix. A built one
// re-drafts the same topic in that journey; an unbuilt one shows a "soon" pill.
// If the AI's best fit isn't built yet, it says so.
import { h } from "../lib/dom.js";
import { go } from "../lib/router.js";
import { session } from "../lib/session.js";
import { JOURNEYS } from "../../../shared/journeys.js";
import { journeyIcon } from "./icons.js";

export function journeySwitch(spark) {
  const items = JOURNEYS.map((j) => {
    const here = j.id === spark.journey;
    const best = spark.bestFit === j.id && !j.built;
    const inner = [
      h("span", { html: journeyIcon(j.id, 32), "aria-hidden": "true" }),
      h("b", {}, j.name),
      here && h("span", { class: "pill" }, "Now"),
      !j.built && h("span", { class: "pill pill--mode" }, "Soon"),
      best && h("span", { class: "small" }, "Best for this one, coming soon!"),
    ];
    if (here || !j.built) return h("li", { class: "switch-item is-off" }, inner);
    return h("li", { class: "switch-item" },
      h("button", {
        type: "button", class: "switch-btn",
        onclick: () => {
          session.topic = spark.topic || session.topic;
          session.pick = null;
          go(`/build/${j.id}`);
        },
      }, inner),
    );
  });
  return h("section", { class: "card journey-switch" },
    h("h2", { class: "eyebrow" }, "Try it another way"),
    h("ul", { class: "switch-list" }, items),
  );
}
