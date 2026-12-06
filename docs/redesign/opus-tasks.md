# Redesign: tasks left after the foundation (handoff 07, Phase 3)

Written Dec 6, 2026, on branch `studio-flow-a11y`. Each task is small and can be done and checked alone. Do them in order within a group; groups A to C matter most.

**Read first:** `07-studio-flow-ui-a11y-spec.md` (the design), `journey-template-v2.md` (chapters and beats), `topic-art-plan.md` (pictures). **Copy from:** `studio/src/journeys/change-it/step-make.js` and `shared/change-it/beats.js`. That step is the reference for every play screen.

**Rules for every task**
- Never call Spark an "app". The AI only returns data from coded menus; `normalize` re-checks it. Old saves must still load.
- Controls live only in the controller strip (`ui/controls.js`). No side panel may repeat a control. The side area is for progress and facts.
- One caption per step: `ctx.caption` (`ui/caption.js`). Don't build another.
- Use the new tokens (`--glass`, `--outline`, `--radius-card`, `--radius-control`, `--elev`). Dashed borders only for empty states and "match this" outlines.
- No Claude attribution in commits, PRs or files. Commit as Declan. Don't open PRs.
- Don't run AI drafting to test. Use `npm run dev` with no key (offline starters).
- After each task: `npm test`, `npx vite build`, then look at it at **1280×800** and **375×812**, by keyboard only, with Bigger text on (Menu ▸ Bigger text).

**How to check a play screen** (used by many tasks below): open `#/ask`, type the topic, Enter, "Let's go". At 1280×800 the page must not scroll. The lit control must match the caption. Keys: knobs `Q/W`, `A/S`, `Z/X`; buttons `1` to `4`; Ignite `Enter`; joystick `J L I K`.

---

## What the foundation already does (don't redo)

| Piece | File |
|---|---|
| Tokens: one glass, outline = pressable, new background, legacy aliases | `studio/src/styles/tokens.css`, top of `app.css` |
| Top bar + Menu (kid items, Grown-ups group); rail and tab bar removed | `ui/shell.js`, `ui/menu.js` |
| Step host: chapter strip, lock with a reason, beats, Next, Skip (45 s), finish card | `journeys/step-host.js` |
| Controller strip: dots, words, letters, lit control, Ignite "Next" | `ui/controls.js` |
| Caption: Try this ▸ What changed + fact, read aloud | `ui/caption.js` |
| Change It · Make it in beats, stage as hero, no side panels | `journeys/change-it/step-make.js`, `shared/change-it/beats.js` |
| Topic picture on every Spark (`spark.icon`), with fallbacks and migration | `shared/spark-format.js` (`iconFor`), `ui/topic-picture.js` |
| Ask (one box, six ideas with pictures, tricky-topic message) | `screens/ask.js` |
| Making ▸ journey overview ▸ AI-failure card, in one screen | `screens/build.js` |
| Ranked, Soon, Try another, Sorting removed (routes redirect) | `main.js` |
| One live region, per-screen titles, skip link first, Station status, `robots.txt` | `index.html`, `lib/dom.js`, `lib/router.js`, `screens/station.js` |

Steps that haven't been re-cut still work: they pass no beats, call `ctx.done()` as before, and the host shows "Next" (or "Finish") in the chapter strip.

---

## A. Re-cut the remaining steps into beats

For each: write or extend `shared/<journey>/beats.js` (`beatsFor(spark)` returns three lists; replace the `null`), pass it from the journey's `board.js` as `beats`, then change the step to the reference layout: `h("div", { class: "step step--beats" }, stage, ctx.caption.el, strip.el)`. Call `ctx.beatDone()` when the beat's result happens, `ctx.ignite()` from the strip's `onIgnite`, and light controls in `ctx.onBeat`. Delete the step's own caption, "First, …" lines and side panels of controls. Add the journey to `tests/redesign.test.js` (2 to 4 beats per chapter, every beat complete, for every offline starter).

**A1. Change It · Move it** (`step-move.js`). Beats: roll (joystick), hop (button 1), touch all 3 sparks (joystick). Facts come from `spark.steps.move.facts`. The spark counter stays on the stage. Check: sharks; each beat lights one control; no scrolling at 1280×800.

**A2. Change It · Show it** (`step-show.js`). Beats: the 3 match rounds (the round's knob lit; keep "Skip this one" by wiring it to the caption's Skip), then Ignite = the reveal, then the host's finish card. Remove the "MATCH IT" side panel; round progress is the beat dots. When done, remove `learned` from `shared/change-it/beats.js` if the facts now arrive through beats.

**A3. Hear It · Play it** (`step-play.js`). The four pads on the stage are the same controls as the strip's four buttons: remove the pad row and the pedal row; the topic picture and wave stay on the stage. Beats: tap the topic's voice (button 1), tap another sound, turn knob 1. Add `content.facts` (3 short true facts, optional, clamped in `shared/hear-it/normalize.js`, with fallbacks) and ask for them in the Hear It prompt. Check: thunderstorms; every sound still draws a wave and hops the picture.

**A4. Hear It · Stack it** (`step-stack.js`). Beats: drop one sound, fill lane 2, fill lane 3, turn the tempo knob. The grid cursor must be visible (yellow + navy).

**A5. Hear It · Match it** (`step-match.js`). Beats: 3 rounds, then Ignite plays the whole song, then the finish card. Add `steps.match[i].fact` (optional) so each round teaches a topic fact (approved Dec 6).

**A6. Explore It · Shape it** (`step-shape.js`). Beats = the 3 "Make it real" goals. The side slot lists the goals as progress only; **remove the feature-button list from the side panel** (the strip has those buttons).

**A7. Explore It · Walk it** (`step-walk.js`). Beats = the 4 places. The side slot is the field journal: 4 stamps with the fact each taught; an unvisited stamp is also a "Go to" button (keep it: it's the single-pointer alternative to walking).

**A8. Explore It · Find it** (`step-find.js`). Beats = the 3 clues, then the finale. "Show me" becomes button A in the strip. The postcard becomes the host's finish card (pass the map and stamps through a new optional `finishExtra` on `stepHost`).

**A9. Build It** (`step-meet.js`, `step-build.js`, `step-test.js`). Meet: one beat per part. Build: one beat per part added. Test: run, guess, watch. Side slot: parts met / added, guess and result.

**A10. Side slot.** Build the shared `ui/side-list.js` (a labeled list of items with done state, 240px beside the stage, a row of chips under the caption on phones) while doing A6, and reuse it in A7 to A9. Add `.step--beats.has-side` to `app.css`.

**A11. One "getting ready" line.** When a chapter needs `stepsReady`, the host should show "Getting your next part ready…" in the caption until it resolves. Remove each step's own "Getting … ready" strings.

**A12. Hide unused controls.** Add `show: { stick, knobs, buttons, ignite }` to `controlStrip` so a chapter draws only the controls it uses (Move it: no knobs). Switch `.strip` to a layout that closes the gaps.

**A13. Catch It notes** (don't build; its purpose is undecided). When it's built, follow `journey-template-v2.md` section 7. It needs no new layout pieces.

---

## B. Topic art (finish `topic-art-plan.md`)

**B1. Picture words from the AI.** Add `art` (one or two plain words) to the classify result in `shared/prompts.js` and `normalizeClassify`; pass it into `createSpark` and put it first in `iconFor`'s list. Offline is unchanged.

**B2. Known picture gaps.** `pottery` has no picture (falls back to the journey icon); `a water bottle` shows a lotion bottle. Add better aliases in `shared/topic-art.js` where a library picture fits, and list the rest in `recognizability.md`.

**B3. Topic presets.** `shared/assets/topics.js` with hand-tuned assets (start with shark, cat, rocket, volcano, bus; then the list in the plan), `applyTopicPreset` used only at draft time (`screens/build.js` and `shared/offline.js`'s `template()`), keeping the AI's colors. Today an offline topic without a starter (e.g. volcanoes) draws a generic blob with a face: presets fix that. Test: every preset passes `normalizeAsset`; old fixtures normalize to the same asset.

**B4. New parts** in `shared/assets/menu.js` + `studio/src/assets/render.js`: start with `stripes` and `teeth`, then the rest in the plan. Each needs drawing code and a line in `shared/assets/prompt.js`.

**B5. Composition rules and `band`** in `shared/assets/normalize.js` (plan section 3, items 3 and 4).

**B6. Echo the picture's colors.** Build script that writes `shared/topic-art-colors.js`; use it for offline and preset default colors.

**B7. Supporting pictures.** Optional picture words for Change It collectibles, Explore It landmarks and finds, Build It parts.

**B8. The 20-topic test.** `npm run art-sheet` (a small script that renders the two contact sheets with no labels), then `docs/redesign/recognizability.md` with the pass/fail table. Offline first. Then one small AI batch of the same 20 topics saved as fixtures (ask Declan before spending on it).

---

## C. Remaining screens

**C1. Remix** (`screens/remix.js`, each journey's `remix.js`). Three sections with icon tabs: Looks · Controls · Way to play. Keep the legend (add a ✎ mark so "You changed this" isn't color alone). Add an "AI's idea" button on each changed field. "Save to today's gallery" becomes "Save it". Journey switch (`ui/journey-switch.js`) lists built journeys only, each with icon, name and its `kid` line; `bestFit` shows as "${journey} would fit too. It's coming soon." One column under 900px.

**C2. Today's Sparks + Take home** (`screens/gallery.js`). Cards: picture, title, journey pill, no buttons. Tapping a card opens the Spark sheet (Play · Change it · Take home). Take home: QR, code, "Scan it to take your Spark home.", then "All done, next explorer!". Empty state per the spec. Remove the side card, the dashed "Make a new Spark" tile, the share-code accordion (keep the code box reachable from Menu ▸ Grown-ups ▸ Open a share code, via `menuIntent`), and the two explainer paragraphs. Heading becomes "Today's Sparks".

**C3. Failure screens** (`screens/open.js`). Use the spec's strings (section 2.7) and one message-card style.

**C4. Station** (`screens/station.js`). Layout tidy only; the status fix is done.

**C5. Mascot** (Declan said yes to a small, unnamed one). The hemisphere with a face (`friendlyFace()` in `ui/icons.js` is the start), three expressions: waiting, cheering, oops. Use on Making (when there's no topic picture), the AI-failure card, empty Today's Sparks, and the finish card's corner. Never on a stage. Still under reduced motion.

**C6. Dead code.** Remove `/api/rank` + `rankTopic` + `offlineRank` + `shared/rank.js`'s ranking parts (keep `cleanTopic`, `looksUnsafe`, `normalizeClassify`), `.jump*` and `.accordion*` styles if unused, `ui/accordion.js` if unused, `fitWord` in `shared/journeys.js`, and the legacy token aliases in `tokens.css` once no stylesheet uses them (`grep -n "radius-sm\|radius-md\|radius-lg\|radius-xl\|glass-strong\|sky-glass\|elev-1\|elev-2" studio/src/styles/app.css`). Update `CLAUDE.md`'s `functions/api/` row.

**C7. Docs links.** Menu ▸ Grown-ups ▸ Docs and Design system point to `/docs/` and `/docs/design.html`. Check they resolve on the branch preview; if the docs site isn't copied into `dist`, either copy it in the build or point the links at the published docs URL.

---

## D. Accessibility left to do

**D1. Canvas descriptions.** Every stage gets `role="img"` and a description that follows what the kid made (model: `describe()` in `step-make.js`, `describeWorld` in Explore It).

**D2. Reduced motion in canvases.** Read `motionOK()` (`lib/dom.js`) in p5, Matter.js, Phaser and Tone.js visuals and in every Ignite reveal (a reveal becomes a fade to its end state). The CSS side is done.

**D3. Sound always has a visual.** Walk Hear It: every pad, topic clip, pedal change and the full song must move something on screen; `sfx` effects must pair with a visible change.

**D4. Focus inside canvases.** Stack it's grid cursor, Build it's part, Explore It's walker: draw a yellow + navy marker where the action is.

**D5. Read aloud.** The caption's button speaks the caption. Extend it to goals, clues and the finish card's facts. Pick a calm voice and rate if the browser offers a choice.

**D6. Automated pass.** Run Lighthouse (desktop and mobile) on Ask, Play and Today's Sparks on the branch preview; accessibility and best practices must be 100. Run one Axe scan on the same three. Fix what they find. (Neither was run during the foundation work: this container has no Lighthouse or Axe. A scripted check found every control named, labels inside names, one `h1` per screen and no target under 44px on Ask, the overview, Play and the Menu.)

**D7. 200% zoom.** Check Ask, Play and Remix at 200% browser zoom at 1280×800: nothing clipped, no sideways scroll.

**D8. Screen reader walk.** VoiceOver on Ask ▸ Making ▸ Play (one beat) ▸ finish ▸ Today's Sparks. The caption and the Making phase line should be read once each.

---

## E. Component state matrix

Fill this table in `docs/redesign/components.md`, then fix any state that's missing in `app.css`. States: default, hover, focus (the yellow + navy ring), pressed, disabled or locked, done.

| Component | Class | Notes |
|---|---|---|
| Primary button | `.cta`, `.btn-primary` | merge `.cta--xl` into `.cta--kid` |
| Secondary button | `.btn` | disabled has no dashed border now |
| Chip | `.chip` | `.is-highlight` = picked by Knob 1 |
| Pill | `.pill--journey`, `--ai`, `--starter` | not pressable: no outline, no hover |
| Chapter pill | `.chapter` | current, done, locked (`aria-disabled`) |
| Knob card | `.ctl-knob` | lit (`.is-focus`), quiet, word `.is-near` |
| Button card | `.plug-btn` | pressed (`aria-pressed`), `.is-down` |
| Joystick, Ignite | `.ctl-stick`, `.ignite-ctl` | Ignite `.is-ready` |
| Caption | `.cap` | try, changed + fact, with Next, with Skip |
| Card | `.card`, `--feature`, `--ai`, `--inset` | decide if `--inset` is still needed |
| Menu item | `.menu__item` | current page, pressed (Bigger text) |
| Message card, empty state, toast | `.message-card`, `.empty`, `.toast` | |
| Chapter card | `.chapcard` | unknown ("?") and known |

---

## F. Final passes

**F1. Four sizes.** Every screen at 1440×900, 1280×800, 768×1024, 375×812. Play must not scroll at the first two.

**F2. Demo path.** Record the path from the handoff (section 4): Ask ▸ the draft appearing ▸ Play (one control changing one thing) ▸ Remix (change something the AI chose) ▸ Save / Take home ▸ a second topic, or the AI-failure card. To see the failure card offline, stop the dev server's `/api` (or throw in `draftSpark`) for one run. Each beat should read clearly on camera at 1280×800.

**F3. Copy check.** Compare every screen to the copy deck (spec section 5); count the chrome words on a Play screen (about 25 or fewer, captions aside).

**F4. Playtest script** (one page, `docs/redesign/playtest-script.md`):
- Consent: a parent or guardian present and agreeing, the child also says yes, no names recorded, stop whenever the child wants.
- Tasks at the station (say as little as possible): 1. "Make something about a thing you like." 2. "Can you make it look different?" 3. "What did the big orange button do?" 4. "Can you change something the computer chose?" (Remix) 5. "Show me how you'd take it home."
- Watch for: do they find the lit control without help; do they read or skip the caption; do they notice the fact; where do they stall for more than 10 seconds; do they try to tap the stage; do they say the topic's name when they see the picture (the 2-second test with real kids).
- Then Declan's questions: (1) Tell me about the last time you wanted to try something new. What happened? (2) What made it hard to start? What helped? (3) When you get curious about something, what do you do next? (4) Have you ever stopped doing something because you felt bad at it? What would have kept you going? (5) After trying it: what did you expect to happen when you turned a knob? What would you want to make next?
- Write down what happened, not what you hoped. Until this runs, the redesign rests on heuristics, not on kids.

**F5. Wrap up.** Update `docs/redesign/pr-description.md` and the `CLAUDE.md` status line with what you finished.
