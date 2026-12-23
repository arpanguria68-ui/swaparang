// SPDX-License-Identifier: AGPL-3.0-only
// Review queue page (admins): words the decision model was unsure about in real traffic and misses
// people reported. Label each one (or ask the judge model), then export fine-tuning rows.
// Image lines the OCR may have misread show the line itself: type what it says (OCR fine-tuning data).
// Uses escapeHtml from app.js. API: /api/review* (src/server.ts, src/review-queue.ts).
(() => {
  const $ = (id) => document.getElementById(id);
  const KINDS = [
    ["PERSON", "Person"],
    ["ADDRESS", "Address"],
    ["ORG", "Their org"],
    ["ID", "ID / number"],
    ["CONTACT", "Contact"]
  ];
  let busy = false;
  let admin = false;
  const ADMIN = { ...$("reviewCard")?.closest(".view").dataset };

  document.addEventListener("swaparang:user", (e) => {
    const nav = $("navReview");
    if (!nav) return;
    // everybody signed in can report a miss; the queue, with other people's reports, is for admins
    admin = e.detail?.role === "admin";
    nav.hidden = !e.detail;
    nav.querySelector("span").textContent = admin ? "Review queue" : "Report a miss";
    $("reviewCard").hidden = !admin;
    const view = $("reviewCard").closest(".view");
    view.dataset.title = admin ? ADMIN.title : "Report a miss";
    view.dataset.sub = admin ? ADMIN.sub : "Tell your admin when something personal got through, or an ordinary word was hidden. Your admin sees the text you paste.";
    $("reviewReportForm").querySelector("button").textContent = admin ? "Add to queue" : "Send report";
  }, true); // before the dashboard picks the page: it skips one whose menu item is still hidden

  const answer = (a) => (!a ? "" : a.personal ? `<span class="pill bad">personal · ${escapeHtml(a.kind || "")}</span>` : `<span class="pill ok">not personal</span>`);

  function marked(context, span) {
    const at = context.indexOf(span);
    if (at < 0) return escapeHtml(context);
    return `${escapeHtml(context.slice(0, at))}<mark>${escapeHtml(span)}</mark>${escapeHtml(context.slice(at + span.length))}`;
  }

  const WHY = { "low-score": "unsure reading", "two-readings": "read two ways", "no-label": "number without a label" };

  function ocrRow(i) {
    const o = i.ocr || {};
    const fixed = !o.checked
      ? `<div class="cell-sub">Not used: kept before ID cards were checked for. Best removed.</div>`
      : i.fix
      ? `<div class="review-label"><span class="pill ok">${i.fix.text === i.span ? "read right" : "corrected"}</span> <span class="cell-main">${escapeHtml(i.fix.text)}</span> <button class="btn small" data-clear="${i.id}">Undo</button></div>`
      : `<div class="review-fix"><input data-fixtext="${i.id}" value="${escapeHtml(o.alt && o.alt.length > i.span.length ? o.alt : i.span)}" aria-label="What the line says" />
         <button class="btn small primary" data-fix="${i.id}">Save</button>
         <button class="btn small" data-right="${i.id}" title="The OCR read it exactly">Read right</button></div>`;
    return `<tr><td><img class="review-crop" alt="Image line" src="data:image/png;base64,${o.crop || ""}" /></td>
      <td class="review-ctx">Read: <mark>${escapeHtml(i.span)}</mark>${o.alt ? `<div class="cell-sub">Also read: ${escapeHtml(o.alt)}</div>` : ""}</td>
      <td><span class="pill warn">image</span><div class="cell-sub">${escapeHtml(WHY[o.why] || o.why || "")}${typeof o.score === "number" ? ` · ${o.score.toFixed(2)}` : ""} · ${escapeHtml(o.engine || "")}</div></td>
      <td><span class="cell-sub">—</span></td><td>${fixed}</td><td><button class="btn small" data-del="${i.id}" title="Remove from the queue">✕</button></td></tr>`;
  }

  const ORIGIN = { pdf: "PDF", word: "Word file", image: "image" };
  function modelCell(i) {
    const tags = [ORIGIN[i.origin], i.sampled && "spot check"].filter(Boolean).map((t) => ` <span class="pill muted">${t}</span>`).join("");
    return tags ? modelAnswer(i) + tags : modelAnswer(i);
  }

  function modelAnswer(i) {
    if (i.source === "report") {
      const exp = i.expected ? (i.expected.personal ? `should hide (${escapeHtml(i.expected.kind || "?")})` : "should keep") : "reported";
      return `<span class="pill warn">report</span><div class="cell-sub">${exp}${i.reportedBy ? ` · ${escapeHtml(i.reportedBy)}` : ""}</div>`;
    }
    if (i.method === "error") return `<span class="pill warn">no answer</span><div class="cell-sub">hidden anyway</div>`;
    return `<div class="cell-main">${(i.pPersonal ?? 0).toFixed(3)}</div><div class="cell-sub">${i.source === "decision" && (i.origin === "pdf" || i.origin === "word") ? `not hidden${i.modelLabel ? `, looks like ${escapeHtml(i.modelLabel)}` : ""}` : i.modelLabel ? `hid as ${escapeHtml(i.modelLabel)}` : "kept"}</div>`;
  }

  function judgeCell(i) {
    if (!i.judge) return `<span class="cell-sub">—</span>`;
    return `${answer(i.judge)}<div class="cell-sub">${escapeHtml(i.judge.reason || "")}${i.judge.saw === "masked" ? " (saw shape only)" : ""}</div>`;
  }

  // a word answered "personal" is hidden in every message from then on, unless it is too ordinary for that
  function memoryNote(i) {
    if (i.remembered) return `<div class="cell-sub">Remembered: hidden everywhere</div>`;
    return i.label?.personal && i.cannotRemember ? `<div class="cell-sub">Not remembered. ${escapeHtml(i.cannotRemember)}</div>` : "";
  }

  function labelCell(i) {
    const cur = i.label;
    const kindOpts = KINDS.map(([k, t]) => `<option value="${k}"${cur?.kind === k || (!cur && (i.judge?.kind || i.expected?.kind || i.modelLabel) === k) ? " selected" : ""}>${t}</option>`).join("");
    return `<div class="review-label">${cur ? `${answer(cur)} <button class="btn small" data-clear="${i.id}">Undo</button>${memoryNote(i)}` : ""}
      <div class="review-actions"${cur ? " hidden" : ""}>
        <select data-kind="${i.id}" aria-label="Kind">${kindOpts}</select>
        <button class="btn small danger" data-personal="${i.id}">Personal</button>
        <button class="btn small" data-notpersonal="${i.id}">Not personal</button>
        ${i.judge ? `<button class="btn small" data-agree="${i.id}">Agree with judge</button>` : ""}
      </div></div>`;
  }

  // ---- one at a time: the next word shows at once, the answer is saved behind it ----
  let one; // { left, done: [{ items, saved }], error } while open
  let saving = Promise.resolve();

  async function openOne() {
    const items = (await send("GET", "/api/review")).items.filter((i) => (i.source === "ocr" ? !i.fix && i.ocr?.checked : !i.label));
    const times = new Map();
    for (const i of items) times.set(i.span, (times.get(i.span) || 0) + 1);
    // words before image lines (only words count towards the 200), what people reported first, then words that come up most
    const rank = (i) => (i.source === "ocr" ? 0 : (i.source === "report" ? 1e6 : 1e3) + times.get(i.span));
    one = { left: items.sort((a, b) => rank(b) - rank(a)), done: [], error: "" };
    showOne();
    $("reviewOne").scrollIntoView({ block: "nearest" });
  }

  function closeOne() {
    one = undefined;
    $("reviewOne").hidden = true;
    saving.then(loadReview);
    $("reviewOneBtn").focus();
  }

  const sameWord = (i) => (i.source === "ocr" ? [] : one.left.filter((x) => x !== i && x.source !== "ocr" && x.span === i.span));

  function showOne() {
    const host = $("reviewOne");
    host.hidden = false;
    const i = one.left[0];
    const answered = one.done.reduce((n, d) => n + d.items.length, 0);
    const undo = one.done.length ? `<button class="btn small" type="button" data-one="undo">Undo last<kbd>U</kbd></button>` : "";
    const close = `<button class="btn small" type="button" data-one="close">Close<kbd>Esc</kbd></button>`;
    const head = `<div class="subtitle" role="status">${answered} answered, ${one.left.length} left${one.error ? `. <strong>${escapeHtml(one.error)}</strong>` : ""}</div>`;
    if (!i) {
      host.innerHTML = `${head}<h4>${answered ? "That was the last one" : "Nothing is waiting"}</h4><div class="btn-row">${undo}${close}</div>`;
      host.querySelector("[data-one=close]").focus();
      return;
    }
    if (i.source === "ocr") {
      const o = i.ocr || {};
      host.innerHTML = `${head}<img class="review-crop" alt="Image line" src="data:image/png;base64,${o.crop || ""}" />
        <label>What does the line say?<input id="reviewOneText" autocomplete="off" value="${escapeHtml(o.alt && o.alt.length > i.span.length ? o.alt : i.span)}" /></label>
        <div class="btn-row"><button class="btn small primary" type="button" data-one="fix">Save<kbd>Enter</kbd></button><button class="btn small" type="button" data-one="skip">Skip</button>${undo}${close}</div>`;
      $("reviewOneText").focus();
      return;
    }
    const same = sameWord(i).length;
    const guess = i.judge?.kind || i.expected?.kind || i.modelLabel;
    host.innerHTML = `${head}<h4>${escapeHtml(i.span)}</h4><div class="review-ctx">${marked(i.context, i.span)}</div>
      <div class="subtitle">Is this word personal here? If yes, pick what it is.</div>
      <div class="btn-row">${KINDS.map(([k, t], n) => `<button class="btn small" type="button" data-one="${k}">${t}<kbd>${n + 1}</kbd></button>`).join("")}<button class="btn small" type="button" data-one="no">Not personal<kbd>N</kbd></button></div>
      ${same ? `<label class="traffic-auto"><input type="checkbox" id="reviewOneSame" /> Same answer for the ${same} other sentence${same === 1 ? "" : "s"} with this word</label>` : ""}
      <div class="btn-row"><button class="btn small" type="button" data-one="skip">Skip<kbd>S</kbd></button>${undo}${close}</div>
      ${guess ? `<div class="guard-model-note">Its guess: ${escapeHtml(KINDS.find(([k]) => k === guess)?.[1] || guess)}</div>` : ""}`;
    host.tabIndex = -1;
    host.focus({ preventScroll: true });
  }

  // one after the other, so an Undo never overtakes the answer it undoes
  function saveLater(work, onFail) {
    saving = saving.then(work).catch((err) => {
      if (!one) return void window.tell(err.message);
      one.error = `Not saved: ${err.message}`;
      onFail();
      showOne();
    });
  }

  function answerOne(what) {
    const i = one.left[0];
    if (what === "close") return closeOne();
    if (what === "undo") {
      const last = one.done.pop();
      if (!last) return;
      one.error = "";
      one.left.unshift(...last.items);
      saveLater(
        async () => {
          for (const x of last.items) if (last.saved.has(x.id)) await send("DELETE", `/api/review/${x.id}/label`);
        },
        () => {}
      );
      return showOne();
    }
    if (!i) return;
    one.error = "";
    if (what === "skip") {
      one.left.shift();
      return showOne();
    }
    const items = $("reviewOneSame")?.checked ? [i, ...sameWord(i)] : [i];
    const text = $("reviewOneText")?.value;
    if (what === "fix" && !text.trim()) return;
    const entry = { items, saved: new Set() };
    one.left = one.left.filter((x) => !items.includes(x));
    one.done.push(entry);
    const mine = one;
    saveLater(
      async () => {
        for (const x of items) {
          if (what === "fix") await send("PUT", `/api/review/${x.id}/fix`, { text });
          else await send("PUT", `/api/review/${x.id}/label`, what === "no" ? { personal: false } : { personal: true, kind: what });
          entry.saved.add(x.id);
        }
      },
      () => {
        // what was not saved is asked again
        const back = items.filter((x) => !entry.saved.has(x.id) && !mine.left.includes(x));
        mine.left.unshift(...back);
        entry.items = items.filter((x) => entry.saved.has(x.id));
        if (!entry.items.length) mine.done = mine.done.filter((d) => d !== entry);
      }
    );
    showOne();
  }

  $("reviewOneBtn")?.addEventListener("click", () => openOne().catch((err) => window.tell(err.message)));
  $("reviewOne")?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-one]");
    if (b) answerOne(b.dataset.one);
  });
  document.addEventListener("keydown", (e) => {
    // a key held down answers once; keys typed elsewhere on the page are left alone
    if (!one || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !$("reviewOne").contains(document.activeElement)) return;
    if (e.key === "Escape") return closeOne();
    if (e.target.id === "reviewOneText") {
      if (e.key === "Enter" && !e.isComposing) answerOne("fix");
      return;
    }
    const kind = /^[1-5]$/.test(e.key) && KINDS[Number(e.key) - 1][0];
    const key = e.key.toLowerCase();
    if (key === "u") answerOne("undo");
    else if (key === "s") answerOne("skip");
    else if (one.left[0]?.source !== "ocr" && (kind || key === "n")) answerOne(kind || "no");
    else return;
    e.preventDefault();
  });

  function render(data) {
    const sub = $("reviewSubtitle");
    const kpis = $("reviewKpis");
    const host = $("reviewItems");
    const c = data.counts;
    sub.textContent = !data.capturing
      ? `Misses people reported. Kept ${data.ttlDays} days; remembered words stay until you undo them. To collect unsure words from traffic too, set SWAPARANG_REVIEW_CAPTURE=1 on the server.`
      : `Words the decision model scored between ${data.band[0]} and ${data.band[1]}, or could not answer, and a few spot checks where it was sure. Kept ${data.ttlDays} days; remembered words stay until you undo them.`;
    const tiles = [
      ["Open", c.open, "Waiting for an answer"],
      ["Remembered", c.remembered, "Hidden in every message and file"],
      ["Judged by model", c.judged, data.judge ? `${data.judge.model}${data.judge.sees === "masked" ? ", sees word shapes only" : ""}` : "No judge model set up"],
      ["Labelled", c.labelled, "A person's answer: used first"],
      ["Training rows ready", c.judged + c.labelled - (c.imagesFixed || 0), "Words with an answer"],
      ["Image lines", c.images || 0, `${c.imagesFixed || 0} with their true text`]
    ];
    kpis.innerHTML = tiles
      .map(([l, v, s]) => `<div class="stat"><div class="stat-label">${escapeHtml(l)}</div><div class="stat-value">${Number(v).toLocaleString()}</div><div class="stat-sub">${escapeHtml(s)}</div></div>`)
      .join("");
    $("reviewOneBtn").disabled = !(c.open + c.judged);
    const jb = $("reviewJudgeBtn");
    jb.disabled = !data.judge || c.open === 0;
    jb.title = data.judge ? "" : "Set SWAPARANG_REVIEW_JUDGE_URL and SWAPARANG_REVIEW_JUDGE_MODEL on the server";
    loadTraining();
    void loadImages();
    if (!data.items.length) {
      host.innerHTML = `<div class="viz-empty">Nothing here yet. Unsure words show up as people use the gateway; you can also report a miss below.</div>`;
      return;
    }
    host.innerHTML = `<div class="table-wrap review-table"><table class="data-table"><thead><tr><th>Word</th><th>In context</th><th>Decision model</th><th>Judge model</th><th>Your answer</th><th></th></tr></thead><tbody>${data.items
      .map((i) =>
        i.source === "ocr"
          ? ocrRow(i)
          : `<tr><td class="cell-main">${escapeHtml(i.span)}</td><td class="review-ctx">${marked(i.context, i.span)}</td><td>${modelCell(i)}</td><td>${judgeCell(i)}</td><td>${labelCell(i)}</td><td><button class="btn small" data-del="${i.id}" title="Remove from the queue">✕</button></td></tr>`
      )
      .join("")}</tbody></table></div>`;
  }

  // a link without an address is greyed out and does nothing
  function link(a, href, why, title = "") {
    if (href) a.setAttribute("href", href);
    else a.removeAttribute("href");
    a.setAttribute("aria-disabled", String(!href));
    a.title = href ? title : why;
  }

  async function loadTraining() {
    const judged = $("trainingJudged").checked ? "1" : "0";
    const fill = $("trainingFill").checked ? "1" : "0";
    const res = await fetch(`/api/review/training?judged=${judged}&fill=${fill}`).catch(() => null);
    if (!res?.ok) return;
    const s = await res.json();
    $("trainingState").textContent = s.ready ? `ready, ${s.words} words` : `${s.words} of ${s.need.words} words`;
    const list = (words) => words.slice(0, 10).map(escapeHtml).join(", ") + (words.length > 10 ? "…" : "");
    const lines = [
      `${s.words} words: ${s.personal} personal, ${s.notPersonal} not personal${s.judgeOnly ? ` (${s.judgeOnly} answered only by the judge model)` : ""}.`,
      `${s.train} rows in the training file, ${s.val} in the check file.`,
      s.words ? `From: ${[["text", "messages"], ["pdf", "PDFs"], ["word", "Word files"], ["image", "images"]].map(([k, t]) => `${t} ${s.origins[k]}`).join(", ")}.` : "",
      s.madeUp.personal + s.madeUp.notPersonal ? `Made-up examples added to the training file: ${s.madeUp.personal} personal, ${s.madeUp.notPersonal} not personal, ${s.madeUp.documents} of them written like documents. None are in the check file or count towards the ${s.need.words}.` : "",
      s.older ? `${s.older} kept from sentences that have already expired.` : "",
      s.ready ? "Enough to try a fine-tune." : `Worth training from about ${s.need.words} words, with at least ${s.need.each} of each answer.`,
      s.heldBack.length ? `Left out, a real name was still in the text: ${list(s.heldBack)}.` : "",
      s.conflicts.length ? `Answered both ways, check these: ${list(s.conflicts)}.` : ""
    ];
    $("trainingSummary").innerHTML = lines.filter(Boolean).map((l) => `<div class="guard-model-note">${l}</div>`).join("");
    $("trainingClearBtn").hidden = !s.older;
    void loadDatasets(s.words);
    void loadModels();
    link($("reviewExportBtn"), s.train ? `/api/review/export.jsonl?set=train&judged=${judged}&fill=${fill}` : "", "Answer a word first");
    link($("reviewExportValBtn"), s.val ? `/api/review/export.jsonl?set=val&judged=${judged}&fill=${fill}` : "", "Not enough words yet to keep some aside");
  }

  async function loadImages() {
    const res = await fetch("/api/review/images").catch(() => null);
    if (!res?.ok) return;
    const s = await res.json();
    $("imageState").textContent = `${s.corrected} corrected, ${s.waiting} waiting`;
    $("imageDays").textContent = s.days;
    $("imageNote").textContent = s.unchecked ? `${s.unchecked} older image line${s.unchecked === 1 ? " was" : "s were"} kept before ID cards were checked for, so never used. Remove ${s.unchecked === 1 ? "it" : "them"} in the table below.` : "";
    const b = $("imageMakeBtn");
    b.textContent = `Save as version ${s.next}`;
    b.disabled = !s.corrected;
    b.title = s.corrected ? "" : "Correct an image line first";
    $("imageList").innerHTML = s.versions.length
      ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Version</th><th>Lines</th><th>Left out</th><th>Read right today</th><th>Pictures</th><th></th></tr></thead><tbody>${s.versions
          .map(
            (v) => `<tr><td class="cell-main">${v.version}<div class="guard-model-note">${escapeHtml(new Date(v.madeAt).toLocaleDateString())}</div></td>
              <td>${v.lines}<div class="guard-model-note">${v.train} to train on, ${v.check} to check with</div></td>
              <td>${v.leftOut.personal + v.leftOut.repeated}<div class="guard-model-note">${v.withPersonal ? "Personal data included" : `${v.leftOut.personal} with personal data`}${v.leftOut.repeated ? `, ${v.leftOut.repeated} repeated` : ""}</div></td>
              <td>${v.readRight} of ${v.lines}</td><td>${v.gone ? "Deleted" : `Until ${escapeHtml(new Date(v.until).toLocaleDateString())}`}</td>
              <td><div class="btn-row">${v.gone ? "" : `<a class="btn small" href="/api/review/images/${v.version}.zip" download aria-label="Download image version ${v.version}">Download</a>`}<button class="btn small" type="button" data-images="${v.version}" aria-label="Delete image version ${v.version}">Delete</button></div></td></tr>`
          )
          .join("")}</tbody></table></div>`
      : "";
  }

  let modelTimer;
  let models = [];
  async function loadModels(answer) {
    clearTimeout(modelTimer);
    const res = answer ? null : await fetch("/api/review/models").catch(() => null);
    if (!answer && !res?.ok) return;
    const s = answer ?? (await res.json());
    models = s.models;
    const now = models.find((m) => m.inUse);
    $("modelState").textContent = !now ? "no local model is set up" : s.running ? `testing ${s.running.name}` : `${now.name} is in use`;
    $("modelMsg").textContent = s.running
      ? `Testing ${s.running.name}: ${s.running.done} of ${s.running.of || "…"}. People's messages can be slower until it ends.`
      : s.failed
        ? `The test stopped. ${s.failed}`
        : "";
    $("modelStopBtn").hidden = !s.running;
    $("modelBackBtn").hidden = !s.canGoBack || !!s.running;
    const words = (list) => (list.length ? `<div class="guard-model-note">${list.slice(0, 8).map(escapeHtml).join(", ")}${list.length > 8 ? "…" : ""}</div>` : "");
    $("modelList").innerHTML = now
      ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Model</th><th>Personal words let through</th><th>Ordinary words hidden</th><th>Names missed</th><th>Time a word</th><th></th></tr></thead><tbody>${models
          .map((m, i) => {
            const r = m.score;
            const verdict = !m.verdict ? "" : m.verdict.better ? "No worse on any count" : `Not better: it ${m.verdict.against.join("; it ")}`;
            return `<tr><td class="cell-main">${escapeHtml(m.name)}<div class="guard-model-note">${m.inUse ? "In use" : escapeHtml(m.server)}${r ? `, tested ${escapeHtml(new Date(r.testedAt).toLocaleDateString())}` : ""}</div>${verdict ? `<div class="guard-model-note">${escapeHtml(verdict)}</div>` : ""}</td>
              ${r ? `<td>${r.letThrough.length} of ${r.personal}${words(r.letThrough)}</td><td>${r.hidden.length} of ${r.ordinary}${words(r.hidden)}</td><td>${r.namesMissed.length} of ${r.names}${words(r.namesMissed)}</td><td>${(r.msPerWord / 1000).toFixed(1)} s</td>` : `<td colspan="4">Not tested yet</td>`}
              <td><div class="btn-row">${s.running ? "" : `<button class="btn small" type="button" data-test="${i}" aria-label="Test ${escapeHtml(m.name)}">${r ? "Test again" : "Test"}</button>${m.verdict ? `<button class="btn small${m.verdict.better ? " primary" : ""}" type="button" data-use="${i}" aria-label="Switch to ${escapeHtml(m.name)}">Switch to this</button>` : ""}`}</div></td></tr>`;
          })
          .join("")}</tbody></table></div>`
      : "";
    if (s.running) modelTimer = setTimeout(() => loadModels(), 3000);
  }
  async function modelAct(what, id) {
    try {
      await loadModels(await send("POST", `/api/review/models/${what}`, { id }));
    } catch (err) {
      window.tell(err.message);
      loadModels();
    }
  }

  async function loadDatasets(words) {
    const res = await fetch("/api/review/datasets").catch(() => null);
    if (!res?.ok) return;
    const { next, versions } = await res.json();
    const b = $("datasetMakeBtn");
    b.textContent = `Save as version ${next}`;
    b.disabled = !words;
    b.title = words ? "A fixed copy with the older training rows and the test set" : "Answer a word first";
    $("datasetList").innerHTML = versions.length
      ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Version</th><th>Answered words</th><th>Rows to train on</th><th>Check / test rows</th><th>Test set</th><th></th></tr></thead><tbody>${versions
          .map(
            (v) => `<tr><td class="cell-main">${v.version}<div class="guard-model-note">${escapeHtml(new Date(v.madeAt).toLocaleDateString())}</div></td>
              <td>${v.words}${v.added && v.added !== v.words ? ` (${v.added > 0 ? "+" : ""}${v.added})` : ""}<div class="guard-model-note">${v.personal} personal, ${v.notPersonal} not${v.ready ? "" : ". Too few to train on yet"}</div></td>
              <td>${v.rows.train}<div class="guard-model-note">${v.from.answered} answered, ${v.from.madeUp} made up, ${v.from.older} older${v.leftOut ? `. ${v.leftOut} left out: the test asks about the same word` : ""}</div></td>
              <td>${v.rows.check} / ${v.rows.test}</td><td><code>${escapeHtml(v.testSet)}</code></td>
              <td><div class="btn-row"><a class="btn small" href="/api/review/datasets/${v.version}.zip" download aria-label="Download version ${v.version}">Download</a><button class="btn small" type="button" data-dataset="${v.version}" aria-label="Delete version ${v.version}">Delete</button></div></td></tr>`
          )
          .join("")}</tbody></table></div><p class="subtitle">Undo or Remove doesn't change a saved version; delete the version too if its data should go. Compare models only on the same test set.</p>`
      : "";
  }

  async function loadReview() {
    if (busy || !admin) return;
    busy = true;
    try {
      const f = $("reviewFilter").value;
      const res = await fetch(`/api/review${f ? `?status=${f}` : ""}`);
      if (res.ok) render(await res.json());
    } catch {
      // server unreachable: keep what is shown
    } finally {
      busy = false;
    }
  }
  window.loadReview = loadReview;

  async function send(method, url, body) {
    const res = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  $("reviewItems")?.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    try {
      if (d.personal) {
        const kind = document.querySelector(`select[data-kind="${d.personal}"]`).value;
        await send("PUT", `/api/review/${d.personal}/label`, { personal: true, kind });
      } else if (d.notpersonal) await send("PUT", `/api/review/${d.notpersonal}/label`, { personal: false });
      else if (d.agree) {
        const row = (await (await fetch("/api/review")).json()).items.find((i) => i.id === d.agree);
        if (row?.judge) await send("PUT", `/api/review/${d.agree}/label`, { personal: row.judge.personal, kind: row.judge.kind, note: "agreed with judge" });
      } else if (d.fix) await send("PUT", `/api/review/${d.fix}/fix`, { text: document.querySelector(`input[data-fixtext="${d.fix}"]`).value });
      else if (d.right) {
        const row = (await (await fetch("/api/review")).json()).items.find((i) => i.id === d.right);
        if (row) await send("PUT", `/api/review/${d.right}/fix`, { text: row.span });
      } else if (d.clear) await send("DELETE", `/api/review/${d.clear}/label`);
      else if (d.del) {
        if (!(await ask("Remove this word from the queue?", "If it is remembered, Swaparang forgets it.", "Remove word", { danger: true }))) return;
        await send("DELETE", `/api/review/${d.del}`);
      } else return;
      loadReview();
    } catch (err) {
      window.tell(err.message);
    }
  });

  $("trainingJudged")?.addEventListener("change", loadTraining);
  $("trainingFill")?.addEventListener("change", loadTraining);
  $("imageMakeBtn")?.addEventListener("click", async (e) => {
    const withPersonal = $("imagePersonal").checked;
    if (withPersonal && !(await ask("Save pictures with real personal data?", "Names, numbers and other details stay readable to anyone with the downloaded file.", "Save real pictures", { danger: true }))) return;
    e.target.disabled = true;
    try {
      await send("POST", "/api/review/images", { withPersonal });
    } catch (err) {
      window.tell(err.message);
    }
    loadImages();
  });
  $("imageList")?.addEventListener("click", async (e) => {
    const n = e.target.closest("[data-images]")?.dataset.images;
    if (!n || !(await ask(`Delete image version ${n}?`, "This can't be undone, and its number is not used again.", `Delete version ${n}`, { danger: true }))) return;
    try {
      await send("DELETE", `/api/review/images/${n}`);
    } catch (err) {
      window.tell(err.message);
    }
    loadImages();
  });
  $("modelBox")?.addEventListener("toggle", (e) => e.target.open && loadModels());
  $("modelStopBtn")?.addEventListener("click", () => modelAct("stop"));
  $("modelBackBtn")?.addEventListener("click", async () => (await ask("Go back to the model used before?", "It checks every message from now on.", "Go back")) && modelAct("back"));
  $("modelList")?.addEventListener("click", async (e) => {
    const { test, use } = e.target.closest("button")?.dataset ?? {};
    if (test) return modelAct("test", models[test].id);
    const m = use && models[use];
    if (!m) return;
    const warn = m.verdict.better ? "" : ` The test says it isn't better: it ${m.verdict.against.join("; it ")}.`;
    if ((await ask(`Switch to ${m.name}?`, `It checks every message from now on. You can go back.${warn}`, "Switch model", { danger: !m.verdict.better }))) modelAct("use", m.id);
  });
  $("datasetMakeBtn")?.addEventListener("click", async (e) => {
    e.target.disabled = true;
    try {
      await send("POST", "/api/review/datasets", { judged: $("trainingJudged").checked, fill: $("trainingFill").checked });
    } catch (err) {
      window.tell(err.message);
    }
    loadTraining();
  });
  $("datasetList")?.addEventListener("click", async (e) => {
    const n = e.target.closest("[data-dataset]")?.dataset.dataset;
    if (!n || !(await ask(`Delete version ${n}?`, "This can't be undone, and its number is not used again.", `Delete version ${n}`, { danger: true }))) return;
    try {
      await send("DELETE", `/api/review/datasets/${n}`);
    } catch (err) {
      window.tell(err.message);
    }
    loadTraining();
  });
  $("trainingClearBtn")?.addEventListener("click", async () => {
    if (!(await ask("Delete the expired training examples?", "These are the ones whose sentences have expired. Examples still in the queue stay. This can't be undone.", "Delete examples", { danger: true }))) return;
    try {
      await send("DELETE", "/api/review/training/older");
      await loadTraining();
    } catch (err) {
      window.tell(err.message);
    }
  });
  $("reviewRefreshBtn")?.addEventListener("click", loadReview);
  $("reviewFilter")?.addEventListener("change", loadReview);
  $("reviewJudgeBtn")?.addEventListener("click", async () => {
    const b = $("reviewJudgeBtn");
    b.disabled = true;
    const was = b.textContent;
    b.textContent = "Asking…";
    try {
      const r = await send("POST", "/api/review/judge", { limit: 10 });
      if (r.errors?.length) window.tell(`Judged ${r.judged}. Errors: ${r.errors.join("; ")}`);
    } catch (err) {
      window.tell(err.message);
    } finally {
      b.textContent = was;
      loadReview();
    }
  });

  // "Report a miss" on other pages: opens the form, with the text at hand already in it
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-report]");
    if (!a) return;
    const text = $("reviewReportText");
    if (a.dataset.report) text.value = $(a.dataset.report).value;
    setTimeout(() => {
      (text.value ? $("reviewReportSpan") : text).focus();
      $("reviewReportForm").scrollIntoView({ block: "center" });
    }, 100); // once the page has changed
  });

  $("reviewReportForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("reviewReportMsg");
    const kind = $("reviewReportExpect").value;
    try {
      await send("POST", "/api/review/report", {
        text: $("reviewReportText").value,
        span: $("reviewReportSpan").value,
        personal: kind !== "NONE",
        origin: $("reviewReportOrigin").value,
        ...(kind !== "NONE" ? { kind } : {})
      });
      msg.textContent = !admin ? "Sent. Your admin sees it in the review queue." : kind === "NONE" ? "Added to the queue." : "Added to the queue. Press Personal next to it and Swaparang will hide it from now on.";
      $("reviewReportSpan").value = "";
      if (!admin) $("reviewReportText").value = "";
      loadReview();
    } catch (err) {
      msg.textContent = err.message;
    }
  });
})();
