// Turns the Swedish Kelly list into Fika's word format (data/words.json).
// Usage: node tools/import-kelly.mjs path/to/kelly.csv
// The CSV is the Kelly list as distributed by Språkbanken (see data/CREDITS.md),
// e.g. the copy at https://github.com/codesue/kelly (sv.csv). Kelly gives level, rank and word class;
// meanings and examples are our own, in data/sources/kelly-meanings.json. Only words with a meaning are written.
import { readFileSync, writeFileSync } from "node:fs";

const csvPath = process.argv[2];
if (!csvPath) { console.error("Usage: node tools/import-kelly.mjs kelly.csv"); process.exit(1); }

function parseCsv(text) {
  const rows = []; let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...rest] = rows;
  return rest.filter(r => r.length > 1).map(r => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] || "").trim()])));
}

const POS = { "noun-en": "substantiv", "noun-ett": "substantiv", "noun": "substantiv", "noun-en/-ett": "substantiv",
  verb: "verb", adjective: "adjektiv", adverb: "adverb", prep: "preposition", pronoun: "pronomen",
  numeral: "räkneord", interj: "interjektion", conj: "konjunktion", "proper name": "namn" };

const rows = parseCsv(readFileSync(csvPath, "utf8"));
const meanings = JSON.parse(readFileSync("data/sources/kelly-meanings.json", "utf8"));
const words = [];
const unmarked = [];
// A lemma that Kelly lists more than once (e.g. "trots" as preposition and noun) is keyed "lemma@LEVEL".
const count = rows.reduce((a, r) => (a[r["Lemma"]] = (a[r["Lemma"]] || 0) + 1, a), {});
const keyOf = r => count[r["Lemma"]] > 1 ? `${r["Lemma"]}@${r["CEFR Level"]}` : r["Lemma"];
const written = new Set();
for (const r of rows) {
  const m = meanings[keyOf(r)];
  // Kelly can list one lemma twice at a level (e.g. "mycket" as adverb and adjective): one meaning, one word.
  if (!m || written.has(keyOf(r))) continue;
  written.add(keyOf(r));
  if (!/\[\[[^\]]+\]\]/.test(m.example)) unmarked.push(r["Lemma"]);
  words.push({
    id: "kelly-" + r["ID"],
    // Drop dictionary notes such as "vara (vardagl. va)" from the word shown.
    text: r["Lemma"].replace(/\s*\(.*\)\s*$/, ""),
    marker: r["Marker"] || "",
    pos: POS[r["POS"]] || r["POS"],
    meaning: m.meaning,
    english: m.english,
    example: m.example,
    level: r["CEFR Level"],
    source: { name: "Kelly", rank: Number(r["ID"]) }
  });
}
const unused = Object.keys(meanings).filter(k => !k.startsWith("_") && !rows.some(r => keyOf(r) === k));
if (unmarked.length) console.warn("Examples without a [[mark]]:", unmarked.join(", "));
if (unused.length) console.warn("Meanings with no Kelly row:", unused.join(", "));
writeFileSync("data/words.json", JSON.stringify(words, null, 1) + "\n");
const byLevel = words.reduce((a, w) => (a[w.level] = (a[w.level] || 0) + 1, a), {});
console.log(`Wrote ${words.length} words to data/words.json`, byLevel);
