# Fika

A calm daily read on the phone for making good Swedish richer: idioms, nuance and register, met in short news pieces. Static site, hosted on GitHub Pages.

- [Vision, principles and persona](docs/vision.md)
- [Learning log](docs/learning-log.md)
- [Ideas parking lot](docs/ideas.md)
- [Changelog](CHANGELOG.md)
- [Content format and sources](data/README.md), [credits](data/CREDITS.md)

Run locally: serve the folder (e.g. `python3 -m http.server`) and open it in a browser; the app loads `data/*.json`. The themes and the page where you choose one come from `/themes.css` and `/looks.js` on the launchpad's site (repo `ivaturi.github.io`); without them, Fika shows its built-in simple look. Add `?d=2026-12-20` to the URL to try a given day (e.g. a Sunday).

Progress stays in the browser and, once a token is connected, in the `languages/swedish` folder of the private repository `learning` in the GitHub account of whoever connects: `progress.json`, and `notebook.md` to read. The saving is `/learning.js`, which the learning apps share: it is in the launchpad's repository, and also moves a device that still uses a gist. The top of `js/store.js` explains the record.

Visit counts: anonymous screen counts go to GoatCounter (site code `SITE` in `js/stats.js`); nothing is counted on localhost or when the browser sends Do Not Track.

Check content after any change: `node tools/check-content.mjs`.

Licence: the code is [MIT](LICENSE). The content in `data/` is [CC BY-SA 4.0](data/CREDITS.md), because its sources are.
