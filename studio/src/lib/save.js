// Save a Spark to Today's Sparks and show it there.
import { toast } from "./dom.js";
import { go } from "./router.js";
import { session } from "./session.js";
import { saveSpark } from "./store.js";

export function saveAndShow(spark) {
  const { spark: saved, ok } = saveSpark(spark);
  session.working = saved;
  if (!ok) toast("This browser couldn't save it. Ask a grown-up for help.");
  go(`/sparks/${saved.id}`);
}
