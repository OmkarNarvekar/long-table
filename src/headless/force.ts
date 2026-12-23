// The Department: the captains and their terms, what they can be given and asked for, a dead policeman, the fight for the chair, and
// what can be done to a man with a badge. Part A sets each up by hand and answers every letter every way; part B plays years as a
// soldier, a capo and a boss, reads everything that came out, and holds the police to their limits: a breath between blows, never more
// than a third of the player's places shut, and one large matter at a time.
// Usage: npx tsx src/headless/force.ts [seed=4242] [years=6] [show]
import { SimHost } from '../sim/host';
import { isAlive, isInside, P } from '../sim/world';
import { fillSeat, members } from '../sim/outfits';
import { assignCrews } from '../sim/family';
import { raise } from '../sim/events';
import { yearOf } from '../sim/calendar';
import { dealOf, forceOf, groundOf, holderOf, mine, needWord, placesOn, preOf, seePre, sideOf, shutShare, trustWord, BREATH } from '../sim/force/kit';
import { comeToTerms, precinctsMonthly, strike, termsFor } from '../sim/force/precinct';
import { give, givesFor } from '../sim/force/collar';
import { ask, servicesFor } from '../sim/force/services';
import { answerHunt, copKilled, huntMonthly, huntOn, huntOpts } from '../sim/force/hunt';
import { policeResponse } from '../sim/force/response';
import { movesOn, moveOn, othersMove } from '../sim/force/moves';
import { chairMonthly, chanceOf, raceAct, raceActs, raceOn } from '../sim/force/chair';
import { fillSeat as fillOffice, vacate } from '../sim/seats';
import { crackdownOn } from '../sim/crackdown';
import type { ForceSide, Person, Seat } from '../sim/types';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 6), show = process.argv.includes('show');
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const read = (where: string, s: string | undefined) => { if (s) { lint(slips, where, s); if (show) console.log(`        [${where}] ${s}`); } return s ?? ''; };

function game(rank: 'soldier' | 'capo' | 'boss', sd = seed) {
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed: sd } as never });
  const w = host.w!, c = host.c!;
  w.player.auto = true;
  for (let i = 0; i < 6; i++) host.step(60);
  w.player.auto = false; w.pending = [];
  const pl = w.people[w.player.charId], o = w.outfits[pl.outfitId!];
  if (pl.rank !== 'boss') {
    pl.rank = 'soldier'; pl.sponsor = undefined; pl.standing = 45;
    if (!pl.traits.includes('made')) pl.traits.push('made');
    if (rank !== 'soldier') fillSeat(c, o, rank, pl, true);
    assignCrews(c, o);
  }
  pl.wealth = 20000; o.cash = Math.max(o.cash, 40000); w.player.ap = 8; pl.cheat = { immortal: true };
  return { host, w, c, pl, o };
}
type G = ReturnType<typeof game>;
/** Answers the top letter of a kind with one option, and reads all of it. */
function answer(g: G, kind: string, key?: string): string {
  const held = g.w.director?.held.findIndex((x) => x.kind === kind) ?? -1;
  if (held >= 0) { const x = g.w.director!.held.splice(held, 1)[0]; g.w.pending = g.w.pending.filter((d) => d.kind === kind); raise(g.c, kind, x.ctx, true); }
  const d = g.w.pending.find((x) => x.kind === kind);
  if (!d) return '';
  read(`${kind}: title`, d.title); read(kind, d.text);
  for (const x of d.options) { read(`${kind} option`, x.label.replace(/^[“"]/, '').replace(/^\([A-Z][a-z]+\) [“"]?/, '')); read(`${kind} hint`, x.hint); }
  const k = key ?? d.options.find((x) => !x.off)!.key;
  const out = g.host.command({ c: 'decide', id: d.id, key: k });
  return read(`${kind} > ${k}`, typeof out === 'string' ? out : (out as { text?: string } | undefined)?.text);
}
/** Puts a captain of one of the three sides behind a desk. */
function make(h: Person, side: ForceSide) {
  h.traits = h.traits.filter((t) => t !== 'honest' && t !== 'crooked' && t !== 'climber');
  h.traits.push(side === 'school' ? 'honest' : side === 'front' ? 'climber' : 'crooked');
}

{
  const g = game('boss'); const { w, c, pl, o } = g, m = mine(w)!;
  const s = groundOf(w, m).find((x) => x.places.length >= 2)!.s, h = () => holderOf(w, s)!;
  console.log(`A1. the captain, and his terms: ${s.title}, ${placesOn(w, o.id, s).length} places`);
  for (const side of ['friday', 'front', 'school'] as const) {
    make(h(), side);
    const t = termsFor(w, s, o);
    say(sideOf(h()) === side && (side === 'school') === (t.pay === 0) && t.rules.length > 0, `${side}: ${t.pay} a month`, t.rules.join(', '));
    for (const key of side === 'school' ? ['take', 'try', 'later'] : side === 'friday' ? ['take', 'haggle', 'arrests', 'later'] : ['take', 'haggle', 'later']) {
      make(h(), side); preOf(w, s).deal = undefined; delete s.payroll[o.id]; w.pending = [];
      raise(c, 'fp_terms', { seat: s.id }, true);
      const out = answer(g, 'fp_terms', key);
      say(out.length > 0 && (key === 'take' || key === 'arrests' ? !!dealOf(w, s) : key === 'later' ? !dealOf(w, s) : true), `${side}, ${key}`, dealOf(w, s) ? `${dealOf(w, s)!.pay} a month, trust ${Math.round(dealOf(w, s)!.trust)}` : 'no terms');
    }
  }
  console.log('A2. a man for downtown');
  for (const side of ['friday', 'front'] as const) {
    make(h(), side); s.payroll = {}; preOf(w, s).deal = undefined; comeToTerms(c, s, o, 100, ['blood'], 50);
    for (const x of givesFor(w, s)) {
      w.player.cool = {}; preOf(w, s).need = 80; dealOf(w, s)!.trust = 50; w.favours = w.favours.filter((f) => f.debtor !== h().id);
      read('give', x.label); read('give hint', x.hint); x.subs?.forEach((y) => { read('sub', y.label); read('sub hint', y.hint ? y.hint.charAt(0).toUpperCase() + y.hint.slice(1) : undefined); });
      if (x.block) { console.log(`       ${x.key}: ${x.block}`); continue; }
      const out = read(`give ${x.key}`, give(c, s, x.key, x.subs?.[0]?.key));
      say(out.length > 0 && (x.key === 'gift' || preOf(w, s).need < 80) && dealOf(w, s)!.trust > 50, `${side}: ${x.key}`, `need 80 to ${Math.round(preOf(w, s).need)}, trust 50 to ${Math.round(dealOf(w, s)!.trust)}, owes ${w.favours.filter((f) => f.debtor === h().id && f.status === 'open').map((f) => f.size).join() || 'nothing'}`);
    }
    for (const key of ['own', 'nobody', 'rival', 'headline', 'no']) {
      w.player.cool = {}; preOf(w, s).need = 80; dealOf(w, s)!.trust = 50; w.pending = []; w.favours = w.favours.filter((f) => f.debtor !== h().id);
      raise(c, 'fp_need', { seat: s.id }, true);
      if (!w.pending[0]?.options.some((x) => x.key === key && !x.off)) continue;
      say(answer(g, 'fp_need', key).length > 0, `${side} asks, ${key}`);
    }
  }
  console.log('A3. the word before a raid');
  for (const how of ['call', 'beat', 'smell'] as const) for (const key of how === 'smell' ? ['shut', 'move', 'ring', 'let'] : ['clear', 'leave', 'door', 'party', 'bar', 'let']) {
    if (key === 'bar') { pl.skills.nerve = 18; pl.skills.presence = 5; } else { pl.skills.nerve = 9; pl.skills.presence = 14; }
    make(h(), 'friday'); w.player.cool = {}; w.pending = []; preOf(w, s).need = 70; w.favours = w.favours.filter((f) => f.debtor !== h().id);
    for (const v of w.venues) if (v.owner === o.id) v.closedUntil = undefined;
    for (const q of members(w, o)) if (!q.inside) q.prisonUntil = undefined;
    raise(c, 'fp_raid', { seat: s.id, places: placesOn(w, o.id, s).slice(0, 2).map((v) => v.id).join(','), how, aimed: key === 'let' ? 1 : 0 }, true);
    if (!w.pending[0]?.options.some((x) => x.key === key && !x.off)) { console.log(`       ${how}: ${key} is not offered`); continue; }
    say(answer(g, 'fp_raid', key).length > 0, `${how}, ${key}`, `${Math.round(shutShare(w, o) * 100)}% of the places shut`);
    w.pending = [];
  }
  console.log('A4. he keeps count, and the desk changes hands');
  for (const rule of ['blood', 'dope', 'noise', 'badge', 'season'] as const) for (const key of ['pay', 'man', 'sorry', 'shrug']) {
    make(h(), 'friday'); s.payroll = {}; preOf(w, s).deal = undefined; w.player.cool = {}; comeToTerms(c, s, o, 100, [rule], 50); w.pending = [];
    strike(c, s, rule, rule === 'blood' ? 'Sal Moretti' : '');
    if (rule !== 'blood' && key !== 'shrug') { answer(g, 'fp_strike', 'sorry'); continue; }
    say(answer(g, 'fp_strike', key).length > 0, `${rule}: ${key}`, `${dealOf(w, s)?.strikes} on the count`);
  }
  for (const key of ['amends', 'hard']) {
    s.payroll = {}; preOf(w, s).deal = undefined; comeToTerms(c, s, o, 100, ['blood', 'dope', 'noise'], 50);
    for (const r of ['blood', 'dope', 'noise'] as const) { w.pending = []; strike(c, s, r); }
    say(!dealOf(w, s) && answer(g, 'fp_over', key).length > 0, `three times, and it is over: ${key}`);
  }
  for (const key of ['card', 'look', 'wait']) { w.pending = []; raise(c, 'fp_newcap', { seat: s.id, old: w.people[w.player.charId].id, had: key === 'card' ? 1 : 0 }, true); say(answer(g, 'fp_newcap', key).length > 0, `a new man: ${key}`); }
  console.log('A5. what they can be asked for');
  const chair = w.seats!.find((x) => x.kind === 'commissioner')!, det = w.seats!.find((x) => x.kind === 'detectives')!, vice = w.seats!.find((x) => x.kind === 'vice')!;
  s.payroll = {}; preOf(w, s).deal = undefined; comeToTerms(c, s, o, 100, ['blood'], 85);
  const man = members(w, o).find((q) => q.id !== pl.id && q.rank !== 'boss')!; man.prisonUntil = w.day + 60; man.inside = undefined;
  for (const x of [s, chair, det, vice]) {
    const q = holderOf(w, x)!; make(q, 'friday');
    for (const sv of servicesFor(w, q)) {
      read('ask', sv.label); read('ask hint', sv.hint); sv.pays.forEach((p) => read('pay', p.label)); sv.subs?.forEach((y) => read('sub', y.label));
      const p = sv.pays.find((y) => !y.block);
      if (sv.block || !p) { console.log(`       ${x.kind}: ${sv.key} is closed: ${sv.block ?? sv.pays.map((y) => y.block).join(' / ')}`); continue; }
      say(read(`ask ${sv.key}`, ask(c, q, sv.key, p.key, sv.subs?.[0]?.key)).length > 0, `${x.kind}: ${sv.key}`, `${p.label}, size ${sv.size}`);
      if (sv.key === 'blind') say(policeResponse(w, s.hoods[0], o.id).blind, 'and it is felt when somebody telephones', policeResponse(w, s.hoods[0], o.id).word);
    }
  }
  read('needs', needWord(80)); read('trusts', `He ${trustWord(80)}.`);
}

{
  console.log('A7. what can be done to a policeman');
  const kinds = ['captain', 'vice', 'detectives', 'commissioner'] as const;
  for (const key of ['dig', 'squeeze', 'tale', 'moved', 'ruin', 'shame', 'hurt', 'kill']) for (let i = 0; i < 4; i++) {
    const g = game('boss', seed + 3 + i); const { w, c, pl, o } = g, m = mine(w)!;
    const s = kinds[i] === 'captain' ? groundOf(w, m).find((x) => x.places.length)!.s : w.seats!.find((x) => x.kind === kinds[i])!, h = holderOf(w, s)!;
    make(h, i % 3 === 1 ? 'front' : 'friday');
    w.crackdowns = []; w.brew = undefined; if (w.force) { w.force.hunt = undefined; w.force.race = undefined; }
    if (key === 'squeeze' || key === 'ruin') h.secrets.push({ id: 1e6 + i, kind: (['affair', 'second_family', 'debt', 'vice'] as const)[i], day: w.day, severity: 3, knownBy: [pl.id] });
    if (key === 'moved') { const q = w.seats!.find((x) => x.kind === 'mayor')!; q.payroll[o.id] = 100; }
    const mv = movesOn(w, s).find((x) => x.key === key);
    if (!mv) { if (key !== 'squeeze') console.log(`       ${kinds[i]}: ${key} is not offered`); continue; }
    read('move', mv.label); read('move hint', mv.hint); mv.subs?.forEach((y) => read('sub', y.label));
    if (mv.block) { console.log(`       ${kinds[i]}: ${key} is closed: ${mv.block}`); continue; }
    const out = read(`move ${key}`, moveOn(c, s, key, mv.subs?.[0]?.key));
    say(out.length > 20, `${kinds[i]}: ${key}`, `${mv.odds ?? mv.subs?.[0]?.hint ?? ''}; ${holderOf(w, s)?.id === h.id ? 'he keeps the desk' : `the desk has ${holderOf(w, s) ? sideOf(holderOf(w, s)!) : 'nobody'}`}${w.force!.race ? ', and there is a race' : ''}${huntOn(w) ? ', and a manhunt' : ''}`);
    for (const e of w.chronicle.slice(-6)) read('paper', e.text);
    for (let k = 0; k < 3; k++) othersMove(c);
    read('log', w.force?.log[w.force.log.length - 1]?.text);
    w.pending = []; g.host.step(35); if (w.pending.some((d) => d.kind === 'fp_newcap')) answer(g, 'fp_newcap', 'wait');
  }
}
{
  console.log('A8. the fight for the chair');
  const plays = ['0', '1', '2', 'all', 'out'], turns = ['own', 'rival', 'money', 'buy', 'swap', 'no'];
  for (const rank of ['boss', 'capo', 'soldier'] as const) for (let i = 0; i < 5; i++) {
    const g = game(rank, seed + 20 + i); const { w, c } = g, s = w.seats!.find((x) => x.kind === 'commissioner')!;
    w.pending = []; if (w.force) { w.force.race = undefined; w.force.hunt = undefined; }
    // a captain he knows is in it, so that a smaller man hears of it too
    const own = groundOf(w, mine(w)!).find((x) => x.places.length)?.s ?? groundOf(w, mine(w)!)[0].s; make(holderOf(w, own)!, 'friday'); comeToTerms(c, own, g.o, 60, ['blood'], 50); own.since = w.day - 9000; holderOf(w, own)!.skills.presence = 20; holderOf(w, own)!.skills.cunning = 20;
    vacate(c, s, ['died', 'retired', 'resigned', 'removed', 'jailed'][i]); fillOffice(c, s, 'appointed');
    const r = raceOn(w);
    if (!r) { say(false, 'a race opens'); continue; }
    const letter = w.pending.find((d) => d.kind === 'fp_race') ?? w.director?.held.find((d) => d.kind === 'fp_race');
    if (!letter) { say(rank !== 'boss', `${rank}: hears of it, and has no part in it`, r.men.map((x) => x.side).join(', ')); continue; }
    const key = plays[i] === 'all' || plays[i] === 'out' ? plays[i] : `b:${r.men[Math.min(Number(plays[i]), r.men.length - 1)].id}`;
    const before = r.men.map((x) => Math.round(chanceOf(r, x.id) * 100)).join('/');
    say(answer(g, 'fp_race', key).length > 0, `${rank}: ${plays[i]}`, `${r.men.map((x) => x.side).join(', ')}; ${before} to ${r.men.map((x) => Math.round(chanceOf(r, x.id) * 100)).join('/')}`);
    for (const x of r.men) for (const a of raceActs(w, x.id)) { read('race act', a.label); read('race act hint', a.hint); if (!a.block) { w.player.cool = {}; read(`race ${a.key}`, raceAct(c, x.id, a.key)); } }
    for (let k = 0; k < 5 && raceOn(w); k++) { w.day += 30; w.pending = []; chairMonthly(c); if (w.pending.some((d) => d.kind === 'fp_race_turn')) { const d = w.pending.find((y) => y.kind === 'fp_race_turn')!; const ks = turns.filter((t) => d.options.some((y) => y.key === t && !y.off)); answer(g, 'fp_race_turn', ks[i % ks.length]); } }
    say(!raceOn(w) && !!holderOf(w, s), `${rank}: somebody has the chair`, `${sideOf(holderOf(w, s)!)}`);
    const d = w.pending.find((y) => y.kind === 'fp_race_end');
    if (d) { const ks = d.options.filter((y) => !y.off); answer(g, 'fp_race_end', ks[i % ks.length].key); }
    for (const e of w.chronicle.slice(-8)) read('paper', e.text);
    w.pending = []; g.host.step(35); while (w.pending.some((y) => y.kind === 'fp_newcap')) answer(g, 'fp_newcap', 'wait');
  }
}

for (const rank of ['soldier', 'boss'] as const) {
  console.log(`A6. a dead policeman, as a ${rank}`);
  for (const who of ['me', 'mine', 'theirs', 'nobody'] as const) for (const key of ['give', 'lean', 'away', 'stand', 'dirt', 'wear', 'who', 'shut', 'sit']) {
    const g = game(rank, seed + (who === 'me' ? 0 : 1)); const { w, c, pl, o } = g;
    const other = Object.values(w.outfits).find((x) => !x.dissolved && x.id !== o.id && members(w, x).length > 4)!;
    const by = who === 'me' ? pl : who === 'mine' ? members(w, o).find((x) => x.id !== pl.id && x.rank !== 'boss' && !isInside(w, x) && x.houseId !== pl.houseId)! : members(w, other).find((x) => x.rank === 'associate' || x.rank === 'soldier')!;
    w.crackdowns = []; w.brew = undefined; if (who === 'mine') by.pledge = { to: pl.id, since: w.day, last: w.day };
    const hunt = copKilled(c, { hood: pl.hood, outfit: who === 'theirs' || who === 'nobody' ? other.id : o.id, by });
    if (!hunt) { say(false, 'a hunt'); continue; }
    if (who !== 'nobody') hunt.known = true;
    hunt.dirty = true;
    w.pending = []; raise(c, 'fp_hunt', { id: hunt.id, n: 1 }, true);
    const opt = huntOpts(w).find((x) => x.key === key);
    if (key !== 'sit' && (!opt || opt.block)) continue;
    const letter = w.pending[0]?.options.some((x) => x.key === key && !x.off);
    if (letter) say(answer(g, 'fp_hunt', key).length > 0, `${who}: ${key}`, huntOn(w) ? 'still on' : `over: ${w.force!.past![0].how}`);
    else { read('hunt opt', opt!.label); read('hunt opt hint', opt!.hint); say(read(`hunt ${key}`, answerHunt(c, key, opt!.subs?.[0]?.key)).length > 0, `${who}: ${key}, from the page`, huntOn(w) ? 'still on' : `over: ${w.force!.past![0].how}`); }
    for (let i = 0; i < 10 && huntOn(w); i++) { w.day += 30; w.pending = []; huntMonthly(c); if (w.pending.some((d) => d.kind === 'fp_hunt_boss')) answer(g, 'fp_hunt_boss', ['train', 'stand', 'money', 'let'][i % 4]); if (w.pending.some((d) => d.kind === 'fp_hunt')) answer(g, 'fp_hunt', 'sit'); }
    if (huntOn(w)) say(false, 'every hunt ends');
    for (const e of w.chronicle) if (e.kind === 'hunt') read('paper', e.text);
  }
}

for (const rank of ['soldier', 'capo', 'boss'] as const) {
  const g = game(rank); const { host, w, pl, o } = g;
  console.log(`B. ${years} years as a ${rank}`);
  const seen: Record<string, number> = {}; let blows = 0, last = -999, tight = 9999, worst = 0, two = 0;
  for (let day = 0; day < years * 365 && isAlive(pl) && pl.outfitId === o.id && !o.dissolved; day += 10) {
    host.step(10);
    for (let k = 0; k < 60 && w.pending.length; k++) {
      const d = w.pending[0], ours = d.kind.startsWith('fp_');
      if (ours) seen[d.kind] = (seen[d.kind] ?? 0) + 1;
      if (d.kind === 'fp_raid') { tight = Math.min(tight, d.day - last); last = d.day; blows++; }
      const open = d.options.filter((x) => !x.off);
      const key = (open[(w.day + k * 7 + blows) % open.length] ?? d.options[0]).key;
      if (ours) answer(g, d.kind, key); else host.command({ c: 'decide', id: d.id, key });
      if (w.pending[0]?.id === d.id) w.pending.shift();
    }
    pl.wealth = Math.max(pl.wealth, 4000); w.player.ap = 8;
    if (!crackdownOn(w, o.id)) worst = Math.max(worst, shutShare(w, o));
    if (crackdownOn(w, o.id) && huntOn(w)?.outfit === o.id) two++;
    read('log', w.force?.log[w.force.log.length - 1]?.text);
  }
  for (const e of w.chronicle.slice(-500)) if (e.kind === 'hunt' || e.kind === 'raid' || e.kind === 'law') read('paper', e.text);
  const m = mine(w), ds = m ? groundOf(w, m) : [];
  console.log(`       ${yearOf(w.day)}: letters ${Object.entries(seen).map(([k, x]) => `${k.slice(3)} ${x}`).join(', ') || 'none'}; ${ds.length} precincts, ${ds.filter((x) => dealOf(w, x.s)).length} on terms; ${w.metrics.crackdowns} raids in the city`);
  say(blows < 2 || tight >= BREATH - 10, 'a breath between one blow and the next', blows < 2 ? `${blows} raids` : `${tight} days at the least`);
  say(two === 0, 'never a squad and a manhunt on him at once');
  console.log(`       at the worst ${Math.round(worst * 100)}% of his places were shut`);
}
void forceOf; void seePre; void precinctsMonthly; void P; type _S = Seat;
failures += report(slips);
console.log(failures ? `force: ${failures} problems` : 'force: all well');
process.exit(failures ? 1 : 0);
