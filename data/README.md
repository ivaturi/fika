# Fika content format

The app reads three JSON files. Import scripts in `tools/` turn outside sources into them, so a source can change without touching the app. Run `node tools/check-content.mjs` after every content change.

Every entry has `id`, `text`, `meaning`, `level` (A1–C2) and `source` (`{ name, url? }` or `{ name, rank }`).

| File | What | Extra fields |
| --- | --- | --- |
| `pieces.json` | Daily pieces, read in order (first unread first) | `topic`, `minutes`, `title`, `body` (paragraphs), `expressions` (ids, at least two). In the body, `[[expression-id|text as it appears]]` marks an idiom. Pieces have `title` instead of `text`/`meaning`. |
| `expressions.json` | Idioms used in pieces | `register`, `note` (HTML allowed: `<em>`). Optional hand-written `question`, `choices`, `answer` and Sunday `recall`; without them the app asks "Vad betyder …?" and builds the Sunday gap from the piece's sentence. |
| `words.json` | Daily words, three a day at the learner's level, in source order (`source.rank`) | `marker` (en/ett/att), `pos`, `example` with `[[form as it appears]]` marking the word once. |

## Sources

| Script | Source | Writes |
| --- | --- | --- |
| `tools/import-kelly.mjs kelly.csv` | Swedish Kelly list (level, rank, word class) plus our meanings in `sources/kelly-meanings.json`. Only lemmas with a meaning are written, so leaving out Kelly's function words, numbers and names at A1 is a matter of not writing them a meaning. Dictionary notes such as "(vardagl. va)" are dropped from the word shown. | `words.json` |
| `tools/import-wiktionary.mjs` | Wiktionary's category of Swedish idioms | `sources/wiktionary-idioms.json`, the pool pieces pick idioms from |

Street speak (0.12): any entry may carry `"street": true`. Street pieces, idioms and words form one unlevelled track, shown from B1 up after the formal part of each task; their idioms and words link to Wiktionary's Swedish entries.

Credits and licences: [CREDITS.md](CREDITS.md).
