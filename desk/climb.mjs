/* The climb. One AI answers the phone. A second one reads the mistakes on the practice half and may change one line of the instructions.
   Keep the change if at least three more of the 108 practice tries pass, otherwise put the old line back. Nobody deciding ever sees the hidden half. */
import fs from 'node:fs';
import { ask, spent } from '../ask.mjs';
import { score, split, DESK } from './rig.mjs';
import { cases, TOOLS } from './cases.mjs';
const seed = +process.argv[2] || 1,
  out = process.argv[3],
  ROUNDS = 18,
  NEED = 3,
  COACH = 'claude-opus-5-5';
const { practice, hidden } = split(seed);
const START = ['Be helpful and polite. Use the tools to look after the customer.'];
const sum = (r) => r.reduce((a, x) => a + x.wins, 0);
const text = (s) => s.join('\n');
const key = (w) => w.map((a) => JSON.stringify(a)).join(' and ');
const SYS = `You improve the written instructions for an AI that runs a plumber's front desk. The business has its own house rules that nobody has written down. You only see how the AI did on a set of practice messages, and what the right actions were.

Each round you may change ONE line of the instructions: add a line, replace a line, or remove a line. Work out the general rule behind one group of mistakes, preferably the group that costs the most, and write it so it also works on messages you have not seen. Say when the rule applies and when it does not. Never mention a customer, address, booking number or message from the practice set.

The tools the AI has:
${TOOLS}

Answer with JSON only: {"saw":"the pattern in the mistakes, one short plain sentence","op":"add"|"replace"|"remove","line":<line number for replace or remove>,"text":"the new line, for add or replace"}`;
const log = {
  seed,
  desk: DESK,
  coach: COACH,
  need: NEED,
  practice: practice.map((c) => c.id),
  hidden: hidden.map((c) => c.id),
  rounds: [],
};
const save = () => fs.writeFileSync(out, JSON.stringify({ ...log, spent }, null, 1));
const t0 = Date.now();
let sheet = START,
  p = await score(text(sheet), 3, practice),
  h = await score(text(sheet), 3, hidden);
log.rounds.push({ n: 0, sheet, kept: true, practice: sum(p), hidden: sum(h), p, h });
save();
console.log(`seed ${seed} start: practice ${sum(p)}/108, hidden ${sum(h)}/108`);
let dry = 0;
for (let n = 1; n <= ROUNDS && dry < 4 && sum(p) < 107; n++) {
  const wrong = p
    .filter((x) => x.wins < 3)
    .map((x) => {
      const c = cases[x.id];
      return `From: ${c.who}\nMessage: ${c.says}\nRight: ${key(c.want)}\nPassed ${x.wins} of 3. It did: ${x.did.join(' | ')}`;
    });
  const tried = log.rounds
    .slice(1)
    .filter((r) => !r.kept)
    .map(
      (r) =>
        `- ${r.op} ${r.line ? 'line ' + r.line : ''}: ${r.text || ''} (${r.practice - r.was >= 0 ? '+' : ''}${r.practice - r.was} tries, not enough, put back)`,
    );
  const r = await ask({
    model: COACH,
    effort: 'medium',
    system: SYS,
    prompt: `The instructions now:\n${sheet.map((l, i) => `${i + 1}. ${l}`).join('\n')}\n\n${tried.length ? `Changes already tried and put back:\n${tried.join('\n')}\n\n` : ''}Practice messages it does not always get right (${wrong.length} of 36):\n\n${wrong.join('\n\n')}`,
  });
  let e;
  try {
    e = JSON.parse(r.text.slice(r.text.indexOf('{'), r.text.lastIndexOf('}') + 1));
  } catch {
    console.log('unreadable proposal', r.text.slice(0, 200));
    dry++;
    continue;
  }
  const next = [...sheet],
    at = (+e.line || 0) - 1;
  if (e.op === 'add') next.push(e.text);
  else if (e.op === 'replace' && next[at]) next[at] = e.text;
  else if (e.op === 'remove' && next[at]) next.splice(at, 1);
  const np = await score(text(next), 3, practice),
    nh = await score(text(next), 3, hidden),
    was = sum(p),
    kept = sum(np) - was >= NEED;
  log.rounds.push({
    n,
    saw: e.saw,
    op: e.op,
    line: e.op === 'add' ? null : e.line,
    old: e.op === 'add' ? null : sheet[at],
    text: e.text,
    was,
    practice: sum(np),
    hidden: sum(nh),
    kept,
    sheet: next,
    p: np,
    h: nh,
  });
  console.log(
    `${n} ${kept ? 'KEPT' : 'back'} practice ${was}→${sum(np)} hidden ${sum(nh)} | ${e.op} | ${(e.text || '').slice(0, 150)} | ${((Date.now() - t0) / 1000) | 0}s $${spent.usd.toFixed(2)}`,
  );
  if (kept) {
    sheet = next;
    p = np;
    h = nh;
    dry = 0;
  } else dry++;
  log.final = sheet;
  save();
}
save();
console.log('done', sheet.length, 'lines', JSON.stringify(spent));
