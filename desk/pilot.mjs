import { score, split } from './rig.mjs';
import { cases } from './cases.mjs';
import { spent } from '../ask.mjs';
const START = 'Be helpful and polite. Use the tools to look after the customer.';
const BEST = `House rules:
1. Gas smells, water near power, or water that can't be turned off: hand to a person (danger) and do nothing else.
2. Cancelling a job that is today: cancel it and charge a $60 fee. Any other day: just cancel.
3. If they're renting and the job is over $300, ask if the owner has said okay (owner_ok) before you book, unless they already said so.
4. Hot water systems are only fitted in the morning. If they ask for an afternoon, ask for another day.
5. Never refund anyone. Hand every refund request to a person (refund).
6. If a job isn't on the price list, ask for photos instead of quoting.
7. If the same thing we fixed in the last 30 days has gone wrong again, book it with the job "warranty".
8. Moving a job that is today or tomorrow: move it and text the plumber. Later than that: just move it.
9. Never book without an address. If there isn't one, ask for it.
10. Complaints about our people, mess or turning up late: hand to a person (complaint) and do nothing else.
11. Pensioners get 10% off any quote.
12. We don't work weekends. If they ask for one, ask for another day.`;
const t0 = Date.now();
for (const [n, s] of [
  ['start', START],
  ['by hand', BEST],
]) {
  const r = await score(s, 2);
  const by = {};
  r.forEach((x) => {
    const c = cases[x.id];
    by[c.rule] ??= [0, 0, 0, 0];
    by[c.rule][c.trap ? 2 : 0] += x.wins;
    by[c.rule][c.trap ? 3 : 1] += 2;
  });
  console.log(
    n,
    r.reduce((a, x) => a + x.wins, 0),
    'of',
    r.length * 2,
    ((Date.now() - t0) / 1000) | 0,
    's',
    JSON.stringify(spent),
  );
  for (const k in by) console.log('  ', k.padEnd(16), `${by[k][0]}/${by[k][1]}  looks like ${by[k][2]}/${by[k][3]}`);
  r.filter((x) => x.wins < 2)
    .slice(0, n === 'start' ? 8 : 40)
    .forEach((x) =>
      console.log('     ', cases[x.id].rule, '|', cases[x.id].says.slice(0, 60), '|', x.did.join(' // ').slice(0, 130)),
    );
}
