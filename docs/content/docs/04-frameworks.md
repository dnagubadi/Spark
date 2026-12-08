Spark is one toolkit that has to work for any subject. A few parts of the framework make that possible.

# Journeys

A journey is a coded game framework. I write the game, and it stays the same for every topic; only the content changes. The same journey can become a shark, a pot or a rocket. Every journey has three chapters, and every chapter teaches a basic idea about the kid's topic.

| Journey | Good for | The three chapters | Built with | Status |
| --- | --- | --- | --- | --- |
| **Change It** | One thing's shape and look | Make it · Move it · Show it | p5.js, Matter.js | Built |
| **Hear It** | Sound: pitch, rhythm, layers | Play it · Stack it · Match it | Tone.js | Built |
| **Build It** | How things work, part by part | Meet the parts · Build it · Test it | Matter.js | Built |
| **Explore It** | Places and why they're like that | Shape it · Walk it · Find it | Phaser | Built |
| **Catch It** | Living things and trade-offs | Tune it · Catch it · Beat it | Phaser | Planned |

Until Catch It is built, a topic that fits it best opens in the best built journey instead.

- **Change It:** your topic is drawn as itself. You shape its outline and colors, make it move with real physics, then show it off.
- **Hear It:** your topic has its own sound (a real recording or a synth voice) on the first pad. You play sounds, stack them into a loop, then match a sound by ear.
- **Build It:** your topic is the machine. You meet its body and three parts, each with one job (power, move, steer, protect or sense), add them one at a time, then run a test. Then the "what if": take a part away, guess what happens, and watch.
- **Explore It:** you shape a world like the real place with three "make it real" goals, walk it to visit its four key parts, then answer clue questions with what you found. The world is made by code from a seed.

**See an early example:** [Sound Lab](journey.html) shows the first wireframes for the sound journey, which became Hear It.

# How a Spark is made

1. **Pick a journey.** Spark reads the topic and picks the journey that fits it best.
2. **Draft the first chapter.** The words, colors, shapes and facts for the topic are filled in, and each control's job is picked from that journey's menu of coded moves.
3. **Write chapters 2 and 3 in the background** while you play chapter 1, so you never wait between chapters.

Every answer is checked by code against the journey's menu before it's used. New moves are added to the menu by hand; they're never generated. With no AI at all, offline mode uses starter Sparks for common topics.

# The Spark format

Every Spark is saved in one JSON format (`spark/1`), whatever its journey. It holds the topic, the journey, the title, the content for each chapter, what each control is called and does, the topic picture, and what the kid made while playing. The Sparkplug, Spark Studio, Today's Sparks and share codes all read the same format, and a saved Spark replays without AI.

# Controls that relabel themselves

The Sparkplug always has the same physical controls, but each Spark gives every control a new name and job. In the Studio, the controls live in one strip along the bottom of the screen, labeled for the Spark you're playing. See the Sparkplug section for examples.

# Designing for kids

Kids are the baseline user, so the Studio follows a few rules:

- One clear action at a time. Each chapter is cut into short beats: one control and one fact per beat.
- One caption explains what just changed, in plain words.
- Big text (body text 20px), buttons at least 48px tall, visible focus, and meaning that never depends on color alone.
- A "Bigger text" switch, full keyboard play, and Start over always in the Menu.

# Design system

Spark Studio and this site share one set of colors, type and building blocks. See the [design system](design.html).

# This website

The site follows the [WCAG 2.2](https://www.w3.org/TR/WCAG22/) AA guidelines: readable text sizes, strong contrast, visible keyboard focus and large tap targets. It's plain HTML, CSS and a little JavaScript with no build step, served at try-spark.org/docs next to the Studio.
