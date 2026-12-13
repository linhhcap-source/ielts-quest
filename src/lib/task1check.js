// Live, paragraph-by-paragraph feedback for Writing Task 1 — teaches the structure while you write.
import { wordCount } from './proofread';

const TREND = /\b(ris(e|es|ing)|rose|risen|increas\w*|gr(ew|ow|ows|owing|own)|climb\w*|surg\w*|soar\w*|rocket\w*|f(e|a)ll(s|ing|en)?|declin\w*|drop\w*|decreas\w*|plummet\w*|plung\w*|level(led|s)? off|plateau\w*|remain\w* (stable|steady|constant)|stabil\w*|fluctuat\w*|peak\w*|overt(ook|ake|aken|aking)|doubl\w*|tripl\w*|halv\w*)\b/i;
const LINK = /\b(while|whereas|by contrast|in contrast|meanwhile|however|similarly|on the other hand|followed by|before|after)\b/i;
const COMPARE = /\b(twice|three times|half as|as (much|many|high|large) as|than|the (highest|lowest|largest|smallest|most|least)|overtook|surpassed|respectively|compared with|compared to)\b/i;
const words = (s) => s.toLowerCase().replace(/[^a-z0-9%\s]/g, ' ').split(/\s+/).filter(Boolean);

const STOP = new Set('a an the of in on at to and or for from by with between each per who which that is are was were be how many much what their its this these those as than over during into'.split(' '));
/**
 * Find 4-word sequences copied from the question/caption.
 * Phrases made only of small words and names that can't be changed (categories, places, years) are ignored.
 */
export function copied(text, caption, keep = []) {
  const fixed = new Set(keep.join(' ').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
  const cw = words(caption), tw = words(text), hits = new Set();
  const grams = new Set();
  for (let i = 0; i + 4 <= cw.length; i++) grams.add(cw.slice(i, i + 4).join(' '));
  for (let i = 0; i + 4 <= tw.length; i++) {
    const gw = tw.slice(i, i + 4), g = gw.join(' ');
    const content = gw.filter((w) => !STOP.has(w) && !fixed.has(w) && !/^\d+$/.test(w));
    if (grams.has(g) && content.length >= 2) hits.add(g);
  }
  return [...hits];
}
const numbersIn = (s) => (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);

/** Returns [{ ok: true|false|null, text }] — ok=null is a neutral tip. */
export function checkPart(part, text, chart) {
  const raw = text.trim();
  if (!raw) return [];
  const out = [];
  const add = (ok, msg) => out.push({ ok, text: msg });
  if (/\[[^\]]*\]/.test(raw)) add(false, 'Replace the [ ] parts with your own words');
  const t = raw.replace(/\[[^\]]*\]/g, ' '); // ignore unfilled template slots in the other checks
  const wc = wordCount(t);
  const years = chart.x.filter((x) => /^\d{4}$/.test(x));

  if (part === 'intro') {
    add(/\b(line graph|bar chart|graph|chart|pie chart|table|diagram|map)\b/i.test(t), 'Name the chart type (line graph / bar chart…)');
    add(/\b(illustrates?|compares?|gives? information|depicts?|shows?|presents?)\b/i.test(t), 'Use a describing verb (illustrates, compares…)');
    if (years.length) add(t.includes(years[0]) && t.includes(years.at(-1)), `Mention the time period (${years[0]}–${years.at(-1)})`);
    const c = copied(t, chart.caption, [...chart.series.map((x) => x.name), ...chart.x, chart.unit || '']);
    add(c.length === 0, c.length ? `Copied from the title: “${c[0]}…” — paraphrase it` : 'Paraphrased — no copied phrases');
    add(wc <= 40, wc > 40 ? 'Keep the introduction to one sentence (~25 words)' : 'One clear sentence');
    if (/\b(overall|increas|decreas|rose|fell)\b/i.test(t)) add(false, 'Trends belong in the overview, not the introduction');
  }
  if (part === 'overview') {
    add(/\b(overall|in general|it is clear that)\b/i.test(t), 'Start with “Overall, …”');
    const nums = numbersIn(t).filter((n) => !years.includes(String(n)));
    add(nums.length === 0, nums.length ? `No numbers in the overview (found ${nums.join(', ')}) — save them for the body` : 'No numbers');
    add(TREND.test(t) || COMPARE.test(t), 'Describe the main trends or the biggest / smallest item');
    add(wc >= 15 && wc <= 60, wc < 15 ? 'Too short — give two main features' : wc > 60 ? 'Too long — just the 2 main features' : '2 main features, 1–2 sentences');
  }
  if (part === 'body1' || part === 'body2') {
    const nums = numbersIn(t);
    add(nums.length >= 2, nums.length >= 2 ? `Data included (${nums.length} figures)` : 'Support with key numbers from the chart');
    add(TREND.test(t), 'Use trend language (rose, fell sharply, peaked at…)');
    add(COMPARE.test(t), 'Add a comparison (twice as much as, overtook, whereas…)');
    add(LINK.test(t), 'Link ideas (while, by contrast, meanwhile…)');
    add(wc >= 40 && wc <= 100, wc < 40 ? `${wc} words — aim for about 60` : wc > 100 ? `${wc} words — group the data, don't list everything` : `${wc} words`);
    if (/\b(because|due to|this is good|this is bad|I think|in my opinion)\b/i.test(t)) add(false, 'Don\'t give reasons or opinions — only describe');
    const known = new Set([...chart.series.flatMap((s) => s.values), ...chart.x.map(Number).filter((n) => !Number.isNaN(n))]);
    const odd = nums.filter((n) => !known.has(n) && n > 1 && n !== 100);
    if (odd.length) out.push({ ok: null, text: `Check: ${[...new Set(odd)].join(', ')} ${odd.length > 1 ? "aren't" : "isn't"} in the chart — fine if you calculated it, otherwise check` });
  }
  return out;
}

/** Tap-to-insert sentence frames for each paragraph. */
export function framesFor(part, chart) {
  const type = chart.kind === 'line' ? 'line graph' : 'bar chart';
  const [a, b] = chart.series.map((s) => s.name);
  const y0 = chart.x[0], y1 = chart.x.at(-1);
  const time = /^\d{4}$/.test(y0) ? `between ${y0} and ${y1}` : '[time period]';
  const F = {
    intro: [
      `The ${type} illustrates [what is measured] in [where] ${time}.`,
      `The ${type} compares [what] [where / which groups] ${time}.`,
    ],
    overview: [
      'Overall, it is clear that [main feature 1], while [main feature 2].',
      'Overall, [X] [rose / fell] considerably over the period, whereas [Y] remained relatively stable.',
      'In addition, [X] overtook [Y] to become the [largest / most popular] [category].',
    ],
    body: chart.kind === 'line' ? [
      `In ${y0}, ${a} stood at [number], compared with [number] for ${b}.`,
      `${a} then [rose steadily / fell sharply] to [number] in [year].`,
      `${a} peaked at [number] in [year] before [plummeting] to [number].`,
      `By contrast, ${b} remained stable at around [number].`,
      `By ${y1}, [X] had overtaken [Y], reaching [number].`,
    ] : [
      `In ${a}, [category] was the most [popular / common] at [number], followed by [category] ([number]).`,
      `The figure for [category] [rose / fell] from [number] to [number].`,
      `[Category] was [twice / three times] as [popular / high] as [category].`,
      `By contrast, [category] remained relatively stable at around [number].`,
    ],
  };
  return part.startsWith('body') ? F.body : F[part];
}
