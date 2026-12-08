Spark is delivered as two halves, a physical prototype and a digital studio, at the spring expo.

| Deliverable | What it is |
| --- | --- |
| **1. Physical prototype** | The Sparkplug: joystick, knobs and buttons in a custom enclosure |
| **2. Spark Studio** | The digital studio at [try-spark.org](/): make, play, remix, save and share Sparks |
| **3. 5 journeys** | Coded game frameworks that work for any topic (4 built so far) |
| **4. Museum-style expo setup** | The controller and a screen set up as an exhibit people walk up to. It uses the same workflow as at home |

# What the controller is made from

- A microcontroller that shows up as a USB gamepad, for the first prototype
- 1 joystick, 3 knobs and 4 buttons, plus the Ignite button
- Wood and 3D-printed parts for the enclosure

# What Spark Studio is made from

- **Plain JavaScript with Vite**, no framework, so it loads fast on a station laptop
- **Open source engines** for the journeys: p5.js and Matter.js (Change It, Build It), Tone.js (Hear It), Phaser (Explore It)
- **Topic pictures** from OpenMoji and **topic sounds** from free (CC0) recordings
- **Cloudflare Pages** for hosting, with small server functions for the AI calls so no key is ever in the browser
- **Claude** for the AI drafting, used only through those server functions
- Saved Sparks stay on the station for now; Supabase is planned for saving and sharing later
