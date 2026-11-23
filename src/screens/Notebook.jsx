import { useState } from 'react';
import { useStore, getWords } from '../lib/store';
import { TOPICS, SETS, groupOf } from '../lib/words';
import { useRoute, back } from '../lib/router';
import { Example, Register, BoxPill } from '../components/ui';

const GROUPS = { all: 'All', academic: 'Academic words', phrasal: 'Phrasal verbs', idiom: 'Idioms', notes: '📝 With my notes', mine: 'My words' };

/** Every word on one page, bilingual, with your notes — easy to scan, print or save as PDF. */
export default function Notebook() {
  const s = useStore();
  const words = getWords(s);
  const { query } = useRoute();
  const [group, setGroup] = useState(GROUPS[query.filter] ? query.filter : 'all');
  const [topic, setTopic] = useState('All');
  const [showVi, setShowVi] = useState(true);
  const [sort, setSort] = useState('az');

  let list = words.filter((w) => {
    const g = group === 'all' || (group === 'notes' ? s.notes[w.id] : group === 'mine' ? w.custom : groupOf(w) === group);
    return g && (topic === 'All' || w.topic === topic);
  });
  if (sort === 'az') list = [...list].sort((a, b) => a.word.localeCompare(b.word));

  return (
    <div className="screen notebook">
      <div className="row between no-print">
        <h1>📒 Notebook</h1>
        <button className="icon-btn" onClick={back} aria-label="Close">✕</button>
      </div>
      <p className="muted small no-print">All your words on one page, English and Vietnamese, with your own notes. Print it or save it as a PDF to study offline.</p>
      <div className="scroller no-print">
        {Object.entries(GROUPS).map(([k, v]) => <button key={k} className={`chip-btn ${group === k ? 'on' : ''}`} onClick={() => setGroup(k)}>{v}</button>)}
      </div>
      <div className="row gap wrap no-print">
        <select className="mini-select" value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Topic">
          {['All', ...TOPICS].map((t) => <option key={t} value={t}>{t === 'All' ? 'All topics' : t}</option>)}
        </select>
        <select className="mini-select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Order">
          <option value="az">A → Z</option><option value="set">Study order</option>
        </select>
        <label className="check small"><input type="checkbox" checked={showVi} onChange={(e) => setShowVi(e.target.checked)} /> Tiếng Việt</label>
        <button className="btn primary sm push" onClick={() => window.print()}>🖨 Print / PDF</button>
      </div>
      <h2 className="print-only">IELTS Quest — {GROUPS[group]}{topic !== 'All' ? ` · ${topic}` : ''} ({list.length})</h2>
      <p className="muted small no-print">{list.length} entries</p>

      <div className="nb-list">
        {list.map((w) => (
          <article key={w.id} className="nb-entry">
            <header>
              <b className="nb-word">{w.word}</b> <i className="muted">{w.type}</i>
              <span className="nb-tags"><Register w={w} /> <span className="chip">{SETS[w.set] || w.set || 'Mine'}</span> <BoxPill p={s.progress[w.id]} /></span>
            </header>
            <p><span className="lang">EN</span>{w.meaning}</p>
            {showVi && w.vi && <p><span className="lang">VI</span>{w.vi}</p>}
            {showVi && w.vi_note && <p className="vi-note small"><b>Cách dùng:</b> {w.vi_note}</p>}
            {w.example && <p className="small nb-ex"><Example text={w.example} />{showVi && w.example_vi && <><br /><span className="muted">{w.example_vi}</span></>}</p>}
            <p className="small muted">
              {w.collocation && <>Collocation: {w.collocation}. </>}
              {w.synonyms?.length > 0 && <>≈ {w.synonyms.join(', ')}. </>}
              {w.antonyms?.length > 0 && <>≠ {w.antonyms.join(', ')}. </>}
              {w.family && w.family !== '—' && <>Family: {w.family}.</>}
            </p>
            {s.notes[w.id] && <p className="my-note small"><b>📝</b> {s.notes[w.id]}</p>}
          </article>
        ))}
        {!list.length && <p className="muted center">Nothing here yet.{group === 'notes' && ' Open any word and write in “My notes”.'}</p>}
      </div>
    </div>
  );
}
