# Fika: vision, principles and persona

Accepted by the product owner on 2026-12-16.

## Vision

Fika takes good conversational Swedish and makes it richer and more nuanced: the idioms, precise words and shifts in tone that make Swedish sound native.

**Who it's for.** One learner who is advanced but not native, speaks good conversational Swedish, and wants to sound like a Swede, not just be correct.

**What it is**

- A short daily read on the phone: a passage in real, adult Swedish, written by us in the style of news, columns and everyday talk.
- Idioms and fixed expressions met in context, with how and when a Swede would actually use them.
- Small choices that sharpen nuance: which of two near-synonyms fits, which phrasing suits a dinner versus an email to a manager.
- A quiz each Sunday on the week, one every third week on everything so far, and one on the whole course, each in three difficulties, with things to work out rather than recall. No score: what was missed comes back asked another way until it holds.
- A quiet notebook of the expressions the learner has gathered.
- A static website on GitHub Pages, designed for the phone.

**What it isn't**

- Not exam prep. Högskoleprovet's verbal sections are a yardstick for the level, not the format.
- Not gamified: no scores, points, leaderboards or praise pop-ups. The one tally is a quiet Seinfeld-style chain, a mark on a calendar for each day with a session.
- Not a beginner course or a grammar textbook.
- Not a server app: no backend of our own. Progress and the notebook are two small files in the private GitHub repository `learning`, so they survive a new phone.

## Design principles

Each rule traces to a line in the persona below. When a design choice is unclear, the persona line decides.

| # | Rule | Why (persona line) |
| --- | --- | --- |
| 1 | Idioms are first-class. Every session has at least one idiom or fixed expression, shown in context, with its register and a natural example. | Starting point: doesn't speak idiomatic Swedish |
| 2 | Nuance over translation. Swedish first: contrast near-synonyms and registers. English is a faint footnote above Next, shown only after the reveal. The interface itself can be English or Swedish; the content is always Swedish. | Goal: richer, nuanced Swedish |
| 3 | Real, adult Swedish at the learner's level. No simplified text; English only as an aside the learner opens. | Starting point: advanced, good conversational Swedish |
| 4 | Show first, name later. The learner meets an expression in a passage before any explanation. | Goal: sound like a Swede, not just be correct |
| 5 | Think, then reveal. No multiple choice: the learner recalls the answer, then taps Visa. No typing. | Device: phone |
| 6 | Warm and calm, never gamified. No scores, points or "good job". The only tally is the day chain. | Turn-offs: Duolingo vibe |
| 7 | A complete session in about 5 minutes, whenever there's time; one phone screen at a time, one thing in focus. | Device: phone |
| 8 | Our own text only. Passages are written for Fika in the style of the news, never copied from articles or lyrics. | Constraint: public repo, copyright |
| 9 | Static site on GitHub Pages; progress synced to the private repository `learning` with a GitHub token that opens only that, pasted once per device. | Constraint: host on GitHub Pages |
| 10 | Count visits, never people. Anonymous, cookieless counts of which screens are used (GoatCounter); no learning content, words or notebook entries ever leave the device that way. Do Not Track is respected, and a quiet line in Inställningar says so. | Constraint: handing Fika to other learners |

**Look (updated 2026-12-17):** Japanese minimalism. Off-white paper, ink black, one vermilion accent, light sans type, lots of space. One thing in focus per screen: big, well-spaced type, centred on task screens. Done is shown muted and struck through. Lists are plain text, left-aligned, with no rules between rows. No shadows, cards, circles, dots, divider rules or emoji. All lowercase for the app's own labels, buttons and headers, no all-caps; sentences and Swedish content keep normal capitals.

**Voice:** warm, plain and brief, like a Swedish friend explaining a turn of phrase over fika. Never cheerleading.

## End-user persona

The product owner is also the learner, so every increment is seen by the learner first.

| Field | Learner |
| --- | --- |
| Who | Product owner of Fika as well as its user. |
| Device | Phone. A 5-minute session whenever there's time to spare. |
| Starting point | Advanced, not native. Good conversational Swedish. Doesn't speak idiomatic Swedish, a big gap. Not yet at the level of högskoleprovet's verbal sections. |
| Loves | News, society and tech. Keeping an unbroken chain of days (the Seinfeld method). |
| Goal | Richer, nuanced Swedish: idioms, precise word choice and the right tone for the situation. |
| Turn-offs | A gamified, Duolingo-style feel. |
| How we learn | Uses each accepted increment daily for about a week, then writes a two-line note: what stuck, what grated. |

## Release 0.1

Milestone: 0.1 Idioms in the daily read.

Hypothesis: if each session hands the learner one or two real idioms in a news piece worth reading anyway, the chain stays unbroken for 7 days.

## Release 0.2

Milestone: 0.2 Fras och Ord.

Hypothesis: with a daily piece and three levelled words, each a few minutes, the chain stays unbroken for 7 days even though a day needs both.
