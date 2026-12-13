// Question generators shared by the collocation, word-family, speed-round and boss games.
import { splitExample, shuffle, related, sameForm } from './words';

const lc = (s) => (s || '').toLowerCase();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const sameType = (w, words) => words.filter((x) => x.type === w.type && !related(x, w));
const pick = (arr, n) => shuffle(arr).slice(0, n);

function mc(kind, w, prompt, answer, distractors, explain) {
  const opts = [...new Set([answer, ...distractors.filter((d) => lc(d) !== lc(answer))])].slice(0, 4);
  if (opts.length < 3) return null;
  return { kind, w, prompt, answer, options: shuffle(opts), explain };
}

/** "What does X mean?" */
export function qMeaning(w, words) {
  return mc('meaning', w, `What does *${w.word}* mean?`, w.meaning, pick(sameType(w, words), 3).map((x) => x.meaning), w.vi);
}
/** Definition → word */
export function qReverse(w, words) {
  return mc('meaning', w, `Which word means: “${w.meaning}”?`, w.word, pick(sameType(w, words), 3).map((x) => x.word), w.vi);
}
/** Closest synonym */
export function qSynonym(w, words) {
  if (!w.synonyms?.length) return null;
  const own = new Set([w.word, ...w.synonyms, ...(w.antonyms || [])].map(lc));
  const others = shuffle(words.filter((x) => x.id !== w.id && !related(x, w)).flatMap((x) => x.synonyms || [])).filter((x) => !own.has(lc(x)));
  return mc('synonym', w, `Which is closest in meaning to *${w.word}*?`, shuffle(w.synonyms)[0], others.slice(0, 3), `${w.word} ≈ ${w.synonyms.join(', ')}`);
}
/** Gap-fill in the example sentence */
export function qGap(w, words) {
  const g = splitExample(w);
  if (!g) return null;
  const ds = shuffle(sameType(w, words)).map((x) => sameForm(g.answer, w, x)).filter(Boolean).slice(0, 3);
  return mc('meaning', w, `${g.before}_____${g.after}`, g.answer, ds, w.meaning);
}

/** "_____ the effects" → mitigate. Uses the first collocation that contains the word. */
export function qColloc(w, words) {
  if (!w.collocation) return null;
  const stem = esc(lc(w.word).replace(/e$/, ''));
  for (const c of shuffle(w.collocation.split('/').map((x) => x.trim()))) {
    const re = new RegExp(`\\b${stem}[a-z]*\\b`, 'i');
    const m = c.match(re);
    if (!m || c.trim().split(/\s+/).length < 2 || lc(m[0]) !== lc(w.word)) continue; // inflected forms would give the answer away
    const context = c.replace(re, ' ').toLowerCase().split(/\s+/).filter(Boolean);
    const VAGUE = new Set(['a', 'an', 'the', 'to', 'of', 'in', 'is', 'be', 'it', 'that', 'become', 'becomes', 'remain', 'very', 'highly', 'increasingly', 'something', 'sb', 'sth', 'render', 'with', 'for', 'on']);
    if (context.every((x) => VAGUE.has(x) || x.endsWith('ly'))) continue; // any adjective would fit — ambiguous
    const prompt = c.replace(re, '_____');
    return mc('collocation', w, prompt, m[0], pick(sameType(w, words), 3).map((x) => x.word), `${c} — ${w.meaning}`);
  }
  return null;
}

const POS = { n: 'noun', v: 'verb', adj: 'adjective', adv: 'adverb' };
/** Parse "hindrance (n); unhindered (adj)" -> [{form, pos}] */
export function familyForms(w) {
  const out = [];
  const re = /([A-Za-z][A-Za-z-]*(?: [a-z]+)?)\s*\((n|v|adj|adv)(?:\/(?:n|v|adj|adv))?[^)]*\)/g;
  let m;
  while ((m = re.exec(w.family || ''))) out.push({ form: m[1].trim(), pos: POS[m[2]] });
  return out.filter((f) => lc(f.form) !== lc(w.word) && !f.form.includes(' '));
}
/** Typed: "Change hinder into a noun." */
export function qFamily(w) {
  const forms = familyForms(w);
  if (!forms.length) return null;
  const t = shuffle(forms)[0];
  const accept = forms.filter((f) => f.pos === t.pos).map((f) => f.form);
  const from = { verb: 'verb', adj: 'adjective', noun: 'noun', adv: 'adverb' }[w.type] || w.type;
  return { kind: 'word form', w, typed: true, prompt: `Change *${w.word}* (${from}) into ${/^[aeiou]/.test(t.pos) ? 'an' : 'a'} ${t.pos}.`, answer: t.form, accept, hint: `${t.form[0]}${'_'.repeat(t.form.length - 1)} (${t.form.length} letters)`, explain: w.family };
}

/** Build n questions from a pool of words using the given generators (round-robin, skipping ones that don't apply). */
export function buildQuiz(pool, words, gens, n) {
  const out = [];
  const used = new Set();
  let g = 0;
  for (const w of pool) {
    if (out.length >= n) break;
    for (let k = 0; k < gens.length; k++) {
      const q = gens[(g + k) % gens.length](w, words);
      if (q) { out.push(q); used.add(w.id); g++; break; }
    }
  }
  return out;
}
