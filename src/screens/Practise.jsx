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
    { icon: '🧩', title: 'Phrasal verbs', sub: 'Study 10 · writing & speaking', to: '/play/flash?mode=set&set=phrasal' },
    { icon: '💬', title: 'Idioms', sub: 'Study 10 · mostly for speaking', to: '/play/flash?mode=set&set=idiom' },
    { icon: '📒', title: 'Notebook', sub: 'All words + your notes · print', to: '/notebook' },
  ];
  const formats = [
    { icon: '📖', title: 'Reading', sub: 'Mini passages · T/F/NG, headings', to: '/reading' },
    { icon: '🎧', title: 'Listening', sub: 'Dictation · form & note completion', to: '/listening' },
    { icon: '🔄', title: 'Paraphrase Bank', sub: 'Question words → your words', to: '/paraphrase' },
    { icon: '❓', title: 'Paraphrase quiz', sub: '10 quick questions', to: '/play/para' },
  ];
  const soon = [
    'Collocation builder', 'Word family switch', 'Upgrade challenge', '60-second speed round',
    'Writing Task 1', 'Writing Task 2', 'Speaking cue cards', 'Weekly boss battle', 'Full dashboard',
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
      <h2 className="section-title">Test formats</h2>
      <div className="mode-grid">
        {formats.map((m) => (
          <button key={m.title} className="mode" onClick={() => go(m.to)}>
            <span className="mode-icon" aria-hidden>{m.icon}</span>
            <b>{m.title}</b>
            <span className="muted small">{m.sub}</span>
          </button>
        ))}
      </div>
      <h2 className="section-title">Coming in step 3</h2>
      <div className="soon">
        {soon.map((t) => <span key={t} className="chip">{t}</span>)}
      </div>
    </div>
  );
}
