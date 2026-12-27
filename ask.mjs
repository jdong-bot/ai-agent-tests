/* One question to one model through the Claude Code command line, with none of this machine's own settings, tools or memory loaded. */
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
/* an empty folder to stand in, so nothing nearby gets listed or read */
const nowhere = mkdtempSync(join(tmpdir(), 'lab-'));
const env = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => !/^CLAUDE(?!_CONFIG_DIR)|^ANTHROPIC/.test(k)),
);
export const run = (args, input, opt = {}) =>
  new Promise((ok, no) => {
    const p = spawn('claude', args, { env, cwd: opt.cwd || nowhere, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '',
      err = '',
      late = setTimeout(() => p.kill(), opt.timeout || 90000);
    p.stdout.on('data', (d) => {
      out += d;
      opt.line && opt.line(d.toString());
    });
    p.stderr.on('data', (d) => (err += d));
    p.on('error', no);
    p.on('close', (code) => {
      clearTimeout(late);
      ok({ code, out, err });
    });
    p.stdin.end(input);
  });
export const spent = { calls: 0, usd: 0, failed: 0 };
export async function ask({ model, system, prompt, effort = 'low', tries = 4 }) {
  for (let i = 0; i < tries; i++) {
    const r = await run(
      [
        '-p',
        '--model',
        model,
        '--effort',
        effort,
        '--system-prompt',
        system,
        '--tools',
        '',
        '--strict-mcp-config',
        '--setting-sources',
        '',
        '--no-session-persistence',
        '--output-format',
        'json',
      ],
      prompt,
      { timeout: effort === 'low' ? 60000 : 400000 },
    );
    try {
      const j = JSON.parse(r.out);
      if (!j.is_error) {
        spent.calls++;
        spent.usd += j.total_cost_usd || 0;
        return { text: j.result, usd: j.total_cost_usd, ms: j.duration_ms, used: Object.keys(j.modelUsage || {}) };
      }
      if (/limit|quota|credit/i.test(j.result || ''))
        throw Object.assign(new Error('LIMIT ' + j.result), { stop: true });
      var why = j.result;
    } catch (e) {
      if (e.stop) throw e;
      why = e.message + ' ' + r.err.slice(0, 200) + r.out.slice(0, 200);
    }
    spent.failed++;
    await new Promise((s) => setTimeout(s, 1500 * 2 ** i));
  }
  throw new Error('no answer: ' + why);
}
export async function pool(n, jobs) {
  const out = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < jobs.length) {
        const k = i++;
        out[k] = await jobs[k]();
      }
    }),
  );
  return out;
}
