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

## Editing content
All words live in `src/data/words.json`. Each entry:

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
src/screens/            Home, Practise, Words, AddWord, Me, Flashcards, Match, GapFill
```
