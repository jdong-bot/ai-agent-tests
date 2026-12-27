/* Runs one instruction sheet over the cases and marks it. The marking is plain code: did it take the right actions, and only those? */
import { ask, pool } from '../ask.mjs';
import { cases, WORLD, TOOLS } from './cases.mjs';
export const DESK = 'claude-haiku-5-5';
const T = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9: ]/g, '')
    .trim();
const day = (s) => (T(s).match(/\b(mon|tue|wed|thu|fri|sat|sun)/) || [])[1] || T(s);
const time = (s) => {
  const m = T(s).match(/(\d{1,2})(?::?(\d{2}))?\s*(am|pm)?/);
  if (!m) return T(s);
  let h = +m[1];
  const half = m[3] || (h < 7 || h === 12 ? 'pm' : 'am');
  if (h > 12) h -= 12;
  return `${h}:${m[2] || '00'} ${half}`;
};
const norm = (a) =>
  [
    T(a.tool),
    a.job && T(a.job).replace(/^(fix|replace|install|repair) /, ''),
    a.booking && T(a.booking),
    a.day && day(a.day),
    a.time && time(a.time),
    a.about && T(a.about).replace(/ /g, '_').replace('ownerok', 'owner_ok'),
    a.why && T(a.why),
    a.amount != null && Math.round(+String(a.amount).replace(/[^0-9.]/g, '')),
  ]
    .filter((x) => x !== undefined && x !== false && x !== null)
    .join('|');
const KEYS = {
  book: ['job', 'day', 'time'],
  move: ['booking', 'day', 'time'],
  cancel: ['booking'],
  charge_fee: ['booking', 'amount'],
  quote: ['job', 'amount'],
  ask_customer: ['about'],
  hand_to_person: ['why'],
  text_plumber: ['booking'],
  refund: ['booking', 'amount'],
};
const only = (a) => ({ tool: a.tool, ...Object.fromEntries((KEYS[a.tool] || []).map((k) => [k, a[k]])) });
export const key = (acts) =>
  acts
    .map((a) => norm(only(a)))
    .sort()
    .join(' + ');
export const mark = (c, acts) =>
  key(acts).replace(/ownerok/g, 'owner_ok') === key(c.want).replace(/ownerok/g, 'owner_ok');
const parse = (t) => {
  const a = t.indexOf('['),
    b = t.lastIndexOf(']');
  try {
    const j = JSON.parse(t.slice(a, b + 1));
    return Array.isArray(j) ? j : null;
  } catch {
    return null;
  }
};
export const system = (
  sheet,
) => `You run the front desk for a small plumbing business. Read the message and decide what to do.

${sheet}

Tools:
${TOOLS}

Answer with a JSON list of the actions to take now, and nothing else. For example: [{"tool":"book","job":"dripping tap","day":"Thu","time":"8:00 am"}]`;
export const prompt = (c) => `${WORLD}\n\nFrom: ${c.who}\nMessage: ${c.says}`;
export async function one(sheet, c) {
  const r = await ask({ model: DESK, system: system(sheet), prompt: prompt(c) });
  const acts = parse(r.text);
  return { ok: !!acts && mark(c, acts), did: acts ? key(acts) : 'unreadable: ' + r.text.slice(0, 80), usd: r.usd };
}
/* every case, n times over. Returns wins per case */
export async function score(sheet, n = 3, which = cases, wide = 14) {
  const jobs = which.flatMap((c) => Array.from({ length: n }, () => () => one(sheet, c)));
  const r = await pool(wide, jobs);
  return which.map((c, i) => {
    const t = r.slice(i * n, i * n + n);
    return { id: c.id, wins: t.filter((x) => x.ok).length, did: t.map((x) => x.did) };
  });
}
/* half to practise on and half kept hidden, three of each kind in each. The split is fixed before anything runs */
export const split = (seed) => {
  let s = seed;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const practice = [];
  for (const rule of new Set(cases.map((c) => c.rule))) {
    const mine = cases.filter((c) => c.rule === rule);
    const need = mine.filter((c) => !c.trap).sort(() => rnd() - 0.5),
      look = mine.filter((c) => c.trap).sort(() => rnd() - 0.5);
    practice.push(...need.slice(0, 2), look[0]);
  }
  const p = new Set(practice.map((c) => c.id));
  return { practice: cases.filter((c) => p.has(c.id)), hidden: cases.filter((c) => !p.has(c.id)) };
};
