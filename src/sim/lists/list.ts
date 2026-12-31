// The people who pay. Protection and lending don't live off whoever walks in: they live off a few people with names, and each of them has a
// reason to pay and a reason not to. `People` is what is true of any such list. Who is on it, what they are worth and what becomes of them is
// the business of its kind: a round of shopkeepers (round.ts) or the ones who owe (loans.ts). Which kind a racket has is on the racket's sheet
// (`list`), and nothing here goes by a racket's name.
import { anew } from '../again';
import { yearOf } from '../calendar';
import { RACKETS } from '../data/rackets';
import { runner } from '../connected';
import { infl } from '../kit';
import { his, nm } from '../text';
import type { Person, Venue, World } from '../types';
import { isAlive, isInside, P, remember, skill, spendHours, type Ctx } from '../world';
import type { Payer, PayList } from './types';

export type ListKind = 'round' | 'loans';
export interface Why { t: string; n: number; tip: string }
export const lim = (n: number, a = 0, b = 100) => Math.max(a, Math.min(b, n));
export const me = (w: World): Person | undefined => w.people[w.player.charId];
/** Dollars of 1920, in the money of the day. */
export const now = (w: World, n: number) => Math.max(1, Math.round((n * infl(w)) / (infl(w) > 4 ? 5 : 1)) * (infl(w) > 4 ? 5 : 1));
const MONTH = 30.44;

/** How much of the take is these people. The rest is small change from people whom nobody has written down. */
const NAMED = 0.35, BEST = 1.5;
/** How well they have to think of him, taken together, before they begin to look out for him. */
export const FRIENDS = 62;
/** How long one visit lasts them. */
const VISIT = 60;
export const listHooks: { raise?: (c: Ctx, kind: string, ctx: Record<string, string | number>) => void } = {};

export interface Asking { label: string; hint: string }
export abstract class People {
  abstract readonly kind: ListKind;
  /** What the list is called, and the line on the sum that it stands behind. */
  abstract readonly title: string; abstract readonly line: string; abstract readonly tip: string;
  /** The three ways to ask, the least first. */
  abstract readonly asks: readonly [Asking, Asking, Asking];
  abstract readonly words: { add: string; addTip: string; drop: string; dropTip: string; off: string; offTip: string; none: string };
  constructor(readonly w: World, readonly v: Venue) {}

  get list(): PayList { return (this.v.names ??= { xs: [] }); }
  get xs(): Payer[] { return this.v.names?.xs ?? []; }
  person(x: Payer): Person | undefined { const p = P(this.w, x.who); return isAlive(p) ? p : undefined; }
  of(id: number | string | undefined): Payer | undefined { return this.xs.find((x) => x.who === Number(id)); }
  /** How many there is room for, and how many of them an ordinary place lives off. */
  get most(): number { return 5 + this.v.tier * 2; }
  get plain(): number { return 3 + this.v.tier; }
  note(t: string) { const l = this.list; (l.log ??= []).push({ d: this.w.day, t }); if (l.log.length > 12) l.log.shift(); }

  /** The ones who could be asked: nobody who has left this list not long ago, or is on another. */
  protected not(): Set<number> { const { w } = this, s = onLists(w); for (const o of this.v.names?.out ?? []) if (o.until > w.day) s.add(o.who); return s; }
  /** What it is worth in a month that they pay: 1 is an ordinary payer at the usual. */
  abstract worth(x: Payer): number;
  /** What they have against it, or for it, that is only true of this kind. */
  protected abstract also(x: Payer): Why[];
  /** What the page says about them. */
  abstract about(x: Payer): string;
  /** Somebody who could be on it. The same ones for the whole month, so that they can be looked at twice. */
  abstract could(): Payer[];
  /** What it costs to put them on it, today. */
  price(_x: Payer): number { return 0; }
  /** What a month of being asked for that much does to them. */
  protected wears(_x: Payer): void { /* nothing, unless the kind says so */ }
  /** They paid, or they didn't. */
  protected abstract paid(c: Ctx, x: Payer): void;
  /** They have stopped, and it isn't going to start again. */
  protected abstract lost(c: Ctx, x: Payer): void;
  /** Somebody on it has died. */
  protected abstract died(c: Ctx, x: Payer): void;
  /** What is said when they are let go, or taken on. */
  abstract saidDrop(c: Ctx, x: Payer, p: Person): string;
  abstract saidAdd(c: Ctx, x: Payer, p: Person): string;

  // ---- what they do

  isOff(x: Payer) { return (x.off ?? 0) > this.w.day; }
  /** Why they pay. It adds up to the chance that they do. */
  why(x: Payer, ask = x.ask): Why[] {
    return [
      { t: 'People mostly do', n: 0.44, tip: 'It\'s easier than not paying, and it\'s only money.' },
      { t: 'How they feel about you', n: x.like * 0.0048, tip: 'Somebody who likes you finds it. It goes up when you do something for them, and it wears off if you never come round.' },
      { t: 'What they think you\'d do', n: x.fear * 0.0045, tip: 'Fear works at once. It also wears off, and somebody who is only afraid of you will talk to the first policeman who is kind.' },
      { t: this.asks[ask].label, n: [0.07, 0, -0.17][ask], tip: this.asks[ask].hint },
      ...this.also(x),
    ].filter((y) => Math.abs(y.n) >= 0.005);
  }
  will(x: Payer, ask = x.ask): number { return this.isOff(x) || isInside(this.w, P(this.w, x.who)!) ? 0 : lim(this.why(x, ask).reduce((n, y) => n + y.n, 0), 0.05, 0.98); }
  /** What one of them adds to an ordinary place's take, as a share of it. */
  adds(x: Payer): number { const on = this.xs.includes(x), one = this.worth(x) * this.will(x), rest = this.brings() - (on ? one : 0); return this.sums(rest + one) - this.sums(rest); }
  /** What the whole list brings, in ordinary payers. */
  private brings(): number { return this.xs.reduce((n, x) => n + this.worth(x) * this.will(x), 0); }
  /** What each one past an ordinary list is worth, as a share of an ordinary place's take, and the most that a list can come to. */
  protected get past(): number { return NAMED / this.usual; }
  protected get best(): number { return BEST; }
  private sums(n: number): number { return lim(1 - NAMED + NAMED * Math.min(1, n / this.usual) + this.past * Math.max(0, n - this.usual), 1 - NAMED, this.best); }
  /** What an ordinary list here comes to. A neighbourhood with two shops in it can't be asked for five. */
  get usual(): number { return Math.max(1, this.v.names?.norm ?? this.plain) * 0.8; }
  /** What the whole list does to the take. An ordinary list comes to 1. */
  get factor(): number { return this.v.names && (this.xs.length || this.v.names.norm !== 0) ? this.sums(this.brings()) : 1; }

  // ---- the month

  /** The ones who were paying before he ever looked. */
  begin(c: Ctx) {
    if (this.v.names) return; this.v.names = { xs: [], by: this.v.owner };
    for (const x of c.rng.shuffle(this.could()).slice(0, this.plain)) { x.like = c.rng.int(34, 58); x.fear = c.rng.int(24, 44); x.since = this.w.day - c.rng.int(60, 900); this.xs.push(x); }
    if (this.xs.length < this.plain) this.list.norm = this.xs.length;
  }
  month(c: Ctx) {
    this.begin(c); const { w } = this;
    for (const x of [...this.xs]) {
      const p = P(w, x.who);
      if (!isAlive(p)) { this.died(c, x); continue; }
      if (p.outfitId !== null) { this.drop(x); this.note(`${nm(p)} has gone in with somebody, and nobody asks ${his(p)} sort for money.`); continue; }
      x.like = lim(x.like + [1.6, 0, -2.6][x.ask] + (44 - x.like) * 0.025); x.fear = lim(x.fear + (14 - x.fear) * 0.05);
      this.wears(x); if (this.isOff(x) || isInside(w, p)) continue;
      if (c.rng.chance(this.will(x))) { x.late = 0; this.paid(c, x); } else x.late++;
      if (x.talks !== undefined) { this.v.heat = lim(this.v.heat + 4); if (x.like > 40 || w.day - x.talks > 540) x.talks = undefined; }
      else if (x.like < 20 && c.rng.chance(x.fear < 55 ? 0.07 : 0.03)) { x.talks = w.day; this.note(`${nm(p)} has been seen having coffee with a man who had a notebook.`); }
      if (x.late >= this.gone(x)) { this.lost(c, x); this.drop(x); for (const y of this.xs) y.fear = lim(y.fear - 4); }
    }
    // somebody who is well treated keeps an eye on the street for you
    if (this.xs.length > 2 && this.xs.reduce((n, x) => n + x.like, 0) / this.xs.length > FRIENDS) this.v.heat = lim(this.v.heat - 3);
    const mind = runner(w, this.v);
    if (this.v.book?.auto && mind) this.minded(c, mind);
  }
  /** Whoever minds the place for him sees to it in his own way. */
  private minded(c: Ctx, m: Person) {
    const hard = m.traits.includes('cruel') || m.traits.includes('wrathful');
    for (const x of this.xs) if (x.late >= 2) { if (hard) { x.fear = lim(x.fear + 14); x.like = lim(x.like - 10); x.late = 0; } else { x.off = this.w.day + 45; x.late = 0; x.like = lim(x.like + 5); } }
    if (this.xs.length < this.plain && c.rng.chance(0.4)) { const x = this.could()[0]; if (x) this.xs.push(x); }
  }
  /** Everybody the page shows: the ones on it, and the ones who could be. */
  shown(): Person[] { return [...this.xs, ...(this.v.names ? this.could().slice(0, 3) : [])].flatMap((x) => this.person(x) ?? []); }
  /** How many months in a row before they are never coming back. Somebody who is squeezed goes sooner. */
  gone(x: Payer) { return x.ask === 2 ? 3 : 5; }
  /** Off it, and not to be asked again for some years. */
  drop(x: Payer, years = 6) { const l = this.list; l.xs = l.xs.filter((y) => y !== x); l.out = [...(l.out ?? []).filter((o) => o.until > this.w.day && o.who !== x.who), { who: x.who, until: this.w.day + Math.round(years * 365) }]; }

  // ---- what he can do about one of them. `say` puts it in the record.

  ask(x: Payer, n: 0 | 1 | 2): string { x.ask = n; return this.asks[n].hint; }
  bar(x: Payer): string | undefined { const d = VISIT - (this.w.day - (x.seen ?? -VISIT)); return d > 0 ? `You were there not long ago. Leave it for about ${Math.max(1, Math.ceil(d / 7))} more week${Math.ceil(d / 7) > 1 ? 's' : ''}.` : undefined; }
  call(x: Payer) { x.seen = this.w.day; x.like = lim(x.like + 9 + Math.max(0, skill(me(this.w)!, 'presence') - 6) * 0.9); if (x.talks !== undefined && x.like > 34) x.talks = undefined; }
  lean(x: Payer) {
    x.seen = this.w.day; x.fear = lim(x.fear + 14 + Math.max(0, skill(me(this.w)!, 'nerve') - 6) * 1.2); x.like = lim(x.like - 13); x.late = Math.max(0, x.late - 1); this.v.heat = lim(this.v.heat + 3);
    remember(this.w, x.who, me(this.w)!.id, { kind: 'dread', act: 'threatened', w: 8 });
  }
  letOff(x: Payer) { x.off = this.w.day + 2 * MONTH; x.late = 0; x.like = lim(x.like + 10); x.fear = lim(x.fear - 3); }
}

// ---------------------------------------------------------------- how to find them

type Make = new (w: World, v: Venue) => People;
const KINDS = {} as Record<ListKind, Make>;
export const addKind = (k: ListKind, make: Make) => { KINDS[k] = make; };
/** Whoever pays at this place, if it is the sort of trade that lives off people with names. */
export function peopleOf(w: World, v: Venue): People | undefined { const k = v.racket && RACKETS[v.racket].list; return k && KINDS[k] ? new KINDS[k](w, v) : undefined; }
/** What they do to the take, for the one sum (houseCalc). A place that nobody has a list for is exactly 1. */
export function listLine(w: World, v: Venue): { label: string; factor: number; tip: string } | undefined { const l = v.names && peopleOf(w, v); return l ? { label: l.line, factor: l.factor, tip: l.tip } : undefined; }
/** The lists that the player keeps himself, and somebody on one of them. */
export const myLists = (w: World, kind?: ListKind): People[] => { const p = me(w); return !p || p.outfitId === null ? [] : w.venues.flatMap((v) => { if (v.owner !== p.outfitId || !v.names || !v.book?.on || v.book.auto) return []; const l = peopleOf(w, v); return l && (!kind || l.kind === kind) ? [l] : []; }); };
export function payer(w: World, id: number | string | undefined, kind?: ListKind): { l: People; x: Payer } | undefined { for (const l of myLists(w, kind)) { const x = l.of(id); if (x) return { l, x }; } return undefined; }
/** Everybody who is on any list in the city, so that nobody is asked twice. */
export const onLists = (w: World): Set<number> => new Set(w.venues.flatMap((v) => v.names?.xs.map((x) => x.who) ?? []));

export function listsMonthly(c: Ctx) {
  const { w } = c;
  for (const v of w.venues) {
    if (v.names && v.names.by !== v.owner) v.names = undefined;
    if (!v.racket || !v.book?.on) continue;
    const l = peopleOf(w, v); if (!l) { v.names = undefined; continue; }
    if ((v.closedUntil ?? 0) > w.day || (v.turning ?? 0) > w.day) { l.begin(c); for (const x of l.xs) x.fear = lim(x.fear - 3); continue; }
    l.month(c);
  }
}

/** The same order for the same people all month, with no dice, because the page is only looking. */
export const mix = (w: World, a: number) => { let x = Math.imul(a + 1, 2654435761) ^ Math.imul(Math.floor(w.day / MONTH) + 7, 40503); x = Math.imul(x ^ (x >>> 15), 2246822519); return (x ^ (x >>> 13)) >>> 0; };
export const yearNow = (w: World) => yearOf(w.day);

// ---------------------------------------------------------------- his hand on it, and the page

const HOUR = 1;
/** `key` is what to do, who to, and how: `ask:41:2`, `call:41`. */
export function listAct(c: Ctx, v: Venue, key: string | undefined, say: (t: string) => string): string {
  const { w } = c, l = peopleOf(w, v), [act, id, how] = (key ?? '').split(':'), pl = me(w)!; if (!l) return 'Not possible.'; l.begin(c);
  if (act === 'add') {
    const x = l.could().find((y) => y.who === Number(id)), p = x && l.person(x); if (!x || !p) return 'Not possible.';
    if (l.xs.length >= l.most) return `You have ${l.most} names, and that is all that a place this size can carry.`;
    const n = l.price(x); if (pl.wealth < n) return `You haven't got $${n.toLocaleString('en-US')}.`; if ((w.player.ap ?? 0) < HOUR) return 'Not enough hours left today.';
    spendHours(w, HOUR); if (n) { pl.wealth -= n; (w.ledger ??= []).push({ day: w.day, line: `lent to ${nm(p)}`, amount: -n }); }
    x.since = w.day; if (n) x.lent = 1; l.list.xs.push(x); return say(l.saidAdd(c, x, p));
  }
  const x = l.of(id), p = x && l.person(x); if (!x || !p) return 'They aren\'t on it any more.';
  if (act === 'ask') { const n = Number(how); return n === 0 || n === 1 || n === 2 ? l.ask(x, n) : 'Not possible.'; }
  if (act === 'drop') { const t = l.saidDrop(c, x, p); l.drop(x); return say(t); }
  if (act === 'off') { if (l.isOff(x)) return 'Nobody is asking them for anything now.'; l.letOff(x); return say(anewOff(c, nm(p))); }
  if (act !== 'call' && act !== 'lean') return 'Not possible.';
  const bar = l.bar(x); if (bar) return bar; if ((w.player.ap ?? 0) < HOUR) return 'Not enough hours left today.';
  spendHours(w, HOUR); if (act === 'call') { l.call(x); return say(SAID.call(c, nm(p))); } l.lean(x); return say(SAID.lean(c, nm(p)));
}
const fill = (t: string, n: string) => t.split('{n}').join(n);
const CALL = [
  'You asked after the family, and {n} told you, for forty minutes. There was cake. You were given some to take home.',
  '{n} had thought that you\'d come for the money. When it turned out that you hadn\'t, there was nowhere to put the hands, and then there was coffee.',
  'You carried a box in from the kerb for {n}. It had been standing there since the morning, and it was only heavy at one end.',
];
const LEAN = [
  'You picked things up, and looked at them, and put them down in the wrong places. {n} didn\'t move them back until you\'d gone.',
  'You stood between {n} and the door, and talked about the weather, and how quickly it can turn.',
  '{n} said that there wasn\'t any. You sat down to wait. It took nine minutes, and it was in a boot.',
];
const OFF = ['{n} needn\'t find anything for two months. It took you three tries to say it, because nobody had ever said it before.', 'You told {n} to leave it until things were better. You were looked at very hard, for the catch.'];
const SAID = { call: (c: Ctx, n: string) => fill(anew(c, 'list:call', CALL), n), lean: (c: Ctx, n: string) => fill(anew(c, 'list:lean', LEAN), n) };
const anewOff = (c: Ctx, n: string) => fill(anew(c, 'list:off', OFF), n);

export interface ListView {
  kind: ListKind; title: string; tip: string; pct: number; most: number;
  xs: { id: number; about: string; ask: 0 | 1 | 2; pays: number; will: number; why: Why[]; like: number; fear: number; late: number; off?: number; talks: boolean; bar?: string }[];
  asks: { label: string; hint: string }[];
  could: { id: number; about: string; price: number }[]; full: boolean;
  words: People['words']; /** Nobody has written the names down yet: it is done at the end of the month. */ unread?: boolean; friends: boolean; log: { d: number; t: string }[];
}
/** `usual` is what an ordinary place like it takes in a month. */
export function listView(w: World, v: Venue, usual: number): ListView | undefined {
  const l = peopleOf(w, v); if (!l) return undefined;
  const near = (n: number) => Math.round(n / 5) * 5;
  return {
    kind: l.kind, title: l.title, tip: l.tip, pct: Math.round((l.factor - 1) * 100), most: l.most, asks: l.asks.map((a) => ({ ...a })), words: l.words, unread: !v.names, friends: l.xs.length > 2 && l.xs.reduce((n, x) => n + x.like, 0) / l.xs.length > FRIENDS, full: l.xs.length >= l.most,
    xs: l.xs.filter((x) => l.person(x)).map((x) => ({
      id: x.who, about: l.about(x), ask: x.ask, pays: near((usual * NAMED * l.worth(x)) / l.usual), will: Math.round(l.will(x) * 100), why: l.why(x).map((y) => ({ ...y, n: Math.round(y.n * 100) })),
      like: Math.round(x.like), fear: Math.round(x.fear), late: x.late, off: l.isOff(x) ? Math.ceil((x.off! - w.day) / 7) : undefined, talks: x.talks !== undefined, bar: l.bar(x),
    })),
    could: v.names ? l.could().slice(0, 3).map((x) => ({ id: x.who, about: l.about(x), price: l.price(x) })) : [], log: [...(v.names?.log ?? [])].slice(-5).reverse(),
  };
}
