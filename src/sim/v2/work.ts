// The shuffler. A job on the player's board is put together from parts, so that the same kind of work comes back as something
// else: what it is about (reskins), who is in the way, the catch, one or two ways in that belong to no kind, what can go wrong
// and what came of it. The parts are in data/work/. This file only deals them, and never the same one twice while there are
// others. The base game's own premises are dealt in with the rest.
import { addWork, BEATS, JOBS, type JobDef, type Twist } from '../data/jobs';
import { TALES } from '../data/tales';
import { yearOf, dateOf } from '../calendar';
import { OPEN } from '../jobs';
import type { World } from '../types';
import type { Ctx } from '../world';
import { AFTER, CATCHES, COMPANY, KINDS, OPENINGS, PEOPLE, QUIET_SKINS, RESKINS, TROUBLES, WAYS, type Company, type Reskin, type X } from './data/work';
import { defOf, taleOf } from './data/work/kind';
import { QUIET, INSPECTOR, QUIET_BEATS, quietTale } from './data/work/quiet';
import { Cap } from '../text';

/** How far back the board looks. There are enough kinds now to go two years without one coming round again. */
export const BOARD_MEMORY = { kinds: 28, premises: 60, keep: 160, drift: true };
/** How often each part is dealt. */
const ODDS = { reskin: 0.68, person: 0.6, catch: 0.72, secondWay: 0.4, after: 0.6 };
/** A card is read standing up: past this many letters nothing more is added. */
const LONG = 300;

const skins: Record<string, Reskin> = { ...RESKINS, ...QUIET_SKINS };
const wayKey = (k: string) => `way:${k}`;
const companyOf = (def: JobDef): Company => COMPANY[def.key] ?? COMPANY[def.cat];
const between = (y: number, from?: number, to?: number) => (from === undefined || y >= from) && (to === undefined || y <= to);

/** One of a list that fits, and that he has not had for longest. What he has had is kept by where it is in the list, whether it
 *  fits today or not, so a list with years in it still remembers. */
export function deal<T>(c: Ctx, key: string, all: readonly T[], fits: (x: T) => boolean = () => true): T | undefined {
  const said = (c.w.player.said ??= {}), had = said[key] ?? [];
  const open = all.map((_, i) => i).filter((i) => fits(all[i]));
  if (!open.length) return undefined;
  const fresh = open.filter((i) => !had.includes(i)), i = fresh.length ? c.rng.pick(fresh) : had.find((j) => open.includes(j))!;
  said[key] = [...had.filter((j) => j !== i), i].slice(-Math.max(1, Math.ceil(all.length * 0.8)));
  return all[i];
}

/** Is it more than one thing? "Nine crates", "the takings", "songbirds": the verb beside it has to know. */
export function many(x: string): boolean {
  if (/^(an?|the only|a pair of|one|somebody|perfume) /.test(x)) return false;
  if (/^(two|three|four|five|six|seven|eight|nine|ten|twelve|thirteen|fourteen|sixteen|twenty|thirty|forty|sixty|eighty|twins|people)\b/.test(x)) return true;
  const head = x.split(/,| (?:of|with|who|that|in|from|on|for|to|at|under|and|over|laid|off|being) /)[0];
  return /[^su']s$/.test(head) && !/works$/.test(head);
}
const PLURAL: Record<string, string> = { is: 'are', was: 'were', has: 'have', wants: 'want', says: 'say', talks: 'talk' };
const nameOf = (x: X) => (typeof x === 'string' ? x : x[0]);
const inYears = (y: number) => (v: X) => typeof v === 'string' || between(y, v[1], v[2]);
function wear(x: string, title: string, line: string): Twist {
  const agreed = (s: string) => (many(x) ? s.replace(/\b([Tt])here (is|was) (?=(?:known to be )?\{x\})/g, (_m, t: string, v: string) => `${t}here ${PLURAL[v]} `).replace(/(\{x\}) (is|was|has|wants|says|talks)\b/g, (_m, a: string, v: string) => `${a} ${PLURAL[v]}`) : s);
  const put = (s: string) => Cap(agreed(s).replace(/\{x\}/g, () => x)).replace(/([.?!] )([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());
  return { key: `~${x}`, label: put(title), blurb: put(line) };
}
const reskin = (c: Ctx, def: JobDef, skin: Reskin): Twist =>
  wear(nameOf(deal(c, `wx:${def.key}`, skin.x, inYears(yearOf(c.w.day))) ?? skin.x[0]), deal(c, `wt:${def.key}`, skin.t)!, deal(c, `ws:${def.key}`, skin.s)!);

/** What an idea of his own is about this month. The same all month, since it is only looked at and nothing is dealt. */
export function idea(w: World, def: JobDef, month: number): Twist | undefined {
  const skin = skins[def.key]; if (!skin) return undefined;
  const xs = skin.x.filter(inYears(yearOf(w.day))); if (!xs.length) return undefined;
  // Nobody has picked the door yet, so a line that has to name one waits until the job is put together.
  const says = skin.s.filter((s) => !/\{(?!x\}|street\}|hood\})/.test(s)); if (!says.length) return undefined;
  const n = month + def.key.length * 5;
  return wear(nameOf(xs[(n * 7) % xs.length]), skin.t[n % skin.t.length], says[(n >> 1) % says.length]);
}

/** A premise for one job on his board, put together from the parts. */
export function premise(c: Ctx, def: JobDef, _hood: number, usual: () => Twist | undefined, told?: Twist): Twist | undefined {
  if (def.war) return undefined;
  const { w, rng } = c, y = yearOf(w.day), month = dateOf(w.day).m, skin = skins[def.key], co = companyOf(def);
  const own = told ?? (skin && rng.chance(ODDS.reskin) ? undefined : usual());
  const tw: Twist = own ? { ...own } : skin ? reskin(c, def, skin) : { key: '', blurb: def.blurb };
  if (rng.chance(ODDS.person) && tw.blurb.length < LONG) tw.blurb += ` ${deal(c, `wp:${co}`, PEOPLE[co])}`;
  if (rng.chance(ODDS.catch) && tw.blurb.length < LONG) {
    const k = deal(c, 'wc', CATCHES, (x) => (!x.with || x.with.includes(co)) && !x.not?.includes(def.key) && between(y, x.from, x.to) && (!x.months || x.months.includes(month)));
    if (k) {
      tw.blurb += ` ${k.t}`;
      tw.odds = (tw.odds ?? 0) + (k.odds ?? 0); tw.pay = (tw.pay ?? 1) * (k.pay ?? 1); tw.heat = (tw.heat ?? 0) + (k.heat ?? 0);
      tw.note = [tw.note, k.note].filter(Boolean).join(' ') || undefined;
    }
  }
  const open = WAYS.filter((a) => def.approaches.some((b) => b.twist === wayKey(a.key)) && between(y, a.from));
  const n = open.length ? 1 + (rng.chance(ODDS.secondWay) ? 1 : 0) : 0, ways = new Set<string>();
  for (let i = 0; i < n; i++) { const a = deal(c, 'ww', WAYS, (z) => open.includes(z) && !ways.has(wayKey(z.key))); if (a) ways.add(wayKey(a.key)); }
  if (ways.size) tw.ways = [...ways];
  const trouble = rng.shuffle(TROUBLES.filter((t) => (!t.company || t.company.includes(co)) && between(y, t.from, t.to))).slice(0, 3).map((t) => t.key);
  if (def.cat !== 'heist') tw.beats = [...(tw.beats ?? []), ...trouble];
  if (rng.chance(ODDS.after)) { const all = [...AFTER.any, ...AFTER[co]]; tw.after = deal(c, `wa:${co}`, all); }
  return tw;
}

/** Puts the new work in with the old. Once, when the edition is put together. */
export function installWork() {
  addWork(KINDS.map(defOf));
  addWork(QUIET); for (const q of QUIET) TALES[q.key] = quietTale();
  for (const b of [...QUIET_BEATS, INSPECTOR]) BEATS[b.key] = b;
  for (const k of KINDS) { TALES[k.key] = taleOf(k); skins[k.key] = k.skin; }
  for (const { company: _company, ...t } of TROUBLES) BEATS[t.key] = { ...t, crew: t.crew ?? /\{crew1\}/.test(JSON.stringify(t)) };
  for (const [arch, lines] of Object.entries(OPENINGS)) OPEN[arch]?.push(...lines);
  for (const def of JOBS) if (def.cat !== 'politics') def.beats = def.beats.map((b) => (b === 'inspector' ? INSPECTOR.key : b));
  for (const def of JOBS) {
    if (def.war || def.cat === 'heist') continue;
    for (const { with: cats, not, win, ...a } of WAYS) {
      if (!cats.includes(def.cat) || not?.includes(def.key)) continue;
      def.approaches.push({ ...a, twist: wayKey(a.key) });
      const tale = (TALES[def.key] ??= { win: {}, mess: [], fail: [] }); tale.win = { ...tale.win, [a.key]: win };
    }
  }
}
