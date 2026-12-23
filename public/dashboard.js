// SPDX-License-Identifier: AGPL-3.0-only
// Dashboard shell: sidebar navigation, colour theme, and the Home page (to-do list, totals, daily
// trend, kinds of values hidden, latest activity) fed by /api/gateway/overview. No text or values.
// Uses svgEl, niceTicks, fmtTick, fmtMs, barPath, showTooltip, hideTooltip, renderLegend,
// statusChip and escapeHtml from app.js.
(() => {
  const $ = (id) => document.getElementById(id);
  const views = [...document.querySelectorAll(".view")];
  const names = views.map((v) => v.dataset.view);

  // ---------- navigation ----------
  function show(name) {
    // guests start at the Guidebook; everyone else at Home
    const home = document.body.classList.contains("guest") ? "guide" : "overview";
    if (!names.includes(name)) name = home;
    const link = document.querySelector(`[data-tab="${name}"]`) ?? document.querySelector(`.nav-item[data-view="${name}"]`);
    if (link?.hidden) name = home;
    for (const v of views) v.hidden = v.dataset.view !== name;
    document.querySelectorAll(".nav-item").forEach((a) => {
      const on = (a.dataset.views?.split(" ") ?? [a.dataset.view]).includes(name);
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    const tabs = [...$("viewTabs").querySelectorAll("a")];
    $("viewTabs").hidden = !tabs.some((t) => t.dataset.tab === name);
    for (const t of tabs) {
      if (t.dataset.tab === name) t.setAttribute("aria-current", "page");
      else t.removeAttribute("aria-current");
    }
    const view = views.find((v) => v.dataset.view === name);
    $("viewTitle").textContent = view.dataset.title;
    $("viewSub").textContent = view.dataset.sub || "";
    document.body.classList.remove("nav-open");
    $("navToggle").setAttribute("aria-expanded", "false");
    // charts measure their host: redraw now that this view is visible
    window.dispatchEvent(new Event("resize"));
    if (name === "overview") loadOverview();
    if (name === "traffic" && typeof loadTraffic === "function") loadTraffic();
    if (name === "review" && typeof window.loadReview === "function") window.loadReview();
  }
  const initial = () => {
    const h = location.hash.slice(1);
    if (h) return h;
    if (document.body.classList.contains("guest")) return "guide";
    return /^\/v[123]\/?$/.test(location.pathname) ? "playground" : "overview";
  };
  window.addEventListener("hashchange", () => show(location.hash.slice(1)));
  $("navToggle").addEventListener("click", () => {
    const open = document.body.classList.toggle("nav-open");
    $("navToggle").setAttribute("aria-expanded", String(open));
  });

  // ---------- theme: system -> light -> dark ----------
  const THEMES = ["system", "light", "dark"];
  const themeNow = () => document.documentElement.dataset.theme || "system";
  const labelTheme = () => {
    const t = themeNow();
    $("themeBtn").title = `Theme: ${t}`;
    $("themeBtn").setAttribute("aria-label", `Colour theme: ${t}. Click to change.`);
  };
  $("themeBtn").addEventListener("click", () => {
    const next = THEMES[(THEMES.indexOf(themeNow()) + 1) % THEMES.length];
    if (next === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("swaparang-theme", next);
    } catch {
      // storage blocked: the choice lasts for this page only
    }
    labelTheme();
  });
  labelTheme();

  // ---------- overview ----------
  const OV = { scope: "all", data: null, busy: false, timer: null, user: null };
  const n = (v) => Number(v || 0).toLocaleString();
  const SERIES = [
    { key: "ok", label: "Gateway", color: "var(--series-1)" },
    { key: "mcp", label: "MCP", color: "var(--series-3)" },
    { key: "blocked", label: "Gateway blocked", color: "var(--status-warning)" },
    { key: "failed", label: "Gateway failed", color: "var(--status-critical)" }
  ];

  function tile(label, value, sub, extra = "") {
    return `<div class="kpi"><div class="kpi-top"><span class="stat-label">${escapeHtml(label)}</span>${extra}</div><div class="kpi-num">${value}</div><div class="stat-sub">${sub}</div></div>`;
  }

  function renderKpis(d) {
    const r = d.range;
    const period = `last ${d.daily.length} days`;
    $("ovKpis").innerHTML = [
      tile("Requests", n(r.calls), `${n(r.calls - r.mcp)} gateway · ${n(r.mcp)} MCP`),
      tile("Values hidden", n(r.values), "before anything reached an AI"),
      tile("Blocked", n(r.blocked), `by your rules, ${period}`),
      tile("Failed", n(r.failed), r.calls ? `${((r.failed / r.calls) * 100).toFixed(1)}% of requests` : period)
    ].join("");
  }

  function renderTypes(d) {
    const rows = d.range.types.slice(0, 7);
    const rest = d.range.types.slice(7).reduce((a, t) => a + t.count, 0);
    if (rest) rows.push({ label: "Other", count: rest });
    const max = Math.max(1, ...rows.map((t) => t.count));
    $("ovTypes").innerHTML = rows.length
      ? rows.map((t) => `<div class="ov-bar"><span>${escapeHtml(t.label)}</span>${share(t.count, max)}<b>${n(t.count)}</b></div>`).join("")
      : `<div class="viz-empty">Nothing hidden in this period.</div>`;
  }

  // ---------- what needs a person ----------
  async function getJson(url) {
    try {
      const res = await fetch(url);
      return res.ok ? await res.json() : null;
    } catch {
      return null;
    }
  }

  async function renderNeeds(d) {
    const u = OV.user;
    const admin = u?.role === "admin";
    const [requests, review] = admin ? await Promise.all([getJson("/api/access-requests"), getJson("/api/review?status=open")]) : [null, null];
    const items = [];
    const add = (level, title, sub, href, action, opens) => items.push({ level, title, sub, href, action, opens });
    if (admin && u.id !== "local" && u.via !== "sso" && !u.twoStep)
      add("critical", "Your admin account has one sign-in step", "Anyone with the password can get in.", "#account", "Turn on second step", "twoStepBox");
    if (requests?.requests?.length) add("warning", `${n(requests.requests.length)} waiting for access`, "People who asked to try it.", "#account", "See them");
    if (review?.counts?.open) add("warning", `${n(review.counts.open)} ${review.counts.open === 1 ? "word" : "words"} the detector was unsure about`, "Decide: hide or leave.", "#review", "Review");
    if (d.range.blocked) add("warning", `${n(d.range.blocked)} ${d.range.blocked === 1 ? "request was" : "requests were"} blocked`, `By your rules, last ${d.daily.length} days.`, "#traffic", "See them");
    $("ovNeedsCard").hidden = !items.length;
    $("ovNeeds").innerHTML = items
      .map((i, k) => `<div class="ov-need"><i style="background:var(--status-${i.level})"></i><div><b>${escapeHtml(i.title)}</b><div class="cell-sub">${escapeHtml(i.sub)}</div></div><a class="btn small${k ? "" : " primary"}" href="${i.href}"${i.opens ? ` data-opens="${i.opens}"` : ""}>${escapeHtml(i.action)}</a></div>`)
      .join("");
  }

  // a warning about a folded section unfolds it, once its page is showing
  $("ovNeeds")?.addEventListener("click", (e) => {
    const id = e.target.closest("[data-opens]")?.dataset.opens;
    if (!id) return;
    setTimeout(() => {
      const box = $(id);
      box.open = true;
      box.scrollIntoView({ block: "center" });
      box.querySelector("input")?.focus({ preventScroll: true });
    }, 300);
  });

  // ---------- latest activity: gateway and MCP together ----------
  const RESULT = { ok: ["good", "Protected"], blocked: ["warning", "Blocked"], denied: ["warning", "Blocked"], guardrail_blocked: ["warning", "Blocked"], error: ["critical", "Failed"], refused: ["critical", "Bad key"] };

  async function renderLatest() {
    const all = OV.scope === "all" ? 1 : 0;
    const [gw, mcp] = await Promise.all([getJson(`/api/gateway/traffic?limit=8&all=${all}`), getJson(`/api/mcp/activity?all=${all}`)]);
    const rows = [
      ...(gw?.calls ?? []).map((c) => ({ at: c.at, status: c.status, via: "Gateway", app: c.keyName ?? "no valid key", what: c.blockedBy ?? c.model ?? "", hidden: c.replaced })),
      ...(mcp?.calls ?? []).slice(0, 8).map((c) => ({ at: c.at, status: c.outcome, via: "MCP", app: c.key, what: c.tool, hidden: c.hidden }))
    ]
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
      .slice(0, 8);
    $("ovLatest").innerHTML = rows.length
      ? `<div class="table-scroll"><table class="data-table compact"><thead><tr><th>When</th><th>Result</th><th>Came through</th><th>App</th><th>What</th><th class="num">Values hidden</th></tr></thead><tbody>${rows
          .map((r) => {
            const [kind, label] = RESULT[r.status] ?? ["warning", r.status];
            return `<tr><td class="cell-sub">${escapeHtml(ago(r.at))}</td><td>${statusChip(kind, label)}</td><td>${r.via}</td><td>${escapeHtml(r.app)}</td><td>${escapeHtml(r.what)}</td><td class="num">${n(r.hidden)}</td></tr>`;
          })
          .join("")}</tbody></table></div>`
      : `<div class="viz-empty">Nothing yet since the server started.</div>`;
  }

  // ---------- report ----------
  function downloadReport() {
    const d = OV.data;
    if (!d) return;
    const cell = (v) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const lines = [
      ["Swaparang report", new Date().toISOString().slice(0, 10), OV.scope === "all" && d.scope === "everyone" ? "everyone" : "one account"],
      [],
      ["Day", "Gateway requests", "MCP calls", "Gateway blocked", "Gateway failed", "Gateway values hidden"],
      ...d.daily.map((r) => [r.day, r.calls, r.mcp, r.blocked, r.errors + r.refused, r.values]),
      [],
      ["Kind of value hidden", "Count"],
      ...d.range.types.map((t) => [t.label, t.count]),
      [],
      ["Totals", "Requests", d.range.calls, "Values hidden", d.range.values, "Blocked", d.range.blocked, "Failed", d.range.failed]
    ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.map((l) => l.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
    a.download = `swaparang-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function renderTrend(d) {
    const host = $("ovTrend");
    renderLegend($("ovTrendLegend"), SERIES);
    host.innerHTML = "";
    const rows = d.daily.map((r) => ({ ...r, failed: r.errors + r.refused }));
    const W = Math.max(300, host.clientWidth || 640);
    const H = 220;
    const m = { top: 10, right: 6, bottom: 24, left: 40 };
    const iw = W - m.left - m.right;
    const ih = H - m.top - m.bottom;
    const ticks = niceTicks(Math.max(4, ...rows.map((r) => r.calls + r.mcp)));
    const yMax = ticks[ticks.length - 1] || 1;
    const y = (v) => m.top + ih - (v / yMax) * ih;
    const band = iw / rows.length;
    const barW = Math.min(28, Math.max(6, band * 0.6));
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, height: H, role: "img", "aria-label": "Requests per day" });
    for (const t of ticks) {
      svg.appendChild(svgEl("line", { x1: m.left, x2: W - m.right, y1: y(t), y2: y(t), stroke: t === 0 ? "var(--viz-axis)" : "var(--viz-grid)", "stroke-width": 1 }));
      svg.appendChild(svgEl("text", { x: m.left - 6, y: y(t) + 3.5, "text-anchor": "end", "font-size": 10, fill: "var(--muted)" }, fmtTick(t)));
    }
    const every = Math.ceil(rows.length / Math.max(1, Math.floor(iw / 56)));
    rows.forEach((r, i) => {
      const x = m.left + band * i + (band - barW) / 2;
      const g = svgEl("g");
      const hover = svgEl("rect", { x: m.left + band * i, y: m.top, width: band, height: ih, class: "hover-band", rx: 3 });
      g.appendChild(hover);
      const segs = SERIES.map((s) => ({ ...s, v: r[s.key] })).filter((s) => s.v > 0);
      let acc = 0;
      segs.forEach((s, k) => {
        const top = k === segs.length - 1;
        const y0 = y(acc);
        const y1 = y(acc + s.v);
        acc += s.v;
        const h = y0 - y1 - (top ? 0 : 1.5);
        if (h > 0.5) g.appendChild(svgEl("path", { d: barPath(x, y1 + (top ? 0 : 1.5), barW, h, top, "up"), fill: s.color }));
      });
      const date = new Date(`${r.day}T00:00:00`);
      const label = date.toLocaleDateString([], { month: "short", day: "numeric" });
      if (i % every === 0 || i === rows.length - 1) {
        svg.appendChild(svgEl("text", { x: m.left + band * i + band / 2, y: H - 6, "text-anchor": "middle", "font-size": 10, fill: i === rows.length - 1 ? "var(--text)" : "var(--muted)" }, i === rows.length - 1 ? "Today" : label));
      }
      const hit = svgEl("rect", { x: m.left + band * i, y: m.top, width: band, height: ih + m.bottom - 4, class: "hit" });
      hit.addEventListener("mousemove", (e) => {
        hover.classList.add("on");
        showTooltip(e, date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }), [
          { label: "Requests", value: n(r.calls + r.mcp) },
          ...SERIES.map((s) => ({ label: s.label, value: n(r[s.key]), color: s.color })),
          { label: "Service unavailable (503)", value: n(r.unavailable) },
          { label: "Gateway values hidden", value: n(r.values) }
        ]);
      });
      hit.addEventListener("mouseleave", () => {
        hover.classList.remove("on");
        hideTooltip();
      });
      g.appendChild(hit);
      svg.appendChild(g);
    });
    host.appendChild(svg);
    if (!rows.some((r) => r.calls || r.mcp)) {
      const empty = document.createElement("div");
      empty.className = "viz-overlay";
      empty.textContent = "No requests yet. Create a key under Access and point an app at the gateway.";
      host.appendChild(empty);
    }
  }

  const ago = (iso) => {
    if (!iso) return "never";
    const s = (Date.now() - Date.parse(iso)) / 1000;
    if (s < 60) return "just now";
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
    return `${Math.floor(s / 86400)} d ago`;
  };
  function share(v, max) {
    const pct = max ? Math.round((v / max) * 100) : 0;
    return `<span class="share"><i style="width:${pct}%"></i></span>`;
  }

  function renderTables(d) {
    const showOwner = d.scope === "everyone";
    const maxK = Math.max(1, ...d.byKey.map((k) => k.week));
    $("ovByKey").innerHTML = d.byKey.length
      ? `<div class="table-scroll"><table class="data-table compact"><thead><tr><th>Key</th>${showOwner ? "<th>User</th>" : ""}<th class="num">7 days</th><th></th><th class="num">Failed</th><th class="num">Cloaked</th><th class="num">Month</th><th>Last used</th></tr></thead><tbody>${d.byKey
          .map(
            (k) =>
              `<tr><td><div class="cell-main">${escapeHtml(k.name)}</div><div class="cell-sub"><code>${escapeHtml(k.prefix)}…</code></div></td>${showOwner ? `<td>${escapeHtml(k.owner)}</td>` : ""}<td class="num">${n(k.week)}</td><td class="share-cell">${share(k.week, maxK)}</td><td class="num${k.failed ? " bad-num" : ""}">${n(k.failed)}</td><td class="num">${n(k.values)}</td><td class="num">${n(k.month)}</td><td class="cell-sub">${escapeHtml(ago(k.lastUsedAt))}</td></tr>`
          )
          .join("")}</tbody></table></div>`
      : `<div class="viz-empty">No keys yet. Create one under <a href="#gateway">Access</a>.</div>`;
    $("ovByOwnerCard").hidden = !d.byOwner;
    if (d.byOwner) {
      const maxO = Math.max(1, ...d.byOwner.map((o) => o.week));
      $("ovByOwner").innerHTML = d.byOwner.length
        ? `<div class="table-scroll"><table class="data-table compact"><thead><tr><th>User</th><th class="num">Keys</th><th class="num">7 days</th><th></th><th class="num">Failed</th><th class="num">Cloaked</th></tr></thead><tbody>${d.byOwner
            .map((o) => `<tr><td>${escapeHtml(o.owner)}</td><td class="num">${n(o.keys)}</td><td class="num">${n(o.week)}</td><td class="share-cell">${share(o.week, maxO)}</td><td class="num${o.failed ? " bad-num" : ""}">${n(o.failed)}</td><td class="num">${n(o.values)}</td></tr>`)
            .join("")}</tbody></table></div>`
        : `<div class="viz-empty">No users with keys yet.</div>`;
    }
  }

  function render(d) {
    OV.data = d;
    renderKpis(d);
    renderTrend(d);
    renderTypes(d);
    renderTables(d);
    renderNeeds(d);
    renderLatest();
    const since = new Date(d.since);
    $("ovSince").textContent = `Counting since ${since.toLocaleDateString([], { month: "short", day: "numeric" })}`;
  }

  async function loadOverview() {
    if (OV.busy) return;
    OV.busy = true;
    try {
      const tz = -new Date().getTimezoneOffset();
      const res = await fetch(`/api/gateway/overview?days=${$("ovDays").value}&tz=${tz}&all=${OV.scope === "all" ? 1 : 0}`);
      if (!res.ok) return;
      const d = await res.json();
      $("ovScope").hidden = !(d.scope === "everyone" || OV.scope === "mine");
      render(d);
    } catch {
      // server unreachable: keep what is shown
    } finally {
      OV.busy = false;
    }
  }

  $("ovScope").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-scope]");
    if (!b) return;
    OV.scope = b.dataset.scope;
    $("ovScope").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    loadOverview();
  });
  $("ovRefreshBtn").addEventListener("click", loadOverview);
  $("ovDays").addEventListener("change", loadOverview);
  $("ovReportBtn").addEventListener("click", downloadReport);
  let resizeT = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => OV.data && !$("ovTrend").closest(".view").hidden && renderTrend(OV.data), 150);
  });
  OV.timer = setInterval(() => {
    if (document.visibilityState === "visible" && !$("ovKpis").closest(".view").hidden) loadOverview();
  }, 10000);
  document.addEventListener("swaparang:user", (e) => {
    OV.user = e.detail;
    if (OV.data) renderNeeds(OV.data); // the first load may have run before the user was known
    show(location.hash.slice(1) || initial());
  });

  show(initial());
})();
