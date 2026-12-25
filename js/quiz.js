// Quizzes (0.17): one after every week, one after every third week on everything so far, and one on the whole course.
// Each has three difficulties: look, guess, use. A difficulty opens when every question in the one below holds.
// Every question is something to try: a wrong tap answers with a nudge, never with "wrong". There are no points.
// What was missed comes back asked another way ("again") until it holds (chosen 2026-12-22).
// On Sundays the week's quiz takes the place of the gap review; its first difficulty keeps the day in the chain.
// Questions live in data/quizzes.json. Kinds: pick (tap one), swap (change a phrase and watch what it says),
// explain (say it out loud, then compare), invent (build your own, nothing is wrong).
//
// Place in progress.quizzes["w1.0"] (unit, difficulty 0-2): { at, round, step, asked, missed, done }
//   round 0 asks every question; later rounds ask only those missed in the round before (asked).
(function () {
  const WEEKS = 13, DAYS_A_WEEK = 7;   // six days of reading, and Sunday, which is the quiz
  // w1, w2, w3, t3 (weeks 1 to 3 together), w4 ... w13, course
  const UNITS = [];
  for (let w = 1; w <= WEEKS; w++) {
    UNITS.push({ id: "w" + w, week: w, after: w });
    if (w % 3 === 0) UNITS.push({ id: "t" + w, together: w, after: w });
  }
  UNITS.push({ id: "course", after: WEEKS });

  window.FikaQuiz = function ({ app, render, t, speak, today, shuffle, home }) {
    let quizzes = [];
    const isSunday = new Date(today + "T12:00:00Z").getUTCDay() === 0;
    const written = (level, unit) => quizzes.find(q => q.level === level && q.unit === unit.id);
    const key = (unit, d) => `${unit.id}.${d}`;
    const place = (progress, unit, d) => progress.quizzes[key(unit, d)] || {};
    const name = unit => unit.week ? t("quizWeek", unit.week) : unit.together ? t("quizTogether", unit.together) : t("quizCourse");
    // Weeks are counted in finished days, as on home; street speak that started later holds nothing back (0.24).
    // Every finished day counts, so a quiz that has opened stays open if the chain breaks.
    // A Sunday counts from the morning, or the first week's quiz would miss the Sunday that ends it.
    const daysDone = ({ days }) => days.length + (isSunday && !days.includes(today) ? 1 : 0);
    const weeksDone = progress => Math.floor(daysDone(progress) / DAYS_A_WEEK);
    // The dev site opens every written quiz without waiting for its weeks, except for sample users that follow the live rules.
    const asLive = !FikaStore.devSite || !!(FikaSamples.find(FikaStore.sample) || {}).live;
    const reached = (progress, unit) => weeksDone(progress) >= unit.after || 
      !!progress.quizzes[key(unit, 0)] || !!(!asLive && written(progress.level, unit));
    // The questions to ask, by number. One that turns on a phrase or word not met yet ("needs") is left out.
    function met(progress, questions) {
      const known = new Set([...progress.notebook.map(n => n.id), ...Object.values(progress.words).flat()]);
      const all = questions.map((_, i) => i), ready = all.filter(i => !asLive || (questions[i].needs || []).every(id => known.has(id)));
      return ready.length ? ready : all;
    }
    const isOpen = (progress, unit, d) => !!written(progress.level, unit) && reached(progress, unit) && (d === 0 || !!place(progress, unit, d - 1).done);
    // all: every question answered right, however many tries it took. some: been through once, with questions still to come back.
    const stateOf = ({ done, round, step, asked }, ok) => done ? "all" : round || (asked && step >= asked.length) ? "some" : ok ? "open" : "locked";
    const exists = level => quizzes.some(q => q.level === level);
    const waiting = progress => UNITS.some(u => [0, 1, 2].some(d => isOpen(progress, u, d) && !place(progress, u, d).done));

    // Sunday: the latest finished week whose first difficulty isn't done, or the one done today.
    // Null when there is none (no quizzes at this level, or a first week still going): then the gap review runs.
    function sunday(progress) {
      const weeks = UNITS.filter(u => u.week && written(progress.level, u) && weeksDone(progress) >= u.after).reverse();
      const unit = weeks.find(u => place(progress, u, 0).sunday === today) || weeks.find(u => !place(progress, u, 0).done);
      return unit ? { unit, name: name(unit), done: place(progress, unit, 0).sunday === today, start: () => open(unit, 0, true) } : null;
    }

    // The list, laid out as in Bora: a line per week with its three quizzes at the end, folded three weeks at a time.
    const PARTS = [[1, 3], [4, 6], [7, 9], [10, WEEKS]];
    let latest = null;   // the quiz opened last, so its part is unfolded on the way back
    function menu() {
      const progress = FikaStore.load();
      const row = unit => {
        const quiz = written(progress.level, unit), here = quiz && reached(progress, unit);
        const wait = !quiz ? t("quizSoon") : unit.after === weeksDone(progress) + 1 ? t("quizLeft", unit.after * DAYS_A_WEEK - daysDone(progress)) : t("quizAfter", unit.after);
        const label = `<span class="name"><span${unit.week ? ` lang="sv"` : ""}>${unit.week ? quiz ? quiz.name : "" : t(unit.together ? "quizSoFar" : "quizCourse")}</span>${here ? "" : `<small>${wait}</small>`}</span>`;
        const steps = t("difficulties").map((step, d) => {
          const ok = isOpen(progress, unit, d), state = stateOf(place(progress, unit, d), ok);
          return `<button data-unit="${unit.id}" data-d="${d}" class="${state}" aria-label="${name(unit)}, ${step}: ${t("quizStates")[state]}"${ok ? "" : " disabled"}><i>${d + 1}</i></button>`;
        }).join("");
        return `<li class="${here ? "here" : ""}"><span class="n">${unit.week || ""}</span>${label}<span class="steps">${steps}</span></li>`;
      };
      const inPart = ([from, to]) => UNITS.filter(u => u.id !== "course" && u.after >= from && u.after <= to);
      const count = units => t("quizCount", units.reduce((sum, u) => sum + [0, 1, 2].filter(d => place(progress, u, d).done).length, 0), units.length * 3);
      const unfolded = PARTS.find(p => inPart(p).includes(latest)) || [...PARTS].reverse().find(p => weeksDone(progress) >= p[0]) || PARTS[0];
      render(`
        <header class="top"><span>${t("quizzes")}</span><button id="close">${t("close")}</button></header>
        <div class="quiz-list">${PARTS.map(part => `<details${part === unfolded ? " open" : ""}><summary><span>${t("quizWeeks", ...part)}</span><span class="n">${count(inPart(part))}</span></summary><ul>${inPart(part).map(row).join("")}</ul></details>`).join("")}
          <ul class="final">${row(UNITS[UNITS.length - 1])}</ul></div>
        <ul class="quiz-key">${Object.entries(t("quizStates")).map(([state, label]) => `<li class="${state}"><i aria-hidden="true">${state === "locked" ? 1 : ""}</i>${label}</li>`).join("")}</ul>
        <p class="quiz-note">${t("quizNote")}</p>
        <div class="grow"></div>`, "quizzes");
      app.querySelector("#close").onclick = home;
      app.querySelectorAll("[data-unit]").forEach(b => b.addEventListener("click", () => open(UNITS.find(u => u.id === b.dataset.unit), +b.dataset.d)));
    }

    function open(unit, d, onSunday) {
      const progress = FikaStore.load(), quiz = written(progress.level, unit), slot = key(unit, d);
      if (!quiz) return menu();
      latest = unit;
      const questions = quiz.difficulties[d];
      const { round = 0, step = 0, asked = met(progress, questions), missed = [] } = place(progress, unit, d);
      const at = { round, step, asked, missed: [...missed] };
      const save = done => FikaStore.update(p => {
        const before = p.quizzes[slot] || {}, kept = before.sunday ? { sunday: before.sunday } : {};
        p.quizzes[slot] = Object.assign({ at: new Date().toISOString() }, kept, done ? {} : at, done || before.done ? { done: before.done || today } : {},
          done && onSunday ? { sunday: today } : {});
      });
      const miss = () => { const i = at.asked[at.step]; if (!at.missed.includes(i)) { at.missed.push(i); save(); } };
      // Goes to the next question, or closes the round.
      const next = () => { at.step++; save(); at.step < at.asked.length ? ask() : roundEnd(); };
      const header = () => `<header class="top"><button id="home">Fika</button><span>${at.round ? t("anotherLook") : `${name(unit)} · ${t("difficulties")[d]}`}</span></header>`;
      const toMenu = () => { app.querySelector("#home").onclick = onSunday ? home : menu; };

      function ask() {
        const i = at.asked[at.step], first = questions[i];
        const q = at.round % 2 && first.again ? first.again : first;
        const options = q.kind === "pick" ? shuffle(q.options, today + at.round + q.ask) : q.options;
        const listed = xs => `<ul class="choices quiz-choices">${xs.map((x, k) => `<li><button data-pick="${k}">${x.text || x}</button></li>`).join("")}</ul>`;
        const tray = xs => `<div class="tray">${xs.map((x, k) => `<button data-pick="${k}" aria-pressed="false">${x.text || x}</button>`).join("")}</div>`;
        const body = {
          pick: () => listed(options),
          swap: () => `<p class="quiz-sentence">${q.sentence.replace("___", `<span class="swapped"></span>`)}</p><p class="reads" aria-live="polite"></p>${tray(q.options)}`,
          explain: () => "",
          invent: () => `<p class="invented" aria-live="polite">&nbsp;</p>${q.slots.map(tray).join("")}`,
        }[q.kind]();
        render(`${header()}
          <div class="quiz-ticks" role="img" aria-label="${t("questionN", at.step + 1, at.asked.length)}">${at.asked.map((_, k) => `<i class="${k <= at.step ? "on" : ""}"></i>`).join("")}</div>
          <div class="quiz" lang="sv"><p class="quiz-ask">${q.ask}</p>${body}<div class="quiz-say" aria-live="polite"></div></div>
          <div class="grow"></div>
          <nav class="bottom"><button class="right" id="next" hidden></button></nav>`, "quiz");
        toMenu();
        const $ = s => app.querySelector(s), $$ = s => [...app.querySelectorAll(s)];
        const say = text => { $(".quiz-say").innerHTML = `<p>${text}</p>`; };
        const button = (label, act) => { const b = $("#next"); b.hidden = false; b.innerHTML = `${label} &nbsp;→`; b.onclick = act; };

        if (q.kind === "pick") $$("[data-pick]").forEach((b, k) => b.onclick = () => {
          const li = b.parentNode, list = $(".quiz-choices");
          if (list.classList.contains("done") || li.classList.contains("out")) return;
          say(options[k].note || q.text);
          if (options[k].note) { li.classList.add("out"); return miss(); }
          li.classList.add("right");
          list.classList.add("done");
          button(t("next"), next);
        });

        // Every phrase can be tried, also after the one asked for is found.
        if (q.kind === "swap") {
          const put = k => {
            $(".swapped").textContent = q.options[k].text;
            $(".reads").textContent = q.options[k].reads;
            $$("[data-pick]").forEach((b, j) => b.setAttribute("aria-pressed", j === k));
          };
          put(q.start);
          $$("[data-pick]").forEach((b, k) => b.onclick = () => { put(k); if (k === q.target) { say(q.text); button(t("next"), next); } });
        }

        if (q.kind === "explain") button(t("saidIt"), () => {
          say(q.text);
          $(".quiz-say").insertAdjacentHTML("beforeend", `<div class="judge">${listed([t("thatsWhatISaid"), t("notQuite")])}</div>`);
          $("#next").hidden = true;
          const [yes, no] = $$("[data-pick]");
          yes.onclick = next;
          no.onclick = () => { miss(); next(); };
        });

        if (q.kind === "invent") {
          const made = q.slots.map(() => "");
          $$(".tray").forEach((row, r) => row.querySelectorAll("button").forEach(b => b.onclick = () => {
            made[r] = b.textContent;
            row.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
            $(".invented").textContent = made.filter(Boolean).join(" ");
            $(".quiz-say").innerHTML = "";
            if (made.every(Boolean)) button(t("thatsIt"), () => { say(q.text); speak(made.join(" ")); button(t("next"), next); });
          }));
        }
      }

      // The end of a round: name what comes back, or, when everything holds, say what opens next.
      function roundEnd() {
        const back = at.missed;
        if (back.length) {
          render(`${header()}
            <div class="quiz-end"><h2>${t("lookAgain", back.length)}</h2><p>${t("lookAgainLead", back.length)}</p>
              <ul lang="sv">${back.map(i => `<li>${questions[i].topic}</li>`).join("")}</ul></div>
            <div class="grow"></div>
            <nav class="bottom"><button id="later">${t("later")}</button><button class="right" id="next">${t("carryOn")} &nbsp;→</button></nav>`, "quiz-end");
          app.querySelector("#later").onclick = onSunday ? home : menu;
          app.querySelector("#next").onclick = () => { Object.assign(at, { round: at.round + 1, step: 0, asked: [...back].sort((a, b) => a - b), missed: [] }); save(); ask(); };
          return toMenu();
        }
        save(true);
        if (onSunday) for (const kind of ["fras", "ord"]) FikaStore.finish(today, kind, []);
        if (window.FikaStats) FikaStats.event("quiz-klar");
        const more = d < 2, label = t("difficulties")[d + 1];
        const text = [onSunday ? t("sundayDone") : "", more ? t("nextDifficulty", label) : t("unitDone", name(unit))].filter(Boolean).join(" ");
        render(`${header()}
          <div class="quiz-end"><h2>${t("allHold")}</h2><p>${text}</p></div>
          <div class="grow"></div>
          <nav class="bottom"><button id="leave">${t("close")}</button><button class="right" id="next">${more ? `${label} &nbsp;→` : t("allQuizzes")}</button></nav>`, "quiz-end");
        app.querySelector("#leave").onclick = onSunday ? home : menu;
        app.querySelector("#next").onclick = () => more ? open(unit, d + 1) : menu();
        toMenu();
      }
      at.step < at.asked.length ? ask() : roundEnd();
    }

    return { load: list => { quizzes = list; }, exists, waiting, menu, sunday };
  };
})();
