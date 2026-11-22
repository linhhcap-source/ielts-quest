import { useState, useRef } from 'react';
import passages from '../data/passages.json';
import { answer, addXp, finishSession, saveResult, XP } from '../lib/store';
import { back, go } from '../lib/router';
import WordLookup from '../components/WordLookup';
import { Empty } from '../components/ui';

const LETTERS = 'ABCDEFGH';
const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii'];
const norm = (x) => (x || '').trim().toLowerCase().replace(/\s+/g, ' ');

/** A paragraph where every word is tappable. */
function TapText({ text, onTap }) {
  const sentences = text.match(/[^.!?]+[.!?]+['’)]?\s*|[^.!?]+$/g) || [text];
  return sentences.map((sent, si) => (
    <span key={si}>
      {sent.split(/([A-Za-zÀ-ỹ][A-Za-zÀ-ỹ'’-]*)/).map((part, i) =>
        i % 2 ? <span key={i} className="tap" onClick={() => onTap(part.replace(/[’']s$/, ''), sent.trim())}>{part}</span> : part)}
    </span>
  ));
}

export default function Reading({ id }) {
  const passage = passages.find((p) => p.id === id);
  const [tab, setTab] = useState('passage');
  const [ans, setAns] = useState({});
  const [result, setResult] = useState(null);
  const [lookup, setLookup] = useState(null);
  const topRef = useRef(null);

  if (!passage) return <Empty icon="?" title="Passage not found"><button className="btn" onClick={() => go('/reading')}>All passages</button></Empty>;

  const total = passage.questions.reduce((n, q) => n + q.items.length, 0);
  const answered = Object.values(ans).filter((v) => v !== '' && v != null).length;
  const isRight = (q, item, v) => q.type === 'tfng' ? v === item.a : q.type === 'headings' ? Number(v) === item.a : item.a.some((a) => norm(a) === norm(v));

  function check() {
    let right = 0, xp = 0;
    passage.questions.forEach((q, qi) => q.items.forEach((item, ii) => {
      const ok = isRight(q, item, ans[`${qi}-${ii}`]);
      if (ok) right++;
      if (item.word) xp += answer(item.word, ok, 'game');
      else if (ok) { addXp(XP.right); xp += XP.right; }
    }));
    saveResult(`reading:${passage.id}`, right, total);
    const r = finishSession('drill');
    setResult({ right, xp: xp + r.bonus, questComplete: r.questComplete });
    setTab('questions');
    topRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  const set = (k, v) => !result && setAns({ ...ans, [k]: v });
  const mark = (q, item, k) => (result ? (isRight(q, item, ans[k]) ? 'ok' : 'bad') : '');

  return (
    <div className="screen game" ref={topRef}>
      <header className="game-header">
        <button className="icon-btn" onClick={back} aria-label="Quit">✕</button>
        <div className="game-progress" role="progressbar" aria-valuenow={answered} aria-valuemax={total}><div style={{ width: `${(answered / total) * 100}%` }} /></div>
        <span className="xp-chip">{answered}/{total}</span>
      </header>
      <div className="seg" role="tablist">
        <button role="tab" aria-selected={tab === 'passage'} className={tab === 'passage' ? 'on' : ''} onClick={() => setTab('passage')}>Passage</button>
        <button role="tab" aria-selected={tab === 'questions'} className={tab === 'questions' ? 'on' : ''} onClick={() => setTab('questions')}>Questions ({total})</button>
      </div>

      {result && (
        <div className="card result-card">
          {result.questComplete && <div className="quest-banner">🏆 Today's quest complete! +50 XP</div>}
          <h2>{result.right}/{total} correct · +{result.xp} XP</h2>
          <p className="muted small">{result.right === total ? 'Perfect score.' : 'Check the explanations below, then reread the passage to see why.'}</p>
          <div className="row gap"><button className="btn ghost sm" onClick={() => go('/reading')}>More passages</button><button className="btn primary sm" onClick={() => go('/')}>Back to today</button></div>
        </div>
      )}

      {tab === 'passage' ? (
        <article className="card passage">
          <p className="eyebrow">{passage.topic}</p>
          <h2>{passage.title}</h2>
          {passage.paragraphs.map((para, i) => (
            <p key={i}><b className="para-letter">{LETTERS[i]}</b> <TapText text={para} onTap={(token, sentence) => setLookup({ token, sentence })} /></p>
          ))}
          <p className="muted small">Tip: tap any word to see its card.</p>
          <button className="btn primary block" onClick={() => { setTab('questions'); topRef.current?.scrollIntoView(); }}>Go to questions →</button>
        </article>
      ) : (
        <div className="questions">
          {passage.questions.map((q, qi) => (
            <section key={qi} className="card qset">
              <h3>{q.type === 'tfng' ? 'True / False / Not Given' : q.type === 'headings' ? 'Matching headings' : 'Sentence completion'}</h3>
              <p className="muted small">{q.instruction}</p>
              {q.type === 'headings' && (
                <ol className="headings-list">{q.headings.map((h, i) => <li key={i}><b>{ROMAN[i]}</b> {h}</li>)}</ol>
              )}
              {q.items.map((item, ii) => {
                const k = `${qi}-${ii}`;
                return (
                  <div key={k} className={`qitem ${mark(q, item, k)}`}>
                    {q.type === 'tfng' && (
                      <>
                        <p>{item.q}</p>
                        <div className="tfng">
                          {['True', 'False', 'Not Given'].map((o) => (
                            <button key={o} className={`${ans[k] === o ? 'on' : ''} ${result && o === item.a ? 'answer' : ''}`} onClick={() => set(k, o)} disabled={!!result}>{o}</button>
                          ))}
                        </div>
                      </>
                    )}
                    {q.type === 'headings' && (
                      <label className="row gap">
                        <b className="para-letter">{LETTERS[item.para]}</b>
                        <select value={ans[k] ?? ''} onChange={(e) => set(k, e.target.value)} disabled={!!result} aria-label={`Heading for paragraph ${LETTERS[item.para]}`}>
                          <option value="">Choose a heading…</option>
                          {q.headings.map((h, i) => <option key={i} value={i}>{ROMAN[i]}. {h}</option>)}
                        </select>
                      </label>
                    )}
                    {q.type === 'completion' && (
                      <p className="completion">
                        {item.q.split('___')[0]}
                        <input value={ans[k] || ''} onChange={(e) => set(k, e.target.value)} disabled={!!result} autoCapitalize="off" autoCorrect="off" spellCheck="false" aria-label={item.q} />
                        {item.q.split('___')[1]}
                      </p>
                    )}
                    {result && (
                      <p className="why small">
                        {isRight(q, item, ans[k]) ? '✓ ' : '✗ '}
                        Answer: <b>{q.type === 'headings' ? `${ROMAN[item.a]}. ${q.headings[item.a]}` : Array.isArray(item.a) ? item.a[0] : item.a}</b>
                        {item.why && <span className="muted"> — {item.why}</span>}
                      </p>
                    )}
                  </div>
                );
              })}
            </section>
          ))}
          {!result && (
            <button className="btn primary block" onClick={check} disabled={answered === 0}>
              {answered < total ? `Check answers (${total - answered} unanswered)` : 'Check answers'}
            </button>
          )}
        </div>
      )}

      {lookup && <WordLookup token={lookup.token} sentence={lookup.sentence} topic={passage.topic} onClose={() => setLookup(null)} />}
    </div>
  );
}
