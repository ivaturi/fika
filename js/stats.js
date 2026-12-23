// Fika: anonymous visit counts with GoatCounter (https://www.goatcounter.com).
// Counts only which screen was opened and when a Fras or Ord session is finished.
// Never sends learning content, notebook entries, words, levels or anything typed.
// Nothing is counted when the browser asks not to be tracked (Do Not Track or Global Privacy Control),
// on the dev site or with ?d=, on localhost, or until SITE below is set.
(function () {
  const SITE = "ivaturi";  // GoatCounter site code: ivaturi.goatcounter.com

  // One path per screen. The path is all GoatCounter sees: no ids, no text, no query string.
  const PATHS = {
    level: "/niva",
    home: "/hem",
    piece: "/fras",
    expr: "/fras/uttryck",
    "recall-fras": "/fras/veckans",
    word: "/ord",
    "recall-ord": "/ord/veckans",
    noword: "/ord/slut",
    notebook: "/anteckningsbok",
    note: "/anteckningsbok/post",
    settings: "/installningar",
    versions: "/installningar/versioner",
    sync: "/installningar/synk",
    sources: "/installningar/kallor",
    reset: "/installningar/borja-om",
    quizzes: "/quiz",
    quiz: "/quiz/fraga",
    "quiz-end": "/quiz/slut",
    error: "/fel",
  };
  const EVENTS = ["fras-klar", "ord-klar", "veckans-fras-klar", "veckans-ord-klar", "quiz-klar"];

  const optedOut = navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.globalPrivacyControl === true;
  // The dev site (/dev/) and visits with ?d= are never counted.
  const testing = /\/dev\//.test(location.pathname) || new URLSearchParams(location.search).has("d");
  const on = !!SITE && !optedOut && !testing;
  const queue = [];
  let last = null, first = true;

  function send(vars) {
    if (!on) return;
    if (window.goatcounter && window.goatcounter.count) window.goatcounter.count(vars);
    else queue.push(vars);
  }

  if (on) {
    // no_onload: Fika is one page, so it counts its own screens instead of the page load.
    window.goatcounter = { no_onload: true };
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://gc.zgo.at/count.js";
    s.dataset.goatcounter = `https://${SITE}.goatcounter.com/count`;
    s.onload = () => { while (queue.length) window.goatcounter.count(queue.shift()); };
    document.head.appendChild(s);
  }

  window.FikaStats = {
    enabled: on,
    optedOut: !!SITE && optedOut,
    // A screen counts once each time it is entered, not again for item 2 of 3 on the same screen.
    screen(name) {
      if (name === last) return;
      last = name;
      const path = PATHS[name];
      // Only the first screen keeps the page's referrer (where the visit came from); later screens have none.
      if (path) send({ path, title: "Fika", referrer: first ? undefined : "" });
      first = false;
    },
    event(name) {
      if (EVENTS.includes(name)) send({ path: name, title: name, event: true });
    },
  };
})();
