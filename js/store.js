// Progress store: localStorage always, plus the private repository ivaturi/learning when a token for it is set (since 0.27).
// There Fika writes two files in languages/swedish/: progress.json, the record below, and notebook.md, the notebook as text to read.
// README.md and notes.md beside them are the learner's own, and are never touched.
// Before 0.27 the record was kept in a private gist. A device with only a gist token goes on using that until it is moved: connect().
// Each level (A1–C2) is its own track, so trying another level never touches the rest.
// Stored shape: {
//   level: "C1", levelAt: ISO time             the track in use, and when it was chosen
//   resetAt: ISO time                          when everything was last wiped; data from before the newest reset is dropped
//   changedAt: ISO time                        when anything was last done, in any track (since 0.18.3); the launchpad shows it
//   tracks: { "C1": {
//     days: ["YYYY-MM-DD"],                    days in the chain (both Fras and Ord done)
//     done: { "YYYY-MM-DD": { fras, ord } },   what is done each day
//     notebook: [{ id, date }],                expressions and words gathered
//     read: { "YYYY-MM-DD": pieceId },         the piece read each day
//     words: { "YYYY-MM-DD": [wordId] },       the words given each day
//     quizzes: { "w1.0": { at, round, step, asked, missed, done, sunday } } } }   place in each quiz (js/quiz.js); at is a time, done and sunday dates
// load() hands the app the current track flattened, with level on it, as before 0.7.
//
// Dev data: the dev site (served under /dev/) and any visit with ?d= (the date override) use a separate record,
// kept under its own localStorage keys and synced to its own files (languages/swedish/dev/, or its own gist file). Live progress is never read or written.
// On the dev site a sample user (js/samples.js) can be in use: a third record, on this device only, never synced.
// Dev reads the live token (same account), but connecting or disconnecting there only changes its own.
(function () {
  const TEST = /\/dev\//.test(location.pathname) || new URLSearchParams(location.search).has("d");
  const NS = TEST ? "fika.dev." : "fika.";
  const DEV_SITE = /\/dev\//.test(location.pathname);
  const SAMPLE = "fika.dev.sample", SAMPLE_KEY = "fika.dev.sample.progress.v1";
  const sample = DEV_SITE ? localStorage.getItem(SAMPLE) : null;   // fixed for the visit; useSample is followed by a reload
  const KEY = sample ? SAMPLE_KEY : NS + "progress.v1";
  const TOKEN = NS + "gist.token";
  const LIVE_TOKEN = "fika.gist.token";
  const GIST = NS + "gist.id";
  const FILE = TEST ? "fika-dev-progress.json" : "fika-progress.json";
  const API = "https://api.github.com";
  const REPO = "ivaturi/learning", FOLDER = TEST ? "languages/swedish/dev/" : "languages/swedish/";
  const PROGRESS = FOLDER + "progress.json", NOTEBOOK = FOLDER + "notebook.md";
  const REPO_TOKEN = NS + "repo.token", LIVE_REPO_TOKEN = "fika.repo.token";
  const MOVED = NS + "repo.moved";   // set once the progress from the time of the gist is known to be in the repository
  const LAG = 60000;                 // GitHub's list of files can be a little behind what was just saved
  const PAUSE = 8000;                // changes made close together, such as the answers in a quiz, are saved together
  const NONE = "-";   // the track before a level is chosen

  const emptyTrack = () => ({ days: [], done: {}, notebook: [], read: {}, words: {}, quizzes: {} });
  const track = t => { const e = emptyTrack(); for (const k in e) if (t && t[k]) e[k] = t[k]; return e; };
  const empty = () => ({ level: null, levelAt: "", resetAt: "", changedAt: "", tracks: {} });
  // Also reads the flat record from before 0.7: it becomes the track of the level it was on.
  function normal(r) {
    r = r || {};
    const out = { level: r.level || null, levelAt: r.levelAt || "", resetAt: r.resetAt || "", changedAt: r.changedAt || "", tracks: {} };
    if (r.tracks) for (const l in r.tracks) out.tracks[l] = track(r.tracks[l]);
    else if (r.days || r.notebook) out.tracks[r.level || NONE] = track(r);
    return out;
  }

  function loadRaw() {
    try { return normal(JSON.parse(localStorage.getItem(KEY))); }
    catch (e) { return empty(); }
  }
  function saveRaw(r) { localStorage.setItem(KEY, JSON.stringify(r)); }
  function load() {
    const r = loadRaw();
    return Object.assign(track(r.tracks[r.level || NONE]), { level: r.level });
  }
  // Writes the app's flat view back into its own track.
  function saveLocal(p) {
    const r = loadRaw();
    r.tracks[r.level || NONE] = track(p);
    r.changedAt = new Date().toISOString();
    saveRaw(r);
  }

  // A finished quiz stays finished; otherwise the latest place wins.
  function mergeQuizzes(a, b) {
    const out = {};
    for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const x = a[n] || {}, y = b[n] || {}, done = [x.done, y.done].filter(Boolean).sort()[0];
      out[n] = Object.assign({}, (y.at || "") > (x.at || "") ? y : x, done ? { done } : {});
    }
    return out;
  }
  // Union of two tracks, so two devices never wipe each other.
  function mergeTrack(a, b) {
    a = track(a); b = track(b);
    const days = [...new Set([...a.days, ...b.days])].sort();
    const notes = new Map();
    for (const n of [...a.notebook, ...b.notebook]) {
      const old = notes.get(n.id);
      if (!old || n.date < old.date) notes.set(n.id, n);
    }
    const notebook = [...notes.values()].sort((x, y) => x.date.localeCompare(y.date));
    const done = {};
    for (const d of new Set([...Object.keys(a.done), ...Object.keys(b.done)])) {
      const x = a.done[d] || {}, y = b.done[d] || {};
      done[d] = { fras: !!(x.fras || y.fras), ord: !!(x.ord || y.ord) };
    }
    return { days, done, notebook, read: Object.assign({}, b.read, a.read), words: Object.assign({}, b.words, a.words), quizzes: mergeQuizzes(a.quizzes, b.quizzes) };
  }
  // What a record gathered after a reset made elsewhere: days after the reset's own day (local time).
  // Anything from that day or before is what the reset wiped, so it goes.
  function sinceReset(r, resetAt) {
    const at = new Date(resetAt), two = n => String(n).padStart(2, "0");
    const cut = `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;
    const after = date => date.replace(/^s:/, "") > cut;
    const keep = o => Object.fromEntries(Object.entries(o).filter(([date]) => after(date)));
    const tracks = {};
    for (const l in r.tracks) {
      const x = r.tracks[l];
      const k = { days: x.days.filter(after), done: keep(x.done), notebook: x.notebook.filter(n => after(n.date)), read: keep(x.read), words: keep(x.words),
        quizzes: Object.fromEntries(Object.entries(x.quizzes).filter(([, q]) => after((q.at || "").slice(0, 10)))) };
      if (k.days.length || k.notebook.length || Object.keys(k.done).length) tracks[l] = k;
    }
    const level = Object.keys(tracks).length || r.levelAt > resetAt ? r.level : null;
    return { level, levelAt: level ? r.levelAt : "", resetAt, tracks };
  }
  // Every track merged; the later level choice wins; after a reset, data from before it never comes back.
  function merge(a, b) {
    a = normal(a); b = normal(b);
    const changedAt = a.changedAt > b.changedAt ? a.changedAt : b.changedAt;
    if (a.resetAt > b.resetAt) b = sinceReset(b, a.resetAt);
    else if (b.resetAt > a.resetAt) a = sinceReset(a, b.resetAt);
    const tracks = {};
    for (const l of new Set([...Object.keys(a.tracks), ...Object.keys(b.tracks)])) tracks[l] = mergeTrack(a.tracks[l], b.tracks[l]);
    const lv = b.levelAt > a.levelAt ? b : a;
    return { level: lv.level || a.level || b.level, levelAt: lv.levelAt, resetAt: a.resetAt, changedAt, tracks };
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // ---- Gist ----
  // On dev, an empty dev token means "off"; no dev token at all falls back to the live one.
  const token = () => {
    if (sample) return null;   // a sample user never reaches a gist
    const own = localStorage.getItem(TOKEN);
    return TEST && own === null ? localStorage.getItem(LIVE_TOKEN) : own;
  };
  const repoToken = () => {
    if (sample) return null;
    const own = localStorage.getItem(REPO_TOKEN);
    return TEST && own === null ? localStorage.getItem(LIVE_REPO_TOKEN) : own;
  };
  // An error carries GitHub's status, or 0 when it couldn't be reached.
  async function ask(token, path, { method = "GET", body, raw } = {}) {
    let res;
    try {
      res = await fetch(API + path, { method, cache: "no-store", body: body && JSON.stringify(body),
        headers: { Authorization: "Bearer " + token, Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json" } });
    } catch (e) { throw Object.assign(new Error("offline"), { status: 0 }); }
    if (!res.ok) throw Object.assign(new Error("GitHub " + res.status), { status: res.status });
    return raw ? res.text() : res.json();
  }
  const gh = (path, opts) => ask(token(), path, opts);
  async function findOrCreateGist(seed) {
    let id = localStorage.getItem(GIST);
    if (id) return id;
    for (let page = 1; page <= 5 && !id; page++) {
      const list = await gh(`/gists?per_page=100&page=${page}`);
      const hit = list.find(g => g.files && g.files[FILE]);
      if (hit) id = hit.id;
      if (list.length < 100) break;
    }
    if (!id) {
      const g = await gh("/gists", { method: "POST", body: {
        description: TEST ? "Fika dev progress" : "Fika progress", public: false, files: { [FILE]: { content: JSON.stringify(seed) } } } });
      id = g.id;
    }
    localStorage.setItem(GIST, id);
    return id;
  }
  async function readGist(id, t = token()) {
    const g = await ask(t, "/gists/" + id);
    const f = g.files && g.files[FILE];
    if (!f) return empty();
    const text = f.truncated ? await (await fetch(f.raw_url)).text() : f.content;
    return normal(JSON.parse(text || "{}"));
  }
  const writeGist = (id, p) => gh("/gists/" + id, { method: "PATCH", body: { files: { [FILE]: { content: JSON.stringify(p) } } } });

  async function syncGist() {
    const local = loadRaw();
    const id = await findOrCreateGist(local);
    const remote = await readGist(id);
    const merged = merge(local, remote);
    saveRaw(merged);
    if (!same(merged, remote)) await writeGist(id, merged);
  }

  // ---- Repository ----
  const base64 = text => { let s = ""; for (const b of new TextEncoder().encode(text)) s += String.fromCharCode(b); return btoa(s); };
  const sent = {};   // path → { sha, was, at }: what this page last saved, and the version it took the place of
  // The versions of Fika's two files, by path. The list may still show the one from before what was just saved.
  async function versions(t, trust) {
    const { tree } = await ask(t, `/repos/${REPO}/git/trees/HEAD?recursive=1`), shas = {};
    for (const f of tree) if (f.path === PROGRESS || f.path === NOTEBOOK) shas[f.path] = f.sha;
    if (trust) for (const path in sent) if (shas[path] === sent[path].was && Date.now() - sent[path].at < LAG) shas[path] = sent[path].sha;
    return shas;
  }
  const readFile = (t, sha) => ask(t, `/repos/${REPO}/git/blobs/${sha}`, { raw: true });
  async function writeFile(t, path, text, was, message) {
    const res = await ask(t, `/repos/${REPO}/contents/${path}`, { method: "PUT", body: { message, content: base64(text), ...(was && { sha: was }) } });
    sent[path] = { sha: res.content.sha, was, at: Date.now() };
  }
  // Always in the same order, whichever device writes it: so two devices with the same progress agree that nothing changed, and
  // each thing has its own line, so that GitHub shows what did.
  const sorted = x => Array.isArray(x) || !x || typeof x !== "object" ? x : Object.fromEntries(Object.keys(x).sort().map(k => [k, sorted(x[k])]));
  function inOrder(r) {
    const out = sorted(r), order = (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id);
    for (const l in out.tracks) out.tracks[l] = Object.assign({}, out.tracks[l], { notebook: [...out.tracks[l].notebook].sort(order).map(sorted) });
    return out;
  }
  const toText = r => JSON.stringify(inOrder(r), null, 1) + "\n";
  async function syncRepo(trust = true) {
    const t = repoToken(), shas = await versions(t, trust);
    try {
      const remote = shas[PROGRESS] ? normal(JSON.parse(await readFile(t, shas[PROGRESS]))) : null;
      // What is here is read after the wait, because it may have changed meanwhile. Where only one can stand, such as the piece
      // read on a day, the saved one does, so that two devices don't keep changing it back and forth.
      const merged = remote ? merge(remote, loadRaw()) : loadRaw();
      saveRaw(merged);
      if (!remote || toText(merged) !== toText(remote)) await writeFile(t, PROGRESS, toText(merged), shas[PROGRESS], "Fika: progress");
      const text = FikaStore.notebookText && FikaStore.notebookText(inOrder(merged).tracks);
      if (text && (!shas[NOTEBOOK] || await readFile(t, shas[NOTEBOOK]) !== text)) await writeFile(t, NOTEBOOK, text, shas[NOTEBOOK], "Fika: notebook");
    } catch (e) {
      // Another device or app saved at the same moment: read again, and add the two together.
      if (trust && (e.status === 409 || e.status === 422)) return syncRepo(false);
      throw e;
    }
  }

  // Pull, merge, push. Resolves to the merged progress; offline or errors leave local intact.
  // One at a time: a sync asked for while another runs comes after it.
  let running = Promise.resolve(), timer = null;
  function sync() {
    clearTimeout(timer); timer = null;
    return running = running.catch(() => {}).then(async () => {
      if (repoToken()) await syncRepo(); else if (token()) await syncGist();
      return load();
    });
  }
  function syncSoon() {
    if (!repoToken()) return sync().catch(() => {});
    clearTimeout(timer);
    timer = setTimeout(() => sync().catch(() => {}), PAUSE);
  }
  // Leaving the page doesn't wait for the pause. If it is cut short, the next visit saves it.
  document.addEventListener("visibilitychange", () => { if (document.hidden && timer) sync().catch(() => {}); });

  // The progress in the gist from before 0.27, or null. Fika's own gist token may be gone or not work, so the other apps' are tried too.
  async function oldGist() {
    if (TEST) return null;
    const own = token(), tokens = new Set([own, ...Object.keys(localStorage).filter(k => k.endsWith(".gist.token")).map(k => localStorage.getItem(k))].filter(Boolean));
    for (const t of tokens) {
      try {
        for (let page = 1; page <= 5; page++) {
          const list = await ask(t, `/gists?per_page=100&page=${page}`), hit = list.find(g => g.files && g.files[FILE]);
          if (hit) return { record: await readGist(hit.id, t), own: t === own };
          if (list.length < 100) break;
        }
      } catch (e) { if (!e.status || e.status >= 500) throw e; }   // GitHub won't take this token: on to the next
    }
    return null;
  }

  // Connects this device to the repository, bringing along what the gist has. The gist itself stays as it is.
  // Resolves to null when done, or, when this device has something that isn't saved, to { keep }: ask, then keep("here") or keep("saved").
  async function connectRepo(t) {
    t = t.replace(/\s+/g, "");
    const shas = await versions(t, false), inRepo = shas[PROGRESS] ? normal(JSON.parse(await readFile(t, shas[PROGRESS]))) : null;
    const old = await oldGist(), saved = inRepo && old ? merge(inRepo, old.record) : inRepo || (old && old.record);
    const finish = async record => {
      const before = [KEY, TOKEN, GIST].map(k => [k, localStorage.getItem(k)]);
      saveRaw(record);
      localStorage.setItem(REPO_TOKEN, t);
      try { await sync(); }
      catch (e) {
        localStorage.removeItem(REPO_TOKEN);
        for (const [k, v] of before) if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
        throw e;
      }
      if (saved) localStorage.setItem(MOVED, "1");
      if (!TEST) { localStorage.removeItem(TOKEN); localStorage.removeItem(GIST); }
      return null;
    };
    const here = loadRaw();
    // Synced with that gist until now, or on dev: nothing to choose, so the two are added together.
    if (!saved || TEST || (old && old.own)) return finish(saved ? merge(here, saved) : here);
    const differs = typeof Connect === "undefined" ? null : Connect.newer("fika", saved);
    if (differs === null) return finish(merge(here, saved));
    if (differs !== "here" && differs !== "both") return finish(saved);
    // As in connect.js: keeping what is here counts as a fresh start, so that other devices drop what they still have.
    return { keep: which => finish(which === "here" ? Object.assign(here, { resetAt: new Date().toISOString() }) : saved) };
  }
  // For "sync now": looks for the old gist again if it wasn't found when connecting.
  async function syncNow() {
    if (repoToken() && !TEST && !localStorage.getItem(MOVED)) {
      const old = await oldGist();
      if (old) { saveRaw(merge(loadRaw(), old.record)); localStorage.setItem(MOVED, "1"); }
    }
    return sync();
  }

  window.FikaStore = {
    test: TEST,
    devSite: DEV_SITE,
    sample,
    // Puts a sample user's record in use, or (null) goes back to the tester's own dev data. Reload afterwards.
    useSample(id, record) {
      if (!DEV_SITE) return;
      if (!id) { localStorage.removeItem(SAMPLE); localStorage.removeItem(SAMPLE_KEY); return; }
      localStorage.setItem(SAMPLE_KEY, JSON.stringify(record));
      localStorage.setItem(SAMPLE, id);
    },
    load,
    merge,
    sync,
    syncNow,
    repo: REPO,
    folder: FOLDER,
    // Where this device saves: "repo", "gist" (until it is moved), or "" for nowhere but here.
    savesTo: () => repoToken() ? "repo" : token() ? "gist" : "",
    hasToken: () => !!(repoToken() || token()),
    connect: connectRepo,
    // Whether progress from before 0.27 was found and brought along, or there was already some in the repository.
    foundOld: () => TEST || !!localStorage.getItem(MOVED),
    disconnect() {
      clearTimeout(timer); timer = null;
      for (const k of [REPO_TOKEN, TOKEN]) if (TEST) localStorage.setItem(k, ""); else localStorage.removeItem(k);
      localStorage.removeItem(GIST);
      localStorage.removeItem(MOVED);
    },
    update(fn) { const p = load(); fn(p); saveLocal(p); syncSoon(); return p; },
    // Wipes all progress here and, when synced, on GitHub; other devices follow on their next sync.
    reset() {
      saveRaw(Object.assign(empty(), { resetAt: new Date().toISOString() }));
      return sync().catch(() => load());
    },
    // Switches track. A level used before picks up where it was left.
    setLevel(level) {
      const r = loadRaw();
      // The very first choice takes over anything done before a level existed.
      if (!r.level && r.tracks[NONE] && !r.tracks[level]) r.tracks[level] = r.tracks[NONE];
      delete r.tracks[NONE];
      r.level = level; r.levelAt = new Date().toISOString();
      saveRaw(r); syncSoon();
      return load();
    },
    // Chain length is worked out by the app; this gives each track's days for the settings list.
    tracks() { return loadRaw().tracks; },
    // Marks Fras or Ord done for a day and gathers its items. The day joins the chain once both are done.
    finish(date, kind, ids) {
      return this.update(p => {
        p.done[date] = Object.assign({ fras: false, ord: false }, p.done[date], { [kind]: true });
        if (p.done[date].fras && p.done[date].ord && !p.days.includes(date)) p.days.push(date);
        p.days.sort();
        for (const id of ids) {
          if (!p.notebook.some(n => n.id === id)) p.notebook.push({ id, date });
        }
      });
    }
  };
})();
