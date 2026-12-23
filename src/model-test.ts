// SPDX-License-Identifier: AGPL-3.0-only
/**
 * Is a new decision model better than the one in use? Both answer the same fixed, made-up test
 * (src/test-set.ts), asked exactly as live text is, and an admin decides. Nothing switches by itself.
 *
 * Models come only from servers the operator set up: the decision model's own, a second one for the
 * newcomer (SWAPARANG_DECISION_NEXT_URL) and the bundled local models. The choice is kept beside the
 * vault and lies over the environment; when the environment names another model later, that one wins.
 */
import fs from "node:fs";
import path from "node:path";
import { contextHint, excerpt, findNames, KIND_LABELS, KIND_OPTIONS, KIND_QUESTION, makeDecider, PERSONAL_OPTIONS, PERSONAL_QUESTION, type Decider } from "./decision.js";
import { runFor, turnsAt, type Turns } from "./fair-turn.js";
import { isFieldName, isLabelPhrase, startsLabel } from "./header-words.js";
import { decisionModelFromEnv, type DecisionModelConfig } from "./prompt-models.js";
import { namesCases, testCases, testSetId, tuningCount } from "./test-set.js";
import { isPrivateEndpoint } from "./text-model.js";

export interface ModelScore {
  testedAt: string;
  testSet: string;
  /** the model file that was tested: another one under the same name needs its own test */
  file: string;
  /** a word is personal from this probability on */
  threshold: number;
  /** personal words, and how many (which) would have been let through */
  personal: number;
  letThrough: string[];
  /** ordinary words, and which would have been hidden */
  ordinary: number;
  hidden: string[];
  /** of the personal words caught, how many got the right kind */
  kindRight: number;
  /** people named in the messages, and who was not listed */
  names: number;
  namesMissed: string[];
  /** listed as a name but isn't one (each is still asked about, so this costs only time) */
  namesExtra: string[];
  /** half of the words took less than this */
  msPerWord: number;
}

export interface ModelRow {
  id: string;
  name: string;
  server: string;
  inUse: boolean;
  /** undefined until it was tested as it is now, on the test set as it is now */
  score?: ModelScore;
  verdict?: Verdict;
}
export interface Verdict {
  better: boolean;
  /** why not, in words for an admin */
  against: string[];
}

interface Choice {
  url: string;
  model: string;
  threshold: number;
}
interface Saved {
  /** the model the environment named when these choices were made */
  base: string;
  /** the last one is in use; none = the environment's */
  choices: Choice[];
  scores: Record<string, ModelScore>;
}
interface Served {
  id: string;
  url: string;
  model: string;
  file: string;
}

const trim = (u: string) => u.trim().replace(/\/+$/, "");
const idOf = (url: string, model: string) => `${trim(url)} ${model}`;

/** "user_id", "delivery_status": the names of fields are never hidden, whatever a model says (prompt-models.ts, keeping) */
const neverHidden = (span: string, text: string) => isFieldName(span, text) || isLabelPhrase(span) || startsLabel(span, text);

/** Ask every question of the test. The first `tuningCount()` sentences only choose the cut-off, when none is given. */
export async function scoreModel(
  decide: Decider,
  opts: { threshold?: number; radius?: number; turns?: Turns; stop?: AbortSignal; onProgress?: (done: number, of: number) => void }
): Promise<Omit<ModelScore, "testedAt" | "testSet" | "file">> {
  const turn = opts.turns ?? ((job) => job());
  const cases = testCases();
  const people = namesCases();
  const tuning = tuningCount();
  const skip = opts.threshold === undefined ? 0 : tuning; // a fixed cut-off needs no tuning
  const of = cases.length - skip + people.length;
  let done = 0;
  const step = () => opts.onProgress?.(++done, of);
  const ask = <T>(job: () => Promise<T>) =>
    turn(() => {
      opts.stop?.throwIfAborted();
      return job();
    });

  const asked: Array<{ i: number; p: number; ms: number; hint: string }> = [];
  for (let i = skip; i < cases.length; i++) {
    const c = cases[i];
    const never = neverHidden(c.span, c.text);
    const hint = never ? "" : contextHint(c.text, c.span);
    const a = hint || never ? undefined : await ask(() => decide(excerpt(c.text, c.span, opts.radius ?? 160), PERSONAL_QUESTION(c.span), PERSONAL_OPTIONS, opts.stop));
    asked.push({ i, p: a ? a.probs[1] : never ? 0 : 1, ms: a?.ms ?? 0, hint });
    step();
  }
  const threshold = opts.threshold ?? cutOff(asked.filter((a) => a.i < tuning).map((a) => ({ p: a.p, personal: cases[a.i].personal })));

  const judged = asked.filter((a) => a.i >= tuning);
  const letThrough: string[] = [];
  const hidden: string[] = [];
  let kindRight = 0;
  for (const a of judged) {
    const c = cases[a.i];
    const yes = a.p >= threshold;
    if (yes !== c.personal) (c.personal ? letThrough : hidden).push(c.span);
    else if (yes) {
      const label = a.hint || KIND_LABELS[(await ask(() => decide(excerpt(c.text, c.span, opts.radius ?? 160), KIND_QUESTION(c.span), KIND_OPTIONS, opts.stop))).choice];
      if (label === c.label) kindRight++;
    }
  }

  const namesMissed: string[] = [];
  const namesExtra: string[] = [];
  for (const c of people) {
    const found = await findNames(decide, c.text, ask);
    const has = (list: string[], n: string) => list.some((x) => x.toLowerCase().includes(n.toLowerCase()));
    namesMissed.push(...c.names.filter((n) => !has(found, n)));
    namesExtra.push(...found.filter((f) => !c.names.some((n) => has([f], n) || has([n], f))));
    step();
  }
  const times = judged.filter((a) => a.ms).map((a) => a.ms).sort((x, y) => x - y);
  const personal = judged.filter((a) => cases[a.i].personal).length;
  return { threshold, personal, letThrough, ordinary: judged.length - personal, hidden, kindRight, names: people.reduce((n, c) => n + c.names.length, 0), namesMissed, namesExtra, msPerWord: times[times.length >> 1] ?? 0 };
}

/** The cut-off with the fewest mistakes, a word let through counting as three hidden; the middle one of equals */
export function cutOff(answers: Array<{ p: number; personal: boolean }>): number {
  let best = Infinity;
  let at: number[] = [];
  for (let t = 5; t <= 95; t++) {
    const cost = answers.reduce((n, a) => n + (a.p >= t / 100 === a.personal ? 0 : a.personal ? 3 : 1), 0);
    if (cost < best) [best, at] = [cost, []];
    if (cost === best) at.push(t / 100);
  }
  return at[at.length >> 1];
}

/** Letting personal data through weighs most: one more word or name is reason enough not to switch */
export function compare(now: ModelScore, next: ModelScore): Verdict {
  const against: string[] = [];
  if (next.letThrough.length > now.letThrough.length) against.push(`lets ${next.letThrough.length} personal words through, the one in use ${now.letThrough.length}`);
  if (next.namesMissed.length > now.namesMissed.length) against.push(`misses ${next.namesMissed.length} names, the one in use ${now.namesMissed.length}`);
  if (next.hidden.length > now.hidden.length + Math.ceil(next.ordinary * 0.02)) against.push(`hides ${next.hidden.length} ordinary words, the one in use ${now.hidden.length}`);
  if (next.msPerWord > now.msPerWord * 1.5 + 50) against.push(`is slower: ${(next.msPerWord / 1000).toFixed(1)} s a word, the one in use ${(now.msPerWord / 1000).toFixed(1)} s`);
  return { better: !against.length, against };
}

export class DecisionModels {
  private saved: Saved;
  private running?: { id: string; name: string; done: number; of: number; stop: AbortController };
  private failed = "";

  /** `onSwitch` rebuilds what reads the environment */
  constructor(private processEnv: NodeJS.ProcessEnv, private file?: string, private onSwitch: () => void = () => {}) {
    const d = decisionModelFromEnv(processEnv);
    const base = d ? idOf(d.baseUrl, d.model) : "";
    this.saved = { base, choices: [], scores: {} };
    if (!file || !fs.existsSync(file)) return;
    try {
      const was = JSON.parse(fs.readFileSync(file, "utf8")) as Saved;
      this.saved.scores = was.scores ?? {};
      // messages are read by this model before anything is hidden: the address comes from the settings, never from the file
      const kept = (was.choices ?? []).flatMap((c) => {
        const url = this.servers().find((u) => u === c.url);
        return url && typeof c.model === "string" && c.threshold > 0 && c.threshold <= 1 ? [{ url, model: c.model, threshold: Number(c.threshold) }] : [];
      });
      if (was.base === base && kept.length === (was.choices ?? []).length) this.saved.choices = kept;
      else if (was.base === base) console.warn("[swaparang] The decision model chosen on the Review queue page is on a server the settings no longer name: using the one in the settings");
      else if (was.choices?.length) console.log("[swaparang] The settings name another decision model than when one was chosen on the Review queue page: using the one in the settings");
    } catch (e) {
      console.warn(`[swaparang] ${path.basename(file)} can't be read, using the decision model in the settings: ${(e as Error).message}`);
    }
  }

  onChange(fn: () => void) {
    this.onSwitch = fn;
  }

  /** The environment, with the chosen model in it */
  env(): NodeJS.ProcessEnv {
    const c = this.saved.choices.at(-1);
    if (!c) return this.processEnv;
    return {
      ...this.processEnv,
      SWAPARANG_DECISION_URL: c.url,
      SWAPARANG_DECISION_MODEL: c.model,
      SWAPARANG_DECISION_THRESHOLD: String(c.threshold),
      SWAPARANG_DECISION_KEY: this.keyFor(c.url)
    };
  }

  /** the key belongs to the server in the settings, and goes to no other */
  private keyFor(url: string): string | undefined {
    return trim(url) === trim(this.processEnv.SWAPARANG_DECISION_URL ?? "") ? this.processEnv.SWAPARANG_DECISION_KEY : undefined;
  }

  /** every server the settings name */
  private servers(): string[] {
    const e = this.processEnv;
    return [...new Set([e.SWAPARANG_DECISION_URL, e.SWAPARANG_DECISION_NEXT_URL, e.LMSTUDIO_BASE_URL].filter((u): u is string => !!u?.trim()).map(trim))];
  }

  private save() {
    if (!this.file) return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(`${this.file}.tmp`, JSON.stringify(this.saved), { mode: 0o600 });
    fs.renameSync(`${this.file}.tmp`, this.file);
  }

  private async served(): Promise<{ now: Served; all: Served[] } | undefined> {
    const d = decisionModelFromEnv(this.env());
    if (!d) return undefined;
    const usable = this.servers().filter((u) => d.allowRemote || isPrivateEndpoint(u));
    const all = (await Promise.all(usable.map((u) => this.modelsAt(u)))).flat();
    // llama.cpp serves one file and answers to any name: the name in the settings then means that file
    const here = all.filter((m) => m.url === trim(d.baseUrl));
    const found = here.find((m) => m.model === d.model) ?? (here.length === 1 ? here[0] : undefined);
    const now = { id: idOf(d.baseUrl, d.model), url: trim(d.baseUrl), model: d.model, file: found?.file ?? "" };
    return { now, all: [now, ...all.filter((m) => m !== found)] };
  }

  private async modelsAt(url: string): Promise<Served[]> {
    try {
      const key = this.keyFor(url);
      const res = await fetch(`${url}/models`, { headers: key ? { authorization: `Bearer ${key}` } : {}, signal: AbortSignal.timeout(3000) });
      if (!res.ok) return [];
      const { data } = (await res.json()) as { data?: Array<{ id: string; created?: number; meta?: unknown }> };
      // llama.cpp describes the file (meta) but dates it now; Ollama gives the day the model was made
      return (data ?? []).filter((m) => !/embed/i.test(m.id)).map((m) => ({ id: idOf(url, m.id), url, model: m.id, file: `${m.id} ${JSON.stringify(m.meta ?? m.created ?? "")}` }));
    } catch {
      return [];
    }
  }

  private scoreOf(m: Served): ModelScore | undefined {
    const s = this.saved.scores[m.id];
    return s && m.file && s.file === m.file && s.testSet === testSetId() ? s : undefined;
  }

  async list(): Promise<{ models: ModelRow[]; running?: { name: string; done: number; of: number }; failed?: string; canGoBack: boolean; sentences: number }> {
    const s = await this.served();
    const now = s && this.scoreOf(s.now);
    const r = this.running;
    return {
      models: (s?.all ?? []).map((m) => {
        const score = this.scoreOf(m);
        const inUse = m === s!.now;
        return { id: m.id, name: m.model, server: new URL(m.url).host, inUse, ...(score ? { score } : {}), ...(score && now && !inUse ? { verdict: compare(now, score) } : {}) };
      }),
      ...(r ? { running: { name: r.name, done: r.done, of: r.of } } : {}),
      ...(this.failed ? { failed: this.failed } : {}),
      canGoBack: this.saved.choices.length > 0,
      sentences: testCases().length - tuningCount() + namesCases().length
    };
  }

  private async find(id: string): Promise<{ now: Served; m: Served }> {
    const s = await this.served();
    const m = s?.all.find((x) => x.id === id);
    if (!s || !m) throw new Error("That model isn't on a server Swaparang knows.");
    if (!m.file) throw new Error("The model's server doesn't answer. Is it running?");
    return { now: s.now, m };
  }

  /** Starts a test, of the model in use too when it has none to compare with. Returns once it runs; `finished` ends with it. */
  async test(id: string): Promise<{ finished: Promise<void> }> {
    if (this.running) throw new Error(`${this.running.name} is being tested. Wait for it, or stop it.`);
    if (!testCases().length) throw new Error("The fixed test set is not in this copy of Swaparang (eval/decision).");
    const stop = new AbortController();
    const run = (this.running = { id, name: id.split(" ").slice(1).join(" "), done: 0, of: 0, stop });
    this.failed = "";
    try {
      const { now, m } = await this.find(id);
      const todo = m === now || this.scoreOf(now) || !now.file ? [m] : [now, m];
      const finished = (async () => {
        try {
          for (const x of todo) {
            run.name = x.model;
            await this.testOne(x, x === now, run);
          }
        } catch (e) {
          this.failed = stop.signal.aborted ? "" : `${run.name}: ${(e as Error).message}`;
        } finally {
          this.running = undefined;
        }
      })();
      return { finished };
    } catch (e) {
      this.running = undefined;
      throw e;
    }
  }

  private async testOne(m: Served, inUse: boolean, run: { done: number; of: number; stop: AbortController }) {
    const d = decisionModelFromEnv(this.env()) as DecisionModelConfig;
    const decide = makeDecider({ baseUrl: m.url, model: m.model, apiKey: this.keyFor(m.url), method: d.method, timeoutMs: d.timeoutMs });
    // people's messages take turns with the test; the model in use keeps the cut-off it is used with
    const score = await runFor("(model test)", () =>
      scoreModel(decide, {
        threshold: inUse ? (d.threshold ?? 0.3) : undefined,
        radius: d.excerptChars,
        turns: turnsAt(`${d.baseUrl} ${d.model}`, d.concurrency ?? 4),
        stop: run.stop.signal,
        onProgress: (done, of) => Object.assign(run, { done, of })
      })
    );
    this.saved.scores[m.id] = { ...score, testedAt: new Date().toISOString(), testSet: testSetId(), file: m.file };
    this.save();
  }

  stop() {
    this.running?.stop.abort();
  }

  /** Use this model from now on. Only one that was tested as it is now, against the one in use. */
  async use(id: string): Promise<Verdict> {
    if (this.running) throw new Error("A test is running. Wait for it, or stop it.");
    const { now, m } = await this.find(id);
    if (m === now) throw new Error("That model is already in use.");
    const [was, next] = [this.scoreOf(now), this.scoreOf(m)];
    if (!was || !next) throw new Error("Test this model first, against the one in use.");
    this.saved.choices.push({ url: m.url, model: m.model, threshold: next.threshold });
    this.apply(() => this.saved.choices.pop());
    return compare(was, next);
  }

  /** Back to the model used before */
  back() {
    if (this.running) throw new Error("A test is running. Wait for it, or stop it.");
    const last = this.saved.choices.pop();
    if (!last) throw new Error("The model in the settings is in use: there is none to go back to.");
    this.apply(() => this.saved.choices.push(last));
  }

  private apply(undo: () => void) {
    try {
      this.onSwitch();
      this.save();
    } catch (e) {
      undo();
      this.onSwitch();
      throw e;
    }
  }
}
