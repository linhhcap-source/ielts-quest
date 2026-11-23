// Builds today's practice queues from words + progress.
import { today, isDue } from './srs';
import { shuffle, groupOf } from './words';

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
  const fresh = words.filter((w) => !s.progress[w.id]);
  const first = (s.learnNext || []).map((id) => fresh.find((w) => w.id === id)).filter(Boolean);
  // Mix the rest: mostly academic words, with phrasal verbs and idioms sprinkled in
  const pools = { academic: [], phrasal: [], idiom: [] };
  fresh.filter((w) => !first.includes(w)).forEach((w) => pools[groupOf(w)].push(w));
  const PATTERN = ['academic', 'phrasal', 'academic', 'academic', 'idiom', 'academic', 'phrasal', 'academic'];
  const mixed = [];
  for (let i = 0; mixed.length < fresh.length - first.length; i++) {
    const g = PATTERN[i % PATTERN.length];
    const w = pools[g].shift() || pools.academic.shift() || pools.phrasal.shift() || pools.idiom.shift();
    if (w) mixed.push(w);
  }
  return [...first, ...mixed].slice(0, quota);
}

// The quest's third task rotates through test-format drills, one per day.
export const DRILLS = {
  reading: { icon: '📖', title: 'Reading mini-passage', sub: 'T/F/NG, headings, completion · ~6 min', to: '/reading?quest=1' },
  gap: { icon: '📝', title: 'Academic gap-fill', sub: '10 test-style sentences', to: '/play/gap' },
  dictation: { icon: '🎧', title: 'Listening dictation', sub: 'Hear it, type it, spelling counts', to: '/play/dictation?mode=word' },
  notes: { icon: '🗒', title: 'Listening note completion', sub: 'Fill in a form while you listen', to: '/listening?quest=1' },
};
export function todaysDrill(day = today()) {
  const [y, m, d] = day.split('-').map(Number);
  const n = Math.round(Date.UTC(y, m - 1, d) / 86400000);
  return ['reading', 'gap', 'dictation', 'notes'][n % 4];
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
