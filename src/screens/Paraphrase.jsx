import { useState } from 'react';
import bank from '../data/paraphrase.json';
import { go } from '../lib/router';
import { SpeakButton } from '../components/ui';

export default function Paraphrase() {
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const list = bank.filter((e) => !needle || [e.key, ...e.synonyms, ...e.antonyms].some((x) => x.toLowerCase().includes(needle)));
  return (
    <div className="screen">
      <div className="row between">
        <h1>Paraphrase Bank</h1>
        <button className="btn primary sm" onClick={() => go('/play/para')}>Quiz me</button>
      </div>
      <p className="muted small">Words that appear in IELTS questions, and what to write instead. Never copy the question's words into your answer.</p>
      <input className="search" type="search" placeholder="Search, e.g. increase, harmful…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the Paraphrase Bank" />
      <ul className="list">
        {list.map((e) => (
          <li key={e.key} className="card para-card">
            <div className="row between"><h3>{e.key} <span className="muted small">{e.pos}</span></h3><SpeakButton small text={e.synonyms.join(', ')} label="Hear synonyms" /></div>
            <div className="chips">{e.synonyms.map((x) => <span key={x} className="chip good">≈ {x}</span>)}</div>
            {e.antonyms.length > 0 && <div className="chips">{e.antonyms.map((x) => <span key={x} className="chip bad">≠ {x}</span>)}</div>}
            <p className="small para-ex"><span className="muted">Question:</span> {e.q}<br /><span className="muted">You write:</span> <b>{e.p}</b></p>
          </li>
        ))}
        {!list.length && <li className="muted center">Nothing matches.</li>}
      </ul>
      <p className="muted small">Add your own in <code>src/data/paraphrase.json</code>.</p>
    </div>
  );
}
