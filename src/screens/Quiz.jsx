import { useState } from 'react';
import { getState, getWords, saveBoss, saveResult } from '../lib/store';
import { practicePool } from '../lib/quest';
import { buildQuiz, qColloc, qFamily, qMeaning, qReverse, qSynonym, qGap } from '../lib/questions';
import { weekStart } from '../lib/srs';
import { shuffle } from '../lib/words';
import QuizRunner from '../components/QuizRunner';

export const BOSS_XP = 150;

/** Words you practised this week (Monday onwards). */
export function weekWords(s = getState()) {
  const mon = weekStart();
  return getWords(s).filter((w) => { const p = s.progress[w.id]; return p && (p.last >= mon || p.intro >= mon); });
}

const CONFIG = {
  colloc: { title: 'Collocation builder', questTask: 'match', n: 10, gens: [qColloc] },
  family: { title: 'Word family switch', questTask: 'match', n: 10, gens: [qFamily] },
  speed: { title: '60-second speed round', questTask: 'match', n: 40, gens: [qReverse, qSynonym, qGap, qMeaning], seconds: 60 },
  boss: { title: 'Weekly boss battle', n: 15, gens: [qGap, qSynonym, qColloc, qFamily, qReverse, qMeaning], lives: 3 },
};

export default function Quiz({ type }) {
  const cfg = CONFIG[type] || CONFIG.colloc;
  const [questions] = useState(() => {
    const s = getState(), words = getWords(s);
    if (type === 'boss') {
      let pool = shuffle(weekWords(s));
      if (pool.length < cfg.n) pool = [...pool, ...practicePool(words, s, 40, (w) => s.progress[w.id] && !pool.includes(w))];
      return buildQuiz(pool, words, shuffle(cfg.gens), cfg.n);
    }
    return buildQuiz(practicePool(words, s, 80), words, cfg.gens, cfg.n);
  });

  function onEnd({ right, total, won }) {
    if (type === 'speed') { saveResult('speed', right, total); return null; }
    if (type !== 'boss') return null;
    const week = weekStart();
    const already = getState().boss[week]?.won;
    saveBoss(week, won, right);
    return won
      ? { won, xp: already ? 0 : BOSS_XP, banner: already ? '🏆 Boss defeated again!' : `🏆 Boss defeated! +${BOSS_XP} XP` }
      : { won, banner: '💀 The boss won this time. Your mistakes are in the Mistakes deck — fix them and try again.' };
  }

  return <QuizRunner title={cfg.title} questions={questions} questTask={cfg.questTask} seconds={cfg.seconds} lives={cfg.lives}
    boss={type === 'boss' ? 'The Examiner' : null} againUrl={`/play/quiz?type=${type}`} onEnd={onEnd} />;
}
