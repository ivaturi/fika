// Fetches Wiktionary's list of Swedish idioms into data/sources/wiktionary-idioms.json,
// the pool that daily pieces pick their idioms from. Needs network access to en.wiktionary.org.
// Usage: node tools/import-wiktionary.mjs
// Wiktionary text is CC BY-SA 4.0. We keep only the idiom and a link to its entry; meanings,
// notes and pieces are written for Fika (see data/CREDITS.md).
import { writeFileSync } from "node:fs";

const API = "https://en.wiktionary.org/w/api.php";
const titles = [];
let cont = "";
do {
  const url = `${API}?action=query&list=categorymembers&cmtitle=Category:Swedish_idioms&cmlimit=500&cmprop=title&format=json&formatversion=2` +
    (cont ? "&cmcontinue=" + encodeURIComponent(cont) : "");
  const res = await fetch(url, { headers: { "User-Agent": "fika-import/1.0 (static learning app)" } });
  if (!res.ok) throw new Error("Wiktionary " + res.status);
  const data = await res.json();
  titles.push(...data.query.categorymembers.filter(m => m.ns === 0).map(m => m.title));
  cont = data.continue && data.continue.cmcontinue;
} while (cont);

const idioms = titles.filter(t => t.includes(" ")).map(text => ({
  text,
  source: { name: "Wiktionary", url: wiktionaryUrl(text) }
}));
writeFileSync("data/sources/wiktionary-idioms.json", JSON.stringify(idioms, null, 1) + "\n");
console.log(`Wrote ${idioms.length} idioms (of ${titles.length} category members).`);

function wiktionaryUrl(text) {
  return "https://en.wiktionary.org/wiki/" + encodeURIComponent(text.replace(/ /g, "_")) + "#Swedish";
}
