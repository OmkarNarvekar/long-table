// Troubles: what has gone wrong in somebody's life, who could put it right, and what it costs him to be helped.
//
// A favour is the answer to a trouble. A boy is in the lockup, a wife is in bed with a fever, the rent is two months late: it is
// true in the world from the day it starts, it belongs to a real person, and it goes bad on a day everybody can see coming. He
// pays for it himself if he can. If he can't, he goes to somebody who owes him, and then to whoever he knows with the money, the
// office or the nerve for it, and that person says yes or no. Whoever says yes and does it is owed. Nobody is owed for anything
// else, and nobody owes for a thing he did not agree to. The words and the cures are in troubles/home.ts and troubles/block.ts.
import type { Offer } from './directors/caller';
import { yearOf } from './calendar';
import type { Favour, FavourSize, Person, SkillKey, Trouble, TroubleKind, World } from './types';
import { age, chron, closeKin, ensureIndex, feel, getRel, has, hatred, he, him, houseMembers, isAlive, isInside, kinLabel, nid, P, remember, type Ctx } from './world';
import { bookWords, decideCallIn, favoursOwedTo, FAVOUR_WEIGHT, grantFavour, holderOf, settleFavour, whatDone } from './favours';
import { director } from './director';
import { standingGain } from './acts';
import { raise } from './events';
import { members } from './outfits';
import { seatsOf } from './seats';
import { moveSentiment } from './street';
import { first, He, His, his as hisOf, nm } from './text';
import { ANY_SHOP, BLOCK_KINDS } from './troubles/block';
import { HOME_KINDS, wed } from './troubles/home';
import { MORE_KINDS } from './troubles/more';
import { booked, CITY, civilian, CLERGY, free, GROWN, houseMoney, inLife, isYou, kinWord, money, pick, POLICE, price, Theirs, titled, turfOf, Yours, type Found, type KindDef, type WayDef, type Z } from './troubles/kit';

export const KINDS = Object.fromEntries([...HOME_KINDS, ...BLOCK_KINDS, ...MORE_KINDS].map((k) => [k.key, k])) as Record<TroubleKind, KindDef>;

/** One way a particular person could help with a particular trouble, ready to be shown. */
export interface Way { key: string; label: string; hint: string; cost?: number; block?: string; odds?: number; stat?: SkillKey; size: FavourSize; able: string }

// ---------------------------------------------------------------- reading them

/** Everything the words need. Undefined when somebody the trouble is about is gone for good. */
export function zOf(w: World, t: Trouble): Z | undefined {
  const who = P(w, t.who), about = t.about === undefined ? who : P(w, t.about);
  if (!who || !about) return undefined;
  return { w, t, yr: yearOf(w.day), who, about, self: about.id === who.id, other: P(w, t.other), venue: t.venue === undefined ? undefined : w.venues.find((v) => v.id === t.venue) };
}
/** The troubles nobody has settled yet, that have already begun. */
export const openTroubles = (w: World): Trouble[] => (w.troubles ?? []).filter((t) => !t.end && t.since <= w.day);

/** What is wrong in this person's life just now: his own trouble, or the one he shares with his wife or is the cause of. */
export function openTroubleOf(w: World, p: Person): Trouble | undefined {
  if (!w.troubles?.length) return undefined;
  let near: Trouble | undefined;
  for (const t of w.troubles) {
    if (t.end || t.since > w.day) continue;
    if (t.who === p.id) return t;
    if (t.about === p.id || w.people[t.who]?.spouse === p.id) near ??= t;
  }
  return near;
}
// the same for everybody at once, made once a day for the minds; an ended one is still in it until tomorrow
let hurt: { arr?: Trouble[]; day: number; len: number; map: Map<number, Trouble> } = { day: -1, len: 0, map: new Map() };
export function inTrouble(w: World): Map<number, Trouble> {
  const arr = w.troubles;
  if (hurt.arr === arr && hurt.day === w.day && hurt.len === (arr?.length ?? 0)) return hurt.map;
  hurt = { arr, day: w.day, len: arr?.length ?? 0, map: new Map() };
  for (const t of arr ?? []) if (!t.end && t.since <= w.day) { hurt.map.set(t.who, t); if (t.about !== undefined && !hurt.map.has(t.about)) hurt.map.set(t.about, t); }
  return hurt.map;
}
const houseHas = (w: World, houseId: number) => (w.troubles ?? []).some((t) => !t.end && w.people[t.who]?.houseId === houseId);

const def = (t: Trouble) => KINDS[t.kind];
/** In another man's story the player's own father is "your father Cosimo". */
function ours(z: Z, s: string): string {
  const pl = P(z.w, z.w.player.charId), k = pl && z.other && z.other.id !== pl.id ? kinLabel(z.w, pl, z.other) : undefined;
  if (!k || !z.other) return s;
  const full = `${z.other.first} ${z.other.last}`;
  return s.split(full).reduce((out, part, i) => (i ? `${out}${/(^|[.!?"]\s+|\n)$/.test(out) ? 'Your' : 'your'} ${k} ${z.other!.first}${part}` : part));
}
const HOUSEHOLD = new Set<TroubleKind>(['rent', 'shop', 'robbed', 'quarrel']);   // a wife says "we"
const OF_HIMSELF = new Set<TroubleKind>(['sick', 'work', 'papers']);              // the one it is about can tell it himself
/** A trouble as one particular person would tell it: his own, or the one he shares with the house he lives in. Undefined when it is
 *  not his to tell. */
export function zBy(w: World, t: Trouble, by: Person): Z | undefined {
  const z = zOf(w, t);
  if (!z || by.id === z.who.id) return z;
  if (by.id === z.about.id) return OF_HIMSELF.has(t.kind) ? { ...z, who: by, about: by, self: true } : undefined;
  if (z.who.spouse !== by.id) return undefined;
  if (HOUSEHOLD.has(t.kind)) return { ...z, who: by, about: by, self: true };
  if (z.self) return OF_HIMSELF.has(t.kind) ? { ...z, who: by, self: false } : undefined;
  return kinWord(w, by, z.about) ? { ...z, who: by } : undefined;
}
/** One sentence of what is wrong: "His boy Paul has been in the Halloran lockup since Tuesday, over a car that belongs to Edward Fogarty."
 *  On somebody's page it is told about that person: on Paul's own, "Paul has been in the Halloran lockup". */
export function troubleLine(w: World, t: Trouble, page?: Person): string {
  const z = zOf(w, t);
  if (!z) return '';
  const own = page ? zBy(w, t, page) : z;
  if (own) return ours(own, pick(def(t).line(own), t.v));
  if (page!.id === z.about.id) return ours(z, pick(def(t).line({ ...z, named: true }), t.v));
  const line = ours(z, pick(def(t).line(z), t.v)), mate = `${His(page!)} ${z.who.sex === 'm' ? 'husband' : 'wife'} ${z.who.first}`;
  return /^(He|She) /.test(line) ? line.replace(/^(He|She)/, mate) : `${mate} is in trouble. ${line}`;
}
/** The same in four or five words, for a list. */
export function troubleTitle(w: World, t: Trouble): string { const z = zOf(w, t); return z ? def(t).title(z) : ''; }
/** The same with his name in front: "Gino Costanzo: his accordion is gone". */
export function troubleShort(w: World, t: Trouble): string {
  const p = P(w, t.who);
  return p ? `${p.first} ${p.last}: ${troubleTitle(w, t).replace(/^(An?|The|His|Her|Sick|Out|Owes|Burying|Running|Bricks|Two|Short|Nothing|No)\b/, (x) => x.toLowerCase())}` : '';
}
/** What he comes about: "his boy Paul", "the rent". */
export function troubleTopic(w: World, t: Trouble): string { const z = zOf(w, t); return z ? def(t).topic(z) : ''; }
/** As he tells it himself, on the doorstep or across a table; or as his wife does, when it is she who has come. */
export function troubleAsk(w: World, t: Trouble, by?: Person): string { const z = by ? zBy(w, t, by) : zOf(w, t); return z ? ours(z, pick(def(t).ask(z), t.n ?? t.v + t.id)) : ''; }
/** As it is told in the player's own house. */
export function troubleHome(w: World, t: Trouble): string { const z = zOf(w, t); if (!z) return ''; const h = def(t).home?.(z); return h?.length ? ours(z, pick(h, t.n ?? t.v + t.id)) : troubleLine(w, t).replace(Theirs(z), Yours(z)); }

/** Has word of it reached this person? His own family, his own people and his own street, once it has had a few days to go round. */
export function hasHeard(w: World, t: Trouble, p: Person): boolean {
  if (t.who === p.id || t.about === p.id || t.other === p.id) return true;
  if (p.id === w.player.charId && t.heard) return true;
  const who = P(w, t.who);
  if (!who || w.day - t.since < 3) return false;
  if (who.houseId === p.houseId || (t.about !== undefined && P(w, t.about)?.houseId === p.houseId)) return true;
  if (closeKin(w, p).some((k) => k.id === t.who || k.id === t.about)) return true;
  const quiet = (t.kind === 'shylock' || t.kind === 'hunted' || t.kind === 'short') ? 2 : 4;   // some things a man keeps to himself
  if (who.outfitId !== null && who.outfitId === p.outfitId) return t.id % quiet !== 0;
  if (who.hood === p.hood) return t.id % quiet !== 1;
  return feel(w, who.id, p.id).affection >= 25;
}

// ---------------------------------------------------------------- who can do what

const ITS_OWN = new Set(['landlord', 'lender', 'slide']);   // the ways that belong to the other party himself
/** What this helper could do about it. Empty when he has neither the money, the office nor the standing for any of it. The city
 *  asks this of a great many people every day and reads none of the words, so it asks for them left out. */
export function waysToHelp(w: World, h: Person, t: Trouble, words = true): Way[] {
  const z = zOf(w, t);
  if (!z || t.end || !free(w, h) || age(w, h) < 16 || h.id === t.about) return [];
  const out: Way[] = [];
  for (const d of def(t).ways) {
    if (h.id === t.other && !ITS_OWN.has(d.key)) continue;
    const can = d.can(z, h);
    if (can === false) continue;
    const cost = d.cost?.(z, h);
    const block = typeof can === 'string' ? can : cost !== undefined && cost > h.wealth ? `it takes ${money(cost)}` : undefined;
    const y = { key: d.key, cost, block, odds: d.odds?.(z, h), stat: d.stat, size: d.size };
    // said to somebody else, he has a name: "will pay the doctor for Cosimo"
    out.push(words ? { ...y, label: d.label(z, h), hint: ours(z, d.hint(z, h)), able: ours(z, d.able(z.self && !isYou(z) ? { ...z, self: false } : z, h)) } : { ...y, label: '', hint: '', able: '' });
  }
  return out;
}

/** The people who owe this man something and could mend this for him: a debt well spent. */
export function brokersFor(w: World, h: Person, t: Trouble): { favour: Favour; by: Person; way: Way }[] {
  const out: { favour: Favour; by: Person; way: Way }[] = [];
  for (const f of favoursOwedTo(w, h.houseId)) {
    if (f.creditor !== h.id && isAlive(P(w, f.creditor))) continue;
    const by = holderOf(w, f.debtor, f.debtorHouse);
    if (!by || by.id === h.id || by.id === t.who || !free(w, by)) continue;
    const way = waysToHelp(w, by, t, by.id !== w.player.charId && (h.id === w.player.charId || h.houseId === w.player.houseId)).filter((x) => !x.block && FAVOUR_WEIGHT[x.size] <= FAVOUR_WEIGHT[f.size] * 2.4).sort((a, b) => (b.odds ?? 1) - (a.odds ?? 1))[0];
    if (way) out.push({ favour: f, by, way });
  }
  return out.sort((a, b) => (b.way.odds ?? 1) - (a.way.odds ?? 1));
}

// ---------------------------------------------------------------- doing it

const shutTrouble = (w: World, t: Trouble, how: NonNullable<Trouble['end']>['how'], by?: number, way?: string) => { t.end = { day: w.day, how, by, way }; t.next = undefined; };

export interface HelpOpts {
  /** The price has been taken already (a dossier action takes it before anything else happens). */
  paid?: boolean;
  /** The dice have been rolled already. */
  good?: boolean;
  /** Who will owe for it, if it is not the one whose trouble it is: a son who asked on his father's account. */
  debtor?: Person;
  /** Nobody owes for this one: it was paid for on the spot, or it settles a debt. */
  noDebt?: boolean;
}
/** Somebody helps. Pays what it costs, mends it (or doesn't), writes the debt, and says what happened. */
export function helpWith(c: Ctx, h: Person, t: Trouble, key: string, o: HelpOpts = {}): { good: boolean; over: boolean; text: string; what?: string } {
  const { w, rng } = c;
  const z = zOf(w, t);
  const d = z && !t.end ? def(t).ways.find((x) => x.key === key) : undefined;
  if (!z || !d || d.can(z, h) !== true) return { good: false, over: false, text: 'It has been settled already, one way or another.' };
  const cost = d.cost?.(z, h) ?? 0;
  if (cost && !o.paid) {
    h.wealth -= cost;
    if (h.id === w.player.charId) (w.ledger ??= []).push({ day: w.day, line: `for ${nm(z.who)}: ${def(t).title(z).toLowerCase()}`, amount: -cost });
  }
  const debtor = o.debtor ?? z.who;
  const forBook: Z = debtor.id === z.who.id ? z : { ...z, who: debtor, self: z.about.id === debtor.id };
  const what = d.what(forBook, h), tried = d.tried?.(forBook, h);
  const good = o.good ?? (d.odds ? rng.chance(d.odds(z, h)) : true);
  const mine = h.id === w.player.charId;
  if (good) {
    const text = mine ? ours(z, pick(d.told(z, h), t.id + w.day)) : '';
    d.good(c, z, h);
    shutTrouble(w, t, 'helped', h.id, key);
    if (t.kind === 'wedding') t.after = Math.max(t.due, w.day + 10);
    if (!o.noDebt) grantFavour(c, h, debtor, d.size, what);
    if (d.size !== 'small' || rng.chance(0.3)) standingGain(h, d.size === 'small' ? 1 : 2);
    if (h.outfitId !== null && h.rank !== 'none' && civilian(w, z.who)) moveSentiment(w, z.who.hood, h.outfitId, d.size === 'small' ? 1 : 1.6, 0);
    if (debtor.houseId !== h.houseId) record(c, z, h, what, d);
    return { good, over: true, text: mine ? text : debtor.id === w.player.charId ? received(c, z, h, what) : '', what };
  }
  const over = d.bad?.(c, z, h) ?? true;
  const text = mine && d.missed ? ours(z, pick(d.missed(z, h), t.id)) : '';
  if (over) shutTrouble(w, t, 'bad', h.id, key);
  // money was spent and he knows it: he owes for the trying, and no more than that
  if (over && tried && !o.noDebt) grantFavour(c, h, debtor, 'small', tried);
  if (!over) (t.asked ??= []).push(h.id);
  return { good, over, text: mine ? text : debtor.id === w.player.charId ? `${titled({ p: h })} tried. ${tried && over ? `${He(h)} ${bookWords(tried, debtor, w.player.charId)}, and it was not enough.` : 'It did not come off.'}` : '', what: tried };
}

/** What the player reads when somebody has mended something of his. */
function received(c: Ctx, z: Z, h: Person, what: string): string {
  const y = bookWords(what, z.w.people[z.w.player.charId], z.w.player.charId), by = titled({ p: h });
  return c.rng.pick([
    `${by} ${y}. You brought ${him(h)} an envelope and ${he(h)} pushed it back across the table with one finger.`,
    `${by} ${y}. ${He(h)} said it was nothing. ${He(h)} said it twice, and asked after your health.`,
    `${by} ${y}. By Sunday the butcher knew about it, and what he knew was mostly right.`,
    `${by} ${y}, and rang you ${he(h) === 'he' ? 'himself' : 'herself'} to say so.`,
  ]);
}

/** A line for the record, when either of them is somebody. */
function record(c: Ctx, z: Z, h: Person, what: string, d: WayDef) {
  const { w, rng } = c;
  const r = z.who, pl = w.player;
  const some = (p: Person) => p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'capo' || p.standing >= 40 || p.houseId === pl.houseId;
  if (h.id === pl.charId || !(some(h) || some(r)) || !rng.chance(h.houseId === pl.houseId || r.houseId === pl.houseId ? 1 : d.size === 'small' ? 0.12 : 0.3)) return;
  const tail = rng.pick([
    `Nobody wrote it down. ${first(r)} could tell you the date.`, `${first(r)} has not been asked for anything yet.`,
    `${first(r)} sent round a ham. ${first(h)} sent back the string.`, `${first(r)} went to thank ${him(h)} in ${hisOf(r)} good coat.`,
  ]);
  // (whoever has been named already is "him": "about work for his son Hyman. Rory gave him work")
  const about = def(z.t).topic(z), did = bookWords(what, r), named = booked(z), again = !z.self && about.includes(named) && !about.includes(`${named}'s`);
  const text = rng.chance(0.5)
    ? `${nm(r)} went to ${nm(h)} about ${about}. ${nm(h)} ${again ? did.replace(`${named}'s`, hisOf(z.about)).replace(named, him(z.about)) : did}. ${tail}`
    : `${nm(h)} ${whatDone(what, r)}. ${tail}`;
  chron(w, { kind: 'favour', people: [h.id, r.id], houses: [h.houseId, r.houseId], weight: 1, public: d.size !== 'large', text });
}

/** The player sends somebody who owes him. He does it, and the two of them are square; or he won't, and it is in the book as refused
 *  (undefined). `mine` when the trouble is the player's own, and there is nobody new to owe him for it. */
export function sendBroker(c: Ctx, h: Person, t: Trouble, favourId: number, mine: boolean): { good: boolean; over: boolean; text: string } | undefined {
  const { w } = c;
  const b = brokersFor(w, h, t).find((q) => q.favour.id === favourId), z = zOf(w, t);
  if (!b || !z) return { good: false, over: false, text: 'That is not possible any more.' };
  if (!decideCallIn(c, b.favour, b.by, h, (b.way.cost ?? 0) > b.by.wealth * 0.4 ? 22 : 10)) { settleFavour(c, b.favour, false, b.by, h); return undefined; }
  const r = helpWith(c, b.by, t, b.way.key, { noDebt: true, debtor: mine ? h : z.who });
  settleFavour(c, b.favour, true, b.by, h, mine ? `saw to something for ${nm(h)}` : `did a turn for ${nm(z.who)} because ${nm(h)} asked`);
  if (r.good && !mine) grantFavour(c, h, z.who, b.way.size, `sent ${nm(b.by)}, who ${r.what}`);
  const y = r.what ? bookWords(r.what, mine ? h : z.who, h.id) : 'did what could be done', by = titled({ p: b.by });
  const n = (w.player.told ??= {}).sent = (w.player.told?.sent ?? 0) + 1;
  return { ...r, text: r.good ? pick([
    `You rang ${by} and said what you wanted, and there was a pause, and ${he(b.by)} said yes. ${He(b.by)} ${y}. The two of you are square.`,
    `${by} had ${hisOf(b.by)} coat on before you had finished. ${He(b.by)} ${y}, and rang on Friday to be told that you were square.`,
    `${by} asked if this was the one, then. You said it was. ${He(b.by)} ${y}, and that is the end of it between you.`,
    `${by} ${y}. ${He(b.by)} did it well, and a day early, the way people do when they want to be finished with you.`,
  ], n) : pick([
    `${by} went and did what ${he(b.by)} could, and it was not enough. ${He(b.by)} says that makes you square. You suppose it does.`,
    `${by} tried. You could see that ${he(b.by)} had tried. It came to nothing, and ${hisOf(b.by)} page in the book is closed all the same.`,
  ], n) };
}

// ---------------------------------------------------------------- what the player has been told lately

/** Nothing of this kind has come to his door in the last three years or so, and never twice about the same person. */
function newToHim(w: World, kind: TroubleKind, about: number | undefined): boolean {
  const cool = w.player.cool;
  return (cool?.[`told:${kind}`] ?? 0) <= w.day && (about === undefined || (cool?.[`told:${kind}:${about}`] ?? 0) <= w.day);
}
/** What tells one trouble from another of its kind is a matter of words: these can be told a new way each time. */
const ANY_WORDS = new Set<TroubleKind>(['sick', 'rent', 'shylock', 'robbed', 'quarrel', 'steeple']);
/** Nobody has the same trouble twice, as far as the player hears of it. */
const FOR_GOOD = 20000;
/** It is put in front of him: said a way he has not heard, and not said again for a good while. Gives back how many he has had. */
function tell(w: World, t: Trouble): number {
  const cool = (w.player.cool ??= {}), told = (w.player.told ??= {});
  const n = told[t.kind] ?? 0;
  if (!t.heard && ANY_WORDS.has(t.kind)) t.v = n;
  if (!t.heard && t.kind === 'shop' && ANY_SHOP.includes(t.v)) t.v = pick(ANY_SHOP, n);
  t.n = n;
  told[t.kind] = n + 1;
  t.heard = true;
  cool[`told:${t.kind}`] = w.day + 1000;
  cool[`told:${t.kind}:${t.about ?? t.who}`] = w.day + FOR_GOOD;
  return (told.all = (told.all ?? 0) + 1);
}

// ---------------------------------------------------------------- how one starts

type Weights = Partial<Record<TroubleKind, number>>;
const OF_THE_STREET: Weights = { pinched: 3, sick: 1.5, rent: 3, shylock: 2, work: 3, shop: 5, school: 2, wedding: 2, draft: 5, husband: 1.5, locked_up: 1, robbed: 2, gone: 3, cards: 4, quarrel: 2, papers: 3 };
const OF_THE_LIFE: Weights = { pinched: 3, sick: 1.5, shylock: 1.5, short: 4, locked_up: 3, husband: 1, hunted: 3, school: 1, wedding: 1, draft: 3, gone: 1.5, papers: 1 };
const OF_AN_OFFICE: Weights = { campaign: 9, steeple: 9, post: 7, column: 7, shylock: 2.5, sick: 1.5, pinched: 3, school: 1, wedding: 1, husband: 0.5, gone: 1.5 };
const OF_MY_HOUSE: Weights = { pinched: 3, sick: 2, work: 2, school: 2, draft: 6, husband: 2, locked_up: 1.5, robbed: 1.5, gone: 2.5, cards: 3, quarrel: 1.5, papers: 2 };
/** A collar, a badge, a desk or a deadline: he does not come to a man's door with his hat in his hands. */
const PRESS = new Set(['editor', 'reporter']);
export const inOffice = (w: World, p: Person) => CITY.has(p.role) || POLICE.has(p.role) || CLERGY.has(p.role) || PRESS.has(p.role) || seatsOf(w).some((s) => s.holder === p.id);
/** The thirties are hard on a rent book. */
const hardTimes = (yr: number, k: TroubleKind) => (yr >= 1930 && yr <= 1939 && (k === 'work' || k === 'rent') ? 2.5 : yr >= 1975 && yr <= 1983 && k === 'work' ? 1.7 : 1);

/** For a trouble that is on its way to the player: the kinds he has had least of come first. */
const fresh = (w: World, ws: Weights): Weights => Object.fromEntries(Object.entries(ws).map(([k, n]) => [k, n / (1 + (w.player.told?.[k] ?? 0)) ** 1.5]));

/** Finds something that could truly be wrong with this person, and starts it. */
export function beginFor(c: Ctx, p: Person, weights: Weights, ok?: (k: TroubleKind, f: Found) => boolean): Trouble | undefined {
  const { w, rng } = c;
  if (houseHas(w, p.houseId)) return undefined;
  const yr = yearOf(w.day);
  const left = Object.entries(weights) as [TroubleKind, number][];
  while (left.length) {
    const e = rng.weighted(left, ([k, n]) => n * hardTimes(yr, k));
    if (!e) return undefined;
    left.splice(left.indexOf(e), 1);
    const f = KINDS[e[0]].find(c, p);
    if (f && (!ok || ok(e[0], f))) return begin(c, p, e[0], f);
  }
  return undefined;
}

export function begin(c: Ctx, p: Person, kind: TroubleKind, f: Found): Trouble {
  const { w, rng } = c;
  const k = KINDS[kind];
  const t: Trouble = {
    id: nid(w), kind, who: p.id, about: f.about, other: f.other, venue: f.venue, cost: f.cost, v: f.v ?? rng.int(0, 11), was: f.was,
    since: w.day - rng.int(0, 3), due: w.day + (f.days ?? rng.int(k.days[0], k.days[1])), next: w.day + rng.int(1, 6),
  };
  (w.troubles ??= []).push(t);
  const z = zOf(w, t);
  if (z) k.start?.(c, z);
  return t;
}

/** A death in a house with no money in it. Called for every death; most houses can bury their own. */
export function mourn(c: Ctx, dead: Person) {
  const { w } = c;
  if (dead.houseId === w.player.houseId || age(w, dead) < 1 || houseHas(w, dead.houseId)) return;
  const kin = [P(w, dead.spouse), ...closeKin(w, dead)].filter((k): k is Person => free(w, k) && age(w, k) >= GROWN && k.houseId === dead.houseId);
  if (!kin.length) return;
  const cost = price(w, 180);
  const p = kin.sort((a, b) => b.wealth - a.wealth)[0];
  if (p.wealth > cost * 1.2 || p.rank === 'boss' || p.id === w.player.charId) return;
  begin(c, p, 'burial', { about: dead.id, cost });
}

// ---------------------------------------------------------------- the month

/** Monthly: what goes wrong in the city. Every outfit has a street with people on it, every family has its own, and now and then
 *  it is the player's own house, or a door on his own block. */
export function troublesMonthly(c: Ctx) {
  const { w, rng } = c;
  w.troubles = (w.troubles ?? []).filter((t) => !t.end || t.after !== undefined || w.day - t.end.day < 400);
  const cool = w.player.cool;
  if (cool && Object.keys(cool).length > 200) for (const [k, d] of Object.entries(cool)) if (d <= w.day) delete cool[k];
  const idx = ensureIndex(w);
  // the streets: a door in a neighbourhood somebody holds
  for (const o of Object.values(w.outfits)) {
    if (o.dissolved || !o.turf.length || !rng.chance(0.34)) continue;
    const p = doorIn(c, rng.pick(o.turf));
    if (p) beginFor(c, p, OF_THE_STREET);
  }
  // the people the city keeps an eye on: the men, their families, the officials
  const full = [...idx.full];
  for (let i = 0; i < 3; i++) {
    const p = w.people[rng.pick(full)];
    if (!p || !free(w, p) || p.id === w.player.charId || p.houseId === w.player.houseId || age(w, p) < GROWN || w.houses[p.houseId]?.law) continue;
    beginFor(c, p, inLife(p) ? OF_THE_LIFE : inOffice(w, p) ? OF_AN_OFFICE : civilian(w, p) ? OF_THE_STREET : OF_THE_LIFE);
  }
  // an election makes beggars of the men who are standing in it
  for (const e of w.elections ?? []) if (e.winner === -1 && e.day > w.day + 8) for (const cd of e.candidates) { const p = P(w, cd.id); if (free(w, p) && p.houseId !== w.player.houseId && rng.chance(0.3)) beginFor(c, p, { campaign: 1 }); }
  // a man whose envelope is light
  for (const o of Object.values(w.outfits)) if (!o.dissolved) for (const p of members(w, o)) if (p.wealth < 40 && p.houseId !== w.player.houseId && rng.chance(0.05)) beginFor(c, p, { short: 1 });
  myOwnMonthly(c);
  goingRound(c);
}

// one walk round the city a day, whoever asks
let doors: { w?: World; day: number; by: Map<number, Person[]> } = { day: -1, by: new Map() };
/** Somebody ordinary and grown behind a door in this neighbourhood: a shopkeeper as often as not, because they have more to go wrong. */
function doorIn(c: Ctx, hood: number, ok: (p: Person) => boolean = () => true): Person | undefined {
  const { w, rng } = c;
  if (doors.w !== w || doors.day !== w.day) {
    doors = { w, day: w.day, by: new Map() };
    for (const id of ensureIndex(w).alive) {
      const p = w.people[id];
      if (p.outfitId !== null || p.rank !== 'none' || p.role === 'landlord' || CLERGY.has(p.role) || !civilian(w, p)) continue;
      const a = age(w, p);
      if (a >= 26 && a <= 70) { const l = doors.by.get(p.hood); if (l) l.push(p); else doors.by.set(p.hood, [p]); }
    }
  }
  const pool = (doors.by.get(hood) ?? []).filter((p) => p.houseId !== w.player.houseId && free(w, p) && !houseHas(w, p.houseId) && ok(p));
  if (!pool.length) return undefined;
  const keep = pool.filter((p) => w.venues.some((v) => v.proprietor === p.id));
  return keep.length && rng.chance(0.4) ? rng.pick(keep) : rng.pick(pool);
}

/** The player's own house, about once a year: his people have lives too, and it is his business when they go wrong. */
function myOwnMonthly(c: Ctx) {
  const { w, rng } = c;
  const pl = w.people[w.player.charId];
  if (!isAlive(pl) || age(w, pl) < 16) return;
  const cool = (w.player.cool ??= {});
  if ((cool['trouble:home'] ?? 0) > w.day || houseHas(w, pl.houseId) || !rng.chance(0.12)) return;
  // whose it is to deal with: the father if there is one, or the player himself
  const olds = houseMembers(w, pl.houseId).filter((p) => free(w, p) && age(w, p) >= 35 && p.hood === pl.hood && p.id !== pl.id);
  const heads = [P(w, w.houses[pl.houseId]?.head), ...olds, pl].filter((p, i, a): p is Person => free(w, p) && a.indexOf(p) === i);
  for (const p of heads) {
    const t = beginFor(c, p, fresh(w, OF_MY_HOUSE), (k, f) => newToHim(w, k, f.about ?? p.id));
    if (!t) continue;
    cool['trouble:home'] = w.day + 300;
    t.next = w.day + 25;   // his father waits to see what he does about it
    const n = tell(w, t);
    if (!isInside(w, pl) && !w.player.auto) raise(c, 'home_trouble', { who: t.about ?? t.who, trouble: t.id, n });
    return;
  }
}

/** Now and then it is somebody the player knows, or a door on his own street, and he hears of it while there is still time to do
 *  something about it. Nobody has asked him. It is on the Ledger, under word of trouble, and what he does is up to him. */
function goingRound(c: Ctx) {
  const { w, rng } = c;
  const pl = w.people[w.player.charId];
  if (w.player.auto || !free(w, pl) || age(w, pl) < 16 || !rng.chance(0.7)) return;
  if (openTroubles(w).filter((t) => P(w, t.who)?.houseId !== pl.houseId && hasHeard(w, t, pl)).length >= 2) return;
  const cool = (w.player.cool ??= {}), told = (w.player.told ??= {});
  const names = [...(ensureIndex(w).relsBy.get(pl.id) ?? [])].map((id) => w.people[id]).filter((p) => free(w, p) && p.houseId !== pl.houseId && age(w, p) >= GROWN && !houseHas(w, p.houseId) && (!w.houses[p.houseId]?.law || POLICE.has(p.role)));
  const p = names.length && rng.chance(0.65) ? rng.weighted(names, (q) => 1 + Math.abs(feel(w, pl.id, q.id).affection) / 20 + q.standing / 25 + (q.outfitId !== null && q.outfitId === pl.outfitId ? 1.5 : 0)) : doorIn(c, pl.hood);
  if (!p) return;
  const t = beginFor(c, p, fresh(w, inLife(p) ? OF_THE_LIFE : inOffice(w, p) ? OF_AN_OFFICE : OF_THE_STREET), (k, f) => (cool[`told:${k}:${f.about ?? p.id}`] ?? 0) <= w.day);
  if (!t) return;
  const n = told[t.kind] ?? 0;
  if (ANY_WORDS.has(t.kind)) t.v = n;
  told[t.kind] = n + 1;
  cool[`told:${t.kind}:${t.about ?? p.id}`] = w.day + FOR_GOOD;
  t.heard = true;
  t.next = w.day + rng.int(18, 30);   // he sits on it for a few weeks before he asks anybody
  t.due = Math.max(t.due, w.day + 21);
  const line = troubleLine(w, t);
  chron(w, { kind: 'trouble', head: troubleShort(w, t), people: [p.id, ...(t.about !== undefined && t.about !== p.id ? [t.about] : [])], houses: [p.houseId, pl.houseId], weight: 1, public: false, text: pick([
    `Word about ${nm(p)} got as far as your kitchen. ${line}`,
    `They were talking about ${nm(p)} outside the church. ${line}`,
    `Somebody at the next table had it about ${nm(p)}. ${line}`,
    `The barber was full of ${nm(p)}. ${line}`,
    `You heard about ${nm(p)} on the stairs, from two people, a floor apart. ${line}`,
  ], w.day + p.id) });
}

/** Is there something he could do about it with what he has? Nobody carries a trouble to a man who can only say no to it. */
const canHelp = (w: World, p: Person, t: Trouble) => waysToHelp(w, p, t, false).some((x) => !x.block && (x.cost ?? 0) <= p.wealth * 0.6);

/** Somebody from the player's block comes to his door with it, before anybody else's. Asked for by the letters, at their own pace. */
export function knock(c: Ctx): Trouble | undefined {
  const { w } = c;
  const pl = w.people[w.player.charId];
  if (!pl || (w.player.cool?.['trouble:ask'] ?? 0) > w.day) return undefined;
  // something already going round the block first; otherwise something that began this week
  const known = openTroubles(w).filter((t) => { const p = P(w, t.who); return free(w, p) && civilian(w, p) && p.hood === pl.hood && !t.asked?.includes(pl.id) && t.due > w.day + 6 && newToHim(w, t.kind, t.about ?? t.who) && canHelp(w, pl, t); })
    .sort((a, b) => (w.player.told?.[a.kind] ?? 0) - (w.player.told?.[b.kind] ?? 0) || a.id - b.id)[0];
  if (known) return known;
  for (let i = 0; i < 5; i++) {
    const p = doorIn(c, pl.hood);
    const t = p && beginFor(c, p, fresh(w, OF_THE_STREET), (k, f) => newToHim(w, k, f.about ?? p.id) && canHelp(w, pl, { id: 0, kind: k, who: p.id, about: f.about, other: f.other, venue: f.venue, cost: f.cost, v: f.v ?? 0, was: f.was, since: w.day, due: w.day + (f.days ?? 20), next: w.day }));
    if (t) return t;
  }
  return undefined;
}

/** The parish priest, about the church itself, if it is long enough since the last time. */
export function churchAsks(c: Ctx, fr: Person): Offer | undefined {
  const { w } = c;
  const old = openTroubles(w).find((t) => t.kind === 'steeple' && t.who === fr.id && !t.asked?.includes(w.player.charId));
  const f = old || !newToHim(w, 'steeple', undefined) || houseHas(w, fr.houseId) ? undefined : KINDS.steeple.find(c, fr);
  const t = old ?? (f && begin(c, fr, 'steeple', f));
  return t && canHelp(w, w.people[w.player.charId], t) ? asking(c, t) : undefined;
}

// ---------------------------------------------------------------- whom he asks

/** Everybody he could go to: people he knows, people who owe him, the men who hold his street, the priest, the ward, his in-laws. */
function askable(c: Ctx, z: Z): Person[] {
  const { w } = c;
  const { who, t } = z;
  const ids = new Set<number>(ensureIndex(w).relsBy.get(who.id) ?? []);
  for (const f of favoursOwedTo(w, who.houseId)) ids.add(f.debtor);
  const o = turfOf(w, who.hood);
  if (o) for (const id of ensureIndex(w).full) { const p = w.people[id]; if (p.outfitId === o.id && p.rank !== 'none' && (p.hood === who.hood || p.rank === 'boss' || p.rank === 'capo')) ids.add(id); }
  for (const s of seatsOf(w)) if (s.holder !== undefined && (s.kind === 'priest' || s.kind === 'ward' || s.kind === 'union' || s.kind === 'captain') && (!s.hoods.length || s.hoods.includes(who.hood))) ids.add(s.holder);
  for (const k of closeKin(w, who)) ids.add(k.id);
  if (t.other !== undefined && (t.kind === 'rent' || t.kind === 'short' || t.kind === 'shylock')) ids.add(t.other);
  return [...ids].map((id) => w.people[id]).filter((p) => free(w, p) && p.id !== who.id && p.id !== t.about && p.houseId !== who.houseId && age(w, p) >= GROWN && !t.asked?.includes(p.id));
}

/** Which way a helper left to himself would take: the one likeliest to work for the least of his money. */
export const bestWay = (ways: Way[], h: Person) => ways.filter((x) => !x.block && (x.cost ?? 0) <= h.wealth * 0.5).sort((a, b) => score(b, h) - score(a, h))[0];
const score = (x: Way, h: Person) => (x.odds ?? 1) * 100 - ((x.cost ?? 0) / Math.max(60, h.wealth)) * 90;

/** How ready somebody is to put himself out for this person. Above 25 he says yes. */
export function readiness(w: World, h: Person, z: Z, way: Way): number {
  const { who } = z;
  const f = getRel(w, h.id, who.id)?.f;
  const rising = h.ambition.kind === 'rise' || h.ambition.kind === 'chair';
  const mine = inLife(h) && h.outfitId !== null && !!w.outfits[h.outfitId]?.turf.includes(who.hood) && civilian(w, who);
  return 20 + (f ? f.affection * 0.4 + f.respect * 0.1 : 0) - hatred(w, h.id, who.id) * 1.4
    + (has(h, 'generous') ? 14 : 0) + (has(h, 'devout') ? 4 : 0) + (has(h, 'merciful') ? 5 : 0) - (has(h, 'greedy') ? 12 : 0) - (has(h, 'cruel') ? 9 : 0) - (has(h, 'lonewolf') ? 6 : 0)
    + (mine ? 13 : 0) + (rising && who.standing > h.standing + 8 ? 13 : 0) + (closeKin(w, h).some((k) => k.id === who.id) ? 28 : 0) + (CLERGY.has(h.role) ? 10 : 0)
    + (h.outfitId !== null && h.outfitId === who.outfitId ? 6 : 0) - ((way.cost ?? 0) / Math.max(50, h.wealth)) * 45;
}

/** The same as a chance, for a person who is asked to his face. */
export const yesOdds = (w: World, h: Person, z: Z, way: Way) => 1 / (1 + Math.exp(-(readiness(w, h, z, way) - 25) / 7));

/** He goes to somebody. A debt he is owed comes first; then the best person he can think of who has the means. */
function seek(c: Ctx, t: Trouble) {
  const { w, rng } = c;
  const z = zOf(w, t);
  if (!z) { shutTrouble(w, t, 'over'); return; }
  const { who } = z;
  if (who.id === w.player.charId && !w.player.auto) { t.next = undefined; return; }   // his own trouble is his to take to somebody, or not
  const k = def(t);
  // a family that can pay for it pays for it, and there is nothing to owe
  if (k.pays && who.houseId !== w.player.houseId && houseMoney(w, who) > t.cost * 3) { const d = k.ways.find((x) => x.key === k.pays); if (d) { who.wealth -= Math.min(t.cost, Math.max(0, who.wealth)); d.good(c, z, who); shutTrouble(w, t, 'managed', who.id, d.key); if (t.kind === 'wedding') t.after = t.due; return; } }
  // somebody who owes him
  const owed = brokersFor(w, who, t).filter((b) => b.by.id !== w.player.charId || w.player.auto)[0];
  if (owed && !t.asked?.includes(owed.by.id)) {
    const yes = decideCallIn(c, owed.favour, owed.by, who, 8 + ((owed.way.cost ?? 0) > owed.by.wealth * 0.4 ? 15 : 0));
    settleFavour(c, owed.favour, yes, owed.by, who);
    if (yes) { const r = helpWith(c, owed.by, t, owed.way.key, { noDebt: true }); owed.favour.used = r.what; if (r.over) return; }
    (t.asked ??= []).push(owed.by.id);
    t.next = w.day + rng.int(4, 12);
    return;
  }
  const cands: { p: Person; way: Way; s: number }[] = [];
  const pl = w.people[w.player.charId], family = new Set(closeKin(w, who).map((k) => k.id));
  // the people he thinks of first, and only then what each of them could do about it
  const thought = askable(c, z).map((p) => {
    const f = getRel(w, who.id, p.id)?.f;
    return { p, s: (f ? f.affection * 0.5 + f.respect * 0.12 + f.trust * 0.2 : 0) + (family.has(p.id) ? 25 : 0) + (p.outfitId !== null && p.outfitId === who.outfitId ? 14 : 0) + (p.hood === who.hood ? 10 : 0) + p.rep.generosity * 0.15 + p.standing * 0.12 + rng.gauss() * 9 };
  }).sort((a, b) => b.s - a.s);
  for (const { p, s } of thought) {
    if (cands.length >= 5) break;
    if (p.id === pl?.id && !w.player.auto && (who.houseId === pl.houseId || (w.player.cool?.['trouble:ask'] ?? 0) > w.day || !newToHim(w, t.kind, t.kind === 'steeple' ? undefined : t.about ?? t.who) || !hasReasonToAsk(w, who, pl))) continue;
    const h = hatred(w, who.id, p.id);
    if (h > 20) continue;
    const way = bestWay(waysToHelp(w, p, t, false), p);
    if (!way) continue;
    cands.push({ p, way, s: s + (way.odds ?? 1) * 18 - h });
  }
  cands.sort((a, b) => b.s - a.s);
  const best = cands[0];
  (t.asked ??= []);
  if (!best) { t.next = t.due + 1; return; }
  t.asked.push(best.p.id);
  if (best.p.id === pl?.id && !w.player.auto) { askPlayer(c, t); return; }
  const yes = readiness(w, best.p, z, best.way) + rng.gauss() * 8 > 25;
  if (yes) { const r = helpWith(c, best.p, t, best.way.key); if (r.over) return; }
  else if (inLife(who) || rng.chance(0.4)) remember(w, who.id, best.p.id, { kind: 'slight', act: 'turned_away', w: 3 });
  t.next = t.asked.length >= 4 ? t.due + 1 : w.day + rng.int(3, 11);
}

/** A stranger does not climb the stairs of a man he has never heard of. */
function hasReasonToAsk(w: World, who: Person, pl: Person): boolean {
  if (getRel(w, who.id, pl.id)) return true;
  return who.hood === pl.hood && (pl.standing >= 12 || pl.rep.generosity >= 10);
}

/** It comes to the player as a letter: a neighbour at the door, or a man he knows across a table. */
export function askPlayer(c: Ctx, t: Trouble) {
  const x = asking(c, t); if (!x) return;
  x.taken!(c); raise(c, x.kind, x.with!);
}
/** He would like to ask the player: the letter, and what follows from its being sent. */
export function asking(c: Ctx, t: Trouble): Offer | undefined {
  const { w } = c, who = P(w, t.who), pl = w.people[w.player.charId];
  if (!who || !pl) return undefined;
  return {
    kind: civilian(w, who) && !inOffice(w, who) ? 'neighbour' : 'favour_asked', with: { who: who.id, trouble: t.id, n: w.player.told?.doors ?? 0 },
    taken: () => {
      const told = (w.player.told ??= {}); told.doors = (told.doors ?? 0) + 1;   // the way that they come to him goes round, whatever it is about
      (w.player.cool ??= {})['trouble:ask'] = w.day + 40;
      tell(w, t);
      if (!(t.asked ??= []).includes(pl.id)) t.asked.push(pl.id);
      t.next = w.day + 45;   // he waits for an answer; the answer says when he goes elsewhere
      if (who.tier !== 'full') { who.tier = 'full'; ensureIndex(w).full.add(who.id); }
    },
  };
}

/** Somebody hears of it and offers before he is asked: a man on his way up, or a kind one. The one in trouble has to say yes. */
export function offerHelp(c: Ctx, h: Person, t: Trouble) {
  const { w } = c;
  const z = zOf(w, t);
  if (!z || t.end || t.asked?.includes(h.id)) return;
  const way = bestWay(waysToHelp(w, h, t, false), h);
  if (!way) return;
  (t.asked ??= []).push(h.id);
  const pl = w.people[w.player.charId];
  if (z.who.houseId === w.player.houseId && pl && !w.player.auto) { if (!isInside(w, pl)) raise(c, 'help_offered', { from: h.id, trouble: t.id, way: way.key, pay: way.cost ?? price(w, way.size === 'small' ? 90 : 350) }); return; }
  if (hatred(w, z.who.id, h.id) > 18 || (has(z.who, 'proud') && c.rng.chance(0.4))) return;
  helpWith(c, h, t, way.key);
}

// ---------------------------------------------------------------- the day

/** Daily: it settles itself, or he goes to somebody about it, or its day comes and nobody has helped. */
export function troublesDaily(c: Ctx) {
  const { w } = c;
  if (!w.troubles?.length) return;
  for (const t of [...w.troubles]) {
    if (t.end) { if (t.after !== undefined && t.after <= w.day) { t.after = undefined; const z = zOf(w, t); if (z && t.kind === 'wedding') wed(c, z); } continue; }
    if (t.since > w.day) continue;
    const z = zOf(w, t);
    if (!z || !isAlive(z.who) || (t.kind !== 'burial' && def(t).over(z))) { shutTrouble(w, t, 'over'); continue; }
    if (t.due <= w.day) {
      // a letter about it may still be on the player's desk: it waits for him a few days more
      if (w.pending.some((d) => Number(d.ctx.trouble) === t.id) && w.day - t.due < 12) continue;
      const text = def(t).worse(c, z);
      shutTrouble(w, t, 'bad');
      const near = z.who.houseId === w.player.houseId || t.heard === true;
      if (near && text && !w.player.auto) chron(w, { kind: z.who.houseId === w.player.houseId ? 'life' : 'trouble', text, people: [z.who.id, ...(t.about !== undefined ? [t.about] : [])], houses: [z.who.houseId, ...(near ? [w.player.houseId] : [])], weight: 1, public: false });
      continue;
    }
    if (t.next !== undefined && t.next <= w.day && !isInside(w, z.who)) seek(c, t);
  }
}

/** Is it quiet enough on the player's desk for a knock at the door? */
export const lullOf = (w: World) => { const q = director.quietFor(w); return q >= 90 ? 12 : q >= 60 ? 3 : 1; };
