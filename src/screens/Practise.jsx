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
    { icon: '🔗', title: 'Collocation builder', sub: '"___ the effects"', to: '/play/quiz?type=colloc' },
    { icon: '🌳', title: 'Word family switch', sub: 'hinder → hindrance · typed', to: '/play/quiz?type=family' },
    { icon: '⬆️', title: 'Upgrade challenge', sub: 'Basic → band 7.5', to: '/play/upgrade' },
    { icon: '⏱', title: 'Speed round', sub: '60 seconds', to: '/play/quiz?type=speed' },
    { icon: '📝', title: 'Gap-fill', sub: 'Multiple choice', to: '/play/gap?mode=mc' },
    { icon: '⌨', title: 'Gap-fill · typed', sub: 'Spelling counts', to: '/play/gap?mode=typed' },
    { icon: '🔁', title: 'Extra flashcards', sub: 'Words you have started', to: '/play/flash?mode=extra' },
    { icon: '📈', title: 'Task 1 vocabulary', sub: 'Study 10 · trends, size, comparison', to: '/play/flash?mode=set&set=t1' },
    { icon: '✍️', title: 'Task 2 vocabulary', sub: 'Study 10 · argue, cause, solve', to: '/play/flash?mode=set&set=t2' },
    { icon: '📒', title: 'Notebook', sub: 'All words + your notes · print', to: '/notebook' },
  ];
  const formats = [
    { icon: '📖', title: 'Reading', sub: 'Mini passages · T/F/NG, headings', to: '/reading' },
    { icon: '🎧', title: 'Listening', sub: 'Dictation · form & note completion', to: '/listening' },
    { icon: '🎓', title: 'Writing Coach', sub: 'Learn step by step · start here', to: '/coach' },
    { icon: '📘', title: 'Writing guides', sub: 'Reference: read everything', to: '/guide?t=1' },
    { icon: '📈', title: 'Writing Task 1', sub: 'Charts, trends, overview', to: '/writing1' },
    { icon: '✍️', title: 'Writing Task 2', sub: 'Plan + timed essay + proofread', to: '/writing2' },
    { icon: '🎤', title: 'Speaking Part 2', sub: 'Cue cards · timer · record', to: '/speaking' },
    { icon: '👹', title: 'Boss battle', sub: "This week's words · 3 lives", to: '/play/quiz?type=boss' },
    { icon: '🔗', title: 'Linking words', sub: 'Your handout, bilingual + quiz', to: '/linking' },
    { icon: '🔄', title: 'Paraphrase Bank', sub: 'Question words → your words', to: '/paraphrase' },
    { icon: '❓', title: 'Paraphrase quiz', sub: '10 quick questions', to: '/play/para' },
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

    </div>
  );
}
