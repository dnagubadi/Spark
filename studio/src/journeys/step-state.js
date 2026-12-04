// Which step a kid is on, and which are done. Pure, so tests/step-host.test.js can run it.
// { current: 0..2, done: [bool, bool, bool], visited: [bool, bool, bool] }
export function stepState(action, s = { current: 0, done: [false, false, false], visited: [true, false, false] }) {
  const done = [...s.done], visited = [...s.visited];
  switch (action.type) {
    case "markDone":
      done[s.current] = true;
      return { ...s, done };
    case "next":
      if (!done[s.current] || s.current >= 2) return s;
      visited[s.current + 1] = true;
      return { ...s, current: s.current + 1, visited };
    case "goTo":
      // You can go back to any step you've been to, never skip ahead.
      if (action.index < 0 || action.index > 2 || !visited[action.index]) return s;
      return { ...s, current: action.index };
    case "restoreSaved":
      // A saved Spark: every step is open to visit.
      return { current: 0, done: [false, false, false], visited: [true, true, true] };
    default:
      return s;
  }
}

