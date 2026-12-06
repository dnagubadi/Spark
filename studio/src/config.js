// Station settings. Change these to try the open design questions.

export const CONFIG = {
  // Little sound effects (lib/sfx.js). false = silent station.
  sound: true,

  // Expo handoff: after this many quiet seconds, ask "Still exploring?"
  idleSeconds: 120,
  // ...then reset to the Ask screen after this many more.
  idleCountdownSeconds: 20,

  // ⌘K / Ctrl+K Quick Actions (also "Jump to…" in the Menu's Grown-ups group).
  quickActions: true,

  // The primary button on each screen swaps to a "win" label when you hover,
  // focus or press it. Tune these after playtests: short and friendly.
  ctaWins: {
    "Spark it": "Let's go!",
    "Make this Spark": "Here we go!",
    "Save": "Keep it!",
    "Save it": "Keep it!",
    "Save to today's gallery": "Looking good!",
    "All done, next explorer!": "High five!",
    "Make it a Change It": "Let's go!",
    "Make a new Spark": "Let's go!",
  },

  // Ideas on the Ask screen.
  ideas: ["volcanoes", "pottery", "a water bottle", "sea turtles", "rollercoasters", "thunderstorms"],
  // Shown on Ask after a topic that was too tricky.
  tryAnotherIdeas: ["pizza", "the moon", "skateboards", "dinosaurs", "drums"],
};
