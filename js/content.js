// Fika content. Our own text only (vision principle 8), never copied from articles.
// In a piece body, [[n|text]] marks expression n (0 or 1) as it appears in the passage.
// In an expression, `answer` is the index of the right choice; `recall` is its Sunday gap sentence.
window.FIKA_PIECES = [
  {
    id: "ai-regler",
    topic: "Samhälle · Teknik",
    minutes: 4,
    title: "EU:s nya AI-regler: techbolagen får inte längre fritt fram",
    body: [
      "Efter långa förhandlingar är reglerna äntligen på plats. Kritikerna menar ändå att politikerna har [[0|sopat de svåra frågorna under mattan]], och att bolagen redan [[1|ligger steget före]].",
      "Vem som bär ansvaret när en algoritm fattar fel beslut lämnas i praktiken till domstolarna att reda ut."
    ],
    expressions: [
      {
        id: "sopa-under-mattan",
        recall: { sentence: "Utredningen visade att ledningen hade ___ i flera år.", choices: ["sopat problemen under mattan", "lagt korten på bordet", "dragit sitt strå till stacken"], answer: 0 },
        phrase: "sopa något under mattan",
        register: "Vardagligt · Debatt",
        question: "Vad menar kritikerna?",
        choices: [
          "De har städat upp efter sig.",
          "De har gömt problemen i stället för att lösa dem.",
          "De har skjutit upp beslutet."
        ],
        answer: 1,
        note: "Jämför <em>lägga locket på</em>: mer aktivt, man tystar ner något som redan är på väg ut."
      },
      {
        id: "ligga-steget-fore",
        recall: { sentence: "Konkurrenterna har redan släppt sin nya modell, så de ___.", choices: ["hankar sig fram", "ligger steget före", "håller god min"], answer: 1 },
        phrase: "ligga steget före",
        register: "Neutralt",
        question: "Vad betyder det att bolagen ligger steget före?",
        choices: [
          "De följer reglerna noga.",
          "De har tappat mark.",
          "De är redan längre fram än lagstiftarna."
        ],
        answer: 2,
        note: "Jämför <em>ligga i framkant</em>: om teknik och forskning, utan känslan av ett lopp mot någon."
      }
    ]
  },
  {
    id: "bostadskon",
    topic: "Samhälle",
    minutes: 4,
    title: "Bostadskön växer, och ingen vill gå först",
    body: [
      "I Stockholm står allt fler i bostadskö i över tio år. Kommunerna pekar på byggbolagen, och byggbolagen pekar på räntan. Under tiden får unga vuxna [[0|hanka sig fram]] med korta andrahandskontrakt.",
      "Flera kommunalråd säger nu att alla måste [[1|dra sitt strå till stacken]], men ingen vill vara först med att lova något konkret."
    ],
    expressions: [
      {
        id: "hanka-sig-fram",
        recall: { sentence: "Efter konkursen fick han ___ på timjobb i ett halvår.", choices: ["ligga steget före", "dra öronen åt sig", "hanka sig fram"], answer: 2 },
        phrase: "hanka sig fram",
        register: "Vardagligt",
        question: "Hur har de unga vuxna det?",
        choices: [
          "De har det bekvämt.",
          "De klarar sig, men knappt och provisoriskt.",
          "De flyttar ofta utomlands."
        ],
        answer: 1,
        note: "Jämför <em>klara sig</em>: neutralt. <em>Hanka sig fram</em> betonar att det går trögt och bara för stunden."
      },
      {
        id: "dra-sitt-stra",
        recall: { sentence: "Alla i föreningen ___ när taket skulle läggas om.", choices: ["drog sitt strå till stacken", "gick som katten kring het gröt", "sopade det under mattan"], answer: 0 },
        phrase: "dra sitt strå till stacken",
        register: "Neutralt · Lite högtidligt",
        question: "Vad vill kommunalråden?",
        choices: [
          "Att alla bidrar med sin del.",
          "Att någon annan tar ansvaret.",
          "Att man väntar och ser."
        ],
        answer: 0,
        note: "Jämför <em>hjälpa till</em>: vardagligt och konkret. <em>Dra sitt strå till stacken</em> betonar ett litet bidrag till något gemensamt."
      }
    ]
  },
  {
    id: "tillbaka-till-kontoret",
    topic: "Teknik · Arbetsliv",
    minutes: 4,
    title: "Tillbaka till kontoret, men på vems villkor?",
    body: [
      "Flera stora techbolag kräver nu att de anställda kommer in tre dagar i veckan. Ledningen menar att samarbetet har [[0|gått på tomgång]] sedan pandemin.",
      "Många anställda [[1|håller god min]], men i fikarummet låter det annorlunda: pendlingen äter upp tiden som distansarbetet gav dem."
    ],
    expressions: [
      {
        id: "ga-pa-tomgang",
        recall: { sentence: "Utan en tydlig ledare har projektet ___ sedan i våras.", choices: ["lagt alla ägg i samma korg", "gått på tomgång", "legat steget före"], answer: 1 },
        phrase: "gå på tomgång",
        register: "Neutralt",
        question: "Vad menar ledningen?",
        choices: [
          "Samarbetet har stannat helt.",
          "Samarbetet har blivit för intensivt.",
          "Samarbetet rullar på utan att leda någonstans."
        ],
        answer: 2,
        note: "Jämför <em>stå still</em>: helt stopp. På tomgång går motorn, men ingenting rör sig framåt."
      },
      {
        id: "halla-god-min",
        recall: { sentence: "Hon blev inte vald, men hon ___ och gratulerade sin kollega.", choices: ["drog öronen åt sig", "gick över ån efter vatten", "höll god min"], answer: 2 },
        phrase: "hålla god min",
        register: "Neutralt",
        question: "Hur reagerar de anställda?",
        choices: [
          "De döljer sitt missnöje.",
          "De protesterar öppet.",
          "De håller med ledningen."
        ],
        answer: 0,
        note: "Hela uttrycket är <em>hålla god min i elakt spel</em>. Jämför <em>bita ihop</em>: att uthärda något jobbigt, inte nödvändigtvis att dölja det."
      }
    ]
  },
  {
    id: "elpriset",
    topic: "Samhälle · Energi",
    minutes: 4,
    title: "Elpriset rusar i söder, och svaren dröjer",
    body: [
      "När kylan kom steg elpriset i södra Sverige till nivåer som få hade räknat med. Regeringen lovar stöd till hushållen, men oppositionen kräver att ministern [[0|lägger korten på bordet]]: vad kostar stödet, och vem betalar?",
      "Elbolagen [[1|går som katten kring het gröt]] när de ska förklara varför priset skiljer sig så mycket mellan norr och söder."
    ],
    expressions: [
      {
        id: "lagga-korten",
        recall: { sentence: "Till slut fick vd:n ___ och berätta hur illa det stod till.", choices: ["lägga korten på bordet", "hanka sig fram", "gå på tomgång"], answer: 0 },
        phrase: "lägga korten på bordet",
        register: "Neutralt · Politik",
        question: "Vad kräver oppositionen?",
        choices: [
          "Att ministern redovisar allt öppet.",
          "Att ministern avgår.",
          "Att ministern skjuter upp stödet."
        ],
        answer: 0,
        note: "Jämför <em>visa sina kort</em>: nästan samma, men oftare om att avslöja sina avsikter i en förhandling."
      },
      {
        id: "katten-grot",
        recall: { sentence: "Han ___ i en kvart innan han kom till saken.", choices: ["låg steget före", "gick som katten kring het gröt", "drog sitt strå till stacken"], answer: 1 },
        phrase: "gå som katten kring het gröt",
        register: "Vardagligt",
        question: "Hur förklarar elbolagen prisskillnaden?",
        choices: [
          "Rakt och tydligt.",
          "De undviker att komma till saken.",
          "De vägrar svara."
        ],
        answer: 1,
        note: "Jämför <em>slingra sig</em>: mer negativt. Den som slingrar sig försöker aktivt komma undan en fråga."
      }
    ]
  },
  {
    id: "mobilforbud",
    topic: "Samhälle · Skola",
    minutes: 4,
    title: "Mobilförbud i skolan: enkelt i teorin",
    body: [
      "Regeringen vill förbjuda mobiler under hela skoldagen. Många lärare välkomnar beskedet, men forskarna manar till försiktighet: studierna som ofta citeras bör [[0|tas med en nypa salt]].",
      "Kommunerna [[1|drar öronen åt sig]] av en annan anledning. Någon måste betala för skåpen."
    ],
    expressions: [
      {
        id: "nypa-salt",
        recall: { sentence: "Sådana enkäter ska man ___; urvalet är litet.", choices: ["hålla god min i", "gå på tomgång med", "ta med en nypa salt"], answer: 2 },
        phrase: "ta något med en nypa salt",
        register: "Neutralt",
        question: "Vad säger forskarna om studierna?",
        choices: [
          "Att de är helt felaktiga.",
          "Att man ska vara lite skeptisk till dem.",
          "Att de bevisar att förbudet fungerar."
        ],
        answer: 1,
        note: "Jämför <em>ifrågasätta</em>: starkare och mer formellt. En nypa salt är en mild reservation."
      },
      {
        id: "dra-oronen",
        recall: { sentence: "När säljaren lovade dubbel avkastning ___.", choices: ["drog vi öronen åt oss", "lade vi korten på bordet", "hankade vi oss fram"], answer: 0 },
        phrase: "dra öronen åt sig",
        register: "Neutralt",
        question: "Hur reagerar kommunerna?",
        choices: [
          "De blir försiktiga och tveksamma.",
          "De jublar.",
          "De slutar lyssna."
        ],
        answer: 0,
        note: "Jämför <em>bli misstänksam</em>: mer direkt. Den som drar öronen åt sig har fått en varningssignal och håller igen."
      }
    ]
  },
  {
    id: "riskkapital",
    topic: "Teknik · Ekonomi",
    minutes: 4,
    title: "Svenska startups hämtar pengar i USA",
    body: [
      "Allt fler svenska techbolag tar in kapital från amerikanska investerare. Grundarna menar att man inte ska [[0|lägga alla ägg i samma korg]].",
      "En del svenska riskkapitalister tycker ändå att bolagen [[1|går över ån efter vatten]]. Pengarna finns här hemma, om man bara letar."
    ],
    expressions: [
      {
        id: "agg-korg",
        recall: { sentence: "Sprid sparandet på flera fonder, så att du inte ___.", choices: ["går som katten kring het gröt", "lägger alla ägg i samma korg", "sopar något under mattan"], answer: 1 },
        phrase: "lägga alla ägg i samma korg",
        register: "Vardagligt",
        question: "Vad menar grundarna?",
        choices: [
          "Att man ska sprida riskerna.",
          "Att man ska välja en enda investerare.",
          "Att man ska spara pengarna."
        ],
        answer: 0,
        note: "Jämför <em>satsa allt på ett kort</em>: motsatsen, och sägs ofta med en viss beundran för modet."
      },
      {
        id: "over-an",
        recall: { sentence: "Varför anlita en konsult från London när experten sitter i rummet bredvid? Det är att ___.", choices: ["gå över ån efter vatten", "hålla god min", "ligga steget före"], answer: 0 },
        phrase: "gå över ån efter vatten",
        register: "Vardagligt",
        question: "Vad tycker riskkapitalisterna?",
        choices: [
          "Att bolagen är modiga.",
          "Att bolagen letar långt bort efter det som finns nära.",
          "Att bolagen borde flytta till USA."
        ],
        answer: 1,
        note: "Jämför <em>krångla till det</em>: mer allmänt. Över ån efter vatten handlar om att söka långt bort det som finns nära."
      }
    ]
  }
];
