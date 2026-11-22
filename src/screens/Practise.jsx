import { useStore, getWords } from '../lib/store';
import { stats } from '../lib/quest';
import { go } from '../lib/router';

export default function Practise() {
  const s = useStore();
  const st = stats(getWords(s), s);
  const vocab = [
    { icon: '🃏', title: 'Daily review', sub: `${st.due} due · flashcards`, to: '/play/flash?mode=quest' },
    { icon: '🎯', title: 'Mistakes deck', sub: `${st.mistakes} words to fix`, to: '/play/flash?mode=mistakes' },
    { icon: '⚡', title: 'Synonym sprint', sub: 'Timed matching', to: '/play/match?mode=syn' },
    { icon: '↔', title: 'Antonym sprint', sub: 'Timed matching', to: '/play/match?mode=ant' },
    { icon: '📝', title: 'Gap-fill', sub: 'Multiple choice', to: '/play/gap?mode=mc' },
    { icon: '⌨', title: 'Gap-fill · typed', sub: 'Spelling counts', to: '/play/gap?mode=typed' },
    { icon: '🔁', title: 'Extra flashcards', sub: 'Words you have started', to: '/play/flash?mode=extra' },
  ];
  const soon = [
    ['Collocation builder', 'v0.3'], ['Word family switch', 'v0.3'], ['Upgrade challenge', 'v0.3'], ['60-second speed round', 'v0.3'],
    ['Reading passages', 'v0.2'], ['Listening dictation', 'v0.2'], ['Paraphrase Bank', 'v0.2'],
    ['Writing Task 1', 'v0.3'], ['Writing Task 2', 'v0.3'], ['Speaking cue cards', 'v0.3'], ['Weekly boss battle', 'v0.3'],
  ];
  return (
    <div className="screen">
      <h1>Practise</h1>
      <h2 className="section-title">Vocabulary</h2>
      <div className="mode-grid">
        {vocab.map((m) => (
          <button key={m.title} className="mode" onClick={() => go(m.to)}>
            <span className="mode-icon" aria-hidden>{m.icon}</span>
            <b>{m.title}</b>
            <span className="muted small">{m.sub}</span>
          </button>
        ))}
      </div>
      <h2 className="section-title">Coming next</h2>
      <div className="soon">
        {soon.map(([t, v]) => <span key={t} className="chip">{t} <i>{v}</i></span>)}
      </div>
    </div>
  );
}
