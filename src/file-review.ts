// SPDX-License-Identifier: AGPL-3.0-only
/**
 * A second look at attached PDFs and Word files, for the review queue only.
 *
 * The local decision model reads what people type; an attachment is checked by the rules alone
 * (SWAPARANG_MODEL_SCOPE), so a name the rules miss in a PDF is seen by nobody. Here the model is asked
 * about a few words the rules left in the file, later and in the background, and the ones it calls
 * personal go to the queue. The request itself is not changed or held up; once an admin answers
 * "personal", the word is hidden from then on like any other.
 */
import crypto from "node:crypto";
import { SwaparangState } from "./cache.js";
import { decisionTextDetector, findNames, makeDecider, type Decider } from "./decision.js";
import { encodeText } from "./encoder.js";
import { runFor, turnsAt, type Turns } from "./fair-turn.js";
import { decisionModelFromEnv } from "./prompt-models.js";
import type { ItemOrigin, ReviewQueue } from "./review-queue.js";
import { isPrivateEndpoint } from "./text-model.js";

export type FileReview = (text: string, origin: ItemOrigin) => void;

export interface FileReviewOptions {
  decide: Decider;
  turns?: Turns;
  /** words already hidden everywhere or on the Keep list: nothing to ask */
  settled?: (word: string) => boolean;
  /** words asked about per file (default 5) */
  perFile?: number;
  /** wait before a file is read, so the request it came with goes first (default 20 s) */
  delayMs?: number;
}

const WAITING_MAX = 20;
const SEEN_MAX = 500;

export function fileReview(queue: ReviewQueue, opts: FileReviewOptions): FileReview {
  const seen = new Set<string>(); // a chat sends its files again every turn
  let line: Promise<void> = Promise.resolve();
  let waiting = 0;
  const look = async (text: string, origin: ItemOrigin) => {
    const left = (await encodeText(text, new SwaparangState())).cloaked;
    let asked = 0;
    const detect = decisionTextDetector(opts.decide, {
      maxCandidates: 40,
      skip: (w) => !left.includes(w) || opts.settled?.(w) === true || ++asked > (opts.perFile ?? 5),
      turns: opts.turns,
      budgetMs: 60_000,
      onTrace: (traces, t) => void queue.fromDecision(traces, t, { origin, missed: true })
    });
    await runFor("(review)", () => detect(text));
  };
  return (raw, origin) => {
    const text = raw.replace(/^\[Attached [^\n]*\n/, ""); // our own first line
    const id = crypto.createHash("sha256").update(text).digest("base64url");
    if (text.trim().length < 3 || seen.has(id) || waiting >= WAITING_MAX) return;
    seen.add(id);
    if (seen.size > SEEN_MAX) seen.delete(seen.values().next().value!);
    waiting++;
    line = line
      .then(() => new Promise<void>((go) => setTimeout(go, opts.delayMs ?? 20_000).unref?.()))
      .then(() => look(text, origin))
      .catch(() => undefined) // the model is down or busy: this file is not looked at
      .finally(() => void waiting--);
  };
}

/** Reads a sentence for other people's names before it becomes a training example; undefined without a local decision model */
export function nameFinderFromEnv(env = process.env): ((text: string) => Promise<string[]>) | undefined {
  const d = decisionModelFromEnv(env);
  if (!d || (!d.allowRemote && !isPrivateEndpoint(d.baseUrl))) return undefined;
  const decide = makeDecider({ baseUrl: d.baseUrl, model: d.model, apiKey: d.apiKey, timeoutMs: d.timeoutMs });
  const turns = turnsAt(`${d.baseUrl} ${d.model}`, d.concurrency ?? 4);
  return (text) => runFor("(review)", () => findNames(decide, text, turns));
}

/** From the environment; undefined without a local decision model, or with SWAPARANG_REVIEW_FILES=0 */
export function fileReviewFromEnv(queue: ReviewQueue, settled: (word: string) => boolean, env = process.env): FileReview | undefined {
  if (/^(0|false|no|off)$/i.test(env.SWAPARANG_REVIEW_FILES ?? "")) return undefined;
  const d = decisionModelFromEnv(env);
  if (!d || (!d.allowRemote && !isPrivateEndpoint(d.baseUrl))) return undefined;
  return fileReview(queue, {
    decide: makeDecider({ baseUrl: d.baseUrl, model: d.model, apiKey: d.apiKey, method: d.method, timeoutMs: d.timeoutMs }),
    turns: turnsAt(`${d.baseUrl} ${d.model}`, d.concurrency ?? 4),
    settled
  });
}
