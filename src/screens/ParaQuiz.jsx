import { useState } from 'react';
import bank from '../data/paraphrase.json';
import { addXp, finishSession, XP } from '../lib/store';
import { shuffle } from '../lib/words';
import { go } from '../lib/router';
import { GameHeader, Summary } from '../components/ui';

const lc = (x) => x.toLowerCase();

/** 10 questions: mostly "which paraphrases X?", sometimes "which is the opposite?" with synonyms as traps. */
function build() {
  return shuffle(bank).slice(0, 10).map((e, n) => {
    const own = new Set([e.key, ...e.synonyms, ...e.antonyms].map(lc));
    const others = shuffle(bank.filter((o) => o !== e).flatMap((o) => o.synonyms)).filter((x) => !own.has(lc(x)));
    const opposite = e.antonyms.length > 0 && n % 3 === 2;
    const answer = shuffle(opposite ? e.antonyms : e.synonyms)[0];
    const traps = opposite ? shuffle(e.synonyms).slice(0, 2) : [];
    const options = shuffle([answer, ...traps, ...others].filter((x, i, a) => a.findIndex((y) => lc(y) === lc(x)) === i).slice(0, 4));
    if (!options.includes(answer)) options[0] = answer;
    return { e, opposite, answer, options: shuffle(options) };
  });
}

export default function ParaQuiz() {
  const [qs] = useState(build);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [right, setRight] = useState(0);
  const [xp, setXp] = useState(0);
  const [end, setEnd] = useState(null);
  const q = qs[i];

  function pick(o) {
    if (picked) return;
    setPicked(o);
    if (o === q.answer) { setRight((r) => r + 1); addXp(XP.right); setXp((x) => x + XP.right); }
  }
  function next() {
    if (i + 1 >= qs.length) setEnd(finishSession(null));
    else { setI(i + 1); setPicked(null); }
  }

  if (end) return <div className="screen"><Summary title="Paraphrase quiz" right={right} total={qs.length} xp={xp} bonus={end.bonus} onAgain={() => go(`/play/para?r=${Date.now()}`)} /></div>;

  return (
    <div className="screen game">
      <GameHeader title="Paraphrase quiz" done={i + (picked ? 1 : 0)} total={qs.length} xp={xp} />
      <p className="eyebrow">Question {i + 1} of {qs.length}</p>
      <div className="card sentence">
        <p>{q.opposite ? <>Which is the <b className="bad-text">OPPOSITE</b> of</> : 'Which word could replace'} <mark>{q.e.key}</mark>{q.opposite ? '?' : ' in your answer?'}</p>
      </div>
      <div className="options">
        {q.options.map((o) => {
          const state = !picked ? '' : o === q.answer ? 'ok' : o === picked ? 'bad' : 'dim';
          return <button key={o} className={`option ${state}`} disabled={!!picked} onClick={() => pick(o)}>{o}</button>;
        })}
      </div>
      {picked && (
        <div className={`feedback ${picked === q.answer ? 'ok' : 'bad'}`}>
          <b>{picked === q.answer ? '✓ Correct' : q.opposite && q.e.synonyms.includes(picked) ? '✗ Careful — that is a synonym, not an opposite' : '✗ Not quite'}</b>
          <p className="small"><span className="muted">Question:</span> {q.e.q}<br /><span className="muted">Paraphrase:</span> <b>{q.e.p}</b></p>
          <p className="small muted">Also: {q.e.synonyms.filter((x) => x !== q.answer).slice(0, 4).join(', ')}</p>
          <button className="btn primary block" onClick={next} autoFocus>{i + 1 >= qs.length ? 'Finish' : 'Next →'}</button>
        </div>
      )}
    </div>
  );
}
