// Quick Actions (⌘K / Ctrl+K, or the "Jump to…" button in the top bar).
// Mostly for grown-ups: teachers, playtesters, the station host. Kids still
// have the big Ask field, which stays exactly where it is.
//
// Everything listed comes from data Studio already has (session, Today's
// Sparks, CONFIG.ideas, the five journeys). Nothing new is stored.
//
// Pure parts (tested in tests/quick-actions.test.js):
//   buildActions(ctx, run)        -> the action list for this moment
//   filterActions(actions, query) -> matches, best first
//   quickResults(actions, query, make) -> what the modal shows, including the
//                                   "Open code …" row and the "Spark it: …" fallback
// Browser parts: openQuickActions(), closeQuickActions(), startQuickActions().

import { h } from "../lib/dom.js";
import { go } from "../lib/router.js";
import { session } from "../lib/session.js";
import { listSparks, getSpark } from "../lib/store.js";
import { nextExplorer } from "../lib/handoff.js";
import { CONFIG } from "../config.js";
import { JOURNEYS, journeyById } from "../../../shared/journeys.js";
import { cleanTopic } from "../../../shared/rank.js";
import { journeyIcon, navIcon } from "./icons.js";
import { isBigger, toggleBigger } from "./header.js";

// A share code looks like COMET-CLAY-42.
export const CODE_RE = /^[A-Z]+-[A-Z]+-\d+$/i;

const GROUP_ORDER = ["Actions", "Spark it", "Journeys", "Today's Sparks", "Share code", "Station"];

// ---------------------------------------------------------------- pure parts

// ctx: { topic, working: { id, journey, saved } | null, ideas, journeys, sparks, bigger }
// run: the handlers the buttons already use (go, save, nextExplorer, …)
export function buildActions(ctx, run) {
  const w = ctx.working;
  const wid = w ? (w.saved ? w.id : "working") : null;
  const actions = [
    { group: "Actions", label: "New Spark", icon: "spark", keywords: "start ask", run: () => run.go("/ask") },
    ctx.topic && { group: "Actions", label: "Try another topic", icon: "refresh", run: run.tryAnother },
    w && { group: "Actions", label: "Save this Spark", icon: "share", keywords: "keep", run: run.save },
    w && ["change-it", "hear-it", "build-it", "explore-it"].includes(w.journey) && { group: "Actions", label: "Remix this Spark", icon: "pencil", keywords: "edit change", run: () => run.go(`/remix/${wid}`) },
    w && { group: "Actions", label: "Play this Spark", icon: "play", run: () => run.go(`/play/${wid}`) },
    w && { group: "Actions", label: "Take it home", icon: "share", keywords: "share qr code", run: run.takeHome },
    { group: "Actions", label: "All done, next explorer", icon: "refresh", keywords: "reset finish", run: run.nextExplorer },
    { group: "Actions", label: ctx.bigger ? "Bigger text: turn off" : "Bigger text: turn on", icon: "text", keywords: "font size larger", run: run.toggleBigger },
    ...(ctx.ideas || []).map((idea) => ({ group: "Spark it", label: `Spark it: ${idea}`, icon: "spark", run: () => run.sparkIt(idea) })),
    ...(ctx.journeys || []).map((j) => ({
      group: "Journeys", label: `Start with ${j.name}`, journey: j.id, keywords: j.built ? "" : "soon", run: () => run.lockJourney(j.id),
    })),
    ...(ctx.sparks || []).map((s) => ({
      group: "Today's Sparks", label: s.title, journey: s.journey, hint: s.hint, keywords: s.journeyName, run: () => run.go(`/play/${s.id}`),
    })),
    // Grown-ups only: shows up when you type "station" or "setup".
    { group: "Station", label: "Station setup", icon: "gear", onlyWhen: (q) => /station|setup/i.test(q), run: () => run.go("/station") },
  ];
  return actions.filter(Boolean);
}

const words = (text) => String(text || "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

// How well an action matches: 0 label starts with it, 1 a word in the label
// (or a keyword) starts with it, 2 it's somewhere in the label. null = no match.
function score(action, q) {
  const label = action.label.toLowerCase();
  if (label.startsWith(q)) return 0;
  if (words(action.label).some((w) => w.startsWith(q))) return 1;
  if (words(action.keywords).some((w) => w.startsWith(q))) return 1;
  if (label.includes(q)) return 2;
  return null;
}

export function filterActions(actions, query) {
  const q = String(query || "").trim().toLowerCase();
  const visible = actions.filter((a) => !a.onlyWhen || a.onlyWhen(q));
  if (!q) return visible;
  return visible
    .map((a, i) => ({ a, i, s: score(a, q) }))
    .filter((x) => x.s !== null)
    .sort((x, y) => x.s - y.s || x.i - y.i)
    .map((x) => x.a);
}

// make: { code(code) -> action, sparkIt(topic) -> action }
export function quickResults(actions, query, make) {
  const q = String(query || "").trim();
  let results = filterActions(actions, q);
  if (CODE_RE.test(q)) results = [make.code(q.toUpperCase()), ...results];
  const nothing = q !== "" && results.length === 0;
  if (nothing) results = [{ ...make.sparkIt(q), fallback: true }];
  return { results, nothing };
}

// The "Nothing matches" note only shows when the list is truly empty. When the
// only row is "Spark it: {query}", that row already says what Enter will do.
export function showsEmptyNote(results) {
  return results.length === 0;
}

// ---------------------------------------------------------------- browser parts

const isMac = () => /mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || "");
const keycap = () => (isMac() ? "⌘K" : "Ctrl K");

function sparkItNow(topic) {
  const t = cleanTopic(topic);
  if (!t) return go("/ask");
  session.topic = t;
  go("/build");
}

function currentActions() {
  const w = session.working;
  const ctx = {
    topic: session.topic,
    working: w ? { id: w.id, journey: w.journey, saved: Boolean(getSpark(w.id)) } : null,
    ideas: CONFIG.ideas,
    journeys: JOURNEYS.filter((j) => j.built), // single source of truth: `built` in shared/journeys.js
    sparks: listSparks().map((s) => {
      const j = journeyById(s.journey);
      return { id: s.id, title: s.title, journey: s.journey, journeyName: j?.name, hint: j?.name };
    }),
    bigger: isBigger(),
  };
  return buildActions(ctx, {
    go,
    tryAnother: () => { session.topic = ""; go("/ask"); },
    save: async () => { const { saveAndShow } = await import("../screens/play.js"); saveAndShow(session.working); },
    takeHome: async () => {
      if (getSpark(session.working.id)) return go(`/sparks/${session.working.id}`);
      const { saveAndShow } = await import("../screens/play.js");
      saveAndShow(session.working);
    },
    nextExplorer,
    toggleBigger,
    sparkIt: sparkItNow,
    lockJourney: (id) => { session.lockedJourney = id; go("/ask"); },
  });
}

const MAKE = {
  code: (code) => ({ group: "Share code", label: `Open code ${code}`, icon: "hash", run: () => go(`/code/${code}`) }),
  sparkIt: (topic) => ({ group: "Spark it", label: `Spark it: ${topic}`, icon: "spark", run: () => sparkItNow(topic) }),
};

let open = null; // { backdrop, input, opener, actions, results, active }

export function isQuickActionsOpen() {
  return Boolean(open);
}

export function closeQuickActions({ restoreFocus = true } = {}) {
  if (!open) return;
  const { backdrop, opener } = open;
  open = null;
  backdrop.remove();
  delete document.body.dataset.modal;
  if (restoreFocus && opener && document.contains(opener)) opener.focus();
}

function iconFor(a) {
  if (a.journey) return journeyIcon(a.journey, 22);
  return navIcon(a.icon || "spark", 22);
}

function render() {
  const { input, list, empty } = open;
  const { results } = quickResults(open.actions, input.value, MAKE);
  open.results = results;
  open.active = results.length ? 0 : -1;

  empty.hidden = !showsEmptyNote(results);
  empty.textContent = "Nothing matches.";

  // Group in the order the best matches came out.
  const groups = [];
  for (const a of results) {
    let g = groups.find((x) => x.name === a.group);
    if (!g) groups.push((g = { name: a.group, items: [] }));
    g.items.push(a);
  }
  if (!input.value.trim()) groups.sort((x, y) => GROUP_ORDER.indexOf(x.name) - GROUP_ORDER.indexOf(y.name));

  let n = 0;
  const order = [];
  list.replaceChildren(...groups.map((g, gi) => h("div", { class: "qa__group", role: "group", "aria-labelledby": `qa-g${gi}` },
    h("div", { class: "eyebrow qa__heading", id: `qa-g${gi}` }, g.name),
    g.items.map((a) => {
      const i = n++;
      order.push(a);
      return h("div", {
        class: "qa__option", role: "option", id: `qa-opt-${i}`, "aria-selected": "false",
        onclick: () => runAction(a),
        onpointermove: () => setActive(i),
      },
        h("span", { class: "qa__icon", html: iconFor(a) }),
        h("span", { class: "qa__label" }, a.label),
        a.hint && h("span", { class: "qa__hint" }, a.hint),
      );
    }),
  )));
  open.results = order; // display order, so arrows move the way it looks
  setActive(order.length ? 0 : -1);
}

function setActive(i) {
  if (!open) return;
  open.active = i;
  open.list.querySelectorAll(".qa__option").forEach((el, j) => el.setAttribute("aria-selected", String(j === i)));
  const el = i >= 0 ? open.list.querySelector(`#qa-opt-${i}`) : null;
  if (el) {
    open.input.setAttribute("aria-activedescendant", el.id);
    el.scrollIntoView({ block: "nearest" });
  } else {
    open.input.removeAttribute("aria-activedescendant");
  }
}

function runAction(a) {
  closeQuickActions({ restoreFocus: false });
  a.run();
}

function onInputKey(e) {
  if (!open) return;
  const count = open.results.length;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (!count) return;
    const step = e.key === "ArrowDown" ? 1 : -1;
    setActive((open.active + step + count) % count);
  } else if (e.key === "Enter") {
    e.preventDefault();
    const a = open.results[open.active];
    if (a) runAction(a);
  } else if (e.key === "Escape") {
    e.preventDefault();
    closeQuickActions();
  } else if (e.key === "Tab") {
    e.preventDefault(); // focus stays in the dialog: the input is its only stop
  }
}

export function openQuickActions(opener = document.activeElement) {
  if (open || CONFIG.quickActions === false) return;
  const input = h("input", {
    class: "qa__input", type: "text", autocomplete: "off", spellcheck: "false",
    role: "combobox", "aria-expanded": "true", "aria-controls": "qa-list", "aria-autocomplete": "list",
    "aria-label": "Type to find a Spark, a journey or an action",
    placeholder: "Type to find a Spark, a journey or an action",
  });
  const list = h("div", { class: "qa__list", id: "qa-list", role: "listbox", "aria-label": "Quick actions" });
  const empty = h("p", { class: "qa__empty muted small", hidden: true });
  const panel = h("div", { class: "qa", role: "dialog", "aria-modal": "true", "aria-label": "Quick actions" },
    h("div", { class: "qa__field" },
      h("span", { class: "qa__icon", html: navIcon("search", 24) }),
      input,
      h("kbd", { class: "keycap" }, "Esc"),
    ),
    empty,
    list,
  );
  const backdrop = h("div", { class: "qa-backdrop", onclick: (e) => { if (e.target === backdrop) closeQuickActions(); } }, panel);
  input.addEventListener("keydown", onInputKey);
  input.addEventListener("input", render);

  open = { backdrop, input, list, empty, opener, actions: currentActions(), results: [], active: -1 };
  document.body.dataset.modal = "open"; // plug.js ignores the Spark-Plug while this is set
  document.getElementById("overlay-root").append(backdrop);
  render();
  input.focus();
}

// The "Jump to…" button in the top bar.
function jumpButton() {
  if (CONFIG.quickActions === false) return null;
  return h("button", {
    class: "jump", type: "button", "aria-haspopup": "dialog",
    "aria-label": `Jump to… (Quick actions, ${keycap()})`,
    onclick: (e) => openQuickActions(e.currentTarget),
  },
    h("span", { class: "jump__icon", html: navIcon("search", 20) }),
    h("span", { class: "jump__text", "aria-hidden": "true" }, "Jump to…"),
    h("kbd", { class: "keycap", "aria-hidden": "true" }, keycap()),
  );
}

function isTyping(el) {
  if (!el) return false;
  if (el.isContentEditable || el.tagName === "TEXTAREA" || el.tagName === "SELECT") return true;
  return el.tagName === "INPUT" && !["range", "checkbox", "radio", "button", "color"].includes(el.type);
}

// ⌘K / Ctrl+K anywhere, or "/" when you're not typing. Never on a Spark-Plug control.
export function startQuickActions() {
  if (CONFIG.quickActions === false) return;
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === "k" && (e.metaKey || e.ctrlKey) && !e.altKey) {
      e.preventDefault(); // the browser would focus its own search bar
      if (open) closeQuickActions();
      else openQuickActions();
    } else if (e.key === "/" && !open && !e.metaKey && !e.ctrlKey && !isTyping(e.target)) {
      e.preventDefault();
      openQuickActions();
    }
  });
}
