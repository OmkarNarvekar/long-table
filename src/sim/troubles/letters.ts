// The letters a favour goes through: somebody at the door with a trouble, a trouble at home and whom to ask about it, an offer of
// help nobody asked for, and a debt called in for one definite thing. Nobody owes anything by the end of one of these that the
// player did not say yes to. Registered at startup (see wire.ts); troubles.ts decides when they come.
import { decideCallIn, favoursOwedBy, FAVOUR_WEIGHT, grantFavour, holderOf, openBetween, settleFavour, bookWords, whatDone } from '../favours';
import { evMonth, evOpt as opt, raise, registerSpecs } from '../events';
import { allowWait } from '../director';
import { ROLES } from '../data/places';
import { addHeat, addOutfitHeat } from '../law';
import { rankValue } from '../outfits';
import { seatsOf } from '../seats';
import { addHeat as hoodHeat, moveSentiment } from '../street';
import { first, He, he, him, his, nm } from '../text';
import { askPlayer, beginFor, bestWay, brokersFor, helpWith, openTroubleOf, readiness, troubleAsk, troubleHome, troubleTopic, waysToHelp, zOf, type Way } from '../troubles';
import type { DecisionOption, Favour, FavourSize, Person, Trouble, World } from '../types';
import { creditorLine } from '../variety';
import { age, chron, ensureIndex, feel, getRel, hatred, houseMembers, isAlive, isInside, kinLabel, P, remember, skill, type Ctx } from '../world';
import { yearOf } from '../calendar';
import { CITY, civilian, CLERGY, free, GROWN, inLife, money, onWhen, POLICE, price, titled, turfOf, yours } from './kit';

type X = Record<string, number | string>;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const who = (c: Ctx, id: number | string | undefined): Person | undefined => (id === undefined ? undefined : c.w.people[Number(id)]);
const trouble = (c: Ctx, x: X): Trouble | undefined => (c.w.troubles ?? []).find((t) => t.id === Number(x.trouble));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const greyed = (o: DecisionOption, why: string): DecisionOption => ({ ...o, off: true, req: why });
const some = <T,>(c: Ctx, list: T[], salt = 0): T => list[(c.w.day + salt) % list.length];

// ---------------------------------------------------------------- what can be offered

const oddsWord = (p: number | undefined) => (p === undefined || p >= 0.9 ? '' : p >= 0.75 ? ' Good odds.' : p >= 0.55 ? ' Better than even.' : p >= 0.4 ? ' Even odds.' : ' Long odds.');
const owes = (p: Person, s: FavourSize) => (s === 'small' ? ` ${He(p)} will owe you for it.` : s === 'large' ? ` ${He(p)} will owe you a good deal.` : ` ${He(p)} will owe you ${his(p)} life.`);
/** The player's own ways of putting it right: two that take a friend or some nerve, one that takes money, and one he can't manage yet. */
function mine(c: Ctx, t: Trouble, tail: (w: Way) => string): DecisionOption[] {
  const all = waysToHelp(c.w, me(c), t);
  const can = all.filter((w) => !w.block);
  const paid = can.filter((w) => w.cost)[0];
  const show = new Set([...can.filter((w) => !w.cost).slice(0, paid ? 2 : 3), ...(paid ? [paid] : [])]);
  const out = can.filter((w) => show.has(w)).map((w) => opt(w.key, w.label, `${w.hint}${oddsWord(w.odds)}${tail(w)}`));
  const shut = all.find((w) => w.block);
  if (shut && out.length < 3) out.push(greyed(opt(shut.key, shut.label, shut.hint), cap(shut.block!)));
  return out;
}
/** Somebody who owes the player could be sent instead. */
function sent(c: Ctx, t: Trouble): DecisionOption[] {
  const b = brokersFor(c.w, me(c), t)[0];
  return b ? [opt(`by:${b.favour.id}`, `"${titled({ p: b.by })} owes me something. I will send ${him(b.by)}."`, `${He(b.by)} ${b.way.able}. That uses up what ${he(b.by)} owes you.${oddsWord(b.way.odds)}`)] : [];
}
/** He was sent, and he did it or he would not. Undefined when he said no. */
function sendHim(c: Ctx, t: Trouble, key: string, noDebt: boolean): { good: boolean; over: boolean; text: string } | undefined {
  const { w } = c, p = me(c);
  const b = brokersFor(w, p, t).find((q) => `by:${q.favour.id}` === key);
  if (!b) return { good: false, over: false, text: 'He is not in a position to any more.' };
  const z = zOf(w, t)!;
  if (!decideCallIn(c, b.favour, b.by, p, (b.way.cost ?? 0) > b.by.wealth * 0.4 ? 22 : 10)) { settleFavour(c, b.favour, false, b.by, p); return undefined; }
  const r = helpWith(c, b.by, t, b.way.key, { noDebt: true, debtor: noDebt ? p : z.who });
  settleFavour(c, b.favour, true, b.by, p, `did a turn for ${nm(z.who)} because he was asked to`);
  if (r.good && !noDebt) grantFavour(c, p, z.who, b.way.size, `sent ${nm(b.by)}, who ${r.what}`);
  const y = r.what ? bookWords(r.what, noDebt ? p : z.who, p.id) : '';
  return { ...r, text: r.good ? `You rang ${titled({ p: b.by })} and said what you wanted, and there was a pause, and ${he(b.by)} said yes. ${He(b.by)} ${y}. The two of you are square.` : `${titled({ p: b.by })} went and did what ${he(b.by)} could, and it was not enough. ${He(b.by)} says that makes you square. You suppose it does.` };
}

/** How it ended, for an answer that came late. */
function late(c: Ctx, t: Trouble | undefined): string {
  const by = who(c, t?.end?.by), z = t && zOf(c.w, t);
  if (!t?.end || !z) return 'By the time you gave an answer it had settled itself, the way half of these things do.';
  if (t.end.how === 'helped' && by && by.id !== z.who.id) return `By the time you gave an answer, ${nm(by)} had seen to it. ${first(z.who)} was very polite about it when you met.`;
  if (t.end.how === 'managed') return `${first(z.who)} had found the money by then. ${He(z.who)} did not say where, and ${he(z.who)} has stopped wearing ${his(z.who)} watch.`;
  if (t.end.how === 'bad') return `You were still thinking about it when it was over. ${first(z.who)} says it does not matter now.`;
  return 'By the time you gave an answer it had settled itself, the way half of these things do.';
}

// ---------------------------------------------------------------- somebody at the door

/** What is already between the two of them, if anything is. */
function before(c: Ctx, n: Person): string {
  const { w } = c, p = me(c);
  const f = openBetween(w, p.id, n.id), g = openBetween(w, n.id, p.id);
  if (g) return ` You owe ${him(n)} one as it is, and ${he(n)} has the manners not to say so.`;
  if (f) return ` ${He(n)} has not forgotten ${yearOf(f.day)}, when you ${bookWords(f.what, n, p.id)}. ${He(n)} said that first, to get it out of the way.`;
  const no = getRel(w, n.id, p.id)?.mems.filter((m) => m.act === 'turned_away').sort((a, b) => b.day - a.day)[0];
  if (no) return ` You sent ${him(n)} away ${yearOf(no.day) === yearOf(w.day) ? 'earlier this year' : `in ${yearOf(no.day)}`}. ${He(n)} has come back anyway.`;
  return '';
}
const trade = (p: Person) => { const r = ROLES[p.role]?.label; return !r || p.role === 'homemaker' || p.role === 'idle' || p.role === 'retired' || p.role === 'student' || p.role === 'child' ? '' : r; };
function doorstep(c: Ctx, n: Person): string {
  const hood = c.w.hoods[n.hood]?.name ?? 'the block', job = trade(n), known = `${nm(n)}${job ? `, the ${job},` : ''}`;
  const hands = n.sex === 'm' ? `${his(n)} hat in ${his(n)} hands` : `${his(n)} good handbag held in front of ${him(n)}`;
  return some(c, [
    `${known} is at your door with ${hands}. ${He(n)} has been standing there for a while. You heard the stairs, and then nothing.`,
    `Your bell rang in the middle of supper. It was ${nm(n)} from ${hood}, who would not sit down, and then did.`,
    `${nm(n)} stopped you outside the barber's and asked if you had a minute, and then used most of the minute asking how your mother was.`,
    `${known} came up all the stairs to see you and has had to get ${his(n)} breath back. You gave ${him(n)} a glass of water and ${he(n)} thanked you for it three times.`,
    `There was a knock while you were shaving. ${nm(n)} from ${hood} said ${he(n)} could come back. ${He(n)} did not go anywhere.`,
  ], n.id);
}
function across(c: Ctx, n: Person): string {
  if (!inLife(n)) return some(c, [
    `${titled({ p: n })} asked you to lunch and did not touch the lunch.`,
    `${titled({ p: n })} sent a car for you, which has not happened before, and was already talking when you got in.`,
    `${titled({ p: n })} rang you at home, after ten, and gave a different name to whoever picked up.`,
  ], n.id);
  return some(c, [
    `${nm(n)} sat down across from you at the club and moved the sugar from one side of the table to the other.`,
    `${nm(n)} walked you to your car, which ${he(n)} has never done.`,
    `${nm(n)} wanted to see you somewhere that was not the club. ${He(n)} picked a bench by the ferry and was early.`,
    `${nm(n)} asked after your health. ${He(n)} has never asked after your health.`,
  ], n.id);
}
const TURNED_AWAY = (c: Ctx, n: Person): string[] => [
  `You said you were sorry. ${first(n)} said not at all, not at all, and went down the stairs holding on to the rail.`,
  `${first(n)} thanked you for your time. By Sunday the butcher had heard that you said no, and the slices were thin.`,
  `${first(n)} nodded for a while and asked whether there was anybody else you could think of. You could not think of anybody.`,
  ...(isAlive(P(c.w, n.spouse)) ? [`You said it could not be done. ${first(n)} said that was what ${his(n)} ${n.sex === 'm' ? 'wife' : 'husband'} had told ${him(n)} you would say.`] : []),
];
const TURNED_DOWN = (n: Person): string[] => [
  `${first(n)} said he understood, and paid for the coffee, and left the change.`.replace(' he ', ` ${he(n)} `),
  `"No, no," ${first(n)} said. "You are right. I should not have asked." ${He(n)} went on saying it all the way to the door.`,
  `${first(n)} shook your hand with both of ${his(n)}. A slap would have been easier to sit through.`,
];

function request(at: (c: Ctx, n: Person) => string, title: (n: Person) => string) {
  return {
    title: (c: Ctx, x: X) => title(who(c, x.who ?? x.from)!),
    text: (c: Ctx, x: X) => {
      const n = who(c, x.who ?? x.from)!, t = trouble(c, x);
      return `${evMonth(c)}. ${at(c, n)}${before(c, n)}${t ? `\n\n${troubleAsk(c.w, t)}` : ''}`;
    },
    options: (c: Ctx, x: X): DecisionOption[] => {
      const n = who(c, x.who ?? x.from)!, t = trouble(c, x);
      return [
        ...(t && !t.end ? [...mine(c, t, (w) => owes(n, w.size)), ...sent(c, t)] : []),
        opt('no', some(c, ['"I am sorry. I can\'t help you with that."', '"Not this one. I am sorry."', '"You have come to the wrong door."'], n.id), `${He(n)} will go and ask somebody else.`),
      ];
    },
    auto: (c: Ctx, x: X) => {
      const t = trouble(c, x), w = t && bestWay(waysToHelp(c.w, me(c), t), me(c));
      return w && (w.cost ?? 0) < me(c).wealth * 0.15 ? w.key : 'no';
    },
    resolve: (c: Ctx, x: X, k: string): string | void => {
      const { w, rng } = c, p = me(c), n = who(c, x.who ?? x.from), t = trouble(c, x);
      if (!isAlive(n)) return;
      const street = civilian(w, n);
      if (k === 'no' || k === 'refuse') {
        remember(w, n.id, p.id, { kind: 'slight', act: 'turned_away', w: 5 });
        if (street && p.outfitId !== null) moveSentiment(w, n.hood, p.outfitId, -1, 0);
        if (t && !t.end) t.next = w.day + rng.int(2, 6);
        return some(c, street ? TURNED_AWAY(c, n) : TURNED_DOWN(n), n.id);
      }
      if (!t || t.end) return late(c, t);
      if (k.startsWith('by:')) {
        const r = sendHim(c, t, k, false);
        if (r) { if (!r.over && !t.end) t.next = w.day + rng.int(2, 6); return r.text; }
        raise(c, x.who === undefined ? 'favour_asked' : street ? 'neighbour' : 'favour_asked', x, true);   // still standing there
        return `He would not do it. You had to go back to ${first(n)} and say so.`;
      }
      const r = helpWith(c, p, t, k);
      if (!r.over && !t.end) t.next = w.day + rng.int(2, 6);
      return r.text;
    },
  };
}

// ---------------------------------------------------------------- trouble at home

const kin = (w: World, p: Person, q: Person) => kinLabel(w, p, q);
/** The people the player could go to about it, the likeliest first, with how likely that is. */
function patrons(c: Ctx, t: Trouble): { p: Person; way: Way; yes: number }[] {
  const { w } = c, pl = me(c), z = zOf(w, t);
  if (!z) return [];
  const ids = new Set<number>(ensureIndex(w).relsBy.get(pl.id) ?? []);
  const o = turfOf(w, pl.hood);
  if (o) for (const id of ensureIndex(w).full) { const p = w.people[id]; if (p.outfitId === o.id && (p.rank === 'boss' || p.rank === 'capo') && p.hood === pl.hood) ids.add(id); }
  for (const s of seatsOf(w)) if (s.holder !== undefined && (s.kind === 'priest' || s.kind === 'ward') && s.hoods.includes(pl.hood)) ids.add(s.holder);
  const out: { p: Person; way: Way; yes: number }[] = [];
  for (const id of ids) {
    const p = w.people[id];
    if (!free(w, p) || p.houseId === pl.houseId || p.houseId === z.who.houseId || age(w, p) < GROWN || p.id === t.other || t.asked?.includes(id) || hatred(w, pl.id, id) > 25) continue;
    if (openBetween(w, pl.id, p.id)) continue;   // he owes the player already: that is a different conversation
    const way = bestWay(waysToHelp(w, p, t), p);
    if (!way) continue;
    const yes = 1 / (1 + Math.exp(-(readiness(c, p, { ...z, who: pl }, way) - 25) / 7));
    if (yes >= 0.25) out.push({ p, way, yes });
  }
  return out.sort((a, b) => b.yes * (b.way.odds ?? 1) - a.yes * (a.way.odds ?? 1)).slice(0, 2);
}
function hushAtHome(c: Ctx, t: Trouble): string {
  const { w } = c, p = me(c), z = zOf(w, t);
  if (!z) return '';
  if (z.who.id === p.id) return some(c, ['Everybody in the house has found a reason to be in the same room as you.', 'Nobody has asked what you are going to do. They have asked if you want more coffee.'], t.id);
  const k = kin(w, p, z.who), ma = P(w, p.mother);
  const him1 = k ? `Your ${k}` : nm(z.who);
  return some(c, [
    `${him1} says ${he(z.who)} will deal with it. ${He(z.who)} said the same about the kitchen ceiling.`,
    `${him1} is sitting at the table with both hands flat on it, waiting for somebody to say something.`,
    `${him1} has asked what you think, which has not happened before, and then talked over the answer.`,
    ...(isAlive(ma) && ma.id !== z.who.id && ma.houseId === p.houseId ? ['Your mother has not said a word about it to you. She has said several to the saints.'] : []),
  ], t.id);
}

// ---------------------------------------------------------------- a debt called in

const worth = (w: World, f: Favour) => price(w, f.size === 'small' ? 120 : f.size === 'large' ? 500 : 1500);
const fits = (f: Favour, w: Way) => FAVOUR_WEIGHT[w.size] <= FAVOUR_WEIGHT[f.size] * 2.4;
const dockOf = (w: World, p: Person) => { for (const inv of w.cases ?? []) if (inv.phase === 'indicted') { const def = inv.defendants?.find((q) => q.id === p.id && !q.verdict); if (def) return { inv, def }; } return undefined; };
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
  if (t && !t.asked?.includes(p.id)) { const way = bestWay(waysToHelp(w, p, t).filter((q) => fits(f, q)), p); if (way) return { ask: 'mend', trouble: t.id, way: way.key }; }
  if (inLife(cr) && dockOf(w, cr) && !dockOf(w, cr)!.def.alibi && f.size !== 'small') return { ask: 'alibi' };
  const list: [X, number][] = [];
  const amt = worth(w, f);
  if (cr.wealth < price(w, 150)) list.push([{ ask: 'money', amt }, 5]);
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
  if (CITY.has(cr.role) || cr.role === 'unionman') list.push([{ ask: 'dinner', amt: f.size === 'small' ? price(w, 100) : price(w, 400) }, 4]);
  if (CLERGY.has(cr.role)) list.push([{ ask: 'boiler', amt: f.size === 'small' ? price(w, 100) : price(w, 350) }, 5]);
  if (['editor', 'reporter'].includes(cr.role)) { const q = foeOf(w, p, cr) ?? (inLife(p) ? P(w, Object.values(w.outfits).find((o) => !o.dissolved && o.id !== p.outfitId && isAlive(P(w, o.boss)))?.boss) : undefined); if (q && inLife(q)) list.push([{ ask: 'story', other: q.id }, 5]); }
  if (!list.length && (cr.traits.includes('greedy') || w.day - f.day > 700) && !POLICE.has(cr.role)) list.push([{ ask: 'money', amt }, 1]);
  return rng.weighted(list, ([, n]) => n)?.[0];
}

/** Monthly: one of the people the player owes has thought of something. */
export function collectMonthly(c: Ctx) {
  const { w, rng } = c, p = me(c);
  if (!isAlive(p) || w.player.auto || !free(w, p) || age(w, p) < 16) return;
  const cool = (w.player.cool ??= {});
  if ((cool.called ?? 0) > w.day || w.pending.some((d) => d.kind === 'favour_called')) return;
  const due = favoursOwedBy(w, p.houseId).filter((f) => holderOf(w, f.debtor, f.debtorHouse)?.id === p.id && w.day - f.day > 40 && (cool[`called:${f.id}`] ?? 0) <= w.day);
  for (const f of rng.shuffle([...due])) {
    const cr = holderOf(w, f.creditor, f.creditorHouse);
    if (!free(w, cr) || age(w, cr) < 18 || cr.houseId === p.houseId) continue;
    const need = openTroubleOf(w, cr) || dockOf(w, cr) || cr.wealth < 60;
    if (!rng.chance(need ? 0.4 : 0.055 + Math.min(0.06, (w.day - f.day) / 20000))) continue;
    const x = askOf(c, f, cr);
    if (!x) continue;
    cool.called = w.day + 50;
    raise(c, 'favour_called', { favour: f.id, creditor: cr.id, ...x });
    return;
  }
}

/** What he says he wants, once he is sitting down. */
function wants(c: Ctx, x: X, cr: Person): string {
  const { w } = c, q = who(c, x.other), k = who(c, x.kid), amt = money(Number(x.amt ?? 0)), t = trouble(c, x);
  switch (x.ask) {
    case 'mend': return t && !t.end ? troubleAsk(w, t) : `${He(cr)} says it is about ${his(cr)} family, and then that it has sorted itself out, and then that it has not.`;
    case 'money': return some(c, [
      `${He(cr)} wants ${amt}. ${He(cr)} has written the figure on the back of a bus ticket so that ${he(cr)} would not have to say it out loud.`,
      `${He(cr)} needs ${amt}, and ${he(cr)} needs it before the weekend. ${He(cr)} says a man should not have to ask twice, and this is the first time.`,
    ], cr.id);
    case 'stash': return `${He(cr)} has a suitcase with ${him(cr)}. ${He(cr)} would like it to spend a month under your bed. It is locked, it is heavier than it looks, and ${he(cr)} asked you not to carry it by the handle.`;
    case 'where': return `The detectives want to know where ${he(cr)} was on the night of the ninth. ${He(cr)} would like it to have been your house.`;
    case 'alibi': return `${He(cr)} goes in front of a jury ${(() => { const d = dockOf(w, cr)?.inv.trialDay; return d ? onWhen(w, d) : 'before the summer'; })()}. ${He(cr)} would like to have been at your table that night, and ${he(cr)} would like you to stand up in a courtroom and say so.`;
    case 'stand': return `There is something between ${him(cr)} and ${q ? nm(q) : 'another man'}. On Friday ${he(cr)} is eating at the Grotto Azzurra, at the table by the door, and ${he(cr)} wants people to see you eating with ${him(cr)}.`;
    case 'word': return `${He(cr)} has carried other men's bags for long enough. ${He(cr)} wants you to say ${his(cr)} name upstairs, on a Sunday, when they are in a good mood.`;
    case 'trucks': return `Three trucks are coming through ${w.hoods[Number(x.hood)]?.name ?? 'your streets'} on Thursday night with their lights off. They belong to ${w.outfits[cr.outfitId ?? -1]?.name ?? 'his people'}. ${He(cr)} would like nobody on the corners to find that interesting.`;
    case 'godfather': return `There is a baby. ${k?.first ?? 'It'} is ${k ? Math.max(1, Math.round((w.day - k.born) / 7)) : 3} weeks old and has ${his(cr)} chin. ${He(cr)} wants you to stand godfather, and the godfather buys the gown.`;
    case 'dinner': return `There is a dinner at the Commodore on the ${['fourteenth', 'nineteenth', 'twenty-first', 'twenty-sixth'][cr.id % 4]}. A table of ten is ${amt}. ${He(cr)} would like yours to be near the front, with people sitting at it.`;
    case 'boiler': return `The boiler in the parish school burst on Tuesday, and the Sisters are teaching in their coats. The man wants ${amt}. ${He(cr)} looked at the ceiling while ${he(cr)} said the figure.`;
    case 'story': return `${He(cr)} has a hole on page three on Sunday and nothing to put in it. ${q ? nm(q) : 'Somebody'} would fit. ${He(cr)} has a pencil out already.`;
  }
  return `${He(cr)} says you will know what it is worth.`;
}
const YES: Record<string, (c: Ctx, x: X, cr: Person) => DecisionOption> = {
  money: (_c, x) => opt('yes', `"Here. Count it if you like." (${money(Number(x.amt))})`, 'It is worth that, and then it is finished.'),
  stash: () => opt('yes', '"Leave it there. I never saw it."', 'A month of not looking under your own bed. If the police come for something else, they will look.'),
  where: (c) => opt('yes', '"You were here until two. We had the rabbit."', `Discretion ${skill(me(c), 'discretion')}. They will come and ask you what you ate.`),
  alibi: (c) => opt('yes', '"You were at my table. I will tell them so."', `Discretion ${skill(me(c), 'discretion')}. On the stand, with a hand on the Book. The District Attorney will learn how your name is spelled.`),
  stand: (c, x) => opt('yes', '"Friday. I will wear the good suit."', `${nm(who(c, x.other)!)} will see it, and is meant to.`),
  word: () => opt('yes', '"I will say it on Sunday, in front of everybody."', 'It costs you nothing but the breath, and being right about him.'),
  trucks: () => opt('yes', '"Thursday is my night for the pictures."', 'Your own people might ask you how the picture was.'),
  godfather: (_c, x) => opt('yes', `"Give me the baby. Tell me it has been fed." (${money(Number(x.amt))})`, 'It ties you to that family for good.'),
  dinner: (_c, x) => opt('yes', `"Ten chairs. I will find ten people to put in them." (${money(Number(x.amt))})`, 'Chicken, speeches, and your name on a card. People see where you sit.'),
  boiler: (_c, x) => opt('yes', `"Tell the Sisters to take their coats off." (${money(Number(x.amt))})`, 'The parish will know who paid. They always say they won\'t tell.'),
  story: (c, x) => opt('yes', '"Write this down."', `${nm(who(c, x.other)!)} will be read about over breakfast. It could get back to you.`),
};
const PAID = new Set(['money', 'godfather', 'dinner', 'boiler']);

/** Done. Says what happened, and what the book says it went on. */
function doIt(c: Ctx, x: X, cr: Person): { text: string; used: string } {
  const { w, rng } = c, p = me(c), q = who(c, x.other), k = who(c, x.kid), amt = Number(x.amt ?? 0);
  if (PAID.has(String(x.ask))) { p.wealth -= amt; (w.ledger ??= []).push({ day: w.day, line: x.ask === 'money' ? `${nm(cr)}, settling up` : x.ask === 'godfather' ? `a christening gown, for ${nm(cr)}` : x.ask === 'dinner' ? `a table at the Commodore, for ${nm(cr)}` : `the parish boiler, for ${nm(cr)}`, amount: -amt }); }
  switch (x.ask) {
    case 'stash': {
      if (rng.chance(0.14)) { addHeat(p, 14); hoodHeat(w, p.hood, 3); return { used: `kept a suitcase for ${nm(cr)}, until the police found it`, text: `The police came on the ninth day about something else, and one of them sat down on the bed to write and kicked it. He asked what was in the suitcase. You said shirts. They have your name now, and they have the suitcase, and ${first(cr)} says ${he(cr)} quite understands.` }; }
      return { used: `kept a suitcase for ${nm(cr)}`, text: `It was under your bed for twenty-six days and you slept badly for all of them. A boy came for it on a Sunday with the other half of a playing card. He carried it by the handle.` };
    }
    case 'where': case 'alibi': {
      const good = rng.chance(Math.min(0.92, 0.62 + (skill(p, 'discretion') - 9) * 0.035));
      const d = dockOf(w, cr);
      if (d && x.ask === 'alibi') d.def.alibi = p.id;
      if (!good) { addHeat(p, x.ask === 'alibi' ? 12 : 8); addHeat(cr, 3); return { used: `swore ${nm(cr)} was with him, badly`, text: `You said ${he(cr)} was at your table until two. The detective wrote that down and asked who did the cooking, and you said your wife's name and then your mother's. He underlined something. The two of you are square, and he would like to see you again.`.replace('your wife\'s name and then your mother\'s', isAlive(P(w, p.spouse)) ? 'one name and then another' : 'yourself, and then your mother') }; }
      addHeat(cr, -14); addHeat(p, 2);
      return { used: `swore ${nm(cr)} was at his table`, text: `They asked what you had eaten, who had carved, and whether there was anything on the radio. You told them there was a fight on, and who won it, and how much you lost. ${first(cr)} had been over it with you twice in the car.` };
    }
    case 'stand': {
      if (q) remember(w, q.id, p.id, { kind: 'slight', act: 'took_side', w: 8 });
      p.standing = Math.min(100, p.standing + 1);
      return { used: `sat down to dinner with ${nm(cr)} where ${q ? nm(q) : 'people'} could see it`, text: `You had the fish. ${q ? nm(q) : 'The other man'} came in at nine with two friends, looked at your table for about as long as it takes to read a menu, and went to eat somewhere else. ${first(cr)} ordered a second bottle.` };
    }
    case 'word': cr.standing = Math.min(100, cr.standing + 4); return { used: `said a word upstairs for ${nm(cr)}`, text: `You said ${first(cr)}'s name on Sunday, once in the right ear and once across the table. ${first(cr)} had heard about it before you got your coat.` };
    case 'trucks': {
      const mineO = p.outfitId !== null ? w.outfits[p.outfitId] : undefined, his1 = cr.outfitId !== null ? w.outfits[cr.outfitId] : undefined, boss = P(w, mineO?.boss);
      if (his1 && mineO && his1.grudges?.[mineO.id]) his1.grudges[mineO.id] = Math.max(0, his1.grudges[mineO.id] - 6);
      if (isAlive(boss) && boss.id !== p.id && rng.chance(0.18)) { remember(w, boss.id, p.id, { kind: 'slight', act: 'seen_with_rivals', w: 6 }); return { used: `let ${nm(cr)}'s trucks through`, text: `You went to the pictures. On Friday ${nm(boss)} asked you what you had seen, and who was in it, and how it ended, and you could not remember how it ended.` }; }
      return { used: `let ${nm(cr)}'s trucks through`, text: `You went to the pictures, and it was about nurses. When you got home there was a crate on the step with no note, and in it eleven bottles and a space.` };
    }
    case 'godfather': {
      if (k) { remember(w, cr.id, p.id, { kind: 'bond', act: 'godfather', w: 16 }); remember(w, p.id, cr.id, { kind: 'bond', act: 'godfather', w: 10 }); remember(w, k.id, p.id, { kind: 'bond', act: 'godfather', w: 12 }); chron(w, { kind: 'birth', text: `${nm(p)} stood godfather to ${nm(k)}.`, people: [p.id, cr.id, k.id], houses: [p.houseId, cr.houseId], weight: 1, public: true }); }
      return { used: `stood godfather for ${nm(cr)}`, text: `${k?.first ?? 'The baby'} screamed from the door to the font and stopped dead when they handed ${k ? him(k) : 'it'} to you. Eleven people told you what that means. No two of them agreed.` };
    }
    case 'dinner': p.standing = Math.min(100, p.standing + 2); return { used: `took a table at the Commodore for ${nm(cr)}`, text: `Ten people in hired suits, near the front. The chicken was grey. ${nm(cr)} thanked you from the platform and got your name nearly right, and four men came over afterwards to ask what you did.` };
    case 'boiler': p.rep.honour = Math.min(100, p.rep.honour + 3); p.rep.generosity = Math.min(100, p.rep.generosity + 3); if (p.outfitId !== null) moveSentiment(w, cr.hood, p.outfitId, 3, 0); return { used: `paid for ${nm(cr)}'s boiler`, text: `There is a brass plate on the new boiler with your name on it and a word in Latin that nobody will translate for you. The Sisters have taken their coats off. ${first(cr)} says they were not what you would call grateful before, either.` };
    case 'story': {
      if (q) { addHeat(q, 10); if (q.outfitId !== null) addOutfitHeat(w.outfits[q.outfitId], 6); }
      const out = !!q && rng.chance(0.3);
      if (out) remember(w, q!.id, p.id, { kind: 'betrayal', act: 'sold_out', w: 12 });
      return { used: `gave ${nm(cr)} a story`, text: `It ran on page three, under a photograph of somebody else. ${q ? nm(q) : 'The man in it'} has had to explain it to ${q && isAlive(P(w, q.mother)) ? `${his(q)} mother` : `${q ? his(q) : 'his'} barber`}.${out ? ` ${He(q!)} also knows who ${first(cr)} had lunch with on Tuesday.` : ''}` };
    }
  }
  if (x.ask === 'money') cr.wealth += amt;
  return { used: `settled up in cash, ${money(amt)}`, text: some(c, [`${first(cr)} counted it, gave you back a five that had stuck to another five, and crossed the page out while you watched.`, `${first(cr)} put it in ${his(cr)} inside pocket without counting it and then went and counted it in your hall. You could hear ${him(cr)}.`], cr.id) };
}

// ---------------------------------------------------------------- the letters

export function wireTroubles() {
  registerSpecs({
    neighbour: request(doorstep, (n) => `${n.first} ${n.last} at the door`),
    favour_asked: request(across, (n) => `${nm(n)} asks for something`),

    home_trouble: {
      title: (c, x) => { const t = trouble(c, x), z = t && zOf(c.w, t); return z ? cap(z.about.id === me(c).id ? troubleTopic(c.w, t!) : yours(z)) : 'Trouble at home'; },
      text: (c, x) => { const t = trouble(c, x)!; return `${evMonth(c)}. ${troubleHome(c.w, t)}\n\n${hushAtHome(c, t)}`; },
      options: (c, x) => {
        const t = trouble(c, x), z = t && zOf(c.w, t);
        if (!t || !z || t.end) return [opt('leave', '"All right."')];
        const p = me(c), k = kin(c.w, p, z.who);
        const own = z.who.id === p.id;
        return [
          ...mine(c, t, () => ''), ...sent(c, t),
          ...patrons(c, t).map((q) => opt(`ask:${q.p.id}`, `"I will go and ask ${titled({ p: q.p })}."`, `${He(q.p)} ${q.way.able}. ${q.yes >= 0.75 ? `${He(q.p)} will say yes, and` : q.yes >= 0.5 ? `${He(q.p)} will probably say yes, and` : `${He(q.p)} may say no. If not,`} you will owe ${him(q.p)}.`)),
          own ? opt('leave', '"There is nothing to be done about it."', 'It goes the way it goes.')
            : opt('leave', k === 'father' ? '"Let Papa see to it."' : `"Let ${first(z.who)} see to it."`, `${He(z.who)} will find somebody, or ${he(z.who)} won't. What ${he(z.who)} owes for it, ${he(z.who)} owes, not you.`),
        ];
      },
      auto: (c, x) => { const t = trouble(c, x), w = t && bestWay(waysToHelp(c.w, me(c), t), me(c)); return w && (w.cost ?? 0) < me(c).wealth * 0.3 ? w.key : 'leave'; },
      resolve: (c, x, k) => {
        const { w, rng } = c, p = me(c), t = trouble(c, x), z = t && zOf(w, t);
        if (!t || !z || t.end) return late(c, t);
        if (k === 'leave') { t.next = w.day + rng.int(1, 4); return z.who.id === p.id ? 'You said nothing about it, and went on saying nothing, and everybody was very kind to you at supper.' : some(c, [`${first(z.who)} said good, because ${he(z.who)} had it in hand, and asked you to pass the bread.`, `${first(z.who)} put ${his(z.who)} coat on and went out. ${He(z.who)} did not say who ${he(z.who)} was going to see.`], t.id); }
        const thanks = () => { if (z.about.id !== p.id) remember(w, z.about.id, p.id, { kind: 'bond', act: 'was_there', w: 9 }); };
        if (k.startsWith('ask:')) {
          const q = patrons(c, t).find((y) => `ask:${y.p.id}` === k);
          if (!q) return 'You went round there, and it was too late in the day for it.';
          (t.asked ??= []).push(q.p.id);
          if (!rng.chance(q.yes)) {
            remember(w, p.id, q.p.id, { kind: 'slight', act: 'refused_favour', w: 5 });
            if (t.due > w.day + 2) raise(c, 'home_trouble', x, true);
            return some(c, [`${first(q.p)} said ${he(q.p)} would have to think about it, and showed you to the door while ${he(q.p)} was thinking.`, `${first(q.p)} listened to all of it. ${He(q.p)} said it was a terrible thing. ${He(q.p)} said it again on the stairs, and that was all ${he(q.p)} was going to do about it.`], q.p.id);
          }
          const r = helpWith(c, q.p, t, q.way.key, { debtor: p });
          if (r.good) thanks();
          if (!r.over && !t.end) t.next = w.day + rng.int(1, 4);
          return r.text;
        }
        const r = k.startsWith('by:') ? sendHim(c, t, k, true) : helpWith(c, p, t, k);
        if (!r) { if (t.due > w.day + 2) raise(c, 'home_trouble', x, true); return 'He would not do it, after everything. You came home and hung your coat up, and they looked at you, and you shook your head.'; }
        if (r.good) thanks();
        if (!r.over && !t.end) t.next = w.day + rng.int(1, 4);
        return r.text;
      },
    },

    help_offered: {
      title: (c, x) => `${nm(who(c, x.from)!)} offers`,
      text: (c, x) => {
        const { w } = c, p = me(c), h = who(c, x.from)!, t = trouble(c, x), z = t && zOf(w, t);
        const way = t && waysToHelp(w, h, t).find((q) => q.key === x.way);
        const open = some(c, [
          `${nm(h)} was passing your door${h.hood !== p.hood ? `, which is not on the way to anywhere ${he(h)} goes` : ', and had been passing it for some time'}.`,
          `${nm(h)} took you by the elbow outside church and walked you round the block.`,
          `${nm(h)} sent over a bottle, and then came over after it.`,
        ], h.id);
        return `${evMonth(c)}. ${open} ${He(h)} had heard about ${z ? (z.about.id === p.id ? 'your trouble' : yours(z)) : 'your trouble'}. ${way ? `${He(h)} ${way.able}, if you want it done.` : ''} ${some(c, [`${He(h)} said not to mention it, in the voice of a man who would be mentioning it.`.replace('a man', h.sex === 'm' ? 'a man' : 'a woman'), `You asked what ${he(h)} wanted for it. ${He(h)} looked hurt, and then ${he(h)} looked at your shoes.`], h.id + 1)}`;
      },
      options: (c, x) => {
        const p = me(c), h = who(c, x.from)!, n = Number(x.pay ?? 0);
        const pay = opt('pay', `"Then let me pay for it, and we are square." (${money(n)})`, `It gets done and nobody owes anybody. ${He(h)} may be a little hurt.`);
        return [
          opt('yes', '"I would be obliged to you."', `It gets done. You will owe ${him(h)}, and ${he(h)} will come for it one day.`),
          p.wealth < n ? greyed(pay, `It takes ${money(n)}`) : pay,
          opt('no', '"It is kind of you. We will manage."', 'You are free to manage.'),
        ];
      },
      auto: () => 'yes',
      resolve: (c, x, k) => {
        const { w, rng } = c, p = me(c), h = who(c, x.from), t = trouble(c, x), n = Number(x.pay ?? 0);
        if (!isAlive(h)) return;
        if (k === 'no') { remember(w, h.id, p.id, { kind: 'slight', act: 'turned_down', w: 2 }); return some(c, [`${first(h)} said of course, of course, and that the offer stood, and that ${he(h)} hoped it would not be needed.`, `${first(h)} put ${his(h)} hat back on. "Well," ${he(h)} said. "You know where I am." You had not asked.`], h.id); }
        if (!t || t.end) return late(c, t);
        const r = helpWith(c, h, t, String(x.way), k === 'pay' ? { debtor: p, noDebt: true } : { debtor: p });
        if (k === 'pay') { p.wealth -= n; h.wealth += n; (w.ledger ??= []).push({ day: w.day, line: `${nm(h)}, for his trouble`.replace('his', his(h)), amount: -n }); }
        if (!r.over && !t.end) t.next = w.day + rng.int(1, 5);
        return k === 'pay' ? `${r.text} You had ${money(n)} at ${his(h)} door before supper. ${He(h)} kept it.` : r.text;
      },
    },

    favour_called: {
      title: (c, x) => `${nm(who(c, x.creditor)!)} calls in a debt`,
      text: (c, x) => {
        const { w } = c, p = me(c), f = w.favours.find((q) => q.id === Number(x.favour)), cr = who(c, x.creditor)!;
        if (!f) return `${evMonth(c)}. ${creditorLine(w, cr)}`;
        const orig = P(w, f.creditor), of = P(w, f.debtor);
        const was = `In ${yearOf(f.day)}, ${orig ? nm(orig) : 'his family'} ${whatDone(f.what, of, p.id)}.`;
        const mineNow = of && of.id !== p.id ? ` ${cap(kin(w, p, of) ? `your ${kin(w, p, of)}` : nm(of))} never paid it back, and it has come down to you with the clock and the good spoons.` : '';
        const dead = orig && orig.id !== cr.id ? (isAlive(orig) ? ` ${orig.first} has sent ${cr.first} in ${his(orig)} place.` : ` ${nm(orig)} is dead. ${cr.first} has the book now.`) : '';
        return `${evMonth(c)}. ${was}${mineNow}${dead} ${creditorLine(w, cr)}${x.ask ? `\n\n${wants(c, x, cr)}` : ''}`;
      },
      options: (c, x) => {
        const { w } = c, p = me(c), f = w.favours.find((q) => q.id === Number(x.favour)), cr = who(c, x.creditor)!, t = trouble(c, x);
        const out: DecisionOption[] = [];
        if (x.ask === 'mend' && t && !t.end) {
          const ways = waysToHelp(w, p, t).filter((q) => !q.block && (!f || fits(f, q)));
          const best = ways.find((q) => q.key === x.way) ?? ways[0];
          for (const q of [best, ways.find((y) => y !== best)]) if (q) out.push(opt(`way:${q.key}`, q.label, `${q.hint}${oddsWord(q.odds)} Then the two of you are square.`));
        } else {
          const amt = Number(x.amt ?? (f ? worth(w, f) : 120));
          const ask = String(x.ask ?? 'money');
          const yes = (YES[ask] ?? YES.money)(c, { ...x, amt }, cr);
          out.push(PAID.has(ask) || !YES[ask] ? (p.wealth < amt ? greyed(yes, `It takes ${money(amt)}`) : yes) : yes);
          if (ask === 'money' && f && f.size !== 'small') { const half = Math.round(amt / 10) * 5; const h = opt('half', `"Half now. Half when I have it." (${money(half)})`, 'He will take it. The rest stays in the book.'.replace('He', He(cr))); out.push(p.wealth < half ? greyed(h, `It takes ${money(half)}`) : h); }
        }
        if (!f?.waited) out.push(opt('time', '"Give me a little time."', `${He(cr)} will come back. ${He(cr)} won't be put off twice.`));
        out.push(opt('refuse', '"Not this."', 'It goes in the book as refused, and people do ask to see the book.'));
        return out;
      },
      auto: (c, x) => { const t = trouble(c, x); return x.ask === 'mend' && t && !t.end ? `way:${x.way}` : PAID.has(String(x.ask ?? 'money')) && me(c).wealth < Number(x.amt ?? 0) ? 'refuse' : 'yes'; },
      resolve: (c, x, k) => {
        const { w } = c, p = me(c), f = w.favours.find((q) => q.id === Number(x.favour)), cr = who(c, x.creditor)!;
        if (!f || f.status !== 'open') return;
        if (k === 'refuse') { settleFavour(c, f, false, p, cr); return some(c, [`${first(cr)} put on ${his(cr)} ${cr.sex === 'm' ? 'hat' : 'gloves'} and left the coffee half finished. ${He(cr)} said good evening to everybody in the house by name.`, `${first(cr)} asked if you were sure. ${He(cr)} asked it kindly. Then ${he(cr)} took out a small book and a pencil and wrote for longer than one word takes.`], cr.id); }
        if (k === 'time') { f.waited = (f.waited ?? 0) + 1; (w.player.cool ??= {})[`called:${f.id}`] = w.day + 150; remember(w, cr.id, p.id, { kind: 'slight', act: 'put_off', w: 3 }); return `${first(cr)} said take all the time you need, and then said which month ${he(cr)} meant.`; }
        if (k === 'half') { const half = Math.round(Number(x.amt ?? worth(w, f)) / 10) * 5; p.wealth -= half; cr.wealth += half; (w.ledger ??= []).push({ day: w.day, line: `${nm(cr)}, on account`, amount: -half }); f.size = f.size === 'life' ? 'large' : 'small'; (w.player.cool ??= {})[`called:${f.id}`] = w.day + 240; return `${first(cr)} took the half, folded it once, and wrote something down that was longer than a number.`; }
        if (k.startsWith('way:')) {
          const t = trouble(c, x);
          if (!t || t.end) { (w.player.cool ??= {})[`called:${f.id}`] = w.day + 120; return `It had been settled by then. ${first(cr)} says you still owe ${him(cr)} one, and ${he(cr)} will think of something.`; }
          const r = helpWith(c, p, t, k.slice(4), { noDebt: true });
          settleFavour(c, f, true, p, cr, r.what ?? 'did what he could');
          return r.good ? `${r.text} ${first(cr)} has crossed you off.` : `${r.text} ${first(cr)} says a try is a try, and has crossed you off all the same.`;
        }
        // a letter from before debts were called in for anything in particular is paid in money
        const r = doIt(c, x.ask ? x : { ...x, ask: 'money', amt: worth(w, f) }, cr);
        settleFavour(c, f, true, p, cr, r.used);
        return r.text;
      },
    },
  });
  allowWait('home_trouble', 5); allowWait('help_offered', 6); allowWait('neighbour', 9); allowWait('favour_asked', 9);
}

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
void feel; void isInside;
