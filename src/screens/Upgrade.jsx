import { useState } from 'react';
import items from '../data/upgrade.json';
import { getState, getWords, answer, finishSession } from '../lib/store';
import { proofread } from '../lib/proofread';
import { shuffle } from '../lib/words';
import { go } from '../lib/router';
import { GameHeader, Summary } from '../components/ui';

const N = 6;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export default function Upgrade() {
  const [qs] = useState(() => shuffle(items).slice(0, N));
  const [i, setI] = useState(0);
  const [text, setText] = useState('');
  const [hint, setHint] = useState(false);
  const [res, setRes] = useState(null);
  const [log, setLog] = useState([]);
  const [xp, setXp] = useState(0);
  const [end, setEnd] = useState(null);
  const q = qs[i];
  const w = getWords(getState()).find((x) => x.id === q?.target);

  function check(e) {
    e.preventDefault();
    if (res || !text.trim()) return;
    const stem = esc(q.target.replace(/e$/, ''));
    const used = new RegExp(`\\b${stem}[a-z]*\\b`, 'i').test(text);
    const issues = proofread(text, { task: 0 }).filter((x) => x.text);
    const ok = used;
    setXp((x) => x + answer(q.target, ok, 'game', 'meaning'));
    setLog((l) => [...l, { w, ok }]);
    setRes({ ok, issues });
  }
  function next() {
    if (i + 1 >= qs.length) setEnd(finishSession('match'));
    else { setI(i + 1); setText(''); setRes(null); setHint(false); }
  }

  if (end) return <div className="screen"><Summary title="Upgrade challenge" right={log.filter((l) => l.ok).length} total={log.length} xp={xp} bonus={end.bonus}
    questComplete={end.questComplete} missed={log.filter((l) => !l.ok).map((l) => l.w)} onAgain={() => go(`/play/upgrade?r=${Date.now()}`)} /></div>;

  return (
    <div className="screen game">
      <GameHeader title="Upgrade" done={i + (res ? 1 : 0)} total={qs.length} xp={xp} />
      <p className="eyebrow">Sentence {i + 1} of {qs.length}</p>
      <p className="muted small">Rewrite this basic sentence with a band 7.5 word. Keep the meaning.</p>
      <div className="card sentence basic"><p>“{q.basic}”</p></div>
      {!res && (hint
        ? <p className="note">Try: <b>{w?.word}</b> — {w?.meaning} ({w?.vi})</p>
        : <button className="btn ghost sm" onClick={() => setHint(true)}>💡 Hint</button>)}
      <form className="form" onSubmit={check}>
        <textarea rows="2" value={text} onChange={(e) => setText(e.target.value)} disabled={!!res} placeholder="Your upgraded sentence…" aria-label="Your sentence" spellCheck="true" lang="en-AU" />
        {!res && <button className="btn primary" type="submit">Check</button>}
      </form>
      {res && (
        <div className={`feedback ${res.ok ? 'ok' : 'bad'}`}>
          <b>{res.ok ? `✓ Nice — you used “${w?.word}”` : `✗ Try using “${w?.word}”`}</b>
          <p className="small"><span className="muted">Model:</span> <b>{q.model}</b></p>
          {res.issues.length > 0 && (
            <div className="small">
              <span className="muted">Check these in your sentence:</span>
              <ul>{res.issues.map((x, k) => <li key={k}><s>{x.text}</s> → <b>{x.fix}</b> <span className="muted">· {x.msg}</span></li>)}</ul>
            </div>
          )}
          {w?.collocation && <p className="small muted">Collocation: {w.collocation}</p>}
          <button className="btn primary block" onClick={next} autoFocus>{i + 1 >= qs.length ? 'Finish' : 'Next →'}</button>
        </div>
      )}
    </div>
  );
}
