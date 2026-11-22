import { useEffect, useRef, useState } from 'react';
import { getState, getWords, answer, finishSession, addXp } from '../lib/store';
import { practicePool } from '../lib/quest';
import { shuffle } from '../lib/words';
import { go } from '../lib/router';
import { GameHeader, Summary } from '../components/ui';

const PAIRS = 6, ROUNDS = 2;
const lc = (x) => x.toLowerCase();

/** Pick words + one partner each, so no partner could also fit another word on screen. */
function buildRound(mode, exclude) {
  const s = getState(), words = getWords(s);
  const key = mode === 'ant' ? 'antonyms' : 'synonyms';
  const pool = practicePool(words, s, 40, (w) => w[key]?.length && !exclude.has(w.id));
  const chosen = [];
  for (const w of pool) {
    if (chosen.length === PAIRS) break;
    const others = chosen.map((c) => c.w);
    const clash = (x) => others.some((o) => lc(o.word) === lc(x) || (o[key] || []).map(lc).includes(lc(x)) || (o.synonyms || []).map(lc).includes(lc(x)));
    if (others.some((o) => (w[key] || []).map(lc).includes(lc(o.word)))) continue; // two answers would fit
    const partner = shuffle(w[key]).find((x) => !clash(x) && !chosen.some((c) => lc(c.partner) === lc(x)));
    if (partner) chosen.push({ w, partner });
  }
  return { left: shuffle(chosen), right: shuffle(chosen) };
}

export default function Match({ mode }) {
  const used = useRef(new Set());
  const [round, setRound] = useState(0);
  const [board, setBoard] = useState(() => { const b = buildRound(mode, used.current); b.left.forEach((c) => used.current.add(c.w.id)); return b; });
  const [sel, setSel] = useState(null);          // { side, id }
  const [matched, setMatched] = useState(new Set());
  const [shake, setShake] = useState(null);
  const [missed, setMissed] = useState(new Set());
  const [results, setResults] = useState([]);     // { w, correct }
  const [xp, setXp] = useState(0);
  const [start] = useState(() => Date.now());
  const [now, setNow] = useState(Date.now());
  const [end, setEnd] = useState(null);

  useEffect(() => {
    if (end) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [end]);

  const secs = Math.floor((now - start) / 1000);
  const total = PAIRS * ROUNDS;

  function attempt(leftId, rightId) {
    const pair = board.left.find((c) => c.w.id === leftId);
    if (leftId === rightId) {
      const correct = !missed.has(leftId);
      setXp((x) => x + answer(leftId, correct, 'game'));
      const nextResults = [...results, { w: pair.w, correct }];
      setResults(nextResults);
      const m = new Set(matched).add(leftId);
      setMatched(m);
      if (m.size === board.left.length) {
        if (round + 1 < ROUNDS) {
          setTimeout(() => {
            const b = buildRound(mode, used.current);
            b.left.forEach((c) => used.current.add(c.w.id));
            if (b.left.length < 2) return finish(nextResults);
            setBoard(b); setMatched(new Set()); setRound(round + 1);
          }, 350);
        } else finish(nextResults);
      }
    } else {
      setMissed(new Set(missed).add(leftId));
      setShake(`${leftId}|${rightId}`);
      setTimeout(() => setShake(null), 450);
    }
    setSel(null);
  }

  function tap(side, id) {
    if (matched.has(id)) return;
    if (!sel || sel.side === side) return setSel({ side, id });
    side === 'L' ? attempt(id, sel.id) : attempt(sel.id, id);
  }

  function finish(res) {
    const time = Math.floor((Date.now() - start) / 1000);
    const speed = Math.max(0, 90 - time); // finish under 90 s for a speed bonus
    if (speed) addXp(speed);
    const r = finishSession('match');
    setEnd({ ...r, time, speed, res });
  }

  const label = mode === 'ant' ? 'opposite' : 'synonym';
  if (end) {
    const right = end.res.filter((r) => r.correct).length;
    return <div className="screen"><Summary title={mode === 'ant' ? 'Antonym sprint' : 'Synonym sprint'} right={right} total={end.res.length} xp={xp + end.speed}
      bonus={end.bonus} questComplete={end.questComplete} missed={end.res.filter((r) => !r.correct).map((r) => r.w)}
      extra={<div><b>{end.time}s</b><span>time{end.speed ? ` · +${end.speed} speed` : ''}</span></div>}
      onAgain={() => go(`/play/match?mode=${mode}&r=${Date.now()}`)} /></div>;
  }
  if (board.left.length < 2) {
    return <div className="screen"><p>Not enough words with {label}s yet. Add some in Words.</p><button className="btn" onClick={() => go('/')}>Home</button></div>;
  }

  const cls = (side, id) => {
    const [l, r] = (shake || '').split('|');
    return ['tile', matched.has(id) && 'matched', sel?.side === side && sel.id === id && 'selected', ((side === 'L' && l === id) || (side === 'R' && r === id)) && 'wrong'].filter(Boolean).join(' ');
  };

  return (
    <div className="screen game">
      <GameHeader title="Match" done={results.length} total={total} xp={xp} />
      <div className="row between">
        <p className="muted small">Round {round + 1}/{ROUNDS} · tap a word, then its <b>{label}</b></p>
        <span className={`timer ${secs > 90 ? 'over' : ''}`}>{secs}s</span>
      </div>
      <div className="match-grid">
        <div className="col">
          {board.left.map((c) => (
            <button key={c.w.id} className={cls('L', c.w.id)} onClick={() => tap('L', c.w.id)} disabled={matched.has(c.w.id)}>{c.w.word}</button>
          ))}
        </div>
        <div className="col">
          {board.right.map((c) => (
            <button key={c.w.id} className={`${cls('R', c.w.id)} alt`} onClick={() => tap('R', c.w.id)} disabled={matched.has(c.w.id)}>{c.partner}</button>
          ))}
        </div>
      </div>
      <p className="muted small center">Beat 90 seconds for bonus XP. A wrong pair sends that word back to Box 1.</p>
    </div>
  );
}
