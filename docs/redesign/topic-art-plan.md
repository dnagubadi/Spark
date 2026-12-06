# Topic art plan: a picture a kid names in 2 seconds

Part of the handoff 07 spec (Dec 6, 2026). The bar: **a kid names the topic within about 2 seconds of seeing it, without reading the title.** The core rule stands: the AI returns data picked from coded menus; it never writes drawing code or SVG.

## 1. Two kinds of topic art, and when each is used (the hero rule)

| | Topic picture | Drawn hero |
|---|---|---|
| What | One OpenMoji picture, chosen by word from a fixed library | The shared asset (outline, parts, colors) drawn by `studio/src/assets/render.js` |
| Good at | Instant recognition | Moving and reshaping |
| Used for | Top bar, Ask idea chips, Making, Overview, Finish card, Today's Sparks, the stage badge, Hear It's stage, collectibles, landmarks, part icons, stickers | Change It (all chapters), Build It's machine, anything a knob reshapes or physics moves |
| Rule | **Always present.** Every Spark has one. | When it's on stage, the topic picture sits beside it as a 56px badge. |

## 2. The topic picture

**Library.** The 695 OpenMoji SVGs and the matcher that `hear-it-sounds` adds (`studio/public/art/<id>.svg`, `shared/topic-art.js` with `findArt(words)` and its alias map). The AI writes a plain word or two ("great white shark" ▸ `shark`); `findArt` picks the closest picture. The AI never sees or needs the list of ids, and can't name a file that doesn't exist. This is why the plan depends on `hear-it-sounds` being merged.

**Where it lives in a Spark.** A new optional top-level field:

```
"icon": "shark"        // an id from the library; always re-checked
```

`normalizeSpark` sets it, in this order: a valid `icon` already on the Spark ▸ `findArt` of the AI's picture words (a new `art` string in the classify result, so the picture is known before the draft) ▸ Hear It's older `content.art` ▸ `findArt(topic)` ▸ the journey's own icon. So it never fails, works offline, and old saves and share links get a picture on load. Hear It reads `spark.icon` from then on.

**Supporting pictures.** Journeys may ask for words for small things, each resolved by `findArt` and clamped the same way: Change It `steps.collect`, Explore It landmarks and the thing to find, Build It parts. Missing or unmatched words fall back to the Spark mark or the journey's current drawing.

**No match.** If `findArt` finds nothing that fits, the Spark uses the journey icon as the badge and the drawn hero carries the topic. These topics are logged in the recognizability test so aliases can be added.

**Kept as is.** The SVGs are shown unmodified (no recoloring, no cropping), which keeps the license simple.

## 3. Making the drawn hero recognizable

In order of payoff:

1. **Topic presets.** About 40 hand-tuned assets for the most common kid topics, in a new `shared/assets/topics.js`: full profile, orientation, aspect, parts with positions, colors. Starter list: shark, fish, whale, dolphin, turtle, octopus, cat, dog, horse, lion, elephant, rabbit, bird, butterfly, bee, snake, dinosaur, dragon, rocket, car, bus, train, plane, boat, bike, skateboard, robot, volcano, tree, flower, mushroom, house, castle, guitar, drum, cake, pizza, ice cream, bottle, cup. When a new draft comes back (AI or offline) and the asset's `name` or the topic matches a preset, the draft step swaps in the preset's outline and parts and keeps the AI's colors, because a hand-tuned outline beats a guessed one. Presets are added to `PRESETS`, so the AI can also pick one by name.
2. **More parts** in `shared/assets/menu.js` and the renderer (each needs drawing code): `trunk`, `beak`, `whiskers`, `tentacles`, `arms`, `teeth`, `shell`, `stripes` and `spots` (body markings), `petals`, `strings`, `roof`, `door`, `crater`. `MAX_PARTS` stays 4 for AI and Remix; presets may use up to 6.
3. **Composition rules** in `normalizeAsset`: a face goes at the front or top unless a preset says otherwise; paired parts (ears, wings, fins, wheels) are drawn as pairs; each part's `at` is pulled to within 0.15 of its usual spot from the menu; one of each kind; existing `CLASHES` kept; a lying asset always faces right.
4. **A second color region.** `belly` already exists; add an optional `band` (a stripe of the accent color across the body: bus windows band, bee stripes, rocket ring) with `at` and width clamped.
5. **Echo the picture.** A build script reads each OpenMoji SVG's two most used fill colors into `shared/topic-art-colors.js`. Offline starters and presets default to those colors, so the drawn hero and the badge look like the same thing.

Old saves: the preset swap happens once, when a Spark is drafted, never when one is loaded. Saved Sparks and share links keep the exact asset they were saved with, so they render as before.

## 4. Schema and menu changes (all optional fields, all clamped)

| File | Change |
|---|---|
| `shared/spark-format.js` | `icon` (top level). Migration from `content.art`. |
| `shared/prompts.js` (classify) | Add `art`: "one or two plain words for a picture of the topic". |
| `shared/assets/menu.js` | New parts; `band`; topic presets in `PRESETS`. |
| `shared/assets/topics.js` (new) | The hand-tuned presets. |
| `shared/assets/normalize.js` | Composition rules, `band` clamp. A separate `applyTopicPreset` used only at draft time. |
| `shared/assets/prompt.js` | Tell the AI to prefer a topic preset when one fits; list new parts. |
| `studio/src/assets/render.js` | Draw new parts and `band`. |
| `shared/change-it/*`, `shared/explore-it/*`, `shared/build-it/*` | Optional picture words for collectibles, landmarks, parts. |
| `tests/` | `topic-art.test.js`: every starter topic and every idea chip resolves to a picture; every preset passes `normalizeAsset`; old fixture Sparks still normalize to the same asset. |

## 5. Licensing and credits

- **OpenMoji** pictures are CC BY-SA 4.0. Credit as `hear-it-sounds` does: `CREDITS.md` in the repo and `/credits.txt` on the site. This redesign adds a visible **Credits** link in the menu's Grown-ups group, since the pictures are now on every screen.
- Share-alike applies to changed versions of the pictures. Spark shows them unchanged; if a picture is ever edited, the edited file must be shared under the same license and noted in `CREDITS.md`.
- No other third-party art is added by this plan. Presets, parts and the mascot are Spark's own drawing code.

## 6. The 20-topic recognizability test

**Topics** (chosen to span the journeys and the hard cases): sharks, volcanoes, cats, the Moon, pizza, dinosaurs, rockets, skateboards, sea turtles, thunderstorms, drums, guitars, robots, rollercoasters, butterflies, trains, rainforests, pottery, a water bottle, soccer.

**How it runs.** A script (`npm run art-sheet`) draws a contact sheet for each topic's offline Spark: the topic picture at 160px and the drawn hero at 320px, on the cream stage, **with no title or label**. Two sheets: pictures, and drawn heroes.

**Who judges.** Until kid playtests happen, this is a stand-in: Declan plus at least two people who haven't seen the list look at each tile for about 2 seconds and say what it is. Record it as a table in `docs/redesign/recognizability.md` (topic, picture pass/fail, hero pass/fail, what people said). It is not a kid finding and must not be reported as one. The same sheet goes into the playtest script later.

**Pass criteria.**

| | Pass | If it fails |
|---|---|---|
| Topic picture | 18 of 20 named correctly (a close synonym counts: "tortoise" for sea turtle doesn't, "turtle" does) | Add an alias or choose a better picture; topics with no fitting picture are listed as known gaps |
| Drawn hero | 14 of 20 named correctly | Add or tune a preset; until it passes, that topic's hero always shows the badge (it does anyway) |
| Any tile named as something wrong and confusing | 0 | Fix before the demo |

**Then AI topics.** After the offline sheet passes, one small batch with AI on: the same 20 topics, classify + draft only, saved as fixtures so the sheet can be redrawn without new calls. Same criteria.

## 7. What is built so far (Dec 6)

`icon` on the Spark with its fallback chain and migration (`iconFor` in `shared/spark-format.js`); the topic picture component (`studio/src/ui/topic-picture.js`); the picture in the top bar, on Ask's idea chips, on Making, the overview, the finish card, Today's Sparks cards and as the stage badge on Change It Make it; the Credits link in the Menu; two matcher fixes ("sea turtles" finds the turtle, "rollercoasters" finds the roller coaster). On the 20 test topics the matcher finds a fitting picture for 18; `pottery` has none and `a water bottle` gets a lotion bottle.

Not built yet: the AI naming the picture, presets, new parts, composition rules, `band`, color echo, supporting pictures and the recognizability sheets. They are tasks B1 to B8 in `opus-tasks.md`.
