// Station settings. Change these to try the open design questions.

export const CONFIG = {
  // Open question: should the AI pick the journey for a brand-new kid?
  // false = show the Ranked screen (kid picks; matches the Nov 24 decision).
  // true  = skip straight to the best-fit journey that's built (kid can still Remix).
  autoPickJourney: false,

  // Expo handoff: after this many quiet seconds, ask "Still exploring?"
  idleSeconds: 120,
  // ...then reset to the Ask screen after this many more.
  idleCountdownSeconds: 20,

  // Open question: does a walk-up kid get lost with the left rail? false puts
  // a few plain buttons back in the top bar instead (New Spark, Today's Sparks,
  // Bigger text).
  showRail: true,

  // ⌘K / Ctrl+K Quick Actions and the "Jump to…" button in the top bar.
  quickActions: true,

  // The primary button on each screen swaps to a "win" label when you hover,
  // focus or press it. Tune these after playtests: short and friendly.
  ctaWins: {
    "Spark it": "Let's go!",
    "Make this Spark": "Here we go!",
    "Save": "Keep it!",
    "Save to today's gallery": "Looking good!",
    "All done, next explorer!": "High five!",
    "Make it a Change It": "Let's go!",
    "Make a new Spark": "Let's go!",
  },

  // Ideas on the Ask screen.
  ideas: ["volcanoes", "pottery", "a water bottle", "sea turtles", "rollercoasters", "thunderstorms"],
  tryAnotherIdeas: ["pizza", "the moon", "skateboards", "dinosaurs", "drums"],
};
