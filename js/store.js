// Progress store: localStorage always, plus a private GitHub gist when a token is set (issue #8).
// Shape: { days: ["YYYY-MM-DD"], notebook: [{ id, date }], read: { "YYYY-MM-DD": pieceId } }
(function () {
  const KEY = "fika.progress.v1";
  const TOKEN = "fika.gist.token";
  const GIST = "fika.gist.id";
  const FILE = "fika-progress.json";
  const API = "https://api.github.com";

  const empty = () => ({ days: [], notebook: [], read: {} });
  const normal = p => Object.assign(empty(), p || {});

  function load() {
    try { return normal(JSON.parse(localStorage.getItem(KEY))); }
    catch (e) { return empty(); }
  }
  function saveLocal(p) { localStorage.setItem(KEY, JSON.stringify(p)); }

  // Union of two progress records, so two devices never wipe each other.
  function merge(a, b) {
    a = normal(a); b = normal(b);
    const days = [...new Set([...a.days, ...b.days])].sort();
    const notes = new Map();
    for (const n of [...a.notebook, ...b.notebook]) {
      const old = notes.get(n.id);
      if (!old || n.date < old.date) notes.set(n.id, n);
    }
    const notebook = [...notes.values()].sort((x, y) => x.date.localeCompare(y.date));
    return { days, notebook, read: Object.assign({}, b.read, a.read) };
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
    // Marks a day done and gathers expressions; safe to call twice.
    finishDay(date, expressionIds) {
      return this.update(p => {
        if (!p.days.includes(date)) p.days.push(date);
        p.days.sort();
        for (const id of expressionIds) {
          if (!p.notebook.some(n => n.id === id)) p.notebook.push({ id, date });
        }
      });
    }
  };
})();
