// Hear It: the JSON shapes the AI must answer in, and what we ask it.
// Every pick is an enum built from shared/hear-it/menu.js.
import { KID_RULES, menuLines, sparkSummary } from "../prompts.js";
import { SOUNDS, SCALES, EFFECTS, REVEALS, VISUALS, STAGES, ROUNDS } from "./menu.js";
import { VOICES } from "./voices.js";

const obj = (required, properties) => ({ type: "object", additionalProperties: false, required, properties });
const str = (description) => ({ type: "string", description });
const int = (description) => ({ type: "integer", description });
const oneOf = (values) => ({ type: "string", enum: values });

const KNOB = obj(["label", "does", "low", "high", "start", "up", "down"], {
  label: str("1 or 2 words in the topic's words, like 'Cave'"),
  does: oneOf(Object.keys(EFFECTS)),
  low: str("1 word for the low end, like 'Small'"),
  high: str("1 word for the high end, like 'Huge'"),
  start: int("0 to 100, where the knob starts"),
  up: str("what the kid hears when they turn it up, and one true thing about sound or the topic; under 20 words"),
  down: str("same, for turning it down; under 20 words"),
});
const PAD = obj(["label", "does", "value"], {
  label: str("1 or 2 words, the pad's name in the topic's words, like 'Thunder'"),
  does: oneOf(Object.keys(SOUNDS)),
  value: int("0 to 7, a step in the scale (the note)"),
});

export const HEAR_IT_SCHEMA = obj(["title", "content", "controls"], {
  title: str("a fun Spark name, 2 to 4 words"),
  content: obj(["thing", "voice", "art", "tryThis", "stage", "tempo", "scale", "visual", "lanes", "panelTitle", "reveal", "fact"], {
    thing: str("what the sounds are about, 1 or 2 words, like 'storm'"),
    voice: oneOf([...Object.keys(VOICES), "none"]),
    art: str("the topic's picture in 1 or 2 plain words, like 'lion', 'volcano' or 'race car'"),
    tryThis: str("a first thing to try, under 9 words"),
    stage: oneOf(Object.keys(STAGES)),
    tempo: int("70 to 140 beats per minute"),
    scale: oneOf(Object.keys(SCALES)),
    visual: oneOf(Object.keys(VISUALS)),
    lanes: {
      type: "array",
      description: "exactly 3 lanes of exactly 16 steps; -1 is quiet, 0 to 3 is a pad. Fill lane 1 with a simple starter beat that uses 2 or 3 pads; leave lanes 2 and 3 all -1.",
      items: { type: "array", items: { type: "integer" } },
    },
    panelTitle: str("1 or 2 words naming the pads, like STORM SOUNDS"),
    reveal: obj(["title", "text", "after"], {
      title: str("2 to 3 words, like THE BIG STORM"),
      text: str("1 to 2 sentences: Ignite plays the kid's song with a light show, plus a real fact"),
      after: str("1 sentence shown after the show"),
    }),
    fact: str("one true, surprising fact about the topic's sounds, under 25 words"),
  }),
  controls: obj(["joystick", "knobs", "buttons", "ignite"], {
    joystick: obj(["label", "does"], { label: str("2 to 3 words, like 'Move around'"), does: oneOf(["cursor"]) }),
    knobs: { type: "array", description: "exactly 3 knobs with 3 different effects; include pitch or loud", items: KNOB },
    buttons: { type: "array", description: "exactly 4 pads", items: PAD },
    ignite: obj(["label", "does"], { label: str("2 words, like 'Play it'"), does: oneOf(Object.keys(REVEALS)) }),
  }),
});

export function hearItPrompt(topic, idea) {
  const scales = Object.entries(SCALES).map(([k, v]) => `  ${k}: ${v.says}`).join("\n");
  return {
    system: `${KID_RULES}

You fill in a Hear It Spark. Hear It is a coded music game in 3 steps: the kid taps 4 sound pads
and sees their waves (Play it), stacks them into a 3-lane, 16-step loop (Stack it), then plays a
copy-the-sound game (Match it). 3 knobs are pedals chained in order. Ignite plays the song with a
light show. You do not write code or invent new sounds or effects. You only write the words and
pick from these menus.

Pad sounds:
${menuLines(SOUNDS)}
Topic voices (the "voice" pad plays one of these):
${menuLines(Object.fromEntries(Object.entries(VOICES).map(([k, v]) => [k, v.says])))}
Scales:
${scales}
Pedal effects (3 different; include pitch or loud so the kid sees the wave change):
${menuLines(EFFECTS)}
Visuals:
${menuLines(VISUALS)}
Ignite shows:
${menuLines(REVEALS)}
Stages: ${Object.keys(STAGES).join(", ")}

The sounds must be about the topic. Pick the voice that IS the topic, or the closest one (dogs: dog;
a volcano: rumble; space: zap); use "none" only if nothing is close. Pad 1 is always "voice" and is
named after the topic's own sound (Bark, Roar, Thunder). Pick the other pads to sound like the topic
too (a storm: drum for thunder, shaker for rain, whoosh for wind). "art" names the picture shown on
the stage: the topic itself, in plain words. Name every pad, pedal and the Ignite button in the topic's own words. The "up" and "down"
sentences say what the kid will hear change and teach one small true thing about sound or the
topic. Pick the scale that fits the mood.`,
    user: `Topic: ${JSON.stringify(String(topic).slice(0, 80))}${idea ? `\nIdea: ${JSON.stringify(String(idea).slice(0, 120))}` : ""}`,
  };
}

const ROUND = obj(["kind", "say", "pattern", "pad", "knob", "target"], {
  kind: oneOf(Object.keys(ROUNDS)),
  say: str("under 10 words, using the Spark's own pad or knob names"),
  pattern: { type: "array", description: "copy-beat only: 8 numbers, -1 = rest, 0 to 3 = a pad, at least 3 hits; other kinds: []", items: { type: "integer" } },
  pad: int("0 to 3, the pad the round plays"),
  knob: int("0 to 2, the knob the round is about (find-pitch: the pitch knob)"),
  target: int("0 to 100, the knob value to match, far from where the knob starts"),
});

export const HEAR_IT_STEPS_SCHEMA = obj(["stack", "match"], {
  stack: obj(["say", "facts"], {
    say: str("under 10 words: what to add in step 2, like 'Put the rain on lane 2!'"),
    facts: { type: "array", description: "exactly 3 facts about sound or the topic, one per lane", items: obj(["label", "text"], { label: str("1 or 2 words"), text: str("one true fact, under 20 words") }) },
  }),
  match: obj(["rounds"], {
    rounds: { type: "array", description: "exactly 3 rounds, one of each kind, in this order: copy-beat, find-pitch, find-pedal", items: ROUND },
  }),
});

export function hearItStepsPrompt(topic, spark) {
  return {
    system: `${KID_RULES}

You write steps 2 and 3 of a Hear It Spark. Step 2 ("Stack it"): the kid fills a 3-lane loop;
each lane's first hit shows one fact. Step 3 ("Match it"): 3 rounds where Spark plays a sound and
the kid makes it again:
${menuLines(ROUNDS)}
Write the rounds using the kid's own pad and knob names. You only pick kinds, pads, knobs, a
pattern and targets; you never write sounds or code.`,
    user: `Topic: ${JSON.stringify(String(topic).slice(0, 80))}\nStep 1 Spark: ${sparkSummary(spark)}`,
  };
}
