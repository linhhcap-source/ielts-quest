import { useState } from 'react';
import { getWords } from '../lib/store';
import { stats } from '../lib/quest';
import { today, addDays, BOX_LABELS } from '../lib/srs';
import { TOPICS } from '../lib/words';
import { CHECKS } from '../lib/proofread';

/** Horizontal bars (single series): label · bar · value. */
function BarList({ rows, max, fmt = (v) => v, empty }) {
  if (!rows.length) return <p className="muted small">{empty}</p>;
  const m = max ?? Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="barlist">
      {rows.map((r) => (
        <li key={r.label} title={r.title || `${r.label}: ${fmt(r.value)}`}>
          <span className="bl-label">{r.label}</span>
          <span className="bl-track"><span className="bl-bar" style={{ width: `${(r.value / m) * 100}%` }} /></span>
          <span className="bl-value">{fmt(r.value)}{r.sub && <span className="muted"> {r.sub}</span>}</span>
        </li>
      ))}
    </ul>
  );
}

/** Last 14 days of XP as columns, with a tap/hover readout. */
function Activity({ history }) {
  const t = today();
  const days = Array.from({ length: 14 }, (_, i) => addDays(t, i - 13)).map((d) => ({ d, xp: history[d]?.xp || 0 }));
  const max = Math.max(...days.map((x) => x.xp), 50);
  const [sel, setSel] = useState(null);
  const shown = sel ?? days.length - 1;
  const label = (d) => new Date(d + 'T00:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
  return (
    <div>
      <p className="small activity-readout"><b>{label(days[shown].d)}</b>: {days[shown].xp} XP</p>
      <div className="columns" role="img" aria-label="XP earned per day, last 14 days" onPointerLeave={() => setSel(null)}>
        {days.map((x, i) => (
          <button key={x.d} className={`col ${i === shown ? 'on' : ''}`} onPointerEnter={() => setSel(i)} onClick={() => setSel(i)} aria-label={`${label(x.d)}: ${x.xp} XP`}>
            <span style={{ height: `${Math.max(x.xp ? 4 : 0, (x.xp / max) * 100)}%` }} />
          </button>
        ))}
      </div>
      <div className="row between small muted"><span>2 weeks ago</span><span>Today</span></div>
    </div>
  );
}

export default function Dashboard({ s }) {
  const words = getWords(s);
  const st = stats(words, s);
  const totals = Object.values(s.history).reduce((a, h) => ({ answers: a.answers + (h.answers || 0), right: a.right + (h.right || 0) }), { answers: 0, right: 0 });
  const acc = totals.answers ? Math.round((totals.right / totals.answers) * 100) : null;

  const boxes = [0, 1, 2, 3, 4, 5].map((b) => ({ label: b ? `Box ${b}` : 'New', sub: b ? `· ${BOX_LABELS[b]}` : '', value: words.filter((w) => (s.progress[w.id]?.box || 0) === b).length }));

  const topicRows = TOPICS.map((t) => {
    let r = 0, n = 0;
    words.filter((w) => w.topic === t).forEach((w) => { const p = s.progress[w.id]; if (p) { r += p.right; n += p.right + p.wrong; } });
    return { label: t, value: n ? Math.round((r / n) * 100) : 0, n, title: `${t}: ${n ? Math.round((r / n) * 100) : 0}% of ${n} answers` };
  }).filter((x) => x.n >= 3).sort((a, b) => a.value - b.value);

  const missed = words.map((w) => ({ w, p: s.progress[w.id] })).filter((x) => x.p?.wrong).sort((a, b) => b.p.wrong - a.p.wrong || a.p.right - b.p.right).slice(0, 8);

  const kinds = Object.entries(s.mistakeKinds || {}).map(([k, v]) => ({ label: k[0].toUpperCase() + k.slice(1), value: v })).sort((a, b) => b.value - a.value);
  const proof = CHECKS.map((c) => ({ label: c.label.replace(/ \(.*\)/, ''), value: s.proofKinds?.[c.id] || 0 })).filter((x) => x.value).sort((a, b) => b.value - a.value);

  return (
    <div className="dash">
      <div className="tiles">
        <div className="tile"><b>{st.total}</b><span>words</span></div>
        <div className="tile"><b>{st.due}</b><span>due today</span></div>
        <div className="tile"><b>{st.mastered}</b><span>mastered</span></div>
        <div className="tile"><b>{acc == null ? '—' : `${acc}%`}</b><span>accuracy</span></div>
      </div>

      <section className="card"><h3>Activity</h3><Activity history={s.history} /></section>

      <section className="card">
        <h3>Words by Leitner box</h3>
        <p className="muted small">Box 5 = mastered (reviewed monthly).</p>
        <BarList rows={boxes} max={words.length} />
      </section>

      <section className="card">
        <h3>Accuracy by topic</h3>
        <p className="muted small">Weakest first. Topics appear after 3+ answers.</p>
        <BarList rows={topicRows} max={100} fmt={(v) => `${v}%`} empty="Play a few games to see your topic accuracy." />
      </section>

      <section className="card">
        <h3>Most-missed words</h3>
        {missed.length ? (
          <ul className="missed-list">
            {missed.map(({ w, p }) => <li key={w.id}><b>{w.word}</b> <span className="muted small">{w.vi}</span><span className="push small"><span className="bad-text">✗ {p.wrong}</span> · <span className="good-text">✓ {p.right}</span></span></li>)}
          </ul>
        ) : <p className="muted small">No mistakes yet.</p>}
      </section>

      <section className="card">
        <h3>My common mistakes</h3>
        <p className="muted small">In games: what kind of question you got wrong.</p>
        <BarList rows={kinds} empty="Nothing yet." />
        <p className="muted small" style={{ marginTop: 12 }}>In writing: what the proofreader flagged (Task 1, Task 2, upgrade).</p>
        <BarList rows={proof} empty="Write in Task 1 or Task 2 and press “Check my writing”." />
      </section>
    </div>
  );
}
