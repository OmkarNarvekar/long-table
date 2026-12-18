// Juice is standing inside, and it is not a score that only goes up. It is earned only by an act with a stake in it,
// pays less each time the same kind of act is done within a season, pays almost nothing to a man who is already
// somebody, fades unless it is kept up, and is spent on the things that make it worth having.
import type { Person, World } from '../types';
import { meOf } from './state';

const SEASON = 45;                      // days for the memory of an act to halve

/** How many times a kind of act has been done lately, with older ones counting for less. */
export function recent(w: World, p: Person, act: string): number {
  const rec = p.inside?.me?.log[act];
  return rec ? rec.n * Math.pow(0.5, (w.day - rec.d) / SEASON) : 0;
}

/** Juice a man would earn for an act worth `base` at best. A pure function, so a screen can show it. */
export function worth(w: World, p: Person, act: string, base: number): number {
  const ins = p.inside;
  if (!ins || base <= 0) return 0;
  const room = Math.max(0, 1 - ins.juice / 105);       // harder to climb the higher you are
  return base * room / (1 + recent(w, p, act) * 1.3);
}

/** Earn it. Returns what was actually gained. */
export function earnJuice(w: World, p: Person, act: string, base: number): number {
  const ins = p.inside;
  if (!ins) return 0;
  const gain = worth(w, p, act, base);
  const me = meOf(ins);
  me.log[act] = { n: recent(w, p, act) + 1, d: w.day };
  ins.juice = Math.min(100, ins.juice + gain);
  return gain;
}

export function loseJuice(p: Person, n: number) {
  if (p.inside) p.inside.juice = Math.max(0, p.inside.juice - n);
}

/** What a man spends. Returns false and spends nothing if he has not got it. */
export function spendJuice(p: Person, n: number): boolean {
  if (!p.inside || p.inside.juice < n) return false;
  p.inside.juice -= n;
  return true;
}

/** The monthly fade. A man who has won something in the last month keeps what he has; the rest drifts down. */
export function fadeJuice(w: World, p: Person) {
  const ins = p.inside;
  if (!ins) return;
  const me = meOf(ins);
  const lately = Object.values(me.log).some((r) => w.day - r.d < 30);
  if (!lately) ins.juice = Math.max(0, ins.juice - (0.6 + ins.juice * 0.02));
  me.fear = Math.max(0, me.fear - 1.5);
}

/** A word for a number. */
export function juiceWord(j: number): string {
  return j >= 85 ? 'a name the whole prison knows' : j >= 65 ? 'a man the yard steps around' : j >= 45 ? 'somebody' : j >= 25 ? 'known' : j >= 10 ? 'a face' : 'nobody yet';
}
