// The topic picture: the OpenMoji drawing for a Spark's topic (shared/topic-art.js),
// shown unchanged. It is on every screen so the topic is never in doubt. When no
// picture fits, the journey's own icon stands in.
//
//   topicPicture(id, { alt })          an <img>, or null if the id isn't in the library
//   sparkPicture(spark, { decorative }) the Spark's picture, or its journey icon
//   pictureForWords("sea turtles")      for ideas and the Making screen (no Spark yet)

import { h } from "../lib/dom.js";
import { artUrl, findArt } from "../../../shared/topic-art.js";
import { iconFor } from "../../../shared/spark-format.js";
import { journeyIcon } from "./icons.js";

export function topicPicture(id, { alt = "" } = {}) {
  const src = artUrl(id);
  if (!src) return null;
  // alt="" when the topic's name is already in text right beside the picture.
  return h("img", { class: "topic-pic", src, alt, width: "56", height: "56", decoding: "async" });
}

export function pictureForWords(words, opts) {
  return topicPicture(findArt(words), opts);
}

export function sparkPicture(spark, { decorative = true } = {}) {
  const alt = decorative ? "" : spark.content?.thing || spark.topic || "";
  return topicPicture(spark.icon || iconFor(spark), { alt })
    || h("span", { class: "topic-pic topic-pic--journey", html: journeyIcon(spark.journey, 28) });
}
