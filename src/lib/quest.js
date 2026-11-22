// Builds today's practice queues from words + progress.
import { today, isDue } from './srs';
import { shuffle } from './words';

export function dueWords(words, s) {
  const t = today();
  return words
    .filter((w) => isDue(s.progress[w.id], t))
    .sort((a, b) => {
      const pa = s.progress[a.id], pb = s.progress[b.id];
      return (pb.mistake - pa.mistake) || (pa.box - pb.box) || pa.next.localeCompare(pb.next);
    });
}

export function newWordsToday(words, s) {
  const t = today();
  const introduced = Object.values(s.progress).filter((p) => p.intro === t).length;
  const quota = Math.max(0, s.settings.newPerDay - introduced);
  return words.filter((w) => !s.progress[w.id]).slice(0, quota);
}

/** Today's flashcard queue: due words (capped) then new words. */
export function reviewQueue(words, s) {
  return [...dueWords(words, s).slice(0, s.settings.reviewCap), ...newWordsToday(words, s)];
}

export const mistakeWords = (words, s) => words.filter((w) => s.progress[w.id]?.mistake);

/** Words for games: prefer words you've started learning, weakest first, topped up with others. */
export function practicePool(words, s, n, filter = () => true) {
  const pool = words.filter(filter);
  const seen = shuffle(pool.filter((w) => s.progress[w.id])).sort((a, b) => {
    const pa = s.progress[a.id], pb = s.progress[b.id];
    return (pb.mistake - pa.mistake) || (pa.box - pb.box);
  });
  const weakFirst = [...seen.slice(0, Math.ceil(n * 0.7)), ...shuffle(seen.slice(Math.ceil(n * 0.7)))];
  const unseen = shuffle(pool.filter((w) => !s.progress[w.id]));
  return [...weakFirst, ...unseen].slice(0, n);
}

export function stats(words, s) {
  const t = today();
  let due = 0, learning = 0, mastered = 0, mistakes = 0;
  for (const w of words) {
    const p = s.progress[w.id];
    if (!p) continue;
    if (isDue(p, t)) due++;
    if (p.box >= 5) mastered++; else learning++;
    if (p.mistake) mistakes++;
  }
  return { total: words.length, due, learning, mastered, mistakes, unseen: words.length - learning - mastered };
}
