import { useEffect, useRef, useState } from 'react';
import cards from '../data/speaking.json';
import { getState, getWords, answer, finishSession, saveResult, saveDraft } from '../lib/store';
import { speak, stopSpeaking } from '../lib/speech';
import { back, go } from '../lib/router';
import { Empty, SpeakButton } from '../components/ui';

const PREP = 60, TALK = 120;

function useCountdown(seconds, running, onDone) {
  const [left, setLeft] = useState(seconds);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => { setLeft(seconds); }, [seconds]);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((s) => { if (s <= 1) { clearInterval(t); setTimeout(() => done.current?.(), 0); return 0; } return s - 1; }), 1000);
    return () => clearInterval(t);
  }, [running]);
  return left;
}
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function Speaking({ id }) {
  const card = cards.find((c) => c.id === id);
  const [phase, setPhase] = useState('ready'); // ready → prep → talk → review
  const [record, setRecord] = useState(false);
  const [recErr, setRecErr] = useState('');
  const [audioUrl, setAudioUrl] = useState(null);
  const [notes, setNotes] = useState(() => getState().drafts[`sp:${id}`] || '');
  const [usedWords, setUsedWords] = useState({});
  const [result, setResult] = useState(null);
  const rec = useRef(null);
  const streamRef = useRef(null);
  const [recording, setRecording] = useState(false);
  const words = card ? card.words.map((wid) => getWords(getState()).find((w) => w.id === wid)).filter(Boolean) : [];

  const prepLeft = useCountdown(PREP, phase === 'prep', () => startTalk());
  const talkLeft = useCountdown(TALK, phase === 'talk', () => stopTalk());
  useEffect(() => () => { stopSpeaking(); streamRef.current?.getTracks().forEach((t) => t.stop()); }, []);

  if (!card) return <Empty icon="?" title="Card not found"><button className="btn" onClick={() => go('/speaking')}>All cards</button></Empty>;

  async function startTalk() {
    setPhase('talk');
    if (!record) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks = [];
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = () => { setAudioUrl(URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || 'audio/webm' }))); stream.getTracks().forEach((t) => t.stop()); setRecording(false); };
      streamRef.current = stream;
      mr.start();
      rec.current = mr;
      setRecording(true);
    } catch {
      setRecErr('Microphone not available — allow microphone access in your browser settings to record. You can still practise without it.');
    }
  }
  function stopTalk() {
    if (rec.current?.state === 'recording') rec.current.stop();
    setPhase('review');
  }
  function finish() {
    const n = words.filter((w) => usedWords[w.id]).length;
    words.forEach((w) => usedWords[w.id] && answer(w.id, true, 'game'));
    saveResult(`sp:${card.id}`, n, words.length);
    setResult(finishSession('drill'));
  }

  return (
    <div className="screen game">
      <header className="game-header">
        <button className="icon-btn" onClick={() => { stopSpeaking(); back(); }} aria-label="Quit">✕</button>
        <div className="grow"><b>Speaking Part 2</b><div className="muted small">{card.topic}</div></div>
        {phase === 'prep' && <span className="timer big">{mmss(prepLeft)}</span>}
        {phase === 'talk' && <span className={`timer big ${talkLeft <= 20 ? 'over-red' : ''}`}>{mmss(talkLeft)}</span>}
      </header>

      <section className="card cue-card">
        <div className="row between"><p className="eyebrow">Cue card</p><SpeakButton small text={`${card.card} You should say: ${card.bullets.join(', ')}.`} label="Hear the card" /></div>
        <h2>{card.card}</h2>
        <p className="muted small">You should say:</p>
        <ul>{card.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
      </section>

      <section className="card">
        <p className="eyebrow">Use these 3 words</p>
        <div className="target-words">
          {words.map((w) => (
            <label key={w.id} className={`target ${usedWords[w.id] ? 'on' : ''}`}>
              {phase === 'review' && <input type="checkbox" checked={!!usedWords[w.id]} onChange={(e) => setUsedWords({ ...usedWords, [w.id]: e.target.checked })} />}
              <b>{w.word}</b><span className="small muted">{w.meaning}</span>
              {w.example && <span className="small ex">e.g. {w.example.replace(/\*/g, '')}</span>}
            </label>
          ))}
        </div>
      </section>

      {phase === 'ready' && (
        <>
          <label className="check card"><input type="checkbox" checked={record} onChange={(e) => setRecord(e.target.checked)} /> 🎙 Record my answer so I can listen back (stays on this device)</label>
          <button className="btn primary block" onClick={() => setPhase('prep')}>Start 1-minute preparation</button>
        </>
      )}
      {(phase === 'prep' || phase === 'talk') && (
        <section className="card form">
          <label>{phase === 'prep' ? 'Notes — key words only, not full sentences' : 'Your notes'}
            <textarea rows="4" value={notes} onChange={(e) => { setNotes(e.target.value); saveDraft(`sp:${id}`, e.target.value); }} readOnly={phase === 'talk'} />
          </label>
          {phase === 'prep' && <button className="btn primary block" onClick={startTalk}>I'm ready — start speaking</button>}
          {phase === 'talk' && (
            <>
              <p className="talk-hint">🗣 Speak now{recording ? ' · 🔴 recording' : ''}. Keep going until the timer ends. Aim for at least 1 minute 30.</p>
              <button className="btn ghost block" onClick={stopTalk}>Stop</button>
            </>
          )}
          {recErr && <p className="note bad-note small">{recErr}</p>}
        </section>
      )}
      {phase === 'review' && (
        <section className="card">
          <h3>How did it go?</h3>
          {audioUrl ? <audio controls src={audioUrl} className="block-audio" /> : record && !recErr ? <p className="muted small">Preparing your recording…</p> : null}
          <p className="small">Tick the target words you actually used. Listen for: did you speak for the whole 2 minutes, cover all the bullet points, and correct any slips (he/she <b>has</b>, <b>the number of</b> … <b>is</b>)?</p>
          <h4>Part 3 follow-up questions</h4>
          <ul className="part3">{card.part3.map((q) => <li key={q}>{q} <button className="icon-btn sm" onClick={() => speak(q, getState().settings.speechRate)} aria-label={`Hear: ${q}`}>🔊</button></li>)}</ul>
          {!result ? <button className="btn primary block" onClick={finish}>Finish</button> : (
            <>
              {result.questComplete && <div className="quest-banner">🏆 Today's quest complete! +50 XP</div>}
              <p className="note">Saved ✓ +{result.bonus} XP{Object.values(usedWords).some(Boolean) ? ' plus XP for target words used' : ''}.</p>
              <div className="row gap"><button className="btn ghost" onClick={() => go('/speaking')}>Another card</button><button className="btn primary" onClick={() => go('/')}>Back to today</button></div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
