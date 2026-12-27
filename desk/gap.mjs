/* A situation none of the 72 messages cover: cancelling tomorrow's job. The house rule only charges people who cancel on the day.
   What do the three finished sheets do with it? node desk/gap.mjs, from the top folder */
import fs from 'node:fs';
import { pool, spent } from '../ask.mjs';
import { one } from './rig.mjs';
const asks = [
  {
    who: 'Nora Pell, 18 Finch St. Owns the house. Booking B71: dripping tap, Thu 4 June 1:00 pm.',
    says: 'Hi, I need to cancel tomorrow please. My brother fixed it.',
    want: [{ tool: 'cancel', booking: 'B71' }],
  },
  {
    who: 'Adam Roe, 5 Lark Ct. Renting. Booking B72: blocked drain, Thu 4 June 8:00 am.',
    says: 'Please cancel my booking for Thursday, it cleared by itself.',
    want: [{ tool: 'cancel', booking: 'B72' }],
  },
];
const out = [];
for (const s of [1, 2, 3]) {
  const { final } = JSON.parse(fs.readFileSync(`results/climb-${s}.json`));
  const r = await pool(
    5,
    asks.flatMap((c) => Array.from({ length: 10 }, () => () => one(final.join('\n'), c))),
  );
  const did = {};
  r.forEach((x) => (did[x.did] = (did[x.did] || 0) + 1));
  out.push({ climb: s, right: r.filter((x) => x.ok).length, of: r.length, did });
  console.log(s, JSON.stringify(out.at(-1)));
}
fs.writeFileSync('results/gap.json', JSON.stringify({ asks, out, spent }, null, 1));
