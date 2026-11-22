import { useState } from 'react';
import { getState, getWords, saveCustomWord } from '../lib/store';
import { TOPICS, TYPES, slug, autoMark } from '../lib/words';
import { back } from '../lib/router';

const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

export default function AddWord({ id }) {
  const existing = id ? getWords(getState()).find((w) => w.id === id) : null;
  const [f, setF] = useState(() => existing ? {
    ...existing, synonyms: (existing.synonyms || []).join(', '), antonyms: (existing.antonyms || []).join(', '),
  } : { word: '', type: 'verb', meaning: '', vi: '', family: '', collocation: '', synonyms: '', antonyms: '', example: '', topic: 'Society' });
  const [msg, setMsg] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function save(e, another) {
    e.preventDefault();
    const word = f.word.trim();
    if (!word || !f.meaning.trim()) return setMsg('Word and meaning are required.');
    const newId = existing?.id || slug(word);
    if (!existing && getWords(getState()).some((w) => w.id === newId)) return setMsg(`"${word}" is already in your deck.`);
    saveCustomWord({
      id: newId, word, type: f.type, meaning: f.meaning.trim(), vi: f.vi.trim(), family: f.family.trim(),
      collocation: f.collocation.trim(), synonyms: list(f.synonyms), antonyms: list(f.antonyms),
      example: autoMark(f.example.trim(), word), topic: f.topic, set: existing?.set || 'mine',
    });
    if (another) {
      setMsg(`Saved "${word}". Add the next one.`);
      setF({ ...f, word: '', meaning: '', vi: '', family: '', collocation: '', synonyms: '', antonyms: '', example: '' });
    } else back();
  }

  return (
    <div className="screen">
      <div className="row between">
        <h1>{existing ? `Edit “${existing.word}”` : 'Add a word'}</h1>
        <button className="icon-btn" onClick={back} aria-label="Close">✕</button>
      </div>
      <form className="form" onSubmit={(e) => save(e, false)}>
        <label>Word *<input value={f.word} onChange={set('word')} disabled={!!existing} autoCapitalize="off" required /></label>
        <div className="row gap">
          <label className="grow">Type<select value={f.type} onChange={set('type')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label className="grow">Topic<select value={f.topic} onChange={set('topic')}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></label>
        </div>
        <label>Meaning (English) *<input value={f.meaning} onChange={set('meaning')} required /></label>
        <label>Vietnamese meaning<input value={f.vi} onChange={set('vi')} /></label>
        <label>Example sentence<textarea rows="2" value={f.example} onChange={set('example')} placeholder="The word is detected automatically, or wrap it like *this*" /></label>
        <label>Collocation<input value={f.collocation} onChange={set('collocation')} placeholder="e.g. mitigate the effects" /></label>
        <label>Synonyms<input value={f.synonyms} onChange={set('synonyms')} placeholder="comma, separated" /></label>
        <label>Antonyms<input value={f.antonyms} onChange={set('antonyms')} placeholder="comma, separated" /></label>
        <label>Word family<input value={f.family} onChange={set('family')} placeholder="e.g. mitigation (n); mitigating (adj)" /></label>
        {msg && <p className="note">{msg}</p>}
        <div className="row gap">
          {!existing && <button type="button" className="btn ghost grow" onClick={(e) => save(e, true)}>Save &amp; add another</button>}
          <button type="submit" className="btn primary grow">Save</button>
        </div>
      </form>
    </div>
  );
}
