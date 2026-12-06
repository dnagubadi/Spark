// 5 · Today's Sparks: the station's shared gallery, plus Take it home.
import { h } from "../lib/dom.js";
import { go } from "../lib/router.js";
import { listSparks, getSpark } from "../lib/store.js";
import { shareLink, drawQR } from "../lib/share.js";
import { nextExplorer } from "../lib/handoff.js";
import { journeyById } from "../../../shared/journeys.js";
import { heroOf } from "../../../shared/assets/normalize.js";
import { studioShell } from "../ui/shell.js";
import { menuIntent } from "../ui/menu.js";
import { journeyIcon, plusIcon } from "../ui/icons.js";
import { sparkPicture } from "../ui/topic-picture.js";
import { accordion } from "../ui/accordion.js";
import { ctaButton } from "../ui/cta.js";

function time(iso) {
  const d = new Date(iso);
  const mins = Math.round((Date.now() - d) / 60000);
  return mins < 2 ? "just now" : d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function card(spark, selected) {
  const j = journeyById(spark.journey);
  const remixed = JSON.stringify(spark.draft?.controls) !== JSON.stringify(spark.controls) || spark.draft?.title !== spark.title;
  // The art strip: the journey's color, with a dot in the Spark's own color.
  const art = h("div", { class: `card__art card__art--${j.id}`, "aria-hidden": "true" },
    // The topic picture, so a kid finds their Spark by what it's about.
    spark.icon
      ? sparkPicture(spark)
      : h("div", { class: "spark-dot", style: { "--spark": heroOf(spark)?.color || spark.content?.shape?.color || "#FFFFFF" }, html: journeyIcon(j.id, 34) }),
  );
  return h("article", { class: `card spark-card${selected ? " is-selected" : ""}` },
    art,
    h("h2", { class: "card__title" }, spark.title),
    h("span", { class: "card-meta" }, [j.name, remixed && "remixed", time(spark.updatedAt)].filter(Boolean).join(" · ")),
    h("div", { class: "card__actions" },
      h("a", { class: "btn btn-primary", href: `#/play/${spark.id}` }, "Play"),
      h("a", { class: "btn", href: `#/remix/${spark.id}` }, "Edit"),
      h("a", { class: "btn", href: `#/sparks/${spark.id}`, "aria-current": selected ? "true" : null }, "Share"),
    ),
  );
}

// Take it home. The code comes first: a kid can copy it down without a phone.
function sharePanel(spark) {
  const canvas = h("canvas", { width: "352", height: "352", "aria-hidden": "true" });
  const linkNote = h("p", { class: "muted small" });
  shareLink(spark)
    .then((url) => drawQR(canvas, url))
    .catch((err) => {
      console.error(err);
      linkNote.textContent = "The QR code didn't fit this Spark. Use the share code at this station.";
    });
  return h("aside", { class: "card card--feature share", "aria-labelledby": "share-title" },
    h("h2", { id: "share-title" }, `Take ${spark.title} home`),
    h("div", { class: "card card--inset code-box" },
      h("span", { class: "eyebrow" }, "Share code"),
      h("span", { class: "code" }, spark.shareCode),
    ),
    h("div", { class: "qr" }, canvas),
    h("p", {}, "Scan with a grown-up's phone, or write down the code. Anyone with it can play and remix their own copy."),
    linkNote,
    h("div", { class: "share__done" },
      ctaButton({ label: "All done, next explorer!", onclick: nextExplorer }),
      h("span", { class: "muted small" }, "The screen also resets by itself after 2 quiet minutes."),
    ),
  );
}

function codeForm(open) {
  const input = h("input", { id: "code", class: "input input--code", type: "text", placeholder: "COMET-CLAY-42", autocomplete: "off" });
  const form = accordion({
    id: "share-code",
    title: "Have a share code?",
    open,
    children: h("form", { class: "field", onsubmit: (e) => { e.preventDefault(); if (input.value.trim()) go(`/code/${input.value.trim().toUpperCase()}`); } },
      h("label", { for: "code", class: "label" }, "Share code"),
      h("div", { class: "input-row" }, input, h("button", { class: "btn btn-primary", type: "submit" }, "Open")),
    ),
  });
  return { form, input };
}

export function galleryScreen({ id } = {}) {
  const sparks = listSparks();
  const selected = id ? getSpark(id) : null;

  let side;
  if (selected) {
    side = sharePanel(selected);
  } else {
    // "Open a share code" in the rail lands here with the code box open and ready.
    const fromRail = menuIntent.openCodeBox;
    menuIntent.openCodeBox = false;
    const code = codeForm(fromRail);
    if (fromRail) code.input.dataset.autofocus = "";
    side = h("div", { class: "gallery-side" },
      h("div", { class: "card" },
        h("h2", { class: "card__title" }, "Pick a Spark to take it home"),
        h("p", { class: "muted small" }, "Press Share on any Spark to get its code and QR."),
      ),
      code.form,
    );
  }

  return studioShell({
    title: "Today's Sparks at this station",
    actions: [h("a", { class: "btn btn-primary", href: "#/ask" }, "New Spark")],
    mainClass: "gallery",
    main: [
      h("div", { class: "gallery-main" },
        h("p", { class: "muted" }, "Everyone who visits today can play and remix these. Find yours by its name and picture."),
        h("div", { class: "gallery-grid" },
          h("a", { class: "card-new", href: "#/ask", html: `${plusIcon()}<span>Make a new Spark</span>` }),
          sparks.map((s) => card(s, s.id === selected?.id)),
        ),
        sparks.length === 0 && h("p", { class: "empty" }, "No Sparks saved yet today. Make one and press Save to see it here."),
      ),
      selected ? h("div", { class: "gallery-side" }, side) : side,
    ],
  });
}
