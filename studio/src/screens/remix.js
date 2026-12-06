// 4 · REMIX: make it yours. Rename things and pick from the behavior menus.
// Every "What it does" list only holds moves Spark already knows, so a remix
// can't break the Spark. (Blockly blocks come later, built on the same menus.)
//
// Order matches how a kid remixes: name it, change its look, then the deeper
// control wiring (knobs and joystick, buttons, Ignite).

import { h, toast } from "../lib/dom.js";
import { go } from "../lib/router.js";
import { session } from "../lib/session.js";
import { normalizeSpark } from "../../../shared/spark-format.js";
import {
  STANDS, KNOB_MOVES, BUTTON_MOVES, PATTERNS, STICKERS, JOYSTICK_MOVES, REVEALS, STAGES,
} from "../../../shared/change-it/menu.js";
import { SHAPE_IDS, ORIENTATION_IDS, PART_IDS, PARTS, MAX_PARTS } from "../../../shared/assets/menu.js";
import { resolveSpark, saveAndShow } from "./play.js";
import { createScene } from "../journeys/change-it/scene.js";
import { studioShell } from "../ui/shell.js";
import { accordion } from "../ui/accordion.js";
import { ctaButton } from "../ui/cta.js";
import { journeySwitch } from "../ui/journey-switch.js";
import { hearItRemixScreen } from "../journeys/hear-it/remix.js";
import { buildItRemixScreen } from "../journeys/build-it/remix.js";
import { exploreItRemixScreen } from "../journeys/explore-it/remix.js";

const say = (key) => key.replace(/-/g, " ");
const get = (obj, path) => path.reduce((o, k) => (o == null ? o : o[k]), obj);
function set(obj, path, value) {
  const last = path[path.length - 1];
  get(obj, path.slice(0, -1))[last] = value;
}

export function remixScreen({ id }) {
  const original = resolveSpark(id);
  if (!original) return go("/ask");
  if (original.journey === "hear-it") return hearItRemixScreen(original);
  if (original.journey === "build-it") return buildItRemixScreen(original);
  if (original.journey === "explore-it") return exploreItRemixScreen(original);
  if (original.journey !== "change-it") return go(`/play/${id}`);

  let spark = structuredClone(original);
  // Undo history lives in the session so it survives the redraw after an undo.
  session.remixHistory ||= [];
  const history = session.remixHistory;
  const draft = spark.draft;
  const fields = []; // { el, path, group } to refresh AI/changed marks
  let group = "name"; // which section the next fields belong to
  const groupMarks = {}; // group -> callback(changed?) for its section heading

  function mark() {
    const changedGroups = new Set();
    for (const f of fields) {
      const changed = JSON.stringify(get(spark, f.path)) !== JSON.stringify(get(draft, f.path));
      f.el.classList.toggle("is-ai", !changed);
      f.el.classList.toggle("is-changed", changed);
      if (changed) changedGroups.add(f.group);
    }
    for (const [g, show] of Object.entries(groupMarks)) show(changedGroups.has(g));
  }

  function change(path, value) {
    history.push(structuredClone(spark));
    if (history.length > 40) history.shift();
    set(spark, path, value);
    spark = normalizeSpark(spark);
    mark();
  }

  function textField(path, label, max = 18) {
    const el = h("input", { class: "input", type: "text", value: get(spark, path), maxlength: String(max), "aria-label": label });
    el.addEventListener("change", () => change(path, el.value));
    fields.push({ el, path, group });
    return el;
  }

  function selectField(path, options, label, onPicked, names = {}) {
    const el = h("select", { class: "select", "aria-label": label },
      options.map((o) => h("option", { value: o, selected: get(spark, path) === o }, names[o] || say(o))),
    );
    el.addEventListener("change", () => { change(path, el.value); onPicked?.(el.value); });
    fields.push({ el, path, group });
    return el;
  }

  function colorField(path, label) {
    const el = h("input", { class: "input input--color", type: "color", value: get(spark, path), "aria-label": label });
    el.addEventListener("change", () => change(path, el.value.toUpperCase()));
    fields.push({ el, path, group });
    return el;
  }

  function buttonValueField(i) {
    const path = ["controls", "buttons", i, "value"];
    const does = spark.controls.buttons[i].does;
    const label = `Button ${i + 1} choice`;
    if (does === "color") return colorField(path, label);
    return selectField(path, does === "pattern" ? PATTERNS : STICKERS, label);
  }

  const row = (name, ...cells) => h("tr", {}, h("td", {}, name), cells.map((c) => h("td", {}, c)));
  const table = (caption, ...rows) => h("div", { class: "table-scroll" },
    h("table", { class: "remix-table" },
      h("caption", { class: "sr-only" }, caption),
      h("thead", {}, h("tr", {}, h("th", {}, "Control"), h("th", {}, "Its name"), h("th", {}, "What it does"), h("th", {}, h("span", { class: "sr-only" }, "Choice")))),
      h("tbody", {}, rows),
    ),
  );
  // A peach dot (and hidden words) on a section you changed something in.
  const changedDot = (key) => {
    const dot = h("span", { class: "changed-dot", hidden: true }, h("span", { class: "sr-only" }, "(you changed something here)"));
    groupMarks[key] = (changed) => (dot.hidden = !changed);
    return dot;
  };
  // Its look: always open.
  const section = (key, title, ...children) =>
    h("section", { class: "card", "aria-labelledby": `remix-${key}` },
      h("h2", { class: "card__title remix-heading", id: `remix-${key}` }, title, changedDot(key)),
      children,
    );
  // The control wiring folds: knobs and joystick open, buttons and Ignite closed.
  const fold = (key, title, open, ...children) =>
    accordion({ id: `remix-${key}`, title, open, extra: changedDot(key), children });
  const c = spark.controls;

  // ---- Name (left, under the preview) ----
  group = "name";
  const nameField = textField(["title"], "Name", 32);
  nameField.id = "remix-name";
  nameField.dataset.autofocus = "";

  // ---- Its look ----
  group = "look";
  // The thing's look is its "hero" asset (shared/assets/), always assets[0] in Change It.
  const HERO = ["assets", 0];
  const heroParts = () => spark.assets[0].parts;
  const partBoxes = PART_IDS.map((part) => {
    const box = h("input", { type: "checkbox", id: `part-${part}`, checked: heroParts().some((p) => p.kind === part) });
    box.addEventListener("change", () => {
      let parts = heroParts().filter((p) => p.kind !== part);
      if (box.checked) {
        if (parts.length >= MAX_PARTS) { box.checked = false; toast(`Up to ${MAX_PARTS} parts. Untick one first.`); return; }
        // A new part goes to its usual spot for this way up.
        parts = [...parts, { kind: part, at: PARTS[part].at[spark.assets[0].orientation] }];
      }
      change([...HERO, "parts"], parts);
    });
    return h("label", { class: "part-chip", for: `part-${part}` }, box, say(part));
  });
  const partsWrap = h("div", { class: "parts", role: "group", "aria-labelledby": "parts-label" }, partBoxes);
  fields.push({ el: partsWrap, path: [...HERO, "parts"], group });

  const lookPanel = section("look", "Its look",
    h("div", { class: "look-grid" },
      h("div", { class: "field" }, h("span", { class: "label" }, "Shape"),
        selectField([...HERO, "preset"], SHAPE_IDS, "Shape", null, { custom: `${spark.assets[0].name} shape` })),
      h("div", { class: "field" }, h("span", { class: "label" }, "Way up"),
        selectField([...HERO, "orientation"], ORIENTATION_IDS, "Way up", null, { upright: "Standing up", lying: "Lying down" })),
      h("div", { class: "field" }, h("span", { class: "label" }, "Sits on"), selectField(["content", "stand"], Object.keys(STANDS), "Sits on")),
      h("div", { class: "field" }, h("span", { class: "label" }, "Background"), selectField(["content", "stage"], Object.keys(STAGES), "Background")),
      h("div", { class: "field" }, h("span", { class: "label" }, "Starting color"), colorField([...HERO, "color"], "Starting color")),
    ),
    h("span", { class: "label", id: "parts-label" }, `Parts (up to ${MAX_PARTS})`),
    partsWrap,
  );

  // ---- Knobs and joystick ----
  group = "knobs";
  const knobsPanel = fold("knobs", "Knobs and joystick", true, table("Knobs and joystick",
    row("Joystick", textField(["controls", "joystick", "label"], "Joystick name", 22), selectField(["controls", "joystick", "does"], Object.keys(JOYSTICK_MOVES), "Joystick does"), ""),
    c.knobs.map((_, i) => row(`Knob ${i + 1}`,
      textField(["controls", "knobs", i, "label"], `Knob ${i + 1} name`),
      selectField(["controls", "knobs", i, "does"], Object.keys(KNOB_MOVES), `Knob ${i + 1} does`),
      "",
    )),
  ));

  // ---- Buttons ----
  group = "buttons";
  const valueCells = c.buttons.map((_, i) => h("div", {}, buttonValueField(i)));
  const buttonsPanel = fold("buttons", "Buttons", false, table("Buttons",
    c.buttons.map((_, i) => row(`Button ${i + 1}`,
      textField(["controls", "buttons", i, "label"], `Button ${i + 1} name`, 16),
      selectField(["controls", "buttons", i, "does"], Object.keys(BUTTON_MOVES), `Button ${i + 1} does`, () => {
        // A new kind of button needs a matching choice (a color, pattern or sticker).
        group = "buttons";
        const fresh = buttonValueField(i);
        valueCells[i].replaceChildren(fresh);
        mark();
      }),
      valueCells[i],
    )),
  ));

  // ---- Ignite ----
  group = "ignite";
  const ignitePanel = fold("ignite", "Ignite", false, table("Ignite",
    row("Ignite", textField(["controls", "ignite", "label"], "Ignite name", 14), selectField(["controls", "ignite", "does"], Object.keys(REVEALS), "Ignite does"), ""),
  ));

  // Live preview of the recipe.
  const previewBox = h("div", { class: "stage-canvas", role: "img", "aria-label": "Preview of your Spark" });
  const preview = h("div", { class: "stage" }, previewBox);
  const previewState = () => {
    const moves = {};
    spark.controls.knobs.forEach((k) => (moves[k.does] = k.start / 100));
    return {
      asset: spark.assets[0], stand: spark.content.stand,
      stageColor: STAGES[spark.content.stage], color: spark.assets[0].color,
      moves, pattern: null, stickers: [], spin: performance.now() / 1500, tilt: 0, reveal: null, revealDone: null,
    };
  };

  const finish = (save) => {
    spark = normalizeSpark({ ...spark, title: nameField.value || spark.title });
    session.working = spark;
    if (save) saveAndShow(spark);
    else go("/play/working");
  };

  const undo = h("button", {
    class: "btn", type: "button",
    onclick: () => {
      if (!history.length) return toast("Nothing to undo yet.");
      spark = history.pop();
      session.working = spark;
      go(`/remix/working`); // redraw the form from the restored copy
    },
  }, "Undo");

  const el = studioShell({
    rail: "compact",
    title: "Make it yours",
    actions: [
      undo,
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
        preview,
        h("div", { class: "field" }, h("label", { for: "remix-name" }, "Name"), nameField),
      ),
      h("div", { class: "remix-panels" },
        lookPanel,
        knobsPanel,
        buttonsPanel,
        ignitePanel,
        h("p", { class: "muted small" }, "Every \"What it does\" list only holds moves Spark already knows, so a remix can't break the Spark."),
        journeySwitch(spark),
      ),
    ],
  });

  // Keep edits if the kid leaves and comes back.
  session.working = spark;
  const keep = setInterval(() => (session.working = spark), 500);
  mark();
  let scene = null;
  requestAnimationFrame(() => (scene = createScene(previewBox, previewState)));
  return { el, cleanup: () => { clearInterval(keep); scene?.remove(); } };
}
