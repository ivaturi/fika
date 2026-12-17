(function () {
  const app = document.getElementById("app");
  const pieces = window.FIKA_PIECES;

  // ---- Dates (the device's local day; ?d=YYYY-MM-DD overrides for testing) ----
  const override = new URLSearchParams(location.search).get("d");
  function isoDay(date) {
    return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  }
  const today = override || isoDay(new Date());
  const asDate = iso => new Date(iso + "T12:00:00Z");
  const addDays = (iso, n) => { const d = asDate(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const dayNumber = iso => Math.round(asDate(iso).getTime() / 86400000);

  function headerDate(iso) {
    const d = asDate(iso);
    const wd = new Intl.DateTimeFormat("sv-SE", { weekday: "short", timeZone: "UTC" }).format(d).replace(".", "");
    const mo = new Intl.DateTimeFormat("sv-SE", { month: "short", timeZone: "UTC" }).format(d).replace(".", "");
    return `${wd} ${d.getUTCDate()} ${mo}`;
  }
  const monthName = iso => new Intl.DateTimeFormat("sv-SE", { month: "long", timeZone: "UTC" }).format(asDate(iso));

  // Today's piece: the one already read today, else the first unread, else cycle by date.
  function pickPiece(progress) {
    const byId = id => pieces.find(p => p.id === id);
    if (byId(progress.read[today])) return byId(progress.read[today]);
    const seen = new Set(Object.values(progress.read));
    return pieces.find(p => !seen.has(p.id)) || pieces[((dayNumber(today) % pieces.length) + pieces.length) % pieces.length];
  }
  let piece = pickPiece(FikaStore.load());
  const isSunday = asDate(today).getUTCDay() === 0;
  const allExpressions = Object.fromEntries(pieces.flatMap(p => p.expressions.map(e => [e.id, e])));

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
  const plain = html => html.replace(/\[\[\d\|([^\]]+)\]\]/g, "$1").replace(/<[^>]+>/g, "");

  // ---- Rendering ----
  let view = null;
  function render(html, name) {
    view = name;
    if (canSpeak) speechSynthesis.cancel();
    app.innerHTML = `<div class="fade" style="display:contents">${html}</div>`;
    window.scrollTo(0, 0);
  }
  const marked = text => text.replace(/\[\[(\d)\|([^\]]+)\]\]/g, (_, i, t) => `<span class="mark" data-expr="${i}" role="button" tabindex="0">${t}</span>`);

  function showPiece() {
    render(`
      <header class="top ruled"><span>${headerDate(today)}</span><span>${piece.minutes} min</span></header>
      <p class="kicker">${piece.topic}</p>
      <h1>${piece.title}</h1>
      <div class="body">${piece.body.map(p => `<p>${marked(p)}</p>`).join("")}</div>
      <div class="grow"></div>
      <nav class="bottom">
        ${canSpeak ? `<button id="listen">▷&nbsp; Lyssna</button>` : ""}
        <button class="right" id="next">Gå på djupet &nbsp;→</button>
      </nav>`, "piece");
    app.querySelectorAll(".mark").forEach(m => m.addEventListener("click", () => showExpression(+m.dataset.expr)));
    if (canSpeak) app.querySelector("#listen").onclick = () => speak(piece.title + ". " + piece.body.map(plain).join(" "));
    app.querySelector("#next").onclick = () => showExpression(0);
  }

  // index: position in today's piece; review: opened from the notebook
  function showExpression(index, review) {
    const e = review || piece.expressions[index];
    const total = piece.expressions.length;
    render(`
      <header class="top"><span>${review ? "Anteckningsbok" : `Uttryck ${index + 1} / ${total}`}</span>
        ${canSpeak ? `<button class="play" id="play" aria-label="Lyssna">▷</button>` : ""}</header>
      <h2 class="phrase">${e.phrase}</h2>
      <p class="register">${e.register}</p>
      <div class="quiz">
        <p class="question">${e.question}</p>
        ${e.choices.map((c, i) => `<button class="choice${i === e.answer ? " right" : ""}" data-i="${i}"><span>${c}</span></button>`).join("")}
        <p class="note">${e.note}</p>
      </div>
      <div class="grow"></div>
      <nav class="bottom"><button class="right" id="next">${review ? "Tillbaka" : "Nästa"} &nbsp;→</button></nav>`, "expr");
    const quiz = app.querySelector(".quiz");
    quiz.querySelectorAll(".choice").forEach(b => b.addEventListener("click", () => {
      if (quiz.classList.contains("answered")) return;
      b.classList.add("picked");
      quiz.classList.add("answered");
    }));
    if (canSpeak) app.querySelector("#play").onclick = () => speak(e.phrase);
    app.querySelector("#next").onclick = () => {
      if (review) return showChain(FikaStore.load());
      if (index + 1 < total) return showExpression(index + 1);
      FikaStore.update(p => { p.read[today] = piece.id; });
      showChain(FikaStore.finishDay(today, piece.expressions.map(x => x.id)));
    };
  }

  function chainLength(days) {
    const set = new Set(days);
    let d = set.has(today) ? today : addDays(today, -1);
    let n = 0;
    while (set.has(d)) { n++; d = addDays(d, -1); }
    return n;
  }

  function showChain(progress) {
    const set = new Set(progress.days);
    // Two rows: last week and this week, Monday first.
    const dow = (asDate(today).getUTCDay() + 6) % 7;
    const monday = addDays(today, -dow - 7);
    const dots = Array.from({ length: 14 }, (_, i) => {
      const d = addDays(monday, i);
      const cls = ["dot", set.has(d) && "done", d === today && "today", d > today && "future"].filter(Boolean).join(" ");
      return `<span class="${cls}" title="${d}"></span>`;
    }).join("");
    const n = chainLength(progress.days);
    const notes = [...progress.notebook].reverse().filter(x => allExpressions[x.id]);
    render(`
      <header class="top"><span>${monthName(today)}</span><span>Tack</span></header>
      <p class="count">${n}</p>
      <p class="count-label">${n === 1 ? "dag i rad" : "dagar i rad"}</p>
      <div class="dots">${dots}</div>
      <p class="section">Anteckningsbok</p>
      <ul class="notebook">${notes.map(x => `<li><button data-id="${x.id}"><span>${allExpressions[x.id].phrase.replace(" något", "")}</span>${x.date === today ? `<span class="new">NY</span>` : ""}</button></li>`).join("")}</ul>
      <p class="sync-link"><button id="sync">Synk: ${FikaStore.hasToken() ? "på" : "av"}</button></p>
      <div class="grow"></div>
      <nav class="bottom"><button id="again">${isSunday ? "Gör om" : "Läs igen"}</button><span class="right">Vi ses i morgon</span></nav>`, "chain");
    app.querySelectorAll(".notebook button").forEach(b => b.addEventListener("click", () => showExpression(0, allExpressions[b.dataset.id])));
    app.querySelector("#again").onclick = start;
    app.querySelector("#sync").onclick = () => showSync();
  }

  // ---- Sunday recall (issue #6) ----
  // Gap sentences for expressions gathered since the previous Sunday, topped up with older ones; at most 6.
  function recallItems(progress) {
    const since = addDays(today, -7);
    const gathered = [...progress.notebook].reverse().filter(n => allExpressions[n.id] && n.date < today);
    const week = gathered.filter(n => n.date > since);
    const older = gathered.filter(n => n.date <= since);
    return [...week, ...older].slice(0, Math.max(week.length, 4)).slice(0, 6).map(n => allExpressions[n.id]);
  }

  function showRecall(items, index) {
    const e = items[index];
    const r = e.recall;
    const [before, after] = r.sentence.split("___");
    render(`
      <header class="top ruled"><span>Söndag · ${index + 1} / ${items.length}</span><span>${headerDate(today)}</span></header>
      <p class="kicker">Veckans uttryck</p>
      <p class="gap-sentence">${before}<span class="gap">&nbsp;</span>${after}</p>
      <div class="quiz">
        ${r.choices.map((c, i) => `<button class="choice${i === r.answer ? " right" : ""}" data-i="${i}"><span>${c}</span></button>`).join("")}
        <p class="note">${e.phrase} · ${e.register.toLowerCase()}</p>
      </div>
      <div class="grow"></div>
      <nav class="bottom"><button class="right" id="next">Nästa &nbsp;→</button></nav>`, "recall");
    const quiz = app.querySelector(".quiz");
    quiz.querySelectorAll(".choice").forEach(b => b.addEventListener("click", () => {
      if (quiz.classList.contains("answered")) return;
      b.classList.add("picked");
      quiz.classList.add("answered");
      const gap = app.querySelector(".gap");
      gap.textContent = r.choices[r.answer];
      gap.classList.add("filled");
    }));
    app.querySelector("#next").onclick = () => {
      if (index + 1 < items.length) return showRecall(items, index + 1);
      showChain(FikaStore.finishDay(today, []));
    };
  }

  // ---- Sync settings (issue #8) ----
  function showSync(message) {
    const on = FikaStore.hasToken();
    render(`
      <header class="top"><span>Synk</span><button id="close">Stäng</button></header>
      <h2 class="phrase">${on ? "Synkas med din gist" : "Spara i en privat gist"}</h2>
      <div class="body small">
        ${on
          ? `<p>Kedjan och anteckningsboken sparas i en privat gist på ditt GitHub-konto och hämtas på varje enhet där du har kopplat in samma nyckel.</p>`
          : `<p>Skapa en <em>fine-grained</em> nyckel på GitHub med endast behörigheten <em>Gists: read and write</em>, och klistra in den här. Den sparas bara på den här enheten.</p>
             <p><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Skapa nyckel på GitHub</a></p>
             <input id="token" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" aria-label="GitHub-nyckel">`}
        ${message ? `<p class="status">${message}</p>` : ""}
      </div>
      <div class="grow"></div>
      <nav class="bottom">${on ? `<button id="off">Koppla från</button><button class="right" id="now">Synka nu</button>` : `<button class="right" id="save">Spara &nbsp;→</button>`}</nav>`, "sync");
    app.querySelector("#close").onclick = () => showChain(FikaStore.load());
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

  // ---- Start ----
  function start() {
    const progress = FikaStore.load();
    piece = pickPiece(progress);
    if (isSunday) {
      const items = recallItems(progress);
      if (items.length) return showRecall(items, 0);
    }
    showPiece();
  }
  const progress = FikaStore.load();
  if (progress.days.includes(today)) showChain(progress); else start();

  // Pull from the gist in the background; refresh the chain if it is showing.
  if (FikaStore.hasToken()) {
    FikaStore.sync().then(p => {
      if (view === "chain") showChain(p);
      else if (view === "piece" && p.days.includes(today)) showChain(p);
    }).catch(() => {});
  }
})();
