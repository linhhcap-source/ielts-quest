// Browser text-to-speech, preferring a British or Australian voice.
let voice = null;
function pickVoice() {
  const vs = window.speechSynthesis?.getVoices() || [];
  voice = vs.find((v) => v.lang === 'en-GB') || vs.find((v) => v.lang === 'en-AU') ||
    vs.find((v) => v.lang?.startsWith('en')) || null;
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  pickVoice();
  window.speechSynthesis.onvoiceschanged = pickVoice;
}
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;
export function speak(text, rate = 0.95) {
  if (!canSpeak()) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.lang = voice?.lang || 'en-GB';
  u.rate = rate;
  window.speechSynthesis.speak(u);
}
