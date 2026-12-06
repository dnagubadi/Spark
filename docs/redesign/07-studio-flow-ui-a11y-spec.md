# Spark Studio redesign: flow, UI, journeys and accessibility (handoff 07 spec)

Phase 1 of handoff 07, written Dec 6, 2026 and approved by Declan the same day. The shared foundation (Phase 2) is built on this branch; section 9 lists what exists and `opus-tasks.md` lists what's left.

Companion files (same folder):
- `journey-template-v2.md`: chapters and beats, the pattern every journey follows, the new-journey checklist.
- `topic-art-plan.md`: how a topic becomes a picture a kid names in 2 seconds.

This spec rests on the audit in handoff 07, the design rules and published kid-UX guidance. **No kids have tested Spark yet**, so nothing here is a user finding.

---

## 0. The ten decisions (read this first)

| # | Decision | Why |
|---|---|---|
| 1 | **Primary age band: 8 to 10.** | Reads short sentences, can turn a knob and predict. Younger kids get by on icons and read-aloud; older kids get depth in Remix. |
| 2 | **3 chapters, 2 to 4 beats each.** A beat is one action and one result. Chapter names stay (Make it · Move it · Show it). | Declan's "more step by step". Keeps `journeys.js`, `steps` data and saved Sparks compatible. |
| 3 | **One Play layout for every journey:** top bar, chapter strip, stage, caption, controller strip. Fits 1280×800 with no scrolling. | One thing to learn, one thing to build. Catch It drops in. |
| 4 | **Controls live only in the controller strip.** Side panels of sliders, swatches and feature buttons are removed. | Fixes the biggest "sloppy" cause (audit 3.1). The strip is also the Spark-Plug legend. |
| 5 | **One caption under the stage:** "Try this", then "What changed" plus one true topic fact. | One home for teaching, in every journey. |
| 6 | **The topic picture (OpenMoji, picked by word) is on every screen**: top bar, loading, overview, finish, Today's Sparks. The drawn asset is used where the topic must move or reshape. | The hero rule. Topic first, formula in the background. |
| 7 | **No rail and no tab bar. One top bar and one menu.** Kid items: New Spark, Play, Remix, Today's Sparks, Bigger text. A labeled "Grown-ups" group holds the rest. | "Navigation hidden until needed". Also removes the phone tab bar that covers content. |
| 8 | **Ranked, Soon and Try another stop being screens.** Ask shows the "tricky topic" message itself. Loading is one screen that turns into the journey overview. | The journey is auto-picked, so these are leftovers. |
| 9 | **One surface: frosted glass, 86% cream. A navy outline means "you can press this".** The desert wallpaper is replaced by drifting orange and blue shapes that go still and pale behind Play. | Keeps the frost Declan likes, makes it one recipe, fixes contrast. |
| 10 | **Chapters lock forward and say why.** Finished chapters can be revisited freely. A quiet "Skip" appears if a kid is stuck. | Later chapters use what the kid made earlier, and their words arrive in the background. |

**Status:** approved by Declan on Dec 6. Section 9 says what is built and where the build differs.

---

## 1. Flow map

```
#/ask ──Spark it / Ignite──▶ #/build (Making) ──draft ready──▶ Overview (inside #/build)
  ▲  ▲                          │                                   │ Let's go / Ignite
  │  └── tricky or unsafe ──────┤                                   ▼
  │      (Ask shows the message)│ AI failed                    #/play/:id
  │                             ▼                               chapter 1 ▸ beats
  │                        "Starter Spark" card                 chapter 2 ▸ beats
  │                        Play it ▸ offline starter            chapter 3 ▸ beats
  │                                                                  │ last beat: Ignite reveal
  │                                                                  ▼
  │                                                             Finish card (inside Play)
  │                                    ┌── Save ────────────────────┤
  │                                    ▼                            │ Change it
  │                              #/sparks (Today's Sparks)          ▼
  │                                    │ tap a Spark           #/remix/:id ──Play it──▶ #/play/:id
  │                                    ▼                            └ "Try it another way" = journey switch
  │                              Spark sheet: Play · Change it · Take home
  │                                    │ Take home: QR + share code
  └──── "All done, next explorer!" ◀───┘        (also: 2 quiet minutes, with "Still exploring?")

Grown-ups menu: #/station · Open a share code (#/code/:code, #/open/:packed) · Jump to (Ctrl K) · Docs · Design system · Credits
```

### Routes

| Route | Fate | Notes |
|---|---|---|
| `/ask` | Keep | Also shows the tricky-topic message (state, not a route). Input is cleared every time Ask opens. |
| `/sorting` | **Merge into `/build`** | Classify and draft become two phases of one Making screen. `/sorting` redirects to `/build`. |
| `/ranked` | **Remove** | Journey is auto-picked since Dec 4. Redirects to `/ask`. `session.rank` and `/api/rank` are no longer read by the studio (leave the function; removing it is an Opus task). |
| `/try-another` | **Merge into `/ask`** | Redirects to `/ask` with the tricky message showing. |
| `/soon/:journey` | **Remove** | If the best fit isn't built, the best built journey plays and `spark.bestFit` is shown in Remix ("Catch It would fit too. It's coming soon."). Redirects to `/ask`. |
| `/build/:journey` | Keep, `:journey` optional | Making, then Overview. |
| `/play/:id` | Keep | Overview is skipped for saved Sparks. Finish card lives here. |
| `/remix/:id` | Keep | Journey switching lives here only. |
| `/sparks`, `/sparks/:id` | Keep | `/sparks/:id` opens that Spark's sheet. |
| `/open/:packed`, `/code/:code` | Keep | Unchanged behavior, new failure card. |
| `/station` | Keep | Grown-ups menu only. |

### Special paths

| Path | What happens |
|---|---|
| **Offline / branch preview** | Same flow. Making is short (no wait), the Spark is a starter. No "Offline draft" badge on Play; the source is shown honestly on the Overview, the Finish card and Remix as a "Starter Spark" pill (AI Sparks show "AI drafted this"). |
| **AI failure** (draft errors or times out at 30 s) | One card on the Making screen: "Spark's AI is taking a nap. Here's a starter Spark instead!" Primary: **Play it** (offline starter for the same topic). Secondary: **Try another topic**. Never a dead end. |
| **Tricky or not kid-safe topic** | Back on Ask, input cleared, message above the ideas: "Hmm, that one's tricky. Try one of these!" The message never says why. |
| **Steps 2 and 3 not ready** | Chapter 2 opens with the caption "Getting your next part ready…" and falls back to offline steps after 8 s (today each step shows its own "Getting … ready" line; one shared line replaces them). |
| **Idle reset** | Unchanged: warning at 2 quiet minutes, "I'm still here" cancels. |
| **Journey switch** | Remix ▸ "Try it another way" lists built journeys with icon, name and what you do. Unbuilt journeys are not listed. |
| **Station** | Grown-ups menu ▸ Station. Status region fixed (section 6). |

---

## 2. Screen specs

Sizes: kiosk 1440×900, laptop 1280×800 (the design size), tablet 768×1024, phone 375×812. Strings are final wording. "Plug" = Spark-Plug mapping.

### 2.1 Top bar and menu (every screen)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ◐ Spark Studio          [topic picture] Shark Shape Lab  (◆ Change It)   ☰ Menu │   56px
└──────────────────────────────────────────────────────────────────────────┘
```
- Left: the hemisphere mark, links to Ask (name: "Spark Studio, new Spark").
- Middle (Play, Remix only): topic picture 40px, Spark title (h1 of the screen), journey pill (icon + name).
- Right: **Menu** button (icon + the word "Menu"; on phones the word stays).
- The menu is a sheet (right side on wide screens, bottom sheet on phones), closes on Esc, traps focus, returns focus to the button.

Menu contents:

| Group | Items |
|---|---|
| (kid, no heading) | **New Spark** · **Play** · **Remix** · **Today's Sparks** · **Start over** (Play only) · **Bigger text** (switch) |
| **Grown-ups** (collapsed, labeled) | Station setup · Open a share code · Jump to… · Docs · Design system · Credits |

- Play and Remix are **not shown** until a Spark exists (no fake-disabled links).
- "Take it home" is no longer a nav item (it lives on the Spark sheet), so the "Home" label is gone.
- `Ctrl K` still opens Jump to; the keycap hint shows only for fine pointers (`@media (hover: hover) and (pointer: fine)`).

### 2.2 Ask

Purpose: type a topic. Primary action: **Spark it**. Plug: Knob 1 moves through the ideas, Ignite = Spark it.

```
1280×800                                              375×812
┌────────────────────────────────────────────┐        ┌───────────────────┐
│ ◐ Spark Studio                      ☰ Menu │        │ ◐            ☰ Menu│
│                                            │        │                   │
│        What are you [curious] about?       │        │ What are you      │
│                                            │        │ [curious] about?  │
│   ┌──────────────────────────┐ ┌────────┐  │        │ ┌───────────────┐ │
│   │ sharks, pizza, the Moon… │ │Spark it│  │        │ │ sharks, pizza…│ │
│   └──────────────────────────┘ └────────┘  │        │ └───────────────┘ │
│                                            │        │ [    Spark it   ] │
│  [🌋 volcanoes] [🏺 pottery] [🐢 sea turtles]  │        │ [🌋 volcanoes]     │
│  [🎢 rollercoasters] [⛈ thunderstorms] [🥁 drums] │     │ [🏺 pottery] …     │
└────────────────────────────────────────────┘        └───────────────────┘
```
- h1 "What are you **curious** about?" with "curious" on a yellow highlight swoosh (navy text on yellow passes).
- Input label is the h1 (`aria-labelledby`). Placeholder: "sharks, pizza, the Moon…" (short, never cut off).
- Six idea chips, each with its topic picture and 1 to 2 words. Tapping a chip **starts the Spark** (no second press).
- Removed: "Type anything…" line, the journey accordion, the Spark-Plug hint paragraph, "Saved Sparks go to…".
- Empty press: "Type something you like, or tap an idea." (in the caption line under the input, `role="status"`).
- Tricky topic: "Hmm, that one's tricky. Try one of these!" in the same line.
- Focus: no autofocus. First Tab stop is the skip link. Typing any letter while nothing is focused moves focus to the input and keeps the letter (walk-up typing still works).
- Background: lively (drifting shapes).

### 2.3 Making (loading) and Overview

Purpose: wait well, then explain the journey in context. Primary action (once ready): **Let's go**. Plug: Ignite = Let's go.

```
Making (while waiting)                          Overview (draft ready)
┌──────────────────────────────────────┐        ┌──────────────────────────────────────┐
│          [topic picture, 160px]      │        │   [topic picture]  Shark Shape Lab   │
│     Making a Spark about sharks…     │        │   (◆ Change It)  Shape it your way.  │
│                                      │        │                                      │
│  ┌────────┐ ┌────────┐ ┌────────┐    │        │  ┌────────┐ ┌────────┐ ┌────────┐    │
│  │   ?    │ │   ?    │ │   ?    │    │        │  │ 1 ✎    │ │ 2 ➜    │ │ 3 ★    │    │
│  └────────┘ └────────┘ └────────┘    │        │  │Make it │ │Move it │ │Show it │    │
│   Picking a way to play…             │        │  └────────┘ └────────┘ └────────┘    │
│                                      │        │            [  Let's go  ]            │
└──────────────────────────────────────┘        └──────────────────────────────────────┘
```
- One line: "Making a Spark about ${topic}…" (works for any typed text). Phase line under the cards, `role="status"`: "Picking a way to play…" ▸ "Drawing your Spark…" ▸ "Ready!".
- The topic picture is found from the typed words at once (no AI needed), so there is something of *theirs* on screen in the first second. It bobs gently (still under reduced motion).
- The three chapter cards start as "?" and flip to the real chapters when classify returns (about a third of the way through the wait), so the wait has a middle event.
- Overview: title, journey pill, the journey's short line (table below), three chapter cards (number, icon, name), source pill ("AI drafted this" on sky, or "Starter Spark"), **Let's go**. No auto-advance, no timer.
- Saved Sparks skip the Overview.

Journey short lines (replace `verb` where kids see journeys; `verb` stays for prompts):

| Journey | Line |
|---|---|
| Change It | Shape it your way. |
| Hear It | Play it. Stack it. Make a song. |
| Explore It | Make the place. Walk it. Find things. |
| Build It | Meet the parts. Build it. Test it. |
| Catch It | (wait for Declan's purpose decision) |

### 2.4 Play (the step host, generic for all five journeys)

Purpose: do the current beat. Primary action: the beat's one control, then **Ignite / Next**.

```
1280×800 (no scrolling; rows: 56 · 56 · flexible · 96 · 160, 8px gaps)
┌──────────────────────────────────────────────────────────────────────────┐
│ ◐   [🦈] Shark Shape Lab  (◆ Change It)                            ☰ Menu │ top bar
├──────────────────────────────────────────────────────────────────────────┤
│  (✓ 1 Make it ●●○○)      ( 2 Move it 🔒)      ( 3 Show it 🔒)             │ chapter strip
├──────────────────────────────────────────────────────────────┬───────────┤
│                                                              │ side slot │
│                         STAGE                                │ (optional:│
│              the topic, as big as it can be                  │ progress  │
│                                                   [🦈 badge] │ and facts │
│                                                              │ only)     │
├──────────────────────────────────────────────────────────────┴───────────┤
│ 👉 Try this   Turn Length up.                                   🔊        │ caption
│ (after the result:)  ✨ Longer!  💡 Whale sharks grow longer than a bus.  │
├──────────────────────────────────────────────────────────────────────────┤
│ ( ◉ )   │ ❶ Length      ❷ Bulk       ❸ Snout    │ ⓐ Ocean  ⓑ Tiger │  ⬤   │ controller
│ Spin it │ Short ●── Long  Slim ──● Chunky  …     │ ⓒ Spots  ⓓ Bolt  │Ignite│ strip
└──────────────────────────────────────────────────────────────────────────┘

375×812 (page scrolls only if Bigger text is on)
┌───────────────────┐
│ ◐ [🦈] Shark…  ☰  │ 48
│ ✓1 ●●○○  2🔒  3🔒 │ 48   current chapter shows its name under the strip
│  Make it          │
│ ┌───────────────┐ │
│ │     STAGE     │ │ ~280
│ └───────────────┘ │
│ 👉 Turn Length up.│ caption
│ ❶ Length  ❷  ❸   │ knobs row
│ ⓐ ⓑ ⓒ ⓓ          │ buttons row
│ (◉ Spin)  ⬤ Ignite│ joystick + Ignite row
└───────────────────┘
```

**Regions**

| Region | Rules |
|---|---|
| **Chapter strip** | Three pills: number, name, state. Current chapter shows beat dots (filled = done). Done: ✓ and the word "done" in its name. Locked: lock icon, the word "locked" in its name, `aria-disabled="true"` (still focusable). Tapping a locked chapter puts "Finish ${current chapter} first!" in the caption and nudges the current beat's control. Done chapters are free to revisit. On phones the pills show number + state and the current name sits under the strip (so names are never lost). |
| **Stage** | The only big thing. Takes all leftover height (min 260px). One glass card, no inner panels. Canvas has `role="img"` and a generated description. If the hero is a drawn asset, a 56px topic-picture badge sits in the stage's corner (always, so the topic is never in doubt). |
| **Side slot** | Optional, 240px, right of the stage (under the caption on phones, as a row of chips). **Progress and facts only**: goals, stamps, clues, parts met. Never a second set of controls. Change It and Hear It don't use it. |
| **Caption** | One line of doing, one line of learning. State 1 "Try this" (≤ 8 words). State 2, when the beat's result happens: "What changed" (≤ 12 words) and the fact (≤ 20 words, on sky because the AI wrote it). `aria-live="polite"`. A read-aloud button (speaker icon, name "Read aloud") speaks the caption (Web Speech; hidden when unsupported). |
| **Controller strip** | The single control surface, laid out like the Spark-Plug: joystick, 3 knobs, 4 buttons, Ignite. The beat's control is **lit** (yellow ring, small bounce); the others stay usable but quiet (outline only). Controls a journey doesn't use in a chapter are not drawn. |
| **Next** | When a beat's result is done, Ignite pulses and its label becomes "Next" (last beat of a chapter: "Next: Move it"). The last beat of chapter 3 keeps the Spark's own Ignite label ("Snap dinner"). Ignite, Enter on the Ignite card and the gamepad Ignite all do the same thing. |
| **Skip** | If a beat has no result after 45 s, a quiet "Skip" button appears beside the caption. It's a helper, never a countdown. |

**Controller strip cards**

| Card | Shows | Never |
|---|---|---|
| Knob | Dot count (❶ ❷ ❸, matches marks on the physical knobs), the knob's name, a dial, and words: low word and high word at the ends, the nearer one bold ("Short ●── Long"). | "KNOB 1", "In between" |
| Button | Letter (ⓐ ⓑ ⓒ ⓓ), the label on up to 2 lines, a swatch or picture when it has one. Labels never truncate; `normalize` already limits length, and the card wraps. | "…" |
| Joystick | The stick, its job in 2 to 3 words ("Spin it"), arrow hints for fine pointers only. | |
| Ignite | The orange dome with the label **under** it on glass (orange is never behind text). | |

Knob operation: drag, tap the low or high word to step (WCAG 2.5.7), arrow keys, `1` `2` `3` keys as today, gamepad. Min card height 72px at kiosk and laptop, 64px on phones.

**How each journey fits** (chapter by chapter; beats are in `journey-template-v2.md`)

| Journey | Stage | Side slot | Strip |
|---|---|---|---|
| **Change It** · Make it | Drawn hero on its stand, huge. Before/Now compare becomes a "Before" button held on the stage corner. | none | 3 knobs lit one per beat, then 4 look buttons. "YOUR BOTTLE" and "STYLE" panels removed. |
| Change It · Move it | Matter.js playground. Spark counter on the stage ("2 of 3"). | none | Joystick, one button (Hop), Ignite. Knobs not drawn. |
| Change It · Show it | Hero plus dashed target outline (dashed is right here: it means "match this"). | none | The round's knob lit. |
| **Hear It** · Play it | Topic picture that jumps on each sound, over the live wave. | none | 4 pad buttons (pad 1 = the topic's voice), then knobs. The pad grid on the stage is removed (the strip's buttons are the pads). |
| Hear It · Stack it | 3 lanes × 16 steps, cursor visible. | none | Joystick moves the cursor, buttons drop sounds, Tempo knob. |
| Hear It · Match it | Two waves: Spark's dashed, yours solid. | none | The round's control lit. |
| **Explore It** · Shape it | Top-down map. | "Make it real" goals (3, ticked off). The feature-button list is removed from here. | 3 knobs, 4 feature buttons, Ignite. |
| Explore It · Walk it | Phaser world with minimap. | Field journal: 4 stamps with the fact each taught. An unvisited stamp is also a "Go to" button (single-pointer alternative to walking, not a duplicate control). | Joystick. |
| Explore It · Find it | World, warmer/colder meter drawn on the stage. | Clues (3). | Joystick, "Show me" as button ⓐ. |
| **Build It** · Meet the parts | The machine, the current part glowing. | Parts met (3) with each job. | Buttons pick a part; Ignite = next. |
| Build It · Build it | The machine with a guide outline for the next part. | Parts added. | Joystick moves the part, button ⓐ places it. |
| Build It · Test it | Matter.js test. | Guess and result. | Ignite = run the test; buttons take a part away. |
| **Catch It** (placeholder) | Phaser field, player = topic. | Score or goals. | Tune it: knobs. Catch it: joystick + buttons. Needs no new layout. |

**Finish card** (after the last beat's reveal; replaces Save and Remix in the top bar)

```
┌──────────────────────────────────────────────┐
│   [your Spark, as made]     You made it!     │
│   You learned:                               │
│   💡 fact from chapter 1                      │
│   💡 fact from chapter 2                      │
│   💡 fact from chapter 3                      │
│   [  Save it  ]   [ Change it ]  [ New Spark ]│
└──────────────────────────────────────────────┘
```
Primary: **Save it** (goes to Today's Sparks, then the Spark sheet with Take home). "Change it" opens Remix. Explore It's postcard is this card with its map and stamps. Save failure: "This browser couldn't save it. Ask a grown-up for help."

### 2.5 Remix (brief)

Purpose: change what the AI chose. Primary: **Play it**. Layout: preview on the left (sticky), one form on the right in three sections with icon tabs: **Looks** (name, colors, parts) · **Controls** (each control's name and what it does, from the menu) · **Way to play** (journey switch). Legend kept: sky dot "AI drafted this", peach dot plus a ✎ mark "You changed this" (not color alone). "Undo" keeps its word but gets a back-arrow icon, and each changed field gets a small "AI's idea" button that puts that one field back (kids understand "put it back" better than undo). Stacks to one column under 900px with the preview on top.

### 2.6 Today's Sparks and Take home (brief)

Purpose: find a Spark. Primary: tap a Spark. Grid of cards: topic picture, title, journey pill. Tapping opens the **Spark sheet**: big picture, title, **Play** (primary), **Change it**, **Take home**. Take home shows the QR, the share code and one line: "Scan it to take your Spark home." Below it: **All done, next explorer!** Empty state: mascot (or the hemisphere), "No Sparks yet today." and **Make a Spark**. The side card, the "Have a share code?" accordion and the two explainer paragraphs are removed (share-code entry is in Grown-ups).

### 2.7 Failure screens (one card each, same component)

| Case | Title | Line | Primary | Secondary |
|---|---|---|---|---|
| AI failed | Spark's AI is taking a nap. | Here's a starter Spark instead! | Play it | Try another topic |
| Share link broken | That link didn't open. | Try scanning the code again. | Make a new Spark | |
| Share code unknown | We couldn't find that code. | Codes work at the station that made them. | Make a new Spark | |
| Save failed | (toast) This browser couldn't save it. Ask a grown-up for help. | | | |

### 2.8 Station (brief)

Grown-ups only. One field "Station code", **Save**, **Forget**. A `role="status"` line that is **empty until a check runs**, then one of: "Checking…", "AI drafting is on", "Still offline. Check the code.", "Code accepted, but this server has no API key.", "This browser won't save the code (private window?)". Link: "Back to Ask".

---

## 3. Components

One line each. States (default, hover, focus, pressed, disabled or locked, done) go in the Opus task list's matrix.

| Component | Job | Tokens |
|---|---|---|
| **Card** | The one surface for grouped content. Passive: glass + light edge. | `--glass`, `--glass-blur`, `--glass-edge`, `--radius-card`, `--elev` |
| **AI card** | Same card on sky, only for things the AI wrote (facts, "AI drafted this"). | `--glass-ai` |
| **Primary button** | The one main action on a screen. Navy, white text, 64px. | `--navy`, `--tap-kid`, `--radius-control` |
| **Secondary button** | Other actions. Glass with a navy outline. | `--glass`, `--outline`, `--tap-lg` |
| **Chip** | An idea or a choice: picture + 1 to 2 words, outlined. | `--outline`, `--pill`, `--tap-lg` |
| **Pill** | A label that isn't pressable (journey, source): no outline. | `--pill`, `--fs-small` |
| **Chapter strip** | Where you are in the Spark; chapter pills + beat dots. | `--outline`, `--yellow` (current), `--ink` (locked) |
| **Controller strip** | The single control surface; knob, button, joystick, Ignite cards. | `--tap-kid`, `--outline`, `--orange` (Ignite dome only) |
| **Caption** | Try this ▸ What changed + fact; read-aloud; Skip. | `--glass`, `--glass-ai`, `--fs-lead` |
| **Side slot list** | Progress and facts (goals, stamps, clues, parts). | `--fs-small`, `--sp-3` |
| **Topic picture** | The OpenMoji picture for the Spark, with alt text = the topic. Sizes 40 / 56 / 160. | none (image) |
| **Chapter card** | Overview and Making: number, icon, name. | Card + `--fs-lead` |
| **Message card** | Failure and empty states: picture, title, one line, 1 to 2 buttons. | Card |
| **Empty / drop state** | The **only** place a dashed border is allowed (plus "match this" outlines on a stage). | `--outline-dashed` |
| **Toast / hint** | Short status that goes away; mirrored into a `role="status"` region. | `--navy`, white text |
| **Menu sheet** | Kid nav + the Grown-ups group. | Card, `--elev` |
| **Background** | Two or three big soft orange and blue shapes on cream, drifting. | `--bg-orange`, `--bg-blue`, `--bg-strength` |

---

## 4. Tokens and classes

### `tokens.css`

| Change | From | To |
|---|---|---|
| Glass | `--glass` 72%, `--glass-strong` 86%, `--sky-glass` 78% | `--glass: rgb(255 246 234 / 0.86)` (one), `--glass-ai: rgb(214 235 255 / 0.9)`. `--glass-strong` and `--sky-glass` removed. |
| Outline | none | `--outline: 2px solid var(--navy)` (pressable), `--outline-dashed: 2px dashed var(--ink)` (empty / match only) |
| Radius | `--radius-sm/md/lg/xl` | `--radius-card: 1.5rem`, `--radius-control: 1rem`, `--pill`. The four old ones removed. |
| Elevation | `--elev-1`, `--elev-2` | `--elev` (= old `--elev-1`) for cards; `--elev-pop` (= old `--elev-2`) for the menu sheet and dialogs only |
| Tap | `--tap` 48, `--tap-lg` 56 | add `--tap-kid: 4.5rem` (72px) for controller cards and primary buttons at ≥ 768px wide |
| Background | `--sand-1`, desert wallpaper | `--bg-orange: rgb(255 122 26 / 0.35)`, `--bg-blue: rgb(47 111 237 / 0.3)`, `--bg-strength: 1` (Ask, Making, Overview) / `0.4` (Play, Remix, Sparks). `--sand-1` and `/wallpaper/desert.svg` removed. |
| Layout | none | `--bar: 3.5rem` (top bar and chapter strip height), `--strip: 10rem` (controller strip) |
| Transparency | none | `@media (prefers-reduced-transparency: reduce)`: `--glass` and `--glass-ai` become solid, blur off |
| Reduced motion | global 1ms rule (keep) | plus `--bg-drift: none` and a `motionOK()` helper in JS that canvases and reveals must read |

Unchanged: palette, fonts, type scale, spacing scale, focus ring (4px yellow + navy halo already passes on any background).

Contrast, calculated (not yet measured on a built screen). Even over solid orange or solid blue, far stronger than the background will be: on glass, navy 11.1:1, ink 8.0:1, ember 5.2:1; on AI glass, navy 10.4:1, ink 7.5:1, ember 4.8:1. Navy on the yellow highlight is 9.9:1. All pass AA (4.5:1). Phase 2 re-measures on the built screens.

### `app.css` classes that go away

- Navigation: `.rail*` (29 rules), `.tabbar`, `.jump*`, most of `.topbar*` (rebuilt), `.plug-hint`.
- Ask extras: `.accordion*` (on Ask and Sparks; Remix may keep one use), `.journey-chips`, `.journey-chip`, `.ask-more`, `.ask-note*`, `.ask-section`.
- Ranked and Soon: `.ranked*`, `.rank-row*`, `.rank-list`, `.fit*`, `.fit-dots*`, `.idea-best*`, `.idea-name`, `.idea-art`.
- Play duplicates: `.side` panels used for controls, `.readout*`, `.swatches`, `.swatch*` (as a second control surface), `.compare*` (becomes a stage button), `.try-this`, `.step-say`, `.step-count`, `.eyebrow*` on controls, `.ctl-label` ("KNOB 1").
- Progress: `.progress*`, `.progress-seg*` replaced by `.chapters*`; `.beat-dot*` reused for beats.
- Surfaces: every dashed border except `.empty` and stage match outlines (8 uses today); `.card-new` dashed tile; `.message-card` merged into the message card component.
- Journey stylesheets (`.board*`, `.explore-*`, `.journal*`, `.pedal*`, `.sound-pad*`, `.build-*`, `.tool-*`, `.part-*`) are re-cut by the Opus tasks, not in Phase 2 (except Change It Make it).

---

## 5. Copy deck

Rules: icon + 1 to 5 words per label. One instruction sentence per screen. Instructions name the control by its label, never the device ("Turn Length up", not "Drag the slider"). About 25 words of chrome on a Play screen, captions aside.

| Screen | Old | New |
|---|---|---|
| Ask | What are you curious about? | What are you **curious** about? |
| Ask | Type anything. A thing, an animal, a hobby, a place. | (placeholder) sharks, pizza, the Moon… |
| Ask | Or tap an idea: | (removed; chips speak for themselves, group name "Ideas" for screen readers) |
| Ask | Already know what you want to make? / Pick a journey first / Pick one first. It's optional. | (removed) |
| Ask | Using a Spark-Plug? Turn Knob 1 to scroll the ideas, then press Ignite to Spark it. | (removed) |
| Ask | Type something you like first, or tap an idea. | Type something you like, or tap an idea. |
| Ask | Spark it / Sparking… | Spark it / Sparking… (accessible name always starts with the visible text) |
| Try another | Hmm, let's try a different topic / That one is tricky to turn into a Spark. These ideas work great, or type your own. | Hmm, that one's tricky. Try one of these! |
| Making | Thinking about ${topic}… / Making your ${topic} Spark… | Making a Spark about ${topic}… |
| Making | (none) | Picking a way to play… / Drawing your Spark… / Ready! |
| Making | Spark couldn't draft that one. Try another topic? | Spark's AI is taking a nap. Here's a starter Spark instead! [Play it] [Try another topic] |
| Overview | (none) | Let's go |
| Overview / Remix | Offline draft / Drafted without AI, from Spark's built-in starters | Starter Spark |
| Top bar | Jump to… / New Spark / Today's Sparks | Menu |
| Menu | New Spark, Try another topic, 5 journeys, Play, Remix, Take it home (Home), Today's Sparks, Open a share code, Bigger text, Station setup | New Spark · Play · Remix · Today's Sparks · Start over · Bigger text ‖ Grown-ups: Station setup · Open a share code · Jump to… · Docs · Design system · Credits |
| Play | Start over / Remix / Save | Start over (menu) / Change it and Save it (Finish card) |
| Play | Step 1 / Step ${n}: ${name}, done / now | ${n} ${name}, done / now / locked |
| Play | Next: ${name} | Next (within a chapter) / Next: ${name} |
| Play | (dead click on a locked step) | Finish ${chapter} first! |
| Play | Getting your facts ready… / Getting the game ready… / Getting your clues ready… / Getting your world ready… | Getting your next part ready… |
| Play | (none) | Skip / Read aloud |
| Controls | KNOB ${n} / JOYSTICK / BUTTONS / IGNITE | (removed; dot count ❶❷❸, letters ⓐⓑⓒⓓ) |
| Controls | In between | ${low word} / ${high word}, the nearer one bold |
| Controls | Controls, on screen or on the Spark-Plug | (region name, unchanged) |
| Caption | Try this: / What changed: / First, | Try this / What changed (labels with icons, no colon text run-ons); "First," removed |
| Finish | All done! / Ta-da! | You made it! / You learned: / Save it / Change it / New Spark |
| Save | This browser couldn't save it. Ask a grown-up to check storage. | This browser couldn't save it. Ask a grown-up for help. |
| Remix | Make it yours | Make it yours (keep) |
| Remix | Save to today's gallery | Save it |
| Remix | Knobs and joystick / Its look / What it does | Looks · Controls · Way to play (section tabs) |
| Remix | Nothing to undo yet. | Nothing to undo yet. (keep) |
| Remix | Try it another way / Best for this one, coming soon! / Soon | Try it another way / ${journey} would fit too. It's coming soon. |
| Sparks | Today's Sparks at this station | Today's Sparks |
| Sparks | Everyone who visits today can play and remix these. Find yours by its name and picture. | (removed) |
| Sparks | No Sparks saved yet today. Make one and press Save to see it here. | No Sparks yet today. [Make a Spark] |
| Sparks | Pick a Spark to take it home / Press Share on any Spark to get its code and QR. | (removed) |
| Sparks | Play / Edit / Share | Play / Change it / Take home |
| Take home | Take ${title} home | Take ${title} home (keep) |
| Take home | Scan with a grown-up's phone, or write down the code. Anyone with it can play and remix their own copy. | Scan it to take your Spark home. |
| Take home | The QR code didn't fit this Spark. Use the share code at this station. | This Spark is too big for a QR. Use the code at this station. |
| Take home | The screen also resets by itself after 2 quiet minutes. | (removed) |
| Take home | All done, next explorer! | All done, next explorer! (keep) |
| Open | It may have been cut off when it was copied. Try scanning the code again. | Try scanning the code again. |
| Open | Share codes work at the station where the Spark was made. Scan the QR code to open it anywhere. | Codes work at the station that made them. |
| Station | Type the station code once on this computer. AI drafting only works on a station that has it. | Type the station code once to turn on AI drafting here. |
| Station | Still offline: check the code | Still offline. Check the code. (only after a check) |
| Idle | Still exploring? / I'm still here / The station will get ready for the next explorer in | (keep) |
| Change It · Move it | Roll with the joystick, hop with a button. Touch the 3 sparks. | (beats) Roll your ${thing}. / Now hop! / Touch all 3 sparks. |
| Change It · Show it | Match the outline first, or skip it. / Round ${n} of 3: ${say} | ${say} (the dots show the round); Skip |
| Hear It · Play it | Every sound has its own wave shape. / Look at its wave. Now try another pad. | (beats; see template) |
| Hear It · Stack it | Move with the joystick, drop sounds with the buttons. / Add sounds to lanes 2 and 3. | (beats) Drop one sound. / Fill lane 2. / Fill lane 3. |
| Explore It · Walk it | Visit all 4 places on your ${thing}. Use the arrows, the joystick, or tap the map. | Walk to ${place}. |
| Explore It · Find it | Walk around. I'll tell you if you're getting warmer. | (the clue itself is the caption) |

Journey-specific result lines ("Warmer!", "Got it! ✓", "Close! Up a bit") stay as they are: they're short and they're the feedback.

---

## 6. Accessibility plan (target: WCAG 2.2 AA plus the kid rules)

| Item (audit ref) | How it's met | Phase |
|---|---|---|
| Phone tab bar covers content (3.10 #1) | The tab bar is removed. Menu sheet instead. Play's rows are a grid sized to `100dvh` with `env(safe-area-inset-bottom)`. | 2 |
| Station error before typing; status not announced (3.10 #2) | Status line empty until a check runs. One shared `role="status"` region in the shell (outside `#app`), which toasts and status lines write to. `#app` stays `aria-live="off"`. | 2 |
| Label in Name (3.10 #3) | Rule: no `aria-label` that drops the visible text. "Spark it" CTA's name starts with "Spark it". Chapter pills always carry number + name + state in text (`.sr-only` where hidden visually). Icon-only buttons get names. The rail (unnamed links) is gone. | 2 |
| Skip link never focused (3.10 #4) | No autofocus; skip link is the first Tab stop; type-anywhere on Ask. | 2 |
| Same `<title>` everywhere | Router sets "${screen or Spark title} · Spark Studio". | 2 |
| Heading order | One `h1` per screen, first in the DOM order of `main`; menu group labels are not headings. | 2 |
| `robots.txt` serves HTML | Add `studio/public/robots.txt`. | 2 |
| Placeholder cut off | Short placeholder. | 2 |
| Key hints on phones | Shown only for `(hover: hover) and (pointer: fine)`. | 2 |
| Journeys listed as ready when not | Single source: `built` in `shared/journeys.js`. Unbuilt journeys appear nowhere kid-facing. | 2 |
| Fake-disabled Play / Remix | Hidden until a Spark exists. | 2 |
| Play below the fold at 800px tall | Grid rows above; stage flexes; checked at 1280×800 and 1280×720. | 2 |
| Contrast on glass (3.9) | 86% glass, calmer background behind work, solid fallback kept, `prefers-reduced-transparency`. Measured on built screens. | 2 |
| Locked-step semantics | `aria-disabled`, focusable, name includes "locked", tap explains. | 2 |
| Focus visible everywhere, incl. canvas | Existing two-tone ring on every control. Canvases aren't focus targets: every canvas action has a strip control. Cursor positions inside canvases (Stack it grid, Build it part) draw a yellow + navy cursor. | 2 (strip), Opus (per canvas) |
| Keyboard + Spark-Plug + touch on everything | The strip is the only control surface and already maps 1:1. Knob words tappable (2.5.7 dragging). Explore It keeps "Go to" stamps. | 2, Opus |
| Sound always has a visual | Hear It: every pad, topic clip and the song draw a wave and jump the topic picture; captions name the sound. Sound effects (`sfx`) always pair with a visible change. | Opus (check each) |
| Text alternatives for canvases | Each stage gets a generated description like Explore It's `describeWorld` ("Your shark: long, slim, ocean blue, with stripes."). | 2 (Make it), Opus |
| Reduced motion | Background still; no bounce; `motionOK()` read by p5, Matter.js, Phaser and Tone.js visuals and by Ignite reveals (reveals become a fade to the end state). | 2 (helper, Make it), Opus |
| No punishing time limits | No timers on beats. "Skip" and "Show me" are helpers. Idle warning kept and extendable. | 2 |
| 200% zoom and Bigger text | At 200% or Bigger text, Play switches from fixed height to a scrolling column (stage keeps min 260px); nothing clips. | 2 |
| Reading-free path | Topic picture + icons + lit control + read-aloud on the caption. | 2 (structure), Opus (read-aloud) |
| Focus not obscured (2.4.11) | No sticky bars over scrolled content; the menu is modal. | 2 |
| Target size | 72px strip cards and primary buttons from tablet up, 56 to 64px on phones; nothing under 48px. | 2 |
| Audio unlock | "Let's go" on the Overview is the first gesture and arms audio (`armAudio`), so Hear It never starts silent. | 2 |
| Lighthouse | Accessibility and best practices stay at 100. Axe scan once at the end of Phase 2. | 2 |

---

## 7. Learning-framework check

- **Autonomy:** the kid picks the topic, every beat is their move, and Remix lets them overrule the AI (with "AI's idea" to put it back).
- **Competence:** beat 1 is one knob and a visible win within about 10 seconds; beat dots and ✓ show "done".
- **Relatedness:** Today's Sparks, Take home, and the Finish card's "You learned" to tell someone.
- **Play:** the strip always works, so poking around is never wrong; no fail states, no timers.
- **UDL:** screen or Spark-Plug or keyboard; pictures and words; sound and waves; read-aloud.
- **Teaching:** every beat ends on one true fact about the topic; three come back on the Finish card.

---

## 8. Departures

### From the design canvas (Nov 25)

| Canvas | Now | Why |
|---|---|---|
| Ranked journeys, kid picks | Auto-pick, Overview explains | Declan's Dec 4 decision and his own canvas note: a kid can't choose a journey they've never seen. |
| "YOUR POT" sliders + "GLAZE" panel + controller strip | Controller strip only | The same controls three times is the main clutter. |
| TRY THIS and WHAT CHANGED as two cards, plus THE KILN card | One caption that changes state | One change on screen at a time. |
| Top bar: Start over, Remix, Save | Menu (Start over) and Finish card (Save it, Change it) | One primary action per screen; Save matters at the end. |
| Ask: journey chips, Spark-Plug hint, gallery note | Input, button, six ideas | Less text; the journey is auto-picked. |
| Play / Edit / Share on every gallery card | Tap a card, then a sheet | Three buttons × every card is noise. |
| Dashed = "the AI fills this in" | Dashed only for empty and "match this" | In the product, dashed reads as unfinished. Sky means AI. |
| Three steps, each a full screen of tasks | Three chapters of 2 to 4 beats | Declan, Dec 5. |

### From the Dec 1 direction

| Dec 1 | Now | Why |
|---|---|---|
| Sidebar hidden until hover | No sidebar; a Menu button | Hover doesn't exist on touch or the Spark-Plug, and hidden-on-hover fails keyboard users. |
| Docs and design system in the top nav | In the menu's Grown-ups group | Kids shouldn't land in docs from the top bar. Same reach for grown-ups, one tap deeper. |
| Drifting orange/blue background | Kept on Ask, Making, Overview; pale and still behind Play | Lively welcome, calm work area (and contrast). The desert wallpaper goes. |
| Remix only at the end | Finish card leads to Remix; Remix also stays in the menu once a Spark exists | So a grown-up or a returning kid isn't forced to replay. |

### From the mood board

- **Outlines vs glass:** both. Glass is the surface; the navy outline is reserved for pressable things, so it carries meaning.
- **A character:** proposed as a small mascot on Making, failure and empty screens only, never on the stage (Declan decides, section 10).
- **One lead accent per screen:** cream + glass everywhere; each journey keeps its existing tint as a helper on the journey pill and chapter strip only.

### References used (Appendix D of the handoff)

| Reference | Decision it informed |
|---|---|
| ScratchJr | Icon-first chapter strip and strip cards; Remix as the high ceiling. |
| Toca Boca | The strip always works (toy first); no tutorial screens; the Overview is one card. |
| Chrome Music Lab | Huge stage, almost no chrome; Hear It's pads move into the strip. |
| Exploratorium labels | The caption: do, notice, then "what's going on". |
| Hardware synths | The strip mirrors the Spark-Plug's layout, dot marks and lettering. |
| LEGO instructions | Overview's three chapter cards; beat dots; "match this" outlines. |
| NN/g kids research | Don't name the device; no reliance on undo; big explicit feedback; audio unlocked by a clear first press. |

---

## 9. As built (Phase 2, Dec 6) and where it differs from this spec

Built: tokens and the one glass recipe; the new background; top bar and Menu; step host with chapters, beats, lock-with-a-reason, Skip and the finish card; the controller strip; the caption with read aloud; Change It Make it as the reference layout in beats; `spark.icon` and the topic picture; Ask; Making, overview and the AI-failure card; the four "fix first" items and most "should fix" items. Everything else is in `opus-tasks.md`.

Differences to know about:

| Spec | As built | Why |
|---|---|---|
| A locked chapter explains itself in the caption | It uses a toast ("Finish Make it first!") | Steps that aren't beats yet have no shared caption; a toast works in all of them. |
| Controls a chapter doesn't use aren't drawn | All controls are always drawn | Left for task A12. |
| One shared "Getting your next part ready…" line | Each old step keeps its own line | Left for task A11. |
| The AI names the picture (`art` in classify) | The picture is matched from the topic and the thing's name | No prompt was changed in Phase 2 (can't be tested offline). Task B1. |
| Five topic presets and two new parts in the first slice | Not built | The picture plumbing took the slice; presets and parts are tasks B3 and B4. |
| Finish card after the last beat's reveal | Reached by a "Finish" button in the chapter strip once Show it is done | Show it isn't beats yet (task A2). |
| Remix, Today's Sparks, Take home, Open, Station per section 2 | They only got the new top bar | Tasks C1 to C4. |
| Mascot on Making, failure and empty screens | Not built; Making falls back to the old friendly face when a topic has no picture | Task C5 (Declan said yes to a small, unnamed one). |
| Journey short line | Stored as `kid` on each journey in `shared/journeys.js` | |

Tools used: a headless browser (Playwright) for screenshots and a scripted accessibility check. No design skills, Figma, Lighthouse or Axe were used; Lighthouse and Axe are task D6.

## 10. Decisions

Decided by Declan on Dec 6 ("Go, use your recommendations"):
1. `hear-it-sounds` was merged before Phase 2, so the picture library is on `main`.
2. A small, unnamed mascot: yes (not built yet, task C5).
3. The menu says "Today's Sparks" while there are no accounts.
4. Tapping an idea chip starts the Spark at once.

Still open, on purpose: Catch It's purpose, the Supabase schema.
