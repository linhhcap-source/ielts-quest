import cards from '../data/speaking.json';
import { useStore } from '../lib/store';
import { go } from '../lib/router';

export default function SpeakingList() {
  const s = useStore();
  const suggest = cards.find((c) => !s.results[`sp:${c.id}`]) || cards[0];
  return (
    <div className="screen">
      <h1>Speaking Part 2</h1>
      <p className="muted">1 minute to prepare, then talk for 2 minutes. Each card gives you 3 target words to use. Recording is optional and stays on your device.</p>
      <ul className="list">
        {cards.map((c) => {
          const r = s.results[`sp:${c.id}`];
          return (
            <li key={c.id}>
              <button className={`list-row ${suggest.id === c.id ? 'next' : ''}`} onClick={() => go(`/play/speaking?id=${c.id}`)}>
                <span className="grow"><b>{c.card}</b><span className="muted small block">{c.topic}</span></span>
                {r ? <span className="score">{r.best}/{r.total} words</span> : <span className="chip">new</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
