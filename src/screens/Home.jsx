import { useMemo } from 'react';
import { useStore, getWords, levelInfo, liveStreak, questDone } from '../lib/store';
import { reviewQueue, dueWords, newWordsToday, stats, DRILLS, todaysDrill, MINIS, todaysMini } from '../lib/quest';
import { weekStart } from '../lib/srs';
import { weekWords, BOSS_XP } from './Quiz';
import { nextUnit, unitsDone, UNITS } from '../lib/coach';
import { today } from '../lib/srs';
import { go } from '../lib/router';
import { WordDetail } from '../components/ui';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Home() {
  const s = useStore();
  const words = getWords(s);
  const lv = levelInfo(s.xp);
  const streak = liveStreak(s);
  const st = stats(words, s);
  const done = questDone(s);
  const due = dueWords(words, s).length;
  const fresh = newWordsToday(words, s).length;
  const queueLen = reviewQueue(words, s).length;
  const playedToday = s.streak.last === today();
  const drill = todaysDrill();
  const coachNext = nextUnit(s);
  const coachDone = unitsDone(s);
  const mini = todaysMini();
  const bossWon = s.boss?.[weekStart()]?.won;
  const weekCount = weekWords(s).length;

  const tasks = [
    {
      id: 'review', icon: '🃏', title: 'Review your words',
      sub: queueLen ? `${Math.min(due, s.settings.reviewCap)} due + ${fresh} new · flashcards` : 'Nothing due — all caught up',
      to: '/play/flash?mode=quest', done: done.review || queueLen === 0,
    },
    { id: 'match', ...MINIS[mini], title: `Mini game: ${MINIS[mini].title}`, done: done.match },
    coachNext
      ? { id: 'drill', icon: '🎓', title: `Writing lesson: ${coachNext.title}`, sub: `${coachNext.minutes} min · lesson ${UNITS.indexOf(coachNext) + 1} of ${UNITS.length} · learn step by step`, to: `/coach?u=${coachNext.id}`, done: done.drill }
      : { id: 'drill', ...DRILLS[drill], title: `Format drill: ${DRILLS[drill].title}`, done: done.drill },
  ];
  const doneCount = tasks.filter((t) => t.done).length;
  const next = tasks.find((t) => !t.done);

  // Word of the day: stable for the day
  const wotd = useMemo(() => {
    const t = today();
    let h = 0;
    for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return words[h % words.length];
  }, [words]);

  return (
    <div className="screen">
      <header className="home-head">
        <div>
          <p className="muted small">{greeting()} · Target band 7.5</p>
          <h1>Today's quest</h1>
        </div>
        <div className={`streak ${playedToday ? 'lit' : ''}`} title={playedToday ? 'Streak secured today' : 'Play today to keep your streak'}>
          <span className="flame" aria-hidden>🔥</span>
          <b>{streak}</b>
          <span className="small">day{streak === 1 ? '' : 's'}</span>
        </div>
      </header>

      <section className="card level-card">
        <div className="row between">
          <span><b>Level {lv.level}</b> · {lv.title}</span>
          <span className="muted small">{lv.into}/{lv.need} XP</span>
        </div>
        <div className="bar"><div style={{ width: `${(lv.into / lv.need) * 100}%` }} /></div>
      </section>

      <section className="card quest">
        <div className="row between quest-top">
          <div>
            <h2>{doneCount === 3 ? 'Quest complete 🏆' : `${doneCount} of 3 done`}</h2>
            <p className="muted small">{doneCount === 3 ? 'Nice. Extra practice still earns XP.' : '≈ 12 minutes · +50 XP bonus for all three'}</p>
          </div>
          <div className="quest-dots" aria-hidden>{tasks.map((t) => <i key={t.id} className={t.done ? 'on' : ''} />)}</div>
        </div>
        <ol className="tasks">
          {tasks.map((t) => (
            <li key={t.id}>
              <button className={`task ${t.done ? 'done' : ''} ${next?.id === t.id ? 'next' : ''}`} onClick={() => go(t.to)}>
                <span className="task-icon" aria-hidden>{t.done ? '✓' : t.icon}</span>
                <span className="task-text"><b>{t.title}</b><span className="muted small">{t.sub}</span></span>
                <span className="task-go" aria-hidden>{t.done ? 'Again' : 'Go →'}</span>
              </button>
            </li>
          ))}
        </ol>
        {next && <button className="btn primary block" onClick={() => go(next.to)}>Start: {next.title}</button>}
      </section>

      <button className="card coach-home" onClick={() => go(coachNext ? `/coach?u=${coachNext.id}` : '/coach')}>
        <span className="guide-icon" aria-hidden>🎓</span>
        <span className="grow">
          <b>Writing Coach</b>
          <span className="muted small block">{coachNext ? `Next: ${coachNext.title}` : 'Course complete. Review any lesson'}</span>
          <span className="bar"><span style={{ width: `${(coachDone / UNITS.length) * 100}%` }} /></span>
        </span>
        <span className="small muted">{coachDone}/{UNITS.length}</span>
      </button>

      {weekCount >= 8 && (
        <button className={`card boss-card ${bossWon ? 'won' : ''}`} onClick={() => go('/play/quiz?type=boss')}>
          <span className="boss-face" aria-hidden>{bossWon ? '🏆' : '👹'}</span>
          <span className="grow">
            <b>{bossWon ? 'Weekly boss defeated' : 'Weekly boss battle'}</b>
            <span className="muted small block">{bossWon ? 'Rematch any time for practice' : `15 questions on this week's ${weekCount} words · 3 lives · +${BOSS_XP} XP`}</span>
          </span>
          <span className="task-go">{bossWon ? 'Rematch' : 'Fight →'}</span>
        </button>
      )}

      <section className="stat-grid">
        <button className="stat" onClick={() => go('/words?filter=due')}><b>{st.due}</b><span>due today</span></button>
        <button className="stat" onClick={() => go('/words?filter=learning')}><b>{st.learning}</b><span>learning</span></button>
        <button className="stat" onClick={() => go('/words?filter=mastered')}><b>{st.mastered}</b><span>mastered</span></button>
        <button className={`stat ${st.mistakes ? 'warn' : ''}`} onClick={() => go(st.mistakes ? '/play/flash?mode=mistakes' : '/words')}><b>{st.mistakes}</b><span>mistakes</span></button>
      </section>
      {st.mistakes > 0 && (
        <button className="btn ghost block" onClick={() => go('/play/flash?mode=mistakes')}>Fix my {st.mistakes} mistake{st.mistakes > 1 ? 's' : ''} →</button>
      )}

      {wotd && (
        <section className="card">
          <p className="eyebrow">Word of the day</p>
          <WordDetail w={wotd} p={s.progress[wotd.id]} notes="show" />
        </section>
      )}
      <p className="muted small center">{st.total} words · {st.unseen} not started yet</p>
    </div>
  );
}
