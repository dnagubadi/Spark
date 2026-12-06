// Worked examples for sorting a topic into a journey. This is Spark's
// "categorization data": it goes into the classify prompt so the AI learns the
// pattern, and offline mode uses it as a lookup. Declan: edit freely.
//
// Each entry: { topic, journey }. Change It is the catch-all: anything can be
// shaped and styled, so odd topics (toes, hair) land there.

export const TOPIC_EXAMPLES = [
  // change-it: one thing you shape and style
  { topic: "volcanoes", journey: "change-it" },
  { topic: "pottery", journey: "change-it" },
  { topic: "cupcakes", journey: "change-it" },
  { topic: "a beanbag", journey: "change-it" },
  { topic: "toes", journey: "change-it" },
  { topic: "hair", journey: "change-it" },
  { topic: "jellyfish", journey: "change-it" },
  { topic: "sneakers", journey: "change-it" },
  { topic: "a robot", journey: "change-it" },
  { topic: "a hat", journey: "change-it" },
  { topic: "a lamp", journey: "change-it" },
  // hear-it: sound
  { topic: "drums", journey: "hear-it" },
  { topic: "whales", journey: "hear-it" },
  { topic: "rain", journey: "hear-it" },
  { topic: "birdsong", journey: "hear-it" },
  { topic: "thunder", journey: "hear-it" },
  { topic: "a guitar", journey: "hear-it" },
  { topic: "my voice", journey: "hear-it" },
  { topic: "crickets", journey: "hear-it" },
  { topic: "a train horn", journey: "hear-it" },
  // explore-it: places
  { topic: "the moon", journey: "explore-it" },
  { topic: "the ocean", journey: "explore-it" },
  { topic: "rainforests", journey: "explore-it" },
  { topic: "ancient egypt", journey: "explore-it" },
  { topic: "caves", journey: "explore-it" },
  { topic: "the arctic", journey: "explore-it" },
  { topic: "mars", journey: "explore-it" },
  { topic: "a castle", journey: "explore-it" },
  { topic: "a coral reef", journey: "explore-it" },
  // build-it: how things work (machines and structures built part by part)
  { topic: "rollercoasters", journey: "build-it" },
  { topic: "bridges", journey: "build-it" },
  { topic: "trains", journey: "build-it" },
  { topic: "rockets", journey: "build-it" },
  { topic: "submarines", journey: "build-it" },
  { topic: "skyscrapers", journey: "build-it" },
  { topic: "helicopters", journey: "build-it" },
  { topic: "race cars", journey: "build-it" },
  // catch-it: living things and trade-offs
  { topic: "bees", journey: "catch-it" },
  { topic: "meteor showers", journey: "catch-it" },
  { topic: "snowflakes", journey: "catch-it" },
  { topic: "a frog catching flies", journey: "catch-it" },
  { topic: "hummingbirds", journey: "catch-it" },
  { topic: "a goalie", journey: "catch-it" },
];

// Exact (or plural/singular) match, for offline mode.
export function exampleFor(topic) {
  const t = String(topic || "").toLowerCase().trim();
  const bare = (s) => s.replace(/^(a|an|the|my)\s+/, "").replace(/(es|s)$/, "");
  return TOPIC_EXAMPLES.find((e) => e.topic === t || bare(e.topic) === bare(t)) || null;
}
