// SPDX-License-Identifier: AGPL-3.0-only
// Applies the saved colour theme before the page paints (system / light / dark).
(() => {
  if (location.pathname === "/signin") document.documentElement.classList.add("signing-in"); // entry.css hides the workbench until the form is up
  try {
    const t = localStorage.getItem("swaparang-theme");
    if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
  } catch {
    // storage blocked: follow the system setting
  }
})();
