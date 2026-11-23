import { useEffect, useRef, useState } from 'react';
import { answer, finishSession, addXp } from '../lib/store';
import { go } from '../lib/router';
import { GameHeader, Summary, SpellDiff, Example } from './ui';

const norm = (x) => (x || '').trim().toLowerCase().replace(/\s+/g, ' ');

/**
 * Runs a list of questions (multiple choice or typed).
 * Optional: seconds (speed round: timer, auto-advance), lives + boss (boss battle).
 */
export default function QuizRunner({ title, questions, questTask = null, seconds, lives, boss, againUrl, onEnd }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [typed, setTyped] = useState('');
  const [log, setLog] = useState([]);
  const [xp, setXp] = useState(0);
  const [hearts, setHearts] = useState(lives);
  const [end, setEnd] = useState(null);
  const [left, setLeft] = useState(seconds);
  const inputRef = useRef(null);
  const q = questions[i];

  useEffect(() => {
    if (!seconds || end) return;
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [seconds, end]);
  useEffect(() => { if (seconds && left <= 0 && !end) finish(log); }, [left]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (q?.typed && picked == null) inputRef.current?.focus(); }, [i, picked, q]);

  function finish(finalLog, h = hearts) {
    const right = finalLog.filter((l) => l.ok).length;
    const extra = onEnd ? onEnd({ right, total: finalLog.length, won: boss ? h > 0 && finalLog.length === questions.length : undefined }) : null;
    if (extra?.xp) addXp(extra.xp);
    const r = finishSession(questTask);
    setEnd({ ...r, right, total: finalLog.length, extra });
  }

  function submit(value) {
    if (picked != null || !String(value).trim()) return;
    const ok = q.typed ? (q.accept || [q.answer]).some((a) => norm(a) === norm(value)) : value === q.answer;
    setPicked(value);
    setXp((x) => x + answer(q.w.id, ok, 'game', q.typed && !ok ? 'spelling' : q.kind));
    const nextLog = [...log, { w: q.w, ok }];
    setLog(nextLog);
    let h = hearts;
    if (!ok && lives) { h = hearts - 1; setHearts(h); }
    if (seconds) setTimeout(() => advance(nextLog, h), ok ? 250 : 700);
  }

  function advance(nextLog = log, h = hearts) {
    if (i + 1 >= questions.length || (lives && h <= 0)) return finish(nextLog, h);
    setI(i + 1); setPicked(null); setTyped('');
  }

  if (end) {
    const missed = log.filter((l) => !l.ok).map((l) => l.w).filter((w, k, a) => a.findIndex((x) => x.id === w.id) === k);
    return (
      <div className="screen">
        {end.extra?.banner && <div className={`boss-result ${end.extra.won ? 'won' : 'lost'}`}>{end.extra.banner}</div>}
        <Summary title={title} right={end.right} total={end.total} xp={xp + (end.extra?.xp || 0)} bonus={end.bonus} questComplete={end.questComplete}
          missed={missed} onAgain={againUrl ? () => go(`${againUrl}&r=${Date.now()}`) : null}
          extra={seconds ? <div><b>{end.right}</b><span>in {seconds} s</span></div> : null} />
      </div>
    );
  }
  if (!q) return <div className="screen"><p>Not enough words for this game yet. Practise some flashcards first.</p><button className="btn" onClick={() => go('/')}>Home</button></div>;

  const right = picked != null && (q.typed ? (q.accept || [q.answer]).some((a) => norm(a) === norm(picked)) : picked === q.answer);
  const dealt = log.filter((l) => l.ok).length;

  return (
    <div className="screen game">
      <GameHeader title={title} done={i + (picked != null ? 1 : 0)} total={questions.length} xp={xp} />
      {boss && (
        <div className="boss">
          <div className="boss-face" aria-hidden>{hearts <= 0 ? '😈' : dealt >= questions.length * 0.66 ? '😵' : dealt >= questions.length * 0.33 ? '😠' : '👹'}</div>
          <div className="grow">
            <div className="row between"><b>{boss}</b><span className="small muted">{questions.length - dealt} HP</span></div>
            <div className="boss-hp"><div style={{ width: `${((questions.length - dealt) / questions.length) * 100}%` }} /></div>
          </div>
          <div className="hearts" aria-label={`${hearts} lives left`}>{Array.from({ length: lives }, (_, k) => <span key={k} className={k < hearts ? '' : 'lost'}>❤️</span>)}</div>
        </div>
      )}
      {seconds && (
        <div className="row between">
          <span className="score-live">✓ {dealt}</span>
          <span className={`timer big ${left <= 10 ? 'over-red' : ''}`}>{Math.max(0, left)}s</span>
        </div>
      )}
      <p className="eyebrow">{q.kind === 'word form' ? 'Word family' : q.kind === 'collocation' ? 'Collocation' : q.kind === 'synonym' ? 'Synonym' : 'Meaning'} · {i + 1}/{questions.length}</p>
      <div className="card sentence"><p><Example text={q.prompt} /></p></div>

      {q.typed ? (
        <form className="typed" onSubmit={(e) => { e.preventDefault(); submit(typed); }}>
          <input ref={inputRef} value={typed} onChange={(e) => setTyped(e.target.value)} disabled={picked != null}
            autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck="false" placeholder={q.hint} aria-label="Your answer" />
          {picked == null && <button className="btn primary" type="submit">Check</button>}
        </form>
      ) : (
        <div className={`options ${q.options.some((o) => o.length > 28) ? 'one-col' : ''}`}>
          {q.options.map((o) => {
            const st = picked == null ? '' : o === q.answer ? 'ok' : o === picked ? 'bad' : 'dim';
            return <button key={o} className={`option ${st}`} disabled={picked != null} onClick={() => submit(o)}>{o}</button>;
          })}
        </div>
      )}

      {picked != null && !seconds && (
        <div className={`feedback ${right ? 'ok' : 'bad'}`}>
          <b>{right ? '✓ Correct' : `✗ ${q.answer}`}</b>
          {!right && q.typed && <p className="small">You typed <s>{picked}</s> → <SpellDiff typed={String(picked).trim()} target={q.answer} /></p>}
          <p className="small"><b>{q.w.word}</b>: {q.w.meaning}{q.w.vi ? <span className="muted"> · {q.w.vi}</span> : null}</p>
          {q.explain && q.explain !== q.w.vi && <p className="small muted">{q.explain}</p>}
          <button className="btn primary block" onClick={() => advance()} autoFocus>{i + 1 >= questions.length || (lives && hearts <= 0) ? 'Finish' : 'Next →'}</button>
        </div>
      )}
    </div>
  );
}
