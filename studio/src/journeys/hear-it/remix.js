// Hear It: the Remix screen. Rename pads and pedals, pick their sounds and effects
// from the menu, change the tempo and scale, and reorder the pedals: the knob order
// is the pedal chain, so swapping two pedals changes the sound (the Sound Lab lesson).
import { h, toast } from "../../lib/dom.js";
import { go } from "../../lib/router.js";
import { session } from "../../lib/session.js";
import { normalizeSpark } from "../../../../shared/spark-format.js";
import { SOUNDS, SCALES, EFFECTS, REVEALS, VISUALS, STAGES, TEMPO } from "../../../../shared/hear-it/menu.js";
import { saveAndShow } from "../../screens/play.js";
import { studioShell } from "../../ui/shell.js";
import { ctaButton } from "../../ui/cta.js";
import { journeySwitch } from "../../ui/journey-switch.js";
import { VOICES, VOICE_IDS } from "../../../../shared/hear-it/voices.js";
import { PAD_COLORS, PAD_GLYPHS } from "./scene.js";

const say = (key) => key.replace(/-/g, " ");
const get = (obj, path) => path.reduce((o, k) => (o == null ? o : o[k]), obj);
function set(obj, path, value) {
  get(obj, path.slice(0, -1))[path[path.length - 1]] = value;
}

export function hearItRemixScreen(original) {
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
  function change(path, value) {
    set(spark, path, value);
    spark = normalizeSpark(spark);
    session.working = spark;
    mark();
  }
  function textField(path, label, max = 18) {
    const el = h("input", { class: "input", type: "text", value: get(spark, path), maxlength: String(max), "aria-label": label });
    el.addEventListener("change", () => change(path, el.value));
    fields.push({ el, path });
    return el;
  }
  function selectField(path, options, label, show = say) {
    const el = h("select", { class: "select", "aria-label": label },
      options.map((o) => h("option", { value: String(o), selected: String(get(spark, path)) === String(o) }, show(o))));
    el.addEventListener("change", () => change(path, typeof get(spark, path) === "number" ? Number(el.value) : el.value));
    fields.push({ el, path });
    return el;
  }
  const row = (name, ...cells) => h("tr", {}, h("td", {}, name), cells.map((c) => h("td", {}, c)));
  const table = (caption, head, rows) => h("div", { class: "table-scroll" },
    h("table", { class: "remix-table" }, h("caption", { class: "sr-only" }, caption),
      h("thead", {}, h("tr", {}, head.map((t) => h("th", {}, t)))), h("tbody", {}, rows)));

  const nameField = textField(["title"], "Name", 32);
  nameField.id = "remix-name";

  const notes = [0, 1, 2, 3, 4, 5, 6, 7];
  const padsTable = table("Pads", ["Pad", "Its name", "Sound", "Note"], spark.controls.buttons.map((_, i) => row(
    h("span", { style: { color: PAD_COLORS[i] } }, `${PAD_GLYPHS[i]} Pad ${i + 1}`),
    textField(["controls", "buttons", i, "label"], `Pad ${i + 1} name`, 16),
    selectField(["controls", "buttons", i, "does"], Object.keys(SOUNDS), `Pad ${i + 1} sound`),
    selectField(["controls", "buttons", i, "value"], notes, `Pad ${i + 1} note`, (n) => `Note ${n + 1}`),
  )));

  // Move a pedal left or right in the chain (and its knob with it).
  function movePedal(i, dir) {
    const j = i + dir;
    if (j < 0 || j > 2) return;
    const knobs = [...spark.controls.knobs];
    [knobs[i], knobs[j]] = [knobs[j], knobs[i]];
    spark.controls.knobs = knobs;
    if (spark.made?.knobs) {
      const v = [...spark.made.knobs];
      [v[i], v[j]] = [v[j], v[i]];
      spark.made.knobs = v;
    }
    spark = normalizeSpark(spark);
    session.working = spark;
    toast(`Swapped pedals ${i + 1} and ${j + 1}. Same pedals, new order: listen!`);
    go("/remix/working");
  }
  const pedalsTable = table("Pedals, in chain order", ["Pedal", "Its name", "Effect", "Low / high", "Order"], spark.controls.knobs.map((_, i) => row(
    `Pedal ${i + 1}`,
    textField(["controls", "knobs", i, "label"], `Pedal ${i + 1} name`),
    selectField(["controls", "knobs", i, "does"], Object.keys(EFFECTS), `Pedal ${i + 1} effect`),
    h("div", { class: "btn-row" }, textField(["controls", "knobs", i, "low"], `Pedal ${i + 1} low word`, 14), textField(["controls", "knobs", i, "high"], `Pedal ${i + 1} high word`, 14)),
    h("div", { class: "btn-row" },
      h("button", { type: "button", class: "btn btn--small", disabled: i === 0, onclick: () => movePedal(i, -1) }, "← Move left"),
      h("button", { type: "button", class: "btn btn--small", disabled: i === 2, onclick: () => movePedal(i, 1) }, "Move right →")),
  )));

  const tempos = [];
  for (let t = TEMPO.min; t <= TEMPO.max; t += 10) tempos.push(t);
  if (!tempos.includes(spark.content.tempo)) tempos.push(spark.content.tempo);
  tempos.sort((a, b) => a - b);

  // The topic sound and picture. A new voice can move pads around, so redraw the screen.
  const voiceField = selectField(["content", "voice"], [...VOICE_IDS, "none"], "Topic sound", (v) => (v === "none" ? "none" : VOICES[v].says));
  voiceField.addEventListener("change", () => go("/remix/working"));
  const artField = textField(["content", "art"], "Topic picture", 40);
  artField.value = say(String(spark.content.art || ""));
  artField.addEventListener("change", () => go("/remix/working"));

  const songPanel = h("section", { class: "card" }, h("h2", { class: "card__title" }, "The song"),
    h("div", { class: "look-grid" },
      h("div", { class: "field" }, h("span", { class: "label" }, "Topic sound (the voice pad)"), voiceField),
      h("div", { class: "field" }, h("span", { class: "label" }, "Topic picture (type a word)"), artField),
      h("div", { class: "field" }, h("span", { class: "label" }, "Speed (beats a minute)"), selectField(["content", "tempo"], tempos, "Speed", String)),
      h("div", { class: "field" }, h("span", { class: "label" }, "Mood (scale)"), selectField(["content", "scale"], Object.keys(SCALES), "Mood", (k) => `${k}: ${SCALES[k].says}`)),
      h("div", { class: "field" }, h("span", { class: "label" }, "Picture of the sound"), selectField(["content", "visual"], Object.keys(VISUALS), "Picture")),
      h("div", { class: "field" }, h("span", { class: "label" }, "Background"), selectField(["content", "stage"], Object.keys(STAGES), "Background")),
      h("div", { class: "field" }, h("span", { class: "label" }, "Ignite name"), textField(["controls", "ignite", "label"], "Ignite name", 14)),
      h("div", { class: "field" }, h("span", { class: "label" }, "Ignite show"), selectField(["controls", "ignite", "does"], Object.keys(REVEALS), "Ignite show")),
    ),
    h("button", { type: "button", class: "btn", onclick: () => {
      spark.made = { ...(spark.made || {}), lanes: spark.content.lanes.map((l) => [...l]) };
      spark = normalizeSpark(spark);
      session.working = spark;
      toast("Your lanes are back to the AI's starter beat.");
    } }, "Clear my lanes"),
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
        h("section", { class: "card" }, h("h2", { class: "card__title" }, "Pads"), padsTable),
        h("section", { class: "card" }, h("h2", { class: "card__title" }, "Pedals"), h("p", { class: "muted small" }, "Sound goes through Pedal 1, then 2, then 3. Swap two and listen!"), pedalsTable),
        songPanel,
        h("p", { class: "muted small" }, "Every list only holds sounds and effects Spark already knows, so a remix can't break the Spark."),
        journeySwitch(spark),
      ),
    ],
  });
  session.working = spark;
  mark();
  return { el, cleanup: () => {} };
}
