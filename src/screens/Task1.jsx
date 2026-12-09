import { useState } from 'react';
import charts from '../data/writing1.json';
import { getState, addXp, finishSession, saveResult, saveDraft, XP } from '../lib/store';
import { wordCount } from '../lib/proofread';
import { checkPart, framesFor } from '../lib/task1check';
import { back, go } from '../lib/router';
import Chart from '../components/Chart';
import ProofPanel from '../components/ProofPanel';
import { Empty } from '../components/ui';

const STEPS = ['Trends', 'Overview', 'Compare', 'Write', 'Model'];
const PARTS = [
  ['intro', 'Introduction', 'Paraphrase the title: The line graph / bar chart compares / illustrates … between … and …', '1 sentence · ~25 words · paraphrase the title'],
  ['overview', 'Overview', 'Overall, … (main trends, NO numbers). In addition, …', '"Overall, …" · 2 main features · no numbers'],
  ['body1', 'Body paragraph 1', '', 'First group of data · numbers + trend words + comparison'],
  ['body2', 'Body paragraph 2', '', 'Second group of data · numbers + trend words + comparison'],
];

/** One paragraph box with its purpose, tap-to-insert frames and live checks. */
function PartBox({ k, label, ph, goal, value, onChange, chart, hint }) {
  const [frames, setFrames] = useState(false);
  const checks = checkPart(k, value, chart);
  return (
    <div className="part-box">
      <div className="row between">
        <b>{label}</b>
        <button type="button" className="btn ghost sm" onClick={() => setFrames(!frames)}>{frames ? 'Hide frames' : '🧩 Sentence frames'}</button>
      </div>
      <p className="muted small">{goal}{hint ? ` · ${hint}` : ''}</p>
      {frames && (
        <div className="frames">
          <p className="small muted">Tap to add, then replace the [ ] parts:</p>
          {framesFor(k, chart).map((f) => (
            <button type="button" key={f} className="frame" onClick={() => onChange((value.trim() ? value.trim() + ' ' : '') + f)}>{f}</button>
          ))}
        </div>
      )}
      <textarea rows={k === 'intro' ? 2 : 4} value={value} onChange={(e) => onChange(e.target.value)} spellCheck="true" lang="en-AU" placeholder={ph || hint} aria-label={label} />
      {checks.length > 0 && (
        <ul className="live-checks">
          {checks.map((c, i) => <li key={i} className={c.ok === true ? 'ok' : c.ok === false ? 'no' : 'tip'}>{c.ok === true ? '✓' : c.ok === false ? '•' : 'ℹ'} {c.text}</li>)}
        </ul>
      )}
    </div>
  );
}

function MC({ item, value, onPick }) {
  return (
    <div className="qitem">
      <p>{item.q.split('___')[0]}<span className={`blank ${value ? (value === item.a ? 'ok' : 'bad') : ''} filled`}>{value || '______'}</span>{item.q.split('___')[1]}</p>
      <div className="options one-col">
        {item.options.map((o) => {
          const st = !value ? '' : o === item.a ? 'ok' : o === value ? 'bad' : 'dim';
          return <button key={o} className={`option ${st}`} disabled={!!value} onClick={() => onPick(o)}>{o}</button>;
        })}
      </div>
      {value && item.why && <p className="why small muted">{item.why}</p>}
    </div>
  );
}

export default function Task1({ id }) {
  const c = charts.find((x) => x.id === id);
  const [step, setStep] = useState(0);
  const [picks, setPicks] = useState({});
  const [ov, setOv] = useState([]);
  const [ovChecked, setOvChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [draft, setDraft] = useState(() => getState().drafts[`t1:${id}`] || { intro: '', overview: '', body1: '', body2: '' });
  const [done, setDone] = useState(null);
  if (!c) return <Empty icon="?" title="Chart not found"><button className="btn" onClick={() => go('/writing1')}>All charts</button></Empty>;

  const total = c.trends.length + 2 + c.compare.length;
  const pick = (k, item, v) => { setPicks({ ...picks, [k]: v }); if (v === item.a) { setScore((n) => n + 1); addXp(XP.right); } };
  const stepDone = [c.trends.every((_, k) => picks[`t${k}`]), ovChecked, c.compare.every((_, k) => picks[`c${k}`]), true, true];
  const fullText = PARTS.map(([k]) => draft[k]).filter(Boolean).join('\n\n');
  const wc = wordCount(fullText);

  function setPart(k, v) { const d = { ...draft, [k]: v }; setDraft(d); saveDraft(`t1:${id}`, d); }
  function checkOverview() {
    setOvChecked(true);
    const good = c.overview.options.filter((o) => o.ok).map((o) => o.text);
    const n = ov.filter((t) => good.includes(t)).length;
    setScore((s) => s + n); if (n) addXp(n * XP.right);
  }
  function toModel() {
    if (!done) {
      saveResult(`t1:${id}`, score, total);
      if (wc >= 150) addXp(30);
      setDone(finishSession('drill'));
    }
    setStep(4);
  }

  return (
    <div className="screen game">
      <header className="game-header">
        <button className="icon-btn" onClick={back} aria-label="Quit">✕</button>
        <ol className="stepper">{STEPS.map((s, k) => <li key={s} className={k === step ? 'on' : k < step ? 'done' : ''}>{s}</li>)}</ol>
      </header>
      <Chart chart={c} />

      {step === 0 && (
        <section className="card">
          <h3>1 · Choose the right trend language</h3>
          {c.trends.map((t, k) => <MC key={k} item={t} value={picks[`t${k}`]} onPick={(v) => pick(`t${k}`, t, v)} />)}
        </section>
      )}
      {step === 1 && (
        <section className="card">
          <h3>2 · Build the overview</h3>
          <p className="muted small">Pick the <b>2 main features</b>. An overview gives the big picture, with no numbers.</p>
          {c.overview.options.map((o) => {
            const on = ov.includes(o.text);
            const st = !ovChecked ? (on ? 'on' : '') : o.ok ? 'ok' : on ? 'bad' : 'dim';
            return (
              <button key={o.text} className={`pick-row ${st}`} disabled={ovChecked || (!on && ov.length >= 2)}
                onClick={() => setOv(on ? ov.filter((x) => x !== o.text) : [...ov, o.text])}>
                <span className="tick">{on ? '☑' : '☐'}</span><span>{o.text}{ovChecked && !o.ok && o.why && <span className="muted small block">{o.why}</span>}</span>
              </button>
            );
          })}
          {!ovChecked && <button className="btn primary block" disabled={ov.length !== 2} onClick={checkOverview}>Check</button>}
          {ovChecked && <p className="note">Start your overview with “Overall, …” and combine both features in one or two sentences.</p>}
        </section>
      )}
      {step === 2 && (
        <section className="card">
          <h3>3 · Comparison patterns</h3>
          {c.compare.map((t, k) => <MC key={k} item={t} value={picks[`c${k}`]} onPick={(v) => pick(`c${k}`, t, v)} />)}
          <p className="muted small">Useful: twice as many as · half as much as · overtook · more than tripled · X times higher than</p>
        </section>
      )}
      {step === 3 && (
        <section className="card form">
          <h3>4 · Write your report <span className={`wc ${wc >= 150 ? 'ok' : ''}`}>{wc}/150 words</span></h3>
          <p className="muted small">Your draft saves automatically. Spend about 20 minutes, or write just the intro and overview for a quick drill. Stuck? Tap <b>Sentence frames</b>, or read the <button type="button" className="linklike" onClick={() => go('/guide?t=1&l=structure')}>Task 1 guide</button>.</p>
          {PARTS.map(([k, label, ph, goal]) => (
            <PartBox key={k} k={k} label={label} ph={ph} goal={goal} hint={c.hints[k]} value={draft[k]} onChange={(v) => setPart(k, v)} chart={c} />
          ))}
        </section>
      )}
      {step === 3 && fullText.trim() && <ProofPanel text={fullText} task={1} />}
      {step === 4 && (
        <section className="card model">
          {done?.questComplete && <div className="quest-banner">🏆 Today's quest complete! +50 XP</div>}
          <h3>Model answer <span className="muted small">({wordCount(Object.values(c.model).join(' '))} words)</span></h3>
          <p className="muted small">Score {score}/{total}{wc >= 150 ? ' · +30 XP for a full report' : ''}. Compare structure and language with yours.</p>
          {PARTS.map(([k, label]) => (
            <div key={k} className="model-part">
              <span className="eyebrow">{label}</span>
              <p>{c.model[k]}</p>
              {draft[k] && <p className="mine small"><span className="muted">Yours:</span> {draft[k]}</p>}
            </div>
          ))}
          <div className="row gap"><button className="btn ghost" onClick={() => go('/writing1')}>More charts</button><button className="btn primary" onClick={() => go('/')}>Back to today</button></div>
        </section>
      )}

      {step < 4 && (
        <div className="row gap">
          {step > 0 && <button className="btn ghost" onClick={() => setStep(step - 1)}>← Back</button>}
          {step < 3 && <button className="btn primary grow" disabled={!stepDone[step]} onClick={() => setStep(step + 1)}>Next →</button>}
          {step === 3 && <button className="btn primary grow" onClick={toModel}>{wc ? 'See the model answer →' : 'Skip writing — see the model →'}</button>}
        </div>
      )}
    </div>
  );
}
