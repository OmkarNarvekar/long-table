// Whose word it was (hands.ts, chain.ts): right hands, the case that climbs one man at a time, and the ways to break it.
// Part A sets a family up by hand, takes every way out and answers every letter every way. Part B plays years on the autopilot.
// Usage: npx tsx src/headless/chain.ts [seed=4242] [years=40]
import { SimHost } from '../sim/host';
import { advanceDay } from '../sim/tick';
import { raise, resolveDecision } from '../sim/events';
import { members } from '../sim/outfits';
import { enlist } from '../sim/family';
import { begin, chainMonthly, cut, cutOdds, live, stepUp, type Cut } from '../sim/chain';
import { cmdHand } from '../sim/chainletters';
import { handOf, handsMonthly, relay } from '../sim/hands';
import { flip } from '../sim/informants';
import { knowsView, namesUp, noteKilling } from '../sim/knows';
import { caseStrength, openCase } from '../sim/law';
import { lawView } from '../sim/view3';
import { approachActions, runApproach } from '../sim/approaches';
import { memoryLine } from '../sim/text';
import { isAlive, isAway, isInside, P } from '../sim/world';
import { lint, report, type Slips } from './slips';
import type { Person, Work } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 40);
let failures = 0;
const slips: Slips = new Map(), loud = process.argv.includes('--read');
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const seen = new Set<string>();
const read = (where: string, s: string) => { lint(slips, where, s); if (loud && !seen.has(where)) { seen.add(where); console.log(`       [${where}] ${s}`); } };

/** The player as `rank`, over or under a chain of boss, capo, right hand and soldier. */
function game(rank: 'boss' | 'consigliere' | 'capo' | 'soldier', n = 0) {
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed } as never });
  const w = host.w!, c = host.c!, pl = w.people[w.player.charId], o = w.outfits[pl.outfitId ?? Number(Object.keys(w.outfits)[0])];
  for (let i = 0; i < n * 5; i++) c.rng.next();
  const free = Object.values(w.people).filter((x) => isAlive(x) && x.sex === 'm' && x.outfitId === null && x.rank === 'none' && x.houseId !== pl.houseId && w.day - x.born > 22 * 365 && w.day - x.born < 50 * 365);
  if (pl.outfitId === null) enlist(c, o, pl);
  while (members(w, o).length < 16 && free.length) enlist(c, o, free.pop()!);
  w.player.auto = false; w.pending = []; w.work = []; w.cases = []; w.informants = []; pl.wealth = 20000; w.player.ap = 20;
  const m = members(w, o).filter((x) => x.id !== pl.id && x.houseId !== pl.houseId && !isInside(w, x));
  for (const x of members(w, o)) { x.rank = 'soldier'; x.hand = undefined; x.capo = undefined; }
  const [b, k, h, s, s2] = m;
  const boss = rank === 'boss' ? pl : b, capo = rank === 'capo' ? pl : k, hand = rank === 'soldier' ? pl : h;
  boss.rank = 'boss'; o.boss = boss.id; if (rank === 'consigliere') pl.rank = 'consigliere';
  capo.rank = 'capo';
  for (const x of members(w, o)) if (x.rank === 'soldier') x.capo = capo.id;
  const inv = openCase(c, 'police', o, 'the check')!;
  w.pending = [];
  const work: Work = { id: w.nextId++, day: w.day, what: 'the warehouse on Pier 9', hood: 0, outfit: o.id, leader: s.id, men: [s.id, s2.id], wt: 14, via: [hand.id, capo.id, boss.id] };
  w.work.push(work);
  return { host, w, c, pl, o, boss, capo, hand, s, s2, inv, work };
}
const answer = (g: ReturnType<typeof game>, kind: string, key: string, ctx: Record<string, number | string>) => {
  g.w.pending = []; raise(g.c, kind, ctx, true);
  const d = g.w.pending.find((q) => q.kind === kind);
  if (!d) { say(false, `${kind} came`); return ''; }
  for (const t of [d.title, d.text, ...d.options.flatMap((q) => [q.label, q.hint ?? ''])]) if (t) read(kind, t);
  if (!d.options.some((q) => q.key === key)) { say(false, `${kind} offers ${key}`); return ''; }
  const out = String(resolveDecision(g.c, d.id, key) ?? '');
  read(`${kind}:${key}`, out);
  return out;
};

console.log('A. by hand');
{
  const g = game('capo'), { w, c, pl, hand, s, boss, inv, work } = g;
  say(relay(w, pl, s).join() === `${pl.id}`, 'with no right hand a capo tells his man himself');
  read('hand', cmdHand(c, hand.id));
  say(relay(w, pl, s).join() === `${hand.id},${pl.id}`, 'with one, it goes through him, at once');
  say(relay(w, boss, s).join() === `${hand.id},${pl.id},${boss.id}`, 'and a boss tells the capo');
  say(namesUp(work, s.id) === hand.id && namesUp(work, hand.id) === pl.id && namesUp(work, boss.id) === undefined, 'each man can name only the next');
  say(!!knowsView(c, hand) && !knowsView(c, s), 'the right hand has something on you, and the man who did it has not', knowsView(c, hand)?.list);
  const lv = lawView(w).chain;
  say(lv.names.length === 1 && lv.names[0].ref.id === hand.id && lv.you[0]?.ref.id === boss.id && lv.hand?.ref.id === hand.id, 'the Law page says so');
  for (const x of lv.could) read('note', `He ${x.note}.`);
  const st = caseStrength(w, inv, pl.id);
  flip(c, s, inv); begin(c, inv, work, s.id);
  say(live(inv.trail) && caseStrength(w, inv, hand.id) > 0 && caseStrength(w, inv, pl.id) === st, 'the soldier talks: it reaches the right hand and not you');
  stepUp(c, inv, inv.trail!, hand);
  say(caseStrength(w, inv, pl.id) > st && live(inv.trail), 'the right hand talks: now it reaches you', `${st} to ${caseStrength(w, inv, pl.id)}`);
  stepUp(c, inv, inv.trail!, pl);
  say(inv.trail!.how === 'top' && caseStrength(w, inv, boss.id) > 0, 'you talk: it reaches the boss, and has nowhere further to go');
  read('hand:drop', cmdHand(c)); say(!handOf(w, pl), 'and a capo can do without again');
}
{
  // an old save: nobody has a right hand, no work has a path
  const g = game('soldier'), { w, c, capo, o } = g;
  for (const x of w.work!) delete x.via;
  o.heat = 90; capo.heat = 80; w.player.auto = true; capo.traits = ['patient'];
  for (const x of members(w, o)) if (x.capo === capo.id) x.skills.discretion = 18;
  handsMonthly(c);
  say(!!handOf(w, capo), 'on an old save a capo with the law about picks one the first month');
  const cruel = game('soldier', 1); cruel.w.player.auto = true; cruel.capo.traits = ['cruel', 'paranoid']; cruel.capo.heat = 90; cruel.o.heat = 90;
  handsMonthly(cruel.c);
  say(!cruel.capo.hand || cruel.capo.hand.why === 'patsy', 'a cruel one picks a man nobody would miss', cruel.capo.hand?.why ?? 'nobody would do');
  const quiet = game('soldier', 2); quiet.w.player.auto = true; quiet.w.cases = []; quiet.o.heat = 0; quiet.capo.heat = 0; quiet.capo.traits = []; quiet.capo.skills.cunning = 7; quiet.capo.hand = { who: quiet.s.id, since: 0, why: 'trust' };
  let gone = false; for (let i = 0; i < 60 && !gone; i++) { handsMonthly(quiet.c); gone = !quiet.capo.hand; }
  say(gone, 'and one with nothing to worry about drops him');
}
const told: Record<string, Set<boolean>> = {};
for (const how of ['kill', 'away', 'kin', 'carry', 'pay'] as Cut[]) for (let n = 0; n < 14; n++) {
  const g = game('capo', n), { w, c, pl, hand, s, boss, inv, work } = g;
  pl.hand = { who: hand.id, since: 0, why: 'trust' };
  if (n % 2) hand.traits = ['standup', 'oldschool'];
  if (how === 'kin') { const f = P(w, hand.father) ?? s; hand.father = f.id; f.died = undefined; f.outfitId = null; f.rank = 'none'; f.born = hand.born - 9000; }
  flip(c, s, inv); begin(c, inv, work, s.id); inv.trail!.heard = [pl.id];
  if (how === 'kin') { stepUp(c, inv, inv.trail!, hand); if (n === 0) say(caseStrength(w, inv, pl.id) > 0, 'before his father came, he had named you'); }
  if (n === 0) { const d = answer(g, 'chain_sign', how, { inv: inv.id, who: hand.id }); say(d.length > 20, `letter: ${how}`); continue; }
  const acts = approachActions(w, pl, hand, 20, 0).filter((a) => a.key.startsWith('link') || a.key.startsWith('righthand'));
  for (const a of acts) for (const t of [a.label, a.hint, ...(a.opts ?? []).flatMap((x) => [x.label, x.hint])]) if (t) read('page', String(t));
  const r = runApproach(c, 'link', how, hand, 0);
  read(`page:${how}:${r.text.slice(0, 12)}`, r.text);
  const cutIt = inv.trail!.how === 'cut' || how === 'pay' && !!hand.hush;
  (told[how] ??= new Set()).add(cutIt);
  if (how === 'kill' && cutIt) { say(hand.died !== undefined && w.work!.some((x) => x.what.includes(hand.last) && x.via?.includes(pl.id)), 'a killing breaks it, and is an order too'); }
  if (how === 'away' && cutIt && !isAway(w, hand)) say(false, 'he went');
  if (how === 'kin' && cutIt && caseStrength(w, inv, pl.id) > 0 && inv.evidence.some((e) => e.source === hand.id && !e.lost)) say(false, 'he took it back');
  if (how === 'carry' && cutIt) { if (!hand.inside || !w.carries?.length) say(false, 'he is doing the years'); pl.wealth = 0; w.pending = []; for (let i = 0; i < 3; i++) chainMonthly(c); if (w.carries?.length) say(false, 'three missed and he talks'); }
  for (const x of Object.values(w.rels)) for (const m of x.mems) if (m.day === w.day) { read(`mem:${m.act}`, memoryLine(w, w.people[x.a], m, x.a === pl.id)); }
  const v = lawView(w).chain; for (const t of v.trails) read(`law:${t.line.slice(0, 14)}`, t.line);
  void boss;
}
for (const [how, set] of Object.entries(told)) say(set.size === 2, `${how} can work and can fail`, how);
for (let n = 0; n < 4; n++) {
  for (const k of ['shut', 'warn', 'carry', 'name']) { const g = game('capo', n); flip(g.c, g.s, g.inv); begin(g.c, g.inv, g.work, g.s.id); stepUp(g.c, g.inv, g.inv.trail!, g.hand); answer(g, 'chain_squeeze', k, { inv: g.inv.id }); if (n === 0) say(k === 'name' ? g.inv.trail!.how === 'top' : k === 'carry' ? !!g.pl.inside : true, `they come to you: ${k}`); }
  for (const how of ['kill', 'pay', 'none']) for (const k of ['go', 'ask', 'strike', 'law', 'run']) { const g = game('capo', n); flip(g.c, g.s, g.inv); begin(g.c, g.inv, g.work, g.s.id); answer(g, 'chain_kind', k, { inv: g.inv.id, by: g.boss.id, how }); }
  for (const k of ['tell', 'see', 'open']) { const g = game('consigliere', n); flip(g.c, g.s, g.inv); begin(g.c, g.inv, g.work, g.s.id); answer(g, 'chain_counsel', k, { inv: g.inv.id, who: g.capo.id }); }
  for (const patsy of [0, 1]) for (const k of ['yes', 'no', 'why']) { const g = game('soldier', n); answer(g, 'hand_offer', k, { by: g.capo.id, patsy }); if (k === 'yes') { if (g.capo.hand?.who !== g.pl.id) say(false, 'you took it'); } if (k === 'why') { const d = g.w.pending.find((q) => q.kind === 'hand_offer2'); if (!d) say(false, 'and then he waits'); else { read('hand_offer2', d.text); read('hand_offer2:yes', String(resolveDecision(g.c, d.id, 'yes') ?? '')); } } }
  { const g = game('capo', n); answer(g, 'carry_missed', 'ok', { who: g.hand.id, n: 1 + (n % 2) }); }
}
{ const g = game('capo'); g.s2.died = g.w.day; noteKilling(g.w, g.pl, g.s, g.s2); say(g.w.work!.some((x) => x.via?.includes(g.pl.id)), 'a man told to kill can say who told him'); void cut; void cutOdds; }

console.log(`B. ${years} years`);
const host = new SimHost();
host.command({ c: 'new', opts: { seed } as never });
const w = host.w!, c = host.c!;
w.player.auto = true;
let caps = 0, with1 = 0, patsies = 0;
for (let y = 0; y < years; y++) {
  for (let i = 0; i < 365; i++) advanceDay(c);
  w.pending = [];
  for (const p of Object.values(w.people) as Person[]) if (isAlive(p) && p.rank === 'capo' && p.outfitId !== null) { caps++; if (handOf(w, p)) { with1++; if (p.hand!.why === 'patsy') patsies++; } }
}
const M = w.metrics;
say(with1 > 0 && with1 < caps, 'some capos keep a right hand and some do not', `${Math.round((100 * with1) / caps)}% do, ${patsies} of ${with1} a patsy`);
say((M.trails ?? 0) > 0, 'cases climb', `${M.trails ?? 0} started, ${M.climbs ?? 0} steps up, ${M.trailTops ?? 0} reached the top, ${M.bossNamed ?? 0} named a boss`);
console.log(`       cut: ${M.cutKill ?? 0} killed, ${M.cutAway ?? 0} sent away, ${M.cutKin ?? 0} brothers, ${M.cutCarry ?? 0} did the years, ${M.cutPay ?? 0} paid, ${M.cutMissed ?? 0} went wrong, ${M.leftOpen ?? 0} left open by an adviser; ${M.garbled ?? 0} orders passed on wrong; ${M.flips} flips, ${M.murders} murders, ${M.indictments} indictments`);
if (report(slips)) failures++;
console.log(failures ? `${failures} FAILED` : 'all ok');
process.exit(failures ? 1 : 0);
