// Favours: a favour answers a real trouble that a real person has, it is done by somebody who could really do it, and nobody
// owes anything he did not agree to.
// Part A lives ten years on the Soldier's Son start as a young man who turns everybody down and asks for nothing.
// Part B lives four as one who helps whoever comes to him. Part C is who comes to collect: the man himself, or his house when he is
// dead, and the letter never says a living man is dead. Part D is what a debt can buy, which depends on who owes it.
// Usage: npx tsx src/headless/favours.ts [seed=4242]
import { SimHost } from '../sim/host';
import { yearOf } from '../sim/calendar';
import { ctxOf, isAlive, kinLabel, P } from '../sim/world';
import { raise } from '../sim/events';
import { grantFavour } from '../sim/favours';
import { hasKin } from '../sim/realkin';
import { director } from '../sim/director';
import { OWED_CALLS } from '../sim/troubles/letters';
import { whatCanHeDo } from '../sim/troubles/services';
import { die } from '../sim/life';
import { nm } from '../sim/text';
import { wire } from '../sim/wire';
import type { Favour, Person, World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};

// ---------------------------------------------------------------- the words in the book

const KIN = /\b(?:his|her|your|a|an) (son|boy|daughter|girl|mother|father|wife|husband|brother|sister|nephew|niece|cousin)\b/g;
const SAME: Record<string, string> = { boy: 'son', girl: 'daughter' };
/** The relatives a line in the book speaks of that the man who owes it does not have, living or dead. */
function inventedKin(w: World, f: Favour): string[] {
  const d = P(w, f.debtor);
  if (!d) return [];
  const out: string[] = [];
  for (const m of f.what.matchAll(KIN)) {
    const want = SAME[m[1]] ?? m[1];
    let real = false;
    for (const k in w.people) if (Number(k) !== d.id && kinLabel(w, d, w.people[k]) === want) { real = true; break; }
    if (!real) out.push(`${nm(d)} has no ${want}: "${f.what}"`);
  }
  return out;
}

// ---------------------------------------------------------------- a run

const NO = new Set(['no', 'refuse', 'decline', 'pass', 'nothing', 'leave', 'ignore', 'wait', 'walk', 'later', 'let_go']);
interface Run { w: World; mine: Favour[]; ours: Favour[]; to: Favour[]; all: Favour[]; years: number; letters: number; asked: number[]; yes: number; ghosts: string[] }
/** Letters about troubles and debts. */
const MINE = new Set(['neighbour', 'favour_asked', 'home_trouble', 'help_offered', 'favour_called']);
const YOURS = /\byour (mother|father|wife|husband|brother|sister|son|daughter|cousin|uncle|aunt|nephew|niece|children)\b/gi;
/** Ten years of days, with every letter answered by `answer`, or turned down. */
function run(years: number, answer?: (w: World, d: World['pending'][number]) => string | undefined): Run {
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed, path: 'soldier', heritage: 'italian' } } as never);
  const w = host.w!;
  const seen = new Set<number>();
  const r: Run = { w, mine: [], ours: [], to: [], all: [], years, letters: 0, asked: [], yes: 0, ghosts: [] };
  const end = w.day + Math.round(years * 365.25);
  while (w.day < end) {
    for (let g = 0; w.pending.length && g < 40; g++) {
      const d = w.pending[0];
      const open = d.options.filter((o) => !o.off && !o.req), pl = P(w, w.player.charId);
      r.letters++;
      if (MINE.has(d.kind)) { r.asked.push(w.day); for (const m of pl ? d.text.replace(/"[^"]*"/g, '').matchAll(YOURS) : []) if (!hasKin(w, pl!, m[1].toLowerCase())) r.ghosts.push(`${d.kind}: ${m[0]}`); }
      const key = answer?.(w, d) ?? open.find((o) => NO.has(o.key))?.key ?? (open[open.length - 1] ?? d.options[d.options.length - 1])?.key ?? 'ok';
      if (MINE.has(d.kind) && !NO.has(key)) r.yes++;
      host.command({ c: 'decide', id: d.id, key } as never);
    }
    host.step(1);
    for (let i = w.favours.length - 1; i >= 0; i--) {
      const f = w.favours[i];
      if (seen.has(f.id)) { if (w.day - f.day > 40) break; continue; }
      seen.add(f.id); r.all.push(f);
      if (f.debtor === w.player.charId) r.mine.push(f);
      if (f.debtorHouse === w.player.houseId) r.ours.push(f);
      if (f.creditorHouse === w.player.houseId) r.to.push(f);
    }
  }
  return r;
}
const openOf = (fs: Favour[]) => fs.filter((f) => f.status === 'open');
const who = (w: World, id: number) => { const p: Person | undefined = P(w, id); return p ? nm(p) : 'nobody'; };

console.log('A. ten years of keeping to himself');
{
  const { w, mine, ours, all, years, ghosts, letters } = run(10);
  const eg = (fs: Favour[]) => fs.slice(0, 3).map((f) => `${yearOf(f.day)} ${who(w, f.creditor)} ${f.what}`).join('; ');
  say(mine.length === 0, 'a man who asks for nothing and accepts nothing owes nobody', `${mine.length} debts in his own name${mine.length ? `: ${eg(mine)}` : ''}`);
  say(openOf(ours).length <= 8, 'his house owes a handful, not a crowd', `${openOf(ours).length} open, ${ours.length} taken on in ${years} years`);
  const lies = all.filter((f, i) => f.debtorHouse === w.player.houseId || i % Math.max(1, Math.floor(all.length / 400)) === 0).flatMap((f) => inventedKin(w, f));
  say(lies.length === 0, 'every relative the book speaks of exists', lies.length ? `${lies.length} do not: ${lies.slice(0, 2).join('; ')}` : `${all.length} favours read`);
  const open = openOf(w.favours).length;
  say(open <= 450, 'the city keeps a book a man could read', `${open} debts open`);
  say(all.length / years >= 12 && all.length / years <= 110, 'favours are done, and not by the hundred', `${(all.length / years).toFixed(0)} a year`);
  say(ghosts.length === 0, 'nobody in a letter is a relative you do not have', ghosts.length ? ghosts.slice(0, 3).join('; ') : `${letters} letters`);
}

console.log('B. four years of helping whoever comes');
{
  const r = run(4, (_w, d) => (MINE.has(d.kind) ? d.options.find((o) => !o.off && !o.req && !NO.has(o.key) && o.key !== 'time')?.key : undefined));
  const byMe = r.to.filter((f) => f.creditor === r.w.player.charId);
  say(byMe.length >= 2 && byMe.length <= 24, 'a man who helps is owed for it, and not by everybody', `${byMe.length} owe him after ${r.years} years`);
  say(r.mine.length <= r.yes, 'he owes only for what he said yes to', `${r.mine.length} debts, ${r.yes} times yes`);
  say(r.asked.length / r.years <= 9, 'his door is not a counter', `${(r.asked.length / r.years).toFixed(1)} such letters a year`);
}

console.log('C. who comes to collect');
{
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed, path: 'soldier', heritage: 'italian' } } as never);
  const w = host.w!, c = ctxOf(w), pl = w.people[w.player.charId];
  w.pending = [];
  const seats = (w.seats ?? []).map((s) => P(w, s.holder)).filter((p): p is Person => isAlive(p) && p.houseId !== pl.houseId);
  const cap = seats.find((p) => isAlive(P(w, p.spouse)))!, wife = P(w, cap.spouse)!;
  const f = grantFavour(c, cap, pl, 'large', 'kept his brother out of the lockup');
  const letter = () => { raise(c, 'favour_called', { favour: f.id, creditor: wife.id, v: 0, n: 0 }, true); const t = w.pending[w.pending.length - 1].text; w.pending = []; return t; };
  const alive = letter();
  say(!/\bis dead\b/.test(alive) && alive.includes(cap.first) && alive.includes(wife.first), 'sent by a living man, the letter says who sent her', `"${alive.split('\n')[0].slice(0, 140)}"`);
  die(c, cap, 'illness');
  say(/\bis dead\b/.test(letter()), 'after the funeral it says he is dead');
  for (const p of seats) if (isAlive(p)) grantFavour(c, p, pl, 'large', 'kept his brother out of the lockup');
  seats.filter((p, i) => i % 3 === 0 && isAlive(p)).forEach((p) => die(c, p, 'illness'));
  let calls = 0, wrong = 0;
  for (let m = 0; m < 60; m++) {
    w.day += 30; w.pending = []; director.ask(c, [OWED_CALLS], true);
    for (const d of w.pending) if (d.kind === 'favour_called') { calls++; const q = w.favours.find((x) => x.id === Number(d.ctx.favour))!, by = P(w, Number(d.ctx.creditor))!, orig = P(w, q.creditor); if (isAlive(orig) ? by.id !== orig.id : by.houseId !== q.creditorHouse) wrong++; }
  }
  say(calls > 0 && wrong === 0, 'a living man collects his own, a dead man\'s house collects for him', `${calls} came, ${wrong} with no business to`);
}

console.log('D. what a debt can buy');
{
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed, path: 'soldier', heritage: 'italian' } } as never);
  const w = host.w!, c = ctxOf(w), pl = w.people[w.player.charId];
  const what = new Map<string, string[]>();
  for (const p of Object.values(w.people)) {
    if (!isAlive(p) || p.houseId === pl.houseId || w.day - p.born < 25 * 365) continue;
    const role = p.rank === 'boss' ? 'boss' : p.rank === 'none' ? p.role : 'soldier';
    if (what.has(role) || !['judge', 'priest', 'baker', 'dockworker', 'patrolman', 'boss', 'soldier', 'reporter', 'editor', 'official', 'politician'].includes(role)) continue;
    grantFavour(c, pl, p, 'large', 'did him a good turn');
    what.set(role, whatCanHeDo(w, p).filter((s) => s.key !== 'forgive' && s.key !== 'money').map((s) => s.key));
  }
  for (const [role, keys] of what) console.log(`     ${role}: ${keys.join(', ') || 'only money'}`);
  say(new Set([...what.values()].map((k) => k.join())).size >= Math.min(5, what.size - 1), 'it depends on who he is', `${what.size} kinds of people`);
}

console.log(failures ? `FAILURES: ${failures}` : 'favours: all well');
process.exit(failures ? 1 : 0);
