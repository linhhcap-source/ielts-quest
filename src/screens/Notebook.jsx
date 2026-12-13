import { Fragment, useState } from 'react';
import { useStore, getWords } from '../lib/store';
import { TOPICS, T1_GROUPS, T2_GROUPS, isT1, isT2 } from '../lib/words';
import { useRoute, back } from '../lib/router';
import { Example, Register, BoxPill } from '../components/ui';

const GROUPS = { t1: '📈 Task 1 vocabulary', t2: '✍️ Task 2 vocabulary', all: 'All', notes: '📝 With my notes', mine: 'My words' };

/** Every word on one page, bilingual, with your notes — easy to scan, print or save as PDF. */
export default function Notebook() {
  const s = useStore();
  const words = getWords(s);
  const { query } = useRoute();
  const [group, setGroup] = useState(GROUPS[query.filter] ? query.filter : 't1');
  const [topic, setTopic] = useState('All');
  const [showVi, setShowVi] = useState(true);
  const [sort, setSort] = useState('group');

  let list = words.filter((w) => {
    const g = group === 'all' || (group === 'notes' ? s.notes[w.id] : group === 'mine' ? w.custom : group === 't1' ? isT1(w) : group === 't2' ? isT2(w) : false);
    return g && (topic === 'All' || w.topic === topic);
  });
  if (sort === 'az') list = [...list].sort((a, b) => a.word.localeCompare(b.word));
  const order = [...(group === 't2' ? T2_GROUPS : T1_GROUPS), ...(group === 't2' ? T1_GROUPS : T2_GROUPS)];
  const rank = (w) => { const i = order.indexOf(w.group); return i < 0 ? 99 : i; };
  if (sort === 'group') list = [...list].sort((a, b) => rank(a) - rank(b));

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
          <option value="group">By group</option><option value="az">A → Z</option><option value="set">Study order</option>
        </select>
        <label className="check small"><input type="checkbox" checked={showVi} onChange={(e) => setShowVi(e.target.checked)} /> Tiếng Việt</label>
        <button className="btn primary sm push" onClick={() => window.print()}>🖨 Print / PDF</button>
      </div>
      <h2 className="print-only">IELTS Quest — {GROUPS[group]}{topic !== 'All' ? ` · ${topic}` : ''} ({list.length})</h2>
      <p className="muted small no-print">{list.length} entries</p>

      <div className="nb-list">
        {list.map((w, k) => (
          <Fragment key={w.id}>
          {sort === 'group' && w.group !== list[k - 1]?.group && <h3 className="nb-group">{w.group}</h3>}
          <article className="nb-entry">
            <header>
              <b className="nb-word">{w.word}</b> <i className="muted">{w.type}{w.past ? ` · past: ${w.past}` : ''}</i>
              <span className="nb-tags"><Register w={w} /> <span className="chip">{w.group || 'Mine'}</span> <BoxPill p={s.progress[w.id]} /></span>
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
          </Fragment>
        ))}
        {!list.length && <p className="muted center">Nothing here yet.{group === 'notes' && ' Open any word and write in “My notes”.'}</p>}
      </div>
    </div>
  );
}
