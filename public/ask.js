// The app's own question box, in place of the browser's confirm, prompt and alert: its button says what it does.

/**
 * Resolves true or false; with `input`, the typed text or null.
 * `yes` names the action. `danger` makes it red and starts on Cancel. `only` leaves out Cancel (a message).
 */
window.ask = (title, text, yes, { danger = false, only = false, input = null } = {}) =>
  new Promise((done) => {
    const box = document.createElement("dialog");
    box.className = "ask";
    box.setAttribute("aria-labelledby", "askTitle");
    box.setAttribute("aria-describedby", "askText");
    box.innerHTML =
      '<form method="dialog"><h2 id="askTitle"></h2><p id="askText"></p><input aria-labelledby="askTitle" aria-describedby="askText" autocomplete="off" required />' +
      '<div class="btn-row"><button class="btn" type="button">Cancel</button><button class="btn" value="yes"></button></div></form>';
    const field = box.querySelector("input");
    const [no, go] = box.querySelectorAll("button");
    box.querySelector("h2").textContent = title; // text only: names people typed end up in here
    box.querySelector("p").textContent = text;
    box.querySelector("p").hidden = !text;
    go.textContent = yes;
    go.classList.add(danger ? "danger" : "primary");
    no.hidden = only;
    if (input) Object.assign(field, input);
    else field.remove();
    no.addEventListener("click", () => box.close());
    box.addEventListener("close", () => {
      const agreed = box.returnValue === "yes";
      box.remove();
      done(input ? (agreed ? field.value.trim() : null) : agreed);
    });
    document.body.append(box);
    box.showModal();
    (input ? field : danger ? no : go).focus();
  });

window.tell = (text) => window.ask("That didn't work", text, "Close", { only: true });
