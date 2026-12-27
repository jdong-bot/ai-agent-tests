/* Marks a finished folder with tests the agents never saw. node swarm/judge.mjs <folder> <job> [eg] */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual as same } from 'node:util';
import * as jobs from './jobs.mjs';
const [dir, name, which] = process.argv.slice(2),
  job = jobs[name];
const load = async (f) => {
  try {
    return await import(pathToFileURL(path.join(dir, f)).href);
  } catch (e) {
    return { broken: e.message };
  }
};
const out = { tickets: [], both: [] };
const go = async (f) => {
  try {
    return await f();
  } catch (e) {
    return { threw: e.message };
  }
};
if (name === 'tangled') {
  const m = await load(job.mod);
  const one = async (a) => {
    const want = job.want(a),
      got = await go(() => m.till(...structuredClone(a)));
    const ok = want.error
      ? got?.threw === want.error
      : same(got, want.ok) || (got && !got.threw && same({ lines: got.lines, total: got.total }, want.ok));
    return which === 'eg' ? { ok: !!ok, got, want: want.error ? { threw: want.error } : want.ok } : !!ok;
  };
  for (const t of job.tickets)
    out.tickets.push(which === 'eg' ? [await one(t.eg)] : await Promise.all(t.tests.map(one)));
  if (which !== 'eg') out.both = await Promise.all(job.both.map(one));
} else
  for (const t of job.tickets) {
    const m = await load(t.file);
    const one = async ([a, want]) => {
      const got = await go(() => (m[t.fn] || m.default)(...structuredClone(a)));
      return which === 'eg' ? { ok: same(got, want), got, want } : same(got, want);
    };
    out.tickets.push(which === 'eg' ? [await one(t.eg)] : await Promise.all(t.tests.map(one)));
  }
console.log(JSON.stringify(out));
process.exit(0);
