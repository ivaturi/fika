// Progress store: localStorage always, plus a private GitHub gist when a token is set.
// Shape: {
//   days: ["YYYY-MM-DD"],                      days in the chain (both Fras and Ord done; 0.1 days kept)
//   done: { "YYYY-MM-DD": { fras, ord } },     what is done each day
//   notebook: [{ id, date }],                  expressions and words gathered
//   read: { "YYYY-MM-DD": pieceId },           the piece read each day
//   words: { "YYYY-MM-DD": [wordId] },         the words given each day
//   level: "C1", levelAt: ISO time             CEFR level for new words, and when it was set
// }
(function () {
  const KEY = "fika.progress.v1";
  const TOKEN = "fika.gist.token";
  const GIST = "fika.gist.id";
  const FILE = "fika-progress.json";
  const API = "https://api.github.com";

  const empty = () => ({ days: [], done: {}, notebook: [], read: {}, words: {}, level: null, levelAt: "" });
  const normal = p => Object.assign(empty(), p || {});

  function load() {
    try { return normal(JSON.parse(localStorage.getItem(KEY))); }
    catch (e) { return empty(); }
  }
  function saveLocal(p) { localStorage.setItem(KEY, JSON.stringify(p)); }

  // Union of two progress records, so two devices never wipe each other. The later level wins.
  function merge(a, b) {
    a = normal(a); b = normal(b);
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
    const lv = (b.levelAt || "") > (a.levelAt || "") ? b : a;
    return { days, done, notebook, read: Object.assign({}, b.read, a.read), words: Object.assign({}, b.words, a.words),
      level: lv.level || a.level || b.level, levelAt: lv.levelAt };
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // ---- Gist ----
  const token = () => localStorage.getItem(TOKEN);
  async function gh(path, opts = {}) {
    const res = await fetch(API + path, Object.assign({}, opts, {
      headers: { Authorization: "Bearer " + token(), Accept: "application/vnd.github+json", "Content-Type": "application/json" }
    }));
    if (!res.ok) throw new Error("GitHub " + res.status);
    return res.json();
  }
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
      const g = await gh("/gists", { method: "POST", body: JSON.stringify({
        description: "Fika progress", public: false, files: { [FILE]: { content: JSON.stringify(seed) } } }) });
      id = g.id;
    }
    localStorage.setItem(GIST, id);
    return id;
  }
  async function readGist(id) {
    const g = await gh("/gists/" + id);
    const f = g.files && g.files[FILE];
    if (!f) return empty();
    const text = f.truncated ? await (await fetch(f.raw_url)).text() : f.content;
    return normal(JSON.parse(text || "{}"));
  }
  const writeGist = (id, p) => gh("/gists/" + id, { method: "PATCH", body: JSON.stringify({ files: { [FILE]: { content: JSON.stringify(p) } } }) });

  // Pull, merge, push. Resolves to the merged progress; offline or errors leave local intact.
  async function sync() {
    if (!token()) return load();
    const local = load();
    const id = await findOrCreateGist(local);
    const remote = await readGist(id);
    const merged = merge(local, remote);
    saveLocal(merged);
    if (!same(merged, remote)) await writeGist(id, merged);
    return merged;
  }

  window.FikaStore = {
    load,
    merge,
    sync,
    hasToken: () => !!token(),
    async connect(t) {
      localStorage.setItem(TOKEN, t.trim());
      localStorage.removeItem(GIST);
      try { return await sync(); }
      catch (e) { localStorage.removeItem(TOKEN); throw e; }
    },
    disconnect() { localStorage.removeItem(TOKEN); localStorage.removeItem(GIST); },
    update(fn) { const p = load(); fn(p); saveLocal(p); sync().catch(() => {}); return p; },
    setLevel(level) { return this.update(p => { p.level = level; p.levelAt = new Date().toISOString(); }); },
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
