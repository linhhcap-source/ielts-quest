import { useEffect, useRef, useState } from 'react';
import { getState, getWords, answer, finishSession } from '../lib/store';
import { practicePool } from '../lib/quest';
import { splitExample, shuffle, related } from '../lib/words';
import { go } from '../lib/router';
import { GameHeader, Summary, SpeakButton } from '../components/ui';

const N = 10;

function buildQuestions() {
  const s = getState(), words = getWords(s);
  return practicePool(words, s, N, (w) => splitExample(w)).map((w) => {
    const gap = splitExample(w);
    const distractors = shuffle(words.filter((x) => x.type === w.type && !related(x, w) && x.word.toLowerCase() !== gap.answer.toLowerCase()))
      .slice(0, 3).map((x) => x.word);
    return { w, ...gap, options: shuffle([gap.answer, ...distractors]) };
  });
}

/** Letter-by-letter comparison so spelling slips are visible. */
function SpellDiff({ typed, target }) {
  return (
    <span className="spell">
      {target.split('').map((ch, i) => <span key={i} className={typed[i]?.toLowerCase() === ch.toLowerCase() ? 'ok' : 'miss'}>{ch}</span>)}
    </span>
  );
}

export default function GapFill({ mode }) {
  const typedMode = mode ? mode === 'typed' : getState().settings.gapTyped;
  const [qs] = useState(buildQuestions);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);   // the option or typed string once answered
  const [typed, setTyped] = useState('');
  const [log, setLog] = useState([]);
  const [xp, setXp] = useState(0);
  const [end, setEnd] = useState(null);
  const inputRef = useRef(null);

  const q = qs[i];
  useEffect(() => { if (typedMode && !picked) inputRef.current?.focus(); }, [i, picked, typedMode]);

  if (!qs.length) return <div className="screen"><p>No sentences available. Add example sentences to your words.</p></div>;

  const norm = (x) => x.trim().toLowerCase().replace(/\s+/g, ' ');
  const isRight = picked != null && norm(picked) === norm(q.answer);

  function submit(value) {
    if (picked != null || !value.trim()) return;
    const ok = norm(value) === norm(q.answer);
    setPicked(value);
    setXp((x) => x + answer(q.w.id, ok, 'game'));
    setLog((l) => [...l, { w: q.w, ok }]);
  }

  function next() {
    if (i + 1 >= qs.length) {
      const r = finishSession('gap');
      setEnd(r);
    } else {
      setI(i + 1); setPicked(null); setTyped('');
    }
  }

  if (end) {
    return <div className="screen"><Summary title={typedMode ? 'Gap-fill · typed' : 'Gap-fill'} right={log.filter((l) => l.ok).length} total={log.length}
      xp={xp} bonus={end.bonus} questComplete={end.questComplete} missed={log.filter((l) => !l.ok).map((l) => l.w)}
      onAgain={() => go(`/play/gap?mode=${typedMode ? 'typed' : 'mc'}&r=${Date.now()}`)} /></div>;
  }

  const blank = picked == null ? <span className="blank">{typedMode ? `${q.answer[0]}${'_'.repeat(q.answer.length - 1)}` : '________'}</span>
    : <span className={`blank filled ${isRight ? 'ok' : 'bad'}`}>{q.answer}</span>;

  return (
    <div className="screen game">
      <GameHeader title="Gap-fill" done={i + (picked != null ? 1 : 0)} total={qs.length} xp={xp} />
      <p className="eyebrow">Question {i + 1} of {qs.length} · {q.w.topic}</p>
      <p className="muted small">Complete the sentence with the most suitable academic word.</p>
      <div className="card sentence">
        <p>{q.before}{blank}{q.after}</p>
      </div>
      {typedMode && picked == null && <p className="muted small">Hint: {q.w.meaning} ({q.answer.length} letters)</p>}

      {!typedMode ? (
        <div className="options">
          {q.options.map((o) => {
            const state = picked == null ? '' : norm(o) === norm(q.answer) ? 'ok' : o === picked ? 'bad' : 'dim';
            return <button key={o} className={`option ${state}`} disabled={picked != null} onClick={() => submit(o)}>{o}</button>;
          })}
        </div>
      ) : (
        <form className="typed" onSubmit={(e) => { e.preventDefault(); submit(typed); }}>
          <input ref={inputRef} value={typed} onChange={(e) => setTyped(e.target.value)} disabled={picked != null}
            autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck="false" placeholder="Type the word…" aria-label="Your answer" />
          {picked == null && <button className="btn primary" type="submit">Check</button>}
        </form>
      )}

      {picked != null && (
        <div className={`feedback ${isRight ? 'ok' : 'bad'}`}>
          <div className="row between">
            <b>{isRight ? '✓ Correct' : '✗ Not quite'}</b>
            <SpeakButton text={`${q.before}${q.answer}${q.after}`} label="Hear sentence" />
          </div>
          {!isRight && typedMode && <p className="small">You typed <s>{picked}</s> → <SpellDiff typed={picked.trim()} target={q.answer} /></p>}
          <p className="small"><b>{q.w.word}</b> ({q.w.type}): {q.w.meaning}</p>
          {q.w.vi && <p className="small muted">🇻🇳 {q.w.vi}</p>}
          {q.w.collocation && <p className="small muted">Collocation: {q.w.collocation}</p>}
          <button className="btn primary block" onClick={next} autoFocus>{i + 1 >= qs.length ? 'Finish' : 'Next →'}</button>
        </div>
      )}
    </div>
  );
}
