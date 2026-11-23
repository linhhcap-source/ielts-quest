// Leitner spaced repetition.
// Box 1 = daily, 2 = every 3 days, 3 = weekly, 4 = fortnightly, 5 = monthly.
export const INTERVALS = [1, 3, 7, 14, 30];
export const BOX_LABELS = ['New', 'Daily', '3 days', 'Weekly', '2 weeks', 'Monthly'];

const pad = (n) => String(n).padStart(2, '0');
export const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => dateKey(new Date());
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d + n));
}

/** Monday of the current week, as YYYY-MM-DD (weeks run Monday–Sunday). */
export function weekStart(day = today()) {
  const [y, m, d] = day.split('-').map(Number);
  const dow = (new Date(y, m - 1, d).getDay() + 6) % 7;
  return addDays(day, -dow);
}

export const isDue = (p, day = today()) => !!p && p.box > 0 && p.next <= day;

/**
 * Apply one answer to a word's progress record.
 * source 'review' (flashcards / due queue): correct moves up a box, wrong goes to Box 1.
 * source 'game': wrong always goes to Box 1; correct only promotes if the word is due,
 *   so playing games can't skip the spacing schedule.
 * A wrong answer puts the word in the Mistakes deck; 2 correct answers in a row take it out.
 */
export function applyAnswer(p, correct, source = 'review', day = today()) {
  const cur = p ? { ...p } : { box: 0, right: 0, wrong: 0, run: 0, mistake: false, intro: null };
  const isNew = !p || cur.box === 0;

  if (correct) {
    cur.right += 1;
    cur.run += 1;
    if (cur.mistake && cur.run >= 2) cur.mistake = false;
    const promote = source === 'review' || (!isNew && cur.next <= day);
    if (!promote) {
      if (isNew) return p; // a lucky game answer on an unseen word doesn't enrol it
      cur.last = day;
      return cur;
    }
    cur.box = Math.min(5, cur.box + 1);
  } else {
    cur.wrong += 1;
    cur.run = 0;
    cur.mistake = true;
    cur.box = 1;
  }
  if (isNew) cur.intro = day;
  cur.last = day;
  cur.next = addDays(day, INTERVALS[cur.box - 1]);
  return cur;
}
