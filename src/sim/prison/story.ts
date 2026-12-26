// The drivers for storylines and days: what begins, what is answered for him when he does not answer, and what the
// block does on an ordinary day. The content is in data/threads.ts and data/events.ts.
import type { Person, PrisonState, ThreadRun } from '../types';
import { catchOut, tell } from './danger';
import { EVENTS, THREADS, registerMove, threadDef, type Branch, type Mv, type ThreadOpt } from './kit';
import { apply, mvOf } from './play';
import { meOf } from './state';
import { earnJuice } from './juice';
import type { Ctx } from '../world';

const MAX = 2;
void earnJuice; void catchOut;

const whoOf = (m: Mv, r: ThreadRun) => (r.who !== undefined ? m.w.people[r.who] : undefined);

/** Carry out a branch of a storyline and move it on. */
export function finish(m: Mv, r: ThreadRun, opt: ThreadOpt, won: boolean) {
  const def = threadDef(r.key)!;
  const who = whoOf(m, r);
  const my = meOf(m.me.inside!);
  const bs: Branch[] = won ? opt.win(m, who) : opt.lose?.(m, who) ?? opt.win(m, who);
  const b = m.c.rng.weighted(bs, (x) => x.w);
  if (b) { apply(m, b.fx); tell(m.me, b.text); }
  if (opt.next !== undefined && won && def.stages[opt.next]) {
    r.stage = opt.next; r.due = m.w.day + def.stages[opt.next].days;
    tell(m.me, def.stages[opt.next].text(m, who));
    my.card = m.w.day;
  } else my.threads = (my.threads ?? []).filter((t) => t !== r);
  return b?.text ?? '';
}

/** Begin a storyline, answer the ones that have run out of time. */
export function storyDaily(c: Ctx, ps: PrisonState, me: Person) {
  const { w, rng } = c;
  const my = meOf(me.inside!);
  if (my.hole && my.hole > w.day) return;
  const m = mvOf(c);
  if (!m) return;
  for (const r of (my.threads ?? []).slice()) {
    if (r.due > w.day) continue;
    const def = threadDef(r.key);
    const st = def?.stages[r.stage];
    const opt = st?.opts.find((o) => o.key === st.auto);
    if (!def || !st || !opt) { my.threads = (my.threads ?? []).filter((t) => t !== r); continue; }
    finish(m, r, opt, true);
  }
  if ((my.threads?.length ?? 0) >= MAX) return;
  for (const def of THREADS) {
    if (w.day - (my.told?.[def.key] ?? -999) < 240 || !rng.chance(def.rate)) continue;
    const mv = mvOf(c);
    if (!mv) return;
    const b = def.begin(mv);
    if (!b) continue;
    const r: ThreadRun = { key: def.key, who: b.who, stage: 0, due: w.day + def.stages[0].days, since: w.day, note: b.note };
    (my.threads ??= []).push(r);
    (my.told ??= {})[def.key] = w.day;
    tell(me, def.stages[0].text(mv, whoOf(mv, r)));
    my.card = w.day;
    return;
  }
}

/** A day on the block. */
export function eventDaily(c: Ctx, ps: PrisonState, me: Person) {
  const { w, rng } = c;
  const my = meOf(me.inside!);
  if (my.hole && my.hole > w.day) return;
  if (!rng.chance(0.22)) return;
  const m = mvOf(c);
  if (!m) return;
  const ev = rng.weighted(EVENTS, (e) => e.weight(m));
  if (!ev) return;
  const line = ev.run(m);
  if (line) tell(me, line);
}

// ---------------------------------------------------------------- answering a storyline

/** The target for option j of run i, as one number. */
export const cardTarget = (i: number, j: number) => (i + 1) * 100 + j + 1;

registerMove({
  key: 'thread_pick', group: 'self', hours: 1, art: 'bars',
  offers: (m) => (meOf(m.me.inside!).threads ?? []).flatMap((r, i) => {
    const def = threadDef(r.key); const st = def?.stages[r.stage]; const who = whoOf(m, r);
    if (!def || !st) return [];
    return st.opts.filter((o) => o.key !== st.auto || true).map((o, j) => { const no = o.needs?.(m, who); return { target: cardTarget(i, j), label: o.label, hint: o.hint, hard: o.hard, enabled: !no, reason: no ?? '' }; });
  }),
  odds: (m, t) => { const { r, o } = pick(m, t!); return o?.odds ? o.odds(m, whoOf(m, r!)) : 1; },
  win: (m, t) => { const { r, o } = pick(m, t!); const run = (x: Mv) => { finish(x, r!, o!, true); }; return [{ w: 1, text: '', fx: [{ k: 'do', run }] }]; },
  lose: (m, t) => { const { r, o } = pick(m, t!); const run = (x: Mv) => { finish(x, r!, o!, false); }; return [{ w: 1, text: '', fx: [{ k: 'do', run }] }]; },
});

function pick(m: Mv, t: number) {
  const i = Math.floor(t / 100) - 1, j = (t % 100) - 1;
  const r = meOf(m.me.inside!).threads?.[i];
  const o = r ? threadDef(r.key)?.stages[r.stage].opts[j] : undefined;
  return { r, o };
}
