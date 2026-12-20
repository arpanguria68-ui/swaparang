// SPDX-License-Identifier: AGPL-3.0-only
import type { Connection } from "./gateway-store.js";
import { postWithModel } from "./model-names.js";

/** The "Test" button beside a connection: one short fixed message, sent the way a key's requests are. */
export interface Allowance {
  /** "requests" or "tokens" */
  what: string;
  limit?: number;
  left?: number;
  /** seconds until it is full again */
  resetsIn?: number;
}

export interface ConnectionTest {
  state: "ok" | "limited" | "key" | "model" | "down" | "unexpected";
  message: string;
  ms: number;
  status?: number;
  /** what the service says is left; empty when it doesn't say */
  limits: Allowance[];
}

const count = (v: string | null): number | undefined => (v !== null && /^\d+(?:\.\d+)?$/.test(v.trim()) ? Number(v) : undefined);
const UNIT: Record<string, number> = { ms: 0.001, s: 1, m: 60, h: 3600, d: 86400 };

/** "6m0s", "20ms", "12", an epoch in seconds or milliseconds, or a date, as seconds from now */
export function secondsUntil(v: string | null, now = Date.now()): number | undefined {
  const t = v?.trim();
  if (!t) return undefined;
  const n = count(t);
  if (n !== undefined) return Math.max(0, Math.ceil(n > 1e11 ? (n - now) / 1000 : n > 1e9 ? n - now / 1000 : n));
  if (/^(?:\d+(?:\.\d+)?(?:ms|[smhd]))+$/.test(t)) return Math.ceil([...t.matchAll(/(\d+(?:\.\d+)?)(ms|[smhd])/g)].reduce((sum, [, x, u]) => sum + Number(x) * UNIT[u], 0));
  const at = Date.parse(t);
  return Number.isNaN(at) ? undefined : Math.max(0, Math.ceil((at - now) / 1000));
}

/** What is left, from the headers services answer with: OpenAI's names, Anthropic's, and the plain ones */
export function allowances(h: Headers, now = Date.now()): Allowance[] {
  const out: Allowance[] = [];
  const read = (what: string, name: (part: string) => string) => {
    if (out.some((a) => a.what === what)) return;
    const limit = count(h.get(name("limit")));
    const left = count(h.get(name("remaining")));
    if (limit !== undefined || left !== undefined) out.push({ what, limit, left, resetsIn: secondsUntil(h.get(name("reset")), now) });
  };
  for (const what of ["requests", "tokens"]) {
    read(what, (p) => `x-ratelimit-${p}-${what}`);
    read(what, (p) => `anthropic-ratelimit-${what}-${p}`);
  }
  read("requests", (p) => `x-ratelimit-${p}`);
  read("requests", (p) => `ratelimit-${p}`);
  return out;
}

export async function testConnection(conn: Connection, to: { base: string; headers: Record<string, string> }, timeoutMs = 90_000): Promise<ConnectionTest> {
  const began = Date.now();
  const done = (state: ConnectionTest["state"], message: string, up?: Response): ConnectionTest => ({ state, message, ms: Date.now() - began, status: up?.status, limits: up ? allowances(up.headers) : [] });
  const model = conn.defaultModel || "local-model";
  try {
    const body = { model, messages: [{ role: "user", content: "Reply with the word OK." }] };
    const { up, hint } = await postWithModel(conn.id, `${to.base}/chat/completions`, to.base, to.headers, body, AbortSignal.timeout(timeoutMs));
    const text = await up.text();
    let j: { choices?: unknown; error?: { message?: unknown } | string } | undefined;
    try {
      j = JSON.parse(text);
    } catch {
      // a web page or plain text
    }
    if (up.ok) {
      return Array.isArray(j?.choices) ? done("ok", "Working.", up) : done("unexpected", "It answered, but not with a chat reply. Check the service address: it usually ends in /v1.", up);
    }
    if (up.status === 401 || up.status === 403) return done("key", "The service refused the API key.", up);
    if (up.status === 402) return done("limited", "The account has no credit left.", up);
    if (up.status === 429) {
      const wait = secondsUntil(up.headers.get("retry-after"));
      return done("limited", `Over its limit, or out of credit.${wait ? ` The service asks to wait ${wait} s.` : ""}`, up);
    }
    if (hint) return done("model", hint, up);
    if (up.status === 404) return done("model", `Nothing answers there. Check the service address and the model "${model}".`, up);
    if (up.status >= 500) return done("down", "The service has a problem of its own. Try again in a few minutes.", up);
    let why = typeof j?.error === "string" ? j.error : typeof j?.error?.message === "string" ? j.error.message : "";
    // some services repeat the key they were sent
    const key = to.headers.authorization?.slice("Bearer ".length);
    if (key) why = why.replaceAll(key, "[key]");
    return done("unexpected", `It refused the test message${why ? `: ${why.slice(0, 200)}` : "."}`, up);
  } catch (e) {
    const err = e as Error & { cause?: { code?: string } };
    if (err.name === "TimeoutError") return done("down", `No answer within ${Math.round(timeoutMs / 1000)} seconds.`);
    return done("down", `Couldn't reach it${err.cause?.code ? ` (${err.cause.code})` : ""}. Check the service address.`);
  }
}
