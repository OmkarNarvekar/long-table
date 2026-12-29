// The bonds that come out of a night: whose money it was, the day that it's due, and what happens if he isn't there. A bond is a piece of
// paper, and paper can be sold.
import { newHouseFor } from '../../family';
import { makePerson } from '../../gen';
import { evOpt as opt, registerSpecs } from '../../events';
import { jail } from '../../prison';
import { caseFor, casesAgainst, addHeat } from '../../law';
import { He, he, him, his, nm } from '../../text';
import { age, hatred, remember } from '../../world';
import { holder } from '../desks';
import { $, acts, anew, boss, cap, era, free, has, isAlive, isInside, known, lim, loyalty, me, mine, nid, orgOf, P, pay, raise, skill, yearOf, type Ctx, type Outfit, type Person, type World, type Z } from '../kit';
import { wasAsked, whoCould } from '../room';
import { LENDERS } from './data/lenders';
import { SECURITIES } from './data/securities';
import { bailOf, jotBail, round5 } from './kit';
import type { BondV2, LenderV2 } from './types';

/** The three who'd open the door tonight. When one has died, or shut up shop, there's another by the next time. */
export function lendersNow(c: Ctx): LenderV2[] {
  const { w, rng } = c, b = bailOf(w), y = yearOf(w.day); b.lenders = b.lenders.filter((l) => free(w, P(w, l.id)) && age(w, P(w, l.id)!) < 78);
  while (b.lenders.length < 3) {
    const k = rng.pick(LENDERS.all.filter((x) => y >= (x.from ?? 0) && y <= (x.to ?? 9999) && !b.lenders.some((l) => l.kind === x.key)))!, her = pickHeritage(c), hood = rng.pick(w.hoods.filter((h) => h.heritage.includes(her)))?.id ?? me(w).hood, h = newHouseFor(c, her, hood);
    const p = makePerson(c, { sex: rng.chance(0.65) ? 'm' : 'f', age: rng.int(38, 58), heritage: her, houseId: h.id, last: h.name, hood, tier: 'full', role: 'bondsman' }); h.head = p.id; b.lenders.push({ id: p.id, kind: k.key, like: 20, kept: 0, ran: 0 });
  }
  return b.lenders;
}
const pickHeritage = (c: Ctx) => { const h = c.w.hoods.flatMap((x) => x.heritage); return c.rng.pick(h)!; };
export function sign(c: Ctx, x: Omit<BondV2, 'id' | 'day' | 'due'>): BondV2 { const { w } = c, inv = x.inv !== undefined ? caseFor(w, x.inv) : undefined, b: BondV2 = { id: nid(w), day: w.day, due: inv?.trialDay ?? w.day + c.rng.int(40, 75), ...x }; SECURITIES.get(b.on.key).given?.(c, b); bailOf(w).bonds.push(b); return b; }
const lender = (w: World, id: number) => bailOf(w).lenders.find((l) => l.id === id);
const drop = (w: World, b: BondV2) => { const x = bailOf(w); x.bonds = x.bonds.filter((q) => q !== b); };
/** How likely it is that he won't be there. */
export function mayRun(w: World, b: BondV2): number { const p = w.people[b.who], o = mine(w); return lim((0.05 + (has(p, 'coward') ? 0.1 : 0) + (has(p, 'addict') || has(p, 'gambler') ? 0.07 : 0) + (b.why === 'charge' ? 0.07 : 0) - loyalty(w, p.id, me(w).id) / 700 + (p.heat ?? 0) / 900) * SECURITIES.get(b.on.key).runs * (o && holder(w, o, 'road') ? 0.6 : 1) * (watched(w, b) ? 0.15 : 1), 0.005, 0.4); }
export const runWord = (n: number) => (n > 0.17 ? 'You\'d better watch him' : n > 0.08 ? 'He\'ll probably be there' : 'He\'ll be there');

function settle(c: Ctx, b: BondV2) {
  const { w } = c, p = w.people[b.who], l = lender(w, b.by); drop(w, b); if (b.theirs !== undefined) return;
  SECURITIES.get(b.on.key).back(c, b); if (l) { l.like = lim(l.like + 9); l.kept++; } jotBail(w, `${nm(p)} came to court. ${b.on.key === 'name' ? 'Your word was good' : `${cap(b.on.t)} came back`}.`);
}
function lose(c: Ctx, b: BondV2): string { const { w } = c, l = lender(w, b.by); drop(w, b); const t = SECURITIES.get(b.on.key).lost(c, b); if (l) { l.like = lim(l.like - 22); l.ran++; } jotBail(w, `${nm(w.people[b.who])} didn't come to court. ${t}`); return t; }

export function weekly(c: Ctx) {
  const { w, rng } = c, x = w.v2?.bail; if (!x) return;
  for (const b of x.bonds.slice()) {
    const p = w.people[b.who]; if (!isAlive(p)) { settle(c, b); continue; }
    if (b.inv !== undefined) { const inv = caseFor(w, b.inv), d = inv?.defendants?.find((q) => q.id === b.who); if (!inv || inv.phase === 'closed' || d?.verdict) { settle(c, b); continue; } }
    if (b.ran !== undefined) { if (w.day - b.ran > 30) { jotBail(w, `Nobody ever saw to it that ${nm(p)} came back.`); lose(c, b); } continue; }
    if (b.due > w.day || isInside(w, p)) continue;
    if (b.theirs !== undefined) { drop(w, b); continue; }
    if (p.id === w.player.charId || w.player.auto || !rng.chance(mayRun(w, b))) { settle(c, b); if (b.why === 'raid' && !w.player.auto && rng.chance(0.2)) pay(w, -Math.min(me(w).wealth, era(w, 12)), `a fine for ${p.first}`); continue; }
    if (w.pending.length > 3) { b.due = w.day + 7; continue; }
    b.ran = w.day; p.hiding = w.day + 90; raise(c, 'v2_bond_ran', { b: b.id, who: p.id }, true);
  }
}
/** Somebody who'd like to have a hand on one of yours, and could buy it. */
const buyer = (w: World, b: BondV2): Outfit | undefined => { const o = mine(w); return o && Object.values(w.outfits).filter((q) => !q.dissolved && q.id !== o.id && free(w, boss(w, q)) && boss(w, q)!.houseId !== me(w).houseId && ((q.grudges?.[o.id] ?? 0) > 8 || hatred(w, q.boss!, me(w).id) > 8)).sort((a, z) => (z.grudges?.[o.id] ?? 0) - (a.grudges?.[o.id] ?? 0))[0]; };
export function monthly(c: Ctx) {
  const { w, rng } = c, x = w.v2?.bail; if (!x) return; for (const l of x.lenders) l.like = lim(l.like - 0.4);
  if (w.player.auto || !free(w, me(w)) || w.pending.length > 2) return;
  for (const b of x.bonds) { const l = lender(w, b.by); if (!l || b.held !== undefined || b.theirs !== undefined || b.ran !== undefined || !free(w, w.people[b.who]) || b.who === me(w).id || b.due - w.day < 15) continue; if (!rng.chance(LENDERS.get(l.kind).sells * 0.55)) continue; const o = buyer(w, b); if (!o) continue; b.held = o.id; raise(c, 'v2_bond_sold', { b: b.id, who: b.who, by: b.by, o: o.id }); return; }
}

// ---------------------------------------------------------------- the letters

const of = (c: Ctx, x: Record<string, unknown>) => c.w.v2?.bail?.bonds.find((b) => b.id === Number(x.b));
const findOdds = (w: World) => { const o = mine(w); return lim(0.45 + (skill(me(w), 'cunning') - 9) * 0.03 + (o && holder(w, o, 'road') ? 0.25 : 0), 0.2, 0.92); };
const wordFor = (n: number) => (n > 0.75 ? 'You know where he\'d go' : n > 0.5 ? 'You\'ve got an idea' : 'You\'d be guessing');
export function wireBonds() {
  registerSpecs({
    v2_bond_ran: {
      title: (c, x) => anew(c, 'bail:ran', [`${c.w.people[Number(x.who)].first} wasn't there`, 'They called the name three times', 'An empty chair at ten o\'clock']),
      text: (c, x) => { const { w } = c, p = w.people[Number(x.who)], b = of(c, x), l = b && P(w, b.by); return `${anew(c, 'bail:rantext', [`They called ${nm(p)} at ten, and again at ten past. The clerk looked under the bench, for the exercise.`, `${nm(p)}'s bed hasn't been slept in, and the good suitcase is gone. ${He(p)} left a note for the milkman.`, `${nm(p)} had a haircut on Monday, and paid everybody back on Tuesday. On Wednesday ${he(p)} was supposed to be in court.`])} ${b ? `${l ? nm(l) : 'The bondsman'} has been round already. It's ${$(b.sum)}, and what's behind it is ${b.on.t}. You've got until the end of the week.` : ''}`; },
      options: (c, x) => { const { w } = c, b = of(c, x), n = findOdds(w); return [opt('find', 'Go and get him', `${wordFor(n)}. If he's in court by Friday, nobody loses anything.`), ...(b && b.on.key !== 'money' ? [opt('pay', `Pay the ${$(b.sum)} yourself`, 'You keep what you put up, and he keeps running.', me(w).wealth < b.sum ? 'You haven\'t got it.' : undefined)] : []), opt('lose', 'Let them take it', b ? cap(SECURITIES.get(b.on.key).label) + ', and he\'s gone.' : 'It\'s gone.')]; }, auto: () => 'lose',
      resolve: (c, x, k) => {
        const { w, rng } = c, b = of(c, x), p = w.people[Number(x.who)]; if (!b) return 'It had been settled by the time that you got there.';
        if (k === 'find' && rng.chance(findOdds(w))) { p.hiding = undefined; b.ran = undefined; settle(c, b); if (b.why === 'raid') jail(c, p, 0.15, 'being late for court'); remember(w, p.id, me(w).id, { kind: 'slight', act: 'v2_bail_fetched', w: 6 }); return anew(c, 'bail:found', [`${nm(p)} was at ${his(p)} aunt's, by the sea, in a hat. ${He(p)} had sand in ${his(p)} shoes when ${he(p)} stood up in court. The magistrate gave ${him(p)} two months for the hat.`, `You found ${him(p)} on a railway platform, buying a sandwich. You let ${him(p)} finish it. ${He(p)}'ll do two months, and everybody has got back what they put up.`]); }
        if (k === 'pay') { pay(w, -b.sum, `the bond on ${nm(p)}`); drop(w, b); const l = lender(w, b.by); if (l) l.like = lim(l.like + 4); addHeat(p, 25); return `You counted it out on the bondsman's desk. ${b.on.key === 'kin' ? 'Somebody\'s mother still has a kitchen.' : `You've got ${b.on.t} back.`} ${nm(p)} is somewhere with palm trees, or says so on the postcard.`; }
        const t = lose(c, b); addHeat(p, 25); known(w, mine(w), 0, -4); return `${k === 'find' ? 'You tried three cousins and a boat. ' : ''}${t}`;
      },
    },
    v2_bond_sold: {
      title: (c) => anew(c, 'bail:sold', ['Somebody has bought your paper', 'It\'s changed hands', 'The bond is in another drawer']),
      text: (c, x) => { const { w } = c, p = w.people[Number(x.who)], o = w.outfits[Number(x.o)], b = boss(w, o), l = P(w, Number(x.by)); return `${l ? nm(l) : 'Your bondsman'} had a debt of ${l ? his(l) : 'his'} own, and paid it with what was in the drawer. The bond on ${nm(p)} belongs to ${b ? nm(b) : 'somebody'} now, of ${o.name}. Whoever stands bail for a man can take it back. It takes one telephone call, and he's inside again by supper.\n\n${b ? nm(b) : 'He'} hasn't made the call. ${b ? He(b) : 'He'} has only let you know that ${b ? he(b) : 'he'} could.`; },
      options: (c, x) => { const { w } = c, b = of(c, x), n = b ? round5(b.sum * 0.6) : 0, who = whoCould(c, 'bench')[0]; return [opt('buy', `Buy it back: ${$(n)}`, 'It cost them half of that.', me(w).wealth < n ? 'You haven\'t got it.' : undefined), ...(who ? [opt('ask', `Ask ${nm(w.people[who.who])} to lose it`, `${who.how} One more thing that ${he(w.people[who.who])} has done for you.`)] : []), opt('steal', 'Go and get it out of their drawer', 'Tonight, while they\'re at supper. If you\'re seen, it\'s worse.'), opt('let', 'Let them ring', `${w.people[Number(x.who)].first} goes back in, and knows that you could have paid.`)]; }, auto: () => 'let',
      resolve: (c, x, k) => {
        const { w, rng } = c, b = of(c, x), p = w.people[Number(x.who)], o = w.outfits[Number(x.o)]; if (!b || !isAlive(p)) return 'It doesn\'t matter now.'; const inn = () => { drop(w, b); if (b.on.key === 'money') SECURITIES.get('money').back(c, b); if (free(w, p)) jail(c, p, 0.4, 'a bond that somebody called in'); };
        if (k === 'buy') { const n = round5(b.sum * 0.6); pay(w, -n, `a bond, from ${o.name}`); o.cash += n; b.held = undefined; return `It came round by hand, in an envelope with a flower on it. They'd ironed it.`; }
        if (k === 'ask') { const q = whoCould(c, 'bench')[0]; if (q) { const t = wasAsked(c, q.key, 'bench', `Lost the bond on ${nm(p)}`, 1.2); settle(c, b); return `They rang, and nobody could find any bond. ${t}`; } }
        if (k === 'steal') { if (rng.chance(lim(0.42 + (skill(me(w), 'cunning') - 9) * 0.035, 0.15, 0.85))) { b.held = undefined; known(w, mine(w), 3, 5); return 'It was in the second drawer, under a gun and a birthday card. You took the birthday card as well, and posted it.'; } (o.grudges ??= {})[mine(w)?.id ?? -1] = (o.grudges?.[mine(w)?.id ?? -1] ?? 0) + 10; inn(); return `There was somebody asleep in the chair, and then there wasn't. You got out by the kitchen. They made the call before you were home.`; }
        inn(); remember(w, p.id, me(w).id, { kind: 'slight', act: 'v2_bail_let', w: 12 }); return `They came for ${him(p)} at the barber's. ${He(p)} went with half of ${his(p)} face shaved.`;
      },
    },
  });
}

// ---------------------------------------------------------------- other people's paper

/** Their men who are out on a bond, and whose paper could be had. */
export function paperAbout(w: World): { p: Person; o: Outfit; price: number }[] {
  const o = mine(w), had = bailOf(w).bonds.map((b) => b.who);
  return Object.values(w.outfits).filter((q) => !q.dissolved && q.id !== o?.id).flatMap((q) => casesAgainst(w, q.id).flatMap((v) => (v.phase === 'indicted' ? (v.defendants ?? []).filter((d) => d.bail && !d.verdict && !d.cooperating && !had.includes(d.id) && free(w, w.people[d.id])).map((d) => ({ p: w.people[d.id], o: q, price: era(w, w.people[d.id].rank === 'boss' ? 900 : w.people[d.id].rank === 'capo' ? 420 : 220) })) : []))).slice(0, 8);
}
const bond = (z: Z, t: number, theirs: boolean) => bailOf(z.w).bonds.find((b) => b.id === t && (b.theirs !== undefined) === theirs);
acts('bd', {
  buy: { label: 'Buy somebody else\'s bond', hint: 'One of their men is out on bail. Whoever has the paper can put him back in.', hours: 2, tip: 'Once it\'s yours, you can send him back inside, or tear it up in front of him. He\'ll remember either.', can: (z) => (z.o && orgOf(z.w, z.o).tier <= 3 && paperAbout(z.w).length ? undefined : ''), subs: (z) => paperAbout(z.w).map((x) => ({ key: String(x.p.id), label: nm(x.p), hint: `${cap(x.o.name)}. ${$(x.price)}.` })),
    run: (z, _t, a) => { const { w, c } = z, x = paperAbout(w).find((q) => q.p.id === Number(a)); if (!x) return 'He\'s gone back in already.'; if (z.me.wealth < x.price) return `It's ${$(x.price)}, and you haven't got it.`; const l = z.rng.pick(lendersNow(c)); pay(w, -x.price, `a bond on ${nm(x.p)}`); const inv = casesAgainst(w, x.o.id).find((v) => v.defendants?.some((d) => d.id === x.p.id)); bailOf(w).bonds.push({ id: nid(w), who: x.p.id, by: l.id, sum: x.price, on: { key: 'name', t: 'a signature' }, day: w.day, due: inv?.trialDay ?? w.day + 90, why: 'charge', inv: inv?.id, theirs: x.o.id }); return `${nm(P(w, l.id)!)} knew who had it, and what that person was afraid of. You've got it in your inside pocket. ${nm(x.p)} doesn't know yet.`; } },
  call: { label: 'Make the telephone call', hint: 'He\'s inside by supper, until his trial.', hard: true, can: (z, t) => (bond(z, t, true) ? undefined : ''), run: (z, t) => { const { w } = z, b = bond(z, t, true)!, p = w.people[b.who], o = w.outfits[b.theirs!]; drop(w, b); if (free(w, p)) jail(z.c, p, Math.max(0.2, (b.due - w.day) / 365), 'a bond that somebody called in'); const d = caseFor(w, b.inv ?? -1)?.defendants?.find((q) => q.id === p.id); if (d) d.bail = false; if (p.inside && d) p.inside.pretrial = true; if (z.rng.chance(0.4)) { if (z.o) (o.grudges ??= {})[z.o.id] = (o.grudges[z.o.id] ?? 0) + 12; remember(w, p.id, z.me.id, { kind: 'slight', act: 'v2_bail_called', w: 16 }); return `They picked ${him(p)} up on ${his(p)} way to a christening. ${cap(o.name)} asked the bondsman who had the paper, and he told them.`; } return `They picked ${him(p)} up on ${his(p)} way to a christening. ${He(p)} still had the present.`; } },
  tear: { label: 'Tear it up in front of him', hint: 'He\'ll owe you, and his own people won\'t know why.', hours: 1, can: (z, t) => (bond(z, t, true) ? undefined : ''), run: (z, t) => { const { w } = z, b = bond(z, t, true)!, p = w.people[b.who]; drop(w, b); remember(w, p.id, z.me.id, { kind: 'debt', act: 'v2_bail_tore', w: 26 }); known(w, z.o, 1, 3); return `${nm(p)} watched the pieces go into the river. "What do you want?" ${he(p)} said. You said that you didn't want anything. ${He(p)}'s been thinking about it ever since.`; } },
  watch: { label: 'Have somebody sleep on his sofa', hint: 'Until the day. He won\'t go anywhere.', price: (z) => era(z.w, 14), can: (z, t) => { const b = bond(z, t, false); return !b || b.why === 'charge' && b.who === z.me.id || b.ran !== undefined ? '' : z.v.bail?.had[`w:${t}`] ? 'There\'s somebody there already.' : mayRun(z.w, b) < 0.05 ? '' : undefined; }, run: (z, t) => { const b = bond(z, t, false)!, p = z.w.people[b.who]; bailOf(z.w).had[`w:${t}`] = z.w.day; remember(z.w, p.id, z.me.id, { kind: 'bond', act: 'v2_bail_came', w: 1 }); return `He took his own pillow. ${nm(p)}'s wife has asked how long he's staying, and if he eats fish.`.replace(/'s wife/, p.spouse !== undefined ? (p.sex === 'f' ? '\'s husband' : '\'s wife') : '\'s landlady'); } },
});
export const watched = (w: World, b: BondV2) => bailOf(w).had[`w:${b.id}`] !== undefined;
