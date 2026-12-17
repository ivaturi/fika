(function () {
  const app = document.getElementById("app");
  let pieces = [], expressions = {}, words = [], wordsById = {};

  // ---- Dates (the device's local day; ?d=YYYY-MM-DD overrides for testing) ----
  const override = new URLSearchParams(location.search).get("d");
  function isoDay(date) {
    return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  }
  const today = override || isoDay(new Date());
  const asDate = iso => new Date(iso + "T12:00:00Z");
  const addDays = (iso, n) => { const d = asDate(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const dayNumber = iso => Math.round(asDate(iso).getTime() / 86400000);
  const isSunday = asDate(today).getUTCDay() === 0;

  function headerDate(iso) {
    const d = asDate(iso);
    const wd = new Intl.DateTimeFormat("sv-SE", { weekday: "short", timeZone: "UTC" }).format(d).replace(".", "");
    const mo = new Intl.DateTimeFormat("sv-SE", { month: "short", timeZone: "UTC" }).format(d).replace(".", "");
    return `${wd} ${d.getUTCDate()} ${mo}`;
  }

  // Stable pseudo-random order, so a screen looks the same if reopened.
  function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
  const stableShuffle = (list, seed) => [...list].sort((a, b) => hash(seed + JSON.stringify(a)) - hash(seed + JSON.stringify(b)));

  const LEVELS = [
    ["A1", "Nybörjare"], ["A2", "Grundläggande"], ["B1", "Mellannivå"],
    ["B2", "Övre mellannivå"], ["C1", "Avancerad"], ["C2", "Mycket avancerad"]
  ];

  // ---- Read aloud with the phone's Swedish voice ----
  const canSpeak = "speechSynthesis" in window;
  function speak(text) {
    if (!canSpeak) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "sv-SE";
    const voice = speechSynthesis.getVoices().find(v => v.lang && v.lang.replace("_", "-").startsWith("sv"));
    if (voice) u.voice = voice;
    u.rate = 0.95;
    speechSynthesis.speak(u);
  }
  const MARK = /\[\[([^\]|]+)\|([^\]]+)\]\]/g;     // [[expression-id|text as it appears]]
  const WORD_MARK = /\[\[([^\]]+)\]\]/g;            // [[word as it appears]]
  const plain = html => html.replace(MARK, "$2").replace(WORD_MARK, "$1").replace(/<[^>]+>/g, "");

  // ---- Rendering ----
  let view = null;
  function render(html, name) {
    view = name;
    if (canSpeak) speechSynthesis.cancel();
    app.innerHTML = `<div class="fade" style="display:contents">${html}</div>`;
    window.scrollTo(0, 0);
  }
  const playButton = canSpeak ? `<button class="play" id="play" aria-label="Lyssna">▷</button>` : "";

  // A tap question: the right answer is shown whichever is picked (no scoring).
  function quiz(choices, answer, onAnswer) {
    return {
      html: choices.map((c, i) => `<button class="choice${i === answer ? " right" : ""}" data-i="${i}"><span>${c}</span></button>`).join(""),
      bind() {
        const box = app.querySelector(".quiz");
        box.querySelectorAll(".choice").forEach(b => b.addEventListener("click", () => {
          if (box.classList.contains("answered")) return;
          b.classList.add("picked");
          box.classList.add("answered");
          if (onAnswer) onAnswer();
        }));
      }
    };
  }

  // ---- Today's content ----
  // Piece: the one already read today, else the first unread, else cycle by date.
  function pickPiece(progress) {
    const byId = id => pieces.find(p => p.id === id);
    if (byId(progress.read[today])) return byId(progress.read[today]);
    const seen = new Set(Object.values(progress.read));
    return pieces.find(p => !seen.has(p.id)) || pieces[((dayNumber(today) % pieces.length) + pieces.length) % pieces.length];
  }
  // Words: today's three if already given, else the next three unseen at the learner's level, in Kelly order.
  function pickWords(progress) {
    if (progress.words[today]) return progress.words[today].map(id => wordsById[id]).filter(Boolean);
    const seen = new Set(Object.values(progress.words).flat());
    return words.filter(w => w.level === progress.level && !seen.has(w.id)).slice(0, 3);
  }
  // Weekly review: what was gathered in the six days before today.
  function weekItems(progress, kind) {
    const since = addDays(today, -7);
    const recent = progress.notebook.filter(n => n.date > since && n.date < today);
    if (kind === "fras") return recent.map(n => expressions[n.id]).filter(Boolean).slice(-6);
    const ws = recent.map(n => wordsById[n.id]).filter(Boolean);
    return stableShuffle(ws, today).slice(0, 6);
  }
  const doneToday = (progress, kind) => !!(progress.done[today] && progress.done[today][kind]);

  // ---- First launch: level ----
  function showLevelPicker() {
    render(`
      <header class="top ruled"><span>Fika</span><span>${headerDate(today)}</span></header>
      <h2 class="phrase">Vilken nivå vill du läsa på?</h2>
      <p class="lead">Nivån styr vilka ord du får varje dag. Du kan ändra den när du vill i inställningarna.</p>
      <ul class="rows levels">${LEVELS.map(([l, name]) => `<li><button data-level="${l}"><span class="lv">${l}</span><span>${name}</span></button></li>`).join("")}</ul>
      <div class="grow"></div>`, "level");
    app.querySelectorAll("[data-level]").forEach(b => b.addEventListener("click", () => {
      FikaStore.setLevel(b.dataset.level);
      showHome();
    }));
  }

  // ---- Home: Fras and Ord, the chain, the notebook ----
  function chainLength(days) {
    const set = new Set(days);
    let d = set.has(today) ? today : addDays(today, -1);
    let n = 0;
    while (set.has(d)) { n++; d = addDays(d, -1); }
    return n;
  }

  function showHome() {
    const progress = FikaStore.load();
    if (!progress.level) return showLevelPicker();
    const piece = pickPiece(progress);
    const fras = isSunday && weekItems(progress, "fras").length ? "Veckans uttryck" : piece.title;
    const todays = pickWords(progress);
    const ord = isSunday && weekItems(progress, "ord").length ? "Veckans ord"
      : todays.length ? todays.length === 3 ? `Tre nya ord · ${progress.level}` : `${todays.length} nya ord · ${progress.level}`
      : `Inga fler ord på ${progress.level} än`;
    const row = (kind, name, sub) => {
      const done = doneToday(progress, kind);
      return `<li><button class="task${done ? " done" : ""}" data-kind="${kind}">
        <span class="task-name">${name}</span><span class="task-sub">${sub}</span>
        <span class="task-state">${done ? "Klar" : "→"}</span></button></li>`;
    };
    const set = new Set(progress.days);
    const dow = (asDate(today).getUTCDay() + 6) % 7;
    const monday = addDays(today, -dow - 7);
    const dots = Array.from({ length: 14 }, (_, i) => {
      const d = addDays(monday, i);
      const cls = ["dot", set.has(d) && "done", d === today && "today", d > today && "future"].filter(Boolean).join(" ");
      return `<span class="${cls}" title="${d}"></span>`;
    }).join("");
    const n = chainLength(progress.days);
    const both = doneToday(progress, "fras") && doneToday(progress, "ord");
    render(`
      <header class="top ruled"><span>${headerDate(today)}</span><span>${progress.level}</span></header>
      <ul class="rows tasks">${row("fras", "Fras", fras)}${row("ord", "Ord", ord)}</ul>
      <div class="chain">
        <p><span class="count-small">${n}</span> ${n === 1 ? "dag i rad" : "dagar i rad"}</p>
        <div class="dots">${dots}</div>
        <p class="hint">${both ? "Båda klara i dag." : "En dag räknas när både fras och ord är klara."}</p>
      </div>
      <ul class="rows compact links"><li><button id="notebook"><span>Anteckningsbok</span><span class="right-note">${progress.notebook.length} &nbsp;→</span></button></li>
        <li><button id="settings"><span>Inställningar</span><span class="right-note">→</span></button></li></ul>
      <div class="grow"></div>
      ${both ? `<nav class="bottom"><span class="right">Vi ses i morgon</span></nav>` : ""}`, "home");
    app.querySelectorAll(".task").forEach(b => b.addEventListener("click", () => b.dataset.kind === "fras" ? startFras() : startOrd()));
    app.querySelector("#notebook").onclick = showNotebook;
    app.querySelector("#settings").onclick = () => showSettings();
  }

  // ---- Notebook: every idiom and word gathered, newest first ----
  function showNotebook() {
    const progress = FikaStore.load();
    const notes = [...progress.notebook].reverse();
    const list = items => items.length ? `<ul class="notebook">${items.map(x => {
      const e = expressions[x.id], w = wordsById[x.id];
      return `<li><button data-id="${x.id}"><span>${e ? e.text.replace(" något", "") : w.text}</span>${x.date === today ? `<span class="new">NY</span>` : ""}</button></li>`;
    }).join("")}</ul>` : `<p class="empty">Inget än.</p>`;
    render(`
      <header class="top"><span>Anteckningsbok</span><button id="close">Stäng</button></header>
      <p class="section">Uttryck</p>
      ${list(notes.filter(x => expressions[x.id]))}
      <p class="section">Ord</p>
      ${list(notes.filter(x => wordsById[x.id]))}
      <div class="grow"></div>`, "notebook");
    app.querySelector("#close").onclick = showHome;
    app.querySelectorAll(".notebook button").forEach(b => b.addEventListener("click", () => {
      const id = b.dataset.id;
      if (expressions[id]) showExpression(null, 0, expressions[id]); else showWord([wordsById[id]], 0, true);
    }));
  }

  // ---- Fras: the daily piece and its idioms ----
  function startFras() {
    const progress = FikaStore.load();
    if (isSunday) {
      const items = weekItems(progress, "fras");
      if (items.length) return showRecall(items, 0);
    }
    showPiece(pickPiece(progress));
  }

  function showPiece(piece) {
    const marked = text => text.replace(MARK, (_, id, t) => `<span class="mark" data-expr="${id}" role="button" tabindex="0">${t}</span>`);
    render(`
      <header class="top ruled"><button id="home">Fika</button><span>${piece.minutes} min</span></header>
      <p class="kicker">${piece.topic}</p>
      <h1>${piece.title}</h1>
      <div class="body">${piece.body.map(p => `<p>${marked(p)}</p>`).join("")}</div>
      <div class="grow"></div>
      <nav class="bottom">
        ${canSpeak ? `<button id="listen">▷&nbsp; Lyssna</button>` : ""}
        <button class="right" id="next">Gå på djupet &nbsp;→</button>
      </nav>`, "piece");
    app.querySelectorAll(".mark").forEach(m => m.addEventListener("click", () => showExpression(piece, piece.expressions.indexOf(m.dataset.expr))));
    if (canSpeak) app.querySelector("#listen").onclick = () => speak(piece.title + ". " + piece.body.map(plain).join(" "));
    app.querySelector("#next").onclick = () => showExpression(piece, 0);
    app.querySelector("#home").onclick = showHome;
  }

  // The question for an expression: hand-written if the entry has one, else "what does it mean" with
  // two other expressions' meanings as the other choices.
  function expressionQuestion(e) {
    if (e.choices) return { question: e.question, choices: e.choices, answer: e.answer };
    const others = stableShuffle(Object.values(expressions).filter(x => x.id !== e.id && x.meaning), e.id).slice(0, 2).map(x => x.meaning);
    const choices = stableShuffle([e.meaning, ...others], e.id + "q");
    return { question: `Vad betyder <em>${e.text}</em>?`, choices, answer: choices.indexOf(e.meaning) };
  }

  // piece + index: in today's piece; review: opened from the notebook
  function showExpression(piece, index, review) {
    const e = review || expressions[piece.expressions[index]];
    const total = review ? 1 : piece.expressions.length;
    const q = expressionQuestion(e);
    const tap = quiz(q.choices, q.answer);
    render(`
      <header class="top"><span>${review ? "Anteckningsbok" : `Uttryck ${index + 1} / ${total}`}</span>${playButton}</header>
      <h2 class="phrase">${e.text}</h2>
      <p class="register">${e.register || ""}</p>
      <div class="quiz">
        <p class="question">${q.question}</p>
        ${tap.html}
        <p class="note">${e.note || e.meaning}${e.source && e.source.name === "Wiktionary" ? ` <a class="src" href="${e.source.url}" target="_blank" rel="noopener">Wiktionary</a>` : ""}</p>
      </div>
      <div class="grow"></div>
      <nav class="bottom"><button class="right" id="next">${review ? "Tillbaka" : "Nästa"} &nbsp;→</button></nav>`, "expr");
    tap.bind();
    if (canSpeak) app.querySelector("#play").onclick = () => speak(e.text);
    app.querySelector("#next").onclick = () => {
      if (review) return showNotebook();
      if (index + 1 < total) return showExpression(piece, index + 1);
      FikaStore.update(p => { p.read[today] = piece.id; });
      FikaStore.finish(today, "fras", piece.expressions);
      showHome();
    };
  }

  // Sunday: a gap sentence for each idiom of the week. Hand-written if the entry has one, else the
  // sentence from its piece, with base forms as choices; the gap fills with the form used in the piece.
  function recallFor(e) {
    if (e.recall) return { sentence: e.recall.sentence, choices: e.recall.choices, answer: e.recall.answer, fill: e.recall.choices[e.recall.answer] };
    const piece = pieces.find(p => p.expressions.includes(e.id));
    const sentences = piece.body.join(" ").match(/[^.!?]+[.!?]+/g) || piece.body;
    const s = sentences.find(x => x.includes(`[[${e.id}|`)).trim();
    let fill = "";
    const sentence = s.replace(MARK, (_, id, t) => id === e.id ? (fill = t, "___") : t);
    const others = stableShuffle(Object.values(expressions).filter(x => x.id !== e.id), e.id + "r").slice(0, 2).map(x => x.text);
    const choices = stableShuffle([e.text, ...others], e.id + "rc");
    return { sentence, choices, answer: choices.indexOf(e.text), fill };
  }

  function gapScreen({ label, index, total, sentence, choices, answer, fill, note, onNext }) {
    const [before, after] = sentence.split("___");
    const tap = quiz(choices, answer, () => {
      const gap = app.querySelector(".gap");
      gap.textContent = fill;
      gap.classList.add("filled");
    });
    render(`
      <header class="top ruled"><span>${label} · ${index + 1} / ${total}</span><span>${headerDate(today)}</span></header>
      <p class="gap-sentence">${before}<span class="gap">&nbsp;</span>${after}</p>
      <div class="quiz">
        ${tap.html}
        <p class="note">${note}</p>
      </div>
      <div class="grow"></div>
      <nav class="bottom"><button class="right" id="next">Nästa &nbsp;→</button></nav>`, "recall");
    tap.bind();
    app.querySelector("#next").onclick = onNext;
  }

  function showRecall(items, index) {
    const e = items[index];
    const r = recallFor(e);
    gapScreen({
      label: "Veckans uttryck", index, total: items.length, ...r,
      note: `${e.text}${e.register ? " · " + e.register.toLowerCase() : ""}`,
      onNext: () => {
        if (index + 1 < items.length) return showRecall(items, index + 1);
        FikaStore.finish(today, "fras", []);
        showHome();
      }
    });
  }

  // ---- Ord: three levelled words ----
  function startOrd() {
    const progress = FikaStore.load();
    if (isSunday) {
      const items = weekItems(progress, "ord");
      if (items.length) return showWordRecall(items, 0);
    }
    const todays = pickWords(progress);
    if (!todays.length) return showNoWords(progress.level);
    if (!progress.words[today]) FikaStore.update(p => { p.words[today] = todays.map(w => w.id); });
    showWord(todays, 0);
  }

  function showNoWords(level) {
    render(`
      <header class="top"><button id="home">Fika</button></header>
      <h2 class="phrase">Inga fler ord på ${level} just nu</h2>
      <p class="lead">Fler ord på den här nivån kommer i nästa version. Du kan byta nivå i inställningarna.</p>
      <div class="grow"></div>
      <nav class="bottom"><button class="right" id="settings">Inställningar &nbsp;→</button></nav>`, "noword");
    app.querySelector("#home").onclick = showHome;
    app.querySelector("#settings").onclick = () => showSettings();
  }

  function wordChoices(w) {
    const same = words.filter(x => x.id !== w.id && x.pos === w.pos);
    const pool = same.length >= 2 ? same : words.filter(x => x.id !== w.id);
    return stableShuffle(pool, w.id).slice(0, 2);
  }

  function showWord(list, index, review) {
    const w = list[index];
    const choices = stableShuffle([w.meaning, ...wordChoices(w).map(x => x.meaning)], w.id + "q");
    const tap = quiz(choices, choices.indexOf(w.meaning));
    const example = w.example.replace(WORD_MARK, `<span class="mark plain">$1</span>`);
    render(`
      <header class="top"><span>${review ? "Anteckningsbok" : `Ord ${index + 1} / ${list.length}`}</span>${playButton}</header>
      <h2 class="phrase">${w.marker ? `<span class="marker">${w.marker}</span> ` : ""}${w.text}</h2>
      <p class="register">${w.pos} · ${w.level}</p>
      <p class="example">${example}</p>
      <div class="quiz">
        <p class="question">Vad betyder det?</p>
        ${tap.html}
      </div>
      <div class="grow"></div>
      <nav class="bottom"><button class="right" id="next">${review ? "Tillbaka" : "Nästa"} &nbsp;→</button></nav>`, "word");
    tap.bind();
    if (canSpeak) app.querySelector("#play").onclick = () => speak(`${w.text}. ${plain(w.example)}`);
    app.querySelector("#next").onclick = () => {
      if (review) return showNotebook();
      if (index + 1 < list.length) return showWord(list, index + 1);
      FikaStore.finish(today, "ord", list.map(x => x.id));
      showHome();
    };
  }

  function showWordRecall(items, index) {
    const w = items[index];
    let fill = "";
    const sentence = w.example.replace(WORD_MARK, (_, t) => (fill = t, "___"));
    const choices = stableShuffle([w.text, ...wordChoices(w).map(x => x.text)], w.id + "rc");
    gapScreen({
      label: "Veckans ord", index, total: items.length, sentence, choices, answer: choices.indexOf(w.text), fill,
      note: `${w.text} · ${w.meaning}`,
      onNext: () => {
        if (index + 1 < items.length) return showWordRecall(items, index + 1);
        FikaStore.finish(today, "ord", []);
        showHome();
      }
    });
  }

  // ---- Settings: level, sync, sources ----
  function showSettings() {
    const progress = FikaStore.load();
    render(`
      <header class="top"><span>Inställningar</span><button id="close">Stäng</button></header>
      <p class="section">Nivå</p>
      <ul class="rows levels compact">${LEVELS.map(([l, name]) => `<li><button data-level="${l}" class="${l === progress.level ? "current" : ""}"><span class="lv">${l}</span><span>${name}</span></button></li>`).join("")}</ul>
      <p class="hint">Nya ord kommer från den nivå du väljer. Dagens ord ändras inte.</p>
      <p class="section">Synk</p>
      <ul class="rows compact"><li><button id="sync"><span>Privat gist på GitHub</span><span class="right-note">${FikaStore.hasToken() ? "på" : "av"} &nbsp;→</span></button></li></ul>
      <p class="section">Källor</p>
      <div class="credits">
        <p>Idiomen kommer från Wiktionarys lista över <a href="https://en.wiktionary.org/wiki/Category:Swedish_idioms" target="_blank" rel="noopener">svenska idiom</a> (CC BY-SA 4.0).</p>
        <p>Orden och nivåerna kommer från <a href="https://spraakbanken.gu.se/en/resources/kelly" target="_blank" rel="noopener">Kelly-listan</a> av Elena Volodina och Sofie Johansson Kokkinakis, Språkbanken, Göteborgs universitet.</p>
        <p>Texter, betydelser och exempel är skrivna för Fika.</p>
      </div>
      <div class="grow"></div>`, "settings");
    app.querySelector("#close").onclick = showHome;
    app.querySelectorAll("[data-level]").forEach(b => b.addEventListener("click", () => { FikaStore.setLevel(b.dataset.level); showSettings(); }));
    app.querySelector("#sync").onclick = () => showSync();
  }

  function showSync(message) {
    const on = FikaStore.hasToken();
    render(`
      <header class="top"><span>Synk</span><button id="close">Stäng</button></header>
      <h2 class="phrase">${on ? "Synkas med din gist" : "Spara i en privat gist"}</h2>
      <div class="body small">
        ${on
          ? `<p>Kedjan, nivån och anteckningsboken sparas i en privat gist på ditt GitHub-konto och hämtas på varje enhet där du har kopplat in samma nyckel.</p>`
          : `<p>Skapa en <em>fine-grained</em> nyckel på GitHub med endast behörigheten <em>Gists: read and write</em>, och klistra in den här. Den sparas bara på den här enheten.</p>
             <p><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Skapa nyckel på GitHub</a></p>
             <input id="token" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" aria-label="GitHub-nyckel">`}
        ${message ? `<p class="status">${message}</p>` : ""}
      </div>
      <div class="grow"></div>
      <nav class="bottom">${on ? `<button id="off">Koppla från</button><button class="right" id="now">Synka nu</button>` : `<button class="right" id="save">Spara &nbsp;→</button>`}</nav>`, "sync");
    app.querySelector("#close").onclick = () => showSettings();
    const busy = text => { app.querySelector(".bottom").innerHTML = `<span class="right status">${text}</span>`; };
    if (on) {
      app.querySelector("#off").onclick = () => { FikaStore.disconnect(); showSync("Frånkopplad. Allt finns kvar på den här enheten."); };
      app.querySelector("#now").onclick = () => { busy("Synkar…"); FikaStore.sync().then(() => showSync("Synkat.")).catch(() => showSync("Kunde inte nå GitHub. Allt finns kvar på den här enheten.")); };
    } else {
      app.querySelector("#save").onclick = () => {
        const t = app.querySelector("#token").value.trim();
        if (!t) return;
        busy("Kopplar…");
        FikaStore.connect(t).then(() => showSync("Klart. Framstegen ligger nu i din gist."))
          .catch(() => showSync("Nyckeln fungerade inte. Kontrollera att den har behörighet till gists."));
      };
    }
  }

  // ---- Start: load the content files, then home ----
  const get = f => fetch(`data/${f}.json?v=0.2.0`).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
  Promise.all([get("pieces"), get("expressions"), get("words")]).then(([p, e, w]) => {
    pieces = p;
    expressions = Object.fromEntries(e.map(x => [x.id, x]));
    words = w.sort((a, b) => a.source.rank - b.source.rank);
    wordsById = Object.fromEntries(words.map(x => [x.id, x]));
    showHome();
    // Pull from the gist in the background; refresh home if it is showing.
    if (FikaStore.hasToken()) FikaStore.sync().then(() => { if (view === "home" || view === "level") showHome(); }).catch(() => {});
  }).catch(() => {
    render(`<h2 class="phrase">Fika kunde inte laddas</h2><p class="lead">Kontrollera nätet och försök igen.</p>`, "error");
  });
})();
