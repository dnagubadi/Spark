// The parts list down the side: one card per part, numbered (never color alone),
// with its job. Used by all 3 steps.
import { h } from "../../lib/dom.js";
import { JOBS } from "../../../../shared/build-it/menu.js";

export const JOB_NAMES = { hold: "Holds it together", power: "Makes it go", move: "Helps it move", steer: "Steers and stops", protect: "Keeps it safe", sense: "Spots what's ahead" };
// Some tests use a job in their own way: a bridge's "move" part holds it up.
const JOB_NAMES_FOR = {
  launch: { move: "Keeps it straight", steer: "Keeps it on course" },
  float: { steer: "Steers it" },
  fly: { move: "Lifts it up", steer: "Steers and lands" },
  erupt: { power: "Pushes from below", move: "Lets lava flow", steer: "Lets gas out" },
  carry: { move: "Holds it up", steer: "Keeps it steady" },
};
export const jobName = (job, action) => JOB_NAMES_FOR[action]?.[job] || JOB_NAMES[job];

export function partsPanel(spark, { title, onPick, status = () => "" }) {
  const parts = spark.content.parts;
  const cards = parts.map((p, i) => h("button", { type: "button", class: "tool-card part-card", onclick: () => onPick(i) },
    h("span", { class: "tool-card__num", "aria-hidden": "true" }, String(i + 1)),
    h("span", { class: "part-card__text" }, h("b", {}, p.label), h("span", { class: "part-card__job", title: JOBS[p.job] }, jobName(p.job, spark.content.action)),
      h("span", { class: "part-card__status" }))));
  const el = h("aside", { class: "toolbox", "aria-label": title }, h("span", { class: "eyebrow" }, title), h("div", { class: "tool-cards" }, cards));
  function paint(state = {}) {
    cards.forEach((c, i) => {
      const s = status(i);
      c.querySelector(".part-card__status").textContent = s;
      c.classList.toggle("is-hint", state.hint === i);
      c.setAttribute("aria-pressed", String(state.selected === i));
      c.disabled = Boolean(state.disabled?.(i));
      c.setAttribute("aria-label", `Part ${i + 1}: ${parts[i].label}. ${jobName(parts[i].job, spark.content.action)}.${s ? ` ${s}.` : ""}`);
    });
  }
  return { el, cards, paint };
}
