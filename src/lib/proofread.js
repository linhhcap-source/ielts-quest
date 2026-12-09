// Automatic checks for common slips in IELTS writing. Heuristics, not a full grammar checker:
// they point at likely problems for you to look at, grouped under the 5-point proofread checklist.

const US_TO_UK = { color: 'colour', colors: 'colours', favor: 'favour', favorite: 'favourite', behavior: 'behaviour', neighbor: 'neighbour', neighborhood: 'neighbourhood', labor: 'labour', honor: 'honour', center: 'centre', centers: 'centres', theater: 'theatre', fiber: 'fibre', meter: 'metre', defense: 'defence', offense: 'offence', traveling: 'travelling', traveled: 'travelled', modeling: 'modelling', canceled: 'cancelled', catalog: 'catalogue', dialog: 'dialogue', aging: 'ageing', enrollment: 'enrolment', fulfill: 'fulfil', skillful: 'skilful', practicing: 'practising', gray: 'grey', mom: 'mum', jewelry: 'jewellery', tire: 'tyre', aluminum: 'aluminium' };
const IZE_OK = new Set(['size', 'seize', 'prize', 'capsize', 'resize', 'downsize']);
const MISSPELT = { enviroment: 'environment', goverment: 'government', govenment: 'government', definately: 'definitely', recieve: 'receive', beleive: 'believe', seperate: 'separate', occured: 'occurred', untill: 'until', wich: 'which', alot: 'a lot', becuase: 'because', beacuse: 'because', benifit: 'benefit', benifits: 'benefits', accomodation: 'accommodation', neccessary: 'necessary', necesary: 'necessary', responsable: 'responsible', developement: 'development', advertisment: 'advertisement', arguement: 'argument', tecnology: 'technology', technolgy: 'technology', knowlege: 'knowledge', studing: 'studying', writting: 'writing', comparision: 'comparison', disadvantges: 'disadvantages', particulary: 'particularly', sucess: 'success', succesful: 'successful', begining: 'beginning', convinient: 'convenient', publically: 'publicly', heathy: 'healthy', hindrence: 'hindrance', detrimantal: 'detrimental', substancial: 'substantial', strigent: 'stringent', dramaticaly: 'dramatically', gradualy: 'gradually', significanly: 'significantly', considerabley: 'considerably', steadly: 'steadily', slighly: 'slightly', sharpy: 'sharply', fluctuted: 'fluctuated', propotion: 'proportion', percentege: 'percentage', comparision: 'comparison', goverments: 'governments', enviromental: 'environmental', infomation: 'information', oppinion: 'opinion', ocurred: 'occurred', wheather: 'whether', thier: 'their', freind: 'friend', truely: 'truly', importent: 'important', diffrent: 'different', developped: 'developed' };
const UNCOUNTABLE = ['information', 'advice', 'equipment', 'research', 'knowledge', 'furniture', 'evidence', 'homework', 'feedback', 'luggage', 'traffic', 'pollution', 'news', 'progress', 'accommodation'];

function findAll(text, re, make) {
  const out = [];
  let m;
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  while ((m = g.exec(text))) { const r = make(m); if (r) out.push({ ...r, at: m.index }); }
  return out;
}

export const CHECKS = [
  { id: 'spelling', label: 'Spelling (and Australian/British spelling)' },
  { id: 'sva', label: 'Subject–verb agreement' },
  { id: 'articles', label: 'Articles, plurals and comparatives' },
  { id: 'paragraphs', label: 'One main idea per paragraph' },
  { id: 'position', label: 'A clear position' },
];

export function proofread(text, { task = 2, needsPosition = true } = {}) {
  const issues = [];
  const add = (check, list) => list.forEach((x) => issues.push({ check, ...x }));

  // --- spelling
  add('spelling', findAll(text, /\b([A-Za-z]+)\b/, (m) => {
    const w = m[1].toLowerCase();
    if (MISSPELT[w]) return { text: m[1], fix: MISSPELT[w], msg: 'Spelling' };
    if (US_TO_UK[w]) return { text: m[1], fix: US_TO_UK[w], msg: 'American spelling — use Australian/British' };
    if (/[a-z]{3,}iz(e|es|ed|ing|ation)$/.test(w) && !IZE_OK.has(w.replace(/(s|d|ing)$/, '')) && !w.startsWith('citizen')) return { text: m[1], fix: w.replace(/iz(e|es|ed|ing|ation)$/, 'is$1'), msg: 'Use -ise, not -ize (Australian/British)' };
    if (/[a-z]{3,}yz(e|es|ed|ing)$/.test(w)) return { text: m[1], fix: w.replace(/yz/, 'ys'), msg: 'Use -yse (analyse), not -yze' };
    return null;
  }));

  // --- subject–verb agreement
  add('sva', findAll(text, /\b(people|children|students|teenagers|they|we|many \w+s)\s+(is|was|has|does)\b/i, (m) => /\b(number|proportion|percentage|amount|one|each|none|neither|either|majority|minority) of (the |these |those |all )?$/i.test(m.input.slice(Math.max(0, m.index - 30), m.index)) ? null : ({ text: m[0], fix: `${m[1]} ${{ is: 'are', was: 'were', has: 'have', does: 'do' }[m[2].toLowerCase()]}`, msg: 'Plural subject needs a plural verb' })));
  add('sva', findAll(text, /\b(he|she|it|everyone|everybody|nobody|somebody|each \w+|this \w+)\s+(are|were|have|do|don't)\b/i, (m) => {
    if (/^this (is|are|was)/i.test(m[0])) return null;
    return { text: m[0], fix: `${m[1]} ${{ are: 'is', were: 'was', have: 'has', do: 'does', "don't": "doesn't" }[m[2].toLowerCase()]}`, msg: 'Singular subject needs a singular verb' };
  }));
  add('sva', findAll(text, /\bthere (is|was) (many|several|a lot of|lots of|few|two|three|numerous|some \w+s)\b/i, (m) => ({ text: m[0], fix: m[0].replace(/\b(is|was)\b/i, m[1].toLowerCase() === 'is' ? 'are' : 'were'), msg: '"There are" with plural nouns' })));
  add('sva', findAll(text, /\bthe (number|proportion|percentage|amount) of [\w-]+(?: [\w-]+)? (are|were|have)\b/i, (m) => ({ text: m[0], fix: m[0].replace(/\b(are|were|have)$/i, (v) => ({ are: 'is', were: 'was', have: 'has' })[v.toLowerCase()]), msg: '"The number of…" takes a singular verb' })));
  add('sva', findAll(text, /\bone of the [\w-]+ (are|were|have)\b/i, (m) => ({ text: m[0], fix: m[0].replace(/(are|were|have)$/i, (v) => ({ are: 'is', were: 'was', have: 'has' })[v.toLowerCase()]), msg: '"One of the…" takes a singular verb' })));
  const BASE = 'go|have|do|make|think|want|need|use|say|show|mean|seem|cause|lead|help|reduce|increase|improve|allow|provide|affect|create|encourage|prevent|require|depend|remain|become|give|take|offer|play|contribute|hinder|enhance|mitigate|exclude|include|benefit|harm|damage|cost|result|change|lack|rise|fall|grow|decline|compare|illustrate|depict|present|indicate|demonstrate|reveal|support|undermine|exacerbate|facilitate|impede|deter|limit';
  const s3 = (v) => (v === 'have' ? 'has' : v === 'do' ? 'does' : v === 'go' ? 'goes' : /(s|sh|ch|x|z)$/.test(v) ? v + 'es' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : v + 's');
  add('sva', findAll(text, new RegExp(`\\b(he|she|it|this|this trend|this policy|this problem) (${BASE})\\b`, 'i'), (m) => ({ text: m[0], fix: `${m[1]} ${s3(m[2].toLowerCase())}`, msg: 'Add -s after he/she/it/this' })));
  add('sva', findAll(text, new RegExp(`\\bthe (graph|line graph|bar chart|pie chart|chart|table|diagram|map|figure|data) (${BASE})\\b`, 'i'), (m) => m[1].toLowerCase() === 'data' ? null : ({ text: m[0], fix: `the ${m[1]} ${s3(m[2].toLowerCase())}`, msg: 'Singular subject: "The graph shows…"' })));
  const NO_S = new Set(['people', 'children', 'men', 'women', 'data', 'media', 'police', 'cattle', 'staff', 'times', 'percent', 'per', 'cent', 'hundred', 'thousand', 'million', 'billion', 'of', 'main', 'major', 'key', 'different', 'other', 'more', 'new', 'young', 'old', 'large', 'small', 'most', 'remaining', 'such']);
  add('articles', findAll(text, /\b(two|three|four|five|six|seven|eight|nine|ten|several|many|both|various|numerous|few) ([a-z]{3,})\b/i, (m) => {
    const n = m[2].toLowerCase();
    if (NO_S.has(n) || /(s|ies|ves)$/.test(n) || /(ly|ing|ed)$/.test(n)) return null;
    return { text: m[0], fix: `${m[1]} ${n.replace(/([^aeiou])y$/, '$1ie').replace(/(s|sh|ch|x)$/, '$1e')}s`, msg: 'Plural noun after a number / "many"' };
  }));

  // --- articles, plurals, comparatives
  add('articles', findAll(text, /\b(a) ([aeiou][a-z]+)/i, (m) => /^(uni|use|usu|eu|one|once|ewe|ubiq)/i.test(m[2]) ? null : { text: m[0], fix: `an ${m[2]}`, msg: '"an" before a vowel sound' }));
  add('articles', findAll(text, /\b(an) ([b-df-hj-np-tv-z][a-z]+)/i, (m) => /^(hour|honest|honour|heir)/i.test(m[2]) ? null : { text: m[0], fix: `a ${m[2]}`, msg: '"a" before a consonant sound' }));
  add('articles', findAll(text, /\bthe (society|nature|people in general|technology in general|education in general)\b/i, (m) => ({ text: m[0], fix: m[1], msg: 'No "the" when you mean society/nature in general' })));
  add('articles', findAll(text, new RegExp(`\\b(${UNCOUNTABLE.join('|')})s\\b`, 'i'), (m) => m[1].toLowerCase() === 'new' ? null : ({ text: m[0], fix: m[1], msg: 'Uncountable noun — no plural -s' })));
  add('articles', findAll(text, /\b(a|an|many|several|few) (information|advice|equipment|research|knowledge|evidence|homework|feedback)\b/i, (m) => ({ text: m[0], fix: `some ${m[2]} / a piece of ${m[2]}`, msg: 'Uncountable noun — not with a/an/many' })));
  add('articles', findAll(text, /\b(more|most) (\w+er|\w+est|better|best|worse|worst)\b/i, (m) => /^(more|most) (over|under|after|other|consumer|customer|power|water|paper|computer|number|matter|later|order|answer|teacher|player|user|worker|member|manner|winter|summer|danger|layer|interest|rest)$/i.test(m[0]) ? null : ({ text: m[0], fix: m[2], msg: 'Double comparative' })));
  add('articles', findAll(text, /\bmore (big|small|cheap|fast|easy|hard|high|low|young|old|large|long|short|strong|weak|rich|poor|safe|quick)\b/i, (m) => ({ text: m[0], fix: m[1].replace(/y$/, 'i').replace(/(big)$/, 'bigg').replace(/e$/, '') + 'er', msg: 'Short adjective: use -er, not "more"' })));
  add('articles', findAll(text, /\b(as \w+ than|more \w+ as|the same than|different than)\b/i, (m) => ({ text: m[0], fix: m[0].toLowerCase().startsWith('as') ? 'as … as' : m[0].toLowerCase().startsWith('more') ? 'more … than' : m[0].toLowerCase().includes('same') ? 'the same as' : 'different from', msg: 'Comparison pattern' })));

  // --- style (counted under spelling list for display simplicity)
  add('spelling', findAll(text, /\b(don't|can't|won't|isn't|aren't|doesn't|didn't|it's|there's|wouldn't|shouldn't)\b/i, (m) => ({ text: m[0], fix: m[0].toLowerCase().replace("n't", ' not').replace("can not", 'cannot').replace("wo not", 'will not').replace("it's", 'it is').replace("there's", 'there is'), msg: 'No contractions in academic writing' })));
  add('spelling', findAll(text, /\b(kids|stuff|gonna|wanna|lots of|a lot of|nowadays)\b/i, (m) => ({ text: m[0], fix: { kids: 'children', stuff: 'things / items', gonna: 'going to', wanna: 'want to', 'lots of': 'many / a great deal of', 'a lot of': 'many / a considerable number of', nowadays: 'currently / in recent years' }[m[0].toLowerCase()], msg: 'Informal — choose a more academic phrase' })));

  // --- paragraphs
  if (/\[[^\]]{2,}\]/.test(text)) issues.push({ check: 'paragraphs', msg: 'Replace the [ ] parts of the template with your own words.' });
  const paras = text.split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean);
  const words = (s) => (s.match(/\b[\w'-]+\b/g) || []).length;
  const want = task === 1 ? 4 : 4;
  if (text.trim() && paras.length < want) issues.push({ check: 'paragraphs', msg: `Only ${paras.length} paragraph${paras.length === 1 ? '' : 's'} — aim for ${task === 1 ? '4 (intro, overview, two body)' : '4–5 (intro, 2–3 body, conclusion)'}. Press Enter between paragraphs.` });
  paras.forEach((p, i) => { if (words(p) > 130) issues.push({ check: 'paragraphs', msg: `Paragraph ${i + 1} is ${words(p)} words — does it contain more than one main idea?` }); });

  // --- position
  if (task === 2 && needsPosition && text.trim()) {
    const intro = paras[0] || '';
    const end = paras[paras.length - 1] || '';
    const pos = /\b(I (strongly |completely |partly |firmly )?(agree|disagree|believe|feel|think|would argue)|in my (view|opinion)|this essay (will )?(argue|argues)|I am convinced|from my perspective)\b/i;
    if (!pos.test(intro)) issues.push({ check: 'position', msg: 'Your introduction doesn\'t state your opinion clearly (e.g. "I believe that…", "This essay will argue that…").' });
    if (paras.length > 2 && !/\b(in conclusion|to conclude|to sum up|overall)\b/i.test(end)) issues.push({ check: 'position', msg: 'Finish with a conclusion that restates your position ("In conclusion, …").' });
  }
  if (task === 1 && text.trim() && !/\b(overall|in general|it is clear that)\b/i.test(text)) issues.push({ check: 'position', msg: 'No overview found — start it with "Overall, …" and give the main trends without numbers.' });

  // Two rules can flag the same words; keep one
  const seen = new Set();
  return issues.filter((x) => { const k = `${x.at}|${(x.text || x.msg).toLowerCase()}`; if (seen.has(k)) return false; seen.add(k); return true; });
}

export const wordCount = (s) => (s.match(/\b[\w'’-]+\b/g) || []).length;
