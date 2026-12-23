// SPDX-License-Identifier: AGPL-3.0-only
/**
 * Numbered training datasets. A version is a frozen copy: what was answered then, the made-up examples,
 * the older rows, and the fixed test set, with counts and checksums, so a model can be traced to the
 * data it learned from. Numbers are never used twice, not even after a version is deleted.
 *
 * Rows hold stand-ins only. They are kept encrypted beside the review queue, with its key.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { inMixedOrder, namesRow, rowsOf, type ReviewKind, type ReviewQueue, type TrainingRow, type TrainingSet } from "./review-queue.js";
import { namesCases, olderRows, testCases, testSetId, testWords } from "./test-set.js";

export interface DatasetVersion {
  version: number;
  madeAt: string;
  madeBy?: string;
  /** the decision model that was in use, so the one these answers correct */
  modelInUse?: string;
  /** answered words, as counted in the Training data section */
  words: number;
  personal: number;
  notPersonal: number;
  /** answered words more than in the version before (fewer after an Undo) */
  added: number;
  origins: TrainingSet["summary"]["origins"];
  /** enough answered words to be worth training on */
  ready: boolean;
  /** training rows by where they came from */
  from: { answered: number; madeUp: number; older: number };
  rows: { train: number; check: number; test: number };
  /** answered rows left out because the test asks about the same word */
  leftOut: number;
  testSet: string;
  /** SHA-256 of each file */
  files: Record<FileName, string>;
}
type FileName = "train.jsonl" | "check.jsonl" | "test.jsonl";
type Files = Record<FileName, string>;

const MAX_VERSIONS = 30;
const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
const lines = (rows: TrainingRow[]) => rows.map((r) => JSON.stringify(r) + "\n").join("");
const question = (r: TrainingRow) => r.messages[1].content;
/** the word a row asks about ("" for a row that lists names) */
export const askedAbout = (r: TrainingRow): string => /(?: is |data is )"([^]+?)"(?: a person's name|\?)/.exec(question(r).slice(question(r).lastIndexOf("\nQuestion: ")))?.[1]?.toLowerCase() ?? "";

/** the names a row lists, and each part of them */
const listed = (r: TrainingRow) => r.messages[2].content.replace(/^Names:/, "").toLowerCase().split(",").flatMap((n) => [n.trim(), ...n.trim().split(/\s+/)]);

export class DatasetVersions {
  private index: { last: number; versions: DatasetVersion[] };
  /** the files, when there is no folder to keep them in */
  private held = new Map<number, Files>();
  private making: Promise<unknown> = Promise.resolve();

  constructor(private queue: ReviewQueue, private dir?: string) {
    this.index = queue.readSealed(this.path("index")) ?? { last: 0, versions: [] };
  }

  private path(name: string) {
    return this.dir && path.join(this.dir, `${name}.enc`);
  }

  /** newest first */
  list(): DatasetVersion[] {
    return [...this.index.versions].reverse();
  }

  next(): number {
    return this.index.last + 1;
  }

  /** Freeze the data as it is now. One at a time. */
  make(opts: { judged?: boolean; fill?: boolean; by?: string; model?: string } = {}): Promise<DatasetVersion> {
    const run = this.making.catch(() => undefined).then(() => this.makeNow(opts));
    this.making = run;
    return run;
  }

  private async makeNow(opts: { judged?: boolean; fill?: boolean; by?: string; model?: string }): Promise<DatasetVersion> {
    if (!testCases().length) throw new Error("The fixed test set is not in this copy of Swaparang (eval/decision), so a version can't be made.");
    if (this.index.versions.length >= MAX_VERSIONS) throw new Error(`There are ${MAX_VERSIONS} versions. Delete one you no longer need first.`);
    const now = await this.queue.training({ judged: opts.judged, full: opts.fill !== false });
    const s = now.summary;
    if (!s.words) throw new Error("Answer a word first: there is nothing new to train on.");

    const test = testCases().flatMap((c) => rowsOf({ state: c.text, shown: c.span, personal: c.personal, kind: c.label as ReviewKind | undefined })).concat(namesCases().map((c) => namesRow(c.text, c.names)));
    const tested = testWords();
    const check = now.val.filter((r) => !tested.has(askedAbout(r)));
    const aside = new Set(check.map(askedAbout));
    // nothing the test or the check file asks about is trained on, and no question comes twice
    const seen = new Set([...test, ...check].map(question));
    const usable = (r: TrainingRow) => {
      const w = askedAbout(r);
      if (!w && listed(r).some((n) => tested.has(n))) return false;
      if ((w && (tested.has(w) || aside.has(w))) || seen.has(question(r))) return false;
      seen.add(question(r));
      return true;
    };
    const mine = now.train.filter(usable);
    const older = olderRows().map((l) => JSON.parse(l) as TrainingRow).filter(usable);
    const files: Files = { "train.jsonl": lines(inMixedOrder([...mine, ...older])), "check.jsonl": lines(check), "test.jsonl": lines(test) };

    const before = this.index.versions.at(-1);
    const sums = Object.fromEntries(Object.entries(files).map(([f, t]) => [f, sha(t)])) as DatasetVersion["files"];
    if (before && JSON.stringify(before.files) === JSON.stringify(sums)) throw new Error(`Nothing has changed since version ${before.version}.`);
    const madeUp = now.madeUpRows;
    const version: DatasetVersion = {
      version: this.next(),
      madeAt: new Date().toISOString(),
      ...(opts.by ? { madeBy: opts.by } : {}),
      ...(opts.model ? { modelInUse: opts.model } : {}),
      words: s.words,
      personal: s.personal,
      notPersonal: s.notPersonal,
      added: s.words - (before?.words ?? 0),
      origins: s.origins,
      ready: s.ready,
      from: { answered: mine.length - madeUp, madeUp, older: older.length },
      rows: { train: mine.length + older.length, check: check.length, test: test.length },
      leftOut: now.train.length + now.val.length - mine.length - check.length,
      testSet: testSetId(),
      files: sums
    };
    if (this.dir) this.queue.writeSealed(this.path(`v${version.version}`), files);
    else this.held.set(version.version, files);
    this.save({ last: version.version, versions: [...this.index.versions, version] });
    return version;
  }

  private save(index: { last: number; versions: DatasetVersion[] }) {
    this.queue.writeSealed(this.path("index"), index);
    this.index = index;
  }

  /** The version as one zip; undefined when there is no such version */
  async zip(n: number): Promise<Buffer | undefined> {
    const v = this.index.versions.find((x) => x.version === n);
    const files = v && (this.held.get(n) ?? this.queue.readSealed<Files>(this.path(`v${n}`)));
    if (!v || !files) return undefined;
    for (const [f, t] of Object.entries(files)) if (sha(t) !== v.files[f as FileName]) throw new Error(`Version ${n} is damaged: ${f} is not the file that was saved.`);
    const zip = new JSZip();
    const date = new Date(v.madeAt);
    for (const [f, t] of Object.entries(files)) zip.file(f, t, { date });
    zip.file("dataset.json", JSON.stringify(v, null, 2) + "\n", { date });
    zip.file("README.txt", readme(v), { date });
    return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  }

  remove(n: number): boolean {
    const versions = this.index.versions.filter((v) => v.version !== n);
    if (versions.length === this.index.versions.length) return false;
    this.save({ ...this.index, versions });
    this.held.delete(n);
    const f = this.path(`v${n}`);
    if (f) fs.rmSync(f, { force: true });
    return true;
  }
}

const readme = (v: DatasetVersion) => `Swaparang training data, version ${v.version}
Made ${v.madeAt.slice(0, 10)}${v.modelInUse ? ` while ${v.modelInUse} was in use` : ""}

train.jsonl  ${v.rows.train} rows to train on: ${v.from.answered} from answered words, ${v.from.madeUp} made up, ${v.from.older} older
check.jsonl  ${v.rows.check} rows to watch during training. From answered words only; none is asked about in train.jsonl
test.jsonl   ${v.rows.test} rows to score a finished model on. NEVER train on these, or the score means nothing
dataset.json the counts and checksums of this version

Each line is one chat example: {"messages": [system, user, assistant]}. Train on the assistant's reply only.
Compare two models only on the same test set. This one is ${v.testSet}.
${v.ready ? "" : `\nOnly ${v.words} answered words so far (${v.personal} personal, ${v.notPersonal} not). About 200, with 50 of each, is a sensible minimum.\n`}
Names from answered sentences are stand-ins. One that nobody noticed could still be there: read the file before sharing it.
`;
