// The Yard from the outside (sim/yard): puts a boss's and a capo's men inside, makes each of them want each thing once, sees to it
// every way, lets some go by, pays a guard, and checks that the number, the list and the cards agree.
// Usage: npx tsx src/headless/yard.ts [seed=4242] [show]
import { SimHost } from '../sim/host';
import { isAlive, isJailed, type Ctx } from '../sim/world';
import { fillSeat, members } from '../sim/outfits';
import { inmates, sendToPrison } from '../sim/prison';
import { ensureStaff } from '../sim/prison/state';
import { mine, youOwe } from '../sim/force/kit';
import { grantFavour } from '../sim/favours';
import { payFor, seatsOf, touchHolds } from '../sim/seats';
import { yardAct } from '../sim/yard';
import { outsideView } from '../sim/yard/view';
import { hisMen, seeMan, WANTS, wantOf, waysFor, yardMonthly, yardOf } from '../sim/yard/wants';
import type { Investigation, Person } from '../sim/types';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242), show = process.argv.includes('show');
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const read = (where: string, s: string | undefined) => { if (s) { lint(slips, where, s); if (show) console.log(`        [${where}] ${s}`); if (/[{}[\]]|undefined/.test(s)) say(false, `an unfilled blank in ${where}`, s); } return s ?? ''; };

const host = new SimHost();
host.command({ c: 'new', opts: { seed } as never });
const w = host.w!, c: Ctx = host.c!;
w.player.auto = true;
for (let i = 0; i < 300 && w.day < 300; i++) { host.step(10); w.pending = []; }
w.player.auto = false;
const pl = w.people[w.player.charId], o = w.outfits[pl.outfitId!];
fillSeat(c, o, 'boss', pl, true);
o.cash = 200000; pl.cheat = { immortal: true };
const men = members(w, o).filter((p) => p.id !== pl.id && isAlive(p) && !isJailed(w, p) && p.houseId !== pl.houseId).slice(0, 4);
const [a, b, lag] = men;
if (lag) sendToPrison(c, lag, 'coldwater', w.day + 3000, 'armed robbery');
lag.inside!.juice = 50;
const ps = w.prisons!.find((x) => x.key === 'coldwater')!;
ensureStaff(c, ps);
const inv = { id: 99001, agency: 'da', lead: a.id, outfit: o.id, targets: [a.id], evidence: [], phase: 'indicted', started: w.day, phaseSince: w.day, sources: [], knownBy: [o.id], why: 'a truck of furs', trialDay: w.day + 100, defendants: [{ id: a.id, charge: 'extortion', bail: false }] } as unknown as Investigation;
(w.cases ??= []).push(inv);

/** Put a man where the want can be true. */
function set(p: Person, k: string) {
  w.yard = undefined; w.pending = []; w.director = undefined; w.player.ap = 8; pl.wealth = 200000; o.cash = 200000; p.health = 90;
  const d = inv.defendants![0]; d.lawyer = 0; d.bail = false; d.id = p.id; inv.trialDay = w.day + 100; ps.marks = []; inv.phase = 'indicted';
  const pre = k === 'lawyer' || k === 'bail';
  sendToPrison(c, p, pre ? 'halloran' : 'coldwater', w.day + (pre ? 100 : k === 'gate' ? 50 : 2500), 'extortion', pre ? inv.id : undefined, pre);
  p.inside!.juice = 20; p.inside!.since = w.day - 100; p.inside!.post = 'laundry';
  if (!pre && k !== 'deal') inv.phase = 'closed';
  if (k === 'board') p.inside!.parole = w.day - 1;
  if (k === 'doctor') p.health = 30;
  if (k === 'marked') ps.marks = [{ id: p.id, by: 'loners', due: w.day + 15 }];
  yardOf(w).outfit = o.id;
  yardOf(w).d[p.id] = { stint: p.inside!.since, need: 0, want: { k, since: w.day, due: w.day + 80 } };
}

console.log('A. every want, seen to every way');
for (const held of [false, true]) {
  for (const s of seatsOf(w)) if (['warden', 'guards', 'parole', 'judge'].includes(s.kind) && s.holder !== undefined) s.payroll = held ? { [o.id]: payFor(w, s) } : {};
  touchHolds();
  let n = 0;
  for (const d of WANTS) {
    for (const p of [a, b]) for (let i = 0; i < d.say.length; i++) { set(p, d.key); seeMan(w, p)!.want!.since = w.day + i; const v = wantOf(w, mine(w)!, p); if (!v) { say(d.key === 'family', `${d.key} can be asked for`); continue; } read(`${d.key}: title`, v.title); read(d.key, v.text); read(`${d.key}: short`, v.short); }
    set(b, d.key);
    for (const y of waysFor(w, b)) for (let go = 0; go < (y.odds ? 6 : 1); go++) {
      set(b, d.key);
      read(`${d.key} way`, y.label); read(`${d.key} hint`, y.hint);
      const out = read(`${d.key} > ${y.key}`, yardAct(c, { key: `give:${y.key}`, seat: b.id })); n++;
      if (!out || y.block || (b.inside && seeMan(w, b)?.want)) say(false, `${d.key}, ${y.key}, is done with`, y.block ?? out);
    }
  }
  say(n > 25, `${WANTS.length} wants, ${n} answers, ${held ? 'with' : 'without'} the keys in his pocket`);
}

console.log('B. what it changes');
{
  set(b, 'lawyer'); yardAct(c, { key: 'give:best', seat: b.id }); say(inv.defendants![0].lawyer === 2, 'the lawyer is in the case');
  set(b, 'marked'); yardAct(c, { key: 'give:beside', seat: b.id }); say(!!ps.marks![0].prot, 'the marked man has somebody beside him');
  set(b, 'books'); grantFavour(c, b, pl, 'large', 'took the blame for him'); yardAct(c, { key: 'give:parcel', seat: b.id }); say(!youOwe(w, b), 'a debt is squared');
  for (const k of ['visit', 'parcel', 'rent']) { set(b, 'place'); const out = yardAct(c, { key: `care:${k}`, seat: b.id }); if (k !== 'rent' || !/moment/.test(out)) read(`care ${k}`, out); }
  set(b, 'books'); seeMan(w, b)!.want!.due = w.day - 1; const m0 = w.idx!.rm.get(b.id)?.get(pl.id)?.mems.length ?? 0;
  yardMonthly(c, () => {}); say((w.idx!.rm.get(b.id)?.get(pl.id)?.mems ?? []).some((x) => x.act === 'let_it_go_by') && m0 >= 0, 'a want let go by is remembered');
  const g = outsideView(w).guards.flatMap((x) => x.rows.map((r) => r.choice)).find((x) => x && !x.block);
  if (g) { read('guard', yardAct(c, { key: g.key })); say(ps.staff!.some((x) => x.owner === `o${o.id}`), 'a guard can be paid'); } else say(false, 'a guard can be paid');
}

console.log('C. the page, and a year of it');
{
  for (const p of [a, b]) { set(p, 'books'); }
  w.yard = undefined; inv.phase = 'closed'; w.pending = [];
  let letters = 0, most = 0; const seen: Record<string, number> = {};
  for (const m of [a, b]) if (!m.inside) sendToPrison(c, m, 'coldwater', w.day + 2500, 'extortion');
  for (let i = 0; i < 12; i++) {
    w.day += 30; yardMonthly(c, () => letters++);
    const v = outsideView(w), n = host.summary()?.calls?.yard?.n ?? 0, flags = [...v.men, ...v.officials].filter((d) => d.flag).length;
    if (n !== v.wants.length || flags !== n) say(false, 'the number, the list and the cards agree', `${n}, ${v.wants.length}, ${flags}`);
    most = Math.max(most, n);
    for (const d of v.men) { read('card', d.quirk); for (const r of d.rows) read('row', r.v); for (const x of d.notes) read('note', x); }
    for (const p of hisMen(w, mine(w)!)) { const k = seeMan(w, p)?.want?.k; if (k) seen[k] = (seen[k] ?? 0) + 1; }
  }
  for (const l of yardOf(w).log) read('log', l.text);
  say(most > 0 && letters > 0 && letters <= 7, `twelve months: ${letters} letters, ${most} waiting at the most, ${inmates(w).length} inside`, Object.entries(seen).map(([k, n]) => `${k} ${n}`).join(', '));
}
report(slips);
console.log(failures ? `yard: ${failures} problems` : 'yard: all well');
process.exit(failures ? 1 : 0);
