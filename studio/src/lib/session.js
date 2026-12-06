// The current kid's visit. Cleared when the next explorer walks up.
// Saved Sparks live in Today's Sparks (store.js), not here.

export const session = {
  topic: "",
  lockedJourney: null, // a journey chosen in Quick Actions ("Start with…")
  pick: null,          // last classify result: { journey, route, hook, fits }
  working: null,       // the Spark being played or remixed, maybe not saved yet
  pickedIdea: null,
  tricky: false,       // the last topic didn't fit: Ask shows a gentle nudge once
  remixHistory: [],
};

export function resetSession() {
  session.topic = "";
  session.lockedJourney = null;
  session.pick = null;
  session.working = null;
  session.pickedIdea = null;
  session.tricky = false;
  session.remixHistory = [];
  document.documentElement.dataset.big = "false";
}
