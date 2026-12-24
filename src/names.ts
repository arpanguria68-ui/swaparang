// SPDX-License-Identifier: AGPL-3.0-only
import { isNonPiiTerm, nameGender } from "@openmasq/redact";
import { isCommonWord } from "./common-words.js";
import { LATIN, LATIN_WEAK } from "./indian-names.js";

/**
 * Offline, rules-only person-name detector for free text (no NER model required).
 *
 * A run of 1-4 TitleCase words counts as a person name when ANY of these holds:
 *   - it follows an honorific (Mr, Dr, Shri, Smt, ...)            -> 1+ words
 *   - its last word is a known surname (Sharma, Nair, Patel, ...) -> 2+ words
 *   - its first word is a known gendered first name               -> 2+ words
 *   - it follows a person cue ("referred by", "s/o", "patient")   -> 2+ words
 * and no word in it is a generic/org/place/time word.
 *
 * Errs toward cloaking: a false positive becomes a reversible fake name that decodes back.
 */

export interface NameHit {
  match: string;
  start: number;
  end: number;
}

const HONORIFICS = new Set(
  ["mr", "mrs", "ms", "miss", "mx", "dr", "prof", "shri", "sri", "smt", "kumari", "km", "er", "adv", "capt", "col", "maj", "lt", "justice", "sir", "madam",
    "cllr", "councillor", "alderman", "rev", "reverend", "sgt", "sergeant", "brig", "captain", "colonel", "lieutenant", "lord", "lady", "dame", "judge", "hon", "smti", "shrimati", "herr", "frau", "mme", "mlle", "senor", "senora", "signor", "signora"]
);

const SURNAMES = new Set(
  [
    // North / West
    "sharma", "verma", "gupta", "mehta", "patel", "shah", "singh", "kumar", "jain", "agarwal", "aggarwal", "agrawal",
    "joshi", "mishra", "pandey", "tiwari", "dubey", "trivedi", "chaturvedi", "srivastava", "saxena", "yadav", "chauhan",
    "rathore", "thakur", "rajput", "kapoor", "khanna", "malhotra", "chopra", "bhatia", "arora", "sethi", "gill",
    "sandhu", "dhillon", "grewal", "bajwa", "ahluwalia", "kohli", "bansal", "goel", "goyal", "mittal", "singhal",
    "desai", "parikh", "modi", "bhatt", "dave", "vyas", "kulkarni", "deshpande", "deshmukh", "patil", "pawar",
    "jadhav", "shinde", "gaikwad", "chavan", "more", "kale", "gokhale", "apte", "bhosale", "naik", "sawant",
    // East
    "das", "bose", "ghosh", "sen", "roy", "dutta", "datta", "banerjee", "chatterjee", "mukherjee", "bhattacharya",
    "chakraborty", "ganguly", "sinha", "mohanty", "panda", "mahapatra", "behera", "sahu", "barua", "bora",
    // South
    "reddy", "rao", "naidu", "nair", "menon", "pillai", "iyer", "iyengar", "krishnan", "subramanian", "raman",
    "hegde", "shetty", "kamath", "pai", "gowda", "murthy", "prasad", "rajan", "varghese", "thomas", "kurian",
    "chandran", "venkatesh", "srinivasan", "narayanan", "balakrishnan", "gopal", "nambiar", "warrier",
    // Muslim / Christian / Parsi / other common
    "khan", "ali", "ahmed", "ahmad", "hussain", "sheikh", "siddiqui", "qureshi", "ansari", "syed", "mirza", "baig",
    "fernandes", "fernandez", "dsouza", "d'souza", "pereira", "rodrigues", "gomes", "almeida", "lobo", "mascarenhas",
    "irani", "wadia", "mistry", "bharucha",
    // International common
    "smith", "johnson", "williams", "brown", "jones", "garcia", "miller", "davis", "rodriguez", "martinez", "wilson",
    "anderson", "taylor", "moore", "jackson", "martin", "thompson", "harris", "clark", "lewis",
    "walker", "allen", "wright", "scott", "adams", "nelson",
    "campbell", "mitchell", "roberts", "carter", "phillips", "evans", "turner", "parker", "collins", "edwards",
    "stewart", "morris", "murphy", "rogers", "morgan", "peterson", "kelly", "howard",
    "muller", "schmidt", "schneider", "fischer", "weber", "meyer", "wagner", "becker", "dubois", "bernard", "rossi",
    "russo", "ferrari", "kim", "park", "chen", "wang", "zhang", "liu", "nguyen", "tanaka", "suzuki", "sato"
  ]
);

// Words that rule a run out as a person name (orgs, places, departments, time, documents)
const DENY = new Set(
  [
    "team", "department", "dept", "support", "billing", "sales", "service", "services", "care", "desk", "office",
    "branch", "bank", "ltd", "limited", "pvt", "private", "corp", "corporation", "inc", "llc", "llp", "co", "company",
    "labs", "group", "holdings", "industries", "enterprises", "solutions", "technologies", "systems", "foundation",
    "trust", "university", "college", "school", "hospital", "clinic", "ministry", "government", "council", "court", "courts", "act",
    "road", "street", "lane", "nagar", "colony", "sector", "block", "tower", "plaza", "park", "garden", "avenue",
    "city", "state", "district", "india", "new", "north", "south", "east", "west", "central", "airport", "station",
    "mumbai", "delhi", "bengaluru", "bangalore", "chennai", "kolkata", "hyderabad", "pune", "ahmedabad", "jaipur",
    "lucknow", "karnataka", "maharashtra", "kerala", "tamil", "nadu", "bengal", "gujarat", "rajasthan", "pradesh",
    "uttar", "madhya", "andhra", "telangana", "punjab", "haryana", "bihar", "odisha", "assam", "goa",
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "january", "february", "march",
    "april", "may", "june", "july", "august", "september", "october", "november", "december", "today", "tomorrow",
    "invoice", "ticket", "order", "account", "report", "request", "refund", "payment", "review", "status", "update",
    "customer", "client", "user", "admin", "manager", "director", "officer", "lead", "head", "agent", "executive",
    "patient", "nominee", "guardian", "applicant", "candidate", "employee", "spouse", "father", "mother", "husband",
    "wife", "contact", "attn", "attention", "name", "title",
    // form and record status values ("Status: Active", "KYC: Verified"): read as names by the local models
    "active", "inactive", "pending", "approved", "rejected", "declined", "closed", "open", "verified", "unverified",
    "completed", "complete", "cancelled", "canceled", "blocked", "suspended", "expired", "valid", "invalid", "dormant",
    "resolved", "escalated", "overdue", "paid", "unpaid", "due", "yes", "no", "male", "female", "married", "unmarried",
    "since", "balance", "amount", "total", "remarks", "signature", "details", "form",
    // ID documents and banking words ("Aadhaar 4821...", "KYC verified"); acronyms are in ACRONYMS below
    "aadhaar", "aadhar", "verification", "verified", "passport", "voter", "licence", "license", "card", "deposit", "cheque",
    "please", "thanks", "thank", "regards", "dear", "hello", "hi", "note", "notes", "the", "and", "for", "with"
  ]
);

// Words that end a company name and are nobody's surname: "delivers fabric to Meridian Textiles" is not a
// person. Words that are also surnames (Steel, Mills, Banks, Glass) stay out, so those people stay hidden.
const BUSINESS = new Set(
  [
    "textiles", "garments", "apparels", "fabrics", "foods", "beverages", "dairy", "farms", "agro", "logistics", "transport",
    "transports", "couriers", "shipping", "airlines", "airways", "traders", "trading", "exports", "imports", "stores",
    "retail", "supermarket", "distributors", "suppliers", "jewellers", "jewelers", "furniture", "furnitures", "analytics",
    "software", "infotech", "telecom", "networks", "communications", "media", "publishers", "publications", "electronics",
    "electricals", "engineering", "engineers", "motors", "automobiles", "automotive", "chemicals", "plastics", "polymers",
    "packaging", "fertilizers", "fertilisers", "cements", "petroleum", "energy", "infrastructure", "constructions",
    "construction", "builders", "developers", "properties", "realty", "pharma", "pharmaceuticals", "healthcare",
    "diagnostics", "laboratories", "hotels", "restaurants", "consultancy", "consultants", "consulting", "associates",
    "partners", "agencies", "ventures", "investments", "securities", "finance", "insurance"
  ]
);

// Sentence-initial verbs / question words: trimmed from the front of a run ("Check Aarav Sharma",
// "Did Priya Nair"), but not a reason to reject the rest of the run.
const LEAD_ONLY = new Set(
  [
    "check", "show", "find", "get", "list", "tell", "ask", "call", "email", "send", "give", "update", "add",
    "remove", "delete", "create", "verify", "confirm", "search", "lookup", "fetch", "summarise", "summarize",
    "who", "what", "where", "when", "why", "how", "which", "whose", "is", "are", "was", "were", "did", "does",
    "do", "can", "could", "should", "would", "will", "has", "have", "had", "let", "kindly", "pls", "also", "then",
    "so", "but", "if", "about", "regarding", "re", "fwd", "fw", "per", "via", "all", "any", "every", "each", "our",
    "your", "my", "his", "her", "their", "this", "that", "these", "those"
  ]
);

/**
 * More words that open a request or a sentence ("Remind Priya Sharma", "Unfortunately Aarav Mehta"). Left off
 * only when two more words follow. A word that is also somebody's name (Chase, Grant, Mark) stays out:
 * hiding a verb is a smaller mistake than showing a name.
 */
export const REQUESTS = new Set(
  (
    "remind notify inform invite congratulate escalate schedule reschedule onboard interview reassure nudge ping transfer welcome visit assign " +
    "reassign forward introduce hire promote warn alert phone pay repay reimburse refund charge credit debit message text reply respond reach help assist " +
    "meet book register enrol enroll approve reject block unblock suspend activate deactivate upgrade downgrade review compare describe explain draft " +
    "write prepare include exclude move follow thank apologise apologize advise consult convince persuade evaluate assess locate identify track " +
    "today yesterday tomorrow however because although unfortunately meanwhile apparently hopefully recently currently once after before while since"
  ).split(" ")
);

// Last words of things: "the Blue Line", "the Grace Hotel" are nobody, though Blue and Grace are first
// names. Counts only after "the", and never against a known surname, a title or a cue.
const THINGS = new Set(
  [
    "line", "lines", "loop", "route", "express", "bridge", "tunnel", "river", "valley", "square", "museum", "library",
    "theatre", "theater", "palace", "festival", "award", "awards", "prize", "cup", "trophy", "league", "project",
    "programme", "program", "plan", "edition", "app", "book", "show", "movie", "film", "album", "series", "shop", "cafe",
    "club", "hotel", "restaurant", "building", "mall", "house", "room", "hall", "pass", "ticket", "menu", "button"
  ]
);

const CUE_BEFORE =
  /(?:referred\s+by|ref(?:\.|erred)?\s+by|by|from|with|to|contact(?:ed)?|called|met|spoke\s+(?:to|with)|cc|attn:?|attention:?|customer|client|patient|nominee|guardian|applicant|employee|candidate|father|mother|husband|wife|spouse|son\s+of|daughter\s+of|s\/o|d\/o|w\/o|c\/o|name:?)\s+$/i;
/** "Ramesh ji", "Kavita-ji", "Suresh garu"; not "Namaste ji" or "Haan ji" */
const HONORIFIC_AFTER = /^[ -](?:ji|sahab|saheb|sahib|garu|bhai|didi)(?![\p{L}\p{N}])/iu;
/** "Ask Ilkay Thorsen on 98…", "Ilkay Thorsen (mobile: 98…)", "Ilkay Thorsen <i.t@…>": somebody who can be reached */
const REACHED_AFTER = /^(?:,|:)? ?(?:(?:on|at|via) |[(<] ?|- ?)?(?:(?:on|at|his|her|their|the) ){0,2}(?:(?<=(?:on|at) )|(?:phone|mobile|mob|cell|tel|ph|whatsapp)\.? ?(?:no\.?|number)?[:=]? ?(?:is )?)(?!\d{4}-\d\d)\+?\d[\d -]{7,16}\d(?!\d)|^(?:,|:)? ?(?:(?:on|at|via) |[(<] ?|- ?)?(?:e-?mail(?: id| address)?[:=]? ?(?:is )?)?[\w.+-]{2,64}@[\w-]+\.\w/i;
const NOT_BEFORE_JI = /^(?:ha+n?|ji|namast[ea]y?|namaskar|pranam|ac+h+a|theek|thik|nahi+n?|na|guru|mata|pita|swami|pandit|doctor|master|bhai|didi|behen|bhabhi|chach[ai]|mam[ai]|dad[ai]|nan[ai]|aap|arre|are|suno|dekho|hello|hi|hey|ok(?:ay)?|yes|no|sorry|thanks?|please|sir|madam|bol(?:o|iye)?|kyun?|kya|aur|lekin|par|toh?|shukriya|dhanyavaad|beta|yaar)$/i;
const HONORIFIC_BEFORE = new RegExp(`(?:^|[^A-Za-z])(?:${[...HONORIFICS].join("|")})\\.?\\s+$`, "i");

// any alphabet with capitals ("Şirin", "Güler"), and a capital inside where names have one ("McDonald", "O'Brien")
const LOW = String.raw`(?:\p{Ll}\p{M}*)+`;
const TOKEN = String.raw`(?:(?:Mc|Mac|Fitz|De|Di|Le|La|O['’]|D['’])\p{Lu}\p{M}*${LOW}|\p{Lu}\p{M}*${LOW})(?:['’\-]\p{L}[\p{L}\p{M}]*)?`;
/** "van der Velden", "da Silva", "al-Rashid": small words inside a name */
const PARTICLE = "(?:van|von|der|den|del|della|di|da|dos|das|du|de|la|le|bin|binti|ibn|ter|ten|al|el)";
// a middle initial ("John A Sample", "Priya K. Nair") sits inside the run; the span keeps it.
// A run stays on its line and in its column: what follows a break is often a label or the next person.
const GAP = String.raw`[^\S\r\n\t]+`;
const RUN = new RegExp(String.raw`(?<![\p{L}\p{N}_])${TOKEN}(?:${GAP}(?:\p{Lu}\.?${GAP}|(?:\p{Lu}\.){2,3}[ ]?)?(?:${PARTICLE}${GAP}){0,2}(?:al-|el-)?${TOKEN}){0,4}(?![\p{L}\p{N}_])`, "gu");
const TOKENS = new RegExp(TOKEN, "gu");
/** Only a break (and perhaps a middle initial) between two runs: a name may have wrapped there */
const WRAP = /^\s+(?:[A-Z]\.?\s+)?$/;

// Words that open a sentence or a row on the next line and never continue a wrapped name
const OPENERS = new Set(
  [
    "he", "she", "it", "they", "we", "you", "there", "here", "in", "on", "at", "as", "an", "after", "before", "while",
    "not", "now", "from", "to", "by", "of", "or", "phone", "mobile", "tel", "telephone", "fax", "address", "email", "mail",
    "date", "age", "gender", "dob", "role", "title", "subject", "reason", "number"
  ]
);

const norm = (w: string) => w.normalize("NFD").toLowerCase().replace(/[’]/g, "'").replace(/[^a-z']/g, "");

/** Words that are never a person name on their own (question words, verbs, places, org words...). */
// Document, banking and tax acronyms. Common words only in capitals: "PAN" is the tax ID, "Pan" and
// "Tan" are surnames, so the lower-case forms stay possible names.
const ACRONYMS = new Set(
  [
    "kyc", "ekyc", "pan", "uidai", "ifsc", "micr", "upi", "vpa", "neft", "rtgs", "imps", "nach", "gst", "gstin",
    "vid", "tan", "cin", "din", "uan", "epf", "esic", "otp", "cvv", "atm", "emi", "fd", "rd", "ppf", "nri", "pin", "id",
    "ssn", "itin", "ein", "tin", "npi", "mbi", "mrn", "aba", "ach", "zip", "vin", "dmv", "irs", "hipaa", "ccpa", "dob"
  ]
);

export function isNameStopword(word: string): boolean {
  const n = norm(word);
  if (ACRONYMS.has(n) && /^[A-Z]+$/.test(word.trim())) return true;
  return DENY.has(n) || BUSINESS.has(n) || LEAD_ONLY.has(n) || HONORIFICS.has(n) || isNonPiiTerm(word, "PERSON");
}

/** The text just before a position: a title or a cue is short, and rereading everything per name is slow in a long text */
const before = (text: string, at: number) => text.slice(Math.max(0, at - 100), at);

/** A first name or surname on the lists, whatever its case */
export const isKnownName = (word: string): boolean => SURNAMES.has(norm(word)) || nameGender(word) !== null;

/** A name a model found, without the verb it took along: "Escalate Rahul Verma" -> "Rahul Verma" */
export function withoutRequest(name: string): string {
  const words = name.split(/\s+/);
  return words.length > 2 && REQUESTS.has(norm(words[0])) ? name.slice(words[0].length).trimStart() : name;
}

interface Word {
  word: string;
  start: number;
}
interface Run {
  /** the words left once titles, context and business words are taken off; none when the run can't be a person */
  words: Word[];
  isName: boolean;
}

const endOf = (w: Word) => w.start + w.word.length;
const isSurname = (w: Word) => SURNAMES.has(norm(w.word));
const isFirstName = (w: Word) => nameGender(w.word) !== null;

const ordinary = (w: string) => isNameStopword(w) || isCommonWord(w) || OFFICES.has(norm(w)) || THINGS.has(norm(w));
/** "Thoibi Haokip", "Satish Mahato": two words of Indian names, or a telling one beside a word that is not an everyday one */
function isIndianName(tokens: Word[]): boolean {
  const ends = [tokens[0], tokens[tokens.length - 1]].map((t) => t.word);
  if (tokens.length < 2 || tokens.some((t) => ordinary(t.word))) return false;
  const strong = ends.filter((w) => LATIN.has(norm(w))).length;
  return strong + ends.filter((w) => LATIN_WEAK.has(norm(w)) || SURNAMES.has(norm(w)) || nameGender(w) !== null).length >= (strong ? 1 : 2);
}

/** Offices that follow a title without naming anybody: "Mr President", "Hon Secretary" */
const OFFICES = new Set(["president", "chairman", "chairperson", "chair", "speaker", "mayor", "minister", "secretary", "chancellor", "registrar", "treasurer", "clerk", "judge", "vice", "deputy", "prime", "chief", "counsel", "adviser", "advisor", "solicitor", "barrister", "advocate", "general"]);
const JOBS = new Set(["manager", "director", "officer", "executive", "agent", "lead", "head", "admin"]);
/** A middle initial with its full stop: "Robin A. Tarch" */
const MIDDLE_INITIAL = /\s\p{Lu}\.\s?(?:\p{Lu}\.\s?)?\p{Lu}\p{M}*\p{Ll}/u;

/** Take the words that aren't part of a name off a run, and decide whether the rest is a person */
function judge(text: string, run: Word[]): Run {
  const none: Run = { words: [], isName: false };
  const tokens = [...run];
  const runStart = tokens[0].start;
  // Leading honorific inside the run ("Mr Rahul Mehta")
  let honorific = HONORIFIC_BEFORE.test(before(text, runStart));
  const end = endOf(tokens[tokens.length - 1]);
  if (HONORIFIC_AFTER.test(text.slice(end, end + 12)) && !NOT_BEFORE_JI.test(tokens[tokens.length - 1].word)) honorific = true;
  while (tokens.length > 0 && HONORIFICS.has(norm(tokens[0].word))) {
    honorific = true;
    tokens.shift();
  }
  // Leading generic words ("Customer Aarav Sharma", "Dear Priya Nair") are context, not name
  let cue = CUE_BEFORE.test(before(text, tokens[0]?.start ?? runStart));
  while (tokens.length > 0 && (DENY.has(norm(tokens[0].word)) || LEAD_ONLY.has(norm(tokens[0].word)))) {
    if (CUE_BEFORE.test(`${tokens[0].word} `)) cue = true;
    tokens.shift();
  }
  while (!honorific && tokens.length > 2 && REQUESTS.has(norm(tokens[0].word))) tokens.shift();
  if (tokens.length === 0 || tokens.length > 4) return none;
  // Possessive belongs to the sentence, not the name: "Arjun Mehta's card" -> "Arjun Mehta" so it
  // maps to the same vault entry (and fake) as the name column, and "'s" stays in the text
  const last = tokens[tokens.length - 1];
  if (/['’]s$/i.test(last.word) && last.word.length > 3) tokens[tokens.length - 1] = { word: last.word.slice(0, -2), start: last.start };
  if (honorific) {
    // "Dr. Ilina Das Director": what follows the name is the job
    if (OFFICES.has(norm(tokens[0].word))) return none;
    const job = tokens.findIndex((tk, i) => i > 0 && !isSurname(tk) && (DENY.has(norm(tk.word)) || (i > 1 && isCommonWord(tk.word))));
    if (job > 0) tokens.length = job;
  }
  // "Asha Rao Project Manager"
  if (JOBS.has(norm(tokens[tokens.length - 1].word))) {
    const named = tokens.findIndex((tk, i) => i > 0 && isSurname(tk));
    if (named > 0) tokens.length = named + 1;
  }
  if (tokens.some((tk) => DENY.has(norm(tk.word)))) return none;
  // A company name: drop its business words. "to" or "by" in front then says nothing about a person,
  // but an owner's name inside it ("Rajesh Sharma Textiles") is still one
  while (tokens.length > 0 && BUSINESS.has(norm(tokens[tokens.length - 1].word))) {
    tokens.pop();
    cue = false;
  }
  if (tokens.length === 0) return none;
  const whole = text.slice(tokens[0].start, endOf(tokens[tokens.length - 1]));
  if (!honorific && (isNonPiiTerm(whole, "PERSON") || isUsCity(whole))) return none;

  const multi = tokens.length >= 2;
  const thing = THINGS.has(norm(tokens[tokens.length - 1].word)) && /(?:^|[^A-Za-z])the\s+$/i.test(before(text, tokens[0].start));
  const isName =
    honorific ||
    (multi && isSurname(tokens[tokens.length - 1])) ||
    (multi && !thing && isFirstName(tokens[0])) ||
    (!thing && isIndianName(tokens)) ||
    (multi && cue && !tokens.every((tk) => isCommonWord(tk.word))) ||
    (multi && MIDDLE_INITIAL.test(whole) && !tokens.some((tk) => isCommonWord(tk.word))) ||
    (multi && REACHED_AFTER.test(text.slice(end, end + 110)));
  return { words: tokens, isName };
}

/** American cities a model or a rule takes for somebody ("Palo Alto", "San Jose"); those that are also names are left out */
const US_CITIES = new Set(
  ("palo alto,east palo alto,mountain view,menlo park,san jose,santa clara,sunnyvale,cupertino,milpitas,redwood city,san mateo,san carlos,san bruno,los altos,los gatos," +
    "foster city,daly city,half moon bay,burlingame,fremont,oakland,berkeley,sacramento,san francisco,san diego,san antonio,santa cruz,santa monica,santa barbara,los angeles," +
    "long beach,palm springs,las vegas,salt lake city,colorado springs,el paso,fort worth,fort lauderdale,boca raton,virginia beach,baton rouge,new york,new orleans,new haven," +
    "jersey city,staten island,long island,kansas city,oklahoma city,des moines,grand rapids,little rock,ann arbor,seattle,boston,chicago,philadelphia,pittsburgh").split(",")
);
export const isUsCity = (words: string): boolean => US_CITIES.has(words.toLowerCase().replace(/\s+/g, " "));

/** "Emily Carter's Social Security number": the run ends with the owner; "St Mary's Hospital" is one name */
const ownerCut = (raw: Word[]): number => raw.findIndex((w, i) => i > 0 && /.['’]s$/.test(raw[i - 1].word) && !BUSINESS.has(norm(w.word)) && !ORG_WORD.test(w.word));
export const ORG_WORD = /^(?:Hospital|Clinic|School|College|University|Church|Bank|Pharmacy|Bakery|Kitchen|Cafe|Hotel|Stores?|Shop)$/;

/** Columns of a page side by side ("Ilina Das  Director  Room"): the run ends where the next column starts */
function columnCut(text: string, raw: Word[]): number {
  return raw.findIndex((w, i) => i > 0 && /\s{2}/.test(text.slice(endOf(raw[i - 1]), w.start)) && (i > 1 || DENY.has(norm(w.word))));
}

const AT_EDGE = String.raw`(?<=^|[\t\n\r;|"(•]|; |[ ]{2})`;
/** "Tansleby, Chris" and "Tansleby, C.A." on their own: a list, a table, an address book */
const TURNED = new RegExp(String.raw`${AT_EDGE}(${TOKEN}(?:[ -]${TOKEN})?), (?:(${TOKEN})(?: \p{Lu}\.?| ${TOKEN})?|(?:\p{Lu}\.[ ]?){1,3})(?=$|[\t\n\r;|")(•]|[ ]{2}|[ ]?[<\d])`, "gu");
/** Initials, with or without full stops ("J.", "C.-H.", "R K"), or a word with a capital, written in any way ("FELK", "McTORVEY") */
const PIECE = String.raw`(?:\p{Lu}\p{M}*(?:\.[ ]?-?\p{Lu}\p{M}*){0,3}\.?(?![\p{L}\p{N}])|\p{Lu}[\p{L}\p{M}]+(?:['’\-]\p{L}[\p{L}\p{M}]*)*)`;
const PIECES = String.raw`${PIECE}(?:(?:[ ]{1,2}|(?<=\.))(?:${PARTICLE}[ ]){0,2}${PIECE}){0,4}`;
/** "Mr J. FELK", "Dr R R Velkande", "Shri Arjun Velkande" */
const TITLED = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:Mr|Mrs|Ms|Miss|Mx|Dr|Prof|Shri|Sri|Smt|Sh|Kumari|Cllr|Councillor|Judge|Justice|Rev|Sir|Dame|MR|MRS|DR|SHRI|SMT)\.?[ ]{1,2}(${PIECES})`, "gu");
/** "Cllrs T Orlan, N Bright and R Parish", "Judges Corvanti, Delmarou and Tarleby" */
const TITLED_LIST = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:Cllrs|Councillors|Judges|Justices|Messrs|Drs|Professors|Profs)\.?[ ](${PIECES}(?:(?:, and |, | and | & )${PIECES}){1,40})`, "gu");
/** An address line of a mail: everybody on it is somebody */
const MAIL_LINE = /^[ \t>]*(?:to|cc|bcc|from)[ \t]*:(.*)$/gim;
const MAILBOX = /([\p{L}\p{N}._%+-]{3,64})@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;
const CAPITAL_WORD = /(?<![\p{L}\p{N}@._-])\p{Lu}[\p{L}\p{M}]{3,}(?![\p{L}\p{N}@_])/gu;
const INITIALS = new RegExp(String.raw`(?<![\p{L}\p{N}_.])((?:\p{Lu}\.[ ]?){1,4})(?=(${TOKEN}(?:[ ]${TOKEN}){0,2}))`, "gu");
const NOT_INITIALS = new Set(["US", "USA", "UK", "UN", "EU", "DC", "NY", "LA", "PO", "UAE", "USSR", "UP", "MP", "AP", "HP"]);

/** The part of a run of words that names somebody, when something beside it says it does; null when nothing is left */
function namedPart(run: string): string | null {
  let end = 0;
  let word = false;
  for (const m of run.matchAll(new RegExp(PIECE, "gu"))) {
    const letters = m[0].replace(/[^\p{L}]/gu, "");
    const initials = letters.length === 1 || m[0].includes(".");
    if (!initials) {
      const n = norm(m[0]);
      if ((DENY.has(n) && (word || !/^(?:march|april|may|june|august)$/.test(n))) || BUSINESS.has(n) || OFFICES.has(n) || JOBS.has(n) || ACRONYMS.has(n)) break;
      // "Mr Price" is somebody; "Mr FELK Counsel" ends at the job
      if (word && isCommonWord(m[0]) && !SURNAMES.has(n)) break;
      word = true;
    }
    end = m.index + m[0].length;
  }
  return word ? run.slice(0, end).replace(/['’]s$/i, "") : null;
}

/** Somebody named by what stands beside the name: a title, an address line, their own e-mail address */
function besideNames(text: string): NameHit[] {
  const out: NameHit[] = [];
  const add = (at: number, run: string) => {
    const match = namedPart(run);
    if (match) out.push({ match, start: at, end: at + match.length });
  };
  for (const m of text.matchAll(TITLED)) add(m.index + m[0].length - m[1].length, m[1]);
  for (const m of text.matchAll(TITLED_LIST)) {
    const from = m.index + m[0].length - m[1].length;
    const people = [...m[1].matchAll(new RegExp(PIECES, "gu"))];
    // "the Judges Council, London and Paris"
    if (namedPart(people[0][0])) for (const one of people) add(from + one.index, one[0]);
  }
  for (const line of text.matchAll(MAIL_LINE)) {
    const from = line.index + line[0].length - line[1].length;
    for (const m of line[1].matchAll(new RegExp(String.raw`(?<=^|;)\s*(${PIECES}, ${PIECES})(?=\s*(?:;|$|[<\[(]))`, "gu")))
      if (!m[1].split(/[ ,]+/).some((w) => DENY.has(norm(w)) || BUSINESS.has(norm(w)))) out.push({ match: m[1], start: from + m.index + m[0].indexOf(m[1]), end: from + m.index + m[0].length });
  }
  // "Vormell ... vormell@office.example": a word near an address that has it in front of the @
  // (a word in the addresses of three or more is their town or office)
  if (text.includes("@")) {
    const boxes = new Set([...text.matchAll(MAILBOX)].map((m) => norm(m[1])));
    const shared = new Map<string, boolean>();
    const isShared = (w: string) => {
      if (!shared.has(w)) {
        let n = 0;
        for (const b of boxes) if (b.includes(w) && ++n === 3) break;
        shared.set(w, n === 3);
      }
      return shared.get(w)!;
    };
    for (const m of text.matchAll(MAILBOX)) {
      const box = norm(m[1]);
      const from = Math.max(0, m.index - 250);
      for (const w of text.slice(from, m.index).matchAll(CAPITAL_WORD)) {
        if (!box.includes(norm(w[0])) || isNameStopword(w[0]) || OFFICES.has(norm(w[0])) || isCommonWord(w[0]) || /^\p{Lu}{2,5}$/u.test(w[0]) /* an office: "ICAR" */ || isShared(norm(w[0]))) continue;
        out.push({ match: w[0], start: from + w.index, end: from + w.index + w[0].length });
      }
    }
  }
  return out;
}

/** Keep the longer of two that overlap */
function together(hits: NameHit[], more: NameHit[]): NameHit[] {
  const kept: NameHit[] = [];
  for (const h of [...hits, ...more].sort((a, b) => a.start - b.start || b.end - a.end)) {
    const last = kept[kept.length - 1];
    if (!last || h.start >= last.end) kept.push(h);
    else if (h.end - h.start > last.end - last.start) kept[kept.length - 1] = h;
  }
  return kept;
}

/** Names written with their initials in front, or the surname first; `found` are the hits of the main rules */
function withInitials(text: string, found: NameHit[]): NameHit[] {
  const turned: NameHit[] = [];
  if (text.includes(", "))
    for (const m of text.matchAll(TURNED)) {
      const last = m[1].split(/[ -]/);
      if (last.some(m[2] ? isNameStopword : ordinary) || (m[2] && (nameGender(m[2]) === null || (nameGender(last[0]) !== null && !SURNAMES.has(norm(last[0])))))) continue;
      const match = m[0].trimEnd();
      turned.push({ match, start: m.index, end: m.index + match.length });
    }
  const hits = turned.length ? found.filter((h) => !turned.some((t) => h.start < t.end && h.end > t.start)).concat(turned) : [...found];
  const at = new Map(hits.map((h) => [h.start, h]));
  for (const m of text.matchAll(INITIALS)) {
    const from = m.index + m[0].length;
    const letters = m[1].replace(/[^\p{L}]/gu, "");
    if (NOT_INITIALS.has(letters)) continue;
    const known = at.get(from);
    if (known) {
      known.start = m.index;
      known.match = text.slice(m.index, known.end);
      continue;
    }
    if (hits.some((h) => m.index < h.end && from + 1 > h.start)) continue;
    const words = m[2].split(" ");
    const stop = words.findIndex(ordinary);
    if (stop === 0) continue;
    if (stop > 0) words.length = stop;
    // "B. Background", "hepatitis C. Zinc": one letter and a space may be a heading or the end of a sentence
    const sure = letters.length > 1 || !m[1].endsWith(" ") || words.some(isKnownName) || /(?:[,;(]|\b(?:and|by|to|from|with|of))\s$|&\s$/.test(before(text, m.index));
    if (!sure) continue;
    const end = from + words.join(" ").length;
    hits.push({ match: text.slice(m.index, end), start: m.index, end });
  }
  return hits.sort((a, b) => a.start - b.start);
}

export function detectPersonNames(text: string): NameHit[] {
  if (!text || !/\p{Lu}\p{M}*\p{L}/u.test(text)) return [];
  const hits: NameHit[] = [];
  const add = (words: Word[]) => {
    const start = words[0].start;
    const end = endOf(words[words.length - 1]);
    hits.push({ match: text.slice(start, end), start, end });
  };

  // the run before this one, held back until it is known whether its name goes on after the break
  let held: Run | undefined;
  let heldEnd = 0;
  const release = () => {
    if (held?.isName) add(held.words);
    held = undefined;
  };

  RUN.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = RUN.exec(text)) !== null) {
    let raw = [...m[0].matchAll(TOKENS)].map((t) => ({ word: t[0], start: m!.index + t.index! }));
    const cut = [columnCut(text, raw), ownerCut(raw)].filter((c) => c > 0).sort((a, b) => a - b)[0] ?? 0;
    if (cut > 0) {
      raw = raw.slice(0, cut);
      RUN.lastIndex = endOf(raw[cut - 1]);
    }
    const run = judge(text, raw);
    const a: Run | undefined = held;
    if (a && a.words.length > 0 && m.index - heldEnd < 100 && WRAP.test(text.slice(heldEnd, m.index))) {
      const first = raw[0];
      const tail = a.words[a.words.length - 1];
      // "Phone:", "Shipping Method =": a label, unless it is somebody speaking ("Rohan Iyer: hi")
      const label = !run.isName && /^\s*[:=]/.test(text.slice(endOf(raw[raw.length - 1]), endOf(raw[raw.length - 1]) + 10));
      const stops = label || OPENERS.has(norm(first.word)) || (isNameStopword(first.word) && !isSurname(first));
      const single = raw.length === 1;
      // "Meera" / "Rohan": one first name a line is a list of people, not one person
      const another = single && isFirstName(first) && !isSurname(first) && (a.isName || (a.words.length === 1 && isFirstName(tail)));
      const joined = a.words.length + raw.length <= 4 && !stops && !another && !(run.isName && !single);
      // a whole name goes on only with a lone surname ("Meera Kumari" / "Nair")
      if (joined && (a.isName ? single && isSurname(first) : true)) {
        const both = judge(text, [...a.words, ...raw]);
        if (both.isName) {
          held = both;
          heldEnd = RUN.lastIndex;
          continue;
        }
      }
      // a lone known name above a label or another person is still somebody
      if (!a.isName && a.words.length === 1 && isKnownName(tail.word) && (label || another || run.isName || OPENERS.has(norm(first.word)))) a.isName = true;
      if (another && run.words.length === 1) run.isName = true;
    }
    release();
    held = run;
    heldEnd = RUN.lastIndex;
  }
  release();
  return together(withInitials(text, hits), besideNames(text));
}
