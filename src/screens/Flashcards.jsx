import { useEffect, useState, useCallback } from 'react';
import { getState, getWords, answer, finishSession } from '../lib/store';
import { reviewQueue, mistakeWords, practicePool, dueWords } from '../lib/quest';
import { go } from '../lib/router';
import { GameHeader, Summary, Empty, SpeakButton, Example, BoxPill, Register } from '../components/ui';
import { SETS, isT1, isT2 } from '../lib/words';
import { speak } from '../lib/speech';

const TITLES = { quest: 'Daily review', mistakes: 'Mistakes deck', extra: 'Extra flashcards', set: 'Study set' };

function buildQueue(mode, set) {
  const s = getState(), words = getWords(s);
  if (mode === 'set') {
    // Due words from this set first, then new ones (these enter your spaced repetition)
    const inSet = (w) => (set === 't1' ? isT1(w) : set === 't2' ? isT2(w) : w.set === set);
    return [...dueWords(words, s).filter(inSet), ...words.filter((w) => inSet(w) && !s.progress[w.id])].slice(0, 10);
  }
  if (mode === 'mistakes') return mistakeWords(words, s);
  if (mode === 'extra') return practicePool(words, s, 12, (w) => s.progress[w.id]);
  return reviewQueue(words, s);
}

export default function Flashcards({ mode, set }) {
  const [queue, setQueue] = useState(() => buildQueue(mode, set));
  const title = mode === 'set' ? SETS[set] || 'Study set' : TITLES[mode];
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [first, setFirst] = useState({}); // wordId -> first answer (only first counts for SRS)
  const [xp, setXp] = useState(0);
  const [end, setEnd] = useState(null);
  const source = mode === 'extra' ? 'game' : 'review';

  const w = queue[i];
  const p = w ? getState().progress[w.id] : null;

  const rate = useCallback((correct) => {
    if (!w || !flipped) return;
    let q = queue;
    if (!(w.id in first)) {
      setXp((x) => x + answer(w.id, correct, source));
      setFirst((f) => ({ ...f, [w.id]: correct }));
      if (!correct) q = [...queue, w]; // see it once more at the end of this session
    }
    setQueue(q);
    if (i + 1 >= q.length) {
      const all = { ...first, [w.id]: first[w.id] ?? correct };
      const res = finishSession(mode === 'quest' ? 'review' : null);
      const ids = Object.keys(all);
      setEnd({ ...res, right: ids.filter((id) => all[id]).length, total: ids.length, missed: q.filter((x, k) => all[x.id] === false && q.findIndex((y) => y.id === x.id) === k) });
    } else {
      setI(i + 1);
      setFlipped(false);
    }
  }, [w, flipped, queue, first, i, mode, source]);

  useEffect(() => {
    const onKey = (e) => {
      if (end) return;
      if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); setFlipped((f) => !f); }
      if (e.key === '1' || e.key === 'ArrowLeft') rate(false);
      if (e.key === '2' || e.key === 'ArrowRight') rate(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rate, end]);

  if (end) {
    return <div className="screen"><Summary title={title} xp={xp} {...end}
      onAgain={mode === 'quest' ? null : () => go(`/play/flash?mode=${mode}${set ? `&set=${set}` : ''}&r=${Date.now()}`)} /></div>;
  }
  if (!queue.length) {
    return (
      <div className="screen">
        <Empty title={mode === 'mistakes' ? 'No mistakes to fix' : mode === 'set' ? 'Nothing new or due in this set' : 'All caught up'}>
          <p className="muted">{mode === 'mistakes' ? 'Words you get wrong anywhere land here.' : 'No words are due. Come back tomorrow, or squeeze in extra practice.'}</p>
          <div className="row gap center">
            <button className="btn ghost" onClick={() => go('/')}>Home</button>
            <button className="btn primary" onClick={() => go('/play/match?mode=syn')}>Play a sprint</button>
          </div>
        </Empty>
      </div>
    );
  }

  const isNew = !p;
  return (
    <div className="screen game">
      <GameHeader title={title} done={i} total={queue.length} xp={xp} />
      <p className="muted small center">{title} · {i + 1} / {queue.length} {isNew && <span className="chip accent">new word</span>}</p>

      <button className={`flashcard ${flipped ? 'flipped' : ''}`} onClick={() => { setFlipped(!flipped); if (!flipped) speak(w.word, getState().settings.speechRate); }}
        aria-label={flipped ? 'Card back' : `Card: ${w.word}. Tap to reveal`}>
        {!flipped ? (
          <div className="fc-face front" key="f">
            <span className="chip">{w.topic}</span>
            <h2 className="fc-word">{w.word}</h2>
            <p className="muted">{w.type}{w.group ? ` · ${w.group}` : ''}</p>
            <Register w={w} />
            <p className="fc-hint muted small">Can you say what it means and use it in a sentence?<br />Tap to check</p>
          </div>
        ) : (
          <div className="fc-face back" key="b">
            <div className="row between"><b className="fc-word-sm">{w.word}</b><SpeakButton text={w.word} /></div>
            <p className="fc-meaning">{w.meaning}</p>
            {w.vi && <p className="wd-vi">🇻🇳 {w.vi}</p>}
            {w.past && <p className="small"><b>Past:</b> {w.past}</p>}
            {w.vi_note && <p className="vi-note small"><b>Cách dùng:</b> {w.vi_note}</p>}
            {w.example && <div className="wd-example"><p><Example text={w.example} /></p>{w.example_vi && <p className="ex-vi">{w.example_vi}</p>}</div>}
            {getState().notes[w.id] && <p className="my-note small"><b>📝</b> {getState().notes[w.id]}</p>}
            {w.collocation && <p className="small"><b>Collocation:</b> {w.collocation}</p>}
            {w.family && w.family !== '—' && <p className="small"><b>Family:</b> {w.family}</p>}
            <div className="chips">
              {(w.synonyms || []).map((x) => <span key={x} className="chip good">≈ {x}</span>)}
              {(w.antonyms || []).map((x) => <span key={x} className="chip bad">≠ {x}</span>)}
            </div>
            {p && <p className="small muted">Now in <BoxPill p={p} /></p>}
          </div>
        )}
      </button>

      <div className="rate-row">
        {flipped ? (
          <>
            <button className="btn bad" onClick={() => rate(false)}>✗ Didn't know <kbd>1</kbd></button>
            <button className="btn good" onClick={() => rate(true)}>✓ Knew it <kbd>2</kbd></button>
          </>
        ) : (
          <button className="btn primary block" onClick={() => { setFlipped(true); speak(w.word, getState().settings.speechRate); }}>Reveal <kbd>Space</kbd></button>
        )}
      </div>
    </div>
  );
}
