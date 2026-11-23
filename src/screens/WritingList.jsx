import charts from '../data/writing1.json';
import prompts from '../data/writing2.json';
import { useStore } from '../lib/store';
import { go } from '../lib/router';


export default function WritingList({ task }) {
  const s = useStore();
  const items = task === 1
    ? charts.map((c) => ({ id: c.id, title: c.title, sub: `${c.kind === 'line' ? 'Line graph' : 'Bar chart'} · ${c.x[0]}–${c.x.at(-1)}`, r: s.results[`t1:${c.id}`], draft: s.drafts[`t1:${c.id}`] }))
    : prompts.map((p) => ({ id: p.id, title: p.prompt, sub: '', r: s.results[`t2:${p.id}`], draft: s.drafts[`t2:${p.id}`] }));
  const suggest = items.find((x) => !x.r) || items[0];
  return (
    <div className="screen">
      <h1>Writing Task {task}</h1>
      <p className="muted">
        {task === 1
          ? 'Each drill: choose trend language → pick the overview → comparisons → write your report section by section → compare with a model.'
          : 'Each drill: identify the question type → paraphrase → plan ideas (Why? / Example? / So what?) → optional timed essay with proofread checklist.'}
      </p>
      <ul className="list">
        {items.map((x) => (
          <li key={x.id}>
            <button className={`list-row ${suggest.id === x.id ? 'next' : ''}`} onClick={() => go(`/play/task${task}?id=${x.id}`)}>
              <span className="grow">
                <b className={task === 2 ? 't2-title' : ''}>{x.title}</b>
                <span className="muted small block">{task === 2 ? 'Essay question' : x.sub}{x.draft ? ' · draft saved' : ''}</span>
              </span>
              {x.r ? <span className={`score ${x.r.best === x.r.total ? 'full' : ''}`}>{x.r.best}/{x.r.total}</span> : <span className="chip">new</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
