import { useRef, useState } from 'react';
import { useStore, getWords, levelInfo, liveStreak, updateSettings, exportJSON, importJSON, resetAll } from '../lib/store';
import { stats } from '../lib/quest';
import { today } from '../lib/srs';
import { download } from '../lib/download';
import { wordsToCSV } from '../lib/csv';
import { go } from '../lib/router';

export default function Me() {
  const s = useStore();
  const st = stats(getWords(s), s);
  const lv = levelInfo(s.xp);
  const fileRef = useRef(null);
  const [msg, setMsg] = useState('');
  const totals = Object.values(s.history).reduce((a, h) => ({ answers: a.answers + (h.answers || 0), right: a.right + (h.right || 0) }), { answers: 0, right: 0 });
  const acc = totals.answers ? Math.round((totals.right / totals.answers) * 100) : 0;

  async function onImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      importJSON(await file.text());
      setMsg('Backup restored.');
    } catch (err) {
      setMsg(err.message || 'Could not read that file.');
    }
    e.target.value = '';
  }

  return (
    <div className="screen">
      <h1>Me</h1>
      <section className="card">
        <p className="eyebrow">Level {lv.level}</p>
        <h2>{lv.title}</h2>
        <div className="bar"><div style={{ width: `${(lv.into / lv.need) * 100}%` }} /></div>
        <div className="summary-stats">
          <div><b>{s.xp}</b><span>total XP</span></div>
          <div><b>{liveStreak(s)}</b><span>streak</span></div>
          <div><b>{s.streak.best}</b><span>best</span></div>
          <div><b>{acc}%</b><span>accuracy</span></div>
        </div>
        <p className="muted small">{st.learning + st.mastered} words started · {st.mastered} mastered · {st.mistakes} in Mistakes deck</p>
      </section>

      <section className="card form">
        <h2>Daily load</h2>
        <label>New words per day: <b>{s.settings.newPerDay}</b>
          <input type="range" min="0" max="20" value={s.settings.newPerDay} onChange={(e) => updateSettings({ newPerDay: +e.target.value })} />
        </label>
        <label>Max reviews per day: <b>{s.settings.reviewCap}</b>
          <input type="range" min="5" max="60" step="5" value={s.settings.reviewCap} onChange={(e) => updateSettings({ reviewCap: +e.target.value })} />
        </label>
        <label>Voice speed: <b>{s.settings.speechRate.toFixed(2)}×</b>
          <input type="range" min="0.6" max="1.3" step="0.05" value={s.settings.speechRate} onChange={(e) => updateSettings({ speechRate: +e.target.value })} />
        </label>
        <label className="check"><input type="checkbox" checked={s.settings.gapTyped} onChange={(e) => updateSettings({ gapTyped: e.target.checked })} /> Quest gap-fill uses typing (harder — spelling counts)</label>
      </section>

      <section className="card">
        <h2>Backup</h2>
        <p className="muted small">Your progress lives only in this browser. Export a backup every week or so, and import it on another device.</p>
        <div className="row gap wrap">
          <button className="btn primary" onClick={() => download(`ielts-quest-backup-${today()}.json`, exportJSON())}>Export JSON</button>
          <button className="btn ghost" onClick={() => fileRef.current.click()}>Import JSON</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} />
        </div>
        <p className="muted small">CSV is for your spreadsheet: all words with their box and review dates. JSON is the full backup (XP, streak, settings).</p>
        <div className="row gap wrap">
          <button className="btn ghost" onClick={() => download(`ielts-quest-words-${today()}.csv`, '\uFEFF' + wordsToCSV(getWords(s), s.progress, s.notes), 'text/csv')}>Export CSV</button>
          <button className="btn ghost" onClick={() => go('/words/import')}>Import CSV</button>
        </div>
        {msg && <p className="note">{msg}</p>}
      </section>

      <section className="card">
        <h2>Danger zone</h2>
        <button className="btn ghost danger" onClick={() => { if (confirm('Erase all progress, XP and custom words? Export a backup first if unsure.')) resetAll(); }}>Reset everything</button>
      </section>
      <p className="muted small center">IELTS Quest v0.1 · no account, everything stays on this device</p>
    </div>
  );
}
