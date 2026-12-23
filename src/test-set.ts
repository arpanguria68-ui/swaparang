// SPDX-License-Identifier: AGPL-3.0-only
/** The fixed test sentences and the older training rows, as they are in the repository (eval/decision). All made up. */
import crypto from "node:crypto";
import fs from "node:fs";

export interface TestCase {
  text: string;
  span: string;
  personal: boolean;
  label?: string;
}

const HERE = new URL("../eval/decision/", import.meta.url);
const SETS = ["dev", "heldout", "cases", "holdout", "usernames", "usernames-heldout"];

let cases: TestCase[] | undefined;
/** Every test sentence once; empty when the files were not shipped with this copy of Swaparang */
export function testCases(): TestCase[] {
  if (cases) return cases;
  const seen = new Set<string>();
  cases = SETS.flatMap((s) => {
    const f = new URL(`${s}.json`, HERE);
    return fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")).cases as TestCase[]) : [];
  }).filter((c) => !seen.has(`${c.span}\u0000${c.text}`) && seen.add(`${c.span}\u0000${c.text}`));
  return cases;
}

/** The first sentences (the dev set) choose a model's cut-off (src/model-test.ts); it is scored on the others */
export const tuningCount = (): number => (testCases().length ? (JSON.parse(fs.readFileSync(new URL("dev.json", HERE), "utf8")).cases as TestCase[]).length : 0);

let people: Array<{ text: string; names: string[] }> | undefined;
/** Texts with everyone they name, for the model's other job: listing the names */
export function namesCases(): Array<{ text: string; names: string[] }> {
  const f = new URL("names.json", HERE);
  return (people ??= fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")).cases : []) as Array<{ text: string; names: string[] }>;
}

/** Changes only when a test sentence does: scores are comparable only between versions with the same one */
export const testSetId = (): string => crypto.createHash("sha256").update(JSON.stringify([testCases(), namesCases()])).digest("hex").slice(0, 12);

let words: Set<string> | undefined;
/** The words the test asks about, and each part of a person's name, in lower case */
export function testWords(): ReadonlySet<string> {
  return (words ??= new Set([
    ...testCases().flatMap((c) => [c.span.toLowerCase(), ...(c.label === "PERSON" ? c.span.toLowerCase().split(/\s+/) : [])]),
    ...namesCases().flatMap((c) => c.names.flatMap((n) => [n.toLowerCase(), ...n.toLowerCase().split(/\s+/)]))
  ]));
}

/** The rows the model in use was first trained on, one JSON object per line. Its check rows ask about words that
 *  are in its training rows too, so they check nothing: they are training rows here. */
export function olderRows(): string[] {
  return ["train", "val"].flatMap((s) => {
    const f = new URL(`finetune/${s}.jsonl`, HERE);
    return fs.existsSync(f) ? fs.readFileSync(f, "utf8").split(/\r?\n/).filter(Boolean) : [];
  });
}
