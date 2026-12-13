import { useState } from 'react';
import data from '../data/linking.json';
import { useStore, addXp, finishSession, XP } from '../lib/store';
import { shuffle } from '../lib/words';
import { go } from '../lib/router';
import { GameHeader, Summary, SpeakButton } from '../components/ui';

/** Linking words bank (from the class handout, with corrections) */
export default function Linking() {
  const s = useStore();
  const showVi = s.settings.guideVi !== false;
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const cats = data.categories
    .filter((c) => cat === 'all' || c.id === cat)
    .map((c) => ({ ...c, items: c.items.filter((i) => !needle || [i.en, i.vi, i.note].some((x) => x?.toLowerCase().includes(needle))) }))
    .filter((c) => c.items.length);

  return (
    <div className="screen">
      <div className="row between">
        <h1>🔗 Linking words</h1>
        <button className="btn primary sm" onClick={() => go('/play/linking')}>Quiz me</button>
      </div>
      <p className="muted small">{data.source} <span className="chip warn">informal</span> = avoid in essays.</p>
      <input className="search" type="search" placeholder="Search English or tiếng Việt…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search linking words" />
      <div className="scroller">
        <button className={`chip-btn ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>All</button>
        {data.categories.map((c) => <button key={c.id} className={`chip-btn ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>{c.title}</button>)}
      </div>
      {cats.map((c) => (
        <section key={c.id} className="card link-cat">
          <h3>{c.title} {showVi && <span className="muted small">· {c.vi}</span>}</h3>
          <ul>
            {c.items.map((i) => (
              <li key={i.en}>
                <div className="row between">
                  <b>{i.en}</b>
                  <span className="row gap">{i.informal && <span className="chip warn">informal</span>}<SpeakButton small text={i.en.replace(/[·/]/g, ',').replace(/\+.*$/, '')} /></span>
                </div>
                {showVi && <span className="muted small">{i.vi}</span>}
                {i.note && <p className={`small link-note ${i.note.startsWith('✎') ? 'fix' : ''}`}>{i.note}</p>}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!cats.length && <p className="muted center">Nothing matches.</p>}
    </div>
  );
}

export function LinkingQuiz() {
  const [qs] = useState(() => shuffle(data.quiz).slice(0, 10).map((x) => ({ ...x, options: shuffle(x.options) })));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [right, setRight] = useState(0);
  const [xp, setXp] = useState(0);
  const [end, setEnd] = useState(null);
  const q = qs[i];

  function pick(o) {
    if (picked) return;
    setPicked(o);
    if (o === q.a) { setRight((r) => r + 1); addXp(XP.right); setXp((x) => x + XP.right); }
  }
  function next() {
    if (i + 1 >= qs.length) setEnd(finishSession(null));
    else { setI(i + 1); setPicked(null); }
  }
  if (end) return <div className="screen"><Summary title="Linking words quiz" right={right} total={qs.length} xp={xp} bonus={end.bonus} onAgain={() => go(`/play/linking?r=${Date.now()}`)} /></div>;

  const [before, after] = q.q.split('___');
  return (
    <div className="screen game">
      <GameHeader title="Linking words" done={i + (picked ? 1 : 0)} total={qs.length} xp={xp} />
      <p className="eyebrow">Question {i + 1} of {qs.length}</p>
      <p className="muted small">Choose the linking word that fits.</p>
      <div className="card sentence">
        <p>{before}<span className={`blank ${picked ? (picked === q.a ? 'ok' : 'bad') : ''} ${picked ? 'filled' : ''}`}>{picked ? q.a : '______'}</span>{after}</p>
      </div>
      <div className="options">
        {q.options.map((o) => {
          const st = !picked ? '' : o === q.a ? 'ok' : o === picked ? 'bad' : 'dim';
          return <button key={o} className={`option ${st}`} disabled={!!picked} onClick={() => pick(o)}>{o}</button>;
        })}
      </div>
      {picked && (
        <div className={`feedback ${picked === q.a ? 'ok' : 'bad'}`}>
          <b>{picked === q.a ? '✓ Correct' : `✗ ${q.a}`}</b>
          {q.why && <p className="small">{q.why}</p>}
          <button className="btn primary block" onClick={next} autoFocus>{i + 1 >= qs.length ? 'Finish' : 'Next →'}</button>
        </div>
      )}
    </div>
  );
}
