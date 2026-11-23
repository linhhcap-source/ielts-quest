import { useState, useRef } from 'react';
import { useStore, getWords, importWords } from '../lib/store';
import { parseCSV, rowsToWords, TEMPLATE_CSV } from '../lib/csv';
import { download } from '../lib/download';
import { back, go } from '../lib/router';

const FIELD_LABELS = { vi_note: 'Vietnamese explanation', example_vi: 'example (Vietnamese)', note: 'my notes', word: 'word', type: 'type', meaning: 'meaning', vi: 'Vietnamese', family: 'word family', collocation: 'collocation', synonyms: 'synonyms', antonyms: 'antonyms', example: 'example', topic: 'topic', box: 'box', last: 'last reviewed', next: 'next review' };

export default function ImportCSV() {
  const s = useStore();
  const existing = new Set(getWords(s).map((w) => w.id));
  const [text, setText] = useState('');
  const [parsed, setParsed] = useState(null);
  const [overwrite, setOverwrite] = useState(false);
  const [withProgress, setWithProgress] = useState(true);
  const [done, setDone] = useState(null);
  const fileRef = useRef(null);

  function load(t) {
    setText(t); setDone(null);
    setParsed(t.trim() ? rowsToWords(parseCSV(t)) : null);
  }

  const rows = parsed?.rows || [];
  // New words need a meaning; existing ones can be progress-only rows
  const usable = rows.filter((r) => existing.has(r.word.id) || !r.needsMeaning);
  const skippedNoMeaning = rows.length - usable.length;
  const fresh = usable.filter((r) => !existing.has(r.word.id));
  const dupes = usable.length - fresh.length;
  const withP = usable.filter((r) => r.progress).length;
  const mapped = parsed ? Object.keys(parsed.map) : [];

  function run() {
    setDone(importWords(usable, { overwrite, withProgress }));
  }

  return (
    <div className="screen">
      <div className="row between">
        <h1>Import CSV</h1>
        <button className="icon-btn" onClick={back} aria-label="Close">✕</button>
      </div>
      <p className="muted small">
        Export your spreadsheet as CSV (Google Sheets: File → Download → CSV; Excel: Save As → CSV UTF-8). The first row must be headers.
        Recognised columns: word, type, meaning, Vietnamese meaning, word family, collocation, synonyms, antonyms, example sentence, topic, box, last reviewed, next review, Vietnamese explanation, example (Vietnamese), my notes.
        Separate synonyms with semicolons.
      </p>
      <div className="row gap wrap">
        <button className="btn primary" onClick={() => fileRef.current.click()}>Choose CSV file</button>
        <button className="btn ghost" onClick={() => download('ielts-quest-template.csv', TEMPLATE_CSV, 'text/csv')}>Download template</button>
        <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) load(await f.text()); e.target.value = ''; }} />
      </div>
      <details>
        <summary className="small muted">…or paste CSV text</summary>
        <textarea className="search" rows="5" value={text} onChange={(e) => load(e.target.value)} placeholder="word,meaning,vietnamese meaning,…" aria-label="Paste CSV" />
      </details>

      {parsed && (
        <section className="card">
          <h2>Preview</h2>
          {parsed.errors.filter((e) => e.line === 1).map((e) => <p key="h" className="note bad-note">{e.msg}</p>)}
          {mapped.length > 0 && <p className="small muted">Columns found: {mapped.map((f) => FIELD_LABELS[f]).join(', ')}</p>}
          <div className="summary-stats">
            <div><b>{fresh.length}</b><span>new words</span></div>
            <div><b>{dupes}</b><span>already in deck</span></div>
            <div><b>{withP}</b><span>with progress</span></div>
          </div>
          {skippedNoMeaning > 0 && <p className="small bad-text">{skippedNoMeaning} new word(s) have no meaning and will be skipped.</p>}
          {parsed.errors.filter((e) => e.line > 1).length > 0 && <p className="small muted">{parsed.errors.filter((e) => e.line > 1).length} empty row(s) ignored.</p>}
          {rows.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Word</th><th>Meaning</th><th>Topic</th><th>Box</th></tr></thead>
                <tbody>
                  {rows.slice(0, 8).map((r, i) => (
                    <tr key={i} className={existing.has(r.word.id) ? 'dim' : r.needsMeaning ? 'bad-text' : ''}>
                      <td><b>{r.word.word}</b></td><td>{r.word.meaning || '—'}</td><td>{r.word.topic}</td><td>{r.progress?.box || ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length > 8 && <p className="small muted">…and {rows.length - 8} more</p>}
            </div>
          )}
          <div className="form">
            {dupes > 0 && <label className="check"><input type="checkbox" checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} /> Update the {dupes} word(s) already in my deck with the CSV's details</label>}
            {withP > 0 && <label className="check"><input type="checkbox" checked={withProgress} onChange={(e) => setWithProgress(e.target.checked)} /> Import box and review dates</label>}
          </div>
          {done ? (
            <div className="note">
              Imported: {done.added} new, {done.updated} updated{done.progressSet ? `, progress for ${done.progressSet}` : ''}.
              <div className="row gap" style={{ marginTop: 8 }}><button className="btn primary sm" onClick={() => go('/words?filter=custom')}>See my words</button></div>
            </div>
          ) : (
            <button className="btn primary block" onClick={run} disabled={!fresh.length && !(overwrite && dupes) && !(withProgress && withP)}>Import</button>
          )}
        </section>
      )}
    </div>
  );
}
