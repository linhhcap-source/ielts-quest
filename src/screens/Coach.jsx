import { useEffect, useRef, useState } from 'react';
import { useStore, getState, setCourse, saveAnswer, saveWritingNote, removeWritingNote, addXp, finishSession, XP } from '../lib/store';
import { UNITS, chartById, nextUnit, unitsDone } from '../lib/coach';
import { checkPart, copied } from '../lib/task1check';
import { wordCount } from '../lib/proofread';
import { shuffle } from '../lib/words';
import { go } from '../lib/router';
import Chart from '../components/Chart';
import ProofPanel from '../components/ProofPanel';
import { Rich, Annotated } from '../components/Blocks';

// ---------------------------------------------------------------- steps

/** Scroll feedback into view so the sticky Continue bar never hides it. */
const showMe = (el) => el && setTimeout(() => el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 30);

function Vi({ text }) {
  const s = useStore();
  if (!text || s.settings.guideVi === false) return null;
  return <p className="vi-note"><b>🇻🇳</b> {text}</p>;
}
const ChartFor = ({ id }) => (id ? <Chart chart={chartById(id)} /> : null);

function Teach({ step }) {
  return (
    <section className="card coach-card">
      <h2>{step.title}</h2>
      <p className="coach-text"><Rich text={step.text} /></p>
      <Vi text={step.vi} />
    </section>
  );
}

/** Worked example: reveal the writer's thinking one step at a time. */
function Reveal({ step, onDone }) {
  const [n, setN] = useState(0);
  const all = n >= step.items.length;
  const more = () => { setN(n + 1); if (n + 1 >= step.items.length) onDone(); };
  return (
    <>
      <ChartFor id={step.chart} />
      <section className="card coach-card">
        <p className="eyebrow">Worked example</p>
        <h2>{step.title}</h2>
        {step.source && <p className="source">“{step.source}”</p>}
        <ol className="reveal-list">
          {step.items.slice(0, n).map((it, i) => (
            <li key={i} className="reveal-item">
              <b>{it.label}</b>
              {it.from && it.from !== it.to && <span className="from">{it.from}</span>}
              <span className="to">{it.from && it.from !== it.to ? '→ ' : ''}{it.to}</span>
              <span className="why">💭 {it.why}</span>
            </li>
          ))}
        </ol>
        {!all
          ? <button className="btn primary block" onClick={more}>{n === 0 ? 'Show me step 1' : `Show step ${n + 1}`} ({n}/{step.items.length})</button>
          : step.result && <div className="result-sentence"><span className="eyebrow">Result</span><p>{step.result}</p></div>}
      </section>
    </>
  );
}

/** Multiple choice that teaches: a wrong answer explains why and gives a hint, then you try again. */
function Choose({ step, onDone }) {
  const need = step.multi || 1;
  const [tried, setTried] = useState([]);   // wrong options tried
  const [sel, setSel] = useState([]);       // for multi
  const [done, setDone] = useState(false);
  const [last, setLast] = useState(null);
  const okOpts = step.options.filter((o) => o.ok);
  const giveUp = tried.length >= 2;

  function pick(o) {
    if (done) return;
    if (need > 1) { setSel(sel.includes(o) ? sel.filter((x) => x !== o) : sel.length < need ? [...sel, o] : sel); return; }
    setLast(o);
    if (o.ok) { setDone(true); if (!tried.length) addXp(XP.right); onDone(); }
    else setTried([...tried, o]);
  }
  function checkMulti() {
    const wrong = sel.filter((o) => !o.ok);
    if (!wrong.length) { setDone(true); if (!tried.length) addXp(XP.right * 2); onDone(); }
    else { setTried([...tried, ...wrong.filter((w) => !tried.includes(w))]); setSel(sel.filter((o) => o.ok)); setLast(wrong[0]); }
  }
  function reveal() { setDone(true); setSel(okOpts); onDone(); }

  return (
    <>
      <ChartFor id={step.chart} />
      <section className="card coach-card">
        <h3>{step.q}</h3>
        {need > 1 && <p className="muted small">Choose {need}.</p>}
        <div className="options one-col">
          {step.options.map((o) => {
            const st = done ? (o.ok ? 'ok' : tried.includes(o) ? 'bad' : 'dim') : tried.includes(o) ? 'bad' : sel.includes(o) ? 'on' : '';
            return <button key={o.t} className={`option left ${st}`} disabled={done || tried.includes(o)} onClick={() => pick(o)}>{o.t}</button>;
          })}
        </div>
        {need > 1 && !done && <button className="btn primary block" disabled={sel.length !== need} onClick={checkMulti}>Check</button>}
        {last && !last.ok && !done && (
          <div ref={showMe} className="coach-feedback try">
            <b>Not quite.</b> {last.why}
            {step.hint && <p className="small">💡 Hint: {step.hint}</p>}
            {giveUp ? <button className="btn ghost sm" onClick={reveal}>Show me the answer</button> : <p className="small muted">Try again.</p>}
          </div>
        )}
        {done && (
          <div ref={showMe} className="coach-feedback good">
            {(need > 1 ? okOpts : [last?.ok ? last : okOpts[0]]).map((o) => <p key={o.t}>✓ {o.why}</p>)}
          </div>
        )}
      </section>
    </>
  );
}

/** Sentence builder: choose each piece; wrong pieces explain why. */
function Build({ step, onDone }) {
  const [chosen, setChosen] = useState({}); // slot index -> option (correct)
  const [wrong, setWrong] = useState({});   // slot index -> last wrong option
  const complete = step.slots.every((_, i) => chosen[i]);
  function choose(i, o) {
    if (!o.ok) return setWrong({ ...wrong, [i]: o });
    const next = { ...chosen, [i]: o };
    setChosen(next);
    if (step.slots.every((_, k) => next[k])) { addXp(XP.right); onDone(); }
  }
  const sentence = step.slots.map((_, i) => chosen[i]?.t || '____').join(' ').replace(/ ([.,])/g, '$1');
  return (
    <>
      <ChartFor id={step.chart} />
      <section className="card coach-card">
        <h3>{step.q}</h3>
        {step.source && <p className="source">“{step.source}”</p>}
        <div className={`build-preview ${complete ? 'done' : ''}`}>{sentence}</div>
        {step.slots.map((slot, i) => (
          <div key={i} className="slot-row">
            <span className="eyebrow">{i + 1}. {slot.label}</span>
            <div className="slot-options">
              {slot.options.map((o) => (
                <button key={o.t} className={`chip-opt ${chosen[i] === o ? 'ok' : wrong[i] === o ? 'bad' : ''}`} disabled={!!chosen[i]}
                  onClick={() => choose(i, o)}>{o.t}</button>
              ))}
            </div>
            {wrong[i] && !chosen[i] && <p ref={showMe} className="small slot-why bad-text">✗ {wrong[i].why} Try another.</p>}
            {chosen[i] && <p ref={showMe} className="small slot-why good-text">✓ {chosen[i].why}</p>}
          </div>
        ))}
      </section>
    </>
  );
}

/** Put sentences in order. */
function Order({ step, onDone }) {
  const [pool] = useState(() => { let p; do { p = shuffle(step.sentences.map((t, i) => ({ t, i }))); } while (p.every((x, k) => x.i === k)); return p; });
  const [seq, setSeq] = useState([]);
  const [msg, setMsg] = useState(null);
  const [done, setDone] = useState(false);
  function tap(x) {
    if (done) return;
    if (x.i !== seq.length) { setMsg(`Not that one yet. ${step.hints[seq.length]}`); return; }
    const n = [...seq, x];
    setSeq(n); setMsg(null);
    if (n.length === step.sentences.length) { setDone(true); addXp(XP.right); onDone(); }
  }
  return (
    <>
      <ChartFor id={step.chart} />
      <section className="card coach-card">
        <h3>{step.q}</h3>
        <ol className="order-built">
          {seq.map((x, k) => <li key={x.i}><span className="eyebrow">{step.labels[k]}</span>{x.t}</li>)}
          {!done && <li className="placeholder">Tap sentence {seq.length + 1}…</li>}
        </ol>
        {!done && <div className="order-pool">{pool.filter((x) => !seq.includes(x)).map((x) => <button key={x.i} className="option left" onClick={() => tap(x)}>{x.t}</button>)}</div>}
        {msg && <div ref={showMe} className="coach-feedback try">💡 {msg}</div>}
        {done && <div ref={showMe} className="coach-feedback good">✓ That's the logical order: {step.labels.join(' → ')}.</div>}
      </section>
    </>
  );
}

function evalChecks(checks, text, source) {
  const t = text.trim();
  const sentences = (t.match(/[^.!?]+[.!?]+/g) || []).length;
  const wc = wordCount(t);
  return checks.map((c) => {
    let pass;
    if (c.re) pass = new RegExp(c.re, 'im').test(t) === (c.want !== false);
    else if (c.nocopy) pass = copied(t, source || '').length === 0;
    else if (c.minSentences) pass = sentences >= c.minSentences;
    else if (c.minWords) pass = wc >= c.minWords && (!c.maxWords || wc <= c.maxWords);
    else if (c.distinct) pass = new Set((t.toLowerCase().match(new RegExp(c.distinct, 'gi')) || []).map((x) => x.toLowerCase())).size >= (c.min || 2);
    return { ok: pass, text: pass ? c.ok : c.no };
  });
}

/** Correct a sentence with mistakes. */
function Fix({ step, onDone }) {
  const [text, setText] = useState(step.wrong);
  const [res, setRes] = useState(null);
  const [show, setShow] = useState(false);
  const allOk = res && res.every((r) => r.ok);
  function check() { const r = evalChecks(step.checks, text); setRes(r); if (r.every((x) => x.ok)) { addXp(XP.right); onDone(); } }
  return (
    <section className="card coach-card">
      <h3>🔧 {step.q}</h3>
      <p className="gb bad">{step.wrong}</p>
      <textarea className="coach-input" rows="3" value={text} onChange={(e) => { setText(e.target.value); setRes(null); }} spellCheck="false" aria-label="Your corrected sentence" />
      <button className="btn primary" onClick={check}>Check</button>
      {res && <ul ref={showMe} className="live-checks">{res.map((r, i) => <li key={i} className={r.ok ? 'ok' : 'no'}>{r.ok ? '✓' : '•'} <Rich text={r.text} /></li>)}</ul>}
      {res && !allOk && !show && <button className="btn ghost sm" onClick={() => { setShow(true); onDone(); }}>Show me a correct version</button>}
      {(allOk || show) && <div ref={showMe} className="coach-feedback good"><span className="eyebrow">A correct version</span><p>{step.model}</p></div>}
    </section>
  );
}

/** Free writing with frames, live checks, then the model. */
function Write({ step, onDone, unitId }) {
  const s = getState();
  const chart = step.chart ? chartById(step.chart) : null;
  const key = step.save || `${unitId}:${step.q}`;
  const [text, setText] = useState(() => s.answers[key] || (step.prefill ? s.answers[step.prefill] : '') || '');
  const [checked, setChecked] = useState(false);
  const [showModel, setShowModel] = useState(false);
  const checks = !text.trim() ? [] : step.part && chart
    ? checkPart(step.part, text, step.title ? { ...chart, caption: step.title } : chart)
    : evalChecks(step.checks || [], text, step.source);
  const passed = checks.filter((c) => c.ok === true).length, todo = checks.filter((c) => c.ok === false).length;
  function change(v) { setText(v); saveAnswer(key, v); }
  function check() { setChecked(true); onDone(); if (!todo) addXp(XP.right * 2); }

  return (
    <>
      {chart && <Chart chart={chart} />}
      <section className="card coach-card">
        <h3>✍️ {step.q}</h3>
        {(step.title || step.source) && <p className="source">“{step.title || step.source}”</p>}
        {step.tips && <ul className="small tips">{step.tips.map((t) => <li key={t}>💡 {t}</li>)}</ul>}
        {step.frames && (
          <details className="frames-box">
            <summary className="small">🧩 Stuck? Tap a sentence frame to start</summary>
            <div className="frames">{step.frames.map((f) => <button key={f} className="frame" onClick={() => change((text.trim() ? text.trim() + ' ' : '') + f)}>{f}</button>)}</div>
          </details>
        )}
        <textarea className="coach-input" rows="5" value={text} onChange={(e) => change(e.target.value)} spellCheck="true" lang="en-AU" placeholder="Write here…" aria-label={step.q} />
        <div className="row between small"><span className="muted">{wordCount(text)} words · saved automatically</span>{checks.length > 0 && <span>{passed} ✓ · {todo} to improve</span>}</div>
        {checks.length > 0 && <ul className="live-checks">{checks.map((c, i) => <li key={i} className={c.ok === true ? 'ok' : c.ok === false ? 'no' : 'tip'}>{c.ok === true ? '✓' : c.ok === false ? '•' : 'ℹ'} <Rich text={c.text} /></li>)}</ul>}
        {!checked
          ? <button className="btn primary" disabled={!text.trim()} onClick={check}>I've finished. Compare with a model</button>
          : !showModel && <button className="btn ghost" onClick={() => setShowModel(true)}>Show the model answer</button>}
        {checked && (todo > 0 ? <p className="small muted">You can still improve it using the • points above. Your text saves as you edit.</p> : <p className="small good-text">✓ Everything the checker looks for is there.</p>)}
        {showModel && (
          <div ref={showMe} className="coach-feedback good">
            <span className="eyebrow">Model answer</span>
            <p>{step.model}</p>
            <p className="small muted">Compare: Did you include the same information? Which phrases could you borrow next time? (Save one to your notes.)</p>
          </div>
        )}
      </section>
    </>
  );
}

function Review({ step, onDone }) {
  const s = useStore();
  const parts = step.keys.map((k) => s.answers[k] || '');
  const text = parts.filter(Boolean).join('\n\n');
  useEffect(() => { onDone(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <Chart chart={chartById(step.chart)} />
      <section className="card coach-card">
        <h3>📄 {step.q}</h3>
        <p className={`wc ${wordCount(text) >= 150 ? 'ok' : ''}`}>{wordCount(text)} / 150 words</p>
        <div className="full-report">{parts.map((p, i) => <p key={i} className={p ? '' : 'missing'}>{p || ['(introduction missing)', '(overview missing)', '(body 1 missing)', '(body 2 missing)'][i]}</p>)}</div>
      </section>
      {text && <ProofPanel text={text} task={1} />}
      <details className="card"><summary><b>Model report</b> ({wordCount(step.model.join(' '))} words)</summary>{step.model.map((p) => <p key={p}>{p}</p>)}</details>
    </>
  );
}

function Recap({ step, unit }) {
  const s = useStore();
  return (
    <section className="card coach-card recap">
      <p className="eyebrow">Key points</p>
      <h2>Remember</h2>
      <ul>
        {step.points.map((p) => {
          const saved = s.writingNotes.some((n) => n.text === p);
          return (
            <li key={p}>
              <span>{p}</span>
              <button className={`pin ${saved ? 'on' : ''}`} onClick={() => (saved ? removeWritingNote(p) : saveWritingNote(p, unit.title))} aria-label={saved ? 'Remove from my notes' : 'Save to my notes'}>{saved ? '📌 Saved' : '📌 Save'}</button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const AUTO_DONE = new Set(['teach', 'chart-intro', 'annotated', 'recap', 'go']);

// ---------------------------------------------------------------- unit player

function Player({ unit }) {
  const s = useStore();
  const saved = s.course?.[unit.id];
  const [i, setI] = useState(() => (saved && !saved.done ? Math.min(saved.step || 0, unit.steps.length - 1) : 0));
  const [doneSteps, setDoneSteps] = useState({});
  const [finished, setFinished] = useState(null);
  const top = useRef(null);
  const step = unit.steps[i];
  const ready = AUTO_DONE.has(step.type) || doneSteps[i];
  const markDone = () => setDoneSteps((d) => ({ ...d, [i]: true }));

  function goTo(n) { setI(n); setCourse(unit.id, { step: n }); top.current?.scrollIntoView(); window.scrollTo(0, 0); }
  function next() {
    if (i + 1 < unit.steps.length) return goTo(i + 1);
    const first = !saved?.done;
    setCourse(unit.id, { done: true, step: 0 });
    if (first) addXp(40);
    setFinished(finishSession('drill'));
  }

  if (finished) {
    const nu = nextUnit(getState());
    return (
      <div className="screen">
        {finished.questComplete && <div className="quest-banner">🏆 Today's quest complete! +50 XP</div>}
        <section className="card coach-card center">
          <div className="empty-icon">✓</div>
          <h2>Lesson complete: {unit.title}</h2>
          <p className="muted">{unitsDone(getState())} of {UNITS.length} lessons done · +40 XP</p>
          {nu ? <button className="btn primary block" onClick={() => go(`/coach?u=${nu.id}&r=${Date.now()}`)}>Next lesson: {nu.title} →</button> : <p className="note">🎉 You finished the whole course! Keep practising with the Task 1 and Task 2 drills.</p>}
          <div className="row gap center"><button className="btn ghost" onClick={() => go('/coach')}>All lessons</button><button className="btn ghost" onClick={() => go('/')}>Today</button></div>
        </section>
      </div>
    );
  }

  const C = { teach: Teach, reveal: Reveal, choose: Choose, build: Build, order: Order, fix: Fix, write: Write, review: Review, recap: Recap }[step.type];
  return (
    <div className="screen game" ref={top}>
      <header className="game-header">
        <button className="icon-btn" onClick={() => go('/coach')} aria-label="Close lesson">✕</button>
        <div className="coach-dots" aria-label={`Step ${i + 1} of ${unit.steps.length}`}>{unit.steps.map((_, k) => <i key={k} className={k < i ? 'done' : k === i ? 'on' : ''} />)}</div>
      </header>
      <p className="eyebrow">Task {unit.task} · {unit.title}</p>
      {step.type === 'chart-intro' && <><Chart chart={chartById(step.chart)} /><section className="card coach-card"><p className="coach-text">{step.text}</p><Vi text={step.vi} /></section></>}
      {step.type === 'annotated' && <section className="card coach-card"><h3>{step.title}</h3><Annotated b={step} /></section>}
      {step.type === 'go' && <section className="card coach-card"><button className="btn primary block" onClick={() => go(step.to)}>{step.text}</button><p className="small muted">Or carry on to finish this lesson first.</p></section>}
      {C && <C key={`${unit.id}-${i}`} step={step} onDone={markDone} unit={unit} unitId={unit.id} />}
      <div className="row gap coach-nav">
        {i > 0 && <button className="btn ghost" onClick={() => goTo(i - 1)}>←</button>}
        <button className="btn primary grow" disabled={!ready} onClick={next}>
          {i + 1 === unit.steps.length ? 'Finish lesson ✓' : ready ? 'Continue →' : step.type === 'write' ? 'Write, then compare to continue' : step.type === 'reveal' ? 'Reveal all the steps to continue' : 'Answer to continue'}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- course map

export default function Coach({ unitId }) {
  const s = useStore();
  const unit = UNITS.find((u) => u.id === unitId);
  if (unit) return <Player key={unit.id} unit={unit} />;
  const nu = nextUnit(s);
  const n = unitsDone(s);
  return (
    <div className="screen">
      <h1>🎓 Writing Coach</h1>
      <p className="muted">Step-by-step lessons that <b>teach</b> you to write, one skill at a time: learn → watch an example → try with help → write on your own. About 6–9 minutes each.</p>
      <div className="bar"><div style={{ width: `${(n / UNITS.length) * 100}%` }} /></div>
      <p className="small muted">{n} of {UNITS.length} lessons done</p>
      {nu && <button className="btn primary block" onClick={() => go(`/coach?u=${nu.id}`)}>{n ? 'Continue' : 'Start'}: {nu.title} →</button>}
      {[1, 2].map((t) => (
        <section key={t}>
          <h2 className="section-title">Task {t} · {t === 1 ? 'Describe a chart' : 'Write an essay'}</h2>
          <ol className="unit-path">
            {UNITS.filter((u) => u.task === t).map((u) => {
              const st = s.course?.[u.id];
              return (
                <li key={u.id} className={st?.done ? 'done' : nu?.id === u.id ? 'next' : ''}>
                  <button onClick={() => go(`/coach?u=${u.id}`)}>
                    <span className="unit-dot">{st?.done ? '✓' : UNITS.indexOf(u) + 1}</span>
                    <span className="grow">
                      <b>{u.title}</b>
                      <span className="muted small block">{u.goal}</span>
                      {s.settings.guideVi !== false && <span className="muted small block">{u.vi_title}</span>}
                    </span>
                    <span className="small muted">{u.minutes} min</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
      <section className="card">
        <h3>📌 My writing notes</h3>
        {s.writingNotes.length ? (
          <ul className="my-notes">{s.writingNotes.map((nt) => <li key={nt.text}><span>{nt.text}<span className="muted small block">{nt.unit}</span></span><button className="icon-btn sm" onClick={() => removeWritingNote(nt.text)} aria-label="Remove">✕</button></li>)}</ul>
        ) : <p className="muted small">At the end of each lesson, tap 📌 Save on the points you want to remember. They collect here.</p>}
      </section>
      <p className="small muted">Want to read everything at once? The <button className="linklike" onClick={() => go('/guide?t=1')}>Task 1 guide</button> and <button className="linklike" onClick={() => go('/guide?t=2')}>Task 2 guide</button> are reference pages.</p>
    </div>
  );
}
