// SPDX-License-Identifier: AGPL-3.0-only
/**
 * Made-up training examples that fill the gaps in the answered ones: too few of one answer, or too few
 * from documents. Everyone and everything here is invented. The same call always gives the same examples.
 *
 * None of these words is in the test sets (eval/decision/*.json; test 211 checks), so scores on those
 * stay honest, and none goes into the check file, which holds only words people answered.
 */
import crypto from "node:crypto";

export interface MadeUp {
  state: string;
  /** the word the question is about, as it stands in `state` */
  shown: string;
  personal: boolean;
  kind?: "PERSON" | "ADDRESS" | "ORG" | "ID" | "CONTACT";
  origin: "text" | "pdf";
  /** everyone named in `state` */
  names: string[];
}

const list = (s: string) => s.split("|").map((w) => w.trim());

const PEOPLE = list(
  "guddu|bittu|sonal|hemlata|kamlesh|dinesh|rekha|savita|balwinder|nasreen|imtiaz|selvi|murugan|anbu|lakshman|tapan|mousumi|bappa|debjani|jayesh|hetal|komal|chhaya|vimla|omprakash|" +
    "ratan|lallan|munni|babloo|golu|chhotu|tinku|pappu|rinku|dolly|amina|kwesi|abena|tendai|zanele|piotr|agnieszka|jiri|ivana|matteo|giulia|bilal|rukhsar|farida|shabnam|jyothi|sridevi|raghu|manju|latha|" +
    // names that are also words: only the sentence tells them apart (PLAIN has the other use)
    "daisy|ivy|rocky|ruby|olive|angel|lucky|prince"
);
const SURNAMES = list("Chaudhary|Bisht|Pawar|Gowda|Solanki|Mondal|Thapa|Baig|Kowalczyk|Mensah|Moyo|Ricci|Novak|Lakra|Rathore|Dutta");
const AREAS = list("14 Lotus Lane, Kothrud|Flat 302, Sai Krupa Heights|22/B Temple Road, Saket|H.No. 8-41, Kukatpally|9 Canal Street, Salt Lake|Plot 17, Vaishali Nagar|5 Mill Lane, Hadapsar|Room 6, Shanti Chawl, Dadar");
const ORGS = list("Sunflower Public School|Navjeevan Clinic|Greenfield Textiles|Janata Sahakari Bank|Bright Minds Academy|Om Sai Diagnostics|Westbrook Logistics|Sunrise Vidyalaya");
const IDS = list("CUST-204418|POL-7719035|EMP-66120|MRN-309442|LN-5581207|TKT-884013|ACC-7702316|REG-140926");
const CONTACTS = list("hetal.shop@mailbox.test|@bappa_paints|+91 90000 14253|jiri.n@post.test|90000 77410|@munni.stitches|raghu_repairs|farida.k@mailbox.test");

type Kind = NonNullable<MadeUp["kind"]>;
const VALUES: Record<Kind, string[]> = { PERSON: PEOPLE, ADDRESS: AREAS, ORG: ORGS, ID: IDS, CONTACT: CONTACTS };

// {x} the word asked about, {o} someone else in the text, {n} a number
const SAID: Record<Kind, string[]> = {
  PERSON: list(
    "{x} will collect the parcel|is {x} on leave tomorrow|can {x} join the call at {n}|{x} hasn't replied yet|has {x} paid the {n} rupees|the box {x} took is missing|{x} ko paisa dena hai|{x} ne {o} ko phone kiya|" +
      "{x} bhaiya kal aayenge|ask {o} and {x} to share the file|if {x} is free, book the {n} o'clock slot|yesterday {x} was absent|i think {x} should decide, not {o}|{x} owes me {n}|write a leave letter for {x}|" +
      "where is {x} now|{x} and i will go to the bank|tell me when {x} comes back|maybe {x} knows the password hint|translate this: {x} is waiting outside|{x} covers the shift while {o} is away|" +
      "summarise: {x} wants the budget cut and {o} disagrees|{x} ka number bhej do|remind {x} about the {n} pm visit"
  ),
  ADDRESS: list("send the parcel to {x}|{o} has moved to {x}|we live at {x}, near the park|pickup from {x} at {n}|my mother's house is {x}"),
  ORG: list("{o} works at {x}|my daughter studies at {x}|{o} was treated at {x} last week|i bank with {x}|{o} left {x} in march"),
  ID: list("{o}'s number is {x}|please close {x} for {o}|the refund for {x} is late|check {x}, it belongs to {o}"),
  CONTACT: list("reach {o} on {x}|{o} is {x} on instagram|send the bill to {x}|my contact is {x}, call after {n}")
};
const WRITTEN: Record<Kind, string[]> = {
  PERSON: list(
    "Invoice {n}\nBilled to: {x}\nDue in 15 days|Delivery note {n}\nReceived by {x}\nChecked by {o}|Minutes of the meeting\nPresent: {o}, {x}\nThe roof repair was approved.|" +
      "Item  Qty  Rate\nCement  {n}  410\nCollected by {x} from the site office|Dear Sir,\n{x} has worked with us for three years.\nRegards,\n{o}|Visit report\nPatient seen: {x}\nNext visit after {n} days|" +
      "Statement of account\nOpening balance {n}\nPaid in by {x}|Attendance sheet\n1  {o}  P\n2  {x}  A|Handover note\nkeys given to {x} by {o}\nmeter reading {n}|Rent receipt\nReceived from {x} rupees {n} only"
  ),
  ADDRESS: list("Invoice {n}\nShip to: {x}\nCarrier: road|Rent agreement\nThe premises at {x} are let to {o}.|Service call {n}\nSite: {x}\nContact: {o}"),
  ORG: list("Salary certificate\n{o} is employed with {x}.|Discharge summary\nHospital: {x}\nPatient: {o}|Fee receipt {n}\nSchool: {x}\nStudent: {o}"),
  ID: list("Claim form\nReference: {x}\nClaimant: {o}|Statement\nAccount {x}\nHolder: {o}|Receipt {n}\nCustomer no. {x}"),
  CONTACT: list("Quotation {n}\nPrepared for {o}\nReply to {x}|Visitor slip\nName: {o}\nPhone or email: {x}|Work order\nSite contact {o}, {x}")
};

// a word and the sentences it is ordinary in: "word: sentence / sentence"
const PLAIN_SAID = list(
  "delivery: the delivery is late again / is delivery included|parking: parking will cost extra / parking has been closed|salary: salary has been credited / has the salary come|traffic: traffic was bad near the bridge|" +
    "printer: the printer hasn't worked since monday / is the printer free|paneer: paneer will be served at lunch / the paneer was cold|chai: chai is ready, come down / is chai included|biryani: the biryani was great|" +
    "metabase: metabase is down on staging / can metabase restart it|inkscape: inkscape will open the old drawing|libreoffice: libreoffice hasn't saved my file / can libreoffice read this|zomato: zomato is late again / has zomato refunded us|" +
    "flipkart: flipkart will replace the phone|sqlite: sqlite was slow last night|holi: holi is on a friday this year|pongal: is pongal a holiday for the team|gujarati: can you write this in gujarati|" +
    "accountant: the accountant will call back / has the accountant signed|plumber: the plumber didn't come|courier: is the courier outside / the courier took the box|landlord: my landlord hasn't returned the deposit|" +
    "ruby: ruby is slower than go for this job / the ring has a ruby in it|olive: use olive oil, not butter|angel: an angel investor called about the shop|" +
    "lucky: we were lucky with the weather|prince: the play is about a prince|rocky: the start was rocky but sales are up|ivy: the wall is covered in ivy|daisy: a daisy grew in the pot|" +
    "bhai: arre bhai, order kab aayega|didi: didi, thoda help kar do|paisa: paisa wapas chahiye|order: mera order abhi tak nahi aaya|gangtok: is gangtok crowded in december|nainital: the bus to nainital is full|" +
    "training: maybe training can start on time / is training online|stock: if stock is low, reorder|homework: homework was hard today|rent: rent is due tomorrow / has the rent gone up|gym: the gym opens at six"
);
const PLAIN_WRITTEN = list(
  "Marriott: Travel plan\nThe seminar is in the Marriott lobby at ten.|Hilton: Banquet quote\nVenue options: Hilton, town hall|Cement: Item  Qty  Rate\nCement  40  410\nSand  12  900|Freight: Invoice 118\nFreight and handling extra|" +
    "Warranty: Terms\nWarranty covers parts for one year.|Zoho: Accounts note\nEntries were posted in Zoho on Friday.|Subtotal: Item list\nSubtotal 4,200\nTax 756|Quorum: Minutes of the meeting\nQuorum was present at 5 pm.|" +
    "Annexure: Agreement\nAnnexure lists the fixtures.|Diesel: Expense sheet\nDiesel 2,300\nTolls 410|Supervisor: Site report\nSupervisor to sign before pouring.|Monsoon: Notice\nMonsoon repairs start in June.|" +
    "Bluetooth: Product sheet\nBluetooth 5.2, two year battery|Odia: Notice\nForms are available in Odia and English.|Kochi: Tour itinerary\nDay 2: Kochi city palace|Dispatch: Delivery note\nDispatch within two working days|" +
    "Physiotherapy: Discharge summary\nPhysiotherapy advised twice a week|Principal: Circular\nThe Principal will address parents at nine.|Samsung: Quotation\nSamsung split AC, 1.5 ton, 3 units|Paracetamol: Prescription\nParacetamol after food, three days|" +
    "Plywood: Work order\nPlywood 18 mm, eight sheets|Overtime: Wage sheet\nOvertime is paid at double rate.|Google: Marketing plan\nGoogle ads from the first week|Verandah: Survey\nVerandah and kitchen need waterproofing."
);

// ordinary things by sort, and where each sort turns up; {o} is a person in the same text, who is not the answer
const THINGS: Array<{ words: string[]; said: string[]; written: string[] }> = [
  {
    words: list("cement|plywood|paneer|biryani|detergent|curtains|umbrella|charger|notebook|bricks|cardamom|helmet"),
    said: list("{x} will be delivered at {n}|{o} said the {x} is late|is {x} in stock|{x} costs {n} more now|did {o} order the {x}"),
    written: list("Item  Qty  Rate\n{x}  {n}  410|Quotation {n}\nFor {o}\n{x}, 3 units|Delivery note\n{x} received in good order\nSigned {o}")
  },
  {
    words: list("Zomato|Flipkart|Blinkit|Netflix|Samsung|IndiGo|Uber|Decathlon"),
    said: list("{x} has refunded the {n} rupees|{x} is late again|has {x} replied to {o}|{x} won't take the return|can {x} deliver by {n}"),
    written: list("Expense sheet\n{x}  {n}\nClaimed by {o}|Vendor list\n{x}, listed since 2019|Marketing plan\n{x} campaign, week {n}")
  },
  {
    words: list("Inkscape|Metabase|Sqlite|Photoshop|Telegram|Gmail|Zoho|Bluetooth|Dropbox|Nginx"),
    said: list("{x} is down again|can {x} open this file|{x} hasn't synced since {n}|{o} asked if {x} will restart|if {x} is slow, restart it"),
    written: list("Release notes\n{x} support added in version {n}|Minutes of the meeting\n{o} will renew the {x} licence.|Asset register\n{x}, {n} seats")
  },
  {
    words: list("Nainital|Gangtok|Kochi|Mysuru|Pongal|Holi|Gujarati|Odia|Monsoon|Onam"),
    said: list("{x} was lovely this year|is {x} on the list for {n}|{o} wants to talk about {x}|maybe {x} is a better choice"),
    written: list("Circular {n}\nSubject: {x}\nIssued by {o}|Calendar\n{x}, week {n}|Survey\nQuestion {n}: {x}")
  },
  {
    words: list("accountant|plumber|landlord|supervisor|courier|cashier|electrician|tailor|physiotherapist|watchman"),
    said: list("the {x} will call back at {n}|has the {x} signed|the {x} didn't come today|{o} spoke to the {x}|where is the {x} now"),
    written: list("Site report\nThe {x} to sign before {n} pm|Work order\nTo be checked by the {x}\nRaised by {o}|Notice\nThe {x} is available on Fridays.")
  }
];

/** `count` different examples of one answer from one place, or as many as there are */
export function madeUpExamples(personal: boolean, origin: "text" | "pdf", count: number, avoid: ReadonlySet<string> = new Set()): MadeUp[] {
  if (count <= 0) return [];
  const order = (k: string) => crypto.createHash("sha256").update(k).digest("hex");
  const free = (w: string) => !w.toLowerCase().split(/[^\p{L}\p{N}]+/u).some((p) => p.length > 2 && avoid.has(p));
  const out: MadeUp[] = [];
  if (!personal) {
    for (const entry of origin === "pdf" ? PLAIN_WRITTEN : PLAIN_SAID) {
      const at = entry.indexOf(":");
      const word = entry.slice(0, at);
      if (free(word)) for (const s of entry.slice(at + 1).split(" / ")) out.push({ state: s.trim(), shown: word, personal, origin, names: [] });
    }
    for (const { words, said, written } of THINGS) {
      for (const [f, frame] of (origin === "pdf" ? written : said).entries()) {
        for (const word of words) {
          if (!free(word)) continue;
          const pick = parseInt(order(`${word}${f}${origin}`).slice(0, 8), 16);
          const others = PEOPLE.filter(free);
          const o = others[pick % others.length];
          if (frame.includes("{o}") && !o) continue;
          // messages are mostly typed in lower case, brands too
          const shown = origin === "text" && pick % 3 ? word.toLowerCase() : word;
          const other = o && (origin === "pdf" ? o[0].toUpperCase() + o.slice(1) : o);
          out.push({ state: frame.replace("{x}", shown).replace("{o}", other).replace("{n}", String(2 + (pick % 97))), shown, personal, origin, names: frame.includes("{o}") ? [other] : [] });
        }
      }
    }
  } else {
    for (const [kind, frames] of Object.entries(origin === "pdf" ? WRITTEN : SAID) as Array<[Kind, string[]]>) {
      for (const [f, frame] of frames.entries()) {
        for (const [v, value] of VALUES[kind].entries()) {
          if (!free(value)) continue;
          const pick = parseInt(order(`${kind}${f}${v}${origin}`).slice(0, 8), 16);
          // documents write names with capitals, and often the surname; messages mostly don't
          const proper = (n: string, i: number) => {
            const c = n[0].toUpperCase() + n.slice(1);
            return i % 2 ? `${c} ${SURNAMES[i % SURNAMES.length]}` : c;
          };
          const written = origin === "pdf" && pick % 4 !== 0;
          const others = PEOPLE.filter((p) => p !== value && free(p));
          const o = others[pick % others.length];
          const shown = kind === "PERSON" && written ? proper(value, pick >>> 4) : value;
          const other = o && (written ? proper(o, pick >>> 6) : o);
          if (frame.includes("{o}") && !other) continue;
          const state = frame.replace("{x}", shown).replace("{o}", other).replace("{n}", String(2 + (pick % 97)));
          const names = [...(kind === "PERSON" ? [shown] : []), ...(frame.includes("{o}") ? [other] : [])];
          out.push({ state, shown, personal, kind, origin, names: names.sort((a, b) => state.indexOf(a) - state.indexOf(b)) });
        }
      }
    }
  }
  const key = new Map(out.map((e) => [e, order(`${e.shown}\u0000${e.state}`)]));
  const seen = new Set<string>();
  const sorted = out.filter((e) => !seen.has(key.get(e)!) && seen.add(key.get(e)!)).sort((a, b) => key.get(a)!.localeCompare(key.get(b)!));
  if (!personal) return sorted.slice(0, count);
  // names are what the model misses most: half of them, the other kinds share the rest
  const people = sorted.filter((e) => e.kind === "PERSON");
  const rest = sorted.filter((e) => e.kind !== "PERSON");
  const some = people.slice(0, Math.max(Math.ceil(count / 2), count - rest.length));
  return [...some, ...rest.slice(0, count - some.length)];
}
