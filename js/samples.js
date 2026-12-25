// Sample users for the dev site: made-up progress to try the app with, so nobody has to fill it in by hand.
// Dev only. A sample is kept in its own localStorage record and never syncs, so the tester's own dev data
// and the live progress stay as they are. Opened by tapping the red "dev", or with /dev/?user=<id>.
//
// Each sample lists its tracks: level, days since the first day, days since the last one (1 = yesterday, 0 = today).
// The app plays those days through its own daily picks, so a sample always matches the current content.
(function () {
  const list = [
    { id: "new", en: ["New", "First visit: the about pages, then the level question"],
      sv: ["Ny", "Första besöket: om-sidorna, sedan frågan om nivå"], tracks: [] },
    { id: "beginner", en: ["Beginner", "A1, four days in, no street speak"],
      sv: ["Nybörjare", "A1, fyra dagar in, ingen slang"], tracks: [["A1", 4, 1]] },
    { id: "daily", en: ["Daily reader", "C1, 30 days in a row, a full notebook"],
      sv: ["Läser varje dag", "C1, 30 dagar i rad, full anteckningsbok"], tracks: [["C1", 30, 1]] },
    { id: "sunday", en: ["Sunday review", "C1, two weeks in, opened on a Sunday"],
      sv: ["Söndag", "C1, två veckor in, öppnad en söndag"], tracks: [["C1", 14, 1]], sunday: true },
    { id: "lapsed", en: ["Back after a break", "B1, three weeks of reading, then five days off"],
      sv: ["Tillbaka efter paus", "B1, tre veckors läsning, sedan fem dagars uppehåll"], tracks: [["B1", 26, 6]] },
    { id: "levels", en: ["Two levels", "A2 for ten days, now B2, today already done"],
      sv: ["Två nivåer", "A2 i tio dagar, nu B2, dagens redan klart"], tracks: [["A2", 24, 15], ["B2", 11, 0]] },
    { id: "quizzes", en: ["Quizzes in every state", "C1, four weeks in; the quizzes open as they do live"],
      sv: ["Quiz i alla lägen", "C1, fyra veckor in; quizen öppnas som på riktigt"], tracks: [["C1", 30, 1]],
      done: ["w1.0", "w1.1", "w1.2", "w2.0", "w2.1", "t3.0", "w4.0", "w4.1"], left: ["w2.2", "t3.1"], live: true },
    { id: "late", en: ["Street speak came late", "C1, eight days in a row, street speak for the last five; quizzes as live"],
      sv: ["Slangen kom senare", "C1, åtta dagar i rad, slang de senaste fem; quizen som på riktigt"], tracks: [["C1", 7, 0]], streetSince: 4, live: true },
    { id: "finished", en: ["Has read it all", "C1, 110 days in a row, no new words left"],
      sv: ["Har läst allt", "C1, 110 dagar i rad, inga nya ord kvar"], tracks: [["C1", 110, 1]] },
  ];

  // playDay(track, day, street) fills in one finished day on a track, with street speak or without; the app passes it in.
  // live: quizzes open by the same rules as on the live site. streetSince: days ago that street speak began.
  function build(sample, today, addDays, playDay) {
    const tracks = {};
    for (const [level, first, last] of sample.tracks) {
      const track = tracks[level] = { level, days: [], done: {}, notebook: [], read: {}, words: {}, quizzes: {} };
      for (let ago = first; ago >= last; ago--) playDay(track, addDays(today, -ago), ago <= (sample.streetSince ?? Infinity));
      delete track.level;
      const at = new Date().toISOString();
      for (const slot of sample.done || []) track.quizzes[slot] = { at, done: addDays(today, -1) };
      for (const slot of sample.left || []) track.quizzes[slot] = { at, round: 0, step: 4, asked: [0, 1, 2, 3], missed: [1] };
    }
    const current = sample.tracks[sample.tracks.length - 1];
    return { level: current ? current[0] : null, levelAt: "", resetAt: "", tracks };
  }

  window.FikaSamples = { list, find: id => list.find(s => s.id === id), build };
})();
