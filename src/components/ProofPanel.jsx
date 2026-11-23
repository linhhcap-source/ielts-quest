import { useState } from 'react';
import { proofread, CHECKS } from '../lib/proofread';
import { logProofIssues } from '../lib/store';

/** The 5-point proofread checklist: automatic hints + your own tick boxes. */
export default function ProofPanel({ text, task = 2, needsPosition = true }) {
  const [issues, setIssues] = useState(null);
  const [ticks, setTicks] = useState({});

  function run() {
    const found = proofread(text, { task, needsPosition });
    setIssues(found);
    const counts = {};
    found.forEach((i) => { counts[i.check] = (counts[i.check] || 0) + 1; });
    logProofIssues(counts);
  }

  return (
    <section className="card proof">
      <div className="row between">
        <h3>5-point proofread</h3>
        <button className="btn primary sm" onClick={run} disabled={!text.trim()}>{issues ? 'Check again' : 'Check my writing'}</button>
      </div>
      <p className="muted small">Automatic hints point at likely slips. They are not perfect, so read each one and decide. Then tick each point once you have checked it yourself.</p>
      {CHECKS.map((c) => {
        const mine = (issues || []).filter((i) => i.check === c.id);
        return (
          <div key={c.id} className={`proof-row ${issues ? (mine.length ? 'has' : 'clear') : ''}`}>
            <label className="check">
              <input type="checkbox" checked={!!ticks[c.id]} onChange={(e) => setTicks({ ...ticks, [c.id]: e.target.checked })} />
              <b>{c.label}</b>
              {issues && <span className={`badge ${mine.length ? 'bad' : 'ok'}`}>{mine.length ? mine.length : '✓'}</span>}
            </label>
            {mine.length > 0 && (
              <ul>
                {mine.map((i, k) => (
                  <li key={k}>{i.text ? <><s>{i.text}</s> → <b>{i.fix}</b> <span className="muted">· {i.msg}</span></> : i.msg}</li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </section>
  );
}
