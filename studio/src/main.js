// Spark Studio: boot, routes, the expo idle reset and the Spark-Plug.
import "@fontsource/bricolage-grotesque/600.css";
import "@fontsource/bricolage-grotesque/800.css";
import "@fontsource/atkinson-hyperlegible-next/400.css";
import "@fontsource/atkinson-hyperlegible-next/700.css";
import "./styles/tokens.css";
import "./styles/app.css";

import { route, go, startRouter } from "./lib/router.js";
import { session } from "./lib/session.js";
import { startPlug } from "./lib/plug.js";
import { armAudio } from "./lib/sfx.js";
import { startIdle } from "./lib/idle.js";
import { nextExplorer } from "./lib/handoff.js";
import { askScreen } from "./screens/ask.js";
import { buildScreen } from "./screens/build.js";
import { playScreen } from "./screens/play.js";
import { remixScreen } from "./screens/remix.js";
import { galleryScreen } from "./screens/gallery.js";
import { openScreen, codeScreen } from "./screens/open.js";
import { stationScreen } from "./screens/station.js";
import { startQuickActions } from "./ui/quick-actions.js";

route("/ask", () => askScreen());
route("/build", buildScreen);            // Making, then the journey overview
route("/build/:journey", buildScreen);   // the same, with the journey already chosen
// Old screens that are gone (the journey is auto-picked now). Old links still land somewhere good.
route("/sorting", () => go("/build"));
route("/ranked", () => go("/ask"));
route("/soon/:journey", () => go("/ask"));
route("/try-another", () => { session.tricky = true; go("/ask"); });
route("/play/:id", playScreen);
route("/remix/:id", remixScreen);
route("/sparks", () => galleryScreen());
route("/sparks/:id", galleryScreen);
route("/open/:packed", openScreen);
route("/code/:code", codeScreen);
route("/type", async () => (await import("./screens/type-preview.js")).typePreviewScreen()); // type options, side by side
route("/station", stationScreen); // grown-ups only: unlocks AI on the expo station

startQuickActions();
startPlug();
armAudio();
startIdle(nextExplorer);
startRouter();
