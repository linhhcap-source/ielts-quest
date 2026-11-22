import tasks from '../data/listening.json';
import { useStore } from '../lib/store';
import { canSpeak } from '../lib/speech';
import { go } from '../lib/router';

export default function ListeningHub() {
  const s = useStore();
  const suggest = tasks.find((t) => !s.results[`notes:${t.id}`]) || tasks[0];
  return (
    <div className="screen">
      <h1>Listening</h1>
      {!canSpeak() && <p className="note">This browser has no text-to-speech, so listening drills won't play. Try Chrome or Safari.</p>}
      <p className="muted">Audio uses your device's built-in voices. Use headphones on the tram.</p>
      <h2 className="section-title">Dictation</h2>
      <div className="mode-grid">
        <button className="mode" onClick={() => go('/play/dictation?mode=word')}><span className="mode-icon">🎧</span><b>Word dictation</b><span className="muted small">10 words · spelling counts</span></button>
        <button className="mode" onClick={() => go('/play/dictation?mode=sentence')}><span className="mode-icon">🗣</span><b>Sentence dictation</b><span className="muted small">5 academic sentences</span></button>
      </div>
      <h2 className="section-title">Note & form completion</h2>
      <ul className="list">
        {tasks.map((t) => {
          const r = s.results[`notes:${t.id}`];
          return (
            <li key={t.id}>
              <button className={`list-row ${suggest.id === t.id ? 'next' : ''}`} onClick={() => go(`/play/notes?id=${t.id}`)}>
                <span className="grow"><b>{t.title}</b><span className="muted small block">{t.section} · {t.form.fields.length} gaps</span></span>
                {r ? <span className={`score ${r.best === r.total ? 'full' : ''}`}>{r.best}/{r.total}</span> : <span className="chip">new</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
