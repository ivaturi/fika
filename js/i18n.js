// Interface language: English or Swedish (chosen 2026-12-17). Only the app's own words change;
// the learning content (pieces, idioms, words, meanings) is always Swedish.
// The choice is kept per device, outside the progress record: not per level, not in the gist, and kept on reset.
// Default: English. A device that already had Fika before 0.10 keeps Swedish, so nothing shifts under the learner.
(function () {
  const KEY = "fika.lang";
  const LANGS = ["en", "sv"];

  const STR = {
    en: {
      tagline: "A little Swedish with your coffee",
      fras: "Phrases", ord: "Words",
      weekFras: "Weekly phrases", weekOrd: "Weekly words",
      newWords: (n, level) => n === 3 ? `Three new words · ${level}` : `${n} new ${n === 1 ? "word" : "words"} · ${level}`,
      noMoreWords: level => `No more ${level} words yet`,
      doneSuffix: ", done",
      days: n => n === 1 ? "day in a row" : "days in a row",
      descFras: street => street ? "A short read with your coffee, then how people really say it" : "A short read with your coffee, and the idioms in it",
      descOrd: street => street ? "Three words for your level, and two from the street" : "Three words for your level",
      descWeekFras: "This week's phrases, once more",
      descWeekOrd: "This week's words, once more",
      chain: n => n === 0 ? "Your first day starts with a cup" : n === 1 ? "One day so far, one cup at a time" : `${n} days in a row, one cup at a time`,
      about: "About", aboutTitle: "About fika", start: "Start",
      aboutPages: [
        ["fika", ["A few minutes of Swedish a day, over coffee. Not a course and not a test: a short read, the way people really say things, and a notebook that fills itself.", "You choose a level once, and can change it any time in Settings."]],
        ["phrases", ["A short piece about the news, society or tech, at your level. Two idioms are underlined.", "Tap one to see it up close: hear it, think what it means, then see how it's used and in which register.", "From B1 a short street piece follows, with two idioms the way people really talk."]],
        ["words", ["Three words at your level, each in a sentence. Think what it means, then tap to see the meaning, an example and the English.", "From B1, two words from the street follow."]],
        ["the week", ["Everything you meet is kept in the notebook, A to Ö.", "On Sundays your week comes back: a sentence with a gap and two choices. Pick the one that fits.", "At C1, every third week opens a quiz to think through.", "Do phrases and words, and the day becomes a link in the chain. It's the only count here: no points, no scores."]],
      ],
      notebook: "Notebook", settings: "Settings", close: "Close", back: "Back", next: "Next", show: "Show",
      listen: "Listen", goDeeper: "Go deeper",
      levelQuestion: "Which level would you like to read at?",
      levelLead: "The level decides which pieces and words you get each day. You can change it any time in Settings.",
      levels: { A1: "Beginner", A2: "Elementary", B1: "Intermediate", B2: "Upper intermediate", C1: "Advanced", C2: "Proficient" },
      letters: "Letters",
      all: "All", filter: "Show in the notebook",
      streetSpeak: "street speak",
      nothingYet: "Nothing yet.",
      expressionN: (i, n) => `Expression ${i} / ${n}`,
      wordN: (i, n) => `Word ${i} / ${n}`,
      meaningPrompt: "What does it mean? Think,",
      whichFits: "which one fits?",
      thenTap: "then tap anywhere to see.",
      noWordsTitle: level => `No more ${level} words for now`,
      noWordsLead: "More words at this level come in the next version. You can change level in Settings.",
      statsOn: gc => `Fika counts anonymous visits with ${gc}: which screens are opened, never what you read or save. No cookies.`,
      statsOff: "Your browser asks not to be tracked, so Fika counts no visits from here.",
      level: "Level",
      levelHint: "Each level has its own chain and notebook. Switch freely, nothing is lost.",
      language: "Language",
      sync: "Sync", gist: "Private gist on GitHub", on: "on", off: "off",
      version: "Version", history: "history",
      sources: "Sources",
      creditIdioms: link => `The idioms come from Wiktionary's list of ${link("Swedish idioms")} (CC BY-SA 4.0).`,
      creditStreet: link => `Street speak idioms and words link to Wiktionary's ${link("Swedish slang and colloquial entries")} (CC BY-SA 4.0).`,
      creditWords: link => `The words and levels come from the ${link("Kelly list")} by Elena Volodina and Sofie Johansson Kokkinakis, Språkbanken, University of Gothenburg.`,
      creditOwn: "Pieces, street pieces included, meanings and examples are written for Fika.",
      startOver: "Start over from the beginning",
      testMark: "dev",
      samples: "Sample users", samplesLead: "Made-up progress to try the app with, on this device only. Tap one again to start it fresh.",
      ownData: "My dev data", ownDataText: "Your own, just as you left it",
      resetTitle: "Start over", resetQuestion: "Delete everything and start over?",
      resetLead: (started, gist) => `${started > 1 ? `All ${started} levels, with their chains and notebooks,` : "The chain, the notebook and the level"} will be deleted${gist ? ", here and in your gist" : ""}, and you choose a level again. This can't be undone.`,
      swipeLabel: "Drag right to delete everything", swipeText: "Drag to delete everything", deleting: "Deleting…", cancel: "Cancel",
      versions: "Versions",
      syncedTitle: "Synced with your gist", syncTitle: "Save in a private gist",
      syncOnText: "The chain, level and notebook are saved in a private gist on your GitHub account and fetched on every device where you have connected the same token.",
      syncOffText: "Create a <em>fine-grained</em> token on GitHub with only the permission <em>Gists: read and write</em>, and paste it here. It is saved on this device only.",
      createToken: "Create a token on GitHub", tokenLabel: "GitHub token",
      disconnect: "Disconnect", syncNow: "Sync now", save: "Save",
      syncing: "Syncing…", connecting: "Connecting…",
      disconnected: "Disconnected. Everything is still on this device.",
      synced: "Synced.", unreachable: "Couldn't reach GitHub. Everything is still on this device.",
      connected: "Done. Your progress is now in your gist.",
      badToken: "The token didn't work. Check that it has permission for gists.",
      quizzes: "Quizzes", quizOpen: "open", quizDone: "done", quizSoon: "being written", carryOn: "Carry on", later: "Later",
      quizNames: ["Look closely", "Guess, then test", "Say it to someone", "Put it to work", "Final exam"],
      quizWeeks: (a, b) => `weeks ${a} to ${b}`, quizAllWeeks: "one from every week",
      quizAfter: n => `after week ${n}`, quizFirst: n => `after quiz ${n}`,
      questionN: (i, n) => `Question ${i} of ${n}`, anotherLook: "Another look",
      saidIt: "I've said it", thatsWhatISaid: "that's what I said", notQuite: "not quite", thatsIt: "That's it",
      lookAgain: n => n === 1 ? "one to look at again" : `${["two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n - 2] || n} to look at again`,
      lookAgainLead: n => n === 1 ? "It comes back from another angle." : "They come back from another angle.",
      allHold: "it all holds", allQuizzes: "All quizzes", nextOne: "Next quiz",
      nextQuiz: (name, wait) => wait ? `Next is ${name.toLowerCase()}: ${wait}.` : `${name} is open.`,
      examHolds: "Thirteen weeks, and you worked them out yourself.",
      loadFailed: "Fika couldn't load", loadFailedLead: "Check your connection and try again.",
      locale: "en-GB",
    },
    sv: {
      tagline: "Lite svenska till kaffet",
      fras: "Fras", ord: "Ord",
      weekFras: "Veckans uttryck", weekOrd: "Veckans ord",
      newWords: (n, level) => n === 3 ? `Tre nya ord · ${level}` : `${n} nya ord · ${level}`,
      noMoreWords: level => `Inga fler ord på ${level} än`,
      doneSuffix: ", klar",
      days: n => n === 1 ? "dag i rad" : "dagar i rad",
      descFras: street => street ? "En kort text till kaffet, sen hur folk faktiskt säger det" : "En kort text till kaffet, och uttrycken i den",
      descOrd: street => street ? "Tre ord på din nivå, och två från gatan" : "Tre ord på din nivå",
      descWeekFras: "Veckans uttryck, en gång till",
      descWeekOrd: "Veckans ord, en gång till",
      chain: n => n === 0 ? "Första dagen börjar med en kopp" : n === 1 ? "En dag hittills, en kopp i taget" : `${n} dagar i rad, en kopp i taget`,
      about: "Om", aboutTitle: "Om fika", start: "Börja",
      aboutPages: [
        ["fika", ["Några minuter svenska om dagen, till kaffet. Ingen kurs och inget förhör: en kort text, hur folk faktiskt säger saker, och en anteckningsbok som fyller sig själv.", "Du väljer en nivå en gång och kan byta när du vill i inställningarna."]],
        ["fras", ["En kort text om nyheter, samhälle eller teknik, på din nivå. Två uttryck är understrukna.", "Tryck på ett för att se det på nära håll: lyssna, fundera på vad det betyder, och se sedan hur det används och i vilket register.", "Från B1 följer en kort text från gatan, med två uttryck som folk faktiskt pratar."]],
        ["ord", ["Tre ord på din nivå, vart och ett i en mening. Fundera på vad det betyder och tryck sedan för att se betydelsen, ett exempel och engelskan.", "Från B1 följer två ord från gatan."]],
        ["veckan", ["Allt du möter sparas i anteckningsboken, från A till Ö.", "På söndagar kommer veckan tillbaka: en mening med en lucka och två val. Välj det som passar.", "På C1 öppnas var tredje vecka ett quiz att fundera på.", "Gör fras och ord, så blir dagen en länk i kedjan. Det är det enda som räknas här: inga poäng, inga betyg."]],
      ],
      notebook: "Anteckningsbok", settings: "Inställningar", close: "Stäng", back: "Tillbaka", next: "Nästa", show: "Visa",
      listen: "Lyssna", goDeeper: "Gå på djupet",
      levelQuestion: "Vilken nivå vill du läsa på?",
      levelLead: "Nivån styr vilka texter och ord du får varje dag. Du kan ändra den när du vill i inställningarna.",
      levels: { A1: "Nybörjare", A2: "Grundläggande", B1: "Mellannivå", B2: "Övre mellannivå", C1: "Avancerad", C2: "Mycket avancerad" },
      letters: "Bokstäver",
      all: "Alla", filter: "Visa i anteckningsboken",
      streetSpeak: "slang",
      nothingYet: "Inget än.",
      expressionN: (i, n) => `Uttryck ${i} / ${n}`,
      wordN: (i, n) => `Ord ${i} / ${n}`,
      meaningPrompt: "Vad betyder det? Tänk efter,",
      whichFits: "vilken passar?",
      thenTap: "tryck sedan var som helst för att se.",
      noWordsTitle: level => `Inga fler ord på ${level} just nu`,
      noWordsLead: "Fler ord på den här nivån kommer i nästa version. Du kan byta nivå i inställningarna.",
      statsOn: gc => `Fika räknar anonyma besök med ${gc}: vilka skärmar som öppnas, aldrig vad du läser eller sparar. Inga kakor.`,
      statsOff: "Din webbläsare ber att inte spåras, så Fika räknar inga besök härifrån.",
      level: "Nivå",
      levelHint: "Varje nivå har en egen kedja och anteckningsbok. Byt fritt, inget försvinner.",
      language: "Språk",
      sync: "Synk", gist: "Privat gist på GitHub", on: "på", off: "av",
      version: "Version", history: "historik",
      sources: "Källor",
      creditIdioms: link => `Idiomen kommer från Wiktionarys lista över ${link("svenska idiom")} (CC BY-SA 4.0).`,
      creditStreet: link => `Slanguttryck och slangord länkar till Wiktionarys ${link("svenska slang- och vardagsord")} (CC BY-SA 4.0).`,
      creditWords: link => `Orden och nivåerna kommer från ${link("Kelly-listan")} av Elena Volodina och Sofie Johansson Kokkinakis, Språkbanken, Göteborgs universitet.`,
      creditOwn: "Texter, även slangtexterna, betydelser och exempel är skrivna för Fika.",
      startOver: "Börja om från början",
      testMark: "dev",
      samples: "Testanvändare", samplesLead: "Påhittade framsteg att prova appen med, bara på den här enheten. Tryck igen för att börja om med en.",
      ownData: "Min dev-data", ownDataText: "Din egen, precis som du lämnade den",
      resetTitle: "Börja om", resetQuestion: "Radera allt och börja om?",
      resetLead: (started, gist) => `${started > 1 ? `Alla ${started} nivåer, med sina kedjor och anteckningsböcker,` : "Kedjan, anteckningsboken och nivån"} försvinner${gist ? ", här och i din gist" : ""}, och du väljer nivå igen. Det går inte att ångra.`,
      swipeLabel: "Dra åt höger för att radera allt", swipeText: "Dra för att radera allt", deleting: "Raderar…", cancel: "Avbryt",
      versions: "Versioner",
      syncedTitle: "Synkas med din gist", syncTitle: "Spara i en privat gist",
      syncOnText: "Kedjan, nivån och anteckningsboken sparas i en privat gist på ditt GitHub-konto och hämtas på varje enhet där du har kopplat in samma nyckel.",
      syncOffText: "Skapa en <em>fine-grained</em> nyckel på GitHub med endast behörigheten <em>Gists: read and write</em>, och klistra in den här. Den sparas bara på den här enheten.",
      createToken: "Skapa nyckel på GitHub", tokenLabel: "GitHub-nyckel",
      disconnect: "Koppla från", syncNow: "Synka nu", save: "Spara",
      syncing: "Synkar…", connecting: "Kopplar…",
      disconnected: "Frånkopplad. Allt finns kvar på den här enheten.",
      synced: "Synkat.", unreachable: "Kunde inte nå GitHub. Allt finns kvar på den här enheten.",
      connected: "Klart. Framstegen ligger nu i din gist.",
      badToken: "Nyckeln fungerade inte. Kontrollera att den har behörighet till gists.",
      quizzes: "Quiz", quizOpen: "öppet", quizDone: "klart", quizSoon: "skrivs just nu", carryOn: "Fortsätt", later: "Senare",
      quizNames: ["Titta noga", "Gissa, pröva sen", "Säg det till någon", "Använd det", "Slutprov"],
      quizWeeks: (a, b) => `vecka ${a} till ${b}`, quizAllWeeks: "en fråga från varje vecka",
      quizAfter: n => `efter vecka ${n}`, quizFirst: n => `efter quiz ${n}`,
      questionN: (i, n) => `Fråga ${i} av ${n}`, anotherLook: "En gång till",
      saidIt: "Jag har sagt det", thatsWhatISaid: "det var så jag sa", notQuite: "inte riktigt", thatsIt: "Så får det bli",
      lookAgain: n => `${["en", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio"][n - 1] || n} att titta på igen`,
      lookAgainLead: n => n === 1 ? "Den kommer tillbaka från ett annat håll." : "De kommer tillbaka från ett annat håll.",
      allHold: "allt sitter", allQuizzes: "Alla quiz", nextOne: "Nästa quiz",
      nextQuiz: (name, wait) => wait ? `Nästa är ${name.toLowerCase()}: ${wait}.` : `${name} är öppet.`,
      examHolds: "Tretton veckor, och du tänkte ut det själv.",
      loadFailed: "Fika kunde inte laddas", loadFailedLead: "Kontrollera nätet och försök igen.",
      locale: "sv-SE",
    },
  };

  function initial() {
    try {
      const saved = localStorage.getItem(KEY);
      if (LANGS.includes(saved)) return saved;
      // Fika was Swedish-only before 0.10: a device with progress on it stays Swedish.
      const lang = localStorage.getItem("fika.progress.v1") ? "sv" : "en";
      localStorage.setItem(KEY, lang);
      return lang;
    } catch (e) { return "en"; }
  }
  let lang = initial();
  document.documentElement.lang = lang;

  window.FikaI18n = {
    get lang() { return lang; },
    set(l) {
      if (!LANGS.includes(l)) return;
      lang = l;
      document.documentElement.lang = l;
      try { localStorage.setItem(KEY, l); } catch (e) {}
    },
    t(key, ...args) {
      const v = STR[lang][key] !== undefined ? STR[lang][key] : STR.en[key];
      return typeof v === "function" ? v(...args) : v;
    },
  };
})();
