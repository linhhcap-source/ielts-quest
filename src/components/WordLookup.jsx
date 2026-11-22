import { useState } from 'react';
import { useStore, getWords, saveCustomWord, queueLearnNext } from '../lib/store';
import { findInDeck, slug, autoMark, TYPES } from '../lib/words';
import { WordDetail, Sheet, BoxPill } from './ui';

/** Bottom sheet shown when you tap a word in a passage: its card if it's in your deck, a quick-add form if not. */
export default function WordLookup({ token, sentence, topic, onClose }) {
  const s = useStore();
  const words = getWords(s);
  const w = findInDeck(token, words);
  const [f, setF] = useState({ word: token.toLowerCase(), type: 'noun', meaning: '', vi: '' });
  const [saved, setSaved] = useState(false);

  if (saved) {
    return (
      <Sheet label="Added" onClose={onClose}>
        <h2>Added “{f.word}” ✓</h2>
        <p className="muted">It's at the front of your new-word queue. You can add synonyms and collocations later in Words.</p>
        <button className="btn primary" onClick={onClose}>Back to the passage</button>
      </Sheet>
    );
  }

  if (w) {
    const p = s.progress[w.id];
    const queued = s.learnNext.includes(w.id);
    return (
      <Sheet label={w.word} onClose={onClose}>
        <WordDetail w={w} p={p} />
        <div className="row gap wrap">
          {p ? <span className="muted small">Already learning: <BoxPill p={p} /></span>
            : queued ? <span className="note">Queued — it'll be in your next new-word batch.</span>
            : <button className="btn primary sm" onClick={() => queueLearnNext(w.id)}>+ Learn this next</button>}
          <button className="btn ghost sm push" onClick={onClose}>Close</button>
        </div>
      </Sheet>
    );
  }

  function save(e) {
    e.preventDefault();
    const word = f.word.trim();
    if (!word || !f.meaning.trim()) return;
    const id = slug(word);
    saveCustomWord({ id, word, type: f.type, meaning: f.meaning.trim(), vi: f.vi.trim(), family: '', collocation: '',
      synonyms: [], antonyms: [], example: autoMark(sentence, word), topic: topic || 'Society', set: 'mine' });
    queueLearnNext(id);
    setSaved(true);
  }

  return (
    <Sheet label={`Add ${token}`} onClose={onClose}>
      {(
        <form className="form" onSubmit={save}>
          <h2>“{token}” isn't in your deck</h2>
          <p className="wd-example small">{sentence}</p>
          <label>Word (base form)<input value={f.word} onChange={(e) => setF({ ...f, word: e.target.value })} autoCapitalize="off" /></label>
          <div className="row gap">
            <label className="grow">Type<select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
          </div>
          <label>Meaning (English) *<input value={f.meaning} onChange={(e) => setF({ ...f, meaning: e.target.value })} required autoFocus /></label>
          <label>Vietnamese meaning<input value={f.vi} onChange={(e) => setF({ ...f, vi: e.target.value })} /></label>
          <div className="row gap">
            <button type="button" className="btn ghost grow" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn primary grow">Add to my deck</button>
          </div>
        </form>
      )}
    </Sheet>
  );
}
