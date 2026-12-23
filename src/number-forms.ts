// SPDX-License-Identifier: AGPL-3.0-only
/**
 * Stand-in numbers a model wrote its own way: "+917490969052" as "+91 74909-69052" or "7490969052", a card in
 * groups of four. Only a whole number is matched, by all its digits, and only when it can be one value.
 */
import { NAME_PART, type SwaparangState, type VaultRecord } from "./cache.js";
import { wordContinues } from "./escapes.js";

/** Shorter numbers are too easily something else */
const MIN_DIGITS = 8;
// what stands between the groups of a number: one space (also the narrow and no-break ones), dot or hyphen
const SEP = "[ \\u00a0\\u2009\\u202f.\\-\\u2010-\\u2013]";
const GROUP = "(?:\\d+(?![A-Za-z\\d])|\\(\\+?\\d{1,5}\\))";
const RUN = new RegExp(`(?<![\\d+])\\+?${GROUP}(?:(?:${SEP}(?=[\\d(])|(?=\\()|(?<=\\)))${GROUP})*`, "g");
/** The country calling codes (ITU E.164): one digit, two digits, and three for all others */
const CALLING_CODE = /^(?:[17]|2[07]|3[0-469]|4[013-9]|5[1-8]|6[0-6]|8[1246]|9[0-58]|\d{3})/;
const NOT_AN_ID = /date|dob|birth|salary|ipaddress/i;

const digitsOf = (s: string) => s.replace(/\D/g, "");

/** Where the numbers of a text are, each with all its groups */
export function numberSpans(text: string): Array<{ start: number; end: number }> {
  return [...text.matchAll(RUN)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
}

/** The number without its country code; undefined for one written without a "+" */
function national(phone: string): string | undefined {
  const t = phone.trim();
  if (!t.startsWith("+")) return undefined;
  const code = /^\+(\d{1,3})(?=[ .(-])/.exec(t)?.[1] ?? CALLING_CODE.exec(digitsOf(t))?.[0] ?? "";
  return digitsOf(t).slice(code.length).replace(/^0/, "");
}

/** Real value by digits; null where two values share them */
type Forms = Map<string, string | null>;
type Index = { size: number; resets: number; bare: Forms; plus: Forms; /** phones whose stand-in has no country code */ local: Forms; reals: Set<string> };
const indexes = new WeakMap<object, Index>();

function indexOf(state: SwaparangState): Index {
  const { vault } = state;
  const hit = indexes.get(vault);
  if (hit && hit.size === vault.size() && hit.resets === vault.resets) return hit;
  const made: Index = { size: vault.size(), resets: vault.resets, bare: new Map(), plus: new Map(), local: new Map(), reals: new Set() };
  const add = (to: Forms, digits: string, real: string) => {
    if (digits.length >= MIN_DIGITS) to.set(digits, to.has(digits) && to.get(digits) !== real ? null : real);
  };
  for (const r of vault.allRecords()) {
    const phone = r.concept === "Phone";
    if (/^[+(\d][\d\s().\/-]+$/.test(r.real)) for (const d of [digitsOf(r.real), phone ? national(r.real) : undefined]) if (d) made.reals.add(d);
    if (!isNumber(r)) continue;
    const digits = digitsOf(r.fake);
    add(made.bare, digits, r.real);
    if (!phone) continue;
    add(made.plus, digits, r.real);
    const short = national(r.fake);
    if (short !== undefined) for (const d of [short, `0${short}`]) add(made.bare, d, r.real);
    else if (!/^\(?0/.test(r.fake) && !/^\(?0/.test(r.real)) add(made.local, digits, r.real);
  }
  indexes.set(vault, made);
  return made;
}

const isNumber = (r: VaultRecord) =>
  r.handling === "replace" && r.fake !== r.real && r.concept !== NAME_PART && !NOT_AN_ID.test(r.concept) &&
  /^[+(\d][\d\s().\/-]+$/.test(r.fake) && !/^\d+\.\d+$/.test(r.fake) && !/^(?:\d{1,2}[-./]\d{1,2}[-./]\d{2,4}|\d{4}[-./]\d{1,2}[-./]\d{1,2})$/.test(r.fake);

/** The stand-in numbers in a text that are written another way, and the real value of each */
export function rewrittenNumbers(text: string, state: SwaparangState): Array<{ start: number; end: number; real: string }> {
  const out: Array<{ start: number; end: number; real: string }> = [];
  let index: Index | undefined;
  for (const { start, end } of numberSpans(text)) {
    const run = text.slice(start, end);
    const digits = digitsOf(run);
    if (digits.length < MIN_DIGITS || digits.length > 24) continue;
    // part of a longer code ("TXN-7490969052", "7490969052-B"), an address, or a country code set further apart
    if (wordContinues(text, start) || /[\p{L}\p{M}\d][-_]$|_$|\+\d{1,3}[\s-]{1,3}$/u.test(text.slice(Math.max(0, start - 8), start))) continue;
    if (/^(?:[\p{L}\p{M}\d_@]|-[\p{L}\d])/u.test(text.slice(end, end + 2))) continue;
    index ??= indexOf(state);
    if (index.reals.has(digits)) continue;
    let real: string | null | undefined;
    if (/^\(?\+/.test(run)) {
      real = index.plus.get(digits);
      const code = CALLING_CODE.exec(digits)?.[0] ?? "";
      const local = real === undefined ? index.local.get(digits.slice(code.length)) : undefined;
      // the model added the country code: it stays
      if (local && !index.reals.has(digits.slice(code.length))) real = `+${code} ${local}`;
    } else {
      real = index.bare.get(digits);
      if (real === undefined && digits.startsWith("00")) real = index.plus.get(digits.slice(2));
    }
    if (real) out.push({ start, end, real });
  }
  return out;
}
