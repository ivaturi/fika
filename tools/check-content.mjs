// Checks data/*.json against Fika's content format. Run before every commit that touches content:
//   node tools/check-content.mjs
// Format (see data/README.md):
//   pieces.json       [{ id, topic, minutes, title, level, source, body: [paragraph], expressions: [expressionId] }]
//   expressions.json  [{ id, text, meaning, english: { word, definition }, level, source, register?, note?, question?, choices?, answer?, recall? }]
//   words.json        [{ id, text, marker, pos, meaning, english: { word, definition }, example, level, source }]
//   Any entry may carry street: true (street speak, 0.12).
import { readFileSync } from "node:fs";

const load = f => JSON.parse(readFileSync(`data/${f}.json`, "utf8"));
const pieces = load("pieces"), expressions = load("expressions"), words = load("words");
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const errors = [];
const fail = (where, msg) => errors.push(`${where}: ${msg}`);

function unique(list, name) {
  const seen = new Set();
  for (const x of list) { if (seen.has(x.id)) fail(name, `duplicate id ${x.id}`); seen.add(x.id); }
}
unique(pieces, "pieces"); unique(expressions, "expressions"); unique(words, "words");
const exprById = Object.fromEntries(expressions.map(e => [e.id, e]));

const entry = (x, where) => {
  for (const k of ["id", "text", "meaning", "level", "source"]) if (!x[k]) fail(where, `missing ${k}`);
  if (x.level && !LEVELS.includes(x.level)) fail(where, `bad level ${x.level}`);
  if (x.source && !x.source.name) fail(where, "source needs a name");
};

const used = new Set();
for (const p of pieces) {
  const where = `piece ${p.id}`;
  for (const k of ["id", "topic", "title", "level", "source", "body", "expressions"]) if (!p[k]) fail(where, `missing ${k}`);
  if (p.expressions.length < 2) fail(where, "needs at least two idioms");
  const text = p.body.join(" ");
  const marks = [...text.matchAll(/\[\[([^|\]]+)\|([^\]]+)\]\]/g)].map(m => m[1]);
  for (const id of p.expressions) {
    if (!exprById[id]) fail(where, `unknown expression ${id}`);
    if (marks.filter(m => m === id).length !== 1) fail(where, `expression ${id} must be marked exactly once`);
    if (used.has(id)) fail(where, `expression ${id} is used by another piece`);
    used.add(id);
  }
  for (const m of marks) if (!p.expressions.includes(m)) fail(where, `mark ${m} is not in its expressions`);
  // The Sunday recall uses the sentence that holds the mark, so it must be findable.
  for (const id of p.expressions) {
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [];
    if (!exprById[id] || exprById[id].recall) continue;
    if (!sentences.some(s => s.includes(`[[${id}|`) && s.includes("]]"))) fail(where, `no whole sentence holds ${id}`);
  }
}
// Pieces come in bands (A1–A2, B1–B2, C1–C2); an idiom may come back in another band under its own id,
// but never twice in one band, and a piece's idioms sit in its own band.
// Street speak (0.12) is its own band "S", shown from B1 up and not levelled.
const band = l => (l || "")[0];
const bandOf = x => x.street ? "S" : band(x.level);
const textsInBand = new Set();
for (const p of pieces) for (const id of p.expressions) {
  const e = exprById[id];
  if (!e) continue;
  if (bandOf(e) !== bandOf(p)) fail(`piece ${p.id}`, `expression ${id} is ${e.level}, piece is ${p.level}`);
  const key = bandOf(p) + " " + e.text;
  if (textsInBand.has(key)) fail(`piece ${p.id}`, `"${e.text}" already used in band ${bandOf(p)}`);
  textsInBand.add(key);
}
for (const e of expressions) {
  entry(e, `expression ${e.id}`);
  if (!used.has(e.id)) fail(`expression ${e.id}`, "not used by any piece");
  if (!e.english || !e.english.word || !e.english.definition) fail(`expression ${e.id}`, "missing english word or definition");
  if (e.choices && !(e.answer >= 0 && e.answer < e.choices.length)) fail(`expression ${e.id}`, "answer out of range");
}
for (const w of words) {
  entry(w, `word ${w.id}`);
  if ((w.example.match(/\[\[/g) || []).length !== 1) fail(`word ${w.id}`, "example needs exactly one [[mark]]");
  if (!w.english || !w.english.word || !w.english.definition) fail(`word ${w.id}`, "missing english word or definition");
}

// Quizzes (0.16): a question that can be missed needs a second version, and every wrong option a nudge.
const entryOf = id => [...expressions, ...words].find(e => e.id === id), street = id => !!(entryOf(id) || {}).street;
for (const q of load("quizzes")) {
  if (!LEVELS.includes(q.level) || !/^(w([1-9]|1[0-3])|t(3|6|9|12)|course)$/.test(q.unit)) fail(`quiz ${q.id}`, "bad level or unit");
  if (/^w/.test(q.unit) && !(q.name && q.name.length <= 17)) fail(`quiz ${q.id}`, "a week needs a name of 17 characters at most");
  if (q.difficulties.length !== 3) fail(`quiz ${q.id}`, "needs three difficulties");
  q.difficulties.forEach((questions, d) => {
    if (questions.every(x => (x.needs || []).some(id => street(id)))) fail(`quiz ${q.id} ${d + 1}`, "every question waits for street speak");
    for (const id of questions.flatMap(x => x.needs || [])) if (!entryOf(id)) fail(`quiz ${q.id} ${d + 1}`, `needs unknown ${id}`);
  });
  q.difficulties.forEach((questions, d) => questions.forEach((first, i) => [first, first.again].forEach((x, version) => {
    const where = `quiz ${q.id} ${["look", "guess", "use"][d]} ${i + 1}${version ? " (again)" : ""}`;
    if (!x) { if (["pick", "explain"].includes(first.kind)) fail(where, "missing second version"); return; }
    if (!version && !x.topic) fail(where, "missing topic");
    if (!x.ask || !x.text) fail(where, "missing ask or text");
    if (x.kind === "pick" && x.options.filter(o => !o.note).length !== 1) fail(where, "needs exactly one option without a note");
    if (x.kind === "swap" && (!x.sentence.includes("___") || !x.options[x.start] || !x.options[x.target] || x.start === x.target || x.options.some(o => !o.reads))) fail(where, "bad swap");
    if (x.kind === "invent" && !(x.slots || []).length) fail(where, "needs slots");
    if (!["pick", "swap", "explain", "invent"].includes(x.kind)) fail(where, `unknown kind ${x.kind}`);
  })));
}

if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
// Mon–Sat give three words a day; Sunday is the weekly review.
const weeks = LEVELS.map(l => `${l} ${Math.floor(words.filter(w => !w.street && w.level === l).length / 3 / 6)}`).join(", ");
const bands = ["A", "B", "C"].map(b => `${b}1–${b}2 ${pieces.filter(p => bandOf(p) === b).length}`).join(", ") +
  `, street ${pieces.filter(p => p.street).length}`;
console.log(`OK: ${pieces.length} pieces (${bands}), ${expressions.length} expressions, ` +
  `${words.length} words (${words.filter(w => w.street).length} street). Weeks of words per level: ${weeks}.`);
