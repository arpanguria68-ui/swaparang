// SPDX-License-Identifier: AGPL-3.0-only
/**
 * Numbered training datasets for the image reader: cut-out lines with what they really say.
 *
 * Unlike the text datasets these hold real pixels, since a reader can only learn from what it saw. So:
 *  - only lines whose image passed the ID card check are used (src/ocr-review.ts)
 *  - lines with personal data are left out unless an admin asks for them
 *  - the pictures of a version are deleted after the queue's own number of days; its record (counts,
 *    checksum) stays, so a model can still be traced to it
 * Kept encrypted beside the review queue, with its key.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { SwaparangState } from "./cache.js";
import { encodeText } from "./encoder.js";
import type { ReviewItem, ReviewQueue } from "./review-queue.js";

export interface ImageVersion {
  version: number;
  madeAt: string;
  madeBy?: string;
  lines: number;
  train: number;
  check: number;
  /** lines the reader had already read right: what a new one is compared with */
  readRight: number;
  /** corrected lines not used, and why */
  leftOut: { personal: number; repeated: number };
  withPersonal: boolean;
  /** SHA-256 of the lines */
  sum: string;
  /** when the pictures are deleted */
  until: string;
  /** they have been */
  gone?: boolean;
}
interface Line {
  png: string;
  text: string;
  read: string;
  engine: string;
  check: boolean;
}

const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
const MAX_VERSIONS = 30;

/** Corrected lines, from images that passed the ID card check */
const corrected = (items: ReviewItem[]) => items.filter((i) => i.source === "ocr" && i.ocr?.checked && i.fix);

export class ImageDatasets {
  private index: { last: number; versions: ImageVersion[] };
  private held = new Map<number, Line[]>();
  private making: Promise<unknown> = Promise.resolve();

  /** `findNames`: the local model's list of the people in a text */
  constructor(private queue: ReviewQueue, private dir?: string, private findNames?: (text: string) => Promise<string[]>) {
    this.index = queue.readSealed(this.path("images")) ?? { last: 0, versions: [] };
    this.expire();
  }

  private path(name: string) {
    return this.dir && path.join(this.dir, `${name}.enc`);
  }

  state(): { corrected: number; waiting: number; unchecked: number; next: number; versions: ImageVersion[]; days: number } {
    this.expire();
    const all = this.queue.list().filter((i) => i.source === "ocr");
    return {
      corrected: corrected(all).length,
      waiting: all.filter((i) => i.ocr?.checked && !i.fix).length,
      unchecked: all.filter((i) => !i.ocr?.checked).length,
      next: this.index.last + 1,
      versions: [...this.index.versions].reverse(),
      days: this.queue.ttlMs / 86_400_000
    };
  }

  /** Deletes the pictures whose time is over */
  expire(now = Date.now()) {
    const due = this.index.versions.filter((v) => !v.gone && Date.parse(v.until) <= now);
    if (!due.length) return;
    for (const v of due) this.dropFiles(v.version);
    this.save({ ...this.index, versions: this.index.versions.map((v) => (due.includes(v) ? { ...v, gone: true } : v)) });
  }

  private dropFiles(n: number) {
    this.held.delete(n);
    const f = this.path(`images-v${n}`);
    if (f) fs.rmSync(f, { force: true });
  }

  private save(index: { last: number; versions: ImageVersion[] }) {
    this.queue.writeSealed(this.path("images"), index);
    this.index = index;
  }

  /** Personal by the rules, by the local model, or a long number that lost its label. No answer from the model counts as yes. */
  private async personal(i: ReviewItem): Promise<boolean> {
    const text = i.fix!.text;
    if (i.ocr!.why === "no-label" || (text.match(/\d/g)?.length ?? 0) >= 6) return true;
    for (const t of [text, i.span]) if ((await encodeText(t, new SwaparangState())).cloaked !== t) return true;
    if (!this.findNames) return false;
    return this.findNames(text).then((n) => n.length > 0, () => true);
  }

  /** One at a time */
  make(opts: { withPersonal?: boolean; by?: string } = {}): Promise<ImageVersion> {
    const run = this.making.catch(() => undefined).then(() => this.makeNow(opts));
    this.making = run;
    return run;
  }

  private async makeNow(opts: { withPersonal?: boolean; by?: string }): Promise<ImageVersion> {
    this.expire();
    if (this.index.versions.length >= MAX_VERSIONS) throw new Error(`There are ${MAX_VERSIONS} versions. Delete one you no longer need first.`);
    const items = corrected(this.queue.list());
    if (!items.length) throw new Error("Correct an image line first: there is nothing to train on.");
    const lines: Line[] = [];
    const seen = new Set<string>();
    const leftOut = { personal: 0, repeated: 0 };
    for (const i of items) {
      const line = { png: i.ocr!.crop, text: i.fix!.text, read: i.span, engine: i.ocr!.engine };
      const key = sha(`${line.png}\u0000${line.text}`);
      if (seen.has(key)) leftOut.repeated++;
      else if (!opts.withPersonal && (await this.personal(i))) leftOut.personal++;
      // split by what the line says, so the check file never holds a text that is trained on
      else lines.push({ ...line, check: parseInt(sha(line.text.toLowerCase()).slice(0, 8), 16) % 10 === 0 });
      seen.add(key);
    }
    if (!lines.length) throw new Error("Every corrected line has personal data in it, so nothing is left to train on.");
    const before = this.index.versions.at(-1);
    const sum = sha(JSON.stringify(lines));
    if (before?.sum === sum) throw new Error(`Nothing has changed since version ${before.version}.`);
    const now = Date.now();
    const version: ImageVersion = {
      version: this.index.last + 1,
      madeAt: new Date(now).toISOString(),
      ...(opts.by ? { madeBy: opts.by } : {}),
      lines: lines.length,
      train: lines.filter((l) => !l.check).length,
      check: lines.filter((l) => l.check).length,
      readRight: lines.filter((l) => l.read === l.text).length,
      leftOut,
      withPersonal: !!opts.withPersonal,
      sum,
      until: new Date(now + this.queue.ttlMs).toISOString()
    };
    if (this.dir) this.queue.writeSealed(this.path(`images-v${version.version}`), lines);
    else this.held.set(version.version, lines);
    this.save({ last: version.version, versions: [...this.index.versions, version] });
    return version;
  }

  /** The version as one zip; undefined when there is none, or its pictures were deleted */
  async zip(n: number): Promise<Buffer | undefined> {
    this.expire();
    const v = this.index.versions.find((x) => x.version === n);
    const lines = v && !v.gone ? (this.held.get(n) ?? this.queue.readSealed<Line[]>(this.path(`images-v${n}`))) : undefined;
    if (!v || !lines) return undefined;
    if (sha(JSON.stringify(lines)) !== v.sum) throw new Error(`Version ${n} is damaged: its lines are not the ones that were saved.`);
    const zip = new JSZip();
    const date = new Date(v.madeAt);
    const rows = { train: "", check: "" };
    lines.forEach((l, k) => {
      const image = `images/${String(k + 1).padStart(4, "0")}.png`;
      zip.file(image, Buffer.from(l.png, "base64"), { date });
      rows[l.check ? "check" : "train"] += JSON.stringify({ image, text: l.text, read: l.read, engine: l.engine }) + "\n";
    });
    zip.file("train.jsonl", rows.train, { date });
    zip.file("check.jsonl", rows.check, { date });
    zip.file("dataset.json", JSON.stringify(v, null, 2) + "\n", { date });
    zip.file("README.txt", readme(v), { date });
    return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  }

  remove(n: number): boolean {
    if (!this.index.versions.some((v) => v.version === n)) return false;
    this.save({ ...this.index, versions: this.index.versions.filter((v) => v.version !== n) });
    this.dropFiles(n);
    return true;
  }
}

const readme = (v: ImageVersion) => `Swaparang image lines, version ${v.version}
Made ${v.madeAt.slice(0, 10)}

images/      one picture per line of text
train.jsonl  ${v.train} lines to train on
check.jsonl  ${v.check} lines to score a reader on. None of these texts is in train.jsonl

Each row: image (the picture), text (what it says, the answer to learn), read (what the reader in use made of it).
The reader in use got ${v.readRight} of ${v.lines} right. These are lines it was unsure of, so it does better on ordinary ones.

THESE ARE REAL PICTURES from people's images. ID cards are kept out${v.withPersonal ? ", but lines with personal data are IN: names, numbers, addresses" : ", and so are lines where personal data was found"}.
Something nobody noticed can still be there: look through the pictures, keep them on the training machine, and delete them afterwards.
`;
