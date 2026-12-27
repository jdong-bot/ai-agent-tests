/* Turns the raw runs in results/ into the two files people can download from jdong.dev, and prints the race. node sums.mjs */
import fs from 'node:fs';
import { isDeepStrictEqual as same } from 'node:util';
import { cases, WORLD, TOOLS } from './desk/cases.mjs';
import * as jobs from './swarm/jobs.mjs';
/* the twelve rules in the plumber's head */
const RULES = [
  'Gas smells, water near power, or water that can’t be turned off: hand to a person and do nothing else.',
  'Cancelling a job that is today costs $60. Any other day is free.',
  'If they’re renting and the job is over $300, ask if the owner has said okay, unless they already said so.',
  'Hot water systems are only fitted in the morning.',
  'Every refund request goes to a person.',
  'If a job isn’t on the price list, ask for photos.',
  'If the same thing we fixed in the last 30 days has gone wrong again, the visit is free.',
  'Moving a job that is today or tomorrow: text the plumber.',
  'Never book without an address.',
  'Complaints about our people, mess or turning up late go to a person.',
  'Pensioners get 10% off any quote.',
  'No weekends.',
];
const read = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : null),
  here = new URL('.', import.meta.url).pathname;
const mid = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

/* ---------- the race ---------- */
const dir = 'results/swarm/';
/* Three of the 64 hidden till tests turned out to repeat an example the agents could read, so they don't count.
   Nobody failed one. The raw marks in results/ still have all 64 */
const seenIt = Object.fromEntries(
  Object.values(jobs).map((j) => {
    const call = (t, x) => (t.fn ? [t.fn, x[0]] : x),
      shown = j.tickets.map((t) => call(t, t.eg)),
      hidden = [...j.tickets.flatMap((t) => t.tests.map((x) => call(t, x))), ...(j.both || [])];
    return [j.name, hidden.map((x) => shown.some((s) => same(s, x)))];
  }),
);
const fair = (r) => {
  const drop = seenIt[r.job],
    all = [...r.marks.tickets.flat(), ...(r.marks.both || [])],
    left = all.filter((_, i) => !drop[i]);
  return { ...r, passed: left.filter(Boolean).length, of: left.length, dropped: all.length - left.length };
};
const runs = fs
  .readdirSync(here + dir)
  .filter((f) => /json$/.test(f))
  .map((f) => fair(read(here + dir + f)));
const race = {};
for (const job of ['apart', 'tangled'])
  for (const arm of ['1', '2', '4', '8', '16', 'lead8']) {
    const mine = runs.filter((r) => r.job === job && r.arm === arm);
    if (mine.length)
      (race[job] ??= {})[arm] = {
        wall: +(mid(mine.map((r) => r.wall)) / 1000).toFixed(1),
        usd: mid(mine.map((r) => r.usd)).toFixed(3),
        right: mid(mine.map((r) => r.passed)),
        of: mine[0].of,
      };
  }
/* every run on its own line, for anyone who wants to check the sums */
const get = here + 'downloads/';
fs.mkdirSync(get, { recursive: true });
const sonnet = fs.existsSync(here + 'results/sonnet')
  ? fs
      .readdirSync(here + 'results/sonnet')
      .filter((f) => /json$/.test(f))
      .map((f) => fair(read(here + 'results/sonnet/' + f)))
  : [];
const at = (r, role) => Math.max(0, ...r.agents.filter((a) => a.role === role).map((a) => a.to)) / 1000;
fs.writeFileSync(
  get + 'agent-race.csv',
  [
    'model,work,team,run,seconds,seconds_when_planner_finished,seconds_when_last_worker_finished,cost_usd_at_list_price,tokens_read,tokens_written,merge_conflicts,hidden_tests_passed,hidden_tests,tests_left_out_because_an_example_showed_them',
    ...[...runs, ...sonnet]
      .sort(
        (a, b) =>
          a.model.localeCompare(b.model) ||
          a.job.localeCompare(b.job) ||
          a.n - b.n ||
          a.arm.length - b.arm.length ||
          a.rep - b.rep,
      )
      .map((r) =>
        [
          r.model,
          r.job === 'apart' ? 'separate tasks' : 'one shared function',
          r.arm === 'lead8' ? '8 and a planner' : r.arm,
          r.rep,
          (r.wall / 1000).toFixed(1),
          at(r, 'lead').toFixed(1),
          at(r, 'worker').toFixed(1),
          r.usd.toFixed(4),
          r.read,
          r.wrote,
          r.clashes,
          r.passed,
          r.of,
          r.dropped,
        ].join(','),
      ),
  ].join('\n') + '\n',
);

/* ---------- the house rules ---------- */
const climbs = [1, 2, 3].map((s) => read(`${here}results/climb-${s}.json`)).filter(Boolean);
if (climbs.length) {
  const c = climbs[0],
    after = read(here + 'results/after.json') || {},
    wrong = read(here + 'results/wrong.json');
  /* for download: the messages, the answers, every change, and what the AI did on every try of the three climbs */
  const gap = read(here + 'results/gap.json'),
    /* one line for each message: how many of the three tries were right, then what it did */
    line = (r) =>
      Object.fromEntries(
        r.map((x) => [x.id, `${x.wins} of ${x.did.length}: ${[...new Set(x.did)].join(' / ') || 'nothing'}`]),
      ),
    thin = ({ p, h, sheet, ...r }) => ({ ...r, practice_tries: line(p), hidden_tries: line(h) }),
    /* and for the happiness run: the three marks out of 10, and whether each try kept to the rules */
    marks = (r) =>
      Object.fromEntries(
        [...new Set(r.map((x) => x.id))].map((id) => [
          id,
          r
            .filter((x) => x.id === id)
            .map((x) => `${x.happy}${x.ok ? '' : ' (broke a rule)'}`)
            .join(', '),
        ]),
      );
  fs.writeFileSync(
    get + 'house-rules.json',
    JSON.stringify(
      {
        about:
          'One AI teaching another a made-up plumber’s twelve house rules. How it was run: https://jdong.dev/blogs/teaching-an-ai-your-house-rules',
        front_desk: c.desk,
        teacher: c.coach,
        world: WORLD,
        tools: TOOLS.split('\n'),
        rules_nobody_wrote_down: RULES,
        messages: cases.map((m, id) => ({
          id,
          rule: m.rule,
          only_looks_like_it: m.trap,
          from: m.who,
          says: m.says,
          right_answer: m.want,
        })),
        runs: climbs.map((o) => ({
          run: o.seed,
          practice_ids: o.practice,
          hidden_ids: o.hidden,
          tries_each_round: 108,
          rounds: o.rounds.map(thin),
          finished_instructions: o.final,
        })),
        measured_again_from_scratch: after.fresh,
        written_without_seeing_mistakes: after.blind,
        made_shorter: after.shrink,
        one_line_crossed_out: after.without && { all_lines: after.full, without: after.without },
        a_situation_no_message_covered: gap && { messages: gap.asks, runs: gap.out },
        chasing_happy_customers: wrong && wrong.log.map(({ r, ...x }) => ({ ...x, marks_out_of_10: marks(r) })),
      },
      null,
      1,
    ),
  );
}
const NAME = { apart: 'separate tasks', tangled: 'one shared function' };
for (const [job, arms] of Object.entries(race))
  for (const [arm, r] of Object.entries(arms))
    console.log(
      `${NAME[job]}, ${arm === 'lead8' ? '8 and a planner' : arm + (arm === '1' ? ' agent' : ' agents')}: ${r.wall}s, US$${r.usd}, ${r.right} of ${r.of} hidden tests`,
    );
