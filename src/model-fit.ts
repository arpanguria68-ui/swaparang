// SPDX-License-Identifier: AGPL-3.0-only
/**
 * One chat request, many services. Apps written for Claude ask for things other services refuse: a longer reply
 * than the model can give, a field it doesn't know. No list of providers is kept here: when a service refuses a
 * request and names the reason, the request is changed in that one point and asked again, and the change is
 * remembered for that connection and model.
 */
type Body = Record<string, unknown>;
type Msg = Record<string, unknown> & { role?: string };
type Change = (b: Body) => Body;

const without = (key: string): Change => (b) => {
  const { [key]: _gone, ...rest } = b;
  return rest;
};
const messagesOf = (b: Body) => (Array.isArray(b.messages) ? (b.messages as Msg[]) : []);
const withoutReasoning: Change = (b) => ({ ...b, messages: messagesOf(b).map(({ reasoning_content: _gone, ...m }) => m) });

/** The change a refusal asks for; null when it says nothing that can be helped here */
function changeFor(said: string, b: Body): { change: Change; keep: boolean } | null {
  const hasReasoning = messagesOf(b).some((m) => m.reasoning_content !== undefined);
  if (/reasoning_content/.test(said)) {
    // thoughts of an earlier turn are gone (a restart): answer without thinking rather than not at all
    if (/pass(?:ed)? back|missing|required/i.test(said) && !b.thinking) return { change: (x) => ({ ...withoutReasoning(x), thinking: { type: "disabled" } }), keep: false };
    if (hasReasoning) return { change: withoutReasoning, keep: true };
  }
  if (b.max_tokens !== undefined) {
    if (/max_completion_tokens/.test(said)) return { change: (x) => (x.max_tokens === undefined ? x : { ...without("max_tokens")(x), max_completion_tokens: x.max_tokens }), keep: true };
    if (/max_tokens|max_new_tokens|context length|context window|output tokens/i.test(said)) {
      const top = /context/i.test(said) ? 0 : Number(/(?:\[\s*\d+\s*,|less than or equal to|at most|<=|up to|maximum(?: value)?(?: is| of)?)\D{0,12}(\d{3,7})/i.exec(said)?.[1] ?? 0);
      if (top && top < Number(b.max_tokens)) return { change: (x) => (x.max_tokens === undefined ? x : { ...x, max_tokens: Math.min(Number(x.max_tokens), top) }), keep: true };
      return { change: without("max_tokens"), keep: false };
    }
  }
  for (const k of ["stream_options", "temperature", "top_p", "stop", "tool_choice"]) if (b[k] !== undefined && new RegExp(`\\b${k}\\b`).test(said)) return { change: without(k), keep: true };
  if (/role .?user.? after role .?tool/i.test(said)) {
    const change: Change = (x) => ({ ...x, messages: messagesOf(x).flatMap((m, i, all) => (m.role === "user" && all[i - 1]?.role === "tool" ? [{ role: "assistant", content: "Understood." }, m] : [m])) });
    return { change, keep: true };
  }
  return null;
}

const learned = new Map<string, Change[]>();

/** Send a chat request, changed as the service asks; the last reply is returned as it is, its text still unread */
export async function postFitted<R extends { up: Response }>(memo: string, body: Body, post: (b: Body) => Promise<R>): Promise<R> {
  let b = (learned.get(memo) ?? []).reduce((x, f) => f(x), body);
  for (let tries = 0; ; tries++) {
    const r = await post(b);
    if ((r.up.status !== 400 && r.up.status !== 422) || tries === 4) return r;
    const found = changeFor((await r.up.clone().text().catch(() => "")).slice(0, 4000), b);
    if (!found) return r;
    await r.up.body?.cancel().catch(() => undefined);
    b = found.change(b);
    if (found.keep) {
      if (learned.size > 5000) learned.clear();
      learned.set(memo, [...(learned.get(memo) ?? []), found.change]);
    }
  }
}

/**
 * What a model thought before it called a tool. Some services (DeepSeek) refuse the next turn without it, and
 * apps written for Claude don't carry it. Kept in memory only, as the service wrote it: with stand-ins.
 */
const thoughts = new Map<string, string>();
const thoughtKeys = (where: string, m: Msg) => {
  const calls = Array.isArray(m.tool_calls) ? (m.tool_calls as Array<{ id?: string }>) : [];
  return calls.length ? calls.filter((c) => c.id).map((c) => `${where}\n#${c.id}`) : typeof m.content === "string" && m.content ? [`${where}\n${m.content}`] : [];
};
export function keepThoughts(where: string, reply: Msg, thought: unknown): void {
  if (typeof thought !== "string" || !thought) return;
  for (const k of thoughtKeys(where, reply)) {
    thoughts.delete(k);
    thoughts.set(k, thought);
  }
  // ponytail: the oldest go first past 2000 turns; a lost one means one answer without thinking
  while (thoughts.size > 2000) thoughts.delete(thoughts.keys().next().value!);
}
export function withThoughts(where: string, body: Body): Body {
  if (!body.tools || !thoughts.size) return body;
  return {
    ...body,
    messages: messagesOf(body).map((m) => {
      const t = m.role === "assistant" ? thoughtKeys(where, m).map((k) => thoughts.get(k)).find(Boolean) : undefined;
      return t ? { ...m, reasoning_content: t } : m;
    })
  };
}

/** The text of a reply's content: a string, or a list of parts (Mistral's reasoning models) */
export const replyText = (c: unknown): string =>
  typeof c === "string" ? c : Array.isArray(c) ? c.map((p: { type?: string; text?: unknown }) => (p?.type === "text" && typeof p.text === "string" ? p.text : "")).join("") : "";
