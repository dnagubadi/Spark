# PR description (paste-ready)

**Title:** Studio redesign foundation: chapters and beats, one controller strip, topic pictures, menu, accessibility fixes

**Body:**

## What it adds

The shared foundation for the Spark Studio redesign (handoff 07). The design is in `docs/redesign/07-studio-flow-ui-a11y-spec.md`; what's left is in `docs/redesign/opus-tasks.md`.

- **One Play layout:** chapter strip, a big stage, one caption, and the controller strip. It fits 1280×800 and 1280×720 with no scrolling.
- **Chapters and beats.** Each journey keeps its 3 named steps as chapters. A chapter can be cut into beats: one control is lit, one thing changes, and the caption ends on a true fact about the topic. Ignite (or "Next") moves on. Change It's "Make it" is the first chapter cut this way (three knobs, one at a time, then pick a look) and is the reference for the rest.
- **Controls live in one place.** The controller strip shows knob names with their own words ("Short / Long", never "In between"), dot marks instead of "KNOB 1", lettered buttons whose labels wrap instead of being cut off, and it lights the control the beat is about. Tapping a knob's word turns it, so nothing needs dragging. Make it's two side panels are gone.
- **A topic picture on every Spark.** `spark.icon` is an OpenMoji picture matched from the topic's words (the library merged with Hear It's sounds). It shows in the top bar, on Ask's ideas, on the Making screen from the first second, on the overview, beside the drawn thing on the stage, on the finish card and in Today's Sparks.
- **Navigation hidden until needed.** One top bar and one Menu replace the rail and the phone tab bar. Kids get New Spark, Play, Remix, Today's Sparks, Start over and Bigger text. Station setup, share codes, Jump to, Docs, Design system and Credits are in a labeled Grown-ups group.
- **Ask** is one question, one box, one button and six ideas with pictures. The box starts empty every time. A tricky topic comes back here with "Hmm, that one's tricky. Try one of these!".
- **Making and overview.** One loading screen ("Making a Spark about sharks…") that turns into a short overview: picture, title, journey, its three chapters, "Let's go". If the AI fails or takes over 30 seconds, it offers a starter Spark for the same topic.
- **Finish card:** "You made it!", up to three facts the kid met, then Save it, Change it, New Spark.
- **Look:** one frosted-glass recipe (86% cream), a navy outline means "you can press this", dashed borders removed from pills and disabled buttons, and drifting orange and blue shapes instead of the desert wallpaper (pale and still behind Play).
- **Removed:** the Ranked, Soon, Try another and Sorting screens (their routes redirect), the journey chips and Spark-Plug hint on Ask, the "Offline draft" badge (the overview says "Starter Spark" or "AI drafted this").

## Accessibility

- The phone tab bar that covered content is gone.
- Station setup shows no status until a check has run; status messages and toasts go through one `role="status"` region.
- Every control has a name that contains its visible label (Spark it, the chapter pills, the menu, the controller strip).
- Nothing is focused on load, so the skip link is the first Tab stop. Typing a letter on Ask still lands in the box.
- Each screen has its own page title and one `h1`; a real `robots.txt`; locked chapters stay focusable, say "locked" and explain when tapped; keyboard hints hide on touch screens; `prefers-reduced-transparency` gets solid cards; the background and the lit-control marker stop under reduced motion.
- With Bigger text on, Play becomes a normal scrolling page and the strip takes two rows.

## How it stays safe

- The AI still only returns data checked against coded menus. No prompt or schema changed.
- The topic picture is picked by matching words against a fixed list of files; an id that isn't in the list is replaced, so a share link can't point at anything else.
- Beats are worked out from the words already in a Spark, so nothing new is stored. Old saves and share links load, get a picture and get beats.
- Steps that haven't been re-cut (Move it, Show it, and all of Hear It, Explore It and Build It) play as before inside the new top bar and chapter strip.

## Files

- New: `studio/src/ui/menu.js`, `ui/caption.js`, `ui/topic-picture.js`, `lib/save.js`, `shared/change-it/beats.js`, `tests/redesign.test.js`, `studio/public/robots.txt`, `docs/redesign/*`.
- Rewritten: `ui/shell.js`, `ui/controls.js`, `journeys/step-host.js`, `journeys/change-it/step-make.js`, `screens/ask.js`, `screens/build.js`.
- Changed: `styles/tokens.css`, `styles/app.css`, `main.js`, `lib/router.js`, `lib/dom.js`, `lib/session.js`, `config.js`, `screens/play.js`, `screens/station.js`, `screens/gallery.js`, `ui/quick-actions.js`, `ui/icons.js`, `index.html`, `shared/spark-format.js`, `shared/journeys.js`, `shared/topic-art.js`.
- Removed: `ui/rail.js`, `ui/topbar.js`, `screens/ranked.js`, `screens/soon.js`, `screens/try-another.js`, `screens/sorting.js`, `public/wallpaper/desert.svg`.

## Checked

- `npm test` (87 pass, 8 new) and `vite build`.
- Offline, in a headless browser: Ask ▸ Making ▸ overview ▸ Change It through all four Make it beats by keyboard ▸ Move it ▸ Show it ▸ finish card ▸ Save ▸ Today's Sparks, with no console errors.
- Hear It, Explore It and Build It open and play their first step in the new shell with no console errors.
- No scrolling on Ask, the overview and Play at 1440×900, 1280×800 and 1280×720; layouts looked at 768×1024 and 375×812, and with Bigger text on.
- A scripted check on Ask, the overview, Play and the Menu: every control named, labels inside names, one `h1`, no target under 44px. Menu closes on Esc and gives focus back.
- Text contrast on glass calculated at 4.8:1 or better even over solid orange or blue.

## Not checked yet

- AI drafting on (previews run offline), including the real 15 to 20 second wait and the AI-failure card.
- Lighthouse and an Axe scan (not available where this was built); a screen reader; 200% zoom.
- A real Spark-Plug or gamepad (keyboard stand-in only).
- The Docs and Design system links in the Menu on the deployed site.
- Kids. No playtest has happened; the design rests on the audit and published guidance.

## Known and left for the task list

- Only Make it is cut into beats and uses the new stage layout. The other steps still have their old panels (some repeat the strip's controls) and can scroll at 1280×800.
- Remix, Today's Sparks, Take home, share-code and Station screens only got the new top bar; their content and wording are unchanged.
- Topic presets, new drawn parts and the 20-topic recognizability test aren't built. An offline topic without a starter still draws a generic shape (the topic picture beside it carries the topic).
- `pottery` has no picture; `a water bottle` shows a lotion bottle.
