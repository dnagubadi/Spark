// Ranked journeys: the best fit big, the other four still right there as
// compact rows. Every journey stays offered; the kid chooses.
import { h } from "../lib/dom.js";
import { go } from "../lib/router.js";
import { session } from "../lib/session.js";
import { journeyById, fitWord } from "../../../shared/journeys.js";
import { studioShell } from "../ui/shell.js";
import { journeyIcon } from "../ui/icons.js";
import { ctaButton } from "../ui/cta.js";

function fitBadge(fit) {
  const dots = [1, 2, 3, 4, 5].map((n) => h("span", { class: n <= fit ? "on" : "" }));
  return h("span", { class: "fit" }, fitWord(fit), h("span", { class: "fit-dots", "aria-hidden": "true" }, dots));
}

const block = (el) => (el.classList.add("cta--block"), el);

function startJourney(idea) {
  session.pickedIdea = `${idea.title}: ${idea.pitch}`;
  go(idea.built ? `/build/${idea.journey}` : `/soon/${idea.journey}`);
}

// The best fit: the one feature card on the screen.
function bestCard(idea) {
  const j = journeyById(idea.journey);
  return h("article", { class: "card card--feature card--ai idea-best", "aria-labelledby": "best-name" },
    h("div", { class: "idea-best__head" },
      h("span", { class: "pill pill--best" }, "Best fit"),
      h("span", { class: "rank-row__meta" },
        !idea.built && h("span", { class: "pill pill--soon" }, "Coming soon"),
        fitBadge(idea.fit),
      ),
    ),
    h("h2", { class: "idea-name", id: "best-name", html: `${journeyIcon(j.id, 48)}<span>${j.name}</span>` }),
    h("p", { class: "idea-title" }, idea.title),
    h("p", { class: "idea-pitch" }, idea.pitch),
    h("div", { class: "idea-art", html: journeyIcon(j.id, 140) }),
    block(ctaButton({ label: "Make this Spark", onclick: () => startJourney(idea) })),
  );
}

// The other four: compact rows, no big art, never folded away.
function row(idea) {
  const j = journeyById(idea.journey);
  return h("li", {},
    h("article", { class: "card rank-row", "aria-labelledby": `row-${j.id}` },
      h("span", { class: "rank-row__icon", html: journeyIcon(j.id, 30) }),
      h("div", { class: "rank-row__text" },
        h("h2", { class: "rank-row__name", id: `row-${j.id}` }, j.name),
        h("p", { class: "rank-row__title" }, idea.title),
        h("p", { class: "rank-row__pitch" }, idea.pitch),
        h("div", { class: "rank-row__meta" },
          fitBadge(idea.fit),
          !idea.built && h("span", { class: "pill pill--soon" }, "Coming soon"),
          h("button", { class: "btn", type: "button", onclick: () => startJourney(idea) }, "Make this one"),
        ),
      ),
    ),
  );
}

export function rankedScreen() {
  const rank = session.rank;
  if (!rank) return go("/ask");
  const [best, ...rest] = rank.ideas;
  return studioShell({
    title: `${rank.topic.charAt(0).toUpperCase()}${rank.topic.slice(1)} could become…`,
    badges: rank.source === "offline" && h("span", { class: "pill pill--mode", title: "No AI connected, using built-in ideas" }, "Offline ideas"),
    actions: [h("a", { class: "btn", href: "#/ask" }, "Try another topic")],
    mainClass: "ranked",
    main: h("div", { class: "ranked-grid" },
      bestCard(best),
      h("div", { class: "ranked-rest" },
        h("ul", { class: "rank-list", "aria-label": "Other ways to play" }, rest.map(row)),
        h("p", { class: "muted small" }, "We sorted all five ways to play by how well they fit. Pick any one."),
      ),
    ),
  });
}
