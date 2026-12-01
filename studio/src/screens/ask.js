// 1 · ASK: type a topic or tap an idea, then Spark it (or press Ignite).
import { h } from "../lib/dom.js";
import { go } from "../lib/router.js";
import { session } from "../lib/session.js";
import { onPlug } from "../lib/plug.js";
import { CONFIG } from "../config.js";
import { JOURNEYS } from "../../../shared/journeys.js";
import { cleanTopic } from "../../../shared/rank.js";
import { studioShell } from "../ui/shell.js";
import { journeyIcon } from "../ui/icons.js";
import { accordion } from "../ui/accordion.js";
import { ctaButton } from "../ui/cta.js";

export function askScreen({ ideas = CONFIG.ideas, heading = "What are you curious about?", lead = null, art = null } = {}) {
  const note = h("p", { class: "ask-note", role: "status" });
  const input = h("input", {
    id: "topic", class: "ask-input", type: "text", autocomplete: "off", maxlength: "60",
    placeholder: "like pottery, sharks or a water bottle", value: session.topic, "data-autofocus": true,
  });

  function submit(topic) {
    const t = cleanTopic(topic ?? input.value);
    if (!t) {
      note.textContent = "Type something you like first, or tap an idea.";
      note.classList.add("is-error");
      input.focus();
      return;
    }
    session.topic = t;
    sparkIt.setBusy(true);
    go("/sorting");
  }

  const sparkIt = ctaButton({ label: "Spark it", type: "submit", size: "xl" });

  // The Ask card is the screen: the topic field, Spark it, and the note right under the field.
  const form = h("form", { class: "card card--feature ask-card", onsubmit: (e) => { e.preventDefault(); submit(); } },
    h("label", { for: "topic" }, "Type anything. A thing, an animal, a hobby, a place."),
    h("div", { class: "ask-row" }, input, sparkIt),
    note,
  );

  const chips = ideas.map((idea) => h("button", { class: "chip", type: "button", onclick: () => submit(idea) }, idea));

  const journeyChips = JOURNEYS.map((j) => {
    const btn = h("button", {
      class: "btn journey-chip", type: "button", "aria-pressed": String(session.lockedJourney === j.id),
      html: `${journeyIcon(j.id)}<span>${j.name}</span>`,
      onclick: () => {
        session.lockedJourney = session.lockedJourney === j.id ? null : j.id;
        journeyChips.forEach((b) => b.setAttribute("aria-pressed", String(b === btn && session.lockedJourney === j.id)));
      },
    });
    return btn;
  });

  // Spark-Plug: Knob 1 scrolls the ideas, Ignite sparks it.
  let pick = -1;
  const off = onPlug((e) => {
    // Ignite shows the Spark it win state first, then sparks it.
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

  // Secondary: folded away, but one tap opens them. Opens by itself when a
  // journey is already picked.
  const journeysBlock = accordion({
    id: "ask-journeys",
    title: "Already know what you want to make?",
    open: Boolean(session.lockedJourney),
    children: [
      h("p", { class: "muted small" }, "Pick one first. It's optional."),
      h("div", { class: "journey-chips", role: "group", "aria-label": "Pick a journey first" }, journeyChips),
    ],
  });
  journeysBlock.classList.add("ask-more");

  // Opens by itself when a Spark-Plug (any gamepad) is plugged in.
  const plugBlock = accordion({
    id: "ask-plug",
    title: "Using a Spark-Plug?",
    open: [...(navigator.getGamepads?.() || [])].some(Boolean),
    children: h("div", { class: "plug-hint" },
      h("span", { class: "dome", "aria-hidden": "true" }),
      h("span", { html: "Turn <b>Knob 1</b> to scroll the ideas, then press <b>Ignite</b> to Spark it." }),
    ),
  });
  plugBlock.classList.add("ask-more");
  const onPad = () => (plugBlock.open = true);
  window.addEventListener("gamepadconnected", onPad);

  const el = studioShell({
    mainClass: "ask",
    main: [
      art,
      h("h1", {}, heading),
      lead && h("p", { class: "lead" }, lead),
      form,
      h("div", { class: "ask-section" },
        h("span", {}, "Or tap an idea:"),
        h("div", { class: "chip-row" }, chips),
      ),
      journeysBlock,
      plugBlock,
    ],
  });
  return { el, cleanup: () => { off(); window.removeEventListener("gamepadconnected", onPad); }, submitButton: sparkIt };
}
