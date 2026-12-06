// 1 · ASK: one question, one box, one button, six ideas. Type a topic or tap an
// idea, then Spark it (or press Ignite). The journey is picked for you.
//
// A topic that was too tricky (or not kid-safe) comes back here with a gentle
// nudge and the same ideas; there is no separate "try another" screen.
import { h } from "../lib/dom.js";
import { go } from "../lib/router.js";
import { session } from "../lib/session.js";
import { onPlug } from "../lib/plug.js";
import { CONFIG } from "../config.js";
import { cleanTopic } from "../../../shared/rank.js";
import { studioShell } from "../ui/shell.js";
import { ctaButton } from "../ui/cta.js";
import { pictureForWords } from "../ui/topic-picture.js";

const PLACEHOLDER = "sharks, pizza, the Moon…";

export function askScreen() {
  // A tricky topic swaps in a second set of ideas, once.
  const tricky = session.tricky;
  session.tricky = false;
  const ideas = tricky ? CONFIG.tryAnotherIdeas : CONFIG.ideas;
  // The box always starts empty, so a new topic is never typed onto the old one.
  session.topic = "";

  const note = h("p", { class: `ask-note${tricky ? " is-error" : ""}`, role: "status" }, tricky ? "Hmm, that one's tricky. Try one of these!" : "");
  const input = h("input", {
    id: "topic", class: "ask-input", type: "text", autocomplete: "off", maxlength: "60",
    placeholder: PLACEHOLDER, "aria-labelledby": "ask-title", enterkeyhint: "go",
  });

  function submit(topic) {
    const t = cleanTopic(topic ?? input.value);
    if (!t) {
      note.textContent = "Type something you like, or tap an idea.";
      note.classList.add("is-error");
      input.focus();
      return;
    }
    session.topic = t;
    sparkIt.setBusy(true);
    go("/build");
  }

  const sparkIt = ctaButton({ label: "Spark it", type: "submit", size: "kid" });
  const form = h("form", { class: "ask-form", onsubmit: (e) => { e.preventDefault(); submit(); } },
    h("div", { class: "ask-row" }, input, sparkIt),
    note,
  );

  // An idea is its picture and a word or two. Tapping one starts the Spark.
  const chips = ideas.map((idea) =>
    h("button", { class: "chip", type: "button", onclick: () => submit(idea) }, pictureForWords(idea), idea));

  // Spark-Plug: Knob 1 moves through the ideas, Ignite sparks it.
  let pick = -1;
  const off = onPlug((e) => {
    if (e.type === "ignite") {
      const topic = pick >= 0 && !input.value.trim() ? ideas[pick] : undefined;
      sparkIt.fire(() => submit(topic));
    }
    const step = e.type === "nudge" && e.index === 0 ? Math.sign(e.delta) : 0;
    const abs = e.type === "knob" && e.index === 0 ? Math.min(ideas.length - 1, Math.floor((e.value / 101) * ideas.length)) : null;
    if (step || abs !== null) {
      pick = abs ?? (pick + step + ideas.length) % ideas.length;
      chips.forEach((c, i) => c.classList.toggle("is-highlight", i === pick));
      input.value = "";
      input.placeholder = ideas[pick];
    }
  });

  // Walk up and type: a letter typed while nothing is focused lands in the box.
  // (The box isn't focused for you, so the skip link stays the first Tab stop.)
  const typeAnywhere = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1 || !/[a-z]/i.test(e.key)) return;
    const at = document.activeElement;
    if (at && at !== document.body && at.tagName !== "H1") return;
    if (document.body.dataset.modal === "open") return;
    input.focus(); // the key press then types into the box as usual
  };
  window.addEventListener("keydown", typeAnywhere, true);

  const el = studioShell({
    bg: "lively",
    mainClass: "ask",
    main: [
      h("h1", { id: "ask-title" }, "What are you ", h("span", { class: "hl" }, "curious"), " about?"),
      form,
      h("ul", { class: "chip-row", "aria-label": "Ideas" }, chips.map((c) => h("li", {}, c))),
    ],
  });
  return { el, cleanup: () => { off(); window.removeEventListener("keydown", typeAnywhere, true); }, submitButton: sparkIt };
}
