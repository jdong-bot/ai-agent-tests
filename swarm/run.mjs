/* One job, some number of agents, start to finish: share the tickets out, work in separate copies, merge, check, fix once, then mark it.
   node swarm/run.mjs <apart|tangled> <arm> <repeat> <work folder> <out folder> ; an arm is a number of agents, or lead8 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { run } from '../ask.mjs';
import * as jobs from './jobs.mjs';
const here = path.dirname(new URL(import.meta.url).pathname);
const [name, arm, rep, work, outdir] = process.argv.slice(2),
  job = jobs[name];
const N = +arm.replace(/\D/g, ''),
  lead = arm.startsWith('lead');
const MODEL = process.env.MODEL || 'claude-haiku-5-5',
  EFFORT = 'medium';
const root = path.join(work, `${name}-${arm}-${rep}`),
  main = path.join(root, 'main');
fs.rmSync(root, { recursive: true, force: true });
fs.mkdirSync(main, { recursive: true });
const git = (dir, ...a) =>
  execFileSync(
    'git',
    [
      '-c',
      'user.name=lab',
      '-c',
      'user.email=lab@example.invalid',
      '-c',
      'commit.gpgsign=false',
      '-c',
      'core.hooksPath=/dev/null',
      '-c',
      'merge.conflictStyle=diff3',
      ...a,
    ],
    { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
const show = (v) => JSON.stringify(v);
const egText = (t) => {
  if (name === 'apart') return `${t.fn}(${t.eg[0].map(show).join(', ')}) gives ${show(t.eg[1])}`;
  const w = job.want(t.eg);
  return `till(${t.eg.map(show).join(', ')}) ${w.error ? `throws "${w.error}"` : 'gives ' + show(w.ok)}`;
};
const ticketText = (t, i) =>
  `Ticket ${i + 1}: ${t.title}\nFile: ${t.file}${t.fn ? `, exports ${t.fn}` : ''}\n${t.spec}\nExample${name === 'tangled' ? ' (once every ticket is done)' : ''}: ${egText(t)}`;
/* the example checks an agent can run. node check.mjs 3 4 runs tickets 3 and 4 only */
const checks = job.tickets.map((t) =>
  name === 'apart'
    ? { f: t.file, fn: t.fn, a: t.eg[0], want: t.eg[1] }
    : {
        f: job.mod,
        fn: 'till',
        a: t.eg,
        ...(job.want(t.eg).error ? { err: job.want(t.eg).error } : { want: job.want(t.eg).ok }),
      },
);
for (const [f, t] of Object.entries(job.start)) fs.writeFileSync(path.join(main, f), t);
fs.writeFileSync(
  path.join(main, 'TICKETS.md'),
  `# The job\n\n${job.about}\n\n${job.tickets.map(ticketText).join('\n\n')}\n`,
);
fs.writeFileSync(
  path.join(main, 'check.mjs'),
  `/* node check.mjs runs every example. node check.mjs 3 4 runs tickets 3 and 4 */
import { isDeepStrictEqual as same } from 'node:util';
const all = ${JSON.stringify(checks)};
const only = process.argv.slice(2).map(Number);
let bad = 0;
for (const [i, c] of all.entries()) {
  if (only.length && !only.includes(i + 1)) continue;
  let got, ok;
  try { got = (await import('./' + c.f))[c.fn](...structuredClone(c.a)); ok = 'want' in c && same(got, c.want); } catch (e) { got = 'threw: ' + e.message; ok = e.message === c.err; }
  if (!ok) { bad++; console.log('Ticket ' + (i + 1) + ' FAILED for ' + JSON.stringify(c.a) + '\\n  wanted ' + JSON.stringify(c.want ?? 'throws ' + c.err) + '\\n  got    ' + JSON.stringify(got)); }
}
console.log(bad ? bad + ' failed' : 'All passed');
`,
);
fs.writeFileSync(path.join(main, 'package.json'), '{"type":"module","private":true}\n');
git(main, 'init', '-q', '-b', 'main');
git(main, 'add', '-A');
git(main, 'commit', '-qm', 'start');
const t0 = Date.now(),
  now = () => Date.now() - t0;
const agents = [];
/* one agent session, with what it did and when */
async function agent(role, dir, prompt, more = {}) {
  const a = { role, ...more, from: now(), to: 0, does: [], usd: 0, turns: 0 };
  agents.push(a);
  let buf = '';
  const line = (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const s = buf.slice(0, i);
      buf = buf.slice(i + 1);
      let j;
      try {
        j = JSON.parse(s);
      } catch {
        continue;
      }
      if (j.type === 'assistant')
        for (const c of j.message.content || [])
          if (c.type === 'tool_use')
            a.does.push([
              now(),
              c.name,
              c.input.file_path
                ? path.basename(c.input.file_path)
                : (c.input.command || c.input.pattern || '').replaceAll(root, '.').slice(0, 60),
            ]);
          else if (c.type === 'text' && c.text.trim()) a.does.push([now(), 'say', c.text.trim().slice(0, 160)]);
      if (j.type === 'result') {
        a.usd = j.total_cost_usd || 0;
        a.turns = j.num_turns;
        a.err = j.is_error ? String(j.result).slice(0, 200) : undefined;
        const u = j.usage || {};
        a.tokens = {
          read: (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0),
          wrote: u.output_tokens || 0,
        };
      }
    }
  };
  await run(
    [
      '-p',
      '--model',
      MODEL,
      '--effort',
      EFFORT,
      '--system-prompt',
      `You are a software engineer working in the folder ${dir}. Use absolute paths. Do the work, check it, and stop. Finish with one short sentence.`,
      '--tools',
      'Read,Write,Edit,Bash',
      '--allowedTools',
      'Bash(node check.mjs),Bash(node check.mjs *)',
      '--permission-mode',
      'acceptEdits',
      '--strict-mcp-config',
      '--setting-sources',
      '',
      '--no-session-persistence',
      '--output-format',
      'stream-json',
      '--verbose',
      '--max-budget-usd',
      '1',
    ],
    prompt,
    { cwd: dir, timeout: 900000, line },
  );
  a.to = now();
  if (a.err && /limit|quota|credit/i.test(a.err)) {
    console.error('LIMIT', a.err);
    process.exit(3);
  }
  return a;
}
const list = (own) => own.map((i) => ticketText(job.tickets[i], i)).join('\n\n');
const nums = (own) => own.map((i) => i + 1).join(' ');
if (lead) {
  await agent(
    'lead',
    main,
    `${job.about}\n\nThe whole job is sixteen tickets, in TICKETS.md. After you, eight engineers will take two tickets each and work at the same time in separate copies, and then their work gets merged with git. Read the tickets, then set the code up so that they will not trip over each other: decide the structure, put each ticket's work in its own file with a clear stub and a short comment saying what goes in and what comes out, and wire it all together. till(order) must still be exported from till.mjs. Do not do the tickets themselves. Each stub must leave the order unchanged so the code still runs. Write how it fits together, and which file belongs to which ticket, at the top of PLAN.md.`,
  );
  git(main, 'add', '-A');
  git(main, 'commit', '-qm', 'lead', '--allow-empty');
}
let queue = Promise.resolve(),
  clashes = 0;
const each = job.tickets.length / N;
await Promise.all(
  Array.from({ length: N }, async (_, k) => {
    const own = Array.from({ length: each }, (_, i) => k * each + i);
    const dir = N === 1 ? main : path.join(root, 'a' + (k + 1));
    if (N > 1) git(main, 'worktree', 'add', '-q', '-b', 'a' + (k + 1), dir);
    await agent(
      'worker',
      dir,
      `${job.about}\n\n${N === 1 ? 'Do all sixteen tickets.' : `The whole job is sixteen tickets, in TICKETS.md. ${N} engineers are working on it at the same time, each in their own copy, and the copies get merged with git afterwards. Do only your own tickets: ${nums(own)}. The others are being done by someone else, so keep your change small and easy to merge.${lead ? ' Read PLAN.md first: it says which file is yours.' : ''}${name === 'tangled' ? ' An example may still fail in your copy if it needs someone else’s ticket.' : ''}`}\n\nRun "node check.mjs ${N === 1 ? '' : nums(own)}" to run the examples.\n\n${list(own)}`,
      { k, own },
    );
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'agent ' + (k + 1), '--allow-empty');
    if (N > 1)
      await (queue = queue.then(async () => {
        try {
          git(main, 'merge', '-q', '--no-edit', 'a' + (k + 1));
        } catch {
          clashes++;
          const files = git(main, 'diff', '--name-only', '--diff-filter=U').trim().split('\n');
          await agent(
            'merger',
            main,
            `Two engineers changed the same code and git could not merge it. The files with conflict markers are: ${files.join(', ')}. Put them together so that every finished ticket from both sides still works, and take out all the markers. The full list of tickets is in TICKETS.md. Tickets that nobody has merged yet may still fail, so do not do those. Run "node check.mjs" to see where things stand.\n\nThe change being merged in does tickets ${nums(own)}:\n\n${list(own)}`,
            { k },
          );
          git(main, 'add', '-A');
          git(main, 'commit', '-qm', 'merge ' + (k + 1), '--allow-empty');
        }
      }));
  }),
);
const judge = (eg) => {
  try {
    return JSON.parse(
      execFileSync(
        'node',
        [
          '--permission',
          `--allow-fs-read=${here}`,
          `--allow-fs-read=${root}`,
          `--allow-fs-read=${fs.realpathSync(root)}`,
          path.join(here, 'judge.mjs'),
          fs.realpathSync(main),
          name,
          ...(eg ? ['eg'] : []),
        ],
        { encoding: 'utf8', timeout: 20000, maxBuffer: 1e8 },
      ),
    );
  } catch (e) {
    return {
      broke: String(e.stderr || e.message).slice(0, 400),
      tickets: job.tickets.map(() => (eg ? [{ ok: false }] : [false, false, false])),
      both: [],
    };
  }
};
const before = judge(false),
  firstBad = judge(true).tickets.filter((t) => !t[0].ok).length;
if (firstBad) {
  await agent(
    'fixer',
    main,
    `The sixteen tickets in TICKETS.md have been done and merged, but some examples still fail. Find out why and fix it without breaking the others. Run "node check.mjs" to see them.`,
  );
  git(main, 'add', '-A');
  git(main, 'commit', '-qm', 'fix', '--allow-empty');
}
const wall = now(),
  after = judge(false),
  egBad = judge(true).tickets.filter((t) => !t[0].ok).length;
const flat = (j) => [...j.tickets.flat(), ...(j.both || [])];
const res = {
  job: name,
  arm,
  n: N,
  rep: +rep,
  model: MODEL,
  effort: EFFORT,
  wall,
  usd: agents.reduce((a, x) => a + x.usd, 0),
  read: agents.reduce((a, x) => a + (x.tokens?.read || 0), 0),
  wrote: agents.reduce((a, x) => a + (x.tokens?.wrote || 0), 0),
  clashes,
  firstBad,
  egBad,
  passed: flat(after).filter(Boolean).length,
  of: job.tickets.reduce((a, t) => a + (name === 'apart' ? 3 : t.tests.length), 0) + (job.both?.length || 0),
  passedBefore: flat(before).filter(Boolean).length,
  marks: after,
  agents,
};
fs.writeFileSync(path.join(outdir, `${name}-${arm}-${rep}.json`), JSON.stringify(res, null, 1));
console.log(
  `${name} ${arm} #${rep}: ${(wall / 1000).toFixed(0)}s $${res.usd.toFixed(3)} read ${res.read} wrote ${res.wrote} clashes ${clashes} examples failing ${firstBad}→${egBad} hidden ${res.passedBefore}→${res.passed}/${res.of}`,
);
