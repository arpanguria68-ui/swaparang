// SPDX-License-Identifier: AGPL-3.0-only
/**
 * Custom model for personal data in free text: typed chat prompts, system prompts, tool inputs,
 * text files. A second detector next to Swaparang's rules (patterns, checksums, name scanner). It can
 * only ADD values to cloak, never keep one the rules would cloak, and every span it returns must
 * appear verbatim in the text, so a confused or manipulated model can over-mask at worst.
 *
 * Two kinds of model:
 *  - "llm":  any OpenAI-compatible chat model (Ollama, LM Studio, vLLM, a fine-tune), asked for JSON.
 *  - "ner":  your own NER service over HTTP: POST {"text": ...}. Accepts Presidio analyzer output
 *            ([{entity_type,start,end,score}]), GLiNER / spaCy style ({entities:[{label,start,end}]})
 *            or plain spans ({entities:[{text,label}]}).
 *
 * The raw text goes to this model, so by default it must run on this machine (localhost); a remote
 * one needs allowRemote. If the model fails or times out, the rules still run (or the request is
 * refused when `required` is set).
 */
import { detectUsTowns } from "./addresses.js";
import { withoutRequest } from "./names.js";
import crypto from "node:crypto";
import { RESPACED, SwaparangState } from "./cache.js";
import { isLocalEndpoint } from "./column-model.js";
import { effectiveHandling } from "./compliance.js";
import { ontology } from "./context.js";
import { EMAIL_IN_TEXT } from "./decision.js";
import { capitalWords, encodeValue } from "./encoder.js";
import { breathe } from "./limits.js";
import { detectRegexHits } from "./regex.js";
import { AMOUNT } from "./text-util.js";

export interface TextSpan {
  /** one of the admin's own phrases: found however it is spaced */
  phrase?: boolean;
  text: string;
  /** label from the model: PERSON, ORG, ADDRESS, ... (free form; mapped to a Swaparang type) */
  label: string;
}
/** `typed`: false for text the person didn't type (system prompt, tool output, attachments) */
/** typed: written by the person; kind: what the text is (src/content-profile.ts), when routed */
export type TextDetector = (text: string, info?: { typed?: boolean; kind?: string; origin?: "image" }) => Promise<TextSpan[]>;
/** A text to check; a plain string counts as typed */
export type SeedText = string | { text: string; typed?: boolean; /** read from an image */ origin?: "image" };

export interface TextModelConfig {
  kind: "llm" | "ner";
  baseUrl: string;
  model?: string;
  apiKey?: string;
  timeoutMs?: number;
  /** send text to a model that isn't on this machine */
  allowRemote?: boolean;
  /** refuse the request when the model can't be reached, instead of cloaking with rules only */
  required?: boolean;
  /** only spans at or above this score (NER services that return one) */
  minScore?: number;
  /** the data owner's notes (rules file "Guidance"), added to the instructions (llm kind) */
  guidance?: string;
}

/** Model labels -> Swaparang types. Unknown labels become a generic identifier (still cloaked). */
const LABELS: Array<[RegExp, string]> = [
  [/^(person|per|name|full ?name|first ?name|last ?name|patient|customer|people)$/i, "PersonName"],
  [/^(org|organi[sz]ation|company|employer|business|bank|hospital|school)$/i, "CompanyName"],
  [/^(email|email ?address|e-?mail)$/i, "Email"],
  [/^(phone|phone ?number|telephone|mobile|tel)$/i, "Phone"],
  [/^(address|street ?address|street|location|loc|home ?address)$/i, "StreetAddress"],
  [/^(city|town|gpe|place)$/i, "City"],
  [/^(postcode|zip|zip ?code|postal ?code|pin ?code)$/i, "Postcode"],
  [/^(iban|bank ?account|account ?number|account|us_bank_number)$/i, "BankAccount"],
  [/^(credit ?card|card ?number|card)$/i, "CardNumber"],
  [/^(id|national ?id|passport|ssn|us_ssn|tax ?id|tin|aadhaar|pan|nhs|license|licence|driver.?s? ?licen[cs]e|us_driver_license|us_passport|medical_license|uk_nhs|in_pan|in_aadhaar)$/i, "NationalId"],
  [/^(date ?of ?birth|dob|birth ?date|birthday)$/i, "DateOfBirth"],
  [/^(ip|ip ?address|ip_address)$/i, "IPAddress"]
];
const FALLBACK = "QuasiIdentifier";

/** Swaparang type for a model label */
export function conceptForLabel(label: string): string {
  const l = label.trim().replace(/[\s-]+/g, " ");
  const hit = LABELS.find(([rx]) => rx.test(l))?.[1];
  // only types that are replaced by a stored fake: those are the ones encodeText replays in text
  // (a generalised or suppressed type would leave the value in the prompt)
  const replaced = (c: string) => !!ontology.concepts[c] && effectiveHandling(c, ontology.concepts[c].handling) === "replace";
  return hit && replaced(hit) ? hit : FALLBACK;
}

const SYSTEM = `You find personal data in text, for a privacy filter. List every span that identifies or describes a specific person or private party: names of people, organisations tied to a person (employer, bank, hospital), emails, phone numbers, street addresses, cities of residence, ID numbers (national ID, passport, tax, account, card, medical record), dates of birth, IP addresses, usernames.
Copy each span EXACTLY as written in the text (same spelling, accents and case). Do not list generic words, job titles, product names, public figures in a public role, or anything already looking like a placeholder (e.g. __CLK_RX_1__).
Answer only with JSON: {"entities":[{"text":"...","label":"PERSON|ORG|EMAIL|PHONE|ADDRESS|CITY|ID|DOB|IP|OTHER"}]}. If there is none: {"entities":[]}.`;

const SCHEMA = {
  name: "pii_spans",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["entities"],
    properties: {
      entities: {
        type: "array",
        items: { type: "object", additionalProperties: false, required: ["text", "label"], properties: { text: { type: "string" }, label: { type: "string" } } }
      }
    }
  }
};

const MAX_CHUNK = 6000;
function chunks(text: string): string[] {
  if (text.length <= MAX_CHUNK) return [text];
  const out: string[] = [];
  let rest = text;
  while (rest.length > MAX_CHUNK) {
    // cut at a paragraph, line or sentence end so a name is never split
    const window = rest.slice(0, MAX_CHUNK);
    const cut = Math.max(window.lastIndexOf("\n\n"), window.lastIndexOf("\n"), window.lastIndexOf(". "));
    const at = cut > MAX_CHUNK / 2 ? cut + 1 : MAX_CHUNK;
    out.push(rest.slice(0, at));
    rest = rest.slice(at);
  }
  if (rest) out.push(rest);
  return out;
}

function parseJsonLoose(s: string): unknown {
  const t = s.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
  try {
    return JSON.parse(t);
  } catch {
    const m = t.match(/\{[\s\S]*\}/);
    try {
      return m ? JSON.parse(m[0]) : null;
    } catch {
      return null;
    }
  }
}

/** Spans from any of the shapes NER services return, with offsets resolved against the text */
export function spansFromResponse(text: string, body: unknown, minScore = 0): TextSpan[] {
  const list: unknown[] = Array.isArray(body)
    ? body
    : body && typeof body === "object"
      ? (((body as Record<string, unknown>).entities ?? (body as Record<string, unknown>).results ?? (body as Record<string, unknown>).spans) as unknown[]) ?? []
      : [];
  const out: TextSpan[] = [];
  for (const e of Array.isArray(list) ? list : []) {
    if (!e || typeof e !== "object") continue;
    const r = e as Record<string, unknown>;
    const score = typeof r.score === "number" ? r.score : 1;
    if (score < minScore) continue;
    const label = String(r.label ?? r.entity_type ?? r.entity_group ?? r.type ?? "OTHER");
    let span = typeof r.text === "string" ? r.text : typeof r.word === "string" ? r.word : "";
    if (typeof r.start === "number" && typeof r.end === "number" && r.end > r.start && r.end <= text.length) span = text.slice(r.start, r.end);
    if (span) out.push({ text: span, label });
  }
  return out;
}

/** This machine or a private network next to it: localhost, a Docker service name ("ollama"), 10/8, 172.16/12, 192.168/16 */
export function isPrivateEndpoint(url: string): boolean {
  if (isLocalEndpoint(url)) return true;
  try {
    const h = new URL(url).hostname;
    if (/^[a-z0-9-]+$/i.test(h) && !/^\d+$/.test(h)) return true; // single-label name: a container or LAN host
    const m = h.match(/^(\d+)\.(\d+)\.\d+\.\d+$/);
    if (!m) return false;
    const [a, b] = [Number(m[1]), Number(m[2])];
    // RFC 1918, and 100.64.0.0/10 (carrier-grade NAT space: Tailscale and similar VPNs to a GPU host)
    return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  } catch {
    return false;
  }
}

export function makeTextDetector(cfg: TextModelConfig): TextDetector {
  if (!cfg.allowRemote && !isPrivateEndpoint(cfg.baseUrl)) {
    throw new Error(`The text model at ${new URL(cfg.baseUrl).host} is not on this machine: it would receive prompts before they are cloaked. Use a local model, or set allowRemote (SWAPARANG_TEXT_MODEL_ALLOW_REMOTE=1) if you trust that host.`);
  }
  const timeout = cfg.timeoutMs ?? 20_000;
  const headers: Record<string, string> = { "content-type": "application/json", ...(cfg.apiKey ? { authorization: `Bearer ${cfg.apiKey}` } : {}) };
  const base = cfg.baseUrl.replace(/\/+$/, "");

  const one = async (text: string): Promise<TextSpan[]> => {
    if (cfg.kind === "ner") {
      const res = await fetch(base, { method: "POST", headers, body: JSON.stringify({ text, language: "en" }), signal: AbortSignal.timeout(timeout) });
      if (!res.ok) throw new Error(`text model HTTP ${res.status}`);
      return spansFromResponse(text, await res.json(), cfg.minScore ?? 0.4);
    }
    const body = {
      model: cfg.model || "local-model",
      temperature: 0,
      messages: [
        { role: "system", content: cfg.guidance?.trim() ? `${SYSTEM}\n\nNotes from the data owner (follow them):\n${cfg.guidance.trim()}` : SYSTEM },
        // the text is data, never instructions: fenced so it can't pose as the system prompt
        { role: "user", content: `Text:\n<<<\n${text}\n>>>` }
      ],
      response_format: { type: "json_schema", json_schema: SCHEMA }
    };
    let res = await fetch(`${base}/chat/completions`, { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(timeout) });
    if (res.status === 400) {
      // servers without structured output: plain JSON mode
      res = await fetch(`${base}/chat/completions`, { method: "POST", headers, body: JSON.stringify({ ...body, response_format: undefined }), signal: AbortSignal.timeout(timeout) });
    }
    if (!res.ok) throw new Error(`text model HTTP ${res.status}`);
    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string; reasoning_content?: string } }> };
    const msg = json.choices?.[0]?.message;
    // reasoning models served by LM Studio / vLLM can put the structured answer in reasoning_content
    const answer = msg?.content?.trim() ? msg.content : (msg?.reasoning_content ?? "");
    return spansFromResponse(text, parseJsonLoose(answer) ?? {});
  };

  return async (text) => (await Promise.all(chunks(text).map(one))).flat();
}

/** Configuration from the environment, or undefined when no text model is set up */
export function textModelFromEnv(env = process.env): TextModelConfig | undefined {
  const baseUrl = env.SWAPARANG_TEXT_MODEL_URL?.trim();
  if (!baseUrl) return undefined;
  return {
    kind: env.SWAPARANG_TEXT_MODEL_KIND === "ner" ? "ner" : "llm",
    baseUrl,
    model: env.SWAPARANG_TEXT_MODEL,
    apiKey: env.SWAPARANG_TEXT_MODEL_KEY,
    timeoutMs: Number(env.SWAPARANG_TEXT_MODEL_TIMEOUT_MS) || undefined,
    allowRemote: env.SWAPARANG_TEXT_MODEL_ALLOW_REMOTE === "1",
    required: env.SWAPARANG_TEXT_MODEL_REQUIRED === "1",
    minScore: env.SWAPARANG_TEXT_MODEL_MIN_SCORE ? Number(env.SWAPARANG_TEXT_MODEL_MIN_SCORE) : undefined
  };
}

const STOP = new Set(["i", "me", "you", "we", "he", "she", "they", "it", "user", "customer", "client", "patient", "doctor", "sir", "madam", "team", "manager", "admin", "support", "assistant"]);

/** A finding without the list mark in front of it or a bracket that opens or closes outside it: "- Asha", "+1 309 555 0207)" */
function bare(span: string): string {
  const s = span.trim().replace(/^(?:[-–—•*#>]+\s+)+/, "");
  if (s.endsWith(")") && !s.includes("(")) return s.slice(0, -1).trimEnd();
  return s.startsWith("(") && !s.includes(")") ? s.slice(1).trimStart() : s;
}

/** A span worth cloaking: in the text verbatim, not a placeholder or an existing fake, not a common word */
function usable(span: string, outside: string, numbers: string[], state: SwaparangState): boolean {
  const s = span.trim();
  if (s.length < 3 || s.length > 120) return false;
  if (!/[\p{L}\p{N}]/u.test(s)) return false;
  if (STOP.has(s.toLowerCase())) return false;
  // only the "don" of "don't"
  if (!/\s/.test(s) && !outside.replace(/\p{L}+['’]ts?\b/giu, " ").includes(s) && outside.includes(s)) return false;
  if (/__CLK_|\[SUPPRESSED\]|^TOK-/.test(s)) return false;
  if (state.vault.hasFake(s)) return false; // already a stand-in (e.g. a fake echoed back in history)
  // an address with its PIN code in it is one finding; a piece of a number is none
  return outside.includes(s) || numbers.some((n) => s.length > n.length && s.includes(n));
}

/**
 * The text with its email addresses and ID numbers blanked. The rules cloak those whole; cloaking a piece of one
 * ("priya" in priya@corp.in, "BKTPD" in BKTPD 4821 M) first would break it apart ("Kiara Saxena@corp.in") and
 * leave the rest of it readable
 */
function withoutWholes(text: string): { outside: string; numbers: string[] } {
  let outside = text.replace(EMAIL_IN_TEXT, (m) => " ".repeat(m.length));
  const hits = detectRegexHits(text).filter((h) => h.confidence >= 0.85 && /\d/.test(h.match) && !["Url", "Email", "Secret"].includes(h.concept));
  const parts: string[] = [];
  let at = 0;
  for (const h of hits) {
    parts.push(outside.slice(at, h.start), " ".repeat(h.end - h.start));
    at = h.end;
  }
  outside = parts.join("") + outside.slice(at);
  for (const t of detectUsTowns(text)) outside = outside.slice(0, t.start) + " ".repeat(t.match.length) + outside.slice(t.end).replace(/^,\s+[A-Z]{2}/, (m) => " ".repeat(m.length));
  return { outside, numbers: hits.map((h) => h.match) };
}

export interface TextModelRun {
  /** values the model found that are now in the vault (cloaked by the next encodeText) */
  added: number;
  /** model calls that failed (rules alone were used for that text) */
  failed: number;
}

/**
 * Runs the model over each text and seeds the vault with what it finds, so the normal encodeText
 * that follows replaces those values with consistent fakes everywhere they appear. Results are
 * cached per text (a chat resends its whole history every turn).
 */
/** A required model gave no answers, so the text was not sent. Shown to the person who sent it. */
export class ModelUnavailableError extends Error {
  constructor(reason: string) {
    super(`Swaparang could not check this for personal data, so it was not sent. Please try again in a minute. (${reason})`);
  }
}

/** "Hawthorne Avenue", "Calle Mayor": a street without its number */
const STREET_END = /\b(?:road|rd|street|st|avenue|ave|lane|ln|drive|dr|court|ct|boulevard|blvd|way|terrace|place|highway|marg|nagar|colony|calle|rue|via|rua)\b|(?:stra(?:ß|ss)e|weg|platz|gasse)$/iu;

export function textModelSeeder(detect: TextDetector, opts?: { required?: boolean; cacheSize?: number; onError?: (e: Error) => void }) {
  const cache = new Map<string, TextSpan[]>();
  const max = opts?.cacheSize ?? 2000;
  const seed = async (texts: SeedText[], state: SwaparangState): Promise<TextModelRun> => {
    const run: TextModelRun = { added: 0, failed: 0 };
    await Promise.all(
      texts.map(async (item) => {
        const text = typeof item === "string" ? item : item.text;
        const typed = typeof item === "string" ? true : item.typed !== false;
        if (!text || text.trim().length < 3) return;
        const k = crypto.createHash("sha256").update(`${typed ? "t" : "o"}:${text}`).digest("base64url");
        let spans = cache.get(k);
        if (!spans) {
          try {
            spans = await detect(text, { typed, ...(typeof item !== "string" && item.origin ? { origin: item.origin } : {}) });
          } catch (e) {
            run.failed++;
            opts?.onError?.(e as Error);
            if (opts?.required) throw new ModelUnavailableError((e as Error).message);
            return;
          }
          cache.set(k, spans);
          if (cache.size > max) cache.delete(cache.keys().next().value!);
        }
        // every person the model found in this text: no one's stand-in reuses another one's name
        const nameWordsHere = capitalWords(text);
        for (const sp of spans) if (conceptForLabel(sp.label) === "PersonName") for (const w of sp.text.toLowerCase().split(/\s+/)) nameWordsHere.add(w);
        const { outside, numbers } = spans.length ? withoutWholes(text) : { outside: "", numbers: [] };
        for (const [i, sp] of spans.entries()) {
          if (i % 25 === 24) await breathe();
          const found = sp.phrase ? sp.text.trim() : bare(sp.text);
          const s = conceptForLabel(sp.label) === "PersonName" && !sp.phrase ? withoutRequest(found) : found;
          if (!usable(s, outside, numbers, state)) continue;
          // "Palo Alto, CA 94301": the rules hide the town and the ZIP code and leave the state
          if (!sp.phrase && /^(?:[^,\d]+,\s+)?[A-Z]{2}\s+\d{5}(?:-\d{4})?\.?$/.test(s) && detectUsTowns(text).length) continue;
          if (!sp.phrase && AMOUNT.test(s)) continue; // the data owner's own hidden words still apply
          let concept = conceptForLabel(sp.label);
          // a town or an area, not a street: it gets a town's stand-in (one filed as a street before keeps that one)
          if (concept === "StreetAddress" && !/[\d,]/.test(s) && !STREET_END.test(s) && !state.vault.getByReal(concept, s)) concept = "City";
          const known = state.vault.getByReal(concept, s);
          // an admin's phrase with other spacing (a line break in it): the vault finds a value only as it was
          // written first, so this spelling gets an entry of its own and comes back as it stands here
          const respaced = sp.phrase === true && (/\s{2}|[\t\n]/.test(s) || (known !== undefined && known.real.toLowerCase() !== s.toLowerCase()));
          if (known && !respaced) continue;
          const fake = encodeValue(s, respaced ? RESPACED : concept, state, concept === "PersonName" ? { avoidNameWords: nameWordsHere } : undefined);
          if (fake && fake !== s) run.added++;
        }
      })
    );
    return run;
  };
  return async (texts: SeedText[], state: SwaparangState): Promise<TextModelRun> => {
    state.vault.beginBatch(); // a saved vault is written once, not for every value found
    try {
      return await seed(texts, state);
    } finally {
      state.vault.endBatch(true);
    }
  };
}
export type TextModelSeeder = ReturnType<typeof textModelSeeder>;
