// #/station  Station setup, for grown-ups only. No kid screen links here.
// Type the station code once on the expo laptop. It's saved in this browser, and
// the studio sends it with every AI request. Without it, the live site still
// works, in offline mode.
import { h } from "../lib/dom.js";
import { studioHeader, navLink } from "../ui/header.js";
import { getHealth, getStationCode, resetHealth, setStationCode } from "../lib/api.js";

// Turn the server's health answer into one plain sentence.
function describe(health) {
  if (health.ai) return { text: "AI drafting is on", ok: true };
  if (health.locked) return { text: "Still offline: check the code", ok: false };
  // Code accepted (or none needed), but the server itself has no API key.
  return { text: "Code accepted, but AI is off: this server has no API key", ok: false };
}

export function stationScreen() {
  const status = h("p", { class: "ask-note", role: "status" });
  const input = h("input", {
    class: "input", id: "station-code", type: "password", autocomplete: "off",
    value: getStationCode(),
  });

  async function refresh() {
    status.textContent = "Checking…";
    status.classList.remove("is-error");
    resetHealth(); // ask the server again instead of using the saved answer
    const { text, ok } = describe(await getHealth());
    status.textContent = text;
    status.classList.toggle("is-error", !ok);
  }

  const save = (event) => {
    event.preventDefault();
    if (!setStationCode(input.value.trim())) {
      status.textContent = "This browser won't save the code (private window?)";
      status.classList.add("is-error");
      return;
    }
    refresh();
  };

  const forget = () => {
    setStationCode("");
    input.value = "";
    refresh();
  };

  refresh();

  return h("div", { class: "screen" },
    studioHeader([navLink("#/ask", "Back to Ask")]),
    h("main", { id: "main", class: "center" },
      h("h1", {}, "Station setup"),
      h("p", { class: "lead" }, "Type the station code once on this computer. AI drafting only works on a station that has it."),
      h("form", { class: "ask-form", style: { width: "min(30rem, 100%)" }, onsubmit: save },
        h("div", { class: "field" },
          h("label", { for: "station-code" }, "Station code"),
          input,
        ),
        h("div", { style: { display: "flex", gap: "1rem", flexWrap: "wrap" } },
          h("button", { class: "btn btn-primary btn-lg", type: "submit" }, "Save"),
          h("button", { class: "btn btn-lg", type: "button", onclick: forget }, "Forget"),
        ),
        status,
      ),
    ),
  );
}
