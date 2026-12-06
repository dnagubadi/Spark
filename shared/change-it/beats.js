// Change It, cut into beats (docs/redesign/journey-template-v2.md).
//
// A beat is one action and one result: one control is lit, one thing changes on
// the stage, and the caption ends on one true fact about the topic.
//
// beatsFor(spark) -> [chapter 1 beats, chapter 2 beats, chapter 3 beats]
//   beat: { id, focus, try, changed, fact }
//   focus:   the control it's about ("knob1", "buttons", ...)
//   try:     what to do, naming the control by its label, never the device
//   changed: what happened; a string, or { up, down } when it depends on which way
//   fact:    a true thing about the topic; a string, or { up, down }
//
// Beats are worked out from the words already in the Spark (nothing new is
// stored), so old saves and share links get beats too. A chapter that hasn't
// been re-cut into beats yet is null, and plays the way it did before.

const has = (text, word) => String(text || "").toLowerCase().includes(String(word || "").toLowerCase());

export function beatsFor(spark) {
  const { content, controls } = spark;
  const knobs = controls.knobs;

  const make = knobs.map((k, i) => ({
    id: `make.knob${i + 1}`,
    focus: `knob${i + 1}`,
    // The AI's own "try this" line leads, when it is about the first knob.
    try: i === 0
      ? (has(content.tryThis, k.label) ? content.tryThis : `Turn ${k.label} up.`)
      : i === 1 ? `Now turn ${k.label}.` : `Try ${k.label}.`,
    changed: { up: `${k.high}!`, down: `${k.low}!` },
    fact: { up: k.up, down: k.down },
  }));
  make.push({
    id: "make.look",
    focus: "buttons",
    try: "Pick a look.",
    changed: "A new look!", // the step swaps in the button's own name
    fact: content.look || content.fact || "",
  });

  // Move it and Show it still play as whole steps (see opus-tasks.md).
  return [make, null, null];
}

// Things worth remembering from the chapters that aren't beats yet, for the
// finish card's "You learned" list.
export function learned(spark) {
  return (spark.steps?.move?.facts || []).map((f) => f.text).filter(Boolean);
}
