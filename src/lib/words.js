// Helpers for word data. Example sentences mark the target word with *asterisks*.
export const TOPICS = ['Environment', 'Education', 'Technology', 'Government', 'Health', 'Society', 'Media', 'Data/trends', 'Argument'];
export const TYPES = ['noun', 'verb', 'adj', 'adv', 'phrasal verb', 'phrase', 'conj', 'idiom'];
export const SETS = { task1: 'Task 1 vocabulary', task2: 'Task 2 vocabulary', t1: 'Task 1 vocabulary', t2: 'Task 2 vocabulary', core: 'Core 7.5', AWL1: 'AWL 1', AWL2: 'AWL 2', AWL3: 'AWL 3', phrasal: 'Phrasal verbs', idiom: 'Idioms', mine: 'My words' };
/** Display order of the Writing groups. */
export const T1_GROUPS = ['Going up', 'Going down', 'No change', 'Up and down', 'Highest & lowest', 'Size of change', 'Speed of change', 'Approximation', 'Proportion', 'Comparison', 'Describing the chart', 'Process & maps'];
export const T2_GROUPS = ['Opinion & argument', 'Cause & effect', 'Problem & solution', 'Evaluating', 'Useful phrasal verbs', 'Idioms for essays'];
export const isT1 = (w) => (w.writing || []).includes(1);
export const isT2 = (w) => (w.writing || [2]).includes(2) && !w.extra;
/** Which group a word belongs to for mixing new words: academic, phrasal or idiom. */
// Words in the same cluster can fit the same gap ("demand ___" → surged / fell), so they can't be each other's distractors.
const CLUSTERS = [['Going up', 'Going down', 'No change', 'Up and down', 'Highest & lowest'], ['Size of change', 'Speed of change', 'Approximation']];
export function sameCluster(a, b) {
  return CLUSTERS.some((c) => c.includes(a.group) && c.includes(b.group));
}
/** For mixing new words: Task 1 trend vocabulary vs everything else. */
export const groupOf = (w) => ((w.writing || []).length === 1 && w.writing[0] === 1 ? 't1' : 't2');

/** The same form of another word as the answer shows (past tense if the answer is past tense), or null. */
export function sameForm(answer, w, x) {
  const a = answer.toLowerCase();
  if (w.past && a === w.past.toLowerCase()) return x.past || null;
  return x.word;
}

export const plainExample = (s = '') => s.replace(/\*/g, '');

/** Split an example into {before, answer, after} for gap-fill. */
export function splitExample(w) {
  const m = (w.example || '').match(/^(.*?)\*(.+?)\*(.*)$/);
  if (m) return { before: m[1], answer: m[2], after: m[3] };
  // Fallback: find the word (or a form starting with it) in the sentence
  const re = new RegExp(`\\b(${w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\w*)`, 'i');
  const f = (w.example || '').match(re);
  if (f) return { before: w.example.slice(0, f.index), answer: f[1], after: w.example.slice(f.index + f[1].length) };
  return null;
}

/** Mark the word in a user-typed example if they didn't add asterisks. */
export function autoMark(example, word) {
  if (!example || example.includes('*')) return example;
  const re = new RegExp(`\\b(${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\w*)`, 'i');
  return example.replace(re, '*$1*');
}

export const slug = (s) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function shuffle(a) {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const lc = (s) => s.toLowerCase();
/** True if a and b are near-synonyms, so one can't be a distractor for the other. */
export function related(a, b) {
  return a.id === b.id || sameCluster(a, b) || (a.synonyms || []).map(lc).includes(lc(b.word)) || (b.synonyms || []).map(lc).includes(lc(a.word));
}

/** Find the deck word for a token in a passage, allowing simple inflections (hindered, mitigates, identified). */
export function findInDeck(token, words) {
  const t = token.toLowerCase();
  if (t.length < 3) return null;
  for (const w of words) {
    const base = w.word.toLowerCase();
    if (t === base) return w;
    const stems = [base, base.replace(/e$/, ''), base.replace(/y$/, 'i')];
    if (base.length >= 4 && stems.some((s) => t.startsWith(s) && t.length - s.length <= 3 && /^(s|es|d|ed|ing|ies|ied|er|ers|ly)?$/.test(t.slice(s.length)))) return w;
  }
  for (const w of words) {
    const forms = (w.family || '').toLowerCase().split(/[;,]/).map((f) => f.replace(/\(.*?\)/g, '').trim());
    if (forms.includes(t)) return w;
  }
  return null;
}
