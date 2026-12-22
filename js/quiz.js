// Quizzes (0.16): one every third week and a final exam, each harder than the one before.
// Every question is something to try: a wrong tap answers with a nudge, never with "wrong". There is no score.
// What was missed comes back asked another way ("again") until it holds, and that opens the next quiz (chosen 2026-12-22).
// Questions live in data/quizzes.json. Kinds: pick (tap one), swap (change a phrase and watch what it says),
// explain (say it out loud, then compare), invent (build your own, nothing is wrong).
//
// Place in progress.quizzes[number]: { at, round, step, asked, missed, done }
//   round 0 asks every question; later rounds ask only those missed in the round before (asked).
(function () {
  const COURSE = [
    { weeks: [1, 3], after: 3 }, { weeks: [4, 6], after: 6 }, { weeks: [7, 9], after: 9 }, { weeks: [10, 12], after: 12 },
    { weeks: null, after: 13 },   // the final exam: one question from every week
  ];
  const DAYS_A_WEEK = 6;   // Sundays are the weekly review, so a week is six pieces

  window.FikaQuiz = function ({ app, render, t, speak, today, shuffle, home }) {
    let quizzes = [];
    const written = (level, n) => quizzes.find(q => q.level === level && q.number === n);
    const place = (progress, n) => progress.quizzes[n] || {};
    const weeksRead = progress => Object.keys(progress.read).filter(d => !d.startsWith("s:")).length / DAYS_A_WEEK;

    // What a quiz waits for; "" when it is open. The dev site doesn't wait for the weeks.
    function waits(progress, n) {
      const { after } = COURSE[n - 1], quiz = written(progress.level, n);
      if (!(FikaStore.devSite && quiz) && weeksRead(progress) < after) return t("quizAfter", after);
      if (n > 1 && !place(progress, n - 1).done) return t("quizFirst", n - 1);
      return quiz ? "" : t("quizSoon");
    }
    const exists = level => quizzes.some(q => q.level === level);
    const waiting = progress => COURSE.some((_, i) => !waits(progress, i + 1) && !place(progress, i + 1).done);

    function menu() {
      const progress = FikaStore.load();
      render(`
        <header class="top"><span>${t("quizzes")}</span><button id="close">${t("close")}</button></header>
        <ul class="quiz-list">${COURSE.map(({ weeks }, i) => {
          const n = i + 1, wait = waits(progress, n), { done, round, step } = place(progress, n);
          const state = done ? t("quizDone") : wait || (step || round ? t("carryOn") : t("quizOpen"));
          return `<li><button data-quiz="${n}" class="${done ? "past" : wait ? "" : "now"}"${wait && !done ? " disabled" : ""}>
            <span><span class="quiz-name">${t("quizNames")[i]}</span><small>${weeks ? t("quizWeeks", ...weeks) : t("quizAllWeeks")}</small></span>
            <em>${state}</em></button></li>`;
        }).join("")}</ul>
        <div class="grow"></div>`, "quizzes");
      app.querySelector("#close").onclick = home;
      app.querySelectorAll("[data-quiz]").forEach(b => b.addEventListener("click", () => open(+b.dataset.quiz)));
    }

    function open(n) {
      const progress = FikaStore.load(), quiz = written(progress.level, n);
      if (!quiz) return menu();
      const all = quiz.questions.map((_, i) => i);
      const { round = 0, step = 0, asked = all, missed = [] } = place(progress, n);
      const at = { round, step, asked, missed: [...missed] };
      const save = done => FikaStore.update(p => {
        const before = p.quizzes[n] || {};
        p.quizzes[n] = Object.assign({ at: new Date().toISOString() }, done ? {} : at, done || before.done ? { done: before.done || today } : {});
      });
      const miss = () => { const i = at.asked[at.step]; if (!at.missed.includes(i)) { at.missed.push(i); save(); } };
      // Goes to the next question, or closes the round.
      const next = () => { at.step++; save(); at.step < at.asked.length ? ask() : roundEnd(); };
      const header = () => `<header class="top"><button id="home">Fika</button><span>${at.round ? t("anotherLook") : t("quizNames")[n - 1]}</span></header>`;
      const toMenu = () => { app.querySelector("#home").onclick = menu; };

      function ask() {
        const i = at.asked[at.step], first = quiz.questions[i];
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
              <ul lang="sv">${back.map(i => `<li>${quiz.questions[i].topic}</li>`).join("")}</ul></div>
            <div class="grow"></div>
            <nav class="bottom"><button id="later">${t("later")}</button><button class="right" id="next">${t("carryOn")} &nbsp;→</button></nav>`, "quiz-end");
          app.querySelector("#later").onclick = menu;
          app.querySelector("#next").onclick = () => { Object.assign(at, { round: at.round + 1, step: 0, asked: [...back].sort((a, b) => a - b), missed: [] }); save(); ask(); };
          return toMenu();
        }
        save(true);
        if (window.FikaStats) FikaStats.event("quiz-klar");
        const after = FikaStore.load(), last = n === COURSE.length, wait = !last && waits(after, n + 1), name = t("quizNames")[n];
        render(`${header()}
          <div class="quiz-end"><h2>${t("allHold")}</h2><p>${last ? t("examHolds") : t("nextQuiz", name, wait)}</p></div>
          <div class="grow"></div>
          <nav class="bottom"><button id="list">${t("allQuizzes")}</button><button class="right" id="next">${last || wait ? t("close") : `${t("nextOne")} &nbsp;→`}</button></nav>`, "quiz-end");
        app.querySelector("#list").onclick = menu;
        app.querySelector("#next").onclick = () => last || wait ? home() : open(n + 1);
        toMenu();
      }
      at.step < at.asked.length ? ask() : roundEnd();
    }

    return { load: list => { quizzes = list; }, exists, waiting, menu };
  };
})();
