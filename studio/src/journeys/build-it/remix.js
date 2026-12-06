// Build It: the Remix screen. Rename things, pieces and knobs, swap them for other
// menu items, pick colors and the Ignite show, or clear the machine.
// Every list only holds coded menu items, so a remix can't break the Spark.
import { h, toast } from "../../lib/dom.js";
import { go } from "../../lib/router.js";
import { session } from "../../lib/session.js";
import { normalizeSpark } from "../../../../shared/spark-format.js";
import { THINGS, PIECES, KNOB_MOVES, REVEALS, STAGES } from "../../../../shared/build-it/menu.js";
import { saveAndShow } from "../../screens/play.js";
import { studioShell } from "../../ui/shell.js";
import { ctaButton } from "../../ui/cta.js";
import { journeySwitch } from "../../ui/journey-switch.js";
import { PIECE_COLORS } from "./draw.js";

const say = (key) => key.replace(/-/g, " ");
const get = (obj, path) => path.reduce((o, k) => (o == null ? o : o[k]), obj);
function set(obj, path, value) {
  get(obj, path.slice(0, -1))[path[path.length - 1]] = value;
}

export function buildItRemixScreen(original) {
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
    fields.push({ el, path });
    return el;
  }
  function selectField(path, options, label, show = say, redraw = false) {
    const el = h("select", { class: "select", "aria-label": label },
      options.map((o) => h("option", { value: String(o), selected: String(get(spark, path)) === String(o) }, show(o))));
    el.addEventListener("change", () => change(path, typeof get(spark, path) === "number" ? Number(el.value) : el.value, redraw));
    fields.push({ el, path });
    return el;
  }
  function colorField(path, label) {
    const el = h("input", { class: "color-input", type: "color", value: get(spark, path), "aria-label": label });
    el.addEventListener("change", () => change(path, el.value));
    fields.push({ el, path });
    return el;
  }
  const row = (name, ...cells) => h("tr", {}, h("td", {}, name), cells.map((c) => h("td", {}, c)));
  const table = (caption, head, rows) => h("div", { class: "table-scroll" },
    h("table", { class: "remix-table" }, h("caption", { class: "sr-only" }, caption),
      h("thead", {}, h("tr", {}, head.map((t) => h("th", {}, t)))), h("tbody", {}, rows)));

  const nameField = textField(["title"], "Name", 32);
  nameField.id = "remix-name";

  const thingsTable = table("Things to drop", ["Button", "Its name", "What it is", "Color"], spark.controls.buttons.map((b, i) => row(
    `Button ${i + 1}`,
    textField(["controls", "buttons", i, "label"], `Thing ${i + 1} name`, 16),
    i === 0 ? h("span", {}, `Your ${spark.content.thing}`) : selectField(["controls", "buttons", i, "does"], Object.keys(THINGS).filter((t) => t !== "topic"), `Thing ${i + 1}`),
    colorField(["controls", "buttons", i, "value"], `Thing ${i + 1} color`),
  )));
  const toolsTable = table("Toolbox pieces", ["Piece", "Its name", "What it does"], spark.content.toolbox.map((t, i) => row(
    h("span", { style: { color: PIECE_COLORS[t.does] } }, `■ Piece ${i + 1}`),
    textField(["content", "toolbox", i, "label"], `Piece ${i + 1} name`, 14),
    selectField(["content", "toolbox", i, "does"], Object.keys(PIECES), `Piece ${i + 1}`, (k) => `${say(k)}: ${PIECES[k]}`, true),
  )));
  const knobsTable = table("Knobs", ["Knob", "Its name", "What it changes", "Low / high"], spark.controls.knobs.map((_, i) => row(
    `Knob ${i + 1}`,
    textField(["controls", "knobs", i, "label"], `Knob ${i + 1} name`),
    selectField(["controls", "knobs", i, "does"], Object.keys(KNOB_MOVES), `Knob ${i + 1} move`, (k) => `${k}: ${KNOB_MOVES[k]}`, true),
    h("div", { class: "btn-row" }, textField(["controls", "knobs", i, "low"], `Knob ${i + 1} low word`, 14), textField(["controls", "knobs", i, "high"], `Knob ${i + 1} high word`, 14)),
  )));

  const lookPanel = h("section", { class: "card" }, h("h2", { class: "card__title" }, "The machine"),
    h("div", { class: "look-grid" },
      h("div", { class: "field" }, h("span", { class: "label" }, "Goal name"), textField(["content", "goalLabel"], "Goal name", 14)),
      h("div", { class: "field" }, h("span", { class: "label" }, "Background"), selectField(["content", "stage"], Object.keys(STAGES), "Background")),
      h("div", { class: "field" }, h("span", { class: "label" }, "Ignite name"), textField(["controls", "ignite", "label"], "Ignite name", 14)),
      h("div", { class: "field" }, h("span", { class: "label" }, "Ignite show"), selectField(["controls", "ignite", "does"], Object.keys(REVEALS), "Ignite show", (k) => `${say(k)}: ${REVEALS[k]}`)),
    ),
    h("button", { type: "button", class: "btn", onclick: () => {
      spark.made = { ...(spark.made || {}), build: [] };
      spark = normalizeSpark(spark);
      session.working = spark;
      toast("Your machine is cleared. Build a new one!");
    } }, "Clear my machine"),
  );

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
        h("section", { class: "card" }, h("h2", { class: "card__title" }, "Things to drop"), thingsTable),
        h("section", { class: "card" }, h("h2", { class: "card__title" }, "Toolbox"), h("p", { class: "muted small" }, "These are the pieces you build with in steps 2 and 3."), toolsTable),
        h("section", { class: "card" }, h("h2", { class: "card__title" }, "Knobs"), knobsTable),
        lookPanel,
        h("p", { class: "muted small" }, "Every list only holds things Spark already knows, so a remix can't break the Spark."),
        journeySwitch(spark),
      ),
    ],
  });
  session.working = spark;
  mark();
  return { el, cleanup: () => {} };
}
