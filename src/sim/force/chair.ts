// The fight for the commissioner's chair. The Department has a succession like any other house, and it is just as polite. When the
// chair is empty an old man minds it for a hundred days, and the three sides each put up somebody. City Hall chooses, and City
// Hall listens to money, to the newspapers, and to whoever is holding the biggest arrest. Every outfit that can afford a horse
// backs one. The winner remembers who was with him. He also has a list of who was with the other fellow.
//
// Whoever wins brings his weather with him (WEATHER in kit.ts), and moves four or five captains about so that his friends have the
// good precincts. The terms a man had with a captain go when the captain goes.
import type { ForceRace, ForceRunner, ForceSide, Outfit, Person, Seat } from '../types';
import { YEAR, yearOf } from '../calendar';
import { age, has, isAlive, isInside, P, remember, skill, type Ctx } from '../world';
import { first, He, he, him, His, his, nm, numberWord } from '../text';
import { evOpt as opt, raise } from '../events';
import { PersonPart } from '../directors/parts';
import { Race, type Open, type Running } from './live';
import { makePerson } from '../gen';
import { liveOutfits, newHouseFor } from '../family';
import { members } from '../outfits';
import { cashReserve } from '../street';
import { SEAT_DEFS } from '../data/seats';
import { chairHook, fillSeat, holdOf, HOLD_FACTOR, pressCover, seatOfPerson, touchHolds, vacate } from '../seats';
import { grantFavour, favoursOwedBy, settleFavour } from '../favours';
import {
  addSore, cap, chair, cost, dealOf, desks, forceOf, groundOf, handles, holderOf, house9, lim, me, mine, money, note, oddsOf, paper, pinch, placesOn, preOf, quirkOf,
  seatsOf, short, sideCounts, sideOf, spend, WEATHER, type Mine,
} from './kit';
import { comeToTerms, raidOn, termsFor } from './precinct';
import { volunteers, whisper } from './collar';
import { reseat, styled } from './moves';

/** How long City Hall takes to make up its mind. */
const LONG = 100;
const FIT: Record<string, number> = { detectives: 9, vice: 6.5, captain: 4 };

export const raceOn = (w: Ctx['w']): ForceRace | undefined => w.force?.race;
const seatOfRunner = (w: Ctx['w'], r: ForceRunner) => seatOfPerson(w, r.id);
/** "Captain Cobb of the 11th", "Chief Ware". */
export function named(w: Ctx['w'], r: ForceRunner): string {
  const p = P(w, r.id), s = seatOfRunner(w, r);
  return !p ? 'somebody' : s ? `${styled(s, p)}${s.kind === 'captain' ? ` of ${house9(s)}` : ''}` : nm(p);
}
/** The same man, once he has been introduced. */
const brief = (w: Ctx['w'], r: ForceRunner): string => { const p = P(w, r.id), s = seatOfRunner(w, r); return !p ? 'somebody' : s ? styled(s, p) : nm(p); };
/** His chance, as the men at the house would price it. */
export function chanceOf(r: ForceRace, id: number): number {
  const t = r.men.reduce((n, x) => n + x.push * x.push, 0), x = r.men.find((y) => y.id === id);
  return x && t > 0 ? (x.push * x.push) / t : 0;
}
const fit = (w: Ctx['w'], p: Person | undefined): p is Person => isAlive(p) && !isInside(w, p) && !p.inside;

// ---------------------------------------------------------------- it is empty

/** seats.ts asks this when the chair is to be filled in the ordinary way. It returns the man who will mind it. */
export function openRace(c: Ctx, s: Seat): Person | undefined {
  const { w, rng } = c, f = forceOf(w), y = yearOf(w.day);
  const men = field(c);
  if (men.length < 2) return undefined;
  // an old man who has been told not to touch anything
  const hood = rng.pick(w.hoods.filter((h) => h.wealth >= 2)).id, her = rng.pick(['irish', 'irish', 'anglo'] as const), house = newHouseFor(c, her, hood);
  house.law = true;
  const old = makePerson(c, { sex: 'm', age: rng.int(62, 67), heritage: her, houseId: house.id, last: house.name, hood, tier: 'light', role: 'official' });
  house.head = old.id;
  old.traits = old.traits.filter((t) => t !== 'honest' && t !== 'crooked' && t !== 'climber');
  fillSeat(c, s, 'acting', true, old);
  if (f.race) { f.race.acting = old.id; return old; }           // the last one died of it
  const r: ForceRace = { since: w.day, due: w.day + LONG, acting: old.id, men, turns: 0 };
  f.race = r;
  backers(c, r);
  const last = s.history[s.history.length - 2] ?? s.history[s.history.length - 1], was = P(w, last?.holder);
  paper(w, `${was ? `${nm(was)} has gone from headquarters.` : 'Headquarters has nobody in it.'} ${nm(old)}, who is ${age(w, old)}, will mind the chair until City Hall finds somebody to sit in it. ${cap(numberWord(men.length))} officers are being mentioned. They have each been asked, and each said ${y % 2 ? 'the thought had never crossed his mind' : 'he was happy where he was'}.`, men.map((x) => P(w, x.id)), 3, true, 'Who will have the Department?', 'law');
  if (interested(w, r)) raise(c, 'fp_race', { since: r.since, was: was?.id ?? '', how: last?.how ?? '' });
  return old;
}

/** The best man each side has. */
function field(c: Ctx): ForceRunner[] {
  const { w, rng } = c, n = sideCounts(w), all: { p: Person; side: ForceSide; v: number }[] = [];
  for (const s of seatsOf(w)) {
    const g = FIT[s.kind], h = g ? holderOf(w, s) : undefined;
    if (!h || !fit(w, h) || age(w, h) > 63) continue;
    all.push({ p: h, side: sideOf(h), v: g + (skill(h, 'presence') + skill(h, 'cunning')) / 4 + Math.min(4, (w.day - s.since) / YEAR * 0.3) + rng.next() * 5 + (h.houseId === w.player.houseId ? 9 : 0) + (dealOf(w, s) ? 3 : 0) });
  }
  all.sort((a, b) => b.v - a.v || a.p.id - b.p.id);
  const out: typeof all = [];
  const fresh = (x: (typeof all)[number]) => !out.some((y) => y.p.last === x.p.last);   // two men of one name cannot run: nobody would know whom he had paid
  for (const side of ['friday', 'front', 'school'] as const) { const x = all.find((q) => q.side === side && fresh(q)); if (x) out.push(x); }
  for (const x of all) { if (out.length >= 2) break; if (!out.includes(x) && fresh(x)) out.push(x); }
  const reform = (w.law?.reformUntil ?? 0) > w.day, angry = w.law?.outrage ?? 0;
  return out.sort((a, b) => b.v - a.v).map((x) => ({ id: x.p.id, side: x.side, from: {}, push: Math.max(5, x.v + n[x.side] * 0.5 + (x.side === 'school' ? (reform ? 7 : 0) + angry / 25 : x.side === 'front' ? angry / 18 : 0)) }));
}

/** Does the player have a part in this? The head of a house always does. A smaller man does if he knows one of them. */
function interested(w: Ctx['w'], r: ForceRace): boolean {
  const m = mine(w);
  if (!m || !handles(w) || m.p.rank === 'associate') return false;
  return m.top || r.men.some((x) => { const s = seatOfRunner(w, x), p = P(w, x.id); return p?.houseId === m.p.houseId || !!dealOf(w, s) || (s && groundOf(w, m).some((g) => g.s.id === s.id && g.places.length > 0)); });
}

/** What a word from this man is worth, and what it costs him: a soldier's money is a soldier's money. */
export function stake(w: Ctx['w'], m: Mine): { n: number; push: number; size: 'small' | 'large' } {
  return m.top ? { n: cost(w, 1300), push: 9, size: 'large' } : m.p.rank === 'capo' ? { n: cost(w, 520), push: 6, size: 'large' } : { n: cost(w, 190), push: 3.2, size: 'small' };
}
const put = (r: ForceRace, id: number, o: number, n: number, push: number) => { const x = r.men.find((y) => y.id === id); if (x) { x.from[o] = (x.from[o] ?? 0) + Math.round(n); x.push = Math.max(1, x.push + push); } };

/** The other houses have opinions, and cash. */
function backers(c: Ctx, r: ForceRace) {
  const { w, rng } = c, m = mine(w);
  for (const o of liveOutfits(w)) {
    if ((m?.top && o.id === m.o.id && handles(w)) || r.men.some((x) => x.from[o.id])) continue;
    const spare = o.cash - cashReserve(members(w, o).length);
    if (spare < 2500 || !rng.chance(0.4)) continue;
    const best = r.men.map((x) => {
      const s = seatOfRunner(w, x), p = P(w, x.id)!;
      return { x, v: (s ? HOLD_FACTOR[holdOf(w, s, o.id)] * 2 : 0) + { friday: 0.7, front: 0.25, school: -0.6 }[x.side] + (p.career?.by === o.id ? 2 : 0) + chanceOf(r, x.id) * 0.5 };
    }).sort((a, b) => b.v - a.v)[0];
    if (!best || best.v < 0.6) continue;
    const n = Math.min(spare * 0.25, cost(w, 1500));
    o.cash -= n;
    put(r, best.x.id, o.id, n, 2 + 6 * (n / cost(w, 1500)));
  }
}

// ---------------------------------------------------------------- the hundred days

export function chairMonthly(c: Ctx) {
  const { w } = c, f = forceOf(w), r = f.race, s = chair(w);
  if (!r || !s) return;
  // a reform mayor has put his own man in, and nobody asked the three of them
  if (s.holder !== r.acting) { f.race = undefined; note(w, 'City Hall has put its own man in the commissioner\'s chair. The three who wanted it have gone back to work, and are said to be very happy where they are.'); return; }
  r.turns++;
  r.men = r.men.filter((x) => fit(w, P(w, x.id)));
  if (r.men.length === 0) { f.race = undefined; vacate(c, s, 'acting'); fillSeat(c, s, 'appointed', false, undefined, true); return; }
  if (w.day >= r.due - 6 || r.men.length === 1) return settleRace(c, r, s);
  backers(c, r);
  if (r.mine !== undefined && !r.both && !r.seen && r.men.some((x) => x.id === r.mine) && handles(w)) { r.seen = w.day; raise(c, 'fp_race_turn', { who: r.mine, what: c.rng.chance(0.55) ? 'face' : 'dirt' }); }
}

/** City Hall has made up its mind. */
function settleRace(c: Ctx, r: ForceRace, s: Seat) {
  const { w, rng } = c, f = forceOf(w), m = mine(w), win = rng.weighted(r.men, (x) => x.push * x.push)!, h = P(w, win.id)!, old = seatOfPerson(w, h.id);
  f.race = undefined;
  vacate(c, s, 'acting');
  const his9 = m && old ? dealOf(w, old) : undefined;
  if (old) vacate(c, old, 'promoted');
  fillSeat(c, s, 'appointed', false, h);
  if (old) { (f.gone ??= {})[old.id] = { how: 'race', day: w.day }; const n = fillSeat(c, old, 'appointed', true); shape(n, win.side); }
  // his friends, and the other fellow's
  for (const x of r.men) for (const k in x.from) {
    const o = w.outfits[Number(k)], b = o && P(w, o.boss);
    if (!o || o.dissolved || !b || !isAlive(b) || o.id === m?.o.id) continue;
    if (x === win) grantFavour(c, b, h, 'large', `put $${x.from[Number(k)].toLocaleString('en-US')} behind him when the chair was empty`); else addSore(w, o.id, 7);
  }
  const friend = m && (r.mine === win.id || h.houseId === m.p.houseId), foe = m && r.mine !== undefined && r.mine !== win.id && !r.both;
  let how = 'none';
  if (m && r.both) { how = rng.chance(0.35) ? 'caught' : 'both'; if (how === 'caught') { addSore(w, m.o.id, 7); remember(w, h.id, m.p.id, { kind: 'slight', act: 'backed_them_all', w: 9 }); } else grantFavour(c, m.p, h, 'small', 'sent him something when the chair was empty'); }
  else if (m && friend) { how = 'won'; remember(w, h.id, m.p.id, { kind: 'esteem', act: 'backed_for_the_chair', w: 22 }); grantFavour(c, m.p, h, r.mine === win.id ? stake(w, m).size : 'large', 'was with him before the chair was empty'); }
  else if (m && foe) { how = 'lost'; addSore(w, m.o.id, m.top ? 15 : 7); remember(w, h.id, m.p.id, { kind: 'slight', act: 'backed_the_other', w: 14 }); }
  shuffle(c, win.side, m && how === 'won' ? new Set(desks(w).filter((x) => dealOf(w, x)).map((x) => x.id)) : new Set());
  touchHolds();
  void his9;
  note(w, `${nm(h)} has the commissioner's chair. ${WEATHER[win.side].line}`);
  if (m && handles(w) && (how !== 'none' || m.top)) raise(c, 'fp_race_end', { who: h.id, how, lost: r.mine ?? '', seat: old?.kind === 'captain' ? old.id : '' }, true);
}
function shape(h: Person, side: ForceSide) {
  if (h.career || h.outfitId !== null || has(h, 'honest') || has(h, 'crooked') || has(h, 'climber')) return;
  h.traits.push(side === 'school' ? 'honest' : side === 'front' ? 'climber' : 'crooked');
}

/** A new man downtown gives his friends the good precincts. Captains change desks: a man who was across the river is on your corner. */
function shuffle(c: Ctx, side: ForceSide, keep: Set<number>) {
  const { w, rng } = c, f = forceOf(w), all = desks(w).filter((s) => !keep.has(s.id) && holderOf(w, s) && s.kin === undefined && holderOf(w, s)!.houseId !== w.player.houseId);
  const worth = (s: Seat) => w.venues.filter((v) => s.hoods.includes(v.hood) && v.owner !== undefined).length + s.hoods.reduce((n, i) => n + (w.hoods[i]?.wealth ?? 0), 0);
  const good = all.filter((s) => sideOf(holderOf(w, s)!) !== side).sort((a, b) => worth(b) - worth(a)), poor = all.filter((s) => sideOf(holderOf(w, s)!) === side).sort((a, b) => worth(a) - worth(b));
  const n = Math.min(good.length, poor.length, rng.int(2, 3));
  for (let i = 0; i < n; i++) {
    const a = good[i], b = poor[i], pa = a.holder!, pb = b.holder!;
    for (const [s, to, from] of [[a, pb, b], [b, pa, a]] as [Seat, number, Seat][]) {
      s.history.push({ holder: s.holder!, from: s.since, to: w.day, how: 'rotated' }); if (s.history.length > 12) s.history.shift();
      const knew = Object.keys(from.payroll).map(Number).find((k) => w.outfits[k] && !w.outfits[k].dissolved);
      (f.gone ??= {})[s.id] = { how: 'race', day: w.day, by: knew, from: from.id };
      s.holder = to;
    }
    for (const s of [a, b]) { s.since = w.day; s.payroll = {}; s.crusade = undefined; w.metrics.seatChanges++; }
  }
}

// ---------------------------------------------------------------- what the player can do about it, from the page

export interface RaceAct { key: string; label: string; hint: string; cost?: number; hours: number; block?: string; odds?: string }
export function raceActs(w: Ctx['w'], id: number): RaceAct[] {
  const r = raceOn(w), m = mine(w), x = r?.men.find((y) => y.id === id), p = P(w, id);
  if (!r || !m || !x || !p) return [];
  const out: RaceAct[] = [], st = stake(w, m), small = m.p.rank === 'associate' ? 'Nobody downtown would know what to do with an associate\'s money.' : undefined, ready = (k: string) => (w.player.cool?.[k] ?? 0) <= w.day;
  const with0 = r.both ? 'You have sent something to all of them already.' : r.mine !== undefined && r.mine !== id ? 'You are with somebody else, and he thinks you are with him.' : undefined;
  out.push({ key: 'back', hours: 2, cost: st.n, label: r.mine === id ? 'Put in more' : `Back ${him(p)}`, hint: `If ${he(p)} wins, ${he(p)} owes you${st.size === 'large' ? ' a large one, and it is a large chair' : ' one'}. If ${he(p)} loses, whoever wins will know whose money it was.`, block: small ?? with0 ?? (ready(`frace:${id}`) ? undefined : 'Not twice in a month. He has only two pockets.'.replace('He has', `${He(p)} has`)) ?? short(w, st.n) });
  const n = pressCover(w, m.o.id) > 0.25 ? 0 : cost(w, m.top ? 240 : 120);
  out.push({ key: 'story', hours: 2, cost: n || undefined, label: `Spread a story about ${him(p)}`, odds: oddsOf(storyOdds(m, w)), hint: `It need not be true. It needs a horse in it, or a sister-in-law. If it's traced, ${he(p)} will have your name on a card.`, block: small ?? (r.mine === id ? `You are with ${him(p)}.` : undefined) ?? (ready('fstory') ? undefined : 'The last one is still going round.') ?? (n ? short(w, n) : undefined) });
  if (m.top) {
    const hall = seatsOf(w).filter((s) => (s.kind === 'mayor' || s.kind === 'council') && HOLD_FACTOR[holdOf(w, s, m.o.id)] > 0).sort((a, b) => b.weight - a.weight)[0], q = hall && holderOf(w, hall);
    if (hall && q) out.push({ key: 'hall', hours: 2, cost: cost(w, 400), label: `Have ${nm(q)} speak for ${him(p)}`, hint: `The ${SEAT_DEFS[hall.kind].label.toLowerCase()} is listened to. It is worth more than money, and it costs money as well.`, block: with0 ?? (ready('fhall') ? undefined : 'He has spoken once. He says that a second time would look like interest.'.replace('He has', `${He(q)} has`).replace('He says', `${He(q)} says`)) ?? short(w, cost(w, 400)) });
  }
  return out;
}
const storyOdds = (m: Mine, w: Ctx['w']) => lim(0.42 + skill(m.p, 'cunning') * 0.022 + Math.max(0, pressCover(w, m.o.id)) * 0.2, 0.2, 0.92);

export function raceAct(c: Ctx, id: number, key: string): string {
  const { w, rng } = c, r = raceOn(w), m = mine(w), a = raceActs(w, id).find((y) => y.key === key), p = P(w, id), x = r?.men.find((y) => y.id === id);
  if (!r || !m || !a || !p || !x) return 'It has been settled already.';
  if (a.block) return a.block;
  const cool = (k: string, d: number) => { (w.player.cool ??= {})[k] = w.day + d; }, who = brief(w, x);
  if (key === 'back') { const again = r.mine === id; cool(`frace:${id}`, 25); backWith(c, r, m, id); return again ? `${who} said you were a friend, and counted it, and said you were a very good friend.` : backed(c, x, p); }
  if (a.cost) spend(w, a.cost, key === 'story' ? 'a story in the newspaper' : 'City Hall');
  if (key === 'hall') { cool('fhall', 200); if (r.mine === undefined) r.mine = id; put(r, id, m.o.id, a.cost ?? 0, 10); return `It was mentioned at a dinner, between the fish and the speeches. ${who} has been seen on the steps of City Hall in a new tie.`; }
  cool('fstory', 24);
  if (rng.chance(storyOdds(m, w))) {
    x.push = Math.max(2, x.push - 8);
    return rng.pick([
      `By Thursday everybody knew that ${who} had once arrested ${his(p)} own brother-in-law by mistake and hadn't noticed until the trial. It isn't true. ${He(p)}'s denied it four times, which is how everybody else heard.`,
      `It's going round that ${who} is afraid of pigeons. There are eleven hundred pigeons on the roof of City Hall. ${He(p)} went in by the side door on Monday, to avoid the photographers, and they photographed that.`,
      `Somebody told somebody's wife that ${who} pads ${his(p)} shoulders. It's a small thing. The mayor asked ${him(p)} to take ${his(p)} coat off, because it was warm, and ${he(p)} wouldn't.`,
    ]);
  }
  x.push += 2; addSore(w, m.o.id, 4); remember(w, p.id, m.p.id, { kind: 'slight', act: 'printed_about_him', w: 10 });
  return `Nobody believed it, and ${who} dined out on it for a week. Then ${he(p)} asked the reporter where it had come from, and the reporter has a mortgage.`;
}
function backWith(c: Ctx, r: ForceRace, m: Mine, id: number, n = stake(c.w, m).n, push = stake(c.w, m).push) {
  spend(c.w, n, 'a friend at headquarters');
  r.mine = id; put(r, id, m.o.id, n, push);
}
const backed = (c: Ctx, x: ForceRunner, p: Person) => c.rng.pick([
  `You had the money taken to ${his(p)} sister's, in a hatbox. ${brief(c.w, x)} telephoned the same night to thank you for the hat.`,
  `${brief(c.w, x)} said that ${he(p)} couldn't possibly, and named a bank. ${He(p)} says that when ${he(p)} has the chair you'll be able to walk in by the front.`,
  `It went into a collection for a new roof on St. Brendan's, and came out again without going near the roof. ${brief(c.w, x)} knows whose it was. ${He(p)} squeezed your arm.`,
]);

// ---------------------------------------------------------------- the letters

const priced = (r: ForceRace, x: ForceRunner) => { const n = Math.round(chanceOf(r, x.id) * 10); return n >= 6 ? 'The clever money is here.' : n >= 4 ? 'As good a chance as anybody.' : n >= 2 ? 'Not the favourite.' : 'Nobody is betting on it.'; };
/** One clause a man, in the voice of whoever told you. */
function lineup(w: Ctx['w'], r: ForceRace): string {
  const bit = (x: ForceRunner) => {
    const p = P(w, x.id)!, s = seatOfRunner(w, x), kin = p.houseId === w.player.houseId, d = dealOf(w, s);
    const who = kin ? `${first(p)}, who is yours` : named(w, x);
    return x.side === 'friday' ? `${who} is a Friday man, and says a captain ought to be left to run his own shop.${d ? ' You pay him already.' : ''}`.replace('pay him', `pay ${him(p)}`).replace('a Friday man', p.sex === 'f' ? 'with the Friday men' : 'a Friday man')
      : x.side === 'front' ? `${who} is with the Front Page, and has had ${his(p)} teeth done.${d ? ` You're on terms with ${him(p)}.` : ''}`
        : `${who} is Sunday School, and ${quirkOf(p)}, and sends back the hams.`;
  };
  return r.men.map(bit).join(' ');
}
const LEFT = (was: Person | undefined, how: string): string => {
  if (!was) return 'There is nobody in the commissioner\'s chair.';
  const n = `Commissioner ${was.last}`;
  if (how === 'died') return `${n} died on Sunday in a box at the opera, in the second act, and nobody noticed until the third.`;
  if (how === 'resigned') return `${n} has resigned for ${his(was)} health. ${He(was)}'s never looked better.`;
  if (how === 'removed') return `${n} was asked to come to City Hall with ${his(was)} hat, and has gone home with it.`;
  if (how === 'jailed') return `${n} has been arrested, by a sergeant, who asked for ${his(was)} autograph.`;
  return `${n} has taken ${his(was)} pension and a cottage. There was a dinner, and a clock.`;
};

const open = ({ w }: { w: Ctx['w'] }, d: Running): Open | undefined => { const r = raceOn(w); return r && { ...d, r }; };
/** Whoever a letter is about, by the key that the race brings him with. */
const him9 = () => new PersonPart({ age: [0, 120], anywhere: true, you: true });

const RACE = new Race<Open>('fp_race', {
  waits: 25,
  gone: { title: 'The chair is empty', words: 'There was talk about the commissioner\'s chair, and by the time you heard it somebody was sitting there.', ok: 'Never mind' },
  late: () => 'It was settled before you got there.',
  title: ({ c }, { r }) => c.rng.pick(['The chair is empty', `${cap(numberWord(r.men.length))} men and a chair`, 'Who will have the Department']),
  words: ({ w, x }, { r }) => {
    const act = P(w, r.acting);
    return `${LEFT(P(w, x.was === '' ? undefined : Number(x.was)), String(x.how))} ${act ? `An old man named ${act.last} is minding the chair, and has been told not to touch anything.` : ''} ${cap(numberWord(r.men.length))} want it. ${lineup(w, r)} City Hall will choose in about three months, and until then City Hall is open to suggestions.`;
  },
  choices: ({ w }, { r, m }) => {
    const st = stake(w, m), no = short(w, st.n), all = short(w, st.n * 1.5);
    return [
      ...r.men.map((x) => { const p = P(w, x.id)!; return { ...opt(`b:${x.id}`, `Back ${named(w, x)} (${money(st.n)})`, `${priced(r, x)} If ${he(p)} wins, ${he(p)} owes you. If ${he(p)} loses, the winner will know whose money it was.`, no), off: !!no }; }),
      { ...opt('all', `An envelope for each of them (${money(Math.round(st.n * 1.5))})`, 'Whoever wins, you were with him from the start, in a small way. If they ever compare envelopes, you were with nobody.', all), off: !!all },
      opt('out', 'Stay out of it', 'Nobody owes you, and nobody has your name on a card. Some of the captains will be moved whoever wins. You can still change your mind, from the Department page.'),
    ];
  },
  auto: 'out',
  chosen: ({ c, w }, { r, m }, k) => {
    if (k.startsWith('b:')) { const id = Number(k.slice(2)), x = r.men.find((y) => y.id === id), p = P(w, id); if (!x || !p) return 'He has withdrawn, for his health.'; backWith(c, r, m, id); return backed(c, x, p); }
    if (k === 'all') { const st = stake(w, m); spend(w, Math.round(st.n * 1.5), 'three friends at headquarters'); r.both = true; for (const x of r.men) put(r, x.id, m.o.id, st.n / 2, st.push * 0.3); return `${cap(numberWord(r.men.length))} hatboxes, by ${numberWord(r.men.length)} different boys. Each of them telephoned to thank you for the confidence, and asked, lightly, if you'd sent anything to anybody else.`; }
    return `You sent the old man in the chair a cushion, and nobody else anything.`;
  },
}, open);

type Running9 = Open & { p: Person; me9: ForceRunner };
const TURN = new Race<Running9>('fp_race_turn', {
  waits: 12,
  cast: { who: him9() },
  gone: { title: 'The chair', words: 'It has been settled already.', ok: 'Never mind' },
  late: () => 'It was settled while you were thinking about it.',
  title: ({ c, x }, { p }) => (x.what === 'face' ? c.rng.pick([`${p.last} needs a bigger face`, 'The mayor reads the Clarion']) : c.rng.pick(['There is a photograph', `Somebody has something on ${p.last}`])),
  words: ({ w, x }, { r, p, me9 }) => {
    const top = r.men.slice().sort((a, b) => b.push - a.push)[0], lead = top.id === me9.id, who = brief(w, me9);
    if (x.what === 'face') return `${who} is ${lead ? 'in front, by about a nose' : `two lengths behind ${brief(w, top)}`}, and the mayor reads the Clarion. What ${he(p)} needs, ${he(p)} says, is to arrest somebody the mayor has heard of, by Friday, and be photographed doing it. ${He(p)}'s tried the boy who robs the shops. The mayor hasn't heard of him.`;
    const y = r.men.find((z) => z.id !== me9.id)!, yp = P(w, y.id)!;
    return `There is a photograph. ${who} is in it, and so is a lady who isn't Mrs. ${p.last}, and so is a pony. ${brief(w, y)} has it, and ${his(yp)} people have offered it to the Bulletin for Sunday. ${who} says there's an explanation for the pony.`.replace("a lady who isn't Mrs.", p.sex === 'f' ? "a gentleman who isn't Mr." : "a lady who isn't Mrs.");
  },
  choices: ({ w, x }, { m, p }) => {
    if (x.what === 'face') {
      const v = volunteers(w, m, 8).filter((q) => q.rank === 'soldier')[0] ?? volunteers(w, m, 1)[0], rv = rivalFor(w, m), n = cost(w, m.top ? 700 : 260), keep = cost(w, 220), no = short(w, keep), no2 = short(w, n);
      return [
        ...(v ? [{ ...opt('own', `“Arrest ${first(v)}”`, `${nm(v)} does about half a year, and has ${his(v)} picture in the paper. ${money(keep)} for ${his(v)} people.`.replace(/\bhis\b/g, his(v)), no), off: !!no }] : []),
        ...(rv ? [opt('rival', `Tell ${him(p)} where ${rv.name} will be on Thursday`, `A big one, and it costs you nothing. If ${rv.name} learn who said so, it will cost you a good deal.`)] : []),
        { ...opt('money', `Buy ${him(p)} the mayor's brother-in-law instead (${money(n)})`, 'He sells insurance, and he isn\'t much, but the mayor has to eat with him.', no2), off: !!no2 },
        opt('no', `“You'll have to win on your looks”`, `${His(p)} chances go down, and ${he(p)}'ll remember being told.`),
      ];
    }
    const n = cost(w, m.top ? 520 : 200), no = short(w, n);
    return [
      { ...opt('buy', `Buy the photograph (${money(n)})`, 'It goes in the stove. You could look at it first.', no), off: !!no },
      opt('swap', '(Cunning) Find one of the other fellow', 'Everybody has a pony somewhere. If you find it, both of them go back in the drawer, and he stops smiling. If you don\'t, it runs on Sunday.'),
      opt('no', 'Let it run', `${His(p)} chances go down badly. So does what ${he(p)} thinks of you.`),
    ];
  },
  auto: 'no',
  chosen: ({ c, w, rng, x }, { r, m, p, me9 }, k) => {
    const who = brief(w, me9), up = (n: number) => { me9.push = Math.max(2, me9.push + n); };
    if (k === 'own') {
      const v = volunteers(w, m, 8).filter((q) => q.rank === 'soldier')[0] ?? volunteers(w, m, 1)[0];
      if (!v) return 'He had thought better of it by Friday.';
      const n = cost(w, 220); spend(w, n, `${nm(v)}'s people, while ${he(v)} is away`); pinch(c, v, rng.int(150, 210)); up(9);
      remember(w, v.id, m.p.id, { kind: 'debt', act: 'looked_after_inside', w: 10 });
      return `${who} arrested ${nm(v)} on the steps of the public library, at noon, for eleven things, two of which ${he(v)} had done. The mayor has seen the picture, and asked if that was the man who used to have the restaurant.`;
    }
    if (k === 'rival') {
      const rv = rivalFor(w, m);
      if (!rv) return 'They had all gone to the shore.';
      const q = members(w, rv).filter((y) => y.rank === 'capo' && !isInside(w, y))[0] ?? members(w, rv).filter((y) => y.rank === 'soldier' && !isInside(w, y))[0];
      if (q) pinch(c, q, rng.int(90, 200));
      const s = desks(w).find((d) => placesOn(w, rv.id, d).length > 0); if (s) raidOn(c, s, rv, placesOn(w, rv.id, s).slice(0, 1), { quiet: true });
      up(10); whisper(w, 10);
      if (rng.chance(0.2)) { (rv.grudges ??= {})[m.o.id] = (rv.grudges[m.o.id] ?? 0) + 22; return `${who} took ${q ? nm(q) : 'four of them'} out of a restaurant with a napkin still on. It was on every front page in the city. There were only three people who knew about that table, and ${rv.name} can count to three.`; }
      return `${who} took ${q ? nm(q) : 'four of them'} out of a restaurant with a napkin still on, and it was on every front page in the city. ${cap(rv.name)} think it was the waiter. The waiter has gone to live in another state.`;
    }
    if (k === 'money') { spend(w, cost(w, m.top ? 700 : 260), 'a great deal of insurance'); up(6); return `You're insured against flood, fire, and the death of a horse. The mayor's brother-in-law thinks ${who} is a fine figure of ${p.sex === 'f' ? 'a woman' : 'a man'}, and says so at every meal.`; }
    if (k === 'buy') { spend(w, cost(w, m.top ? 520 : 200), 'a photograph'); return `It cost you more than the camera. You looked at it before it went in the stove. There isn't an explanation for the pony.`; }
    if (k === 'swap') {
      const y = r.men.filter((z) => z.id !== me9.id).sort((a, b) => b.push - a.push)[0], yp = P(w, y.id)!;
      if (rng.chance(lim(0.36 + skill(m.p, 'cunning') * 0.03, 0.25, 0.92))) { y.push = Math.max(2, y.push - 5); up(2); return `It took four days, and it was in his mother's attic. ${brief(w, y)}, aged twenty, dressed as a milkmaid, on a float. The two of them have agreed that photography is a dying art.`.replace('his mother', `${his(yp)} mother`); }
      up(-6); return `You sent a man to look through ${brief(w, y)}'s attic, and he went to the wrong house, and was given lunch. The Bulletin had the pony on page one. It's a good likeness.`;
    }
    up(x.what === 'face' ? -2 : -7); remember(w, p.id, m.p.id, { kind: 'slight', act: 'left_him_to_it', w: 6 });
    return x.what === 'face' ? `${who} said that ${he(p)} quite understood. ${He(p)} arrested the boy who robs the shops again, with better lighting.` : `It ran on Sunday, on page one, with the pony's eyes blacked out. ${who} hasn't telephoned.`;
  },
}, (s, d) => { const o = open(s, d), p = P(s.w, Number(s.x.who)), me9 = o?.r.men.find((y) => y.id === Number(s.x.who)); return o && p && me9 ? { ...o, p, me9 } : undefined; });
/** An outfit worth giving away: whoever the player likes least and has a door open. */
function rivalFor(w: Ctx['w'], m: Mine): Outfit | undefined {
  return liveOutfits(w).filter((o) => o.id !== m.o.id && members(w, o).length > 3).sort((a, b) => (m.o.grudges?.[b.id] ?? 0) - (m.o.grudges?.[a.id] ?? 0) || a.id - b.id)[0];
}

/** The desks a grateful commissioner could do something about. */
function wishes(w: Ctx['w'], m: Mine): { soft?: Seat; foe?: Seat } {
  const g = groundOf(w, m).map((x) => x.s).filter((s) => { const h = holderOf(w, s); return h && h.houseId !== m.p.houseId && s.kin === undefined; });
  return { foe: g.find((s) => s.crusade?.against === m.o.id || (preOf(w, s).aim?.at === m.o.id)), soft: g.find((s) => !dealOf(w, s) && s.crusade?.against !== m.o.id) };
}
type Won = Running & { /** Whoever got it. */ p: Person };
const END = new Race<Won>('fp_race_end', {
  waits: 20,
  cast: { who: him9() },
  gone: { title: 'The new commissioner', words: 'There is somebody in the chair. He seems to like it.', ok: 'Very well' },
  late: () => 'It was a short conversation.',
  title: ({ c }, { p }) => c.rng.pick([`Commissioner ${p.last}`, `${p.last} has the chair`]),
  words: ({ w, rng, x }, { p }) => {
    const lost = P(w, x.lost === '' ? undefined : Number(x.lost));
    const side = sideOf(p), air = WEATHER[side].line, who = `Commissioner ${p.last}`;
    if (x.how === 'won') return rng.pick([
      `${who} was sworn in on Monday, with ${his(p)} hand on a Bible and ${his(p)} eye on the photographer. On Tuesday ${he(p)} sent a car for you. ${He(p)} had you sit in the chair, to see how it felt, and then ${he(p)} had you get out of it. “You were with me when I was nobody,” ${he(p)} said. ${He(p)}'d like to do something about that, today, while ${he(p)}'s still being congratulated.`,
      `They gave it to your man. ${who} rang you ${p.sex === 'f' ? 'herself' : 'himself'}, at breakfast, from the big desk, to try the telephone. ${He(p)}'s got four captains to move by Friday, and a pencil, and ${he(p)} wondered if you had any thoughts.`,
    ]) + ` ${air}`;
    if (x.how === 'lost') return `They gave it to ${nm(p)}. ${lost ? `${nm(lost)} is being very good about it, and has been drunk since Tuesday.` : ''} Your envelope came back this morning, from headquarters, by a policeman on a horse. The money was in it. The amount was written on the front, in the new commissioner's hand, and ${he(p)}'d corrected your arithmetic. ${air}`;
    if (x.how === 'caught') return `${who} has the chair. ${He(p)} had the other two in for a drink, to show there were no hard feelings, and it came out over the second glass that they'd each had a hatbox. It was the same hatbox. It had the same ribbon. Yours came back this morning with all three cards in it. ${air}`;
    if (x.how === 'both') return `${who} has the chair, and thanked you for your confidence in ${him(p)}. The other two have thanked you as well. Nobody has compared anything. ${air}`;
    return `They've given it to ${nm(p)}. ${He(p)} ${quirkOf(p)}. ${air} ${He(p)}'ll be moving some captains about before the month is out, and everybody who pays one will be up half the night with a list.`;
  },
  choices: ({ w, x }, { m, p }) => {
    if (x.how === 'won') {
      const g = wishes(w, m), soft = g.soft && holderOf(w, g.soft), foe = g.foe && holderOf(w, g.foe), mineToo = desks(w).some((s) => dealOf(w, s));
      return [
        ...(foe && g.foe ? [opt(`foe:${g.foe.id}`, `“Captain ${foe.last} wants more fresh air”`, `${cap(house9(g.foe))} gets somebody else, and whoever it is has been told about you, kindly.`)] : []),
        ...(soft && g.soft ? [opt(`soft:${g.soft.id}`, `“I'd like a friend at ${house9(g.soft)}”`, `Captain ${soft.last} is moved, and a man is sent who comes to see you on his first day, with his terms, and they're good ones.`)] : []),
        ...(mineToo ? [opt('keep', '“Leave my captains where they are”', 'The men you have terms with stay at their desks, for eight years or so, and they\'ll know who arranged it.')] : []),
        opt('owe', '“You can owe me”', `The debt stands. There is nothing larger to be owed in this city, and ${he(p)} may not have the chair for ever.`),
      ];
    }
    if (x.how === 'lost' || x.how === 'caught') {
      const n = cost(w, m.top ? 900 : 260), no = short(w, n);
      return [
        { ...opt('amends', `Send it back, doubled (${money(n)})`, sideOf(p) === 'school' ? `${He(p)} gives it to the widows' fund and thinks a little better of you.` : `It buys most of it off. ${He(p)} likes a man who can lose.`, no), off: !!no },
        opt('ham', 'Send a ham', 'It costs nothing, and it changes nothing, and he\'ll have to eat it.'.replace("he'll", `${he(p)}'ll`)),
      ];
    }
    const n = cost(w, 160), no = short(w, n);
    return [{ ...opt('gift', `Something for the office (${money(n)})`, `A clock, or a rug. ${He(p)}'ll know who it's from, and it's a start.`, no), off: !!no }, opt('ok', `Let ${him(p)} settle in`, 'Nothing is owed on either side.')];
  },
  auto: ({ x }) => (x.how === 'won' ? 'owe' : x.how === 'lost' || x.how === 'caught' ? 'ham' : 'ok'),
  chosen: ({ c, w }, { m, p }, k) => {
    const debt = () => { const f = favoursOwedBy(w, p.houseId).find((y) => y.debtor === p.id && y.creditor === m.p.id); if (f) settleFavour(c, f, true, p, m.p); };
    const seat = (n: string) => desks(w).find((s) => s.id === Number(n));
    if (k.startsWith('foe:') || k.startsWith('soft:')) {
      const s = seat(k.split(':')[1]), old = s && holderOf(w, s);
      if (!s || !old) return 'He had gone already.';
      debt();
      const now = reseat(c, s, 'moved', m.o.id, 'friday');
      if (!now) return 'He had gone already.';
      delete forceOf(w).gone?.[s.id];
      preOf(w, s).met = true;
      if (k.startsWith('soft:')) { const t = termsFor(w, s, m.o); comeToTerms(c, s, m.o, Math.max(10, Math.round((t.pay * 0.75) / 5) * 5), t.rules, 58); return `Captain ${now.last} came to see you on ${his(now)} first day, in a new hat, before ${he(now)}'d seen the precinct. ${He(now)} said ${he(now)}'d been told that you and ${he(now)} were going to be friends. ${money(dealOf(w, s)!.pay)} a month, and ${he(now)} thought that was high.`; }
      return `Captain ${old.last} is at the pistol range in Tottenville, and there is no bus. ${cap(house9(s))} has a Captain ${now.last}, who took ${his(now)} hat off when ${he(now)} heard your name, and then looked as if ${he(now)} wished ${he(now)} hadn't.`;
    }
    if (k === 'keep') { debt(); for (const s of desks(w)) { const d = dealOf(w, s); if (d) { s.since = w.day; d.trust = lim(d.trust + 9); } } return `${He(p)} drew a line under ${his(p)} list, and another line round it. Nobody you pay is going anywhere. They've all sent hams.`; }
    if (k === 'owe') return `${He(p)} put the pencil down. ${He(p)} looked at you for some time. It's hard to like a man you owe that much, and ${he(p)}'s going to have to try.`;
    if (k === 'amends') { spend(w, cost(w, m.top ? 900 : 260), 'an apology'); addSore(w, m.o.id, m.top ? -12 : -6); p.wealth += 100; return sideOf(p) === 'school' ? `The widows' fund has written to thank you. There's a line at the bottom in another hand. It says "better".` : `The policeman on the horse came back. This time he had a cigar for you.`; }
    if (k === 'ham') return `You sent it to the house. It's understood that the family were very kind about it.`;
    if (k === 'gift') { spend(w, cost(w, 160), 'a clock for headquarters'); remember(w, p.id, m.p.id, { kind: 'esteem', act: 'did_business', w: 9 }); return `It was a clock. ${He(p)}'s got it on the wall behind the desk, and it's four minutes fast, so everybody who goes in to see ${him(p)} is told they're late.`; }
    return `${He(p)} has had the carpet changed.`;
  },
}, ({ w, x }, d) => { const p = P(w, Number(x.who)); return p && { ...d, p }; });
export const RACE_LETTERS = [RACE, TURN, END];

export function wireChair() { chairHook.open = openRace; }
