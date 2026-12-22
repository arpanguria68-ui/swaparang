// SPDX-License-Identifier: AGPL-3.0-only
// The invite link carries its code after "#", which browsers never send to a server or a log
const code = location.hash.slice(1);
const form = document.getElementById("f");
const say = (text) => (document.getElementById("s").textContent = text);
if (!code) {
  form.hidden = true;
  say("This page needs the link from your invite email.");
}
form.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const password = document.getElementById("p1").value;
  if (password !== document.getElementById("p2").value) return say("The passwords don't match.");
  const res = await fetch("/api/invite/accept", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, password }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return say(data.error || "That didn't work. Try again.");
  form.hidden = true;
  history.replaceState(null, "", "/invite");
  say(`Your account is ready. Your username is ${data.username}. `);
  const a = document.createElement("a");
  a.href = "/";
  a.textContent = "Open Swaparang";
  document.getElementById("s").append(a);
});
