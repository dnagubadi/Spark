// "All done, next explorer!" (or the idle timer): clear this kid's visit and go
// back to Ask. Today's Sparks stay for everyone.
import { resetSession } from "./session.js";
import { go } from "./router.js";
import { closeQuickActions } from "../ui/quick-actions.js";

export function nextExplorer() {
  // Close anything the last kid opened. Accordions and the rail rebuild from
  // scratch with the Ask screen, so only the Quick Actions modal needs closing.
  closeQuickActions({ restoreFocus: false });
  delete document.body.dataset.modal;
  resetSession();
  document.getElementById("overlay-root")?.replaceChildren();
  go("/ask");
}
