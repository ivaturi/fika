(function () {
  const app = document.getElementById("app");
  const t = (...a) => FikaI18n.t(...a);
  let pieces = [], expressions = {}, words = [], wordsById = {}, versions = [];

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
    const wd = new Intl.DateTimeFormat(t("locale"), { weekday: "short", timeZone: "UTC" }).format(d).replace(".", "");
    const mo = new Intl.DateTimeFormat(t("locale"), { month: "short", timeZone: "UTC" }).format(d).replace(".", "");
    return `${wd} ${d.getUTCDate()} ${mo}`;
  }

  // Stable pseudo-random order, so a screen looks the same if reopened.
  function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
  const stableShuffle = (list, seed) => [...list].sort((a, b) => hash(seed + JSON.stringify(a)) - hash(seed + JSON.stringify(b)));

  const LEVEL_CODES = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const levels = () => LEVEL_CODES.map(l => [l, t("levels")[l]]);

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
  let view = null, screenListeners = null;
  function render(html, name) {
    view = name;
    if (screenListeners) screenListeners.abort();   // listeners on #app last only one screen
    screenListeners = new AbortController();
    if (window.FikaStats) FikaStats.screen(name);
    if (canSpeak) speechSynthesis.cancel();
    app.innerHTML = `<div class="fade" style="display:contents">${html}</div>`;
    // Dev data: a small vermilion word before the header on every screen, so dev is never mistaken for live.
    const head = FikaStore.test && app.querySelector(".top > :first-child");
    if (head) {
      const user = FikaStore.sample && FikaSamples.find(FikaStore.sample);
      head.insertAdjacentHTML("afterbegin", `<span class="test-mark"${FikaStore.devSite ? ` role="button" tabindex="0" aria-label="${t("samples")}"` : ""}>${t("testMark")}${user ? ` ${user[FikaI18n.lang][0]}` : ""}</span><span class="test-sep">·</span>`);
      // On the dev site the word opens the sample users. It can sit inside a header button, so the tap stops here.
      const mark = head.querySelector(".test-mark");
      const open = ev => { ev.stopPropagation(); ev.preventDefault(); showSamples(); };
      if (FikaStore.devSite) {
        mark.addEventListener("click", open);
        mark.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") open(ev); });
      }
    }
    window.scrollTo(0, 0);
  }
  const playButton = () => canSpeak ? `<button class="play" id="play" aria-label="${t("listen")}">▷</button>` : "";

  // Think, then reveal (chosen 2026-12-17): no choices. The learner recalls the answer, then taps
  // Visa (or the prompt) to see it. The English sits faint under the Swedish (chosen 2026-12-17).
  // The English is a footnote just above the bottom nav (chosen 2026-12-17), shown with the reveal.
  const english = (en, shown) => en ? `<p class="en${shown ? " shown" : ""}" lang="en"><span class="en-word">${en.word}</span> · <span class="en-def">${en.definition}</span></p>` : "";
  function reveal(prompt, answer, shown) {
    return `<div class="reveal${shown ? " shown" : ""}" id="reveal" role="button" tabindex="0" aria-live="polite">
        <span class="prompt">${prompt}<br>${t("thenTap")}</span>
        <span class="meaning">${answer}</span>
      </div>`;
  }
  const revealNav = (label, shown) => `<nav class="bottom reveal-nav${shown ? " shown" : ""}"><button class="centre" id="show">${t("show")}</button><button class="right" id="next">${label} &nbsp;→</button></nav>`;
  function bindReveal(onShow) {
    const box = app.querySelector("#reveal"), nav = app.querySelector(".reveal-nav");
    const show = () => {
      if (box.classList.contains("shown")) return;
      box.classList.add("shown"); nav.classList.add("shown");
      app.querySelectorAll(".en").forEach(x => x.classList.add("shown"));
      if (onShow) onShow();
    };
    // Tap anywhere to reveal (chosen 2026-12-17), except on a real button or link.
    app.addEventListener("click", ev => { if (!ev.target.closest("button, a")) show(); }, { signal: screenListeners.signal });
    box.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); show(); } });
    app.querySelector("#show").onclick = show;
  }

  // ---- Today's content ----
  // Piece: the one already read today, else the first unread, else cycle by date.
  // Pieces come in three bands: A1–A2, B1–B2 and C1–C2 each read their own (band = the letter).
  const band = level => (level || "C1")[0];
  function bandPieces(progress) {
    const list = pieces.filter(p => !p.street && band(p.level) === band(progress.level));
    return list.length ? list : pieces.filter(p => !p.street && band(p.level) === "C");
  }
  // Street speak (0.12): from B1 up, each task runs its formal part first, then a street part.
  // Street content is one unlevelled track. In progress it is keyed "s:" + date in read and words.
  const STREET_FROM = ["B1", "B2", "C1", "C2"];
  const streetOn = progress => STREET_FROM.includes(progress.level) && pieces.some(p => p.street);
  const S = iso => "s:" + iso;
  const streetTag = x => x && x.street ? `<p class="street-tag">${t("streetSpeak")}</p>` : "";
  // The day is today, except when a sample user's past days are played through.
  function pickStreetPiece(progress, day = today) {
    const list = pieces.filter(p => p.street);
    const byId = id => list.find(p => p.id === id);
    if (byId(progress.read[S(day)])) return byId(progress.read[S(day)]);
    const seen = new Set(Object.values(progress.read));
    return list.find(p => !seen.has(p.id)) || list[((dayNumber(day) % list.length) + list.length) % list.length];
  }
  function pickPiece(progress, day = today) {
    const list = bandPieces(progress);
    const byId = id => list.find(p => p.id === id);
    if (byId(progress.read[day])) return byId(progress.read[day]);
    const seen = new Set(Object.values(progress.read));
    return list.find(p => !seen.has(p.id)) || list[((dayNumber(day) % list.length) + list.length) % list.length];
  }
  // Words: today's three if already given, else the next three unseen at the learner's level, in Kelly order.
  function pickWords(progress, day = today) {
    if (progress.words[day]) return progress.words[day].map(id => wordsById[id]).filter(Boolean);
    const seen = new Set(Object.values(progress.words).flat());
    const formal = words.filter(w => !w.street && w.level === progress.level && !seen.has(w.id)).slice(0, 3);
    const street = streetOn(progress) ? words.filter(w => w.street && !seen.has(w.id)).slice(0, 2) : [];
    return formal.length ? [...formal, ...street] : [];
  }
  // Weekly review: what was gathered in the six days before today.
  function weekItems(progress, kind) {
    const since = addDays(today, -7);
    const recent = progress.notebook.filter(n => n.date > since && n.date < today);
    if (kind === "fras") return recent.map(n => expressions[n.id]).filter(Boolean).slice(-8);
    const ws = recent.map(n => wordsById[n.id]).filter(Boolean);
    return stableShuffle(ws, today).slice(0, 8);
  }
  const doneToday = (progress, kind) => !!(progress.done[today] && progress.done[today][kind]);

  // ---- Quizzes: every third week, then a final exam (see js/quiz.js) ----
  const quiz = FikaQuiz({ app, render, t, speak, today, shuffle: stableShuffle, home: showHome, streetOn });

  // ---- First launch: level ----
  function showLevelPicker() {
    render(`
      <header class="top ruled"><span>Fika</span><span>${headerDate(today)}</span></header>
      <h2 class="phrase">${t("levelQuestion")}</h2>
      <p class="lead">${t("levelLead")}</p>
      <ul class="rows levels">${levels().map(([l, name]) => `<li><button data-level="${l}"><span class="lv">${l}</span><span>${name}</span></button></li>`).join("")}</ul>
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

  const SUN = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M19.2 12.0L21.6 12.0M17.1 17.1L18.8 18.8M12.0 19.2L12.0 21.6M6.9 17.1L5.2 18.8M4.8 12.0L2.4 12.0M6.9 6.9L5.2 5.2M12.0 4.8L12.0 2.4M17.1 6.9L18.8 5.2"/></svg>`;
  function showHome() {
    const progress = FikaStore.load();
    if (!progress.level) return aboutSeen() ? showLevelPicker() : showAbout(0, true);
    const piece = pickPiece(progress);
    const fras = isSunday && weekItems(progress, "fras").length ? t("weekFras") : piece.title;
    const todays = pickWords(progress);
    const ord = isSunday && weekItems(progress, "ord").length ? t("weekOrd")
      : todays.length ? t("newWords", todays.length, progress.level)
      : t("noMoreWords", progress.level);
    const street = streetOn(progress);
    const desc = {
      fras: isSunday && weekItems(progress, "fras").length ? t("descWeekFras") : t("descFras", street),
      ord: isSunday && weekItems(progress, "ord").length ? t("descWeekOrd") : t("descOrd", street && todays.length > 3)
    };
    const row = (kind, name, sub) => {
      const done = doneToday(progress, kind);
      return `<button class="home-task${done ? " done" : ""}" data-kind="${kind}" aria-label="${name}: ${sub}${done ? t("doneSuffix") : ""}">${name}<span class="home-desc">${desc[kind]}</span></button>`;
    };
    const n = chainLength(progress.days);
    // Sunday (0.17, option A chosen 2026-12-22): the week's quiz takes the place of the gap review.
    const sundayQuiz = isSunday && quiz.sunday(progress);
    if (sundayQuiz) desc.quiz = t("descQuiz", sundayQuiz.name);
    const quizRow = () => `<button class="home-task${sundayQuiz.done ? " done" : ""}" data-kind="quiz" aria-label="${t("quiz")}: ${sundayQuiz.name}${sundayQuiz.done ? t("doneSuffix") : ""}">${t("quiz")}<span class="home-desc">${desc.quiz}</span></button>`;
    // 0.12 home (chosen 2026-12-19): "fika" beside a smaller tagline, centred; the tasks, their warm lines and
    // the chain sentence share the left edge of that line.
    render(`
      <header class="top"><span>${headerDate(today)}</span><span class="head-right"><button id="about">${t("about")}</button><button id="mode" role="switch" aria-checked="${FikaTheme.dark()}" aria-label="${t("darkMode")}">${SUN}</button></span></header>
      <div class="home-col">
        <p class="tagline"><span class="app-name">Fika</span>${t("tagline")}</p>
        <div class="home-tasks">${sundayQuiz ? quizRow() : row("fras", t("fras"), fras) + row("ord", t("ord"), ord)}</div>
        <p class="chain-line">${t("chain", n)}</p>
      </div>
      <nav class="bottom quiet"><button id="notebook">${t("notebook")}</button>${quiz.exists(progress.level) ? `<button id="quizzes"${quiz.waiting(progress) ? ` class="ready"` : ""}>${t("quizzes")}</button>` : ""}<button class="right" id="settings">${t("settings")}</button></nav>`, "home");
    app.querySelectorAll(".home-task").forEach(b => b.addEventListener("click", () => b.dataset.kind === "quiz" ? sundayQuiz.start() : b.dataset.kind === "fras" ? startFras() : startOrd()));
    app.querySelector("#notebook").onclick = () => showNotebook();
    app.querySelector("#settings").onclick = () => showSettings();
    app.querySelector("#about").onclick = () => showAbout(0);
    app.querySelector("#mode").onclick = FikaTheme.toggle;
    if (app.querySelector("#quizzes")) app.querySelector("#quizzes").onclick = quiz.menu;
  }

  // ---- About (0.14, option A chosen 2026-12-21): four short pages, one idea each ----
  // Opened from "about" in the home header, and once by itself on a device's first visit, before the level picker.
  const ABOUT_SEEN = FikaStore.sample ? "fika.dev.sample.about.seen" : "fika.about.seen";
  const aboutSeen = () => { try { return !!localStorage.getItem(ABOUT_SEEN); } catch (e) { return true; } };
  function showAbout(i, firstRun) {
    const pages = t("aboutPages"), [title, paras] = pages[i], last = i === pages.length - 1;
    const leave = () => { try { localStorage.setItem(ABOUT_SEEN, "1"); } catch (e) {} showHome(); };
    render(`
      <header class="top ruled"><span>${t("aboutTitle")}</span><button id="close">${t("close")}</button></header>
      <div class="about-ticks" aria-hidden="true">${pages.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div>
      <h1 class="about-title">${title}</h1>
      <div class="body about-body">${paras.map(p => `<p>${p}</p>`).join("")}</div>
      <div class="grow"></div>
      <nav class="bottom"><button id="back"${i ? "" : " hidden"}>${t("back")}</button><button class="right" id="next">${last ? (firstRun ? t("start") : t("close")) : t("next")}</button></nav>`, "about");
    app.querySelector("#close").onclick = leave;
    app.querySelector("#back").onclick = () => showAbout(i - 1, firstRun);
    app.querySelector("#next").onclick = () => last ? leave() : showAbout(i + 1, firstRun);
  }

  // ---- Notebook: an A–Ö list, like a phone's contact list (chosen 2026-12-17) ----
  // One plain list, no letter headings. Idioms in ink, words in grey. The letter rail on the right jumps to a letter; drag along it to scrub.
  const ALPHABET = "abcdefghijklmnopqrstuvwxyzåäö".split("");
  const collator = new Intl.Collator("sv", { sensitivity: "base" });
  // The filter row stays at the bottom, in reach of the thumb. It resets to all when the notebook is opened from home.
  let notebookScroll = 0, notebookFilter = "all";
  function showNotebook(keepScroll) {
    const progress = FikaStore.load();
    if (!keepScroll) notebookFilter = "all";
    const everything = progress.notebook.map(x => {
      const e = expressions[x.id], w = wordsById[x.id];
      if (!e && !w) return null;
      return { id: x.id, idiom: !!e, street: !!(e || w).street, text: e ? e.text.replace(" något", "") : w.text };
    }).filter(Boolean).sort((a, b) => collator.compare(a.text, b.text));
    const entries = everything.filter(x => notebookFilter === "all" || x.idiom === (notebookFilter === "fras"));
    const groups = new Map();
    for (const x of entries) {
      const first = x.text[0].toLowerCase();
      const letter = ALPHABET.includes(first) ? first : "#";
      if (!groups.has(letter)) groups.set(letter, []);
      groups.get(letter).push(x);
    }
    const sections = [...groups].map(([letter, xs]) => `
      <section class="index-group" id="letter-${letter}">
        <ul class="index-list">${xs.map(x => `<li><button class="${x.idiom ? "idiom" : "ord"}" data-id="${x.id}">${x.text}${x.street ? ` <span class="street-mark" lang="en">${t("streetSpeak")}</span>` : ""}</button></li>`).join("")}</ul>
      </section>`).join("");
    const rail = entries.length ? `<nav class="rail" aria-label="${t("letters")}">${ALPHABET.map(l =>
      `<span data-letter="${l}" class="${groups.has(l) ? "" : "off"}">${l}</span>`).join("")}</nav>` : "";
    render(`
      <header class="top"><span>${t("notebook")}</span><button id="close">${t("close")}</button></header>
      ${entries.length ? `<div class="index" lang="sv">${sections}</div>` : `<p class="empty">${t("nothingYet")}</p>`}
      ${rail}
      <div class="grow"></div>
      ${everything.length ? `<nav class="filter" aria-label="${t("filter")}">${[["all", t("all")], ["fras", t("fras")], ["ord", t("ord")]].map(([key, label]) =>
        `<button data-filter="${key}" aria-pressed="${key === notebookFilter}"><span>${label}</span></button>`).join("")}</nav>` : ""}`, "notebook");
    if (keepScroll) window.scrollTo(0, notebookScroll);
    app.querySelector("#close").onclick = showHome;
    app.querySelectorAll(".index-list button").forEach(b => b.addEventListener("click", () => {
      notebookScroll = window.scrollY;
      const id = b.dataset.id;
      if (expressions[id]) showExpression(null, 0, expressions[id]); else showWord([wordsById[id]], 0, true);
    }));
    app.querySelectorAll(".filter button").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.filter === notebookFilter) return;
      notebookFilter = b.dataset.filter;
      notebookScroll = 0;
      showNotebook(true);
      app.firstElementChild.classList.remove("fade");   // only the list changes, so no fade
    }));
    const railEl = app.querySelector(".rail");
    if (railEl) {
      // Like a phone's contact list: the letter is worked out from the finger's height on the rail, so
      // the whole strip is a target. Only a change of letter scrolls, instantly, with a light tick where supported.
      let current = null;
      const letterAt = y => {
        const spans = railEl.children;
        const top = spans[0].getBoundingClientRect().top, bottom = spans[spans.length - 1].getBoundingClientRect().bottom;
        const i = Math.floor((y - top) / (bottom - top) * ALPHABET.length);
        return ALPHABET[Math.max(0, Math.min(ALPHABET.length - 1, i))];
      };
      const jump = y => {
        const letter = letterAt(y);
        if (letter === current) return;
        current = letter;
        railEl.querySelectorAll(".active").forEach(x => x.classList.remove("active"));
        railEl.querySelector(`[data-letter="${letter}"]`).classList.add("active");
        if (navigator.vibrate) navigator.vibrate(5);
        for (let j = ALPHABET.indexOf(letter); j >= 0; j--) {
          const sec = document.getElementById("letter-" + ALPHABET[j]);
          if (sec) { sec.scrollIntoView({ block: "start", behavior: "instant" }); return; }
        }
        window.scrollTo(0, 0);
      };
      const release = () => { current = null; railEl.classList.remove("touching"); railEl.querySelectorAll(".active").forEach(x => x.classList.remove("active")); };
      railEl.addEventListener("pointerdown", ev => { railEl.setPointerCapture(ev.pointerId); railEl.classList.add("touching"); jump(ev.clientY); });
      railEl.addEventListener("pointermove", ev => { if (railEl.classList.contains("touching")) jump(ev.clientY); });
      railEl.addEventListener("pointerup", release);
      railEl.addEventListener("pointercancel", release);
    }
  }

  // ---- Fras: the daily piece and its idioms ----
  function startFras() {
    const progress = FikaStore.load();
    if (isSunday) {
      const items = weekItems(progress, "fras");
      if (items.length) return showRecall(items, 0);
    }
    if (!doneToday(progress, "fras") && progress.read[today] && streetOn(progress)) return showPiece(pickStreetPiece(progress));
    showPiece(pickPiece(progress));
  }

  function showPiece(piece) {
    const marked = text => text.replace(MARK, (_, id, t) => `<span class="mark" data-expr="${id}" role="button" tabindex="0">${t}</span>`);
    render(`
      <header class="top ruled"><button id="home">Fika</button><span>${piece.minutes} min</span></header>
      <p class="kicker" lang="sv">${piece.street ? `<span lang="en">${t("streetSpeak")}</span> · ` : ""}${piece.topic}</p>
      <h1 lang="sv">${piece.title}</h1>
      <div class="body" lang="sv">${piece.body.map(p => `<p>${marked(p)}</p>`).join("")}</div>
      <div class="grow"></div>
      <nav class="bottom">
        ${canSpeak ? `<button id="listen">▷&nbsp; ${t("listen")}</button>` : ""}
        <button class="right" id="next">${t("goDeeper")} &nbsp;→</button>
      </nav>`, "piece");
    app.querySelectorAll(".mark").forEach(m => m.addEventListener("click", () => showExpression(piece, piece.expressions.indexOf(m.dataset.expr))));
    if (canSpeak) app.querySelector("#listen").onclick = () => speak(piece.title + ". " + piece.body.map(plain).join(" "));
    app.querySelector("#next").onclick = () => showExpression(piece, 0);
    app.querySelector("#home").onclick = showHome;
  }

  // The sentence in its piece that holds an expression, with the expression marked; "" if none.
  function contextFor(e) {
    const piece = pieces.find(p => p.expressions.includes(e.id));
    if (!piece) return "";
    const sentences = piece.body.join(" ").match(/[^.!?]+[.!?]+/g) || piece.body;
    const s = sentences.find(x => x.includes(`[[${e.id}|`) && x.includes("]]"));
    return s ? s.trim().replace(MARK, (_, id, t) => id === e.id ? `<span class="mark plain">${t}</span>` : t) : "";
  }

  // piece + index: in today's piece; review: opened from the notebook
  function showExpression(piece, index, review) {
    const e = review || expressions[piece.expressions[index]];
    const total = review ? 1 : piece.expressions.length;
    const context = contextFor(e);
    const src = e.source && e.source.name === "Wiktionary" ? ` <a class="src" href="${e.source.url}" target="_blank" rel="noopener">Wiktionary</a>` : "";
    render(`
      <header class="top"><span>${review ? t("notebook") : t("expressionN", index + 1, total)}</span>${playButton()}</header>
      <div class="card" lang="sv">
        ${streetTag(e)}
        <h2 class="word long">${e.text}</h2>
        <p class="register">${e.register || ""}</p>
        ${context ? `<p class="example centred">${context}</p>` : ""}
        <div class="grow"></div>
        ${reveal(t("meaningPrompt"), `${e.meaning}${e.note ? `<span class="sv-note">${e.note}</span>` : ""}`, !!review)}
        ${src ? `<p class="src-line">${src}</p>` : ""}
        <div class="grow"></div>
        ${english(e.english, !!review)}
      </div>
      ${revealNav(review ? t("back") : t("next"), !!review)}`, review ? "note" : "expr");
    const srcLine = app.querySelector(".src-line");
    bindReveal(() => srcLine && srcLine.classList.add("shown"));
    if (review && srcLine) srcLine.classList.add("shown");
    if (canSpeak) app.querySelector("#play").onclick = () => speak(e.text);
    app.querySelector("#next").onclick = () => {
      if (review) return showNotebook(true);
      if (index + 1 < total) return showExpression(piece, index + 1);
      if (!piece.street && streetOn(FikaStore.load())) {
        // Formal part done: note its idioms, then go on to the street piece. The task is done after that.
        FikaStore.update(p => {
          p.read[today] = piece.id;
          for (const id of piece.expressions) if (!p.notebook.some(n => n.id === id)) p.notebook.push({ id, date: today });
        });
        return showPiece(pickStreetPiece(FikaStore.load()));
      }
      FikaStore.update(p => { p.read[piece.street ? S(today) : today] = piece.id; });
      FikaStore.finish(today, "fras", piece.expressions);
      if (window.FikaStats) FikaStats.event("fras-klar");
      showHome();
    };
  }

  // Sunday: a gap sentence for each idiom of the week, from its piece, joined with the sentence
  // before it (the one after, for a piece's first sentence) so there is context to go on.
  // Multiple choice (chosen 2026-12-20, option C): two choices, try until right.
  function recallFor(e) {
    const piece = pieces.find(p => p.expressions.includes(e.id));
    const sentences = (piece.body.join(" ").match(/[^.!?]+[.!?]+/g) || piece.body).map(x => x.trim());
    const i = sentences.findIndex(x => x.includes(`[[${e.id}|`));
    const plainText = x => x ? x.replace(MARK, (_, id, t) => t) : "";
    let fill = "";
    const sentence = sentences[i].replace(MARK, (_, id, t) => id === e.id ? (fill = t, "___") : t);
    return i > 0 ? { sentence, fill, ctxBefore: plainText(sentences[i - 1]) }
                 : { sentence, fill, ctxAfter: plainText(sentences[i + 1]) };
  }

  // The wrong choice, of the same kind (register, part of speech): first from the rest of the week,
  // then from everything at that level; only then any kind. Stable per day, so going back shows the same choices.
  function distractors(item, week, pool, same) {
    const ok = x => x.id !== item.id && x.text !== item.text;
    const tiers = [week.filter(same), pool.filter(same), week, pool];
    const out = [];
    for (const tier of tiers) for (const x of stableShuffle(tier.filter(ok), today + item.id))
      if (out.length < 1 && !out.some(o => o.text === x.text)) out.push(x);
    return out.map(x => x.text);
  }

  // The gap shows the form used in the sentence; the choices show the dictionary form.
  function gapScreen({ name, label, index, total, sentence, fill, ctxBefore, ctxAfter, choices, right, answer, en, onNext }) {
    const [before, after] = sentence.split("___");
    const pre = ctxBefore ? ctxBefore + " " : "", post = ctxAfter ? " " + ctxAfter : "";
    const order = stableShuffle(choices, today + sentence);
    render(`
      <header class="top"><span>${label} · ${index + 1} / ${total}</span><span>${headerDate(today)}</span></header>
      <div class="card" lang="sv">
        <p class="gap-sentence">${pre}${before}<span class="gap">&nbsp;</span>${after}${post}</p>
        <div class="grow"></div>
        <p class="choose">${t("whichFits")}</p>
        <ul class="choices pair">${order.map(c => `<li><button data-choice="${encodeURIComponent(c)}">${c}</button></li>`).join("")}</ul>
        <p class="choice-meaning">${answer}</p>
        <div class="grow"></div>
        ${english(en)}
      </div>
      <nav class="bottom reveal-nav"><button class="right" id="next">${t("next")} &nbsp;→</button></nav>`, name);
    const list = app.querySelector(".choices");
    list.querySelectorAll("button").forEach(b => b.onclick = () => {
      if (list.classList.contains("done") || b.parentNode.classList.contains("out")) return;
      if (decodeURIComponent(b.dataset.choice) !== right) return b.parentNode.classList.add("out");
      b.parentNode.classList.add("right");
      list.classList.add("done");
      const gap = app.querySelector(".gap");
      gap.textContent = fill;
      gap.classList.add("filled");
      app.querySelectorAll(".choose, .choice-meaning, .en, .reveal-nav").forEach(x => x.classList.add("shown"));
    });
    app.querySelector("#next").onclick = onNext;
  }

  function showRecall(items, index) {
    const e = items[index];
    const r = recallFor(e);
    const pool = Object.values(expressions).filter(x => x.street || x.level === e.level);
    const choices = [e.text, ...distractors(e, items, pool, x => !!x.street === !!e.street)];
    gapScreen({
      name: "recall-fras", label: t("weekFras"), index, total: items.length, ...r, choices,
      right: e.text,
      answer: e.meaning, en: e.english,
      onNext: () => {
        if (index + 1 < items.length) return showRecall(items, index + 1);
        FikaStore.finish(today, "fras", []);
        if (window.FikaStats) FikaStats.event("veckans-fras-klar");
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
      <h2 class="phrase">${t("noWordsTitle", level)}</h2>
      <p class="lead">${t("noWordsLead")}</p>
      <div class="grow"></div>
      <nav class="bottom"><button class="right" id="settings">${t("settings")} &nbsp;→</button></nav>`, "noword");
    app.querySelector("#home").onclick = showHome;
    app.querySelector("#settings").onclick = () => showSettings();
  }

  function showWord(list, index, review) {
    const w = list[index];
    const example = w.example.replace(WORD_MARK, `<span class="mark plain">$1</span>`);
    const meta = [w.marker, w.pos].filter(Boolean).join(" · ");
    render(`
      <header class="top"><span>${review ? t("notebook") : t("wordN", index + 1, list.length)}</span>${playButton()}</header>
      <div class="card" lang="sv">
        ${streetTag(w)}
        <h2 class="word">${w.text}</h2>
        <p class="register">${meta}</p>
        <p class="example centred">${example}</p>
        <div class="grow"></div>
        ${reveal(t("meaningPrompt"), w.meaning, review)}
        <div class="grow"></div>
        ${english(w.english, review)}
      </div>
      ${revealNav(review ? t("back") : t("next"), review)}`, review ? "note" : "word");
    bindReveal();
    if (canSpeak) app.querySelector("#play").onclick = () => speak(`${w.text}. ${plain(w.example)}`);
    app.querySelector("#next").onclick = () => {
      if (review) return showNotebook(true);
      if (index + 1 < list.length) return showWord(list, index + 1);
      FikaStore.finish(today, "ord", list.map(x => x.id));
      if (window.FikaStats) FikaStats.event("ord-klar");
      showHome();
    };
  }

  function showWordRecall(items, index) {
    const w = items[index];
    let fill = "";
    const sentence = w.example.replace(WORD_MARK, (_, t) => (fill = t, "___"));
    const pool = words.filter(x => x.street ? !!w.street : x.level === w.level);
    const choices = [w.text, ...distractors(w, items, pool, x => x.pos === w.pos && !!x.street === !!w.street)];
    gapScreen({
      name: "recall-ord", label: t("weekOrd"), index, total: items.length, sentence, fill, choices,
      right: w.text, answer: w.meaning, en: w.english,
      onNext: () => {
        if (index + 1 < items.length) return showWordRecall(items, index + 1);
        FikaStore.finish(today, "ord", []);
        if (window.FikaStats) FikaStats.event("veckans-ord-klar");
        showHome();
      }
    });
  }

  // Quiet note on anonymous counting (GoatCounter, chosen 2026-12-17). Shown only when counting is set up.
  function statsNote() {
    const S = window.FikaStats, gc = `<a href="https://www.goatcounter.com" target="_blank" rel="noopener">GoatCounter</a>`;
    if (S && S.enabled) return `<p class="s-print">${t("statsOn", gc)}</p>`;
    if (S && S.optedOut) return `<p class="s-print">${t("statsOff")}</p>`;
    return "";
  }

  // ---- Settings, laid out as in every app: theme, sync and launchpad; language and level; version and sources. The look is /settings.css, on the launchpad's site. ----
  // A choice: the one in use is bold, and says so.
  const choice = (attrs, on, inside, after = "") => `<button ${attrs} role="radio" aria-checked="${on}"><span>${inside.replace("</b>", `</b> <em>${t("inUse")}</em>`)}</span>${after}</button>`;
  // Theme: the launchpad's, or one of Fika's own (js/theme.js). Hidden where the themes can't be loaded.
  function themeRows() {
    if (!FikaTheme.available) return "";
    const row = (id, name, note) => choice(`class="s-row s-${id}" data-theme-pick="${id}"`, (id || null) === FikaTheme.own(), `<b>${name}</b><small>${note}</small>`, id && `<i aria-hidden="true"></i>`);
    const face = (id, name, note) => choice(`class="s-row s-${id}" data-font-pick="${id}"`, (id || null) === FikaTheme.ownFont(), `<b>${name}</b><small>${note}</small>`);
    return `<p class="s-label">${t("theme")}</p>
      <div role="radiogroup" aria-label="${t("theme")}">${row("", t("sameAsLaunchpad"), t("sameNote"))}${FikaTheme.THEMES.map(x => row(x, t("themes")[x], t("themeNotes")[x])).join("")}</div>
      <p class="s-label">${t("typeface")}</p>
      <div role="radiogroup" aria-label="${t("typeface")}">${face("", t("sameAsLaunchpad"), t("sameFaceNote"))}${FikaTheme.FONTS.map(x => face(x, x, t("faceNotes")[x])).join("")}</div>`;
  }
  function showSettings() {
    const progress = FikaStore.load(), tracks = FikaStore.tracks();
    const row = (id, text, note = "") => `<button class="s-row" id="${id}"><span>${text}</span><span class="s-note">${note} &nbsp;→</span></button>`;
    render(`<div class="settings">
      <header class="top"><span>${t("settings")}</span><button id="close">${t("close")}</button></header>
      ${themeRows()}
      <div class="s-group">${row("sync", t("githubSync"), FikaStore.hasToken() ? t("isConnected") : t("notConnected"))}
        <a class="s-row" href="/"><span>Launchpad</span><span class="s-note">${t("otherApps")} &nbsp;→</span></a></div>
      <p class="s-label">${t("language")}</p>
      <div class="s-side" role="radiogroup" aria-label="${t("language")}">${[["en", "English"], ["sv", "Svenska"]].map(([l, name]) =>
        `<button class="s-row" data-lang="${l}" lang="${l}" role="radio" aria-checked="${l === FikaI18n.lang}"><span><b>${name}</b></span></button>`).join("")}</div>
      <p class="s-label">${t("level")}</p>
      <div class="s-tight" role="radiogroup" aria-label="${t("level")}">${levels().map(([l, name]) => {
        const n = tracks[l] ? chainLength(tracks[l].days) : 0;
        return choice(`class="s-row" data-level="${l}"`, l === progress.level, `<b><span class="s-code">${l}</span>${name}</b>`, n ? `<span class="s-note">${n}</span>` : ""); }).join("")}</div>
      <p class="s-hint">${t("levelHint")}</p>
      ${row("reset", t("startOver"))}
      <div class="s-group">${versions.length ? row("versions", `Fika ${versions[0].number}`, t("history")) : ""}${row("sources", t("sources"))}</div></div>`, "settings");
    app.querySelector("#close").onclick = showHome;
    app.querySelector("#reset").onclick = showReset;
    app.querySelectorAll("[data-lang]").forEach(b => b.addEventListener("click", () => { FikaI18n.set(b.dataset.lang); showSettings(); }));
    app.querySelectorAll("[data-level]").forEach(b => b.addEventListener("click", () => { FikaStore.setLevel(b.dataset.level); showSettings(); }));
    app.querySelectorAll("[data-theme-pick], [data-font-pick]").forEach(b => b.addEventListener("click", () => {
      const y = window.scrollY, kind = "themePick" in b.dataset ? "theme" : "font", id = b.dataset[kind + "Pick"];
      if (kind === "theme") FikaTheme.pick(id || null); else FikaTheme.pickFont(id || null);
      showSettings();
      app.firstElementChild.classList.remove("fade");   // only the look changes, so no fade
      window.scrollTo(0, y);
      app.querySelector(`[data-${kind}-pick="${id}"]`).focus({ preventScroll: true });
    }));
    app.querySelector("#sync").onclick = () => FikaStore.sample ? showSamples() : showSync();   // sample users never sync
    if (versions.length) app.querySelector("#versions").onclick = showVersions;
    app.querySelector("#sources").onclick = showSources;
  }
  function showSources() {
    const link = url => text => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
    render(`<div class="settings">
      <header class="top"><span>${t("sources")}</span><button id="close">${t("close")}</button></header>
      <p class="s-print">${t("creditIdioms", link("https://en.wiktionary.org/wiki/Category:Swedish_idioms"))}</p>
      <p class="s-print">${t("creditStreet", link("https://en.wiktionary.org/wiki/Category:Swedish_terms_by_usage"))}</p>
      <p class="s-print">${t("creditWords", link("https://spraakbanken.gu.se/en/resources/kelly"))}</p>
      <p class="s-print">${t("creditOwn")}</p>
      ${statsNote()}</div>`, "sources");
    app.querySelector("#close").onclick = () => showSettings();
  }

  // ---- Börja om: wipe everything, confirmed with a swipe ----
  function showReset() {
    const started = Object.values(FikaStore.tracks()).filter(t => t.days.length || t.notebook.length).length;
    render(`
      <header class="top"><span>${t("resetTitle")}</span><button id="close">${t("close")}</button></header>
      <h2 class="phrase">${t("resetQuestion")}</h2>
      <p class="lead">${t("resetLead", started, FikaStore.hasToken())}</p>
      <div class="grow"></div>
      <div class="swipe" role="slider" tabindex="0" aria-label="${t("swipeLabel")}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <span class="swipe-text">${t("swipeText")}</span>
        <span class="swipe-fill"></span><span class="swipe-knob">→</span>
      </div>
      <nav class="bottom"><button id="cancel">${t("cancel")}</button></nav>`, "reset");
    app.querySelector("#close").onclick = app.querySelector("#cancel").onclick = () => showSettings();
    const track = app.querySelector(".swipe"), knob = track.querySelector(".swipe-knob"), fill = track.querySelector(".swipe-fill"), text = track.querySelector(".swipe-text");
    let x0 = null, done = false;
    const max = () => track.clientWidth - knob.offsetWidth;
    const set = (dx, animate) => {
      dx = Math.max(0, Math.min(max(), dx));
      track.classList.toggle("animate", !!animate);
      knob.style.transform = `translateX(${dx}px)`;
      fill.style.width = `${dx + knob.offsetWidth / 2}px`;
      track.setAttribute("aria-valuenow", Math.round(100 * dx / max()));
      text.style.opacity = Math.max(0, 1 - 2 * dx / max());
      return dx;
    };
    const confirm = () => {
      done = true;
      set(max(), true);
      text.textContent = t("deleting"); text.style.opacity = 1;
      FikaStore.reset().then(() => showHome());
    };
    track.addEventListener("pointerdown", e => { if (done) return; x0 = e.clientX; track.setPointerCapture(e.pointerId); });
    track.addEventListener("pointermove", e => { if (x0 !== null) set(e.clientX - x0); });
    const release = e => {
      if (x0 === null) return;
      const dx = set(e.clientX - x0); x0 = null;
      if (dx >= max() * 0.9) confirm(); else set(0, true);
    };
    track.addEventListener("pointerup", release);
    track.addEventListener("pointercancel", () => { x0 = null; set(0, true); });
    let kx = 0;
    track.addEventListener("keydown", e => {
      if (done) return;
      if (e.key === "ArrowRight") { kx = set(kx + max() / 5); if (kx >= max()) confirm(); }
      if (e.key === "ArrowLeft" || e.key === "Escape") kx = set(0, true);
    });
  }

  // ---- Versions: read straight from CHANGELOG.md, so the history is written once ----
  const escapeHtml = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = t => escapeHtml(t).replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "<em>$1</em>");
  function parseChangelog(md) {
    const list = [];
    let v = null, part = null;
    for (const line of md.split("\n")) {
      const head = line.match(/^## (\S+) · (.+?)(?: \((.+)\))?\s*$/);
      if (head) { v = { number: head[1], name: head[2], date: head[3] && /^\d{4}-\d\d-\d\d$/.test(head[3]) ? head[3] : "", parts: [] }; list.push(v); part = null; continue; }
      if (!v) continue;
      const label = line.match(/^\*\*(.+)\*\*\s*$/);
      if (label) { part = { label: label[1], items: [] }; v.parts.push(part); continue; }
      const item = line.match(/^- (.+)/);
      if (item && part) part.items.push(item[1]);
    }
    return list;
  }
  function shortDate(iso) {
    const d = asDate(iso);
    const mo = new Intl.DateTimeFormat(t("locale"), { month: "short", timeZone: "UTC" }).format(d).replace(".", "");
    return `${d.getUTCDate()} ${mo} ${d.getUTCFullYear()}`;
  }
  function showVersions() {
    render(`
      <header class="top"><span>${t("versions")}</span><button id="close">${t("close")}</button></header>
      <div class="versions">${versions.map(v => {
        const news = (v.parts[0] || { items: [] }).items;
        return `<section class="version">
          <h2><span class="v-number">${v.number}</span>${inline(v.name)}${v.date ? `<span class="v-date">${shortDate(v.date)}</span>` : ""}</h2>
          <ul>${news.map(i => `<li>${inline(i)}</li>`).join("")}</ul>
        </section>`; }).join("")}
      </div>`, "versions");
    app.querySelector("#close").onclick = () => showSettings();
  }

  function showSync(message) {
    const on = FikaStore.hasToken();
    render(`
      <header class="top"><span>${t("sync")}</span><button id="close">${t("close")}</button></header>
      <h2 class="phrase">${on ? t("syncedTitle") : t("syncTitle")}</h2>
      <div class="body small">
        ${on
          ? `<p>${t("syncOnText")}</p>`
          : `<p>${t("syncOffText")}</p>
             <p><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">${t("createToken")}</a></p>
             <input id="token" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" aria-label="${t("tokenLabel")}">`}
        ${message ? `<p class="status">${message}</p>` : ""}
      </div>
      <div class="grow"></div>
      <nav class="bottom">${on ? `<button id="off">${t("disconnect")}</button><button class="right" id="now">${t("syncNow")}</button>` : `<button class="right" id="save">${t("save")} &nbsp;→</button>`}</nav>`, "sync");
    app.querySelector("#close").onclick = () => showSettings();
    const busy = text => { app.querySelector(".bottom").innerHTML = `<span class="right status">${text}</span>`; };
    if (on) {
      app.querySelector("#off").onclick = () => { FikaStore.disconnect(); showSync(t("disconnected")); };
      app.querySelector("#now").onclick = () => { busy(t("syncing")); FikaStore.sync().then(() => showSync(t("synced"))).catch(() => showSync(t("unreachable"))); };
    } else {
      app.querySelector("#save").onclick = () => {
        const token = app.querySelector("#token").value.trim();
        if (!token) return;
        busy(t("connecting"));
        const connect = () => FikaStore.connect(token).then(() => showSync(t("connected")));
        const failed = e => showSync(t(e.status === 0 ? "unreachable" : "badToken"));
        // connect.js comes from the launchpad's site. Without it (running locally), or with dev data, the two are added together.
        const check = typeof Connect === "undefined" || FikaStore.test ? Promise.resolve() : Connect.check("fika", token);
        check.then(plan => plan ? showKeep(plan, connect, failed) : connect()).catch(failed);
      };
    }
  }

  // This device has something the gist doesn't: one of them stays.
  function showKeep(plan, connect, failed) {
    const row = (which, text, note) => `<li><button data-keep="${which}"><span>${text}<small>${note}</small></span><span class="right-note">→</span></button></li>`;
    render(`
      <header class="top"><span>${t("sync")}</span><button id="close">${t("close")}</button></header>
      <h2 class="phrase">${t("keepTitle")}</h2>
      <div class="body small"><p>${t("keepLead")}</p></div>
      <ul class="rows keep">${row("here", t("keepHere"), t("keepHereNote"))}${row("saved", t("keepSaved"), t("keepSavedNote"))}</ul>
      <div class="grow"></div>
      <nav class="bottom"></nav>`, "sync");
    app.querySelector("#close").onclick = () => showSettings();
    app.querySelectorAll("[data-keep]").forEach(b => b.onclick = () => {
      app.querySelectorAll("button").forEach(b => b.disabled = true);
      app.querySelector(".bottom").innerHTML = `<span class="right status">${t("connecting")}</span>`;
      plan.keep(b.dataset.keep).then(connect).catch(failed);
    });
  }

  // ---- Sample users: dev site only (see js/samples.js) ----
  // One finished day, with the same picks as the app makes. Sundays are the weekly review and add nothing new.
  function playDay(track, day) {
    const gather = ids => { for (const id of ids) if (!track.notebook.some(n => n.id === id)) track.notebook.push({ id, date: day }); };
    if (asDate(day).getUTCDay() !== 0 || !track.notebook.length) {
      const piece = pickPiece(track, day);
      track.read[day] = piece.id;
      gather(piece.expressions);
      if (streetOn(track)) {
        const street = pickStreetPiece(track, day);
        track.read[S(day)] = street.id;
        gather(street.expressions);
      }
      const ws = pickWords(track, day).map(w => w.id);
      if (ws.length) { track.words[day] = ws; gather(ws); }
    }
    track.done[day] = { fras: true, ord: true };
    track.days.push(day);
  }
  // Loads a sample fresh, or (null) the tester's own dev data, and reloads the page on it.
  function chooseSample(id) {
    const sample = id && FikaSamples.find(id);
    let day = isoDay(new Date()), query = "";
    if (sample && sample.sunday) {
      while (asDate(day).getUTCDay() !== 0) day = addDays(day, 1);
      query = "?d=" + day;
    }
    FikaStore.useSample(sample ? id : null, sample && FikaSamples.build(sample, day, addDays, playDay));
    const seen = "fika.dev.sample.about.seen";
    if (sample && sample.tracks.length) localStorage.setItem(seen, "1"); else localStorage.removeItem(seen);
    location.replace(location.pathname + query);
  }
  function showSamples() {
    const row = (id, [name, text]) => `<li><button data-user="${id}" class="${id === (FikaStore.sample || "") ? "current" : ""}"><span>${name}<span class="sample-text">${text}</span></span></button></li>`;
    render(`
      <header class="top"><span>${t("samples")}</span><button id="close">${t("close")}</button></header>
      <p class="hint">${t("samplesLead")}</p>
      <ul class="rows compact samples">${row("", [t("ownData"), t("ownDataText")])}${FikaSamples.list.map(s => row(s.id, s[FikaI18n.lang])).join("")}</ul>
      <div class="grow"></div>`, "samples");
    app.querySelector("#close").onclick = showHome;
    app.querySelectorAll("[data-user]").forEach(b => b.addEventListener("click", () => chooseSample(b.dataset.user || null)));
  }

  // ---- Start: load the content files, then home ----
  const get = f => fetch(`data/${f}.json?v=0.20.0`).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
  Promise.all([get("pieces"), get("expressions"), get("words"), get("quizzes")]).then(([p, e, w, q]) => {
    quiz.load(q);
    pieces = p;
    expressions = Object.fromEntries(e.map(x => [x.id, x]));
    words = w.sort((a, b) => a.source.rank - b.source.rank);
    wordsById = Object.fromEntries(words.map(x => [x.id, x]));
    const user = new URLSearchParams(location.search).get("user");
    if (FikaStore.devSite && user && FikaSamples.find(user)) return chooseSample(user);
    showHome();
    fetch("CHANGELOG.md?v=0.20.0").then(r => r.ok ? r.text() : "").then(md => { versions = parseChangelog(md); }).catch(() => {});
    // Pull from the gist in the background; refresh home if it is showing.
    if (FikaStore.hasToken()) FikaStore.sync().then(() => { if (view === "home" || view === "level") showHome(); }).catch(() => {});
  }).catch(() => {
    render(`<h2 class="phrase">${t("loadFailed")}</h2><p class="lead">${t("loadFailedLead")}</p>`, "error");
  });
})();
