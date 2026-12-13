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
  results: {},          // 'reading:<id>' / 'notes:<id>' -> { best, total, last }
  learnNext: [],        // word ids to introduce before the normal order
  notes: {},            // wordId -> your own notes / explanation
  mistakeKinds: {},     // 'meaning' | 'spelling' | 'synonym' | 'collocation' | 'word form' -> count
  proofKinds: {},       // writing-check issue type -> count
  drafts: {},           // 't1:<id>' / 't2:<id>' / 'sp:<id>' -> saved writing
  boss: {},             // week (Monday date) -> { won, best }
  course: {},           // writing coach: unitId -> { step, done }
  answers: {},          // writing coach: saved paragraphs by key
  writingNotes: [],     // key points saved from lessons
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
  if (wordsCache.custom !== s.customWords || wordsCache.extras !== s.settings.speakingExtras) {
    const custom = new Map(s.customWords.map((w) => [w.id, { ...w, custom: true }]));
    const list = baseWords.map((w) => custom.get(w.id) || w);
    custom.forEach((w, id) => { if (!baseWords.some((b) => b.id === id)) list.push(w); });
    wordsCache = { custom: s.customWords, extras: s.settings.speakingExtras, list: s.settings.speakingExtras ? list : list.filter((w) => !w.extra) };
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
export function setNote(id, text) {
  set((s) => {
    const notes = { ...s.notes };
    if (text.trim()) notes[id] = text; else delete notes[id];
    return { ...s, notes };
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

/** Record one answer. kind = what was tested, used for the "mistake types" dashboard. Returns XP earned. */
export function answer(wordId, correct, source = 'review', kind = 'meaning') {
  const gained = correct ? XP.right : XP.wrong;
  set((s) => {
    const p = applyAnswer(s.progress[wordId], correct, source);
    const progress = { ...s.progress };
    if (p) progress[wordId] = p;
    const mistakeKinds = correct ? s.mistakeKinds : { ...s.mistakeKinds, [kind]: (s.mistakeKinds[kind] || 0) + 1 };
    return { ...s, progress, mistakeKinds, xp: s.xp + gained, history: bumpHistory(s, { xp: gained, answers: 1, right: correct ? 1 : 0 }) };
  });
  return gained;
}

export function logProofIssues(counts) {
  set((s) => {
    const proofKinds = { ...s.proofKinds };
    for (const [k, n] of Object.entries(counts)) proofKinds[k] = (proofKinds[k] || 0) + n;
    return { ...s, proofKinds };
  });
}
export function saveDraft(key, value) {
  set((s) => ({ ...s, drafts: { ...s.drafts, [key]: value } }));
}
export function setCourse(unitId, patch) {
  set((s) => ({ ...s, course: { ...s.course, [unitId]: { ...(s.course?.[unitId] || {}), ...patch } } }));
}
export function saveAnswer(key, text) {
  set((s) => ({ ...s, answers: { ...s.answers, [key]: text } }));
}
export function saveWritingNote(text, unit) {
  set((s) => (s.writingNotes.some((n) => n.text === text) ? s : { ...s, writingNotes: [...s.writingNotes, { text, unit }] }));
}
export function removeWritingNote(text) {
  set((s) => ({ ...s, writingNotes: s.writingNotes.filter((n) => n.text !== text) }));
}
export function saveBoss(week, won, score) {
  set((s) => {
    const prev = s.boss[week] || {};
    return { ...s, boss: { ...s.boss, [week]: { won: prev.won || won, best: Math.max(prev.best || 0, score) } } };
  });
}

export function addXp(n) {
  set((s) => ({ ...s, xp: s.xp + n, history: bumpHistory(s, { xp: n }) }));
}

export const QUEST_TASKS = ['review', 'match', 'drill'];
export function questDone(s = state) {
  if (s.quest.day !== today()) return {};
  const d = s.quest.done;
  return d.gap && !d.drill ? { ...d, drill: true } : d; // older saves used 'gap'
}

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

export function saveResult(key, score, total) {
  set((s) => {
    const prev = s.results[key];
    return { ...s, results: { ...s.results, [key]: { best: Math.max(prev?.best || 0, score), total, last: today() } } };
  });
}

/** Put a word at the front of the new-word queue (e.g. tapped in a reading passage). */
export function queueLearnNext(id) {
  set((s) => ({ ...s, learnNext: [id, ...s.learnNext.filter((x) => x !== id)] }));
}

/**
 * Bulk import (CSV). rows: [{ word: {...}, progress: {...}|null }].
 * overwrite: replace fields of words already in the deck; otherwise only new words are added.
 */
export function importWords(rows, { overwrite = false, withProgress = true } = {}) {
  let added = 0, updated = 0, progressSet = 0;
  set((s) => {
    const all = new Map(getWords(s).map((w) => [w.id, w]));
    const custom = new Map(s.customWords.map((w) => [w.id, w]));
    const progress = { ...s.progress };
    const notes = { ...s.notes };
    for (const { word, progress: p, note } of rows) {
      if (note) notes[word.id] = note;
      const existing = all.get(word.id);
      if (!existing) { custom.set(word.id, word); all.set(word.id, word); added++; }
      else if (overwrite) {
        const merged = { ...existing };
        for (const [k, v] of Object.entries(word)) if (k !== 'set' && v && (!Array.isArray(v) || v.length)) merged[k] = v;
        delete merged.custom;
        custom.set(word.id, merged); updated++;
      }
      if (withProgress && p) { progress[word.id] = { ...progress[word.id], ...p }; progressSet++; }
    }
    return { ...s, customWords: [...custom.values()], progress, notes };
  });
  return { added, updated, progressSet };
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
  const { app: _app, exported: _exported, ...rest } = data;
  set(() => hydrate(rest));
}
export function resetAll() {
  set(() => defaults());
}
