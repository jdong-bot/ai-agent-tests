/* A shop, a phone and a bank, small enough to try every kind of bad luck on. Used by test.mjs here, and by the checkout you can play with on https://jdong.dev/engineering
   One order should be charged once. The five guards are the usual ways people try to make sure of it. */
export const guards = [
  { id: 'none', name: 'Nothing' },
  { id: 'look', name: 'Look before charging' },
  { id: 'same', name: 'Ignore a repeat' },
  { id: 'number', name: 'Number every order' },
  { id: 'both', name: 'Give the bank the number too' },
];
export const rand = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
/* what the shop does with one request, a step at a time, so anything can happen in between */
const plan = {
  none: ['charge', 'save', 'reply'],
  look: ['look', 'charge', 'save', 'reply'],
  same: ['claim', 'charge', 'save', 'reply'],
  number: ['claim', 'charge', 'save', 'reply'],
  both: ['claim', 'charge', 'save', 'reply'],
};
/* plays a list of events against one guard. An event that makes no sense right now is skipped, which is what lets a failing list be shortened.
   With hold it stops after the last event, so somebody can choose the next one */
export function play(guard, events, hold) {
  const book = {}, // what the shop has written down
    bank = [], // every charge
    log = [],
    want = { a: true },
    told = {},
    jobs = [],
    live = (j) => j && !j.done;
  const note = (k, o) => log.push({ k, ...o, bank: bank.length });
  const send = (order, how) => {
    jobs.push({ order, step: 0, id: jobs.length, name: guard === 'same' ? 'mia-24' : order });
    note(how, { order, job: jobs.length - 1 });
  };
  const step = (j) => {
    if (!live(j)) return false;
    const s = plan[guard][j.step++],
      e = book[j.name];
    /* the last thing it finished, for telling the story of a crash */
    j.did = s;
    if (s === 'look') {
      if (e?.paid) {
        j.step = 3;
        j.did = 'save';
        note('seen', { order: j.order, job: j.id });
      } else note('look', { order: j.order, job: j.id });
    } else if (s === 'claim') {
      if (e?.paid) {
        j.step = 3;
        j.did = 'save';
        note('seen', { order: j.order, job: j.id, other: e.order !== j.order });
      } else if (e && e.held) {
        j.done = true;
        note('busy', { order: j.order, job: j.id, other: e.order !== j.order });
      } else {
        book[j.name] = { held: true, order: j.order };
        note('claim', { order: j.order, job: j.id });
      }
    } else if (s === 'charge') {
      if (guard === 'both' && bank.some((c) => c === j.order)) note('knew', { order: j.order, job: j.id });
      else {
        bank.push(j.order);
        note('charge', { order: j.order, job: j.id, again: bank.filter((c) => c === j.order).length > 1 });
      }
    } else if (s === 'save') {
      book[j.name] = { paid: true, order: j.order };
      note('save', { order: j.order, job: j.id });
    } else {
      j.done = true;
      if (j.cut) note('lost', { order: j.order, job: j.id });
      else {
        told[j.order] = true;
        note('reply', { order: j.order, job: j.id });
      }
    }
    return true;
  };
  const crash = () => {
    jobs.forEach((j) => (j.done = true));
    /* anything half done is let go when the shop starts again, or nobody could ever finish it */
    for (const k in book) if (book[k].held) delete book[k];
  };
  const does = {
    pay: () => (!jobs.some((j) => j.order === 'a') ? (send('a', 'pay'), true) : false),
    tap: () => (jobs.some((j) => j.order === 'a') && !told.a ? (send('a', 'tap'), true) : false),
    more: () => (jobs.some((j) => j.order === 'a') && !want.b ? ((want.b = true), send('b', 'more'), true) : false),
    go: (i) => step(jobs.filter(live)[i || 0]),
    cut: () => {
      const j = jobs.find((x) => live(x) && !x.cut);
      return j ? ((j.cut = true), true) : false;
    },
    crash: () => {
      const was = jobs.filter(live).map((j) => ({ order: j.order, did: j.did }));
      return was.length ? (crash(), note('crash', { was }), true) : false;
    },
    /* the phone asks again when it's heard nothing and nobody is on it */
    retry: () => {
      const o = Object.keys(want).find(
        (x) => !told[x] && jobs.some((j) => j.order === x) && !jobs.some((j) => live(j) && j.order === x),
      );
      return o ? (send(o, 'retry'), true) : false;
    },
  };
  const used = [];
  for (const [k, i] of events) if (does[k](i)) used.push([k, i]);
  const count = (x) => bank.filter((c) => c === x).length,
    judge = () =>
      Object.keys(want)
        .map((o) => (count(o) > 1 ? 'twice' : count(o) < 1 ? 'missed' : null))
        .sort((a, b) => (a === 'twice' ? -1 : 1))
        .find(Boolean) || null;
  if (hold) {
    const some = (o) => jobs.some((j) => j.order === o);
    return {
      log,
      bank,
      wrong: judge(),
      live: jobs.filter(live).length,
      idle: some('a') && !jobs.some(live) && Object.keys(want).every((o) => told[o]),
      can: {
        tap: some('a') && !told.a,
        more: some('a') && !want.b,
        cut: jobs.some((j) => live(j) && !j.cut),
        crash: jobs.some(live),
      },
    };
  }
  /* then the bad luck stops. The phone keeps trying until it hears back */
  if (!jobs.length) does.pay();
  for (let turn = 0; turn < 12; turn++) {
    let j;
    while ((j = jobs.find(live))) step(j);
    const o = Object.keys(want).find((x) => !told[x]);
    if (!o) break;
    send(o, 'retry');
  }
  return { wrong: judge(), log, bank, want: Object.keys(want).length, used };
}
/* one random run of bad luck */
export function luck(seed) {
  const r = rand(seed),
    ev = [['pay', 0]],
    n = 3 + Math.floor(r() * 10);
  for (let i = 0; i < n; i++) {
    const x = r();
    ev.push(
      x < 0.6
        ? ['go', Math.floor(r() * 3)]
        : x < 0.74
          ? ['tap', 0]
          : x < 0.82
            ? ['more', 0]
            : x < 0.92
              ? ['cut', 0]
              : ['crash', 0],
    );
  }
  return ev;
}
/* take events out one at a time for as long as it still goes wrong. It finds a smaller list, which isn't always the smallest there is */
export function shorten(guard, events) {
  let ev = play(guard, events).used;
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < ev.length; i++) {
      const next = ev.filter((_, k) => k !== i),
        r = play(guard, next);
      if (r.wrong) {
        ev = r.used;
        again = true;
        break;
      }
    }
  }
  return ev;
}
