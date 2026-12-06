// Build It: the JSON shapes the AI must answer in, and what we ask it.
// Every pick is an enum built from shared/build-it/menu.js and levels.js.
// The AI never places pieces, writes coordinates or invents levels.
import { KID_RULES, menuLines, sparkSummary } from "../prompts.js";
import { assetSchema, ASSET_RULES } from "../assets/prompt.js";
import { THINGS, PIECES, KNOB_MOVES, TWISTS, REVEALS, STAGES } from "./menu.js";
import { LEVELS } from "./levels.js";

const obj = (required, properties) => ({ type: "object", additionalProperties: false, required, properties });
const str = (description) => ({ type: "string", description });
const int = (description) => ({ type: "integer", description });
const oneOf = (values) => ({ type: "string", enum: values });

const KNOB = obj(["label", "does", "low", "high", "start", "up", "down"], {
  label: str("1 or 2 words in the topic's words, like 'Riders'"),
  does: oneOf(Object.keys(KNOB_MOVES)),
  low: str("1 word for the low end, like 'Moon'"),
  high: str("1 word for the high end, like 'Jupiter'"),
  start: int("0 to 100, where the knob starts"),
  up: str("what the kid sees when they turn it up, plus one true thing about forces; under 20 words"),
  down: str("same, for turning it down; under 20 words"),
});

export const BUILD_IT_SCHEMA = obj(["title", "content", "controls", "assets"], {
  title: str("a fun Spark name, 2 to 4 words"),
  content: obj(["thing", "tryThis", "stage", "panelTitle", "goalLabel", "toolbox", "reveal", "fact"], {
    thing: str("the topic's thing that rolls or flies, 1 or 2 words, like 'coaster car'"),
    tryThis: str("a first thing to try, under 9 words"),
    stage: oneOf(Object.keys(STAGES)),
    panelTitle: str("1 or 2 words naming the things, like CARS"),
    goalLabel: str("1 or 2 words: where the thing is going, like 'Station'"),
    toolbox: {
      type: "array",
      description: "exactly 4 different pieces; include ramp or curve",
      items: obj(["label", "does"], { label: str("1 or 2 words in the topic's words, like 'Drop'"), does: oneOf(Object.keys(PIECES)) }),
    },
    reveal: obj(["title", "text", "after"], {
      title: str("2 to 3 words, like THE BIG RIDE"),
      text: str("1 to 2 sentences: Ignite replays the kid's machine as a show, plus a real fact"),
      after: str("1 sentence shown after the show"),
    }),
    fact: str("one true, surprising fact about the forces in this topic, under 25 words"),
  }),
  controls: obj(["joystick", "knobs", "buttons", "ignite"], {
    joystick: obj(["label", "does"], { label: str("2 to 3 words, like 'Move the piece'"), does: oneOf(["cursor"]) }),
    knobs: { type: "array", description: "exactly 3 knobs with 3 different moves", items: KNOB },
    buttons: {
      type: "array",
      description: "exactly 4 things to drop; the first is always 'topic' (the topic itself)",
      items: obj(["label", "does", "value"], {
        label: str("1 or 2 words, like 'Little car'"),
        does: oneOf(Object.keys(THINGS)),
        value: str("its color as #RRGGBB"),
      }),
    },
    ignite: obj(["label", "does"], { label: str("2 words, like 'Ride it'"), does: oneOf(Object.keys(REVEALS)) }),
  }),
  assets: {
    type: "array",
    description: "exactly 1 asset, role machine: the topic's thing, drawn as itself (it rolls down the ramps)",
    items: assetSchema(["machine"]),
  },
});

export function buildItPrompt(topic, idea) {
  return {
    system: `${KID_RULES}

You fill in a Build It Spark. Build It is a coded physics sandbox in 3 steps: the kid drops things
on a test bench and turns 3 knobs to change the physics (Tune it), places pieces to get their thing
into the goal (Build it), then beats 3 tricky machines (Run it). Ignite replays the machine as a
show. You pick things, pieces, knob moves and the Ignite show from the menus and write the words.
You never place pieces, write coordinates or invent levels.

Things to drop (button 1 is always "topic": the kid's topic itself, rolling):
${menuLines(THINGS)}
Pieces (pick 4 different ones; include ramp or curve):
${menuLines(PIECES)}
Knob moves (pick 3 different ones):
${menuLines(KNOB_MOVES)}
Ignite shows:
${menuLines(REVEALS)}
Stages: ${Object.keys(STAGES).join(", ")}

Name every thing, piece, knob and the goal in the topic's own words (a rollercoaster: Coaster,
Drop, Loop, Boost; Station). The "up" and "down" sentences say what the kid will see change and
teach one small true thing about forces (gravity, bounce, friction, weight).

${ASSET_RULES}`,
    user: `Topic: ${JSON.stringify(String(topic).slice(0, 80))}${idea ? `\nIdea: ${JSON.stringify(String(idea).slice(0, 120))}` : ""}`,
  };
}

const levelLines = Object.entries(LEVELS).map(([id, l]) =>
  `  ${id}: difficulty ${l.difficulty}${l.needs ? `, needs a ${l.needs}` : ""}${l.bell ? ", has a bell" : ""}`).join("\n");

export const BUILD_IT_STEPS_SCHEMA = obj(["build", "run"], {
  build: obj(["level", "say", "facts"], {
    level: oneOf(Object.keys(LEVELS)),
    say: str("under 10 words, like 'Get the car into the station!'"),
    facts: {
      type: "array",
      description: "one fact per toolbox piece, about the force or machine it shows",
      items: obj(["piece", "text"], { piece: oneOf(Object.keys(PIECES)), text: str("one true fact, under 20 words") }),
    },
  }),
  run: obj(["rounds"], {
    rounds: {
      type: "array",
      description: "exactly 3 rounds on 3 different levels, getting harder",
      items: obj(["level", "twist", "say"], {
        level: oneOf(Object.keys(LEVELS)),
        twist: oneOf(Object.keys(TWISTS)),
        say: str("under 10 words, in the topic's words"),
      }),
    },
  }),
});

export function buildItStepsPrompt(topic, spark) {
  return {
    system: `${KID_RULES}

You write steps 2 and 3 of a Build It Spark. Step 2 ("Build it"): one easy level (difficulty 1)
where the kid places pieces to get their thing into the goal; each piece shows a fact the first
time the thing touches it. Step 3 ("Run it"): 3 rounds on 3 different levels, easy to hard, each
with a twist. Levels are hand-made; you only pick them by name:
${levelLines}
Twists:
${menuLines(TWISTS)}
"must-bounce" only works if the toolbox has a spring; "ring-bell" only on a level with a bell.
Write every line in the topic's own words.`,
    user: `Topic: ${JSON.stringify(String(topic).slice(0, 80))}\nStep 1 Spark: ${sparkSummary(spark)}\nToolbox: ${JSON.stringify(spark?.content?.toolbox || [])}`,
  };
}
