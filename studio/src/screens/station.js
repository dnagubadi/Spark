// #/station  Station setup, for grown-ups. Reached from the Menu's Grown-ups
// group and from Quick Actions.
// Type the station code once on the expo laptop. It's saved in this browser, and
// the studio sends it with every AI request. Without it, the live site still
// works, in offline mode.
import { h } from "../lib/dom.js";
import { studioShell } from "../ui/shell.js";
import { navIcon } from "../ui/icons.js";
import { getHealth, getStationCode, resetHealth, setStationCode } from "../lib/api.js";

// Turn the server's health answer into one plain sentence.
function describe(health) {
  if (health.ai) return { text: "AI drafting is on", ok: true };
  if (health.locked) return { text: "Still offline. Check the code.", ok: false };
  // Code accepted (or none needed), but the server itself has no API key.
  return { text: "Code accepted, but this server has no API key.", ok: false };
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

  // No status until a check has run: nothing looks wrong before anyone types.
  // With a code already saved, check it once so a grown-up sees where things stand.
  if (getStationCode()) refresh();

  return studioShell({
    actions: [h("a", { class: "btn", href: "#/ask" }, "Back to Ask")],
    mainClass: "center",
    main: h("div", { class: "card message-card" },
      h("div", { html: navIcon("gear", 72) }),
      h("h1", {}, "Station setup"),
      h("p", { class: "lead" }, "Type the station code once to turn on AI drafting here."),
      h("form", { class: "station-form", onsubmit: save },
        h("div", { class: "field" },
          h("label", { for: "station-code" }, "Station code"),
          input,
        ),
        h("div", { class: "btn-row" },
          h("button", { class: "btn btn-lg", type: "button", onclick: forget }, "Forget"),
          h("button", { class: "btn btn-primary btn-lg", type: "submit" }, "Save"),
        ),
        status,
      ),
    ),
  });
}
