// A side-by-side look at type options (fonts and hierarchy). Not linked from
// the Menu; open #/type. Nothing here changes the Studio's own styles.
import { h } from "../lib/dom.js";
import { studioShell } from "../ui/shell.js";

const OPTIONS = [
  {
    id: "now", name: "Now", note: "Bricolage Grotesque + Atkinson. Seven sizes, three extra-bold heading levels, small uppercase labels.",
  },
  {
    id: "a", name: "A: same fonts, clearer hierarchy", note: "Four sizes. Only the page title is extra bold. Labels are plain bold words, not small capitals.",
  },
  {
    id: "b", name: "B: rounder headings", note: "Fredoka for headings, Atkinson for reading. Same four sizes as A.",
  },
];

function specimen(o) {
  const label = (text) => h("p", { class: "ty-label" }, text);
  return h("section", { class: `ty-col ty-${o.id}`, "aria-label": o.name },
    h("header", { class: "ty-head" }, h("strong", {}, o.name), h("span", {}, o.note)),

    h("div", { class: "ty-frame" },
      h("p", { class: "ty-title" }, "What are you curious about?"),
      h("div", { class: "ty-input" }, "sharks, pizza, the Moon…"),
      h("div", { class: "ty-chips" }, ["volcanoes", "sea turtles", "football"].map((t) => h("span", { class: "ty-chip" }, t))),
    ),

    h("div", { class: "ty-frame ty-frame--left" },
      h("p", { class: "ty-heading" }, "Sharks"),
      h("div", { class: "ty-chips ty-chips--left" },
        h("span", { class: "ty-chip is-on" }, "1 Make it"), h("span", { class: "ty-chip" }, "2 Move it"), h("span", { class: "ty-chip" }, "3 Show it")),
      label("Try this"),
      h("p", { class: "ty-lead" }, "Turn the first knob to make your shark long."),
      label("Did you know?"),
      h("p", { class: "ty-body" }, "A whale shark can grow as long as a school bus, but it only eats tiny sea animals."),
      h("div", { class: "ty-btns" }, h("span", { class: "ty-btn" }, "Next"), h("span", { class: "ty-small" }, "Short · In the middle · Long")),
    ),

    h("div", { class: "ty-frame ty-frame--left" },
      h("p", { class: "ty-sub" }, "You made it!"),
      label("Today's Sparks"),
      h("p", { class: "ty-card-title" }, "Sharks that glow"),
      h("p", { class: "ty-small" }, "Change It · made 2 minutes ago"),
    ),
  );
}

export async function typePreviewScreen() {
  await Promise.all([
    import("@fontsource/fredoka/500.css"),
    import("@fontsource/fredoka/600.css"),
  ]);
  return studioShell({
    title: "Type options",
    mainClass: "ty",
    main: [
      h("p", { class: "lead ty-intro" }, "The same three pieces of the Studio in each option, shown a little smaller than real size so they fit side by side."),
      h("div", { class: "ty-grid" }, OPTIONS.map(specimen)),
    ],
  });
}
