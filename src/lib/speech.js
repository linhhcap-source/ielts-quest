// Browser text-to-speech, preferring British/Australian voices.
let voices = [];
function pickVoices() {
  const vs = window.speechSynthesis?.getVoices() || [];
  const gb = vs.filter((v) => v.lang === 'en-GB');
  const au = vs.filter((v) => v.lang === 'en-AU');
  const en = vs.filter((v) => v.lang?.startsWith('en'));
  voices = [...gb, ...au, ...en].filter((v, i, a) => a.indexOf(v) === i);
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  pickVoices();
  window.speechSynthesis.onvoiceschanged = pickVoices;
}
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

function utter(text, rate, speaker = 0) {
  const u = new SpeechSynthesisUtterance(text);
  // Second speaker: a different voice if the device has one, otherwise a different pitch
  const v = voices[speaker % Math.max(1, voices.length)] || voices[0];
  if (v) u.voice = v;
  u.lang = v?.lang || 'en-GB';
  u.rate = rate;
  if (speaker && voices.length < 2) u.pitch = 0.75;
  return u;
}

export function stopSpeaking() { if (canSpeak()) window.speechSynthesis.cancel(); }

export function speak(text, rate = 0.95) {
  if (!canSpeak()) return;
  stopSpeaking();
  window.speechSynthesis.speak(utter(text, rate));
}

/** Read a script aloud. lines: [[speaker, text], ...]. Calls onLine(i) as each starts, onEnd at the end. */
export function speakScript(lines, rate = 0.95, { onLine, onEnd } = {}) {
  if (!canSpeak()) return;
  stopSpeaking();
  const speakers = [...new Set(lines.map((l) => l[0]))];
  lines.forEach(([who, text], i) => {
    const u = utter(text, rate, speakers.indexOf(who));
    u.onstart = () => onLine?.(i);
    if (i === lines.length - 1) u.onend = () => onEnd?.();
    window.speechSynthesis.speak(u);
  });
}
