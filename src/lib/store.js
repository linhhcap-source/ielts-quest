// All progress lives in localStorage under one key. No backend.
import { useSyncExternalStore } from 'react';
import baseWords from '../data/words.json';
import { today, addDays, applyAnswer } from './srs';

const KEY = 'ielts-quest-v1';
export const XP = { right: 10, wrong: 2, session: 15, questBonus: 50 };

const defaults = () => ({
  version: 1,
  xp: 0,
  streak: { count: 0, best: 0, last: null },
  progress: {},         // wordId -> { box, next, last, right, wrong, run, mistake, intro }
  customWords: [],      // words added by the user (same shape as words.json)
  history: {},          // 'YYYY-MM-DD' -> { xp, answers, right, sessions }
  quest: { day: null, done: {} },
  settings: { newPerDay: 8, reviewCap: 20, speechRate: 0.95, gapTyped: false },
});

function hydrate(s) {
  const d = defaults();
  return { ...d, ...s, streak: { ...d.streak, ...s.streak }, quest: { ...d.quest, ...s.quest }, settings: { ...d.settings, ...s.settings } };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return hydrate(JSON.parse(raw));
  } catch { /* corrupted or blocked storage: start fresh */ }
  return defaults();
}

let state = load();
const listeners = new Set();

function set(updater) {
  state = updater(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
  listeners.forEach((l) => l());
}

export const getState = () => state;
export const useStore = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), getState);

// ---------- words ----------
let wordsCache = { custom: null, list: baseWords };
export function getWords(s = state) {
  if (wordsCache.custom !== s.customWords) {
    const custom = new Map(s.customWords.map((w) => [w.id, { ...w, custom: true }]));
    const list = baseWords.map((w) => custom.get(w.id) || w);
    custom.forEach((w, id) => { if (!baseWords.some((b) => b.id === id)) list.push(w); });
    wordsCache = { custom: s.customWords, list };
  }
  return wordsCache.list;
}
export const useWords = () => getWords(useStore());
export const isBuiltIn = (id) => baseWords.some((b) => b.id === id);

export function saveCustomWord(word) {
  set((s) => ({ ...s, customWords: [...s.customWords.filter((w) => w.id !== word.id), word] }));
}
export function deleteCustomWord(id) {
  set((s) => {
    const progress = { ...s.progress };
    if (!baseWords.some((b) => b.id === id)) delete progress[id]; // an edited built-in word keeps its progress
    return { ...s, customWords: s.customWords.filter((w) => w.id !== id), progress };
  });
}
export function resetWordProgress(id) {
  set((s) => { const progress = { ...s.progress }; delete progress[id]; return { ...s, progress }; });
}

// ---------- answers, XP, streak, quest ----------
function bumpHistory(s, patch) {
  const day = today();
  const h = s.history[day] || { xp: 0, answers: 0, right: 0, sessions: 0 };
  const n = { ...h };
  for (const k in patch) n[k] = (n[k] || 0) + patch[k];
  return { ...s.history, [day]: n };
}

/** Record one answer. Returns XP earned. */
export function answer(wordId, correct, source = 'review') {
  const gained = correct ? XP.right : XP.wrong;
  set((s) => {
    const p = applyAnswer(s.progress[wordId], correct, source);
    const progress = { ...s.progress };
    if (p) progress[wordId] = p;
    return { ...s, progress, xp: s.xp + gained, history: bumpHistory(s, { xp: gained, answers: 1, right: correct ? 1 : 0 }) };
  });
  return gained;
}

export function addXp(n) {
  set((s) => ({ ...s, xp: s.xp + n, history: bumpHistory(s, { xp: n }) }));
}

export const QUEST_TASKS = ['review', 'match', 'gap'];
export const questDone = (s = state) => (s.quest.day === today() ? s.quest.done : {});

/** Call at the end of every session. Updates streak, ticks quest task, pays bonuses. */
export function finishSession(questTask) {
  let result = { bonus: 0, questComplete: false };
  set((s) => {
    const day = today();
    let streak = s.streak;
    if (streak.last !== day) {
      const count = streak.last === addDays(day, -1) ? streak.count + 1 : 1;
      streak = { count, best: Math.max(streak.best, count), last: day };
    }
    const done = { ...questDone(s) };
    let bonus = XP.session;
    if (questTask) done[questTask] = true;
    const allDone = QUEST_TASKS.every((t) => done[t]);
    if (allDone && !done.bonus) {
      done.bonus = true;
      bonus += XP.questBonus;
      result.questComplete = true;
    }
    result.bonus = bonus;
    return { ...s, streak, quest: { day, done }, xp: s.xp + bonus, history: bumpHistory(s, { xp: bonus, sessions: 1 }) };
  });
  return result;
}

/** Streak shown on screen: drops to 0 if you missed yesterday. */
export function liveStreak(s = state) {
  const t = today();
  if (s.streak.last === t || s.streak.last === addDays(t, -1)) return s.streak.count;
  return 0;
}

export function updateSettings(patch) {
  set((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
}

// ---------- levels ----------
const TITLES = ['Starter', 'Band 6 Hopeful', 'Band 6.5 Climber', 'Band 7 Contender', 'Band 7.5 Challenger', 'Band 8 Scholar', 'Band 8.5 Virtuoso', 'Band 9 Legend'];
export function levelInfo(xp) {
  let level = 1, floor = 0, need = 100;
  while (xp >= floor + need) { floor += need; level += 1; need = 100 + 50 * (level - 1); }
  return { level, into: xp - floor, need, title: TITLES[Math.min(TITLES.length - 1, Math.floor((level - 1) / 2))] };
}

// ---------- backup ----------
export function exportJSON() {
  return JSON.stringify({ app: 'ielts-quest', exported: new Date().toISOString(), ...state }, null, 2);
}
export function importJSON(text) {
  const data = JSON.parse(text);
  if (!data || typeof data !== 'object' || !data.progress) throw new Error('This file does not look like an IELTS Quest backup.');
  const { app, exported, ...rest } = data;
  set(() => hydrate(rest));
}
export function resetAll() {
  set(() => defaults());
}
