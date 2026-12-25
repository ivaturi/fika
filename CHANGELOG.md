# Changelog

Newest first. Each entry carries the stakeholder summary that also goes in the PR and the GitHub Release.

## 0.28.0 · Friends can save too (2026-12-25)

**What's new for you**

- Fika saves in the private learning repo of whoever connects it. Friends can use it with their own GitHub account: the sync page says how, from making the repo to pasting the token. A device that is already connected goes on as before, with nothing to do.
- If another learning app on the device is connected, there is nothing to paste: one tap connects Fika.
- Fika won't save in a learning repo that is public, where anyone could read it.

**What we're testing**

- Can a friend connect with only the steps on the page?

**Known gaps**

- A friend needs a GitHub account to save. Without one, everything stays on their device.
- Checked against an imitation of GitHub only.

## 0.27.0 · Saved in the learning repo (2026-12-25)

**What's new for you**

- Fika can save in your private learning repo instead of a gist. In settings, open GitHub sync and connect a token for that repo, once on each device. The chain, the levels, the notebook and the quizzes come along.
- Your notebook is there to read too, in the Swedish folder: each phrase and word with its meaning, newest first.
- Until you connect a device, it goes on saving in the gist. The gist is never deleted.

**What we're testing**

- Is the notebook in the repo something you go back to?

**Known gaps**

- A device that still saves in the gist doesn't see what the others do in the repo, until you connect it too.
- "Connect all" in the launchpad no longer covers Fika.
- Checked against an imitation of GitHub only.

## 0.26.0 · The name on every screen (2026-12-25)

**What's new for you**

- Settings opens from the gear beside Fika's name on the home screen, so the word is gone from the bottom. Fika's name stays where it was.
- Every other screen has Fika's small horse and name at the top right, next to the sun. Tap them to go home; they take the place of "close".
- At the top left is the way back, when it leads somewhere other than home. The line under the header is gone.

**What we're testing**

- Do you find the way home and the way back without "close"?

**Known gaps**

- Checked in a simulated phone and iPad only.

## 0.25.0 · A full week opens the quiz (2026-12-25)

**What's new for you**

- The day count on home opens the quizzes: seven days for week 1, fourteen for week 2, and so on. On a Sunday, today counts from the morning.
- A quiz that has opened stays open, even if you miss a day later.
- Questions on phrases and words you haven't met yet, such as street speak you started later, are left out.
- The next quiz says how many days are left. Quizzes that are still locked show their three circles, faint.

**What we're testing**

- Is it clear when the next quiz opens?

**Known gaps**

- For C1 only, as before.
- A quiz finished without those questions counts as done. Take it again later to get them too.

## 0.24.0 · The sun on every screen (2026-12-25)

**What's new for you**

- The sun that switches between light and dark is at the top right of every screen now, not only the first one: while you read, in the words and phrases, in quizzes, the notebook and settings.
- Switching leaves you where you are on the page.

**What we're testing**

- Is the switch where you look for it, and does it stay out of the way when you don't?

**Known gaps**

- Checked in a simulated phone and iPad only.
- On a long page the sun scrolls away with the top of the page.

## 0.23.0 · Customize, with the seasons (2026-12-24)

**What's new for you**

- How Fika looks is on its own page now, customize, the first row in settings: theme, texture and typeface. Each follows the launchpad until you choose one here.
- Eight new themes, two for each season: aurora and dusk, blossom and leaf, lupin and sea, moss and mushroom. The old autumn is gone; if you had it, you now have mushroom.
- Texture: a blackboard's chalk dust, or plain.
- Customize is in Swedish too when Fika is.

**What we're testing**

- Is a short list easier to choose from, and does one of them stick?

**Known gaps**

- Checked in a simulated phone only.

## 0.22.0 · Slate (2026-12-24)

**What's new for you**

- A new theme, slate: a blackboard in dark, with soft chalk colors, and pebble gray in light. Fika follows the launchpad's choice, or takes one of its own.
- Your underlined phrases are in chalk coral, and quizzes in chalk green and yellow.
- A device where you haven't chosen anything starts in slate, dark, with space. What you have chosen in the launchpad stays.

**What we're testing**

- Is slate comfortable to read for longer, by day and in the evening?

**Known gaps**

- If you open Fika from its own Home Screen icon, it can't see the launchpad's choice. Choose the theme in Fika's settings there.
- Checked in a simulated phone only.

## 0.21.0 · Choose the typeface (2026-12-23)

**What's new for you**

- A typeface setting, under the theme: lora, a soft serif, or space, a crisp sans. Fika follows the launchpad's choice, or takes one of its own.
- Titles and other bold text are lighter.
- Simple takes the typeface you choose too.
- A device where you haven't chosen anything starts in ocean, light, with space. What you have chosen stays.
- Until you tap the sun it is light, and no longer follows the device.

**What we're testing**

- Is the text inside Fika light enough now, and still easy to find your way by?

**Known gaps**

- If you open Fika from its own Home Screen icon, it can't see the launchpad's choice. Choose the typeface in Fika's settings there.
- Checked in a simulated phone only.

## 0.20.0 · One settings page for every app (2026-12-23)

**What's new for you**

- Settings is laid out as in the launchpad and the other apps: theme, github sync and the launchpad first, then language and level, then the version and sources.
- Each theme shows a strip of its colors.
- The sources have a page of their own, so settings is much shorter. No more lines between the rows.

**What we're testing**

- Do you find a setting without looking for it, whichever app you are in?

**Known gaps**

- Checked in a simulated phone only.

## 0.19.0 · Themes, light and dark (2026-12-23)

**What's new for you**

- Fika wears the launchpad's themes: autumn, ocean and simple, each in light and dark. Simple in light is Fika as it was.
- Fika follows the launchpad, so a theme you pick there shows up here. To give Fika its own, choose one in settings under "theme".
- A sun at the top right of the home screen switches Fika between light and dark. It is filled in dark.

**What we're testing**

- Do you let Fika follow the launchpad, or give it a theme of its own?

**Known gaps**

- If you open Fika from its own Home Screen icon, it can't see the launchpad's choice. Choose the theme in Fika's settings there.
- The choice is kept on each device, not in the gist.
- Checked in a simulated phone only.

## 0.18.3 · The time, not only the day (2026-12-23)

**What's new for you**

- Fika notes the time when you finish something, so the launchpad can say "5 minutes ago" instead of only "today".

**What we're testing**

- Is the time on the launchpad the one you expect?

**Known gaps**

- What you finished before this version has only its day.
- Another device still on the older version doesn't note the time.

## 0.18.2 · Back to the launchpad (2026-12-23)

**What's new for you**

- Settings has a new row, "launchpad", that takes you to your other apps.

**What we're testing**

- Do you use it to go from one app to the next?

**Known gaps**

- If you open Fika from its own Home Screen icon, the launchpad there may not show your other apps as connected, because an app opened that way keeps its own storage.
- Checked in a simulated phone and iPad only.

## 0.18.1 · Keep here, or keep saved (2026-12-23)

**What's new for you**

- When you connect a token and this device has progress that isn't in your gist, Fika asks which to keep: what's here, or what's saved. Before, it added the two together.
- After "disconnect all" on the launchpad, connecting Fika by itself brings your own progress back first.

**What we're testing**

- Is it clear what each choice does?

**Known gaps**

- After "keep what's here", other devices follow: what they had from before is dropped when they next sync.
- Checked in a simulated phone only, with a made-up GitHub.

## 0.18.0 · Quizzes at a glance (2026-12-22)

**What's new for you**

- The quiz list is laid out as in Bora: one line per week with its three quizzes at the end, folded three weeks at a time.
- Colour shows where you are. An empty circle is open and not done, amber is done with some questions left, green is 100% right. Locked ones are faint.
- Questions sit in the middle of the screen, and the answers have no boxes around them.

**What we're testing**

- Whether one look at the list tells you what is done and what is left.

**Known gaps**

- For C1 only, as before.

## 0.17.1 · The whole path (2026-12-22)

**What's new for you**

- *Quizzes* now lists every quiz in the course. The ones you haven't reached are greyed out and say which week they open after.

**What we're testing**

- Whether seeing the whole path makes it clear what comes next.

**Known gaps**

- For C1 only, as before.

## 0.17.0 · Sunday is a quiz (2026-12-22)

**What's new for you**

- On Sundays the week comes back as a quiz to think through, instead of gaps to fill in.
- Each quiz has three difficulties: *look*, *guess* and *use*. One opens when every question in the one before it holds.
- *Look* keeps the day in the chain. The other two are there whenever you like, under *quizzes*.
- After every third week there is a quiz on everything so far, and after week 13 one on the whole course, in the same three difficulties.
- The questions now use only phrases and words you have already met. Six answers in the earlier quizzes were corrected.

**What we're testing**

- Whether you go on to *guess* and *use* on your own.

**Known gaps**

- For C1 only. The other levels keep the gap review on Sundays.
- Quizzes finished in 0.16 start afresh, since the questions are new.
- When you explain something out loud, you judge yourself.

## 0.16.0 · A quiz every third week (2026-12-22)

**What's new for you**

- *Quizzes*, between the notebook and settings: one after every third week, each harder than the one before, then a final exam.
- Every question is something to try. A wrong tap gives you a nudge, not a mark.
- No score. What you missed comes back asked another way until it holds, and that opens the next quiz.
- Two street phrases had the wrong meaning, now corrected: *sticka näsan i blöt* is to meddle, and *sno sig* is to hurry up.

**What we're testing**

- Whether the questions make you think, rather than remember.

**Known gaps**

- Quizzes are for C1 only so far; the other levels don't show them.
- When you explain something out loud, you judge yourself.

## 0.15.0 · Phrases or words (2026-12-22)

**What's new for you**

- A row at the bottom of the notebook shows *all*, only *phrases* or only *words*. It stays in view as you scroll, and the letters on the right follow what's shown.
- It replaces the line that explained the black and grey entries; the colours are the same as before.

**What we're testing**

- Whether you look things up more when you can narrow the list.

**Known gaps**

- Street speak has no filter of its own; it's still marked in the list.
- The notebook always opens on *all*.

## 0.14.2 · Connecting keeps your days (2026-12-22)

**What's new for you**

- Connecting a device to your gist no longer drops days done on that device after you last used *start over* somewhere else.

**What we're testing**

- Nothing new; this is a fix.

**Known gaps**

- Days done on the same day as a *start over* on another device are still dropped, because the two can't be told apart.

## 0.14.1 · Saving the token works again (2026-12-22)

**What's new for you**

- *Save* works again when you connect a GitHub token. Since 0.10.0 the button did nothing.

**What we're testing**

- Nothing new; this is a fix.

**Known gaps**

- None from this fix.

## 0.14.0 · About (2026-12-21)

**What's new for you**

- A quiet *about* sits at the top of home, opposite the date. It opens four short pages, one idea each: what Fika is, phrases, words, and the week (notebook, Sundays and the chain).
- On a new device it opens once by itself, before you choose a level, and ends with *start*.
- In English and Swedish, like the rest of the app.

**What we're testing**

- Does a short walkthrough make it clear what Fika is for and how a day works, without adding noise to home?

**Known gaps**

- Devices that already have a level won't see it by themselves; tap *about* to read it.

## 0.13.0 · Multiple choice review (2026-12-20)

**What's new for you**

- The Sunday review is now multiple choice: two choices under each gap; tap the one that fits.
- Weekly phrases show the gap sentence together with the sentence before it from the piece (the one after, if it opens the piece), so there's context to go on.
- A wrong pick is struck through quietly and you try again. The right one fills the gap and shows its meaning and the English.
- The wrong choice comes from what you gathered that week where possible, and is of the same kind (formal or street, and the same word class for words).

**What we're testing**

- Does a second sentence and a choice of two make the weekly review answerable and worth doing, where recalling from nothing was mostly guessing?

**Known gaps**

- Weekly words still show one sentence: each word comes with a single example, so there's no sentence before it yet.
- Choices show the dictionary form (*snacka*), and the gap fills with the form the sentence uses (*snackade*).

## 0.12.0 · Two registers (2026-12-19)

**What's new for you**

- From B1 up, each day has two registers (13 weeks: 78 street pieces, 156 street idioms and 156 street words): the formal Swedish you already read, and street speak, how people actually talk.
- *Phrases* runs your usual piece first, then a short street piece with two spoken idioms. *Words* gives your three level words, then two street words.
- Street content carries a faint *street speak* label (*slang* in Swedish), above the piece title, above each idiom and word, and beside it in the notebook.
- The Sunday review covers both registers. A day counts for the chain once both parts are done.
- A1 and A2 stay as before, formal only.
- Home has a new look. *fika* sits beside a smaller tagline. Phrases and words line up under it, each with a short warm line about what's inside. The day count is now a sentence in the same column: *12 days in a row, one cup at a time*.
- The code is now MIT licensed. The content stays CC BY-SA 4.0, and Settings credits the street speak source.

**What we're testing**

- Does reading street Swedish next to formal Swedish give you idioms you actually start using?

**Known gaps**

- Street idioms and words link to their Wiktionary entries, but the links haven't all been checked yet. A few may lead to an empty page.
- Street content isn't levelled: slang has no CEFR levels.

## 0.10.1 · Tap anywhere (2026-12-17)

**What's new for you**

- On word, phrase and Sunday screens, tap anywhere to reveal the meaning, the underlined words included. The hint now says so.

**What we're testing**

- Does the reveal now work on the first tap, wherever you tap?

**Known gaps**

- None new.

## 0.10.0 · English or Swedish (2026-12-17)

**What's new for you**

- Fika speaks English or Swedish. Pick it under *Language* at the top of Settings. New devices start in English; a device that already had Fika keeps Swedish until you switch.
- Only the app's own words change. In English the two daily tasks are *Phrases* and *Words*. The pieces, idioms, words and meanings stay Swedish.
- Home has a quiet line under the date: *A little Swedish with your coffee* (*Lite svenska till kaffet* in Swedish).
- Everything is lowercase now: no more all-caps labels. Headers, buttons, levels and settings rows are lowercase; sentences and the Swedish content keep their capitals.
- The English under a meaning is now a quiet footnote just above *Next*, after you reveal, so the Swedish stands alone.

**What we're testing**

- Does an English interface make Fika easier to start with, without pulling attention away from the Swedish?
- Does the footnote keep the English out of the way while still there when you want it?

**Known gaps**

- The language is set per device and does not sync to the gist.
- Version history in Settings is in English in both languages.

## 0.9.0 · Anonyma besök (2026-12-17)

**What's new for you**

- Fika counts anonymous visits with GoatCounter, so we can see which parts get used: which screens are opened (*Fras*, *Ord*, the Sunday review, the notebook, *Inställningar*) and when a Fras or Ord session is finished. It never sends what you read, your words, your notebook or your level. No cookies.
- A quiet line at the bottom of *Inställningar* says so. If your browser asks not to be tracked (Do Not Track or Global Privacy Control), Fika counts nothing and the line says that instead.

**What we're testing**

- Do the counts answer the question "which parts get used?" once more people have the app?

**Known gaps**

- Ad blockers often block GoatCounter too, so the numbers are a floor, not a total.

## 0.8.0 · Fras på din nivå (2026-12-17)

**What's new for you**

- *Fras* now follows your level, in three bands. A1–A2 gets short everyday pieces with common expressions (*ta det lugnt*, *ha koll på*, *lagom är bäst*). B1–B2 gets short news pieces with idioms you meet in the papers (*sätta ribban högt*, *dra åt svångremmen*, *gå i bräschen*). C1–C2 keeps the pieces you know.
- Each band has 13 weeks: 78 pieces and 156 idioms, all with a Swedish meaning, a register note and the English faint underneath.

**What we're testing**

- Do the A1–A2 and B1–B2 pieces feel right for those levels: readable, but still something new each day?
- Are the idioms graded sensibly? There is no official level list for idioms, so the grading is our judgement.

**Known gaps**

- A1 and A2 share pieces, and so do B1 and B2.
- The A and B pieces are written for Fika and have no Wiktionary link yet.

## 0.7.0 · Spår och Börja om (2026-12-17)

**What's new for you**

- Each level is now its own track, with its own chain, words and notebook. Switch to another level in *Inställningar* to try it; your own level stays exactly as you left it. Each started level shows its chain length beside it.
- *Börja om från början* at the bottom of *Inställningar* wipes everything and starts fresh. Swipe to confirm. When sync is on, the gist is cleared too and other devices follow on their next sync.

**What we're testing**

- Does a separate track per level make it easy to try other levels without worrying about your own?
- Does the swipe feel deliberate enough for something that can't be undone?

**Known gaps**

- Fras and the idioms are not levelled, so a new track starts the same pieces from the beginning.
- Börja om wipes every level at once; there is no way yet to clear just one.

## 0.6.0 · Alla nivåer (2026-12-17)

**What's new for you**

- *Ord* now has words at every level, A1 to C2, about 13 weeks of three words a day at each. Change your level in *Inställningar* whenever C1 starts to feel easy.
- At A1 the daily words skip the little words (och, i, numbers, place names) and start with everyday verbs, nouns and adjectives.

**What we're testing**

- Does C2 feel like a real step up from C1, or do some words feel too easy for their level?

**Known gaps**

- Levels follow the Kelly list, which ranks words by how often they appear, not by how hard they are, so a few words will feel easy or hard for their level.

## 0.5.0 · Versioner (2026-12-17)

**What's new for you**

- *Inställningar* shows which version of Fika you have. Tap it to see what's new in each version, newest first.

**What we're testing**

- Is it easy to see what changed since you last looked, without it getting in the way?

**Known gaps**

- The notes are in English, as they are written in the changelog.
- Nothing tells you a new version has arrived; you look when you're curious.

## 0.4.0 · Anteckningsbok A–Ö (2026-12-17)

**What's new for you**

- The notebook is one plain A–Ö list of every idiom and word you've met, idioms in ink and words in grey. No sections, rules or dates.
- A letter rail down the right edge, like a phone's contact list: tap or slide along it to jump to a letter. Letters with nothing yet are faded.
- Going back from an entry returns you to the same place in the list.

**What we're testing**

- Does the notebook feel like an archive you'd open to look something up, and is the rail easy to use with one thumb?

**Known gaps**

- No search box and no haptic tick on the rail (iPhone browsers don't allow it).
- Entries still open with the meaning showing.

## 0.3.0 · Tänk efter (2026-12-17)

**What's new for you**

- No more multiple choice. Every question is now *think, then reveal*: you see the word, idiom or gap sentence, recall the answer yourself, and tap *Visa* to see it.
- *Ord* and *Fras* show the word or idiom large and centred, with its example sentence; the idiom's sentence comes from its piece.
- After *Visa*, the English word or idiom and a short English definition sit faint under the Swedish meaning. Written for all 246 words and 156 idioms.
- Sundays: *Visa* fills the gap and shows the idiom or word with its meaning and English.
- The notebook opens with the meaning already showing.

**What we're testing**

- Does recalling before revealing feel more like real reading than picking from three, without slowing the session down?

**Known gaps**

- No way to mark a word as "knew it" or "didn't"; nothing is scored, by design.
- The hand-written choices in the first 12 idioms are no longer used (kept in the data for now).

## 0.2.0 · Fras och Ord (2026-12-17)

**What's new for you**

- A calm home with two words, *Fras* and *Ord*. Each is struck through when it's done, and you can do them in any order.
- *Fras*: a daily piece with two idioms from Wiktionary's list of Swedish idioms. About 13 weeks of pieces (78 pieces, 156 idioms), each idiom with its register and a short note.
- *Ord*: three new words a day from the Swedish Kelly list at your CEFR level, in frequency order. Each word comes with an example sentence and a tap question. About 13 weeks of C1 words (246).
- Your level is asked once on first launch and can be changed in *Inställningar*, next to sync.
- The day chain counts a day only when both Fras and Ord are done.
- Sundays: *Veckans uttryck* and *Veckans ord*, gap sentences with the week's idioms and words.
- The notebook has its own screen, with idioms and words.
- Sources are credited in *Inställningar*.

**What we're testing**

- Does adding three levelled words keep the session short enough that the chain stays unbroken for 7 days, now that a day needs both?

**Known gaps**

- Words with meanings exist only for C1 so far. Other levels show "no more words yet".
- Kelly sets levels by frequency, so some C1 words feel easy.
- Wrong choices are drawn from other entries and can sometimes be close in meaning.
- No spaced review beyond Sundays, no typing, no live news.

## 0.1.0 · Idioms in the daily read (2026-12-17)

**What's new for you**

- A short piece every day Mon–Sat on news, society or tech, in adult Swedish, with two idioms underlined.
- Each idiom up close: register, one tap question in Swedish (the right answer is shown either way), and an easily confused near-synonym.
- Read aloud with the phone's Swedish voice.
- Sundays: gap sentences with the week's idioms instead of a piece.
- A day chain (the only tally) and a notebook of every idiom gathered.
- Progress saved in a private GitHub gist with a gist-only token, so it follows you to a new phone; a local copy keeps working offline.

**What we're testing**

- If each session hands you one or two real idioms in a news piece you'd actually read, will you keep the chain unbroken for 7 days?

**Known gaps**

- Six pieces (12 idioms) so far. After they are all read, pieces repeat until we add more.
- No spaced review beyond Sundays, no typing, no live news.
- The token is pasted once per device and stored in that browser.
