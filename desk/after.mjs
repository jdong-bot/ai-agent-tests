/* After the climbs: measure again from scratch, shorten the winner, then take each line out in turn. Climb 1 is the one shown, chosen before any of them ran. */
import fs from 'node:fs';
import { ask, spent } from '../ask.mjs';
import { score, split } from './rig.mjs';
import { cases, TOOLS } from './cases.mjs';
const climbs = [1, 2, 3].map((s) => JSON.parse(fs.readFileSync(`results/climb-${s}.json`)));
const START = climbs[0].rounds[0].sheet;
const sum = (r) => r.reduce((a, x) => a + x.wins, 0),
  text = (s) => s.join('\n'),
  words = (s) => text(s).split(/\s+/).length;
const thin = (r) => r.map((x) => [x.id, x.wins]);
/* what it did instead, most common first, for the ones that went wrong */
const slips = (r, n) =>
  r
    .filter((x) => x.wins < n)
    .map((x) => {
      const t = {};
      x.did.forEach((d) => (t[d] = (t[d] || 0) + 1));
      return [x.id, Object.entries(t).sort((a, b) => b[1] - a[1])];
    });
const out = fs.existsSync('results/after.json') ? JSON.parse(fs.readFileSync('results/after.json')) : {};
const save = () => fs.writeFileSync('results/after.json', JSON.stringify({ ...out, spent }, null, 1));
/* 1. fresh tries on each climb's own hidden half, ten each, so the headline number has no luck picked into it */
if (!out.fresh) {
  const fresh = [];
  for (const c of climbs) {
    const { hidden } = split(c.seed);
    const a = await score(text(START), 10, hidden),
      b = await score(text(c.final), 10, hidden);
    fresh.push({
      seed: c.seed,
      of: 360,
      start: sum(a),
      final: sum(b),
      startBy: thin(a),
      finalBy: thin(b),
      lines: c.final.length,
      words: words(c.final),
    });
    console.log('fresh', c.seed, sum(a), '→', sum(b), 'of 360');
  }
  out.fresh = fresh;
  save();
}
/* 2. the same coach asked for its best instructions, without being shown a single mistake */
if (!out.blind) {
  const blind = [];
  for (let i = 0; i < 3; i++) {
    const r = await ask({
      model: 'claude-opus-5-5',
      effort: 'medium',
      system: 'You write instructions for AI assistants. Answer with the instructions only.',
      prompt: `Write the best instructions you can for an AI that runs the front desk of a small plumbing business. It reads one message at a time and answers with a list of actions. Up to 15 lines, one rule per line. The tools it has:\n${TOOLS}`,
    });
    const s = await score(r.text, 3, cases);
    blind.push({ sheet: r.text, wins: sum(s), of: 216 });
    console.log('blind', sum(s), 'of 216');
  }
  out.blind = blind;
  save();
}
/* 3. fewer words, same marks */
if (!out.shrink) {
  const { practice, hidden } = split(1);
  let best = climbs[0].final,
    bp = await score(text(best), 5, practice),
    bh = await score(text(best), 5, hidden);
  const rounds = [{ sheet: best, words: words(best), practice: sum(bp), hidden: sum(bh), of: 180, kept: true }];
  for (let i = 0; i < 5; i++) {
    const r = await ask({
      model: 'claude-opus-5-5',
      effort: 'medium',
      system:
        'You shorten instructions for an AI without changing what it does. Answer with the instructions only, one rule per line, no numbering.',
      prompt: `Cut these instructions to about ${Math.round(words(best) * 0.6)} words. Every rule has to survive: when it applies, when it does not, and what to do. Drop explanations, examples and repeats.\n\n${text(best)}`,
    });
    const next = r.text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const p = await score(text(next), 5, practice),
      h = await score(text(next), 5, hidden);
    const kept = sum(p) >= rounds[0].practice - 4 && words(next) < words(best);
    rounds.push({ sheet: next, words: words(next), practice: sum(p), hidden: sum(h), of: 180, kept });
    console.log(
      'shrink',
      words(best),
      '→',
      words(next),
      'words, practice',
      sum(p),
      'hidden',
      sum(h),
      kept ? 'KEPT' : 'back',
    );
    if (!kept) break;
    best = next;
  }
  out.shrink = rounds;
  save();
}
/* 4. cross out one line at a time */
if (!out.without) {
  const sheet = climbs[0].final;
  const full = await score(text(sheet), 10, cases);
  const without = [];
  console.log('full', sum(full), 'of 720');
  for (let i = 0; i < sheet.length; i++) {
    const s = await score(text(sheet.filter((_, k) => k !== i)), 5, cases);
    without.push({ line: i, text: sheet[i], wins: sum(s), of: 360, by: thin(s), slips: slips(s, 5) });
    console.log('without', i + 1, sum(s), 'of 360 |', sheet[i].slice(0, 90));
  }
  out.full = { wins: sum(full), of: 720, by: thin(full), slips: slips(full, 10) };
  out.without = without;
  save();
}
console.log(JSON.stringify(spent));
