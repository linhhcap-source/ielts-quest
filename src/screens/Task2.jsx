import { useEffect, useMemo, useState } from 'react';
import prompts from '../data/writing2.json';
import bank from '../data/paraphrase.json';
import { getState, getWords, addXp, answer, finishSession, saveResult, saveDraft, XP } from '../lib/store';
import { wordCount } from '../lib/proofread';
import { back, go } from '../lib/router';
import ProofPanel from '../components/ProofPanel';
import { Empty } from '../components/ui';

const TYPES = [
  ['agree', 'Agree / disagree (opinion)'],
  ['discuss', 'Discuss both views + your opinion'],
  ['advdis', 'Advantages / disadvantages'],
  ['problem', 'Problem / solution (causes / solutions)'],
  ['twopart', 'Two-part (direct) question'],
];
const STEPS = ['Type', 'Paraphrase', 'Ideas', 'Write'];
const BODY = (opener, link) => `${opener} [main idea]. This is because [explain why]. For example, [specific example]. ${link} [link back to the question].`;
const SKELETON = {
  agree: ['[Paraphrase the question]. I [completely / partly] [agree / disagree] that [position], because [reason 1] and [reason 2].', BODY('Firstly,', 'Therefore,'), BODY('Furthermore,', 'As a result,'), 'In conclusion, I [agree / disagree] that [position in new words] because [idea 1] and [idea 2].'],
  discuss: ['[Paraphrase both views]. While [view A] has some merit, I believe that [your view].', 'On the one hand, some people argue that [view A]. This is because [explain]. For example, [example]. [Link: why this view is understandable].', 'On the other hand, others believe that [view B]. This is because [explain]. For instance, [example]. In my view, this argument is more convincing because [reason].', 'In conclusion, although [view A], I believe that [your view] because [main reason].'],
  advdis: ['[Paraphrase the question]. This essay will argue that the [advantages / disadvantages] of this trend clearly outweigh the [disadvantages / advantages].', BODY('The main advantage of [X] is that', 'This means that'), BODY('However, [X] also has a significant drawback:', 'Consequently,'), 'In conclusion, although [X] has some [drawbacks / benefits], its [benefits / drawbacks] are more significant because [reason].'],
  problem: ['[Paraphrase the question]. This essay will outline the main problems this causes and suggest some practical solutions.', 'The most serious problem is that [problem 1]. This is because [explain]. For example, [example]. A further issue is [problem 2], which [effect].', 'To tackle these problems, [who] should [solution 1]. This would [how it helps problem 1]. For instance, [example]. In addition, [solution 2] would help to [solve problem 2].', 'In conclusion, [the trend] causes [problem 1] and [problem 2], but these can be addressed by [solution 1] and [solution 2].'],
  twopart: ['[Paraphrase the question]. This is mainly due to [reason], and I believe it is a largely [positive / negative] development because [reason].', 'There are several reasons why [the trend]. The main one is that [reason 1]. For example, [example]. Another factor is [reason 2].', 'In my view, this is a largely [positive / negative] development. This is because [explain]. For instance, [example]. As a result, [link back to the question].', 'In conclusion, [trend] is mainly caused by [reason], and I believe it is [positive / negative] because [reason].'],
};
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Highlight the question words that need paraphrasing. */
function Prompt({ p }) {
  const keys = p.keywords.flatMap((k) => k.from.split(' / '));
  const re = new RegExp(`(${keys.map(esc).join('|')})`, 'gi');
  return <p className="prompt">{p.prompt.split(re).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))}</p>;
}

function Timer({ minutes, onStop }) {
  const [left, setLeft] = useState(minutes * 60);
  useEffect(() => { const t = setInterval(() => setLeft((s) => s - 1), 1000); return () => clearInterval(t); }, []);
  const m = Math.floor(Math.abs(left) / 60), s = String(Math.abs(left) % 60).padStart(2, '0');
  return <span className={`timer ${left < 0 ? 'over-red' : left < 120 ? 'warn-text' : ''}`} onClick={onStop}>{left < 0 ? '+' : ''}{m}:{s}</span>;
}

export default function Task2({ id }) {
  const p = prompts.find((x) => x.id === id);
  const [step, setStep] = useState(0);
  const [type, setType] = useState(null);
  const [para, setPara] = useState(null);
  const [own, setOwn] = useState('');
  const [score, setScore] = useState(0);
  const saved = getState().drafts[`t2:${id}`] || {};
  const [ideas, setIdeas] = useState(saved.ideas || [{ point: '', why: '', example: '', sowhat: '' }, { point: '', why: '', example: '', sowhat: '' }]);
  const [showIdeas, setShowIdeas] = useState(false);
  const [essay, setEssay] = useState(saved.essay || '');
  const [timer, setTimer] = useState(null);
  const [planned, setPlanned] = useState(null);
  const words = useMemo(() => getWords(getState()).filter((w) => p?.words.includes(w.id)), [p]);
  if (!p) return <Empty icon="?" title="Question not found"><button className="btn" onClick={() => go('/writing2')}>All questions</button></Empty>;

  const wc = wordCount(essay);
  const used = (w) => new RegExp(`\\b${esc(w.word.toLowerCase().replace(/e$/, ''))}[a-z]*\\b`, 'i').test(essay);
  const keep = (patch) => saveDraft(`t2:${id}`, { ideas, essay, ...patch });

  function pickType(t) { if (type) return; setType(t); if (t === p.type) { setScore((n) => n + 1); addXp(XP.right); } }
  function pickPara(i) { if (para != null) return; setPara(i); if (p.paraphrases[i].ok) { setScore((n) => n + 1); addXp(XP.right); } }
  function finishPlanning() {
    if (!planned) {
      saveResult(`t2:${id}`, score, 2);
      setPlanned(finishSession('drill'));
    }
    setStep(3);
  }
  function submitEssay() {
    words.forEach((w) => used(w) && answer(w.id, true, 'game'));
    if (wc >= 250) addXp(50);
    setTimer(null);
    setPlanned((x) => ({ ...x, essayDone: true }));
  }

  return (
    <div className="screen game">
      <header className="game-header">
        <button className="icon-btn" onClick={back} aria-label="Quit">✕</button>
        <ol className="stepper">{STEPS.map((s, k) => <li key={s} className={k === step ? 'on' : k < step ? 'done' : ''}>{s}</li>)}</ol>
      </header>
      <section className="card"><p className="eyebrow">Task 2 question</p><Prompt p={p} /></section>

      {step === 0 && (
        <section className="card">
          <h3>1 · What type of question is this?</h3>
          <div className="options one-col">
            {TYPES.map(([k, label]) => {
              const st = !type ? '' : k === p.type ? 'ok' : k === type ? 'bad' : 'dim';
              return <button key={k} className={`option ${st}`} disabled={!!type} onClick={() => pickType(k)}>{label}</button>;
            })}
          </div>
          {type && <p className="note">{p.why}</p>}
        </section>
      )}
      {step === 1 && (
        <section className="card">
          <h3>2 · Paraphrase the question</h3>
          <p className="muted small">Your introduction should say the same thing with different words. Which is the best paraphrase?</p>
          <div className="options one-col">
            {p.paraphrases.map((x, i) => {
              const st = para == null ? '' : x.ok ? 'ok' : i === para ? 'bad' : 'dim';
              return <button key={i} className={`option left ${st}`} disabled={para != null} onClick={() => pickPara(i)}>{x.text}{para != null && <span className="muted small block">{x.why}</span>}</button>;
            })}
          </div>
          <h4>Swap the highlighted words</h4>
          <table className="swap"><tbody>{p.keywords.map((k) => <tr key={k.from}><td><mark>{k.from}</mark></td><td>→ {k.to}</td></tr>)}</tbody></table>
          <details><summary className="small">More from the Paraphrase Bank</summary>
            <ul className="small">{bank.filter((b) => p.prompt.toLowerCase().includes(b.key)).map((b) => <li key={b.key}><b>{b.key}</b> → {b.synonyms.slice(0, 4).join(', ')}</li>)}</ul>
          </details>
          <label className="form">Now write your own first sentence:
            <textarea rows="2" value={own} onChange={(e) => setOwn(e.target.value)} spellCheck="true" lang="en-AU" placeholder="It is sometimes argued that…" />
          </label>
          {para != null && <p className="small"><span className="muted">Model introduction:</span> {p.modelIntro}</p>}
        </section>
      )}
      {step === 2 && (
        <section className="card form">
          <h3>3 · Plan two body paragraphs</h3>
          <p className="muted small">For each main idea, ask <b>Why?</b> → <b>For example?</b> → <b>So what?</b> That gives you a complete paragraph.</p>
          {ideas.map((idea, k) => (
            <fieldset key={k} className="idea">
              <legend>Body paragraph {k + 1}</legend>
              {[['point', 'Main idea'], ['why', 'Why?'], ['example', 'For example?'], ['sowhat', 'So what? (link back to the question)']].map(([f, label]) => (
                <label key={f}>{label}<input value={idea[f]} onChange={(e) => { const n = ideas.map((x, j) => (j === k ? { ...x, [f]: e.target.value } : x)); setIdeas(n); keep({ ideas: n }); }} /></label>
              ))}
              {showIdeas && <p className="small sample"><b>Sample:</b> {p.ideas[k].point}. <i>Why?</i> {p.ideas[k].why} <i>e.g.</i> {p.ideas[k].example} <i>So what?</i> {p.ideas[k].sowhat}</p>}
            </fieldset>
          ))}
          {!showIdeas && <button className="btn ghost sm" onClick={() => setShowIdeas(true)}>💡 Show sample ideas</button>}
          <p className="small">Try to use: {words.map((w) => <span key={w.id} className="chip accent">{w.word}</span>)}</p>
        </section>
      )}
      {step === 3 && (
        <>
          {planned?.questComplete && <div className="quest-banner">🏆 Today's quest complete! +50 XP</div>}
          <section className="card form">
            <div className="row between">
              <h3>4 · Write (optional)</h3>
              {timer ? <Timer minutes={timer} onStop={() => setTimer(null)} /> : (
                <span className="row gap"><button className="btn ghost sm" onClick={() => setTimer(15)}>⏱ 15 min</button><button className="btn ghost sm" onClick={() => setTimer(40)}>⏱ 40 min</button></span>
              )}
            </div>
            <p className="muted small">Planning drill done ✓. Write a full essay (40 min, 250+ words) or just one body paragraph (15 min). Press Enter twice between paragraphs.</p>
            <div className="row gap wrap">
              <button className="btn ghost sm" onClick={() => {
                const sk = SKELETON[p.type].join('\n\n');
                if (!essay.trim() || confirm('Replace what you have written with the essay template?')) { setEssay(sk); keep({ essay: sk }); }
              }}>🧩 Insert essay template</button>
              <button className="btn ghost sm" onClick={() => go('/guide?t=2&l=templates')}>📘 Templates by type</button>
              <button className="btn ghost sm" onClick={() => go('/linking')}>🔗 Linking words</button>
            </div>
            <textarea className="essay" rows="14" value={essay} onChange={(e) => { setEssay(e.target.value); keep({ essay: e.target.value }); }} spellCheck="true" lang="en-AU" placeholder={p.modelIntro.split('.')[0] + '…'} aria-label="Your essay" />
            <div className="row between small">
              <span className={`wc ${wc >= 250 ? 'ok' : ''}`}>{wc} / 250 words</span>
              <span>{words.map((w) => <span key={w.id} className={`chip ${used(w) ? 'good' : ''}`}>{used(w) ? '✓ ' : ''}{w.word}</span>)}</span>
            </div>
            {!planned?.essayDone
              ? <button className="btn primary" disabled={!wc} onClick={submitEssay}>I've finished writing</button>
              : <p className="note">Saved ✓ {wc >= 250 ? '+50 XP for a full essay.' : ''} Copy it into your notes or show a teacher for a band score.</p>}
          </section>
          {essay.trim() && <ProofPanel text={essay} task={2} needsPosition={true} />}
          <div className="row gap"><button className="btn ghost" onClick={() => go('/writing2')}>More questions</button><button className="btn primary" onClick={() => go('/')}>Back to today</button></div>
        </>
      )}

      {step < 3 && (
        <div className="row gap">
          {step > 0 && <button className="btn ghost" onClick={() => setStep(step - 1)}>← Back</button>}
          {step < 2 && <button className="btn primary grow" disabled={step === 0 ? !type : para == null} onClick={() => setStep(step + 1)}>Next →</button>}
          {step === 2 && <button className="btn primary grow" onClick={finishPlanning}>Done planning →</button>}
        </div>
      )}
    </div>
  );
}
