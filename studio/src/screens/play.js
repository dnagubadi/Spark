// 3 · PLAY: play the Spark on screen or with the Spark-Plug.
import { h } from "../lib/dom.js";
import { go } from "../lib/router.js";
import { session } from "../lib/session.js";
import { getSpark } from "../lib/store.js";
export { saveAndShow } from "../lib/save.js";
import { journeyById } from "../../../shared/journeys.js";
import { BOARDS } from "../journeys/index.js";
import { studioShell } from "../ui/shell.js";
import { journeyIcon } from "../ui/icons.js";
import { sparkPicture } from "../ui/topic-picture.js";

// Find the Spark a route means: "working" is the one in progress, anything else
// is an id in Today's Sparks.
export function resolveSpark(id) {
  if (id === "working") return session.working;
  const saved = getSpark(id);
  if (saved) session.working = saved;
  return saved;
}

export function playScreen({ id }) {
  const spark = resolveSpark(id);
  if (!spark) return go("/ask");
  const board = BOARDS[spark.journey];
  if (!board) return go("/ask");
  const j = journeyById(spark.journey);
  session.remixHistory = [];

  // The top bar carries only what says "this is your Spark": the topic picture,
  // its title and its journey. Save and "Change it" are on the finish card; Remix
  // and Start over are in the Menu.
  const shell = (main) => studioShell({
    screenClass: "screen--play",
    title: spark.title,
    picture: sparkPicture(spark),
    badges: [h("span", { class: "pill pill--journey", html: `${journeyIcon(j.id, 20)}<span>${j.name}</span>` })],
    mainClass: "play",
    main,
  });
  return board(spark, { shell });
}
