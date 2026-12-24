// SPDX-License-Identifier: AGPL-3.0-only
// The invite link carries its code after "#", which browsers never send to a server or a log
const code = location.hash.slice(1);
const form = document.getElementById("f");
const put = (id, text) => (document.getElementById(id).textContent = text);
const say = (text) => put("e", text);
if (!code) {
  form.hidden = true;
  put("t", "Open your invite link");
  put("s", "This page needs the link from your invite email. Open the email and choose the link again.");
} else {
  // The provider proves the address, so the code isn't sent along
  fetch("/api/auth/me")
    .then((r) => r.json())
    .then(({ providers = [] }) => {
      for (const p of providers) {
        const a = document.createElement("a");
        a.className = providers.length === 1 ? "entry-btn" : "entry-btn quiet";
        a.href = `${p.start}?return=/`;
        a.textContent = p.label.replace(/^Sign in/, "Continue");
        document.getElementById("ssoButtons").append(a);
      }
      document.getElementById("sso").hidden = !providers.length;
      if (providers.length) put("s", "Use the account for the address your invite was sent to.");
    })
    .catch(() => {}); // the password form still works
}
form.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const password = document.getElementById("p1").value;
  if (password !== document.getElementById("p2").value) return say("The passwords don't match.");
  const res = await fetch("/api/invite/accept", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, password }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return say(data.error || "That didn't work. Try again.");
  form.hidden = true;
  document.getElementById("sso").hidden = true;
  history.replaceState(null, "", "/invite");
  put("t", "Your account is ready");
  put("s", `Your username is ${data.username}.`);
  const a = document.createElement("a");
  a.className = "entry-btn";
  a.href = "/";
  a.textContent = "Open Swaparang";
  document.getElementById("s").after(a);
});
