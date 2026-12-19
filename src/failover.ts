// SPDX-License-Identifier: AGPL-3.0-only
import { Connection } from "./gateway-store.js";
import { CallContext } from "./gateway-traffic.js";

/**
 * A key may name backup connections. When the first service is down, over its limit or too slow to start,
 * the same masked request goes to the next one on the key's list. Never to a service that isn't on the list,
 * and never once an answer has started: half answers are not joined.
 */
const seconds = (name: string, fallback: number) => {
  const n = Number(process.env[name]);
  return n > 0 ? n : fallback;
};
/** how long a service may take to start answering while a backup is left */
const patience = () => seconds("SWAPARANG_SWITCH_AFTER_SECONDS", 45) * 1000;
/** how long a service that failed is tried last */
const REST_MS = 60_000;

/** connection id -> when it may be tried first again. ponytail: in memory, per process */
const resting = new Map<string, number>();

/** down or over its limit; a refused request or a wrong key is the sender's to see */
const unavailable = (status: number) => status >= 500 || status === 429 || status === 402 || status === 408;

export async function firstToAnswer<R extends { up: Response }>(
  route: Connection[],
  client: AbortSignal,
  call: CallContext | undefined,
  ask: (conn: Connection, signal: AbortSignal) => Promise<R>
): Promise<{ conn: Connection; reply: R }> {
  const now = Date.now();
  const rests = (c: Connection) => (resting.get(c.id) ?? 0) > now;
  const order = route.length > 1 ? [...route.filter((c) => !rests(c)), ...route.filter(rests)] : route;
  const skipped: string[] = order[0] === route[0] ? [] : [`${route[0].name}: not answering a moment ago`];
  for (let i = 0; ; i++) {
    const conn = order[i];
    const last = i === order.length - 1;
    const slow = new AbortController();
    const timer = last ? undefined : setTimeout(() => slow.abort(), patience());
    if (call) {
      call.connectionId = conn.id;
      call.connectionName = conn.name;
      call.switched = skipped.length ? skipped.join("; ") : undefined;
    }
    let why: string;
    try {
      const reply = await ask(conn, AbortSignal.any([client, slow.signal]));
      if (!unavailable(reply.up.status)) {
        resting.delete(conn.id);
        return { conn, reply };
      }
      if (last) return { conn, reply };
      await reply.up.body?.cancel().catch(() => undefined);
      why = reply.up.status === 429 || reply.up.status === 402 ? "over its limit" : `error ${reply.up.status}`;
    } catch (err) {
      if (last || client.aborted) throw Object.assign(err as Error, { connectionName: conn.name });
      why = slow.signal.aborted ? "too slow to start" : "couldn't be reached";
    } finally {
      clearTimeout(timer);
    }
    resting.set(conn.id, Date.now() + REST_MS);
    skipped.push(`${conn.name}: ${why}`);
  }
}
