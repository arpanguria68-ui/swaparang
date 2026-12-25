// SPDX-License-Identifier: AGPL-3.0-only
// Without a code: ask for the emailed link. With one, after "#" (never sent to a server or a log): choose a new password.
const code = location.hash.slice(1);
const el = (id) => document.getElementById(id);
const put = (id, text) => (el(id).textContent = text);
const post = async (url, body) => {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = (await res?.json().catch(() => null)) || {};
  return { ok: !!res?.ok, status: res?.status, data, error: data.error || "That didn't work. Try again." };
};
addEventListener("hashchange", () => location.reload()); // the emailed link opened in this same tab

if (code) {
  el("ask").hidden = true;
  el("set").hidden = false;
  el("back").hidden = true;
  put("t", "Choose a new password");
  put("s", "");
  put("n", "");
}

const sending = (form, work) =>
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const button = form.querySelector("button");
    button.disabled = true;
    await work();
    button.disabled = false;
  });

sending(el("ask"), async () => {
  const email = el("m").value.trim();
  put("e1", "");
  const r = await post("/api/auth/forgot", { email });
  if (!r.ok) return put("e1", r.error);
  el("ask").hidden = true;
  put("t", "Check your email");
  put("s", `If ${email} has an account with a password, a link is on its way. It works once, for 60 minutes.`);
  put("n", "Nothing after a few minutes? Look in your spam folder, or ask your admin for a new password.");
});

sending(el("set"), async () => {
  const password = el("p1").value;
  put("e2", "");
  if (password !== el("p2").value) return put("e2", "The passwords don't match.");
  const r = await post("/api/auth/reset", { code, password });
  if (!r.ok) {
    el("again").hidden = !/link/.test(r.error);
    return put("e2", r.error);
  }
  el("set").hidden = el("again").hidden = true;
  history.replaceState(null, "", "/forgot");
  put("t", "Password changed");
  put("s", `Your username is ${r.data.username}. Every browser signed in to your account was signed out.`);
  put("back", "Sign in");
  el("back").classList.remove("quiet");
  el("back").hidden = false;
});
