# IELTS Quest ⚡

A short, game-style daily practice app for IELTS Academic vocabulary (target band 7.5).
No login, no backend: progress is saved in your browser's localStorage.

## Run it

```bash
npm install
npm run dev        # open the URL it prints; add --host to try it on your phone over Wi-Fi
npm run build      # production build in dist/
```

## Deploy for free
- **GitHub Pages:** push to a GitHub repo, then Settings → Pages → Source: *GitHub Actions*. The workflow in `.github/workflows/deploy.yml` builds and publishes on every push to `main`.
- **Netlify:** build command `npm run build`, publish directory `dist`.

## What's inside
- **Today's quest:** review due words, a mini game and a format drill. The mini game and drill rotate daily. +50 XP for all three.
- **Vocabulary games:** flashcards, synonym/antonym sprint, gap-fill (multiple choice or typed), collocation builder, word family switch (typed), upgrade challenge, 60-second speed round, Mistakes deck.
- **Weekly boss battle:** 15 mixed questions on the words you practised this week, with 3 lives. +150 XP the first time you win each week.
- **Writing Coach (start here for writing):** 14 step-by-step lessons (10 for Task 1, including two on trend vocabulary, and 4 for Task 2). Each one teaches a single skill: learn → watch a worked example → try with help (wrong answers explain why, and you try again) → fix a mistake → write on your own with live hints → compare with a model → save key points to *My writing notes*. Until you finish the course, the next lesson is the third task in Today's quest (`src/data/course-writing.json`).
- **Writing guides (reference):** an 11-lesson Task 1 guide and a 7-lesson Task 2 guide in English with Vietnamese summaries: structure, formulas, colour-coded model answers, language banks, common mistakes, checklists and mini quizzes (`src/data/guide-task1.json`, `guide-task2.json`).
- **Writing Task 1:** charts drawn in code → choose trend language → pick the overview → comparison patterns → write section by section, with tap-to-insert sentence frames and live feedback on each paragraph → model answer.
- **Writing Task 2:** identify the question type → paraphrase → plan with Why? / Example? / So what? → timed essay (with an insertable essay template for each question type), a word counter and the 5-point proofread checklist (automatic hints for spelling, Australian/British spelling, subject–verb agreement, articles and plurals, paragraphing, a clear position).
- **Speaking Part 2:** cue card, 1-minute prep and 2-minute talk timers, 3 target words, optional recording (stays on your device), Part 3 questions.
- **Progress dashboard:** activity, words by box, accuracy by topic, most-missed words, mistake types in games and writing.
- **Reading:** short academic passages with True/False/Not Given, matching headings and sentence completion. Tap any word to see its card or add it to your deck.
- **Listening:** word and sentence dictation, plus form and note completion read aloud by the browser's text-to-speech.
- **Linking words:** a bilingual bank in 13 categories, based on a class handout with corrections noted, plus a quiz (`src/data/linking.json`).
- **Paraphrase Bank:** common IELTS question words with synonyms, antonyms and example paraphrases, plus a quiz.
- **Phrasal verbs and idioms:** 30 phrasal verbs (Writing and Speaking) and 20 idioms labelled *Speaking only* where they're too informal for essays. New words mix them in with academic words.
- **Bilingual dictionary:** every word has its meaning in English and Vietnamese, and the example sentence translated into Vietnamese. Many also have a *Cách dùng* usage note. Search works in either language.
- **My notes and Notebook:** write your own notes on any word (they save automatically). The Notebook shows all your words on one page, and you can print it or save it as a PDF.
- **CSV import/export:** bring in your spreadsheet (Words → Import CSV), or export your words with their progress (Me → Export CSV).

## Editing content
| file | what |
|---|---|
| `src/data/words.json` | Writing vocabulary: Task 1 (trends, size, speed, peaks, approximation, proportion, comparison, process/maps) and Task 2 (argument, cause/effect, problem/solution, evaluation, plus topic words: 30 core band 7.5 + 90 AWL + phrasal verbs). Idioms are in 'Speaking extras', hidden unless switched on in Progress. Fields: `writing` ([1], [2] or [1, 2]), `group`, `past` (verb past tense) |
| `src/data/passages.json` | reading passages and questions (`tfng`, `headings`, `completion`) |
| `src/data/listening.json` | listening scripts (`[speaker, line]`) and forms to complete |
| `src/data/paraphrase.json` | Paraphrase Bank entries |
| `src/data/writing1.json` | Task 1 charts (data, trend/overview/comparison questions, model answers) |
| `src/data/writing2.json` | Task 2 questions (type, paraphrases, ideas, target words, model intro) |
| `src/data/speaking.json` | Part 2 cue cards, target words, Part 3 questions |
| `src/data/upgrade.json` | basic sentences for the upgrade challenge |

In passages and listening forms, add `"word": "<word id>"` to a question whose answer is one of your deck words. Answering it then counts towards that word's spaced repetition.

Each word in `words.json`:

| field | example |
|---|---|
| `id` | `mitigate` (unique, lowercase) |
| `word`, `type` | `mitigate`, `verb` (noun / verb / adj / adv) |
| `meaning`, `vi` | English and Vietnamese meaning |
| `family`, `collocation` | `mitigation (n)`, `mitigate the effects` |
| `synonyms`, `antonyms` | arrays of strings |
| `example` | wrap the target word in `*asterisks*`, used by gap-fill |
| `topic` | Environment, Education, Technology, Government, Health, Society, Media, Data/trends, Argument |
| `set` | `core`, `AWL1`, `AWL2`, `AWL3`, `phrasal`, `idiom`, `mine` |
| `vi_note` | optional usage explanation in Vietnamese (*Cách dùng*) |
| `example_vi` | optional Vietnamese translation of the example |
| `register` | optional: `speaking` (Speaking only) or `both` |
| `speaking_q` | optional: a Speaking question to practise the phrase with |

Your progress is stored separately (keyed by `id`), so editing the JSON never wipes it.

### CSV format
Headers can be in any order and any letter case. The app also accepts files that use semicolons or tabs instead of commas:
`word, type, meaning, vietnamese meaning, word family, collocation, synonyms, antonyms, example sentence, topic, box, last reviewed, next review, vietnamese explanation, example (vietnamese), my notes`

- Separate synonyms and antonyms with `;`.
- `box` is 1 to 5, and dates can be `2026-11-22` or `22/11/2026`.
- If you give a box but no next-review date, the app works it out from the box.
- Rows for words already in your deck can carry just `word` + `box` to import your progress.

## How the spaced repetition works
Leitner boxes: Box 1 daily, 2 every 3 days, 3 weekly, 4 fortnightly, 5 monthly.
- In **flashcard reviews**, correct moves a word up one box and wrong sends it to Box 1.
- In **games**, a wrong answer still sends the word to Box 1. A correct answer only promotes the word if it's due, so games can't skip the schedule.
- Wrong answers put a word in the **Mistakes deck**. Two correct answers in a row take it out.

## Code map
```
src/data/words.json     content (editable)
src/lib/srs.js          Leitner logic and dates
src/lib/store.js        localStorage state, XP, streak, quest, backup
src/lib/quest.js        today's queues and stats
src/lib/csv.js          CSV parse/export
src/lib/questions.js    question generators (collocation, word family, speed, boss)
src/lib/proofread.js    automatic writing checks
src/screens/            one file per screen and game
```
