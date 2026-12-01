// Accordions for secondary content only, built on native <details>/<summary>:
// keyboard (Enter/Space), screen readers and find-in-page work with no extra JS.
//
//   accordion({ id, title, open, children, hint, extra })
//   id:     data-accordion-id, so a screen can find and open it
//   title:  the summary text
//   open:   start open (default closed)
//   hint:   a short muted line under the title, always visible
//   extra:  small nodes after the title in the summary (e.g. a "changed" dot)
//
// Each accordion is its own .card (never a blurred card inside a blurred card).

import { h } from "../lib/dom.js";

const chevron = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';

export function accordion({ id, title, open = false, children = [], hint = null, extra = null }) {
  return h("details", { class: "card accordion", "data-accordion-id": id, open },
    h("summary", { class: "accordion__summary" },
      h("span", { class: "accordion__title" }, title, extra),
      h("span", { class: "accordion__chevron", html: chevron }),
    ),
    hint && h("p", { class: "accordion__hint muted small" }, hint),
    h("div", { class: "accordion__body" }, children),
  );
}
