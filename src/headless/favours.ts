// Favours: a favour answers a real trouble that a real person has, it is done by somebody who could really do it, and nobody
// owes anything he did not agree to.
// Part A lives ten years on the Soldier's Son start as a young man who turns everybody down and asks for nothing.
// Usage: npx tsx src/headless/favours.ts [seed=4242]
import { SimHost } from '../sim/host';
import { yearOf } from '../sim/calendar';
import { isAlive, kinLabel, P } from '../sim/world';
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
interface Run { w: World; mine: Favour[]; ours: Favour[]; to: Favour[]; all: Favour[]; years: number }
/** Ten years of days, with every letter answered by `answer`, or turned down. */
function run(years: number, answer?: (w: World, d: World['pending'][number]) => string | undefined): Run {
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed, path: 'soldier', heritage: 'italian' } } as never);
  const w = host.w!;
  const seen = new Set<number>();
  const r: Run = { w, mine: [], ours: [], to: [], all: [], years };
  const end = w.day + Math.round(years * 365.25);
  while (w.day < end) {
    for (let g = 0; w.pending.length && g < 40; g++) {
      const d = w.pending[0];
      const open = d.options.filter((o) => !o.off && !o.req);
      const key = answer?.(w, d) ?? open.find((o) => NO.has(o.key))?.key ?? (open[open.length - 1] ?? d.options[d.options.length - 1])?.key ?? 'ok';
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
  const { w, mine, ours, all, years } = run(10);
  const eg = (fs: Favour[]) => fs.slice(0, 3).map((f) => `${yearOf(f.day)} ${who(w, f.creditor)} ${f.what}`).join('; ');
  say(mine.length === 0, 'a man who asks for nothing and accepts nothing owes nobody', `${mine.length} debts in his own name${mine.length ? `: ${eg(mine)}` : ''}`);
  say(openOf(ours).length <= 8, 'his house owes a handful, not a crowd', `${openOf(ours).length} open, ${ours.length} taken on in ${years} years`);
  const lies = all.filter((f, i) => f.debtorHouse === w.player.houseId || i % Math.max(1, Math.floor(all.length / 400)) === 0).flatMap((f) => inventedKin(w, f));
  say(lies.length === 0, 'every relative the book speaks of exists', lies.length ? `${lies.length} do not: ${lies.slice(0, 2).join('; ')}` : `${all.length} favours read`);
  const open = openOf(w.favours).length;
  say(open <= 450, 'the city keeps a book a man could read', `${open} debts open`);
  say(all.length / years >= 12 && all.length / years <= 110, 'favours are done, and not by the hundred', `${(all.length / years).toFixed(0)} a year`);
  void isAlive;
}

console.log(failures ? `FAILURES: ${failures}` : 'favours: all well');
process.exit(failures ? 1 : 0);
