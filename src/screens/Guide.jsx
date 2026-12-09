import g1 from '../data/guide-task1.json';
import g2 from '../data/guide-task2.json';
import { useStore, saveResult, updateSettings } from '../lib/store';
import { go, back } from '../lib/router';
import { Block } from '../components/Blocks';

export const GUIDES = { 1: g1, 2: g2 };

export default function Guide({ task = '1', lesson }) {
  const s = useStore();
  const g = GUIDES[task] || g1;
  const showVi = s.settings.guideVi !== false;
  const read = (id) => !!s.results[`guide${task}:${id}`];
  const idx = g.lessons.findIndex((l) => l.id === lesson);
  const L = g.lessons[idx];
  const toggle = <label className="check small"><input type="checkbox" checked={showVi} onChange={(e) => updateSettings({ guideVi: e.target.checked })} /> Tiếng Việt</label>;

  if (!L) {
    const n = g.lessons.filter((l) => read(l.id)).length;
    const next = g.lessons.find((l) => !read(l.id)) || g.lessons[0];
    return (
      <div className="screen">
        <div className="row between"><h1>📘 {g.title}</h1><button className="icon-btn" onClick={back} aria-label="Close">✕</button></div>
        <p className="muted">{g.intro}</p>
        <div className="bar"><div style={{ width: `${(n / g.lessons.length) * 100}%` }} /></div>
        <p className="small muted">{n} of {g.lessons.length} lessons read</p>
        <ul className="list">
          {g.lessons.map((l) => (
            <li key={l.id}>
              <button className={`list-row ${next.id === l.id ? 'next' : ''}`} onClick={() => go(`/guide?t=${task}&l=${l.id}`)}>
                <span className="grow"><b>{l.title}</b>{showVi && <span className="muted small block">{l.vi_title}</span>}</span>
                {read(l.id) ? <span className="score full">✓</span> : next.id === l.id ? <span className="task-go">Start →</span> : null}
              </button>
            </li>
          ))}
        </ul>
        <button className="btn ghost" onClick={() => go(`/guide?t=${task === '1' ? 2 : 1}`)}>{task === '1' ? 'Task 2 guide →' : '← Task 1 guide'}</button>
      </div>
    );
  }

  const nextL = g.lessons[idx + 1];
  function done(to) { saveResult(`guide${task}:${L.id}`, 1, 1); go(to); }

  return (
    <div className="screen guide">
      <header className="row between">
        <button className="btn ghost sm" onClick={() => go(`/guide?t=${task}`)}>← All lessons</button>
        {toggle}
      </header>
      <p className="eyebrow">Task {task} · lesson {idx + 1} of {g.lessons.length}</p>
      <h1 className="g-title">{L.title.replace(/^\d+\.\s*/, '')}</h1>
      {showVi && <p className="muted g-vi-title">{L.vi_title}</p>}
      <article className="card g-body">
        {L.blocks.map((b, i) => <Block key={`${L.id}-${i}`} b={b} showVi={showVi} />)}
      </article>
      <div className="row gap">
        {idx > 0 && <button className="btn ghost" onClick={() => go(`/guide?t=${task}&l=${g.lessons[idx - 1].id}`)}>←</button>}
        {nextL
          ? <button className="btn primary grow" onClick={() => done(`/guide?t=${task}&l=${nextL.id}`)}>Next: {nextL.title.replace(/^\d+\.\s*/, '')} →</button>
          : <button className="btn primary grow" onClick={() => done(task === '1' ? '/writing1' : '/writing2')}>Finish · start practising →</button>}
      </div>
    </div>
  );
}
