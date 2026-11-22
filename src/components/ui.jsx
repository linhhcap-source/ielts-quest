import { speak, canSpeak } from '../lib/speech';
import { getState } from '../lib/store';
import { BOX_LABELS } from '../lib/srs';
import { go, back } from '../lib/router';

export function SpeakButton({ text, label = 'Listen', small }) {
  if (!canSpeak()) return null;
  return (
    <button type="button" className={`icon-btn ${small ? 'sm' : ''}`} aria-label={`${label}: ${text}`} title={label}
      onClick={(e) => { e.stopPropagation(); speak(text, getState().settings.speechRate); }}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path fill="currentColor" d="M3 10v4h4l5 4V6L7 10H3zm13.5 2a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>
    </button>
  );
}

export function BoxPill({ p }) {
  const box = p?.box || 0;
  return <span className={`box-pill b${box}`} title={`Box ${box}`}>{box ? `Box ${box} · ${BOX_LABELS[box]}` : 'New'}</span>;
}

export function GameHeader({ title, done, total, xp }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <header className="game-header">
      <button className="icon-btn" onClick={back} aria-label="Quit">✕</button>
      <div className="game-progress" role="progressbar" aria-valuenow={done} aria-valuemax={total} aria-label={title}>
        <div style={{ width: `${pct}%` }} />
      </div>
      <span className="xp-chip">+{xp} XP</span>
    </header>
  );
}

/** Highlight the *marked* word in an example sentence. */
export function Example({ text }) {
  const parts = (text || '').split(/\*(.+?)\*/);
  return <>{parts.map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p))}</>;
}

export function WordDetail({ w, p }) {
  return (
    <div className="word-detail">
      <div className="wd-head">
        <div>
          <h2 className="wd-word">{w.word}</h2>
          <div className="muted">{w.type} · {w.topic}{w.set ? ` · ${w.set}` : ''}</div>
        </div>
        <SpeakButton text={w.word} />
      </div>
      <p className="wd-meaning">{w.meaning}</p>
      {w.vi && <p className="wd-vi">🇻🇳 {w.vi}</p>}
      {w.example && (
        <p className="wd-example"><Example text={w.example} /> <SpeakButton small text={w.example.replace(/\*/g, '')} label="Hear sentence" /></p>
      )}
      <dl className="wd-grid">
        {w.collocation && <><dt>Collocation</dt><dd>{w.collocation}</dd></>}
        {w.family && w.family !== '—' && <><dt>Word family</dt><dd>{w.family}</dd></>}
        {w.synonyms?.length > 0 && <><dt>Synonyms</dt><dd className="chips">{w.synonyms.map((x) => <span key={x} className="chip good">{x}</span>)}</dd></>}
        {w.antonyms?.length > 0 && <><dt>Antonyms</dt><dd className="chips">{w.antonyms.map((x) => <span key={x} className="chip bad">{x}</span>)}</dd></>}
        {p && <><dt>Progress</dt><dd><BoxPill p={p} /> {p.next && <span className="muted">next {p.next}</span>}</dd></>}
      </dl>
    </div>
  );
}

export function Summary({ title, right, total, xp, bonus, questComplete, missed = [], onAgain, extra }) {
  const pct = total ? Math.round((right / total) * 100) : 0;
  const verdict = pct === 100 ? 'Flawless.' : pct >= 80 ? 'Strong work.' : pct >= 60 ? 'Getting there.' : 'Tough one — these words will come back soon.';
  return (
    <div className="summary">
      {questComplete && <div className="quest-banner">🏆 Today's quest complete! +50 XP</div>}
      <div className="summary-ring" style={{ '--pct': pct }}>
        <span>{pct}%</span>
      </div>
      <h2>{title}</h2>
      <p className="muted">{verdict}</p>
      <div className="summary-stats">
        <div><b>{right}/{total}</b><span>correct</span></div>
        <div><b>+{xp + (bonus || 0)}</b><span>XP</span></div>
        {extra}
      </div>
      {missed.length > 0 && (
        <div className="card missed">
          <h3>Added to your Mistakes deck</h3>
          <ul>{missed.map((w) => <li key={w.id}><b>{w.word}</b> <span className="muted">— {w.meaning}</span></li>)}</ul>
        </div>
      )}
      <div className="row gap">
        <button className="btn ghost" onClick={() => go('/')}>Back to today</button>
        {onAgain && <button className="btn primary" onClick={onAgain}>Play again</button>}
      </div>
    </div>
  );
}

export function Empty({ icon = '✓', title, children }) {
  return (
    <div className="empty">
      <div className="empty-icon">{icon}</div>
      <h2>{title}</h2>
      {children}
    </div>
  );
}

/** Letter-by-letter comparison so spelling slips are visible. */
export function SpellDiff({ typed, target }) {
  return (
    <span className="spell">
      {target.split('').map((ch, i) => <span key={i} className={typed[i]?.toLowerCase() === ch.toLowerCase() ? 'ok' : 'miss'}>{ch}</span>)}
    </span>
  );
}

export function Sheet({ label, onClose, children }) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}
