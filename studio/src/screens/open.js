// Take-home links (#/open/<packed Spark>) and share codes (#/code/COMET-CLAY-42).
import { h } from "../lib/dom.js";
import { go } from "../lib/router.js";
import { session } from "../lib/session.js";
import { decodeSpark } from "../lib/share.js";
import { findByCode } from "../lib/store.js";
import { normalizeSpark } from "../../../shared/spark-format.js";
import { hasUnsafeText, looksUnsafe } from "../../../shared/rank.js";
import { studioShell } from "../ui/shell.js";
import { friendlyFace } from "../ui/icons.js";
import { ctaButton } from "../ui/cta.js";

export async function openScreen({ packed }) {
  let spark;
  try {
    spark = normalizeSpark(await decodeSpark(packed));
  } catch (err) {
    console.error(err);
    return problem("That link didn't open", "It may have been cut off when it was copied. Try scanning the code again.");
  }
  // Anyone can type up a link by hand, so its words get the same check as the AI's.
  if (looksUnsafe(spark.topic) || hasUnsafeText(spark)) {
    return problem("This Spark can't open here", "Something in it isn't right for Spark. Let's make a new one instead.");
  }
  // A take-home copy is a new Spark on this device: fresh id, no share code yet.
  const now = new Date().toISOString();
  session.working = { ...spark, id: `sp_${Date.now().toString(36)}home`, shareCode: null, source: "shared", createdAt: now, updatedAt: now };
  go("/play/working");
}

export function codeScreen({ code }) {
  const spark = findByCode(code);
  if (spark) {
    session.working = spark;
    return go(`/play/${spark.id}`);
  }
  return problem("We couldn't find that code", "Share codes work at the station where the Spark was made. Scan the QR code to open it anywhere.");
}

function problem(title, lead) {
  return studioShell({
    mainClass: "center",
    main: h("div", { class: "card message-card" },
      h("div", { html: friendlyFace() }),
      h("h1", {}, title),
      h("p", { class: "lead" }, lead),
      h("div", { class: "btn-row" },
        ctaButton({ label: "Make a new Spark", href: "#/ask" }),
      ),
    ),
  });
}
