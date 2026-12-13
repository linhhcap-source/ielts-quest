import { useState } from 'react';
import { go } from '../lib/router';
import { addXp, XP } from '../lib/store';

/** **bold**, *italic* and line breaks */
export function Rich({ text }) {
  return (text || '').split('\n').map((line, li) => (
    <span key={li}>{li > 0 && <br />}{line.split(/(\*\*.+?\*\*|\*[^*]+?\*)/).map((p, i) => (
      p.startsWith('**') && p.endsWith('**') && p.length > 4 ? <b key={i}>{p.slice(2, -2)}</b>
        : p.startsWith('*') && p.endsWith('*') && p.length > 2 ? <i key={i}>{p.slice(1, -1)}</i> : p))}</span>
  ));
}
/** Template with [slots] highlighted */
function Slots({ text }) {
  return text.split('\n').map((line, li) => (
    <div key={li} className="tpl-line">{line.split(/(\[[^\]]+\])/).map((p, i) => (i % 2 ? <span key={i} className="slot">{p.slice(1, -1)}</span> : p))}</div>
  ));
}

function Quiz({ b }) {
  const [pick, setPick] = useState(null);
  return (
    <div className="g-quiz">
      <p className="g-quiz-q">❓ <Rich text={b.q} /></p>
      <div className="options one-col">
        {b.options.map((o) => {
          const st = pick == null ? '' : o === b.a ? 'ok' : o === pick ? 'bad' : 'dim';
          return <button key={o} className={`option left ${st}`} disabled={pick != null} onClick={() => { setPick(o); if (o === b.a) addXp(XP.right); }}>{o}</button>;
        })}
      </div>
      {pick != null && <p className={`small g-why ${pick === b.a ? 'good-text' : 'bad-text'}`}>{pick === b.a ? '✓ ' : '✗ '}<Rich text={b.why} /></p>}
    </div>
  );
}

export function Annotated({ b }) {
  const [tag, setTag] = useState(null);
  const used = [...new Set(b.parts.flatMap((p) => p.segs.map((s) => s[1]).filter(Boolean)))];
  return (
    <div className="annot">
      <div className="annot-legend">
        {used.map((t) => <button key={t} className={`tagchip t-${t} ${tag === t ? 'on' : ''}`} onClick={() => setTag(tag === t ? null : t)}>{b.tags[t].label}</button>)}
      </div>
      <div className="annot-explain" role="status">{tag ? <><b>{b.tags[tag].label}:</b> {b.tags[tag].explain}</> : <span className="muted">Tap a highlighted part or a label above.</span>}</div>
      {b.parts.map((p) => (
        <div key={p.label} className="annot-part">
          <span className="eyebrow">{p.label}</span>
          <p>{p.segs.map(([t, k], i) => (k
            ? <span key={i} className={`aseg t-${k} ${tag && tag !== k ? 'faded' : ''}`} onClick={() => setTag(k)} title={b.tags[k].label}>{t}</span>
            : <span key={i} className={tag ? 'faded' : ''}>{t}</span>))}</p>
        </div>
      ))}
    </div>
  );
}

function Checklist({ items }) {
  const [on, setOn] = useState({});
  return (
    <ul className="g-check">
      {items.map((it, i) => <li key={i}><label className="check"><input type="checkbox" checked={!!on[i]} onChange={(e) => setOn({ ...on, [i]: e.target.checked })} /> {it}</label></li>)}
    </ul>
  );
}

export function Block({ b, showVi }) {
  switch (b.type) {
    case 'p': return <p><Rich text={b.text} /></p>;
    case 'vi': return showVi ? <p className="vi-note"><b>🇻🇳 Tóm tắt:</b> {b.text}</p> : null;
    case 'tip': return <p className="g-tip">💡 <Rich text={b.text} /></p>;
    case 'list': return <ul>{b.items.map((x, i) => <li key={i}><Rich text={x} /></li>)}</ul>;
    case 'steps': return <ol className="g-steps">{b.items.map((x, i) => <li key={i}><b>{x.title}</b><span><Rich text={x.text} /></span></li>)}</ol>;
    case 'template': return <div className="g-template"><span className="eyebrow">{b.label}</span><Slots text={b.text} /></div>;
    case 'example': return <div className="g-example"><span className="eyebrow">{b.label}</span><p><Rich text={b.text} /></p></div>;
    case 'table': return (
      <div className="table-wrap"><table className="g-table">
        <thead><tr>{b.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}><Rich text={c} /></td>)}</tr>)}</tbody>
      </table></div>
    );
    case 'good-bad': return (
      <div className="g-gb">
        {b.label && <p className="small muted">{b.label}</p>}
        <p className="gb bad">✗ {b.bad}</p>
        <p className="gb good">✓ {b.good}</p>
        {b.why && <p className="small"><Rich text={b.why} /></p>}
      </div>
    );
    case 'quiz': return <Quiz b={b} />;
    case 'annotated': return <Annotated b={b} />;
    case 'checklist': return <Checklist items={b.items} />;
    case 'link': return <button className="btn ghost block" onClick={() => go(b.to)}>{b.text}</button>;
    default: return null;
  }
}
