// The letters a favour goes through: somebody at the door with a trouble, a trouble at home and whom to ask about it, an offer of
// help nobody asked for, and a debt called in for one definite thing. Nobody owes anything by the end of one of these that the
// player did not say yes to. Registered at startup (see wire.ts); troubles.ts decides when they come.
import { Caller } from '../directors/caller';
import { favoursOwedBy, FAVOUR_WEIGHT, holderOf, openBetween, bookWords } from '../favours';
import { evOpt as opt, raise } from '../events';
import { ROLES } from '../data/places';
import { addHeat, addOutfitHeat } from '../law';
import { rankValue } from '../outfits';
import { seatsOf } from '../seats';
import { addHeat as hoodHeat, moveSentiment } from '../street';
import { first, He, he, him, his, nm, theirs } from '../text';
import { askPlayer, beginFor, bestWay, brokersFor, openTroubleOf, troubleAsk, waysToHelp, yesOdds, zBy, zOf, type Way } from '../troubles';
import type { DecisionOption, Favour, FavourSize, Person, Trouble, World } from '../types';
import { age, chron, ensureIndex, getRel, hatred, houseMembers, isAlive, kinLabel, P, remember, skill, type Ctx } from '../world';
import { yearOf } from '../calendar';
import { brief, CITY, civilian, CLERGY, free, GROWN, inLife, isYou, money, onWhen, ourHouse, pick, POLICE, price, titled, turfOf } from './kit';
import { PARISH } from './more';

type X = Record<string, number | string>;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const who = (c: Ctx, id: number | string | undefined): Person | undefined => (id === undefined ? undefined : c.w.people[Number(id)]);
const trouble = (c: Ctx, x: X): Trouble | undefined => (c.w.troubles ?? []).find((t) => t.id === Number(x.trouble));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const greyed = (o: DecisionOption, why: string): DecisionOption => ({ ...o, off: true, req: why });
const some = <T,>(c: Ctx, list: T[], salt = 0): T => list[(c.w.day + salt) % list.length];

// ---------------------------------------------------------------- what can be offered

export const oddsWord = (p: number | undefined) => (p === undefined || p >= 0.9 ? '' : p >= 0.75 ? ' Good odds.' : p >= 0.55 ? ' Better than even.' : p >= 0.4 ? ' Even odds.' : ' Long odds.');
export const owes = (p: Person, s: FavourSize) => (s === 'small' ? ` ${He(p)} will owe you for it.` : s === 'large' ? ` ${He(p)} will owe you a good deal.` : ` ${He(p)} will owe you ${his(p)} life.`);
/** The player's own ways of putting it right: two that take a friend or some nerve, one that takes money, and one he can't manage yet. */
export function mine(c: Ctx, t: Trouble, tail: (w: Way) => string, most = 3): DecisionOption[] {
  const all = waysToHelp(c.w, me(c), t);
  const can = all.filter((w) => !w.block);
  const paid = can.filter((w) => w.cost)[0];
  const show = new Set([...can.filter((w) => !w.cost).slice(0, paid ? most - 1 : most), ...(paid ? [paid] : [])]);
  const out = can.filter((w) => show.has(w)).map((w) => opt(w.key, w.label, `${w.hint}${oddsWord(w.odds)}${tail(w)}`));
  const shut = all.find((w) => w.block);
  if (shut && out.length < 3) out.push(greyed(opt(shut.key, shut.label, shut.hint), cap(shut.block!)));
  return out;
}
/** Somebody who owes the player could be sent instead. */
export function sent(c: Ctx, t: Trouble): DecisionOption[] {
  const b = brokersFor(c.w, me(c), t)[0];
  return b ? [opt(`by:${b.favour.id}`, `"${titled({ p: b.by })} owes me something. I will send ${him(b.by)}."`, `${He(b.by)} ${b.way.able}. That uses up what ${he(b.by)} owes you.${oddsWord(b.way.odds)}`)] : [];
}
/** How it ended, for an answer that came late. */
export function late(c: Ctx, t: Trouble | undefined): string {
  const by = who(c, t?.end?.by), z = t && zOf(c.w, t);
  if (!t?.end || !z) return 'By the time you gave an answer it had settled itself, the way half of these things do.';
  if (t.end.how === 'helped' && by && by.id !== z.who.id) return `By the time you gave an answer, ${nm(by)} had seen to it.${isYou(z) ? '' : ` ${first(z.who)} was very polite about it${ourHouse(z) ? '.' : ' when you met.'}`}`;
  if (t.end.how === 'managed') return `${first(z.who)} had found the money by then. ${He(z.who)} did not say where, and ${he(z.who)} has stopped wearing ${his(z.who)} watch.`;
  if (t.end.how === 'bad') return `You were still thinking about it when it was over.${isYou(z) ? '' : ` ${first(z.who)} says it does not matter now.`}`;
  return 'By the time you gave an answer it had settled itself, the way half of these things do.';
}

// ---------------------------------------------------------------- somebody at the door

/** What is already between the two of them, if anything is. */
export function before(c: Ctx, n: Person): string {
  const { w } = c, p = me(c);
  const f = openBetween(w, p.id, n.id), g = openBetween(w, n.id, p.id);
  if (g) return ` You owe ${him(n)} one as it is, and ${he(n)} has the manners not to say so.`;
  if (f) return ` ${He(n)} has not forgotten ${yearOf(f.day)}, when you ${bookWords(f.what, n, p.id)}. ${He(n)} said that first, to get it out of the way.`;
  const no = getRel(w, n.id, p.id)?.mems.filter((m) => m.act === 'turned_away').sort((a, b) => b.day - a.day)[0];
  if (no) return ` You sent ${him(n)} away ${yearOf(no.day) === yearOf(w.day) ? 'earlier this year' : `in ${yearOf(no.day)}`}. ${He(n)} has come back anyway.`;
  return '';
}
const trade = (p: Person) => { const r = ROLES[p.role]?.label; return !r || p.role === 'homemaker' || p.role === 'idle' || p.role === 'retired' || p.role === 'student' || p.role === 'child' ? '' : r; };
/** `n` counts the callers the player has had, so that no two in a row come up the stairs the same way. */
export function doorstep(c: Ctx, p: Person, n: number): string {
  const hood = c.w.hoods[p.hood]?.name ?? 'the block', job = trade(p), known = `${nm(p)}${job ? `, the ${job},` : ''}`;
  const hands = p.sex === 'm' ? `${his(p)} hat in ${his(p)} hands` : `${his(p)} good handbag held in front of ${him(p)}`;
  const ma = isAlive(P(c.w, me(c).mother));
  return pick([
    `${known} is at your door with ${hands}. ${He(p)} has been standing there for a while. You heard the stairs, and then nothing.`,
    `Your bell rang in the middle of supper. It was ${nm(p)} from ${hood}, who would not sit down, and then did.`,
    `${nm(p)} stopped you outside the barber's and asked if you had a minute, and then used most of the minute asking how your ${ma ? 'mother was' : 'health was'}.`,
    `${known} came up all the stairs to see you and has had to get ${his(p)} breath back. You gave ${him(p)} a glass of water and ${he(p)} thanked you for it three times.`,
    `There was a knock while you were shaving. ${nm(p)} from ${hood} said ${he(p)} could come back. ${He(p)} did not go anywhere.`,
    `${nm(p)} was in the pew behind you on Sunday and is on your step on Monday. ${He(p)} has brought a plate with a cloth over it.`,
    `${nm(p)} asked to talk to you and then could not find anywhere to do it. You walked twice round the block together. On the second lap ${he(p)} started.`,
    `${known} sent ${his(p)} name in with a boy, and waited across the street until the boy came back out and pointed.`,
    `It is raining, and ${nm(p)} is under your awning without an umbrella. ${He(p)} says ${he(p)} was passing. ${He(p)} lives four streets the other way.`,
    `${nm(p)} let two people go ahead of ${him(p)} at the counter so that ${he(p)} would be next to you when you paid.`,
  ], n);
}
export function across(p: Person, n: number): string {
  const t = titled({ p });
  if (CLERGY.has(p.role)) return pick([
    `${t} came to the house after the eleven o'clock, took his coffee black with three sugars, and looked up at your ceiling with envy.`,
    `${t} fell in beside you on the avenue. He walks quickly for a man of his size, and he was out of breath before he got to it.`,
    `${t} kept you back after Mass until the last of the old women had gone, and then until the candles were out.`,
    `${t} asked if you would look at something. You went up a ladder behind him.`,
  ], n);
  if (!inLife(p)) return pick([
    `${t} asked you to lunch and did not touch the lunch.`,
    `${t} sent a car for you, which has not happened before, and was already talking when you got in.`,
    `${t} rang you at home, after ten, and gave a different name to whoever picked up.`,
    `${t} wanted to show you the view from the ferry. Nobody has ever wanted to look at that view.`,
    `${t} shook your hand, shut the door, opened it again to see who was in the corridor, and shut it.`,
  ], n);
  return pick([
    `${t} sat down across from you at the club and moved the sugar from one side of the table to the other.`,
    `${t} walked you to your car, which ${he(p)} has never done.`,
    `${t} wanted to see you somewhere that was not the club. ${He(p)} picked a bench by the ferry and was early.`,
    `${t} asked after your health. ${He(p)} has never asked after your health.`,
    `${t} lost four hands to you on purpose and then asked if you had a minute.`,
    `${t} was in your kitchen when you got home. Whoever let ${him(p)} in had given ${him(p)} soup, and ${he(p)} had not started it.`,
  ], n);
}
export const TURNED_AWAY = (c: Ctx, n: Person): string[] => [
  `You said you were sorry. ${first(n)} said not at all, not at all, and went down the stairs holding on to the rail.`,
  `${first(n)} thanked you for your time. By Sunday the butcher had heard that you said no, and the slices were thin.`,
  `${first(n)} nodded for a while and asked whether there was anybody else you could think of. You could not think of anybody.`,
  ...(isAlive(P(c.w, n.spouse)) ? [`You said it could not be done. ${first(n)} said that was what ${his(n)} ${n.sex === 'm' ? 'wife' : 'husband'} had told ${him(n)} you would say.`] : []),
];
export const TURNED_DOWN = (n: Person): string[] => [
  `${brief(n)} said ${he(n)} understood, and paid for the coffee, and left the change.`,
  `"No, no," ${brief(n)} said. "You are right. I should not have asked." ${He(n)} went on saying it all the way to the door.`,
  `${brief(n)} shook your hand with both of ${theirs(n)}. A slap would have been easier to sit through.`,
];


// ---------------------------------------------------------------- trouble at home

export const kin = (w: World, p: Person, q: Person) => kinLabel(w, p, q);
/** The people the player could go to about it, the likeliest first, with how likely that is. */
export function patrons(c: Ctx, t: Trouble): { p: Person; way: Way; yes: number }[] {
  const { w } = c, pl = me(c), z = zOf(w, t);
  if (!z) return [];
  const ids = new Set<number>(ensureIndex(w).relsBy.get(pl.id) ?? []);
  const o = turfOf(w, pl.hood);
  if (o) for (const id of ensureIndex(w).full) { const p = w.people[id]; if (p.outfitId === o.id && (p.rank === 'boss' || p.rank === 'capo') && p.hood === pl.hood) ids.add(id); }
  for (const s of seatsOf(w)) if (s.holder !== undefined && (s.kind === 'priest' || s.kind === 'ward') && s.hoods.includes(pl.hood)) ids.add(s.holder);
  const out: { p: Person; way: Way; yes: number }[] = [];
  const own = new Set(waysToHelp(w, pl, t, false).filter((x) => !x.block).map((x) => x.key));   // no need to ask for what he can do himself
  for (const id of ids) {
    const p = w.people[id];
    if (!free(w, p) || p.houseId === pl.houseId || p.houseId === z.who.houseId || age(w, p) < GROWN || p.id === t.other || t.asked?.includes(id) || hatred(w, pl.id, id) > 25) continue;
    if (openBetween(w, pl.id, p.id)) continue;   // he owes the player already: that is a different conversation
    const way = bestWay(waysToHelp(w, p, t).filter((x) => !own.has(x.key)), p);
    if (!way) continue;
    const yes = yesOdds(w, p, { ...z, who: pl }, way);
    if (yes >= 0.25) out.push({ p, way, yes });
  }
  const seen = new Set<string>();
  return out.sort((a, b) => b.yes * (b.way.odds ?? 1) - a.yes * (a.way.odds ?? 1)).filter((q) => !seen.has(q.way.key) && !!seen.add(q.way.key)).slice(0, 2);
}
export function hushAtHome(c: Ctx, t: Trouble, n: number): string {
  const { w } = c, p = me(c), z = zOf(w, t);
  if (!z) return '';
  if (z.who.id === p.id) return pick([
    'Everybody in the house has found a reason to be in the same room as you.',
    'Nobody has asked what you are going to do. They have asked if you want more coffee.',
    'You have not told them. They have stopped talking when you come in, so somebody has.',
    'You slept on it. You did not sleep.',
  ], n);
  const k = kin(w, p, z.who), ma = P(w, p.mother);
  const one = k ? `Your ${k}` : nm(z.who);
  return pick([
    `${one} says ${he(z.who)} will deal with it. ${He(z.who)} said the same about the kitchen ceiling.`,
    `${one} is sitting at the table with both hands flat on it, waiting for somebody to say something.`,
    `${one} asked what you think, and then talked over the answer.`,
    `${one} has put ${his(z.who)} coat on twice and taken it off twice.`,
    `${one} wants it understood that ${he(z.who)} is not asking you for anything. ${He(z.who)} has said so four times since breakfast.`,
    `${one} has the tin down from the top of the cupboard and is counting what is in it. It does not take long.`,
    `Everybody at the table had an idea, and then ${k ? `your ${k}` : first(z.who)} looked at you, and so did they.`,
    ...(isAlive(ma) && ma.id !== z.who.id && ma.id !== z.about.id && ma.houseId === p.houseId ? ['Your mother has not said a word about it to you. She has said several to the saints.'] : []),
  ], n);
}

// ---------------------------------------------------------------- a debt called in

/** How he turns up to collect. Only people who are there are spoken of: his youngest carries the message if he has one. */
export function arrival(c: Ctx, cr: Person, n: number): string {
  const { w } = c, p = me(c), t = titled({ p: cr });
  const young = (q: Person) => q.children.map((id) => w.people[id]).find((k) => isAlive(k) && k.houseId === q.houseId && age(w, k) >= 5 && age(w, k) <= 12);
  const kid = young(cr), mine1 = young(p);
  return pick([
    `${t} is sitting in your kitchen, and ${he(cr)} wants something in return.`,
    `${t} is in your kitchen with ${his(cr)} ${cr.sex === 'm' ? 'hat on his knee' : 'gloves in her lap'}, eating your bread and ${mine1 ? `telling ${mine1.first} ${he(mine1)} is the spit of you` : 'asking who bakes it'}. It took ${him(cr)} until the second slice to come to the point.`,
    ...(kid ? [`${t} sent word by ${his(cr)} ${kid.sex === 'm' ? 'boy' : 'girl'} ${kid.first}, who is waiting on the stoop with a lollipop for an answer. ${He(cr)} would like to be paid back now.`] : []),
    CLERGY.has(cr.role) ? `${t} kept you back after Mass until the last of the old women had gone. ${He(cr)} has a favour to ask, and ${he(cr)} used the word return.` : `${t} caught you outside Mass, took your arm, and walked you round the corner like you were old pals. ${He(cr)} says you will know what it is about.`,
    `${t} rang you at home on a Sunday and talked about the weather for a full minute. Then ${he(cr)} said ${he(cr)} had been thinking about it, and what ${he(cr)} would like.`,
    `${t} asked you to walk ${him(cr)} as far as the corner. At the corner ${he(cr)} asked for something in return.`,
    `${t} was waiting by your car with ${his(cr)} back to it. ${He(cr)} asked if you remembered. You said you did.`,
  ], n);
}

export const worth = (w: World, f: Favour) => price(w, f.size === 'small' ? 120 : f.size === 'large' ? 500 : 1500);
export const fits = (f: Favour, w: Way) => FAVOUR_WEIGHT[w.size] <= FAVOUR_WEIGHT[f.size] * 2.4;
export const dockOf = (w: World, p: Person) => { for (const inv of w.cases ?? []) if (inv.phase === 'indicted') { const def = inv.defendants?.find((q) => q.id === p.id && !q.verdict); if (def) return { inv, def }; } return undefined; };
/** Whoever has it in for him worst, near enough to be sat across a room from. */
function foeOf(w: World, p: Person, not: Person): Person | undefined {
  let best: Person | undefined, bh = 22;
  for (const id of ensureIndex(w).relsBy.get(p.id) ?? []) { const q = w.people[id]; if (!free(w, q) || q.id === not.id || q.houseId === not.houseId || q.houseId === p.houseId || !inLife(q)) continue; const h = hatred(w, id, p.id); if (h > bh) { bh = h; best = q; } }
  return best;
}
const newborn = (w: World, p: Person) => houseMembers(w, p.houseId).find((k) => w.day - k.born < 330 && (k.father === p.id || k.mother === p.id || P(w, k.father)?.father === p.id || P(w, k.father)?.mother === p.id));

/** What he wants for it: something wrong in his own life first, then something a man in his place would want of a man in the
 *  player's. Undefined when there is nothing just now, and he keeps the page for another year. */
export function askOf(c: Ctx, f: Favour, cr: Person): X | undefined {
  const { w, rng } = c, p = me(c);
  const t = openTroubleOf(w, cr);
  if (t && !t.asked?.includes(p.id) && zBy(w, t, cr)) { const way = bestWay(waysToHelp(w, p, t).filter((q) => fits(f, q)), p); if (way) return { ask: 'mend', trouble: t.id, way: way.key }; }
  if (inLife(cr) && dockOf(w, cr) && !dockOf(w, cr)!.def.alibi && f.size !== 'small') return { ask: 'alibi' };
  const list: [X, number][] = [];
  const amt = worth(w, f);
  // he knows about what is in the player's pocket: he does not ask for a sum that isn't there, he keeps the page until it is
  const has = (n: number) => n <= Math.max(price(w, 40), p.wealth * 0.6);
  if (cr.wealth < price(w, 150) && has(amt / 2)) list.push([{ ask: 'money', amt }, 5]);
  if (inLife(cr)) {
    if ((cr.heat ?? 0) >= 22) list.push([{ ask: 'where', amt: 0 }, 3]);
    list.push([{ ask: 'stash' }, 2.2]);
    const q = foeOf(w, cr, p);
    if (q && p.standing >= 12) list.push([{ ask: 'stand', other: q.id }, 3]);
    if (cr.outfitId === p.outfitId && rankValue(p.rank) > rankValue(cr.rank) && p.rank !== 'associate' && cr.rank !== 'boss') list.push([{ ask: 'word' }, 4]);
    if (cr.outfitId !== p.outfitId && inLife(p) && p.outfitId !== null && ['boss', 'underboss', 'capo'].includes(p.rank) && (w.outfits[p.outfitId]?.turf.length ?? 0) > 0) list.push([{ ask: 'trucks', hood: rng.pick(w.outfits[p.outfitId].turf) }, 3]);
  }
  const baby = newborn(w, cr);
  if (baby && p.standing >= 15 && baby.houseId !== p.houseId) list.push([{ ask: 'godfather', kid: baby.id, amt: price(w, 40) }, 6]);
  const table = price(w, f.size === 'small' ? 100 : 400), work = price(w, f.size === 'small' ? 100 : 350);
  if ((CITY.has(cr.role) || cr.role === 'unionman') && has(table)) list.push([{ ask: 'dinner', amt: table }, 4]);
  if (CLERGY.has(cr.role) && has(work)) list.push([{ ask: 'parish', amt: work }, 5]);
  if (['editor', 'reporter'].includes(cr.role)) { const q = foeOf(w, p, cr) ?? (inLife(p) ? P(w, Object.values(w.outfits).find((o) => !o.dissolved && o.id !== p.outfitId && isAlive(P(w, o.boss)))?.boss) : undefined); if (q && inLife(q)) list.push([{ ask: 'story', other: q.id }, 5]); }
  if (!list.length && has(amt / 2) && (cr.traits.includes('greedy') || w.day - f.day > 700) && !POLICE.has(cr.role)) list.push([{ ask: 'money', amt }, 1]);
  return rng.weighted(list, ([, n]) => n)?.[0];
}

/** Monthly: one of the people the player owes has thought of something. */
export const OWED_CALLS = new Caller('the people he owes', {
  offers: (c) => {
    const { w, rng } = c, p = me(c);
    if (!isAlive(p) || w.player.auto || !free(w, p) || age(w, p) < 16) return [];
    const cool = (w.player.cool ??= {});
    if ((cool.called ?? 0) > w.day) return [];
    const due = favoursOwedBy(w, p.houseId).filter((f) => holderOf(w, f.debtor, f.debtorHouse)?.id === p.id && w.day - f.day > 40 && (cool[`called:${f.id}`] ?? 0) <= w.day);
    for (const f of rng.shuffle([...due])) {
      const cr = holderOf(w, f.creditor, f.creditorHouse);
      if (!free(w, cr) || age(w, cr) < 18 || cr.houseId === p.houseId) continue;
      const need = openTroubleOf(w, cr) || dockOf(w, cr) || cr.wealth < 60;
      if (!rng.chance(need ? 0.44 : 0.06 + Math.min(0.066, (w.day - f.day) / 18000))) continue;
      const x = askOf(c, f, cr);
      if (x) return [{ kind: 'favour_called', with: { favour: f.id, creditor: cr.id, v: rng.int(0, 23), n: rng.int(0, 41), ...x }, taken: () => { cool.called = w.day + 50; } }];
    }
    return [];
  },
});

/** What he says he wants, once he is sitting down. */
export function wants(c: Ctx, x: X, cr: Person): string {
  const v = Number(x.v ?? cr.id);
  const { w } = c, q = who(c, x.other), k = who(c, x.kid), amt = money(Number(x.amt ?? 0)), t = trouble(c, x);
  switch (x.ask) {
    case 'mend': return t && !t.end ? troubleAsk(w, t, cr) : `${He(cr)} says it is about ${his(cr)} family, and then that it has sorted itself out, and then that it has not.`;
    case 'money': return pick([
      `${He(cr)} wants ${amt}. ${He(cr)} has written the figure on the back of a bus ticket so that ${he(cr)} would not have to say it out loud.`,
      `${He(cr)} needs ${amt}, and ${he(cr)} needs it before the weekend. ${He(cr)} says a person should not have to ask twice, and this is the first time.`,
      `It is ${amt}. ${He(cr)} began at twice that, looked at your face, and came down without your having said anything.`,
      `${He(cr)} wants ${amt}, and ${he(cr)} wants it understood that ${he(cr)} would never have asked. ${He(cr)} is asking.`,
    ], v);
    case 'stash': return pick([
      `${He(cr)} has a suitcase with ${him(cr)}. ${He(cr)} would like it to spend a month under your bed. It is locked, it is heavier than it looks, and ${he(cr)} asked you not to carry it by the handle.`,
      `There is a suitcase in the trunk of ${his(cr)} car that ${he(cr)} would like to be in your house instead. A month, no more. It is the kind with straps, and somebody has added a third strap.`,
    ], v);
    case 'where': return `The detectives want to know where ${he(cr)} was on the night of the ninth. ${He(cr)} would like it to have been your house.`;
    case 'alibi': return `${He(cr)} goes in front of a jury ${(() => { const d = dockOf(w, cr)?.inv.trialDay; return d ? onWhen(w, d) : 'before the summer'; })()}. ${He(cr)} would like to have been at your table that night, and ${he(cr)} would like you to stand up in a courtroom and say so.`;
    case 'stand': return `There is something between ${him(cr)} and ${q ? nm(q) : 'another man'}. On Friday ${he(cr)} is eating at the Grotto Azzurra, at the table by the door, and ${he(cr)} wants people to see you eating with ${him(cr)}.`;
    case 'word': return `${He(cr)} has carried other men's bags for long enough. ${He(cr)} wants you to say ${his(cr)} name upstairs, on a Sunday, when they are in a good mood.`;
    case 'trucks': return `Three trucks are coming through ${w.hoods[Number(x.hood)]?.name ?? 'your streets'} on Thursday night with their lights off. They belong to ${w.outfits[cr.outfitId ?? -1]?.name ?? 'his people'}. ${He(cr)} would like nobody on the corners to find that interesting.`;
    case 'godfather': return `There is a baby. ${k?.first ?? 'It'} is ${!k ? '3 weeks' : w.day - k.born < 11 ? 'a week' : `${Math.round((w.day - k.born) / 7)} weeks`} old and has ${his(cr)} chin. ${He(cr)} wants you to stand godfather, and the godfather buys the gown.`;
    case 'dinner': return pick([
      `There is a dinner at the Commodore on the ${['fourteenth', 'nineteenth', 'twenty-first', 'twenty-sixth'][cr.id % 4]}. A table of ten is ${amt}. ${He(cr)} would like yours to be near the front, with people sitting at it.`,
      `${He(cr)} is giving a dinner at the Commodore for a man who is retiring, and nobody likes the man. A table is ${amt}. ${He(cr)} needs ten people who can clap.`,
    ], v);
    case 'parish': return `${pick(PARISH, v).ask(cr)} The man wants ${amt}. ${He(cr)} looked at the ceiling while ${he(cr)} said the figure.`;
    case 'story': return `${He(cr)} has a hole on page three on Sunday and nothing to put in it. ${q ? nm(q) : 'Somebody'} would fit. ${He(cr)} has a pencil out already.`;
  }
  return `${He(cr)} says you will know what it is worth.`;
}
export const YES: Record<string, (c: Ctx, x: X, cr: Person) => DecisionOption> = {
  money: (_c, x) => opt('yes', `"Here. Count it if you like." (${money(Number(x.amt))})`, 'It is worth that, and then it is finished.'),
  stash: () => opt('yes', '"Leave it there. I never saw it."', 'A month of not looking under your own bed. If the police come for something else, they will look.'),
  where: (c) => opt('yes', '"You were here until two. We had the rabbit."', `Discretion ${skill(me(c), 'discretion')}. They will come and ask you what you ate.`),
  alibi: (c) => opt('yes', '"You were at my table. I will tell them so."', `Discretion ${skill(me(c), 'discretion')}. On the stand, with a hand on the Book. The District Attorney will learn how your name is spelled.`),
  stand: (c, x) => opt('yes', '"Friday. I will wear the good suit."', `${nm(who(c, x.other)!)} will see it, and is meant to.`),
  word: () => opt('yes', '"I will say it on Sunday, in front of everybody."', 'It costs you nothing but the breath, and being right about him.'),
  trucks: () => opt('yes', '"Thursday is my night for the pictures."', 'Your own people might ask you how the picture was.'),
  godfather: (_c, x) => opt('yes', `"Give me the baby. Tell me it has been fed." (${money(Number(x.amt))})`, 'It ties you to that family for good.'),
  dinner: (_c, x) => opt('yes', `"Ten chairs. I will find ten people to put in them." (${money(Number(x.amt))})`, 'Chicken, speeches, and your name on a card. People see where you sit.'),
  parish: (_c, x, cr) => opt('yes', `${pick(PARISH, Number(x.v ?? cr.id)).yes} (${money(Number(x.amt))})`, 'The parish will know who paid. They always say they won\'t tell.'),
  story: (c, x) => opt('yes', '"Write this down."', `${nm(who(c, x.other)!)} will be read about over breakfast. It could get back to you.`),
};
export const PAID = new Set(['money', 'godfather', 'dinner', 'parish']);

/** Done. Says what happened, and what the book says it went on. */
export function doIt(c: Ctx, x: X, cr: Person): { text: string; used: string } {
  const { w, rng } = c, p = me(c), q = who(c, x.other), k = who(c, x.kid), amt = Number(x.amt ?? 0);
  if (PAID.has(String(x.ask))) { p.wealth -= amt; (w.ledger ??= []).push({ day: w.day, line: x.ask === 'money' ? `${titled({ p: cr })}, settling up` : x.ask === 'godfather' ? `a christening gown, for ${titled({ p: cr })}` : x.ask === 'dinner' ? `a table at the Commodore, for ${titled({ p: cr })}` : `the parish ${pick(PARISH, Number(x.v ?? cr.id)).thing}, for ${titled({ p: cr })}`, amount: -amt }); }
  switch (x.ask) {
    case 'stash': {
      if (rng.chance(0.14)) { addHeat(p, 14); hoodHeat(w, p.hood, 3); return { used: `kept a suitcase for ${titled({ p: cr })}, until the police found it`, text: `The police came on the ninth day about something else, and one of them sat down on the bed to write and kicked it. He asked what was in the suitcase. You said shirts. They have your name now, and they have the suitcase, and ${brief(cr)} says ${he(cr)} quite understands.` }; }
      return { used: `kept a suitcase for ${titled({ p: cr })}`, text: `It was under your bed for twenty-six days and you slept badly for all of them. A boy came for it on a Sunday with the other half of a playing card. He carried it by the handle.` };
    }
    case 'where': case 'alibi': {
      const good = rng.chance(Math.min(0.92, 0.62 + (skill(p, 'discretion') - 9) * 0.035));
      const d = dockOf(w, cr);
      if (d && x.ask === 'alibi') d.def.alibi = p.id;
      if (!good) { addHeat(p, x.ask === 'alibi' ? 12 : 8); addHeat(cr, 3); return { used: `swore ${titled({ p: cr })} was with him, badly`, text: `You said ${he(cr)} was at your table until two. The detective wrote that down and asked who did the cooking, and you gave one name and then another. He underlined both. You and ${brief(cr)} are square, and the detective would like to see you again.` }; }
      addHeat(cr, -14); addHeat(p, 2);
      return { used: `swore ${titled({ p: cr })} was at his table`, text: `They asked what you had eaten, who had carved, and whether there was anything on the radio. You told them there was a fight on, and who won it, and how much you lost. ${brief(cr)} had been over it with you twice in the car.` };
    }
    case 'stand': {
      if (q) remember(w, q.id, p.id, { kind: 'slight', act: 'took_side', w: 8 });
      p.standing = Math.min(100, p.standing + 1);
      return { used: `sat down to dinner with ${titled({ p: cr })} where ${q ? nm(q) : 'people'} could see it`, text: `You had the fish. ${q ? nm(q) : 'The other man'} came in at nine with two friends, looked at your table for about as long as it takes to read a menu, and went to eat somewhere else. ${brief(cr)} ordered a second bottle.` };
    }
    case 'word': cr.standing = Math.min(100, cr.standing + 4); return { used: `said a word upstairs for ${titled({ p: cr })}`, text: `You said ${brief(cr)}'s name on Sunday, once in the right ear and once across the table. ${brief(cr)} had heard about it before you got your coat.` };
    case 'trucks': {
      const mineO = p.outfitId !== null ? w.outfits[p.outfitId] : undefined, his1 = cr.outfitId !== null ? w.outfits[cr.outfitId] : undefined, boss = P(w, mineO?.boss);
      if (his1 && mineO && his1.grudges?.[mineO.id]) his1.grudges[mineO.id] = Math.max(0, his1.grudges[mineO.id] - 6);
      if (isAlive(boss) && boss.id !== p.id && rng.chance(0.18)) { remember(w, boss.id, p.id, { kind: 'slight', act: 'seen_with_rivals', w: 6 }); return { used: `let ${titled({ p: cr })}'s trucks through`, text: `You went to the pictures. On Friday ${nm(boss)} asked you what you had seen, and who was in it, and how it ended, and you could not remember how it ended.` }; }
      return { used: `let ${titled({ p: cr })}'s trucks through`, text: `You went to the pictures, and it was about nurses. When you got home there was a crate on the step with no note, and in it eleven bottles and a space.` };
    }
    case 'godfather': {
      if (k) { remember(w, cr.id, p.id, { kind: 'bond', act: 'godfather', w: 16 }); remember(w, p.id, cr.id, { kind: 'bond', act: 'godfather', w: 10 }); remember(w, k.id, p.id, { kind: 'bond', act: 'godfather', w: 12 }); chron(w, { kind: 'birth', text: `${nm(p)} stood godfather to ${nm(k)}.`, people: [p.id, cr.id, k.id], houses: [p.houseId, cr.houseId], weight: 1, public: true }); }
      return { used: `stood godfather for ${titled({ p: cr })}`, text: `${k?.first ?? 'The baby'} screamed from the door to the font and stopped dead when they handed ${k ? him(k) : 'it'} to you. Eleven people told you what that means. No two of them agreed.` };
    }
    case 'dinner': p.standing = Math.min(100, p.standing + 2); return { used: `took a table at the Commodore for ${titled({ p: cr })}`, text: `Ten people in hired suits, near the front. The chicken was grey. ${titled({ p: cr })} thanked you from the platform and got your name nearly right, and four men came over afterwards to ask what you did.` };
    case 'parish': {
      const it = pick(PARISH, Number(x.v ?? cr.id));
      p.rep.honour = Math.min(100, p.rep.honour + 3); p.rep.generosity = Math.min(100, p.rep.generosity + 3);
      if (p.outfitId !== null) moveSentiment(w, cr.hood, p.outfitId, 3, 0);
      return { used: `paid for the parish ${it.thing}`, text: it.done(cr) };
    }
    case 'story': {
      if (q) { addHeat(q, 10); if (q.outfitId !== null) addOutfitHeat(w.outfits[q.outfitId], 6); }
      const out = !!q && rng.chance(0.3);
      if (out) remember(w, q!.id, p.id, { kind: 'betrayal', act: 'sold_out', w: 12 });
      return { used: `gave ${titled({ p: cr })} a story`, text: `It ran on page three, under a photograph of somebody else. ${q ? nm(q) : 'The man in it'} has had to explain it to ${q && isAlive(P(w, q.mother)) ? `${his(q)} mother` : `${q ? his(q) : 'his'} barber`}.${out ? ` ${He(q!)} also knows who ${brief(cr)} had lunch with on Tuesday.` : ''}` };
    }
  }
  if (x.ask === 'money') cr.wealth += amt;
  return { used: `settled up in cash, ${money(amt)}`, text: some(c, [`${brief(cr)} counted it, gave you back a five that had stuck to another five, and crossed the page out while you watched.`, `${brief(cr)} put it in ${his(cr)} inside pocket without counting it and then went and counted it in your hall. You could hear ${him(cr)}.`], cr.id) };
}

// ---------------------------------------------------------------- the letters

/** For the Back Room: somebody comes to ask a favour, today, about something that is truly wrong. */
export function sendSomebody(c: Ctx, p?: Person): boolean {
  const { w, rng } = c, pl = me(c);
  const pool = p ? [p] : [...ensureIndex(w).full].map((id) => w.people[id]).filter((q) => free(w, q) && q.houseId !== pl.houseId && age(w, q) >= GROWN);
  for (const q of p ? pool : rng.shuffle(pool).slice(0, 60)) {
    const t = openTroubleOf(w, q) ?? beginFor(c, q, civilian(w, q) ? { pinched: 2, sick: 2, rent: 2, shylock: 2, work: 2, shop: 2 } : { short: 2, sick: 2, shylock: 2, pinched: 2, hunted: 1, locked_up: 1 });
    if (t && t.who === q.id && waysToHelp(w, pl, t).some((y) => !y.block)) { askPlayer(c, t); return true; }
  }
  return false;
}
