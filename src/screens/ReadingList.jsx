import passages from '../data/passages.json';
import { useStore } from '../lib/store';
import { go } from '../lib/router';

export default function ReadingList() {
  const s = useStore();
  // Suggest the first passage you haven't done, else the one with the weakest score
  const scored = passages.map((p) => ({ p, r: s.results[`reading:${p.id}`] }));
  const suggest = scored.find((x) => !x.r) || [...scored].sort((a, b) => a.r.best / a.r.total - b.r.best / b.r.total)[0];
  return (
    <div className="screen">
      <h1>Reading</h1>
      <p className="muted">Short academic passages with real IELTS question types. Tap any word in a passage to see its card or add it to your deck.</p>
      <ul className="list">
        {scored.map(({ p, r }) => (
          <li key={p.id}>
            <button className={`list-row ${suggest?.p.id === p.id ? 'next' : ''}`} onClick={() => go(`/play/reading?id=${p.id}`)}>
              <span className="grow">
                <b>{p.title}</b>
                <span className="muted small block">{p.topic} · {p.paragraphs.join(' ').split(/\s+/).length} words · {p.questions.reduce((n, q) => n + q.items.length, 0)} questions</span>
              </span>
              {r ? <span className={`score ${r.best === r.total ? 'full' : ''}`}>{r.best}/{r.total}</span> : suggest?.p.id === p.id ? <span className="task-go">Start →</span> : <span className="chip">new</span>}
            </button>
          </li>
        ))}
      </ul>
      <p className="muted small">Passages are written for practice; some figures are illustrative. Add your own in <code>src/data/passages.json</code>.</p>
    </div>
  );
}
