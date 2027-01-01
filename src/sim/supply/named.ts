// The names that people have for a supply line. A line can have several at once: the trades of each have only to be in it, one after another.
// The longest gives it its name and its bonus, and the others add half of theirs. Every name keeps its own months, which outlive the line:
// they go up while something by that name works, and down by one a month while nothing does.
import { FAMOUS, NAME_INSIDE, NAME_LEVELS, NAME_MOVES, NAME_WORTH, type Fame, type Perk } from '../data/named';
import { LONGEST } from '../data/links';
import { RACKETS } from '../data/rackets';
import { addHeat as eyesOn } from '../law';
import { peopleOf } from '../lists';
import { usualGross } from '../street';
import { liveIn } from '../calendar';
import type { Person, RacketKind, Venue, World } from '../types';
import { noHours, spendHours, type Ctx } from '../world';
import { cap, linesOf, nearby, place, say, shut } from './line';
import type { NameBook, SupplyLine } from './types';

const me = (w: World): Person => w.people[w.player.charId];
const lim = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const $ = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const round = (n: number) => (Math.abs(n) >= 1000 ? Math.round(n / 50) * 50 : Math.round(n / 10) * 10);

/** Every name that it has, the longest first. With `all`, a place that is shut today counts as if it were open. */
export function namesOn(w: World, l: SupplyLine, all = false): Fame[] {
  if (l.v.length < 3) return [];
  const rs = l.v.map((id) => { const v = place(w, id); return !all && shut(w, v) ? undefined : v?.racket; });
  return FAMOUS.filter((f) => rs.some((_, i) => f.trades.every((t, k) => rs[i + k] === t))).sort((a, b) => b.trades.length - a.trades.length);
}
export const fameOf = (w: World, l: SupplyLine): Fame | undefined => namesOn(w, l)[0];
export const bookOf = (w: World, key: string): NameBook | undefined => w.player.names?.[key];
export const levelAt = (m: number): number => NAME_LEVELS.reduce((n, x, i) => (m >= x.at ? i : n), 0);
export const levelOf = (w: World, f: Fame): number => levelAt(bookOf(w, f.key)?.m ?? 0);
/** What one name is worth to every place on the line, by its length and how well it is known. */
export const nameWorth = (w: World, f: Fame): number => NAME_WORTH[f.trades.length] * NAME_LEVELS[levelOf(w, f)].by;
/** What all of them are worth between them. */
export function namesWorth(w: World, fs: Fame[]): number {
  const inside = fs.some((f) => f.perk.full) ? 1 : NAME_INSIDE;
  return fs.reduce((n, f, i) => n + nameWorth(w, f) * (i ? inside : 1), 0);
}
/** The best that any name on the line has of something, or what there is without one. */
export function perk<K extends keyof Perk>(fs: Fame[], k: K): Perk[K] | undefined { return fs.find((f) => f.perk[k] !== undefined)?.perk[k]; }

// ---------------------------------------------------------------- what it could become

/** Trades that would have to be put before it and after it for it to have another name. */
export interface Grows { f: Fame; before: RacketKind[]; after: RacketKind[] }
export function growsInto(w: World, l: SupplyLine, year: number): Grows[] {
  const rs = l.v.map((id) => place(w, id)?.racket), has = new Set(namesOn(w, l, true)), out: Grows[] = [];
  for (const f of FAMOUS) {
    if (has.has(f) || !inYears(f, year)) continue;
    let best: Grows | undefined;
    for (let at = 1 - f.trades.length; at < rs.length; at++) {
      const before = f.trades.slice(0, Math.max(0, -at)), after = f.trades.slice(Math.max(0, rs.length - at)), over = f.trades.length - before.length - after.length;
      if (over < 2 || rs.length + before.length + after.length > LONGEST) continue;
      if (!f.trades.every((t, k) => { const r = rs[at + k]; return at + k < 0 || at + k >= rs.length || r === t; })) continue;
      if (!best || before.length + after.length < best.before.length + best.after.length) best = { f, before, after };
    }
    if (best) out.push(best);
  }
  return out.sort((a, b) => a.before.length + a.after.length - b.before.length - b.after.length || b.f.trades.length - a.f.trades.length).slice(0, 3);
}
export const yearsOf = (f: Fame): { from: number; to: number } => ({ from: Math.max(...f.trades.map((t) => RACKETS[t].from)), to: Math.min(...f.trades.map((t) => RACKETS[t].to)) });
export const inYears = (f: Fame, year: number): boolean => { const y = yearsOf(f); return year >= y.from && liveIn(y.to, year); };

// ---------------------------------------------------------------- its name, as the months go by

/** So many months better known, or less. */
export function known(w: World, key: string, by: number) { const b = bookOf(w, key); if (!b) return; b.m = lim(b.m + by, 0, NAME_MOVES.most); b.best = Math.max(b.best, levelAt(b.m)); }
/** The police have been in. */
export function shaken(w: World, l: SupplyLine) { const fs = namesOn(w, l, true); if (!perk(fs, 'holds')) for (const f of fs) known(w, f.key, -NAME_MOVES.raid); }

export function namesMonthly(c: Ctx) {
  const { w } = c, pl = me(w), ls = linesOf(w), seen = new Map<string, { f: Fame; l: SupplyLine }>(), held = new Set<string>();
  for (const l of ls) {
    const all = namesOn(w, l, true); if (perk(all, 'holds')) for (const f of all) held.add(f.key);
    if (l.j.every((x) => x.run > 1)) for (const f of namesOn(w, l)) if (!seen.has(f.key)) seen.set(f.key, { f, l });
  }
  const names = (w.player.names ??= {});
  for (const { f, l } of seen.values()) {
    const b = names[f.key];
    if (!b) { const m = Math.min(NAME_MOVES.most, ...l.j.map((x) => x.run)); names[f.key] = { m, best: levelAt(m), since: w.day }; if (l.famed !== f.key) say(w, `People have a name for how you do things: ${f.label}. ${f.desc}`); l.famed = undefined; continue; }
    const was = levelAt(b.m); known(w, f.key, 1);
    if (levelAt(b.m) > was) say(w, levelAt(b.m) > 1 ? `They tell stories about ${f.label} in places that you've never been to. In some of them you are seven feet tall.` : `Everybody has heard of ${f.label} now. It has a move of its own that it can make.`, [], 3);
  }
  for (const k of Object.keys(names)) if (!seen.has(k) && !held.has(k)) known(w, k, -1);
  for (const l of ls) for (const f of namesOn(w, l)) pays(c, pl, l, f);
  if (!Object.keys(names).length) w.player.names = undefined;
}
/** What the perks do by themselves. The ones that change a sum are asked for where the sum is done. */
function pays(c: Ctx, pl: Person, l: SupplyLine, f: Fame) {
  const { w, rng } = c, p = f.perk, vs = l.v.map((id) => place(w, id)!), mine = pl.outfitId;
  if (p.reg) for (const v of vs) if (v.book) v.book.reg = lim(v.book.reg + p.reg, 0, 100);
  if (p.cool) eyesOn(pl, -p.cool);
  if (p.eases && mine !== null) for (const id of nearby(w, l)) { const g = w.outfits[id]?.grudges; if (g?.[mine]) g[mine] = Math.max(0, g[mine] - p.eases); }
  if (p.gift && (bookOf(w, f.key)?.m ?? 1) % 3 === 0) paid(w, round(monthOf(w, l) * p.gift), `off the back of ${f.label}`);
  if (p.feeds && rng.chance(p.feeds)) for (const v of vs) { const x = v.names && peopleOf(w, v); if (!x || x.kind !== 'loans' || x.list.xs.length >= x.most) continue; const q = x.could()[0]; if (q) { q.since = w.day; x.list.xs.push(q); } }
}
const paid = (w: World, n: number, line: string) => { if (!n) return; me(w).wealth += n; (w.ledger ??= []).push({ day: w.day, line, amount: n }); };
/** What the whole line takes in an ordinary month. */
export const monthOf = (w: World, l: SupplyLine): number => l.v.reduce((n, id) => { const v = place(w, id); return n + (v && !shut(w, v) ? usualGross(w, v) : 0); }, 0);

// ---------------------------------------------------------------- the move

/** What it will do, in words: exactly what `makeMove` does. */
export function moveHint(w: World, l: SupplyLine, f: Fame): string {
  const m = f.move, cash = round(monthOf(w, l) * (m.cash ?? 0)), up: string[] = [], down: string[] = [];
  const put = (n: number | undefined, good: string, bad: string, upIsGood = true) => { if (n) (n > 0 === upIsGood ? up : down).push((n > 0 === upIsGood ? good : bad).replace('#', String(Math.abs(n)))); };
  if (cash) (cash > 0 ? up : down).push(cash > 0 ? $(cash) : `it costs ${$(-cash)}`);
  put(m.reg, '# more regulars at every place', '# fewer regulars at every place');
  put(m.run, '# more months worn in', '# months less worn in');
  put(m.name, '# months towards a bigger name', '# months off its name');
  put(m.grudge, 'the outfits nearby hold # less against you', 'the outfits nearby hold # more against you', false);
  put(m.heat, '# less heat at every place', '# more heat at every place', false);
  put(m.own, '# less heat on you', '# more heat on you', false);
  return `${m.line} ${cap(up.join(', '))}.${down.length ? ` But ${down.join(', ')}.` : ''}`;
}
export function moveBar(w: World, l: SupplyLine, f: Fame): string | undefined {
  const b = bookOf(w, f.key), m = b?.m ?? 0, at = NAME_LEVELS[1].at;
  if (m < at) return `Nobody has heard of it yet. It takes ${at - m === 1 ? 'another month' : `${at - m} more months`} without a break.`;
  if (l.load) return 'There is a load on the road.';
  if ((b!.next ?? 0) > w.day) { const n = Math.ceil((b!.next! - w.day) / 30); return `Not for another ${n === 1 ? 'month' : `${n} months`}. It only works if people have stopped expecting it.`; }
  const cost = -monthOf(w, l) * Math.min(0, f.move.cash ?? 0);
  return me(w).wealth < cost ? `It would cost ${$(round(cost))}, and you haven't got it.` : undefined;
}
export function makeMove(c: Ctx, l: SupplyLine, key: string): string {
  const { w } = c, pl = me(w), f = namesOn(w, l).find((x) => x.key === key), bar = f ? moveBar(w, l, f) : 'It doesn\'t go by that name any more.';
  if (!f || bar) return bar!;
  if ((w.player.ap ?? 0) < 1) return noHours(1);
  const m = f.move, cash = round(monthOf(w, l) * (m.cash ?? 0)), vs = l.v.map((id) => place(w, id)).filter((v): v is Venue => !!v);
  spendHours(w, 1); paid(w, cash, `${f.label}: ${m.label.charAt(0).toLowerCase()}${m.label.slice(1)}`);
  for (const v of vs) { if (m.reg && v.book) v.book.reg = lim(v.book.reg + m.reg, 0, 100); if (m.heat) v.heat = lim(v.heat + m.heat, 0, 100); }
  if (m.run) for (const x of l.j) x.run = Math.max(0, x.run + m.run);
  if (m.own) eyesOn(pl, m.own);
  if (m.grudge && pl.outfitId !== null) for (const id of nearby(w, l)) { const o = w.outfits[id], g = (o.grudges ??= {}); g[pl.outfitId] = Math.max(0, (g[pl.outfitId] ?? 0) + m.grudge); }
  if (m.name) known(w, f.key, m.name);
  bookOf(w, f.key)!.next = w.day + NAME_MOVES.rest;
  return `${m.said}${cash ? ` ${cash > 0 ? `It made ${$(cash)}` : `It cost ${$(-cash)}`}.` : ''}`;
}
