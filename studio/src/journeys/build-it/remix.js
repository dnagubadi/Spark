// Build It: the Remix screen. Rename the thing and its parts, rewrite what each part
// does, swap a part for another coded part, pick the test and the background, or
// clear the build. Every list only holds coded menu items, so a remix can't break the Spark.
import { h, toast } from "../../lib/dom.js";
import { go } from "../../lib/router.js";
import { session } from "../../lib/session.js";
import { normalizeSpark } from "../../../../shared/spark-format.js";
import { ACTIONS, ACTION_JOBS, STAGES } from "../../../../shared/build-it/menu.js";
import { PARTS as ASSET_PARTS } from "../../../../shared/assets/menu.js";
import { saveAndShow } from "../../screens/play.js";
import { studioShell } from "../../ui/shell.js";
import { ctaButton } from "../../ui/cta.js";
import { journeySwitch } from "../../ui/journey-switch.js";
import { jobName } from "./parts-panel.js";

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
      const changed = draft ? JSON.stringify(get(spark, f.path)) !== JSON.stringify(get(draft, f.path)) : false;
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
    el.addEventListener("change", () => change(path, el.value, redraw));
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
  const action = spark.content.action;

  // One card per part: name, job and look on one row, then what it does and what goes wrong without it.
  const field = (label, input, wide = false) => h("label", { class: `field${wide ? " part-edit__wide" : ""}` }, h("span", { class: "label" }, label), input);
  const partCards = spark.content.parts.map((p, i) => h("div", { class: "part-edit" },
    h("h3", { class: "part-edit__title" }, `Part ${i + 1}`),
    field("Its name", textField(["content", "parts", i, "label"], `Part ${i + 1} name`, 20)),
    i === 0 ? field("Its job", h("span", { class: "part-edit__fixed" }, jobName("hold", action)))
      : field("Its job", selectField(["content", "parts", i, "job"], ACTION_JOBS[action], `Part ${i + 1} job`, (j) => jobName(j, action), true)),
    i === 0 ? field("Looks like", h("span", { class: "part-edit__fixed" }, `Your ${spark.content.thing}`))
      : field("Looks like", selectField(["content", "parts", i, "kind"], Object.keys(ASSET_PARTS), `Part ${i + 1} looks like`, say, true)),
    field("What it does", textField(["content", "parts", i, "does"], `What part ${i + 1} does`, 160), true),
    i === 0 ? null : field("Without it…", textField(["content", "parts", i, "without"], `Without part ${i + 1}`, 120), true),
  ));

  const knobsTable = table("Knobs", ["Knob", "Its name", "Low / high"], spark.controls.knobs.map((k, i) => row(
    `Knob ${i + 1}`,
    textField(["controls", "knobs", i, "label"], `Knob ${i + 1} name`),
    h("div", { class: "btn-row" }, textField(["controls", "knobs", i, "low"], `Knob ${i + 1} low word`, 14), textField(["controls", "knobs", i, "high"], `Knob ${i + 1} high word`, 14)),
  )));

  const look = h("section", { class: "card" }, h("h2", { class: "card__title" }, "The test and the look"),
    h("div", { class: "look-grid" },
      h("div", { class: "field" }, h("span", { class: "label" }, "The test"), selectField(["content", "action"], Object.keys(ACTIONS), "The test", (k) => `${say(k)}: ${ACTIONS[k].split(" (")[0]}`, true)),
      h("div", { class: "field" }, h("span", { class: "label" }, "Background"), selectField(["content", "stage"], Object.keys(STAGES), "Background")),
      h("div", { class: "field" }, h("span", { class: "label" }, "Ignite name"), textField(["controls", "ignite", "label"], "Ignite name", 14)),
      h("div", { class: "field" }, h("span", { class: "label" }, "Main color"), colorField(["assets", 0, "color"], "Main color")),
      h("div", { class: "field" }, h("span", { class: "label" }, "Parts color"), colorField(["assets", 0, "accent"], "Parts color")),
    ),
    h("button", { type: "button", class: "btn", onclick: () => {
      spark.made = {};
      spark = normalizeSpark(spark);
      session.working = spark;
      toast("Your build is cleared. Build it again!");
    } }, "Clear my build"),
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
        h("section", { class: "card" }, h("h2", { class: "card__title" }, "The parts"),
          h("p", { class: "muted small" }, "Each part has one job. In step 3 you find out what happens without it."), h("div", { class: "part-edits" }, partCards)),
        h("section", { class: "card" }, h("h2", { class: "card__title" }, "Knobs"), knobsTable),
        look,
        h("p", { class: "muted small" }, "Every list only holds things Spark already knows, so a remix can't break the Spark."),
        journeySwitch(spark),
      ),
    ],
  });
  session.working = spark;
  mark();
  return { el, cleanup: () => {} };
}
