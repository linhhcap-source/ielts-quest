import { useEffect, useRef, useState } from 'react';
import { getState, getWords, answer, finishSession } from '../lib/store';
import { practicePool } from '../lib/quest';
import { splitExample, plainExample } from '../lib/words';
import { speak, stopSpeaking } from '../lib/speech';
import { go } from '../lib/router';
import { GameHeader, Summary, SpellDiff } from '../components/ui';

const tokens = (s) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(Boolean);

/** Align typed words to target words (LCS) so we can show which words were missed. Displays the original spelling. */
function alignWords(target, typed) {
  const shown = target.split(/\s+/).map((w) => ({ w, n: tokens(w).join(' ') })).filter((x) => x.n);
  const a = shown.map((x) => x.n), b = tokens(typed);
  const dp = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const hit = new Set();
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { hit.add(i); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++;
  }
  return { words: shown.map((x, i) => ({ w: x.w, ok: hit.has(i) })), extra: b.length - hit.size };
}

function build(mode) {
  const s = getState();
  const n = mode === 'sentence' ? 5 : 10;
  return practicePool(getWords(s), s, n, (w) => mode !== 'sentence' || splitExample(w)).map((w) => {
    const text = mode === 'sentence' ? plainExample(w.example) : w.word;
    return { w, text, target: mode === 'sentence' ? splitExample(w).answer : w.word };
  });
}

export default function Dictation({ mode }) {
  const sentence = mode === 'sentence';
  const [items] = useState(() => build(mode));
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState('');
  const [checked, setChecked] = useState(null);
  const [log, setLog] = useState([]);
  const [xp, setXp] = useState(0);
  const [end, setEnd] = useState(null);
  const inputRef = useRef(null);
  const item = items[i];
  const rate = getState().settings.speechRate;

  useEffect(() => {
    if (!item || end) return;
    const t = setTimeout(() => speak(item.text, rate), 350);
    inputRef.current?.focus();
    return () => { clearTimeout(t); stopSpeaking(); };
  }, [i, end]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!items.length) return <div className="screen"><p>No words available yet.</p></div>;

  function check(e) {
    e.preventDefault();
    if (checked || !typed.trim()) return;
    let ok, detail = null;
    if (sentence) {
      detail = alignWords(item.text, typed);
      ok = tokens(typed).includes(item.target.toLowerCase()); // SRS credit: the target word spelled right
      detail.perfect = detail.words.every((x) => x.ok) && detail.extra === 0;
    } else ok = typed.trim().toLowerCase() === item.target.toLowerCase();
    setXp((x) => x + answer(item.w.id, ok, 'game'));
    setLog((l) => [...l, { w: item.w, ok: sentence ? detail.perfect : ok }]);
    setChecked({ ok, detail });
  }

  function next() {
    if (i + 1 >= items.length) setEnd(finishSession('drill'));
    else { setI(i + 1); setTyped(''); setChecked(null); }
  }

  if (end) {
    return <div className="screen"><Summary title={sentence ? 'Sentence dictation' : 'Word dictation'} right={log.filter((l) => l.ok).length} total={log.length}
      xp={xp} bonus={end.bonus} questComplete={end.questComplete} missed={log.filter((l) => !l.ok).map((l) => l.w)}
      onAgain={() => go(`/play/dictation?mode=${mode}&r=${Date.now()}`)} /></div>;
  }

  return (
    <div className="screen game">
      <GameHeader title="Dictation" done={i + (checked ? 1 : 0)} total={items.length} xp={xp} />
      <p className="eyebrow">{sentence ? 'Sentence' : 'Word'} {i + 1} of {items.length}</p>
      <p className="muted small">{sentence ? 'Type the whole sentence. Punctuation and capitals don\'t matter; spelling does.' : 'Type the word you hear. Spelling matters, just like the real test.'}</p>
      <div className="play-row">
        <button className="play-btn" onClick={() => speak(item.text, rate)} aria-label="Play again">▶</button>
        <button className="btn ghost sm" onClick={() => speak(item.text, Math.max(0.5, rate - 0.3))}>🐢 Slower</button>
      </div>
      <form className={sentence ? 'form' : 'typed'} onSubmit={check}>
        {sentence
          ? <textarea ref={inputRef} rows="3" value={typed} onChange={(e) => setTyped(e.target.value)} disabled={!!checked} autoCapitalize="off" autoCorrect="off" spellCheck="false" placeholder="Type what you hear…" aria-label="Your answer" />
          : <input ref={inputRef} value={typed} onChange={(e) => setTyped(e.target.value)} disabled={!!checked} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck="false" placeholder="Type the word…" aria-label="Your answer" />}
        {!checked && <button className="btn primary" type="submit">Check</button>}
      </form>
      {checked && (
        <div className={`feedback ${(sentence ? checked.detail.perfect : checked.ok) ? 'ok' : 'bad'}`}>
          {sentence ? (
            <>
              <b>{checked.detail.perfect ? '✓ Perfect' : `${checked.detail.words.filter((x) => x.ok).length}/${checked.detail.words.length} words`}</b>
              <p className="dict-diff">{checked.detail.words.map((x, k) => <span key={k} className={x.ok ? 'ok' : 'miss'}>{x.w} </span>)}</p>
              <p className="small">Target word <b>{item.target}</b>: {checked.ok ? 'spelled correctly ✓' : 'missed or misspelled ✗'}</p>
            </>
          ) : (
            <>
              <b>{checked.ok ? '✓ Correct' : '✗ Not quite'}</b>
              {!checked.ok && <p className="small">You typed <s>{typed}</s> → <SpellDiff typed={typed.trim()} target={item.target} /></p>}
              <p className="small"><b>{item.w.word}</b> ({item.w.type}): {item.w.meaning}</p>
              {item.w.vi && <p className="small muted">🇻🇳 {item.w.vi}</p>}
            </>
          )}
          <button className="btn primary block" onClick={next} autoFocus>{i + 1 >= items.length ? 'Finish' : 'Next →'}</button>
        </div>
      )}
    </div>
  );
}
