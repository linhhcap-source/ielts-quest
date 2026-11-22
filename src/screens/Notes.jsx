import { useEffect, useState } from 'react';
import tasks from '../data/listening.json';
import { getState, answer, addXp, finishSession, saveResult, XP } from '../lib/store';
import { speakScript, stopSpeaking } from '../lib/speech';
import { back, go } from '../lib/router';
import { Empty } from '../components/ui';

const norm = (x) => (x || '').trim().toLowerCase().replace(/[$,]/g, '').replace(/\s+/g, ' ');

export default function Notes({ id }) {
  const task = tasks.find((t) => t.id === id);
  const [ans, setAns] = useState({});
  const [plays, setPlays] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [result, setResult] = useState(null);
  const [showScript, setShowScript] = useState(false);
  useEffect(() => stopSpeaking, []);

  if (!task) return <Empty icon="?" title="Task not found"><button className="btn" onClick={() => go('/listening')}>Listening</button></Empty>;
  const fields = task.form.fields;

  function play() {
    if (playing) { stopSpeaking(); setPlaying(false); return; }
    setPlaying(true);
    setPlays((n) => n + 1);
    speakScript(task.script, getState().settings.speechRate, { onEnd: () => setPlaying(false) });
  }

  function check() {
    stopSpeaking(); setPlaying(false);
    let right = 0, xp = 0;
    fields.forEach((f, i) => {
      const ok = f.a.some((a) => norm(a) === norm(ans[i]));
      if (ok) right++;
      if (f.word) xp += answer(f.word, ok, 'game');
      else if (ok) { addXp(XP.right); xp += XP.right; }
    });
    saveResult(`notes:${task.id}`, right, fields.length);
    const r = finishSession('drill');
    setResult({ right, xp: xp + r.bonus, questComplete: r.questComplete });
  }

  const ok = (i) => fields[i].a.some((a) => norm(a) === norm(ans[i]));

  return (
    <div className="screen game">
      <header className="game-header">
        <button className="icon-btn" onClick={() => { stopSpeaking(); back(); }} aria-label="Quit">✕</button>
        <div className="grow"><b>{task.title}</b><div className="muted small">{task.section}</div></div>
      </header>
      {result && (
        <div className="card result-card">
          {result.questComplete && <div className="quest-banner">🏆 Today's quest complete! +50 XP</div>}
          <h2>{result.right}/{fields.length} correct · +{result.xp} XP</h2>
          <div className="row gap"><button className="btn ghost sm" onClick={() => go('/listening')}>More listening</button><button className="btn primary sm" onClick={() => go('/')}>Back to today</button></div>
        </div>
      )}
      <div className="play-row">
        <button className={`play-btn ${playing ? 'playing' : ''}`} onClick={play} aria-label={playing ? 'Stop' : 'Play recording'}>{playing ? '■' : '▶'}</button>
        <span className="muted small">{playing ? 'Playing… fill in the gaps as you listen' : plays === 0 ? 'Read the form first (30 s), then press play.' : `Played ${plays}× — in the real test you hear it once.`}</span>
      </div>
      <section className="card form-sheet">
        <h3>{task.form.title}</h3>
        <p className="muted small">{task.instruction}</p>
        {fields.map((f, i) => (
          <div key={i} className={`form-line ${result ? (ok(i) ? 'ok' : 'bad') : ''}`}>
            <span className="qn">{i + 1}</span>
            <span className="grow">
              {f.label}{' '}{f.before}
              <input value={ans[i] || ''} onChange={(e) => !result && setAns({ ...ans, [i]: e.target.value })} disabled={!!result}
                autoCapitalize="off" autoCorrect="off" spellCheck="false" aria-label={`${i + 1}. ${f.label}`} />
              {' '}{f.after}
              {result && !ok(i) && <span className="why small"> → <b>{f.a[0]}</b></span>}
            </span>
          </div>
        ))}
      </section>
      {!result ? (
        <button className="btn primary block" onClick={check} disabled={!Object.values(ans).some((v) => v.trim())}>Check answers</button>
      ) : (
        <>
          <button className="btn ghost block" onClick={() => setShowScript(!showScript)}>{showScript ? 'Hide' : 'Show'} transcript</button>
          {showScript && (
            <div className="card transcript">
              {task.script.map(([who, text], i) => <p key={i}><b className="muted">{who}:</b> {text}</p>)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
