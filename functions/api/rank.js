"use strict";

const DIGIT_COUNT = 10;


const pageElements = {
  question: document.getElementById("question"),
  attempts: document.getElementById("attempts"),
  digits: document.querySelectorAll(".digit"), // all 10 boxes
  yes: document.getElementById("btn-yes"),
  no: document.getElementById("btn-no"),
  other: document.getElementById("btn-other"),
  restart: document.getElementById("btn-restart"),
};

//state of page
const state = {
  mode: "full",
  number: [],
  cursor: 0,
  attempts: 0,
};


function randomDigit() {
  return Math.floor(Math.random() * 10);
}


function renderAttempts() {
  let text = "" + state.attempts;
  while (text.length < 6) {
    text = "0" + text;
  }
  pageElements.attempts.textContent = text;
}

// Draw every box: its number (or a dash), whether it has the ring,
// and whether it is locked red.
function renderDigits() {
  for (let i = 0; i < DIGIT_COUNT; i++) {
    const box = pageElements.digits[i];
    const d = state.number[i];

    // 6.4: null means "empty on purpose", so show a dash
    if (d === null) {
      box.textContent = "–";
    } else {
      box.textContent = d;
    }

    // 6.21: add or remove a class instead of changing styles directly
    if (state.mode === "digit" && i === state.cursor) {
      box.classList.add("is-ringed");
    } else {
      box.classList.remove("is-ringed");
    }

    if (state.mode === "found" || (state.mode === "digit" && i < state.cursor)) {
      box.classList.add("is-locked");
    } else {
      box.classList.remove("is-locked");
    }
  }
}

// Show the right buttons for each mode.
// 6.18: attributes are properties, so el.hidden = true hides the button.
function setButtons(mode) {
  pageElements.yes.hidden = mode === "found";
  pageElements.no.hidden = mode === "found";
  pageElements.other.hidden = mode !== "full";
  pageElements.restart.hidden = mode !== "found";

  // 6.5: ternary, cond ? a : b
  pageElements.no.textContent = mode === "digit" ? "No, roll again" : "No";
}

// A list of every box number: [0, 1, 2, ... 9]
// 6.9: start with an empty array and push onto the end.
function allIndexes() {
  const list = [];
  for (let i = 0; i < DIGIT_COUNT; i++) {
    list.push(i);
  }
  return list;
}

// A list of 10 nulls, which shows as 10 dashes.
function emptyNumber() {
  const list = [];
  for (let i = 0; i < DIGIT_COUNT; i++) {
    list.push(null);
  }
  return list;
}

// Give each box listed in `indexes` a new random digit, then redraw.
// 6.9: forEach runs the arrow function once for each item in the array.
function roll(indexes) {
  indexes.forEach((i) => {
    state.number[i] = randomDigit();
  });
  renderDigits();
}

// Ask about the ringed digit, e.g. "Is digit 3 a 7?"
// 6.12: template literal with ${ } to drop values into a string
function askDigit() {
  const d = state.number[state.cursor];
  let article = "a";
  if (d === 8) {
    article = "an"; // "an 8"
  }
  pageElements.question.textContent = `Is digit ${state.cursor + 1} ${article} ${d}?`;
}

//page interactions

function startFull() {
  state.mode = "full";
  state.cursor = 0;
  state.number = emptyNumber();
  pageElements.question.textContent = "Is this your phone number?";
  setButtons("full");
  roll(allIndexes());
}

// No on the full number
function rejectFull() {
  state.attempts += 1;
  renderAttempts();
  roll(allIndexes());
}

// "Try another way"
function startDigitMode() {
  state.mode = "digit";
  state.cursor = 0;
  state.number = emptyNumber();
  setButtons("digit");
  state.number[state.cursor] = randomDigit();
  renderDigits();
  askDigit();
}

// D: "No, roll again" on one digit
function rejectDigit() {
  state.attempts += 1;
  renderAttempts();
  state.number[state.cursor] = randomDigit();
  renderDigits();
  askDigit();
}

function acceptDigit() {
  state.cursor += 1;
  if (state.cursor >= DIGIT_COUNT) {
    found();
    return;
  }
  state.number[state.cursor] = randomDigit();
  renderDigits();
  askDigit();
}


function found() {
  state.mode = "found";
  pageElements.question.textContent = "We found you. We always do.";
  setButtons("found");
  renderDigits();
}

// run the page
pageElements.yes.addEventListener("click", () => {
  if (state.mode === "digit") {
    acceptDigit();
  } else {
    found();
  }
});

pageElements.no.addEventListener("click", () => {
  if (state.mode === "digit") {
    rejectDigit();
  } else {
    rejectFull();
  }
});

pageElements.other.addEventListener("click", () => {
  startDigitMode();
});

pageElements.restart.addEventListener("click", startFull);

renderAttempts();
startFull();
