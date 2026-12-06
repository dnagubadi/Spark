// Build It: the JSON shapes the AI must answer in, and what we ask it.
// Every pick is an enum built from shared/build-it/menu.js and the shared asset parts.
// The AI names the thing's real main parts and what they do; the test is coded.
import { KID_RULES, menuLines, sparkSummary } from "../prompts.js";
import { assetSchema, ASSET_RULES } from "../assets/prompt.js";
import { PARTS as ASSET_PARTS } from "../assets/menu.js";
import { JOBS, PART_JOBS, ACTIONS, ACTION_JOBS, STAGES } from "./menu.js";

const obj = (required, properties) => ({ type: "object", additionalProperties: false, required, properties });
const str = (description) => ({ type: "string", description });
const int = (description) => ({ type: "integer", description });
const oneOf = (values) => ({ type: "string", enum: values });

const KNOB = obj(["label", "does", "low", "high", "start", "up", "down"], {
  label: str("1 or 2 words in the topic's words"),
  does: oneOf(["tall", "wide", "place"]),
  low: str("1 word for the low end"),
  high: str("1 word for the high end"),
  start: int("0 to 100, where the knob starts"),
  up: str("what changes when the kid turns it up, plus one true thing about why real ones are shaped this way; under 20 words"),
  down: str("same, for turning it down; under 20 words"),
});

const PART = obj(["label", "kind", "job", "does", "without"], {
  label: str("the real name of this main part, 1 to 3 words, like 'Chain lift' or 'Magma chamber'"),
  kind: { type: "string", enum: Object.keys(ASSET_PARTS), description: "how it's drawn (must match one of the asset's parts)" },
  job: oneOf(PART_JOBS),
  does: str("what this part really does, in one or two short sentences a 7-year-old understands; under 28 words"),
  without: str("what would happen to the real thing without this part, under 14 words, without naming the part"),
});

export const BUILD_IT_SCHEMA = obj(["title", "content", "controls", "assets"], {
  title: str("a fun Spark name, 2 to 4 words"),
  content: obj(["thing", "action", "stage", "tryThis", "panelTitle", "body", "parts", "reveal", "fact"], {
    thing: str("the thing the kid builds, 1 or 2 words, like 'rollercoaster car' or 'volcano'"),
    action: oneOf(Object.keys(ACTIONS)),
    stage: oneOf(Object.keys(STAGES)),
    tryThis: str("a first thing to try, under 9 words"),
    panelTitle: str("1 or 2 words over the parts, like PARTS"),
    body: obj(["label", "does"], {
      label: str("the main body's real name, 1 to 3 words, like 'Car' or 'Cone'"),
      does: str("what the body does, under 28 words"),
    }),
    parts: { type: "array", description: "exactly 3 more main parts, with 3 different jobs", items: PART },
    reveal: obj(["title", "text", "after"], {
      title: str("2 to 3 words, like FIRST RIDE"),
      text: str("1 sentence: Ignite tests the kid's build"),
      after: str("1 sentence shown after a test that worked"),
    }),
    fact: str("one true, surprising fact about how this thing works, under 25 words"),
  }),
  controls: obj(["joystick", "knobs", "ignite"], {
    joystick: obj(["label", "does"], { label: str("2 words, like 'Look around'"), does: oneOf(["cursor"]) }),
    knobs: { type: "array", description: "exactly 3 knobs: tall, wide, place, in that order", items: KNOB },
    ignite: obj(["label", "does"], { label: str("2 words, like 'Ride it!'"), does: oneOf(Object.keys(ACTIONS)) }),
  }),
  assets: {
    type: "array",
    description: "exactly 1 asset, role machine: the thing, drawn as itself, with exactly the 3 parts' kinds as its parts",
    items: assetSchema(["machine"]),
  },
});

const jobLines = Object.entries(ACTION_JOBS).map(([a, jobs]) => `  ${a}: ${jobs.join(", ")}`).join("\n");

export function buildItPrompt(topic, idea) {
  return {
    system: `${KID_RULES}

You fill in a Build It Spark. Build It teaches how a real thing works by building it: the kid
meets its 4 main parts (Meet the parts), builds it one part at a time (Build it), then tests it
and takes a part away to see what that part really does (Test it). The test is coded; you pick
what the thing does in the test and which job each part has, and you write the words.

Pick the thing to build for the topic: the topic itself if it's a thing (a rollercoaster, a
volcano, a rocket), or the main thing in it (bees: a bee; bridges: a bridge; the ocean: a submarine).

Tests (what the thing does when it works):
${menuLines(ACTIONS)}
Jobs (part 1 is always the body; the other 3 parts have 3 different jobs, chosen from the test's list):
${menuLines(JOBS)}
Jobs that count in each test:
${jobLines}

Name the REAL main parts of the real thing, with their real names (a volcano: Cone, Magma
chamber, Lava flow, Vent). "does" teaches what that part really does, plainly. "without" says
what would really go wrong without it. This is the lesson, so make it true and simple.
Each part's "kind" is how it is drawn: pick the closest asset part (a magma chamber can be
"flame", a vent "chimney", a chain lift "flame" or "propeller"). The asset must list exactly those
3 kinds as its parts.

${ASSET_RULES}`,
    user: `Topic: ${JSON.stringify(String(topic).slice(0, 80))}${idea ? `\nIdea: ${JSON.stringify(String(idea).slice(0, 120))}` : ""}`,
  };
}

export const BUILD_IT_STEPS_SCHEMA = obj(["build", "test"], {
  build: obj(["guides"], {
    guides: {
      type: "array",
      description: "exactly 4 guide lines, one per part in order (body first)",
      items: obj(["say", "why"], {
        say: str("what to add now, under 12 words, like 'Add the chain lift.'"),
        why: str("why real ones have it, one true fact, under 24 words"),
      }),
    },
  }),
  test: obj(["goal", "after"], {
    goal: str("the test's goal in the topic's words, under 10 words"),
    after: str("1 sentence inviting a 'what if': take a part away and guess what happens"),
  }),
});

export function buildItStepsPrompt(topic, spark) {
  const parts = (spark?.content?.parts || []).map((p, i) => `${i + 1}. ${p.label} (${p.job}): ${p.does}`).join("\n");
  return {
    system: `${KID_RULES}

You write steps 2 and 3 of a Build It Spark. Step 2 ("Build it"): the kid adds the 4 parts in
order; for each, write what to add and one true fact about why real ones have it (don't repeat
the part's "does" line word for word). Step 3 ("Test it"): the goal of the test and a line
inviting the kid to take a part away and guess what happens.`,
    user: `Topic: ${JSON.stringify(String(topic).slice(0, 80))}\nStep 1 Spark: ${sparkSummary(spark)}\nParts:\n${parts}`,
  };
}
