// What the player does about a supply line: joins two places, takes them apart, says who carries, says who else may buy, and now and then sends
// everything that he can get hold of down it at once.
import { anew } from '../again';
import { CARGO, LINE_WAYS, LOAD, LONGEST, WAYS_FROM, linkOf, type LineWay } from '../data/links';
import { NAME_MOVES } from '../data/named';
import { RACKETS } from '../data/rackets';
import { close, handsFor, inHand, postBar, takeUp } from '../house';
import { infl } from '../kit';
import { mayRun, racketsAt, setPlace } from '../ground';
import { addHeat as eyesOn } from '../law';
import { members } from '../outfits';
import { usualGross } from '../street';
import { first, He, he, him, nm } from '../text';
import type { Person, RacketKind, Venue, World } from '../types';
import { chron, isAlive, isInside, noHours, P, skill, spendHours, type Ctx } from '../world';
import { attention, cap, carrier, carries, cutAt, jointParts, lineAt, lineBy, linesOf, linkAt, nameOf, place, shut, stands, working } from './line';
import { known, makeMove, namesOn, perk } from './named';
import type { SupplyLine } from './types';

const me = (w: World): Person => w.people[w.player.charId];
const lim = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const $ = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const round = (n: number) => (n >= 1000 ? Math.round(n / 50) * 50 : Math.max(10, Math.round(n / 10) * 10));

/** Why he can't touch any of it today. */
export function lockedOut(w: World): string | undefined {
  const pl = me(w);
  if (!pl || !isAlive(pl) || pl.outfitId === null) return 'You have no places to join up.';
  if (isInside(w, pl)) return 'You are locked up. It will wait.';
  return pl.rank === 'boss' && w.player.delegate?.street ? 'Your underboss sees to the street.' : undefined;
}

// ---------------------------------------------------------------- joining

/** The lines as they would be with these two joined. */
export function joined(w: World, a: number, b: number): SupplyLine[] {
  const la = lineAt(w, a), lb = lineAt(w, b), j = { since: w.day, run: 0 };
  const one: SupplyLine = { ...(la ?? lb ?? { id: w.player.supply?.next ?? 1, since: w.day }), v: [...(la?.v ?? [a]), ...(lb?.v ?? [b])], j: [...(la?.j ?? []), j, ...(lb?.j ?? [])] };
  return [...linesOf(w).filter((l) => l !== la && l !== lb), one];
}
export const joinCost = (w: World, a: Venue, b: Venue) => round(45 * (a.tier + b.tier) * infl(w));
/** Why the first can't be made to send to the second. */
export function joinBar(w: World, a: Venue, b: Venue): string | undefined {
  const la = lineAt(w, a.id), lb = lineAt(w, b.id);
  if (a.id === b.id || !mayRun(w, a) || !mayRun(w, b)) return 'Not possible.';
  if (!linkOf(a.racket, b.racket)) return 'Neither has anything that the other wants.';
  if (!close(w, a.hood, b.hood)) return 'They are too far apart. It has to be the same neighbourhood, or the next one.';
  if (la && la.v[la.v.length - 1] !== a.id) return `${cap(a.name)} sends to somewhere already.`;
  if (lb && lb.v[0] !== b.id) return `${cap(b.name)} is supplied already.`;
  if (la && la === lb) return 'It would go round in a circle.';
  if ((la?.v.length ?? 1) + (lb?.v.length ?? 1) > LONGEST) return `Nobody can keep more than ${LONGEST} places in a row in his head.`;
  if (la?.load || lb?.load) return 'There is a load on the road.';
  const on = w.venues.filter((v) => (inHand(v) && !v.book!.auto && v.pit === undefined && v.owner === me(w).outfitId) || v.id === a.id || v.id === b.id);
  if (attention(w, joined(w, a.id, b.id), on) > Math.max(handsFor(me(w)), attention(w))) return 'That is more than you can keep your eye on. Let another place tick over first.';
  return undefined;
}
/** What the two of them, and everything on the line with them, would take in a month if they were joined. */
export function joinGain(w: World, a: Venue, b: Venue): number {
  const lines = joined(w, a.id, b.id), vs = lines[lines.length - 1].v.map((id) => place(w, id)!), sum = () => vs.reduce((n, v) => n + usualGross(w, v), 0);
  const was = sum(), had = w.player.supply, books = [a, b].map((v) => v.book);
  w.player.supply = { next: 1, ...had, lines };
  for (const v of [a, b]) if (!inHand(v) || v.book!.auto) v.book = { ...(v.book ?? takeUp.blank(w)), on: true, auto: undefined };
  const now = sum();
  w.player.supply = had; a.book = books[0]; b.book = books[1];
  return Math.round(now - was);
}
function join(c: Ctx, a: Venue, b: Venue): string {
  const { w } = c, bar = joinBar(w, a, b), cost = joinCost(w, a, b), pl = me(w), k = linkOf(a.racket, b.racket)!;
  if (bar) return bar;
  if (pl.wealth < cost) return `It takes ${$(cost)} to set up, and you haven't got it.`;
  if ((w.player.ap ?? 0) < 1) return noHours(1);
  spendHours(w, 1); pl.wealth -= cost; (w.ledger ??= []).push({ day: w.day, line: `joining ${a.name} to ${b.name}`, amount: -cost });
  for (const v of [a, b]) takeUp(c, v);
  const lines = joined(w, a.id, b.id), s = (w.player.supply ??= { lines: [], next: 1 }), l = lines[lines.length - 1];
  if (l.id === s.next) s.next++;
  s.lines = lines; if (s.loose) s.loose = s.loose.filter((x) => !l.v.includes(x));
  return anew(c, 'sup.join', {
    goods: [`The first of it went across on Tuesday, under a tarpaulin. ${cap(b.name)} has cleared a shelf.`, `There's a truck at the back of ${a.name} that everybody has agreed not to notice.`],
    people: [`Somebody at ${a.name} says "I know a place", and at ${b.name} they're expected.`, `The first six walked over on Friday. Two of them asked if there was a map.`],
    word: [`It goes across in a folded newspaper, on the page with the crossword.`, `A boy runs over with it at four o'clock. He's been told that it's a recipe.`],
  }[k.sort]) + ` ${cap(a.name)} sends to ${b.name} now: ${k.what}.`;
}

// ---------------------------------------------------------------- who carries

/** Anybody who could take it across: men with nothing else on, and whoever minds or stands in either of the two already. */
export function couldCarry(w: World, l: SupplyLine, i: number): Person[] {
  const pl = me(w), k = linkAt(w, l, i), a = place(w, l.v[i]), b = place(w, l.v[i + 1]); if (!k || !a || !b || pl.outfitId === null) return [];
  const ok = (x: Person | undefined): x is Person => !!x && isAlive(x) && x.id !== pl.id && !isInside(w, x) && !carries(w, x.id);
  const there = [a, b].flatMap((v) => [v.pit, v.manager, ...Object.values(v.book?.posts ?? {})]).map((id) => P(w, id)).filter(ok).filter((x) => x.rank !== 'capo' && x.rank !== 'boss' && x.rank !== 'underboss' && x.rank !== 'consigliere');
  return [...new Set([...there, ...members(w, w.outfits[pl.outfitId]).filter((x) => ok(x) && !postBar(w, b, x))])].sort((x, y) => skill(y, CARGO[k.sort].skill) - skill(x, CARGO[k.sort].skill) || x.id - y.id).slice(0, 8);
}
function carry(c: Ctx, l: SupplyLine, i: number, who?: number): string {
  const { w } = c, k = linkAt(w, l, i);
  if (!k || !l.j[i]) return 'Not possible.';
  if (who === undefined) { l.j[i].who = undefined; return ''; }
  const x = couldCarry(w, l, i).find((p) => p.id === who); if (!x) return `${P(w, who) ? He(P(w, who)!) : 'He'} can't do it.`;
  l.j[i].who = x.id;
  const both = stands(w, l.v[i], x.id) || stands(w, l.v[i + 1], x.id);
  return anew(c, 'sup.carry', [`${nm(x)} takes it across from now on. ${He(x)} has bought a hat for it.`, `${nm(x)} walked the way twice, and picked the side of the street with fewer windows.`, `"What do I say if somebody asks?" said ${first(x)}. You told ${him(x)} to say that it was laundry.`]) + (both ? ` ${He(x)} does it as well as what ${he(x)} did before.` : '');
}

// ---------------------------------------------------------------- everything at once

/** What it costs to fill the truck. */
export const stakeOf = (w: World, l: SupplyLine): number => round(l.v.reduce((n, id) => { const v = place(w, id); return n + (v ? usualGross(w, v) : 0); }, 0) * LOAD.stake);
/** What each joint multiplies it by, and how long before there can be another. */
export const growsBy = (w: World, l: SupplyLine): number => perk(namesOn(w, l), 'grows') ?? LOAD.grows;
export const restOf = (w: World, l: SupplyLine): number => perk(namesOn(w, l), 'rest') ?? LOAD.rest;
/** The chance that it gets across the joint it is at. */
export function loadOdds(w: World, l: SupplyLine, i: number): number {
  const k = linkAt(w, l, i), to = place(w, l.v[i + 1]); if (!k || !to || shut(w, to) || shut(w, place(w, l.v[i]))) return 0;
  const who = carrier(w, l, i), parts = jointParts(w, l, i), more = perk(namesOn(w, l), 'load') ?? 0;
  return lim(0.46 + more + (who ? skill(who, CARGO[k.sort].skill) * 0.022 : 0) + parts[2].n * 0.6 + parts[4].n * 1.2 - to.heat / 260 - w.hoodState[to.hood].heat / 500, 0.2, 0.94);
}
export function loadBar(w: World, l: SupplyLine): string | undefined {
  if (l.load) return 'There is one on the road.';
  if (l.v.length < WAYS_FROM || working(w, l) < l.j.length) return `It takes a line of ${WAYS_FROM} places or more, with all of it working.`;
  if ((l.rest ?? 0) > w.day) return `Not for ${weeks(l.rest! - w.day)}. Everybody is still putting things back.`;
  return me(w).wealth < stakeOf(w, l) ? 'You haven\'t got the money to fill it.' : undefined;
}
export const weeks = (d: number) => { const n = Math.max(1, Math.round(d / 7)); return n === 1 ? 'a week' : `${n} weeks`; };
const book = (w: World, line: string, amount: number) => { me(w).wealth += amount; (w.ledger ??= []).push({ day: w.day, line, amount }); };
const said = (w: World, text: string) => { const pl = me(w); chron(w, { kind: 'action', text, people: [pl.id], houses: [pl.houseId], weight: 1, public: false }); return text; };
function start(c: Ctx, l: SupplyLine): string {
  const { w } = c, bar = loadBar(w, l), n = stakeOf(w, l);
  if (bar) return bar;
  if ((w.player.ap ?? 0) < LOAD.hours) return noHours(LOAD.hours);
  spendHours(w, LOAD.hours); book(w, `a big load at ${place(w, l.v[0])!.name}`, -n);
  l.load = { at: 0, worth: n, stake: n, said: [] };
  return `Everything that you could lay your hands on is at ${place(w, l.v[0])!.name}, and the back door won't shut. It cost you ${$(n)}. Somebody has to say go.`;
}
const OVER = {
  goods: ['It went across in a bread van, behind the bread. {b} has it.', '{who} drove so slowly that a hearse went past. It is at {b}, and nothing is broken.', 'A policeman held up the traffic to let it through. It is at {b}.', 'It rained, and nobody looks at a truck in the rain. {b} has all of it.'],
  people: ['They walked over in twos, like a school. Every one of them is at {b}.', '{who} told them there was a singer. There is one at {b} now, and he is doing his best.', 'Half of {a} stood up at once and put its coat on. {b} has had to borrow chairs.', 'It took three taxis and a man with a barrow. They are all at {b}, and nobody has asked for his hat back.'],
  word: ['It went over in a boy\'s shoe. {b} had it before the kettle boiled.', '{who} said it once, in a doorway, and {b} wrote it on a cuff.', 'It crossed the street inside a loaf. {b} has the loaf, and the rest of it.', 'It was read out over the telephone as a list of hymns. {b} has every number.'],
};
const LOST = {
  goods: ['Two men with lanterns were waiting at the corner, and they knew which truck. All of it is gone.', 'The axle went in the middle of the avenue. By the time {who} was back with a jack, the neighbourhood had unloaded it for you.', 'A sergeant lifted the tarpaulin, and then he lifted his whistle. All of it is in the station house, and so was the driver till noon.'],
  people: ['Somebody at the front of them saw his brother-in-law, who is a detective. They went home by nine different ways.', 'They got as far as the church, and there was a mission on, with soup. You\'ve lost the lot of them to the soup.', 'There was a fight on the pavement about who was next. The police came for it, and took names, and everybody had one.'],
  word: ['The boy stopped to watch a fire, and left it on a wall. The wall has been searched.', 'It was heard by one more person than it was said to. They have changed all of it, and it is worth nothing.', '{who} wrote it down to be sure of it. The paper is in an envelope now, with a number on the envelope.'],
};
function send(c: Ctx, l: SupplyLine): string {
  const { w, rng } = c, x = l.load; if (!x) return 'There is nothing on the road.';
  const i = x.at, k = linkAt(w, l, i), a = place(w, l.v[i]), b = place(w, l.v[i + 1]), p = loadOdds(w, l, i);
  if (!k || !a || !b || !p) return 'There is no way through at the moment. Sell it where it is.';
  const who = carrier(w, l, i), ok = rng.chance(p), text = (t: string) => cap(t.replace('{who}', who ? nm(who) : 'the driver').replace('{a}', a.name).replace('{b}', b.name).replace(/\. ([a-z])/g, (_, s: string) => `. ${s.toUpperCase()}`));
  if (!ok) {
    const back = perk(namesOn(w, l), 'back') ? x.stake : 0; if (back) book(w, 'the big load that was never yours', back);
    l.load = undefined; l.rest = w.day + restOf(w, l); l.j[i].run = Math.floor(l.j[i].run * 0.7);
    b.heat = Math.min(100, b.heat + LOAD.heat); if (who) eyesOn(who, 6);
    return said(w, `${text(anew(c, `sup.lost.${k.sort}`, LOST[k.sort]))} It was worth ${$(x.worth)}.${back ? ` You put in ${$(back)}, and all of it came back, because none of it was real.` : ''}`);
  }
  x.at++; x.worth = round(x.worth * growsBy(w, l));
  const line = text(anew(c, `sup.over.${k.sort}`, OVER[k.sort])); x.said.push(line);
  if (x.at < l.j.length) return `${line} It's worth ${$(x.worth)} there.`;
  return `${line} ${sell(c, l)}`;
}
function sell(c: Ctx, l: SupplyLine): string {
  const { w } = c, x = l.load; if (!x) return 'There is nothing on the road.';
  const n = round(x.at ? x.worth : x.worth * LOAD.back), v = place(w, l.v[x.at])!, end = x.at === l.j.length;
  if (end) for (const f of namesOn(w, l)) known(w, f.key, NAME_MOVES.load);
  l.load = undefined; l.rest = w.day + restOf(w, l); book(w, `the big load, sold at ${v.name}`, n);
  return said(w, !x.at ? `You sent it all back where it came from, and they gave you ${$(n)} for it. They were very nice about it.`
    : end ? anew(c, 'sup.end', [`It went right down ${nameOf(w, l)} and out at the end, and it's ${$(n)}. You put in ${$(x.stake)}.`, `That's the whole of ${nameOf(w, l)}, from one end to the other. You put in ${$(x.stake)} and you've got ${$(n)}. Somebody is singing in the yard.`, `${$(n)}, in a box that had oranges in it. It was ${$(x.stake)} when it started.`])
      : anew(c, 'sup.early', [`You sold it at ${v.name}, for ${$(n)}, and went home. You put in ${$(x.stake)}.`, `${$(n)}, at ${v.name}, before anybody could change his mind. It was ${$(x.stake)} when it started.`]));
}

// ---------------------------------------------------------------- the way in from the page

/** join:a:b, cut:line:joint, carry:line:joint, way:line, load:line, send:line, sell:line, move:line:name, turn:place */
export function supplyAct(c: Ctx, key: string, arg?: string): string {
  const { w } = c, bar = lockedOut(w), [act, x, y] = key.split(':'), n = Number(x), i = Number(y);
  if (bar) return bar;
  if (act === 'join') { const a = place(w, n), b = place(w, i); return a && b ? said(w, join(c, a, b)) : 'Not possible.'; }
  if (act === 'turn') {
    const v = place(w, n); if (!v || !arg || !(arg in RACKETS) || !mayRun(w, v) || !racketsAt(w, v, w.outfits[v.owner!]).includes(arg as RacketKind)) return 'Not possible.';
    return setPlace(c, v.id, 'racket', arg);
  }
  const l = lineBy(w, n); if (!l) return 'It isn\'t there any more.';
  switch (act) {
    case 'cut': {
      if (!l.j[i]) return 'Not possible.';
      if (l.load) return 'There is a load on the road.';
      const a = place(w, l.v[i])!, b = place(w, l.v[i + 1])!; cutAt(w, l, i);
      return said(w, `${cap(a.name)} doesn't send to ${b.name} any more. For a few weeks somebody will still turn up at the usual time.`);
    }
    case 'carry': return carry(c, l, i, arg ? Number(arg) : undefined);
    case 'way': {
      if (!arg || !(arg in LINE_WAYS)) return 'Not possible.';
      if (l.v.length < WAYS_FROM) return `It takes ${WAYS_FROM} places in a row before anybody else has to care.`;
      l.way = arg === 'keep' ? undefined : arg as LineWay;
      return said(w, arg === 'sell' ? 'You let it be known that there might be some to spare. By Thursday there was a queue, and it was very polite.' : arg === 'under' ? 'Everything is a little cheaper at your places now. You can hear the neighbours counting.' : 'It stays between your own places from now on.');
    }
    case 'move': { const t = makeMove(c, l, y ?? ''); return t.endsWith('.') && namesOn(w, l).some((f) => t.startsWith(f.move.said)) ? said(w, t) : t; }
    case 'load': return start(c, l);
    case 'send': return send(c, l);
    case 'sell': return sell(c, l);
  }
  return 'Not possible.';
}
