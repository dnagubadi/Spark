// 2 · BUILD (AI): one "Making" screen that turns into the journey overview.
//
//   1. Pick a way to play: the journey is auto-picked from the topic
//      (/api/classify), unless one was chosen in Quick Actions.
//   2. Draft the Spark: the AI fills in looks and words and picks behaviors
//      from the journey's coded menu (/api/draft).
//   3. Overview: the topic picture, the Spark's title, its journey in one short
//      line, and its three chapters. "Let's go" (or Ignite) starts it.
//
// The topic picture is on screen from the first second (it's matched from the
// typed words, no AI needed), and the three chapter cards flip from "?" to the
// real chapters when the journey is picked, so the wait has a middle.
//
// A topic that doesn't fit goes back to Ask with a gentle nudge. If the AI
// fails, a starter Spark is offered instead: never a dead end.
import { h } from "../lib/dom.js";
import { go, currentPath } from "../lib/router.js";
import { session } from "../lib/session.js";
import { onPlug } from "../lib/plug.js";
import { classifyTopic, draftSpark } from "../lib/api.js";
import { JOURNEYS, journeyById } from "../../../shared/journeys.js";
import { createSpark } from "../../../shared/spark-format.js";
import { offlineDraft } from "../../../shared/offline.js";
import { studioShell } from "../ui/shell.js";
import { ctaButton } from "../ui/cta.js";
import { journeyIcon, friendlyFace } from "../ui/icons.js";
import { pictureForWords, sparkPicture } from "../ui/topic-picture.js";

const DRAFT_TIMEOUT = 30000;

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

const chapterCards = (j) => h("ol", { class: "chapcards", "aria-label": j ? "The three parts of your Spark" : null, "aria-hidden": j ? null : "true" },
  [0, 1, 2].map((i) => h("li", { class: `card chapcard${j ? "" : " is-unknown"}` },
    h("span", { class: "chapcard__num", "aria-hidden": "true" }, j ? String(i + 1) : "?"),
    h("span", { class: "chapcard__name" }, j ? j.steps[i] : " "),
  )));

export function buildScreen({ journey } = {}) {
  const topic = session.topic;
  if (!topic) return go("/ask");
  const here = currentPath();
  const stillHere = () => currentPath() === here;
  let offPlug = null;

  const pic = h("div", { class: "making__pic" }, pictureForWords(topic) || h("span", { html: friendlyFace() }));
  const title = h("h1", {}, `Making a Spark about ${topic}…`);
  const meta = h("div", { class: "making__meta" });
  const cards = h("div", { style: { width: "100%" } }, chapterCards(null));
  const phase = h("p", { class: "making__phase", role: "status" }, "Picking a way to play…");
  const actions = h("div", { class: "btn-row" });
  const box = h("div", { class: "making is-waiting" }, pic, title, meta, cards, phase, actions);

  const backToAsk = () => { session.tricky = true; go("/ask"); };

  // The journey overview: what this Spark is, in one look. No timer; the kid starts it.
  function overview(spark) {
    const j = journeyById(spark.journey);
    box.classList.remove("is-waiting");
    pic.replaceChildren(sparkPicture(spark, { decorative: false }));
    title.textContent = spark.title;
    document.title = `${spark.title} · Spark Studio`;
    meta.replaceChildren(
      h("span", { class: "pill pill--journey", html: `${journeyIcon(j.id, 20)}<span>${j.name}</span>` }),
      h("span", { class: "lead" }, j.kid),
      spark.source === "ai"
        ? h("span", { class: "pill pill--ai" }, "AI drafted this")
        : h("span", { class: "pill pill--starter" }, "Starter Spark"),
    );
    cards.replaceChildren(chapterCards(j));
    phase.textContent = "Ready!";
    const start = () => go("/play/working");
    const letsGo = ctaButton({ label: "Let's go", win: "Here we go!", size: "kid", onclick: start });
    actions.replaceChildren(letsGo);
    offPlug = onPlug((e) => { if (e.type === "ignite") letsGo.fire(start); });
    letsGo.focus();
  }

  // The AI didn't answer: offer a starter for the same topic, or another topic.
  function napping(j) {
    box.classList.remove("is-waiting");
    title.textContent = "Spark's AI is taking a nap.";
    phase.textContent = "Here's a starter Spark instead!";
    const play = () => {
      session.working = createSpark({ topic, journey: j.id, body: offlineDraft(j.id, topic), source: "offline", bestFit: session.pick?.journey });
      go("/play/working");
    };
    actions.replaceChildren(
      h("button", { class: "btn btn-lg", type: "button", onclick: backToAsk }, "Try another topic"),
      ctaButton({ label: "Play it", win: "Here we go!", onclick: play }),
    );
    title.focus?.();
  }

  (async () => {
    // 1. Which journey? A locked one (Quick Actions), the route's, or the AI's pick.
    let id = journey || session.lockedJourney;
    if (!id) {
      let pick = null;
      try { pick = await classifyTopic(topic); } catch (err) { console.error(err); }
      if (!stillHere()) return;
      session.pick = pick;
      if (!pick || !pick.ok) return backToAsk();
      logPick(pick);
      id = pick.route;
    }
    // An unbuilt journey never shows: the first built one stands in.
    const j = journeyById(id)?.built ? journeyById(id) : JOURNEYS.find((x) => x.built);
    cards.replaceChildren(chapterCards(j));
    meta.replaceChildren(h("span", { class: "pill pill--journey", html: `${journeyIcon(j.id, 20)}<span>${j.name}</span>` }));
    phase.textContent = "Drawing your Spark…";

    // 2. Draft it (30 seconds at most).
    try {
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("draft timed out")), DRAFT_TIMEOUT));
      const { body, source } = await Promise.race([draftSpark({ topic, journey: j.id, idea: session.pick?.hook }), timeout]);
      if (!stillHere()) return;
      session.working = createSpark({ topic, journey: j.id, body, source, bestFit: session.pick?.journey });
      overview(session.working);
    } catch (err) {
      console.error(err);
      if (stillHere()) napping(j);
    }
  })();

  const el = studioShell({ bg: "lively", busy: true, mainClass: "center", main: box });
  return { el, cleanup: () => offPlug?.() };
}
