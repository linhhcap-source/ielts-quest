import { useState } from 'react';
import { useStore, getWords, deleteCustomWord, resetWordProgress, isBuiltIn } from '../lib/store';
import { TOPICS } from '../lib/words';
import { isDue } from '../lib/srs';
import { useRoute, go } from '../lib/router';
import { BoxPill, WordDetail } from '../components/ui';

const FILTERS = { all: 'All', due: 'Due', learning: 'Learning', mastered: 'Mastered', mistakes: 'Mistakes', new: 'New', custom: 'Mine' };

export default function Words() {
  const s = useStore();
  const words = getWords(s);
  const { query } = useRoute();
  const [q, setQ] = useState('');
  const [topic, setTopic] = useState('All');
  const [filter, setFilter] = useState(query.filter || 'all');
  const [open, setOpen] = useState(null);

  const test = {
    all: () => true,
    due: (w, p) => isDue(p),
    learning: (w, p) => p && p.box < 5,
    mastered: (w, p) => p?.box >= 5,
    mistakes: (w, p) => p?.mistake,
    new: (w, p) => !p,
    custom: (w) => w.custom,
  }[filter];
  const needle = q.trim().toLowerCase();
  const list = words.filter((w) => {
    const p = s.progress[w.id];
    return test(w, p) && (topic === 'All' || w.topic === topic) &&
      (!needle || w.word.toLowerCase().includes(needle) || w.meaning?.toLowerCase().includes(needle) || w.vi?.toLowerCase().includes(needle));
  });
  const ow = open && words.find((w) => w.id === open);

  return (
    <div className="screen">
      <div className="row between">
        <h1>Words <span className="muted small">{words.length}</span></h1>
        <div className="row gap">
          <button className="btn ghost sm" onClick={() => go('/words/import')}>Import CSV</button>
          <button className="btn primary sm" onClick={() => go('/words/add')}>+ Add</button>
        </div>
      </div>
      <input className="search" type="search" placeholder="Search word, meaning or nghĩa…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search words" />
      <div className="scroller" role="tablist" aria-label="Status">
        {Object.entries(FILTERS).map(([k, v]) => <button key={k} className={`chip-btn ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>{v}</button>)}
      </div>
      <div className="scroller" aria-label="Topic">
        {['All', ...TOPICS, ...[...new Set(words.map((w) => w.topic))].filter((t) => t && !TOPICS.includes(t))].map((t) => <button key={t} className={`chip-btn ${topic === t ? 'on' : ''}`} onClick={() => setTopic(t)}>{t}</button>)}
      </div>

      <ul className="word-list">
        {list.map((w) => (
          <li key={w.id}>
            <button className="word-row" onClick={() => setOpen(w.id)}>
              <span><b>{w.word}</b> <span className="muted small">{w.type}</span><br /><span className="muted small">{w.vi || w.meaning}</span></span>
              <BoxPill p={s.progress[w.id]} />
            </button>
          </li>
        ))}
        {!list.length && <li className="muted center">No words match.</li>}
      </ul>

      {ow && (
        <div className="sheet-backdrop" onClick={() => setOpen(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={ow.word} onClick={(e) => e.stopPropagation()}>
            <WordDetail w={ow} p={s.progress[ow.id]} />
            <div className="row gap wrap">
              <button className="btn ghost sm" onClick={() => go(`/words/add?id=${encodeURIComponent(ow.id)}`)}>Edit</button>
              {s.progress[ow.id] && <button className="btn ghost sm" onClick={() => resetWordProgress(ow.id)}>Reset progress</button>}
              {ow.custom && (isBuiltIn(ow.id)
                ? <button className="btn ghost sm" onClick={() => deleteCustomWord(ow.id)}>Undo my edits</button>
                : <button className="btn ghost sm danger" onClick={() => { if (confirm(`Delete "${ow.word}"?`)) { deleteCustomWord(ow.id); setOpen(null); } }}>Delete</button>)}
              <button className="btn primary sm push" onClick={() => setOpen(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
