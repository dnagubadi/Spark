// The AI scores the topic for all five journeys, then we decide where to go.
import { h } from "../lib/dom.js";
import { go, currentPath } from "../lib/router.js";
import { session } from "../lib/session.js";
import { rankTopic, classifyTopic } from "../lib/api.js";
import { CONFIG } from "../config.js";
import { studioShell } from "../ui/shell.js";

export function loadingView(title, lead) {
  return studioShell({
    rail: "compact",
    busy: true,
    mainClass: "center",
    // Only one thing on screen while Spark thinks.
    main: h("div", { class: "card message-card" },
      h("div", { class: "building-dots", "aria-hidden": "true" }, h("span"), h("span"), h("span")),
      h("h1", {}, title),
      lead && h("p", { class: "lead" }, lead),
    ),
  });
}

// Every pick is logged on this station, so the topic -> journey data can be
// exported later (into Supabase) as Spark's categorization data.
function logPick(pick) {
  try {
    const log = JSON.parse(localStorage.getItem("spark.topicLog") || "[]");
    log.push({ topic: pick.topic, journey: pick.journey, route: pick.route, source: pick.source, at: new Date().toISOString() });
    localStorage.setItem("spark.topicLog", JSON.stringify(log.slice(-500)));
  } catch {
    // storage blocked: skip the log
  }
}

export function sortingScreen() {
  if (!session.topic) return go("/ask");
  const here = currentPath();
  const view = loadingView(`Thinking about ${session.topic}…`);

  if (CONFIG.autoPickJourney && !session.lockedJourney) {
    (async () => {
      let pick;
      try {
        pick = await classifyTopic(session.topic);
      } catch (err) {
        console.error(err);
        pick = null;
      }
      if (currentPath() !== here) return;
      session.pick = pick;
      if (!pick || !pick.ok) return go("/try-another");
      logPick(pick);
      // Let the kid see that Spark "decided" for a moment.
      const title = view.querySelector?.("h1");
      if (title) title.textContent = pick.hook;
      setTimeout(() => {
        if (currentPath() === here) go(`/build/${pick.route}`);
      }, 600);
    })();
    return view;
  }

  (async () => {
    let rank;
    try {
      rank = await rankTopic(session.topic);
    } catch (err) {
      console.error(err);
      rank = null;
    }
    if (currentPath() !== here) return; // the kid moved on
    session.rank = rank;
    if (!rank || !rank.ok) return go("/try-another");
    if (session.lockedJourney) return go(`/build/${session.lockedJourney}`);
    go("/ranked");
  })();
  return view;
}
