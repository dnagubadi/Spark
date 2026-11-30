// 3 · PLAY: play the Spark on screen or with the Spark-Plug.
import { h, toast } from "../lib/dom.js";
import { go } from "../lib/router.js";
import { session } from "../lib/session.js";
import { getSpark, saveSpark } from "../lib/store.js";
import { journeyById } from "../../../shared/journeys.js";
import { BOARDS } from "../journeys/index.js";
import { studioShell } from "../ui/shell.js";
import { journeyIcon } from "../ui/icons.js";
import { ctaButton } from "../ui/cta.js";

// Find the Spark a route means: "working" is the one in progress, anything else
// is an id in Today's Sparks.
export function resolveSpark(id) {
  if (id === "working") return session.working;
  const saved = getSpark(id);
  if (saved) session.working = saved;
  return saved;
}

export function saveAndShow(spark) {
  const { spark: saved, ok } = saveSpark(spark);
  session.working = saved;
  if (!ok) toast("This browser couldn't save it. Ask a grown-up to check storage.");
  go(`/sparks/${saved.id}`);
}

export function playScreen({ id }) {
  const spark = resolveSpark(id);
  if (!spark) return go("/ask");
  const board = BOARDS[spark.journey];
  if (!board) return go(`/soon/${spark.journey}`);
  const j = journeyById(spark.journey);
  session.remixHistory = [];

  // The board lays out its own columns; the shell gives it the rail and top bar.
  const shell = (main) => studioShell({
    rail: "compact",
    screenClass: "screen--play",
    title: spark.title,
    badges: [
      h("span", { class: "pill pill--journey", html: `${journeyIcon(j.id, 20)}<span>${j.name}</span>` }),
      spark.source === "offline" && h("span", { class: "pill pill--mode", title: "Drafted without AI, from Spark's built-in starters" }, "Offline draft"),
    ],
    actions: [
      h("a", { class: "btn", href: "#/ask" }, "Start over"),
      h("a", { class: "btn", href: `#/remix/${id}` }, "Remix"),
      ctaButton({ label: "Save", onclick: () => saveAndShow(spark) }),
    ],
    mainClass: "play",
    main,
  });
  return board(spark, { shell });
}
