// CSV import/export for the word list. Accepts comma, semicolon or tab separated files.
import { slug, autoMark, TOPICS, TYPES } from './words';
import { INTERVALS, addDays, today } from './srs';

export function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/)[0] || '';
  const delim = [',', ';', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

// Header names people commonly use -> our field
const ALIASES = {
  word: ['word', 'words', 'vocabulary', 'term'],
  type: ['type', 'word type', 'part of speech', 'pos', 'class'],
  meaning: ['meaning', 'meaning (english)', 'english meaning', 'definition', 'english'],
  vi: ['vietnamese meaning', 'vietnamese', 'vi', 'nghia', 'nghĩa', 'meaning (vietnamese)', 'tiếng việt'],
  family: ['word family', 'family', 'word forms', 'forms'],
  collocation: ['collocation', 'collocations'],
  synonyms: ['synonyms', 'synonym'],
  antonyms: ['antonyms', 'antonym'],
  example: ['example sentence', 'example', 'examples', 'sentence'],
  topic: ['topic', 'theme', 'category'],
  box: ['box', 'leitner box', 'progress', 'progress (box)'],
  last: ['last reviewed', 'last review', 'last'],
  next: ['next review', 'next', 'due', 'next due'],
  vi_note: ['vietnamese explanation', 'giải thích', 'giai thich', 'cách dùng', 'usage note (vietnamese)', 'vi note'],
  example_vi: ['example (vietnamese)', 'vietnamese example', 'ví dụ', 'example vi', 'dịch ví dụ'],
  note: ['my notes', 'notes', 'note', 'ghi chú', 'ghi chu'],
};
const norm = (h) => h.trim().toLowerCase().replace(/[_]+/g, ' ').replace(/\s+/g, ' ');

export function mapHeaders(header) {
  const map = {};
  header.forEach((h, i) => {
    const n = norm(h);
    for (const [field, names] of Object.entries(ALIASES)) if (names.includes(n) && !(field in map)) map[field] = i;
  });
  return map;
}

const splitList = (s) => (s || '').split(/[;,/|]/).map((x) => x.trim()).filter(Boolean);
const TYPE_MAP = { n: 'noun', noun: 'noun', v: 'verb', verb: 'verb', adj: 'adj', adjective: 'adj', adv: 'adv', adverb: 'adv', 'phrasal verb': 'phrasal verb', phrasal: 'phrasal verb', pv: 'phrasal verb', idiom: 'idiom', 'idiomatic expression': 'idiom', phrase: 'phrase', conj: 'conj', conjunction: 'conj' };

/** Accepts 2026-11-22, 22/11/2026 (Australian order), 2026/11/22. */
export function parseDate(s) {
  s = (s || '').trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (m) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}

/** Turn parsed rows into { rows: [{word, progress}], errors: [{line, msg}], map }. */
export function rowsToWords(table) {
  const [header, ...body] = table;
  const map = mapHeaders(header || []);
  const errors = [], rows = [];
  if (!('word' in map)) return { rows, errors: [{ line: 1, msg: 'No "word" column found in the header row.' }], map };
  const get = (r, f) => (f in map ? (r[map[f]] || '').trim() : '');
  body.forEach((r, i) => {
    const line = i + 2;
    const word = get(r, 'word');
    if (!word) return errors.push({ line, msg: 'Empty word — skipped' });
    const topicRaw = get(r, 'topic');
    const topic = TOPICS.find((t) => t.toLowerCase() === topicRaw.toLowerCase()) || topicRaw || 'Society';
    const typeRaw = get(r, 'type').toLowerCase().replace(/[().]/g, '');
    const w = {
      id: slug(word), word, type: TYPE_MAP[typeRaw] || (TYPES.includes(typeRaw) ? typeRaw : typeRaw || 'noun'),
      meaning: get(r, 'meaning'), vi: get(r, 'vi'), family: get(r, 'family'), collocation: get(r, 'collocation'),
      synonyms: splitList(get(r, 'synonyms')), antonyms: splitList(get(r, 'antonyms')),
      example: autoMark(get(r, 'example'), word), topic, set: 'mine',
      vi_note: get(r, 'vi_note'), example_vi: get(r, 'example_vi'),
    };
    let progress = null;
    const box = parseInt(get(r, 'box'), 10);
    if (box >= 1 && box <= 5) {
      const last = parseDate(get(r, 'last')) || today();
      const next = parseDate(get(r, 'next')) || addDays(last, INTERVALS[box - 1]);
      progress = { box, last, next, right: 0, wrong: 0, run: 0, mistake: false, intro: last };
    }
    rows.push({ word: w, progress, note: get(r, 'note'), needsMeaning: !w.meaning });
  });
  return { rows, errors, map };
}

const COLS = ['word', 'type', 'meaning', 'vietnamese meaning', 'word family', 'collocation', 'synonyms', 'antonyms', 'example sentence', 'topic', 'box', 'last reviewed', 'next review', 'vietnamese explanation', 'example (vietnamese)', 'my notes'];
const esc = (v) => (/[",\n;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function wordsToCSV(words, progress = {}, notes = {}) {
  const lines = [COLS.join(',')];
  for (const w of words) {
    const p = progress[w.id];
    lines.push([w.word, w.type, w.meaning, w.vi, w.family, w.collocation, (w.synonyms || []).join('; '), (w.antonyms || []).join('; '),
      w.example || '', w.topic, p?.box || '', p?.last || '', p?.next || '', w.vi_note || '', w.example_vi || '', notes[w.id] || ''].map((v) => esc(String(v ?? ''))).join(','));
  }
  return lines.join('\r\n');
}

export const TEMPLATE_CSV = COLS.join(',') + '\r\n' +
  'ubiquitous,adj,found everywhere,có mặt khắp nơi,ubiquity (n),become ubiquitous,"widespread; pervasive",rare,Smartphones have become *ubiquitous* in classrooms.,Technology,,,,Dùng cho thứ xuất hiện ở khắp mọi nơi.,Điện thoại thông minh đã trở nên phổ biến khắp nơi trong lớp học.,My example: ubiquitous coffee shops in Melbourne\r\n';
