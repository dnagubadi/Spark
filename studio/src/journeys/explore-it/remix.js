// Explore It: the Remix screen. Rename knobs, buttons and landmarks, swap them for other
// menu items, pick the biome, explorer and Ignite show, or roll a new world.
// Every list only holds coded menu items, so a remix can't break the Spark.
import { h, toast } from "../../lib/dom.js";
import { go } from "../../lib/router.js";
import { session } from "../../lib/session.js";
import { normalizeSpark } from "../../../../shared/spark-format.js";
import { BIOMES, EXPLORERS, KNOB_MOVES, FEATURES, LANDMARKS, REVEALS } from "../../../../shared/explore-it/menu.js";
import { freshSeed } from "../../../../shared/explore-it/seed.js";
import { seedFor } from "../../../../shared/explore-it/normalize.js";
import { saveAndShow } from "../../screens/play.js";
import { studioShell } from "../../ui/shell.js";
import { ctaButton } from "../../ui/cta.js";
import { journeySwitch } from "../../ui/journey-switch.js";

const say = (key) => key.replace(/-/g, " ");
const get = (obj, path) => path.reduce((o, k) => (o == null ? o : o[k]), obj);
function set(obj, path, value) {
  get(obj, path.slice(0, -1))[path[path.length - 1]] = value;
}

export function exploreItRemixScreen(original) {
  let spark = structuredClone(original);
  const draft = spark.draft;
  const fields = [];

  function mark() {
    for (const f of fields) {
      const changed = JSON.stringify(get(spark, f.path)) !== JSON.stringify(get(draft, f.path));
      f.el.classList.toggle("is-ai", !changed);
      f.el.classList.toggle("is-changed", changed);
    }
  }
  function change(path, value, redraw = false) {
    set(spark, path, value);
    spark = normalizeSpark(spark);
    session.working = spark;
    mark();
    if (redraw) go("/remix/working");
  }
  function textField(path, label, max = 18) {
    const el = h("input", { class: "input", type: "text", value: get(spark, path), maxlength: String(max), "aria-label": label });
    el.addEventListener("change", () => change(path, el.value));
    if (path[0] !== "steps") fields.push({ el, path });
    return el;
  }
  function selectField(path, options, label, show = say, redraw = false) {
    const el = h("select", { class: "select", "aria-label": label },
      options.map((o) => h("option", { value: String(o), selected: String(get(spark, path)) === String(o) }, show(o))));
    el.addEventListener("change", () => change(path, el.value, redraw));
    if (path[0] !== "steps") fields.push({ el, path });
    return el;
  }
  const row = (name, ...cells) => h("tr", {}, h("td", {}, name), cells.map((c) => h("td", {}, c)));
  const table = (caption, head, rows) => h("div", { class: "table-scroll" },
    h("table", { class: "remix-table" }, h("caption", { class: "sr-only" }, caption),
      h("thead", {}, h("tr", {}, head.map((t) => h("th", {}, t)))), h("tbody", {}, rows)));

  const nameField = textField(["title"], "Name", 32);
  nameField.id = "remix-name";

  const worldPanel = h("section", { class: "card" }, h("h2", { class: "card__title" }, "The world"),
    h("div", { class: "look-grid" },
      h("div", { class: "field" }, h("span", { class: "label" }, "Kind of world"), selectField(["content", "biome"], Object.keys(BIOMES), "Kind of world", (k) => `${k}: ${BIOMES[k]}`)),
      h("div", { class: "field" }, h("span", { class: "label" }, "Explorer"), selectField(["content", "explorer"], Object.keys(EXPLORERS), "Explorer", (k) => `${k}: ${EXPLORERS[k]}`)),
      h("div", { class: "field" }, h("span", { class: "label" }, "Ignite name"), textField(["controls", "ignite", "label"], "Ignite name", 14)),
      h("div", { class: "field" }, h("span", { class: "label" }, "Ignite show"), selectField(["controls", "ignite", "does"], Object.keys(REVEALS), "Ignite show", (k) => `${k}: ${REVEALS[k]}`)),
    ),
    h("div", { class: "btn-row" },
      h("button", { type: "button", class: "btn", onclick: () => {
        spark.made = { ...(spark.made || {}), seed: freshSeed() };
        spark = normalizeSpark(spark);
        session.working = spark;
        toast("A new world! Same knobs, a new shape.");
      } }, "New world"),
      h("button", { type: "button", class: "btn", onclick: () => {
        spark.made = { seed: seedFor(spark), knobs: spark.controls.knobs.map((k) => k.start), features: {}, visited: [], stars: 0 };
        spark = normalizeSpark(spark);
        session.working = spark;
        toast("Back to the AI's first world.");
      } }, "Start from the AI's world"),
    ),
  );

  const knobsTable = table("Knobs", ["Knob", "Its name", "What it changes", "Low / high"], spark.controls.knobs.map((_, i) => row(
    `Knob ${i + 1}`,
    textField(["controls", "knobs", i, "label"], `Knob ${i + 1} name`),
    selectField(["controls", "knobs", i, "does"], Object.keys(KNOB_MOVES), `Knob ${i + 1} move`, (k) => `${k}: ${KNOB_MOVES[k]}`, true),
    h("div", { class: "btn-row" }, textField(["controls", "knobs", i, "low"], `Knob ${i + 1} low word`, 14), textField(["controls", "knobs", i, "high"], `Knob ${i + 1} high word`, 14)),
  )));
  const buttonsTable = table("Buttons", ["Button", "Its name", "What it adds"], spark.controls.buttons.map((_, i) => row(
    `Button ${i + 1}`,
    textField(["controls", "buttons", i, "label"], `Button ${i + 1} name`, 16),
    selectField(["controls", "buttons", i, "does"], Object.keys(FEATURES), `Button ${i + 1} adds`, (k) => `${k}: ${FEATURES[k]}`, true),
  )));
  const placesPanel = spark.steps ? h("section", { class: "card" }, h("h2", { class: "card__title" }, "Places to visit"),
    table("Places", ["Place", "Its name", "What it is", "Its fact"], spark.steps.walk.landmarks.map((_, i) => row(
      `Place ${i + 1}`,
      textField(["steps", "walk", "landmarks", i, "label"], `Place ${i + 1} name`, 24),
      selectField(["steps", "walk", "landmarks", i, "does"], Object.keys(LANDMARKS), `Place ${i + 1} kind`, (k) => `${k}: ${LANDMARKS[k]}`),
      textField(["steps", "walk", "landmarks", i, "text"], `Place ${i + 1} fact`, 160),
    )))) : null;

  const finish = (save) => {
    spark = normalizeSpark({ ...spark, title: nameField.value || spark.title });
    session.working = spark;
    if (save) saveAndShow(spark);
    else go("/play/working");
  };

  const el = studioShell({
    rail: "compact",
    title: "Make it yours",
    actions: [
      h("button", { class: "btn", type: "button", onclick: () => finish(false) }, "Play it"),
      ctaButton({ label: "Save to today's gallery", onclick: () => finish(true) }),
    ],
    mainClass: "remix",
    main: [
      h("div", { class: "remix-preview" },
        h("div", { class: "legend" },
          h("span", {}, h("i", { class: "legend__ai" }), "AI drafted this"),
          h("span", {}, h("i", { class: "legend__changed" }), "You changed this"),
        ),
        h("div", { class: "field" }, h("label", { for: "remix-name" }, "Name"), nameField),
      ),
      h("div", { class: "remix-panels" },
        worldPanel,
        h("section", { class: "card" }, h("h2", { class: "card__title" }, "Knobs"), knobsTable),
        h("section", { class: "card" }, h("h2", { class: "card__title" }, "Buttons"), h("p", { class: "muted small" }, "Each button adds something to your map in step 1."), buttonsTable),
        placesPanel,
        h("p", { class: "muted small" }, "Every list only holds things Spark already knows, so a remix can't break the Spark."),
        journeySwitch(spark),
      ),
    ],
  });
  session.working = spark;
  mark();
  return { el, cleanup: () => {} };
}
