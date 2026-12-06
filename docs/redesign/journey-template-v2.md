# Journey template v2: chapters and beats

The pattern every Spark journey follows, built and future. Written Dec 6, 2026 with the handoff 07 redesign, meant to outlive it. Screen layout details are in `07-studio-flow-ui-a11y-spec.md` section 2.4; topic pictures are in `topic-art-plan.md`.

## 1. The rules

1. **Topic first.** Every beat names the kid's topic or shows it. The journey's machinery (panels, generic knob names) stays in the background.
2. **Three chapters, two to four beats each.** The chapter names are the journey's `steps` in `shared/journeys.js`. A whole Spark is 8 to 11 beats, about 4 to 6 minutes; chapter 1 alone is a complete small win in about 90 seconds.
3. **A beat is one action and one result.** "Turn one knob. Watch what happens." One control is lit. One thing changes on the stage.
4. **Every beat ends on a true fact about the topic**, tied to what just changed.
5. **Ignite moves on.** After a beat's result, Ignite means Next. On the very last beat, Ignite is the Spark's own big reveal.
6. **The AI writes words and picks from menus.** Beats, their order, their controls and their "done" checks are code.
7. **No fail states, no timers.** A wrong try gets a hint. A stuck kid gets "Skip" after 45 seconds.

## 2. Anatomy of a beat

| Part | What it is | Limit |
|---|---|---|
| `focus` | The one control this beat is about: `knob1..3`, `button1..4`, `buttons` (any of them), `joystick`, `ignite` | one |
| `try` | What to do, naming the control by its label, never the device | ≤ 8 words |
| done check | Code in the step: what counts as "they did it" (knob moved past a third of its range, a pad tapped, a place reached) | coded |
| `changed` | What happened, in the topic's words. May differ by what the kid did (`up` / `down`) | ≤ 12 words |
| `fact` | One true thing about the topic that the change shows | ≤ 20 words |

On screen: the caption shows `try`; when the done check passes, the stage shows the change, the caption switches to `changed` + `fact`, the beat dot fills, and Ignite pulses "Next".

## 3. How the topic shows up on every beat

| Where | What |
|---|---|
| Top bar | Topic picture + the Spark's title, always. |
| Stage | The topic itself: the drawn hero where it moves or reshapes, the topic picture where it only needs to be seen, the topic's real place in Explore It. A picture badge in the corner whenever the hero is drawn. |
| Caption | `try` and `changed` use the topic's own words ("a longer shark", not "the shape got longer"). The fact is about the topic. |
| Controller strip | Control names and low/high words come from the topic ("Short ↔ Long", "Tiger stripes"), never generic ("Knob 1", "Pattern 2"). |
| Collectibles, goals, rounds | Named for the topic (shark teeth, not "sparks") when the AI gives a word; the default is the Spark mark. |
| Finish card | What the kid made, plus three of the facts they met. |

## 4. Shared pieces every journey uses

| Piece | File (after Phase 2) | The journey supplies |
|---|---|---|
| Step host: chapters, beats, lock, Next, Skip, Overview, Finish card | `studio/src/journeys/step-host.js` | three step functions |
| Stage frame + topic badge + canvas description | `studio/src/ui/stage.js` | a canvas or DOM node, a `describe()` function |
| Caption (try ▸ changed + fact, read-aloud) | `studio/src/ui/caption.js` | nothing; the host fills it from the beat |
| Controller strip | `studio/src/ui/controls.js` | `spark.controls`, which controls the chapter uses |
| Side slot (progress and facts only) | `studio/src/ui/side-list.js` | a list of items and their done state, or nothing |
| Topic picture | `shared/topic-art.js`, `studio/src/ui/topic-picture.js` | nothing |
| Drawn hero | `shared/assets/*`, `studio/src/assets/render.js` | the role it needs |
| Motion and sound guards | `motionOK()`, `armAudio()` | must read them |

A journey never builds its own panels of controls, its own caption, its own progress bar or its own "getting ready" message.

## 5. Data shape

Beats are **derived, not stored**. Each journey has one pure function:

```js
// shared/<journey>/beats.js
// beatsFor(spark) -> [chapter1Beats, chapter2Beats, chapter3Beats]
// Each beat: { id, focus, try, changed, fact }   (changed may be { up, down })
export function beatsFor(spark) { … }
```

- It reads the words already in the Spark (`content`, `controls`, `steps`) and falls back to coded default lines when a field is missing. So **old saves and share links load unchanged**, and the Spark format stays `spark/1`.
- It runs in the browser and in tests. `tests/beats.test.js` checks every journey: 3 chapters, 2 to 4 beats each, every beat has all five parts within the word limits, for every offline starter.
- Chapter 1's beats use only `/api/draft` fields. Chapters 2 and 3 may use `spark.steps` (from `/api/steps`) and must have fallbacks for when it hasn't arrived.

What the AI fills (all strings, all optional to old saves, all clamped by `normalize`):

| Journey | Already there, reused | New optional fields |
|---|---|---|
| Change It | `content.tryThis`, each knob's `low`, `high`, `up`, `down` (the up/down lines already carry a fact), `content.fact`, `steps` sparks facts and match rounds | `content.look` (≤ 20 words: a fact for the "pick a look" beat); `steps.collect` (a word for what to collect, e.g. "teeth") |
| Hear It | pads, pedals, match rounds | `content.facts` (3 short facts about the topic's sound, for Play it), `steps.match[i].fact` (approved Dec 6) |
| Explore It | `content.goals` with "why", landmarks with facts, clues with "why" | none |
| Build It | parts with jobs, test, what-if | none |

Step code talks to the host through `ctx` (additions in bold):

```
ctx.spark, ctx.index, ctx.stepsReady, ctx.saveMade(p), ctx.next()   as today
ctx.beat            the current beat { id, focus, try, changed, fact }
ctx.beatDone(key?)  the beat's result happened (key picks changed.up / changed.down)
ctx.onBeat(fn)      called when the beat changes, so the step can set up the stage
ctx.done(), ctx.isDone()   kept: done() is called by the host when the chapter's last beat is done
```

Saved Sparks (`spark.made` present) open with every chapter and beat done, free to roam, as today's `restoreSaved`.

## 6. Worked examples

`${…}` comes from the Spark. Facts shown are examples of the kind of line, not vetted content.

### Change It (sharks: "Shark Shape Lab")

| Chapter | Beat | Focus | Try | Result |
|---|---|---|---|---|
| **Make it** | 1 | knob 1 | Turn ${knob1} up. | ${knob1.up} ("Longer! The whale shark grows longer than a school bus.") |
| | 2 | knob 2 | Now turn ${knob2}. | ${knob2.up} or ${knob2.down} |
| | 3 | knob 3 | Try ${knob3}. | ${knob3.up} or ${knob3.down} |
| | 4 | buttons | Pick a look. | "${button label}!" + ${content.look} |
| **Move it** | 1 | joystick | Roll your ${thing}. | It rolls. + sparks fact 1 |
| | 2 | button 1 | Now hop! | It hops. + sparks fact 2 |
| | 3 | joystick | Touch all 3 ${collect}. | "All 3!" + sparks fact 3 |
| **Show it** | 1 to 3 | the round's knob | ${round.say} | "Got it!" + the round's fact |
| | 4 | Ignite | Press ${ignite.label}! | The reveal, then the Finish card |

Changes from today: the three knobs are met one at a time instead of all at once; the look buttons get their own beat; the two side panels are gone; "Before" is a button on the stage.

### Hear It (thunderstorms)

| Chapter | Beat | Focus | Try | Result |
|---|---|---|---|---|
| **Play it** | 1 | button 1 (the topic's voice) | Tap ${pad1}. | The picture jumps, the wave draws. + fact 1 |
| | 2 | buttons | Tap another sound. | A different wave. "Every sound has its own shape." + fact 2 |
| | 3 | knob 1 | Turn ${knob1} up. | The wave squeezes or stretches. + fact 3 |
| **Stack it** | 1 | buttons | Drop one sound. | It plays in the loop. |
| | 2 | joystick | Move down. Fill lane 2. | Two sounds at once. |
| | 3 | joystick | Fill lane 3. | "That's a song!" |
| | 4 | knob (tempo) | Turn ${tempo knob}. | The song speeds up or slows. |
| **Match it** | 1 to 3 | the round's control | ${round.say} | "You copied it!" + ${round.fact} |
| | 4 | Ignite | Press ${ignite.label}! | The whole song plays, then the Finish card |

The four pads on the stage move into the strip's four buttons (they were the same controls twice).

### Explore It (the Moon)

| Chapter | Beat | Focus | Try | Result |
|---|---|---|---|---|
| **Shape it** | 1 to 3 | the goal's knob or button | ${goal.say} ("Turn Seas down.") | "Yes!" + ${goal.why} |
| **Walk it** | 1 to 4 | joystick | Walk to ${place}. | A stamp + the place's fact |
| **Find it** | 1 to 3 | joystick | ${clue} | "Yes, ${place}!" + ${clue.why} |
| | 4 | Ignite | Press ${ignite.label}! | The finale, then the Finish card (the postcard) |

Explore It was already close to this. The changes: goals, stamps and clues move to the side slot as progress; the journal's copies of the feature buttons go; each place and clue is a beat with dots.

### Build It (in brief)

Meet the parts: one beat per part (3), buttons pick the part. Build it: one beat per part added (3). Test it: run the test (Ignite), guess what happens without a part (buttons), watch (Ignite), then the Finish card.

### Catch It (placeholder until its purpose is decided)

Tune it: one beat per knob (3). Catch it: move (joystick), catch three, dodge one. Beat it: three rounds, then the reveal. No new layout pieces needed.

## 7. Checklist for adding a journey

1. Add it to `shared/journeys.js` (name, three chapter names, icon, short kid line, `built: false` until it plays end to end).
2. Write `shared/<journey>/menu.js`: every behavior the AI or Remix can pick. If it isn't on the menu, it can't happen.
3. Write `normalize.js` (body, steps, made), `offline.js` (starters that pass `normalize`), and the prompt + schema built from the menu.
4. Write `beats.js`: `beatsFor(spark)`, 2 to 4 beats per chapter, defaults for every line.
5. List its roles in `shared/assets/menu.js` `ROLES` and decide per chapter: drawn hero (moves or reshapes) or topic picture (only seen).
6. Write three step functions. Each one builds a stage, a `describe()` text, optional side-slot items, and done checks that call `ctx.beatDone()`. Nothing else: no panels of controls, no caption, no progress UI.
7. Map every action to the Spark-Plug and make sure the same action works by keyboard and touch. Dragging always has a tap alternative.
8. Every sound has a visual; every animation checks `motionOK()`.
9. Add a Remix section built from the menu.
10. Tests: menu and normalize round-trips, every offline starter, `beats.test.js`, and the journey's own logic.
11. Check a starter at 1280×800 (no scrolling), 375×812, keyboard only, with Bigger text on, with reduced motion on.
12. Add the starter's topic to the recognizability list (`topic-art-plan.md`) and flip `built: true`.
