// SPDX-License-Identifier: AGPL-3.0-only
/** The small pages the server writes itself on the way in: connecting an AI app, and what a provider sign-in ended with */

export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** `body` is HTML: escape what goes into it. `head` goes into <head> as it is. */
export const entryPage = (title: string, body: string, head: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${head}<title>${escapeHtml(title)}</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/entry.css"></head><body class="entry"><main class="entry-main">
<a class="entry-mark" href="/"><svg viewBox="8 6 48 52" aria-hidden="true"><path class="a" d="M50 12H24a10 10 0 0 0 0 20h8"/><path class="b" d="M14 52h26a10 10 0 0 0 0-20h-8"/></svg>swaparang</a>
<div class="entry-box">${body}</div>
<p class="entry-foot"><a href="/privacy" target="_blank" rel="noopener">Privacy</a><a href="/terms" target="_blank" rel="noopener">Terms</a></p></main>
<div class="entry-art" aria-hidden="true"><svg viewBox="0 0 100 118"><path class="a" pathLength="1" d="M400 16H40A21.5 21.5 0 0 0 40 59H50.4"/><text class="says" x="37" y="12.5">The AI writes</text><text x="37" y="21.5">Ella Ashby</text><path class="b" pathLength="1" d="M50 59H60A21.5 21.5 0 0 1 60 102H-300"/><text class="says" x="12" y="98.5">You read</text><text x="12" y="107.5">Emily Carter</text></svg></div>
</body></html>`;
