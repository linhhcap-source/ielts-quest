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
- **Today's quest:** review due words, a synonym sprint, and a format drill that rotates daily (reading, gap-fill, dictation, note completion). +50 XP for all three.
- **Vocabulary:** flashcards, synonym/antonym sprint, gap-fill (multiple choice or typed), Mistakes deck.
- **Reading:** short academic passages with True/False/Not Given, matching headings and sentence completion. Tap any word to see its card or add it to your deck.
- **Listening:** word and sentence dictation, plus form and note completion read aloud by the browser's text-to-speech.
- **Paraphrase Bank:** common IELTS question words with synonyms, antonyms and example paraphrases, plus a quiz.
- **CSV import/export:** bring in your spreadsheet (Words → Import CSV), or export your words with their progress (Me → Export CSV).

## Editing content
| file | what |
|---|---|
| `src/data/words.json` | vocabulary (120 words: 30 core band 7.5 + 90 from AWL sublists 1–3) |
| `src/data/passages.json` | reading passages and questions (`tfng`, `headings`, `completion`) |
| `src/data/listening.json` | listening scripts (`[speaker, line]`) and forms to complete |
| `src/data/paraphrase.json` | Paraphrase Bank entries |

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
| `set` | `core`, `AWL1`, `AWL2`, `AWL3`, `mine` |

Your progress is stored separately (keyed by `id`), so editing the JSON never wipes it.

### CSV format
Headers can be in any order and any letter case. The app also accepts files that use semicolons or tabs instead of commas:
`word, type, meaning, vietnamese meaning, word family, collocation, synonyms, antonyms, example sentence, topic, box, last reviewed, next review`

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
src/screens/            one file per screen and game
```
