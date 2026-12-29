// The Threads engine. Once a month every story that is due has its next turn: if the player is in it, the turn is a letter
// with choices; if not, the people in it choose among what they would do, the way they do everywhere else, and what
// they did is written into the story's log, where the player can read it. New stories begin from what is already true
// between people: a grudge, a brother, a vacant chair, a man who owes another.
import { evMonth, raise, registerSpecs, type EventSpec } from '../events';
import { allowWait, personKeys } from '../directors/window';
import { houseMembers, hoursLeft, isAlive, isJailed, noHours, spendHours, type Ctx } from '../world';
import { members } from '../outfits';
import type { DecisionOption, Thread, World } from '../types';
import { ARCS, close, live, me, say, threadsOf, type Beat } from './kit';
import './ladder';
import './place';
import './rivalry';
import './skirmish';
import './bond';
import './vendetta';
import './plan';
import './courting';
import './file';
import './squad';
import './blue';

const MAX_LIVE = 44;

let wired = false;
/** Registers the letter every turn of a story arrives as. Called once, at startup (see wire.ts). */
export function wireThreads() {
  if (wired) return;
  wired = true;
  registerSpecs({ thread_beat: SPEC });
  allowWait('thread_beat', 40);
  personKeys('a', 'b', 'who');
}

const beatFor = (c: Ctx, x: Record<string, number | string>): { t: Thread; b: Beat } | undefined => {
  const t = threadsOf(c.w).find((y) => y.id === Number(x.th) && !y.done);
  if (!t || t.stage !== x.st) return undefined;
  const b = ARCS[t.kind]?.beat(c, t);
  return b ? { t, b } : undefined;
};
const optsOf = (b: Beat): DecisionOption[] => b.opts.map((o) => ({ key: o.key, label: o.label, hint: o.hint, req: o.req, off: o.off, facts: o.facts }));

const SPEC: EventSpec = {
  gate: false,   // a turn of a story is waited on: it is always delivered
  urgent: (x) => !!x.rung,   // and the oath and the race for a chair are never held for a quiet morning
  title: (c, x) => beatFor(c, x)?.b.title ?? 'An old matter',
  text: (c, x) => { const f = beatFor(c, x); return f ? `${evMonth(c)}. ${f.b.text}` : `${evMonth(c)}. It had been settled before the letter was opened.`; },
  options: (c, x) => { const f = beatFor(c, x); return f ? optsOf(f.b) : [{ key: 'ok', label: 'Leave it' }]; },
  auto: (c, x) => {
    const f = beatFor(c, x);
    const open = f?.b.opts.filter((o) => !o.off) ?? [];
    if (!open.length) return 'ok';
    return open.reduce((m, o) => ((o.w ?? 1) > (m.w ?? 1) ? o : m)).key;
  },
  resolve: (c, x, k) => {
    const f = beatFor(c, x);
    if (!f) return 'It got settled without you, and nobody thought to mention it.';
    const o = f.b.opts.find((y) => y.key === k && !y.off);
    if (!o) return undefined;
    c.w.metrics.threadScenes = (c.w.metrics.threadScenes ?? 0) + 1;
    const out = o.run(c);
    if (typeof out === 'string' && out) say(c, f.t, out);
    return out;
  },
};

/** True when this story has a letter on the desk, or one the Director is keeping for a quiet morning. */
function waiting(w: World, t: Thread): boolean {
  return w.pending.some((d) => d.kind === 'thread_beat' && d.ctx.th === t.id) || !!w.director?.held.some((h) => h.kind === 'thread_beat' && h.ctx.th === t.id);
}

/** The people the player would hear about: his house, his outfit's full men, and anyone he has strong feelings with. */
export function circleOf(c: Ctx): Set<number> {
  const { w } = c;
  const out = new Set<number>();
  const p = me(c);
  if (!p) return out;
  out.add(p.id);
  for (const q of houseMembers(w, p.houseId)) out.add(q.id);
  const sp = w.people[p.spouse ?? -1];
  if (sp) for (const q of houseMembers(w, sp.houseId)) out.add(q.id);
  if (p.outfitId !== null && w.outfits[p.outfitId]) for (const q of members(w, w.outfits[p.outfitId])) if (q.tier === 'full') out.add(q.id);
  return out;
}

/** Monthly: stories that are due have their turn; then new ones begin. The time it takes is counted, so that the cost of the layer can be read. */
export function threadsMonthly(c: Ctx) {
  const t0 = performance.now();
  try { threadsPass(c); } finally { c.w.metrics.threadMs = (c.w.metrics.threadMs ?? 0) + (performance.now() - t0); }
}

/** The oath and the race are what the player waits on, so a stale state (an old save, a letter lost from the Director) is put right here:
 *  a turn dated further off than any stage lasts is brought to today, and a letter the Director has kept for a month is let go. */
function repair(w: World, t: Thread) {
  // (the wait for the date is the one stage that is meant to be long: without the exception it wrote the same letter every few weeks)
  if (t.next > w.day + (t.stage === 'wait' ? 245 : 60)) t.next = w.day;
  const held = w.director?.held;
  if (held) { const i = held.findIndex((h) => h.kind === 'thread_beat' && h.ctx.th === t.id && w.day - h.day > 30); if (i >= 0) held.splice(i, 1); }
}

/** Weekly: only the oath and the race for a chair, so that their stages are not rounded up to the monthly turn. */
export function threadsWeekly(c: Ctx) {
  if (!live(c.w).some((t) => t.kind === 'race' || t.kind === 'oath')) return;
  threadsPass(c, true);
}

function threadsPass(c: Ctx, ladderOnly = false) {
  const { w, rng } = c;
  const all = ladderOnly ? threadsOf(w).filter((t) => t.kind === 'race' || t.kind === 'oath') : threadsOf(w);
  const pl = me(c);
  let asked = 0;
  // the one that has waited longest goes first, so that no story starves behind another
  // the ladder (the oath and the race for a chair) goes before the rest: the player is waiting on it, and it must not starve behind quarrels
  const rung = (t: Thread) => t.kind === 'race' || t.kind === 'oath';
  for (const t of all.slice().sort((x, y) => Number(rung(y)) - Number(rung(x)) || x.next - y.next)) {
    if (t.done) continue;
    const arc = ARCS[t.kind];
    if (!arc) { close(c, t, 'lost'); continue; }
    const reason = arc.over?.(c, t);
    if (reason) { close(c, t, reason); continue; }
    if (w.day - t.since > 6 * 365) { close(c, t, 'faded', 'It has been years. Nobody brings it up now, except the old women.'); continue; }
    if (rung(t)) repair(w, t);
    if (t.next > w.day || waiting(w, t)) continue;
    const b = arc.beat(c, t);
    if (!b) { t.next = w.day + 30; continue; }
    w.metrics.threadBeats = (w.metrics.threadBeats ?? 0) + 1;
    if (b.me && pl && isAlive(pl) && !isJailed(w, pl)) {
      // a letter a month from the stories, two when one of them is burning; the rest wait their turn
      if ((asked >= 1 && t.heat < 60 && !rung(t)) || asked >= 2 || (w.pending.length >= 3 && !rung(t)) || w.pending.length >= 5) { t.next = w.day + rng.int(8, 20); continue; }
      asked++;
      t.next = w.day + 40;   // if the letter is answered, the story sets its own next day
      raise(c, 'thread_beat', { th: t.id, st: t.stage, a: t.a, b: t.b ?? -1, who: t.c ?? -1, art: b.art, stamp: b.stamp, ...(rung(t) ? { rung: 1 } : {}) });
      continue;
    }
    if (b.me) { t.next = w.day + 20; continue; }   // the player is away or inside: it waits for him
    const open = b.opts.filter((o) => !o.off);
    if (!open.length) { t.next = w.day + 30; continue; }
    const pick = rng.weighted(open, (o) => o.w ?? 1) ?? open[0];
    const out = pick.run(c);
    if (typeof out === 'string' && out) say(c, t, out);
  }
  if (ladderOnly) return;
  // new stories begin from what is already true between people
  if (live(w).length < MAX_LIVE) {
    const circle = circleOf(c);
    for (const arc of Object.values(ARCS)) if (arc?.seed && live(w, arc.kind).length < (arc.cap ?? 8)) arc.seed(c, circle);
  }
  // the closed ones are kept a while for the page, then dropped
  if (all.length > 160) w.threads = all.filter((t) => !t.done || w.day - t.done < 3 * 365);
}

/** What the player does about a story from the Threads page. */
export function performThreadAct(c: Ctx, id: number, key: string): string {
  const { w } = c;
  const t = threadsOf(w).find((x) => x.id === id);
  const arc = t && ARCS[t.kind];
  if (!t || !arc || t.done) return 'That is over and done with.';
  const a = arc.acts?.(c, t).find((x) => x.key === key);
  if (!a) return 'There is nothing to be done about that now. Go home.';
  if (a.off) return a.req ?? 'Not now.';
  const h = a.hours ?? 2;
  if (hoursLeft(w) < h) return noHours(h);
  const out = a.run(c);
  spendHours(w, h);
  if (out) say(c, t, out);
  return out;
}

/** The player calls off a scheme of his own. */
export function callOffScheme(c: Ctx, id: number): string {
  const s = c.w.schemes.find((x) => x.id === id && !x.done && x.owner === c.w.player.charId);
  if (!s) return 'There was nothing to call off.';
  s.done = true;
  return 'You told them it was finished. Whatever got said stays where it was said, and the men go back to their coffee and their own business.';
}

export { live, threadsOf };
