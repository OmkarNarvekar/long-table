// Where the money goes. A man who makes it has to spend it on something: the guns and the car that tip the work his way, the house
// that makes him better at it, the table that makes the men his, and the arrangements that look after them when it goes wrong.
// Some of it is bought once, some of it is kept up by the month and lapses the month he cannot pay, and some of it is an evening.
// The kit and the house are in kit.ts, where the work and the clock can reach them without coming here.
import { rules } from './ext';
import { gatherHooks } from './gather/hooks';
import { dateOf } from './calendar';
import { addHeat } from './law';
import { jobWith } from './jobs';
import { members } from './outfits';
import { addHeat as hoodHeat, moveSentiment } from './street';
import { first, He, he } from './text';
import type { Person, Rank, World } from './types';
import { age, chron, ensureIndex, isAlive, isInside, remember, spendHours, type Ctx } from './world';
import type { PersonRef } from './viewtypes';
import { ref, sources } from './view';
import { ADDRESS_COST, HOME, HOMES, infl, isCrewOf, KIT, KITS, onWeekly, owns, refreshBoost, spendOf, weeklyMen, type HomeItem, type KitItem } from './kit';
import { addressLevel, dayHours, fundCovers } from './kit';

export { owns, dayHours, weeklyMen, onWeekly, refreshBoost, fundCovers };

const me = (w: World): Person | undefined => w.people[w.player.charId];
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const RANKS: Rank[] = ['none', 'associate', 'soldier', 'capo', 'consigliere', 'underboss', 'boss'];
const atLeast = (pl: Person, r: Rank) => RANKS.indexOf(pl.rank) >= RANKS.indexOf(r);
const money = (n: number) => `$${Math.round(n).toLocaleString()}`;
const no = (text: string) => ({ ok: false, text });
const yes = (text: string) => ({ ok: true, text });
const say = <T,>(c: Ctx, xs: T[]): T => c.rng.pick(xs);
/** Today's money for a price in 1945 dollars, to the nearest five. */
const price = (w: World, base: number) => Math.max(5, Math.round((base * infl(w)) / 5) * 5);
const ledger = (w: World, line: string, amount: number) => { (w.ledger ??= []).push({ day: w.day, line, amount }); if (w.ledger.length > 400) w.ledger.splice(0, w.ledger.length - 400); };

// ---------------------------------------------------------------- the men

/** The men who are the player's: his set, the men who run with him and the men under him. Not the ones who are inside. */
export function crewOf(w: World, pl: Person): Person[] {
  const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  const out: Person[] = [];
  const seen = new Set<number>();
  const add = (p: Person | undefined) => { if (p && !seen.has(p.id) && isAlive(p) && !isInside(w, p) && isCrewOf(w, pl, p)) { seen.add(p.id); out.push(p); } };
  for (const id of w.player.guys ?? []) add(w.people[id]);
  for (const id of Object.keys(w.player.set ?? {})) add(w.people[Number(id)]);
  if (o) for (const m of members(w, o)) add(m);
  return out.sort((a, b) => (w.player.set?.[b.id] ?? 0) - (w.player.set?.[a.id] ?? 0));
}
/** Men of his who are in Halloran, and so cost him, or ought to. */
function insideCrew(w: World, pl: Person): Person[] {
  const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  return o ? members(w, o).filter((m) => isAlive(m) && isInside(w, m) && isCrewOf(w, pl, m)) : [];
}

/** What a man on a weekly is paid a month: more for a made man. */
export const weeklyPrice = (w: World, p: Person) => price(w, p.rank === 'capo' ? 26 : p.rank === 'soldier' ? 18 : 12);

export function putOnWeekly(c: Ctx, id: number, on: boolean): { ok: boolean; text: string } {
  const { w } = c;
  const pl = me(w);
  const p = w.people[id];
  if (!pl || !p || !isAlive(p)) return no('There is nobody to pay.');
  const s = spendOf(w);
  const list = s.weekly ?? [];
  if (!on) {
    if (!list.includes(id)) return no(`${first(p)} is not on a weekly.`);
    s.weekly = list.filter((x) => x !== id);
    return yes(`${first(p)} is off the weekly. ${He(p)} will notice the first Friday, and say nothing, and remember.`);
  }
  if (list.includes(id)) return no(`${first(p)} is on a weekly already.`);
  if (!isCrewOf(w, pl, p)) return no(`${first(p)} is not one of yours.`);
  const limit = atLeast(pl, 'capo') ? 10 : atLeast(pl, 'soldier') ? 6 : 4;
  if (list.length >= limit) return no(`You cannot keep more than ${limit} men on a weekly. A man who pays everybody is a man who is being robbed.`);
  const cost = weeklyPrice(w, p);
  if (pl.wealth < cost) return no(`The first month is ${money(cost)} and you do not have it.`);
  s.weekly = [...list, id];
  pl.wealth -= cost;
  ledger(w, `a weekly for ${first(p)}`, -cost);
  remember(w, p.id, pl.id, { kind: 'esteem', act: 'on_the_weekly', w: 9 });
  return yes(`${first(p)} is on a weekly: ${money(cost)} a month, on the first Friday, in an envelope with no name on it. ${He(p)} comes quicker when you call, and now and then ${he(p)} brings you something.`);
}

// ---------------------------------------------------------------- standing arrangements

interface Fund { key: string; label: string; blurb: string; effect: string; setup: number; cost: (w: World, pl: Person) => number; costWord: string }
export const FUNDS: Fund[] = [
  { key: 'bail', label: 'A bail fund and a lawyer for the men', setup: 150, costWord: '$30 a month, and a little more for every man',
    blurb: 'A lawyer who is told once a month that nothing is wrong, and a bondsman who has your number. When one of yours is picked up he has a lawyer before he has a cell.',
    effect: 'A man of yours who is picked up is far more likely to walk, and he does not forget who paid.',
    cost: (w, pl) => price(w, 30 + 3 * Math.min(20, crewOf(w, pl).length)) },
  { key: 'families', label: 'An envelope for the families of men inside', setup: 100, costWord: 'a little for every man of yours who is in Halloran',
    blurb: 'Every Friday a woman on a back stair gets an envelope, and a boy in a cell hears that she did. It is the cheapest loyalty there is and the dearest to stop.',
    effect: 'The men of yours who are inside remember it, and are likelier to keep their mouths shut.',
    cost: (w, pl) => price(w, 14 * Math.min(12, insideCrew(w, pl).length)) },
];
const FUND: Record<string, Fund> = Object.fromEntries(FUNDS.map((f) => [f.key, f]));

// ---------------------------------------------------------------- evenings

interface Tier { key: string; label: string; price: number; hint: string; rank?: Rank; address?: number; cool: number; hours: number }
interface Occasion {
  key: string; label: string; blurb: string; effect: string;
  hours: number; cool: number; kitchen?: boolean;
  tiers?: Tier[];
  price?: (w: World, pl: Person) => number;      // when there are no tiers
  needs?: (w: World, pl: Person) => string | undefined;
  run: (c: Ctx, pl: Person, cost: number, tier?: Tier) => string;
}

function civilians(w: World, hood: number, n: number): Person[] {
  const out: Person[] = [];
  let seen = 0;
  for (const id of ensureIndex(w).alive) {
    if (++seen > 4000 || out.length >= n) break;
    const p = w.people[id];
    if (p.hood !== hood || p.outfitId !== null || p.rank !== 'none' || age(w, p) < 20 || age(w, p) > 70) continue;
    out.push(p);
  }
  return out;
}
const kitchenOn = (w: World) => owns(w, 'kitchen');
const dec = (w: World) => dateOf(w.day).m === 11;

const OCCASIONS: Occasion[] = [
  { key: 'table', label: 'A table for the men', hours: 2, cool: 21, kitchen: true,
    blurb: 'The long table at the back of the club, the good veal, the red wine in jugs. Nobody talks business until the coffee, and by then nobody has to.',
    effect: 'The men who eat at it think better of you, and those who were there remember it.',
    price: (w, pl) => price(w, 14 * Math.min(12, Math.max(3, crewOf(w, pl).length))) * (kitchenOn(w) ? 0.75 : 1),
    needs: (w, pl) => (crewOf(w, pl).length < 3 ? 'You have nobody to sit down with yet. Run a few jobs, and the men will come.' : undefined),
    run: (c, pl) => {
      const { w } = c;
      const guests = crewOf(w, pl).slice(0, 12);
      for (const g of guests) remember(w, g.id, pl.id, { kind: 'esteem', act: 'hosted', w: 5 + (kitchenOn(w) ? 1 : 0) });
      pl.standing = Math.min(100, pl.standing + 1);
      return say(c, [
        `${guests.length} men at one table, two bottles to a side and the veal sent out twice. You paid, and made a point of not looking at the bill. They noticed that.`,
        `A long night at the back of the club. Somebody sang. Somebody else cried, and was forgiven. By midnight every man at the table would have said he knew you better than the others did.`,
      ]);
    } },
  { key: 'night', label: 'A night on the town with the boys', hours: 3, cool: 14,
    blurb: 'A cabaret table near the band, bottles you will not remember ordering, and a taxi home for whoever can stand.',
    effect: 'A few of the men are friends of yours by morning. Now and then a scene.',
    price: (w) => price(w, 45),
    needs: (w, pl) => (crewOf(w, pl).length < 2 ? 'There is nobody to take.' : undefined),
    run: (c, pl) => {
      const { w, rng } = c;
      const guests = rng.shuffle(crewOf(w, pl)).slice(0, 4);
      for (const g of guests) { remember(w, g.id, pl.id, { kind: 'bond', act: 'hosted', w: 4 }); remember(w, pl.id, g.id, { kind: 'bond', act: 'hosted', w: 3 }); }
      if (rng.chance(0.15)) { addHeat(pl, 6); return `The band played your name. By two a man at the next table said the wrong thing to one of yours, and it took four of you to take the bottle off him. The papers will not hear of it. The waiters will.`; }
      return say(c, [
        'You paid, and let them be loud. By two in the morning they would have walked into the river for you, and by three one of them nearly did.',
        'Cabaret, a table by the band, a girl from the chorus who knew your name. You did not have to say a word about work, and every man there knew what you were worth.',
      ]);
    } },
  { key: 'feast', label: 'A feast day for the block', hours: 3, cool: 60, kitchen: true,
    blurb: 'The saint\'s day, or Christmas, or no reason: trestle tables on the kerb, a band, and the whole street fed at your expense. It is the oldest way there is of being thanked.',
    effect: 'The neighbourhood thinks well of your outfit, and the shopkeepers remember who paid.',
    tiers: [
      { key: 'modest', label: 'A barrel and a band', price: 60, hint: 'A barrel of beer, a trio, and the old women on the stoops.', cool: 45, hours: 3 },
      { key: 'proper', label: 'Roast lamb and a priest to bless it', price: 200, hint: 'The whole of the block, and a band on the back of a truck.', cool: 60, hours: 3 },
      { key: 'grand', label: 'The whole street, end to end', price: 700, hint: 'Lights strung between the tenements, every table full, the precinct sending a sergeant to eat.', rank: 'soldier', cool: 120, hours: 4 },
    ],
    run: (c, pl, _cost, tier) => {
      const { w } = c;
      const i = Math.max(0, ['modest', 'proper', 'grand'].indexOf(tier?.key ?? 'modest'));
      const street = w.venues.find((v) => v.hood === pl.hood && v.street)?.street ?? 'the avenue';
      const hood = w.hoods[pl.hood]?.name ?? 'the neighbourhood';
      moveSentiment(w, pl.hood, pl.outfitId, [3, 6, 10][i] + (kitchenOn(w) ? 1 : 0), 0);
      for (const civ of civilians(w, pl.hood, [4, 8, 14][i])) remember(w, civ.id, pl.id, { kind: 'esteem', act: 'hosted', w: 4 });
      const heat = [0, 2, 5][i];
      if (heat && !(w.player.precautions ?? []).includes('beat')) hoodHeat(w, pl.hood, heat);
      pl.standing = Math.min(100, pl.standing + [1, 2, 3][i]);
      return [
        `A barrel, a band of three and trestle tables along the kerb on ${street}. By nine the old women had adopted you.`,
        `Roast lamb, a priest to bless it and a band on the back of a truck. All of ${hood} came, and the ones who did not come heard about it.`,
        `You closed ${street} from end to end, strung lights between the tenements and fed ${hood}. The precinct sent two patrolmen to keep the traffic away, and a sergeant to eat.`,
      ][i];
    } },
  { key: 'envelopes', label: 'Christmas envelopes for the men', hours: 2, cool: 300,
    blurb: 'Every man who has done anything for you gets an envelope with his name on it in your hand, and more in it than he expected.',
    effect: 'Cash for each of your men, and a loyalty that lasts a good while. At Christmas it counts for half as much again.',
    price: (w, pl) => price(w, 22 * Math.min(20, Math.max(3, crewOf(w, pl).length))),
    needs: (w, pl) => (crewOf(w, pl).length < 3 ? 'You have too few men to hand envelopes to. Three, at the least.' : undefined),
    run: (c, pl) => {
      const { w } = c;
      const men = crewOf(w, pl).slice(0, 20);
      const each = price(w, 22);
      for (const m of men) { m.wealth += each; remember(w, m.id, pl.id, { kind: 'esteem', act: 'gift', w: dec(w) ? 11 : 7 }); }
      return `${men.length} envelopes, handed over one at a time at the club. ${dec(w) ? 'It was Christmas, so it counted twice.' : 'It was not Christmas, which made it worth more.'} Not one man counted his in front of you.`;
    } },
  { key: 'party', label: 'A party for the right people', hours: 3, cool: 60, kitchen: true,
    blurb: 'The back room of the club, or your own front room, with wine, a trio, a few men who matter and a few who would like to. Nobody asks for anything. Everyone understands.',
    effect: 'The guests remember it, the neighbourhood talks, and over the cigars somebody now and then mentions a piece of work.',
    tiers: [
      { key: 'small', label: 'A dozen, in the back room', price: 250, hint: 'The capos, a man from the ward, wine and talk.', cool: 60, hours: 3 },
      { key: 'large', label: 'Forty, with a trio from a hotel', price: 900, hint: 'A judge tells a story about the war. Somebody important leaves early and well pleased.', rank: 'soldier', address: 1, cool: 120, hours: 3 },
      { key: 'grand', label: 'Two hundred, every man who matters', price: 3000, hint: 'The newspaper sends a boy, who is fed and sent home with a bottle and no story.', rank: 'capo', address: 2, cool: 240, hours: 4 },
    ],
    run: (c, pl, _cost, tier) => {
      const { w, rng } = c;
      const i = Math.max(0, ['small', 'large', 'grand'].indexOf(tier?.key ?? 'small'));
      const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
      const mates = o ? members(w, o).filter((m) => (m.rank === 'capo' || m.rank === 'soldier') && m.id !== pl.id && !isInside(w, m)) : [];
      const guests = [...rng.shuffle(mates).slice(0, [8, 20, 40][i]), ...civilians(w, pl.hood, [4, 10, 20][i])];
      for (const g of guests) remember(w, g.id, pl.id, { kind: 'esteem', act: 'hosted', w: [4, 6, 8][i] + (kitchenOn(w) ? 1 : 0) });
      moveSentiment(w, pl.hood, pl.outfitId, [2, 4, 6][i], 0);
      pl.standing = Math.min(100, pl.standing + [1, 2, 4][i]);
      if (i && !(w.player.precautions ?? []).includes('beat')) hoodHeat(w, pl.hood, [0, 3, 6][i]);
      let tip = '';
      const talker = rng.chance([0.15, 0.35, 0.55][i]) ? rng.pick(mates.length ? mates : [pl]) : undefined;
      if (talker && talker.id !== pl.id) {
        const j = jobWith(c, talker);
        if (j) tip = ` Over the cigars ${first(talker)} mentioned a piece of work, and it is on the table now.`;
      }
      gatherHooks.own?.(c, 'party', [8, 12, 18][i]);
      return [
        `A dozen at the back of the club: the capos, a man from the ward, wine and talk. Nothing was asked and everything was understood.${tip}`,
        `Forty people, a trio from a hotel and the good glasses. A judge told a story about the war. Somebody important left early and well pleased.${tip}`,
        `Two hundred, and every man who matters on a card. The caterers came in a van with somebody else's name on it. The newspaper sent a boy, who was fed and sent home with a bottle and no story.${tip}`,
      ][i];
    } },
];
const OCC: Record<string, Occasion> = Object.fromEntries(OCCASIONS.map((o) => [o.key, o]));

function coolWhy(w: World, key: string, days: number): string | undefined {
  const last = w.player.spend?.cool?.[key];
  if (last === undefined || w.day - last >= days) return undefined;
  const since = w.day - last;
  return since < 14 ? 'You have only just done that. Do it again so soon and it stops being generous.' : `You held one only ${Math.round(since / 7)} weeks ago. Do it again so soon and it stops being generous and starts being a habit.`;
}

function hold(c: Ctx, pl: Person, o: Occasion, opt?: string): { ok: boolean; text: string } {
  const { w } = c;
  const tier = o.tiers ? (o.tiers.find((t) => t.key === opt) ?? o.tiers[0]) : undefined;
  const why = occasionWhy(w, pl, o, tier);
  if (why) return no(why);
  const cost = tier ? price(w, tier.price) * (o.kitchen && kitchenOn(w) ? 0.75 : 1) : o.price!(w, pl);
  const pay = Math.round(cost);
  spendHours(w, tier?.hours ?? o.hours);
  pl.wealth -= pay;
  const text = o.run(c, pl, pay, tier);
  (spendOf(w).cool ??= {})[o.key] = w.day;
  ledger(w, `${low(o.label)}${tier ? ` (${tier.label.toLowerCase()})` : ''}`, -pay);
  chron(w, { kind: 'action', text, people: [pl.id], houses: [pl.houseId], weight: 1, public: false });
  return yes(`${text} It cost ${money(pay)}.`);
}

function occasionWhy(w: World, pl: Person, o: Occasion, tier?: Tier): string | undefined {
  if ((w.player.ap ?? 0) < (tier?.hours ?? o.hours)) return `Not enough hours left today (${tier?.hours ?? o.hours} needed).`;
  const need = o.needs?.(w, pl);
  if (need) return need;
  if (tier?.rank && !atLeast(pl, tier.rank)) return `Not for a man of your place. A ${tier.rank} could.`;
  if (tier?.address && addressLevel(w) < tier.address && !(tier.address === 1 && atLeast(pl, 'capo'))) return 'You have nowhere fit to hold it. A better address first.';
  const cd = coolWhy(w, o.key, tier?.cool ?? o.cool);
  if (cd) return cd;
  const cost = tier ? price(w, tier.price) * (o.kitchen && kitchenOn(w) ? 0.75 : 1) : o.price!(w, pl);
  if (pl.wealth < Math.round(cost)) return `It would cost ${money(cost)} and you do not have it.`;
  return undefined;
}

// ---------------------------------------------------------------- buying

export function buy(c: Ctx, key: string, opt?: string): { ok: boolean; text: string } {
  const { w } = c;
  const pl = me(w);
  if (!pl || !isAlive(pl)) return no('There is nobody to spend it.');
  if (isInside(w, pl)) return no('Not from in here.');
  const k = KITS[key];
  if (k) return buyKit(c, pl, k);
  const h = HOMES[key];
  if (h) return buyHome(c, pl, h);
  const o = OCC[key];
  if (o) return hold(c, pl, o, opt);
  const f = FUND[key];
  if (f) return startFund(c, pl, f);
  return no('There is no such thing for sale.');
}

const kitPrice = (w: World, k: KitItem) => price(w, k.price);

function kitWhy(w: World, k: KitItem): string | undefined {
  const yr = dateOf(w.day).y;
  if (k.from && yr < k.from) return 'Nobody is selling them yet.';
  if (k.to && yr > k.to) return 'Not any more.';
  if (owns(w, k.key)) return 'You have it.';
  return undefined;
}

function buyKit(c: Ctx, pl: Person, k: KitItem): { ok: boolean; text: string } {
  const { w } = c;
  const why = kitWhy(w, k);
  if (why) return no(why);
  const s = spendOf(w);
  const oldKey = k.slot === 'gun' ? s.gun : s.car;
  const old = oldKey ? KITS[oldKey] : undefined;
  const refund = old ? Math.round(0.4 * kitPrice(w, old)) : 0;
  const cost = kitPrice(w, k) - refund;
  if (pl.wealth < cost) return no(`It is ${money(cost)}${refund ? `, after ${money(refund)} for the ${low(old!.label.replace(/^An? /, ''))}` : ''}, and you do not have it.`);
  pl.wealth -= cost;
  if (k.slot === 'gun') s.gun = k.key; else s.car = k.key;
  ledger(w, `${low(k.label)}${old ? `, in place of ${low(old.label)}` : ''}`, -cost);
  return yes(`${k.label}. ${money(cost)}${refund ? `, with ${money(refund)} back for the old one` : ''}. ${k.effect}`);
}

const homePrice = (w: World, h: HomeItem) => price(w, h.price);
function homeWhy(w: World, pl: Person, h: HomeItem): string | undefined {
  if (owns(w, h.key)) return 'You have it.';
  if (h.rank && !h.rank.includes(pl.rank)) return `Not for a man of your place. It wants a ${h.rank[0]} at the least.`;
  if (h.needs && !owns(w, h.needs)) return `First, ${low(HOMES[h.needs].label)}.`;
  return undefined;
}

function buyHome(c: Ctx, pl: Person, h: HomeItem): { ok: boolean; text: string } {
  const { w } = c;
  const why = homeWhy(w, pl, h);
  if (why) return no(why);
  const cost = homePrice(w, h);
  if (pl.wealth < cost) return no(`It is ${money(cost)} and you do not have it.`);
  pl.wealth -= cost;
  const s = spendOf(w);
  s.home = [...(s.home ?? []), h.key];
  ledger(w, low(h.label), -cost);
  refreshBoost(w);
  return yes(`${h.label}. ${money(cost)}${h.upkeep ? `, and ${money(price(w, h.upkeep))} a month to keep it` : ''}. ${h.effect}`);
}

function startFund(c: Ctx, pl: Person, f: Fund): { ok: boolean; text: string } {
  const { w } = c;
  if (owns(w, f.key)) return no('It is running already.');
  const cost = price(w, f.setup);
  if (pl.wealth < cost) return no(`Starting it is ${money(cost)} and you do not have it.`);
  pl.wealth -= cost;
  const s = spendOf(w);
  s.funds = [...(s.funds ?? []), f.key];
  ledger(w, low(f.label), -cost);
  return yes(`${f.label}. ${money(cost)} to start it, and ${f.costWord} after that. It runs until you stop it or cannot pay.`);
}

/** Sell the car, let the telephone go, stop a fund. The car and the guns get four-tenths back; the rest is simply stopped. */
export function letGo(c: Ctx, key: string): { ok: boolean; text: string } {
  const { w } = c;
  const pl = me(w);
  const s = spendOf(w);
  if (!pl) return no('Nobody.');
  const k = KITS[key];
  if (k && owns(w, key)) {
    const back = Math.round(0.4 * kitPrice(w, k));
    if (k.slot === 'gun') s.gun = undefined; else s.car = undefined;
    pl.wealth += back;
    ledger(w, `sold ${low(k.label)}`, back);
    return yes(`You sold it for ${money(back)}.`);
  }
  const h = HOMES[key];
  if (h && owns(w, key)) {
    if (key.startsWith('address')) return no('A man does not move back to the smaller place. It would be noticed.');
    s.home = (s.home ?? []).filter((x) => x !== key);
    refreshBoost(w);
    return yes(`${h.label}: let go. It is not paid for any more.`);
  }
  const f = FUND[key];
  if (f && owns(w, key)) { s.funds = (s.funds ?? []).filter((x) => x !== key); return yes(`${f.label}: stopped. The men will notice.`); }
  return no('You do not have that.');
}

// ---------------------------------------------------------------- the monthly bills

const homeUpkeep = (w: World, h: HomeItem) => price(w, h.upkeep);
const kitUpkeep = (w: World, k: KitItem) => price(w, k.upkeep);

/** Everything standing that costs him by the month, line by line. */
function bills(w: World, pl: Person): { key: string; line: string; cost: number; what: string }[] {
  const out: { key: string; line: string; cost: number; what: string }[] = [];
  const s = w.player.spend;
  if (!s) return out;
  for (const key of [s.gun, s.car]) { const k = key ? KITS[key] : undefined; if (k) out.push({ key: k.key, line: `keeping ${low(k.label)}`, cost: kitUpkeep(w, k), what: k.label }); }
  for (const key of s.home ?? []) { const h = HOMES[key]; if (h && h.upkeep) out.push({ key: h.key, line: `the house: ${low(h.label)}`, cost: homeUpkeep(w, h), what: h.label }); }
  for (const key of s.funds ?? []) { const f = FUND[key]; if (f) { const cost = f.cost(w, pl); if (cost > 0) out.push({ key: f.key, line: low(f.label), cost, what: f.label }); } }
  for (const id of s.weekly ?? []) { const p = w.people[id]; if (p && isAlive(p)) out.push({ key: `weekly:${id}`, line: `a weekly for ${first(p)}`, cost: weeklyPrice(w, p), what: `the weekly for ${first(p)}` }); }
  return out;
}

/** Monthly: the bills are paid, and whatever cannot be paid for is lost, with a word in the book. Men on a weekly sometimes bring work. */
export function spendMonthly(c: Ctx) {
  const { w, rng } = c;
  const pl = me(w);
  if (!pl || !isAlive(pl) || !w.player.spend) return;
  const s = w.player.spend;
  const lapsed: string[] = [];
  for (const b of bills(w, pl)) {
    if (pl.wealth < b.cost) {
      lapsed.push(b.what);
      if (KITS[b.key]) { if (s.gun === b.key) s.gun = undefined; if (s.car === b.key) s.car = undefined; }
      else if (HOMES[b.key]) s.home = (s.home ?? []).filter((x) => x !== b.key);
      else if (FUND[b.key]) s.funds = (s.funds ?? []).filter((x) => x !== b.key);
      else if (b.key.startsWith('weekly:')) s.weekly = (s.weekly ?? []).filter((x) => x !== Number(b.key.slice(7)));
      continue;
    }
    pl.wealth -= b.cost;
    ledger(w, b.line, -b.cost);
  }
  // a man who is looked after looks out for you
  if (!w.player.auto) for (const id of s.weekly ?? []) {
    const p = w.people[id];
    if (!p || !isAlive(p) || isInside(w, p)) continue;
    if (rng.chance(0.18) && (w.jobs ?? []).filter((j) => j.leader === pl.id && j.started === undefined && !j.done).length < 6) jobWith(c, p);
  }
  // the families of the men inside are remembered by them
  if ((s.funds ?? []).includes('families')) for (const m of insideCrew(w, pl)) remember(w, m.id, pl.id, { kind: 'debt', act: 'looked_after', w: 4 });
  if (lapsed.length) chron(w, { kind: 'notice', text: `You could not pay this month, and ${lapsed.map(low).join(' and ')} went. They will have you back when you can pay.`, people: [pl.id], houses: [pl.houseId], weight: 1, public: false });
  refreshBoost(w);
}

// ---------------------------------------------------------------- the view

export interface SpendTier { key: string; label: string; hint: string; price: number; enabled: boolean; reason?: string }
export interface SpendCard {
  key: string; label: string; blurb: string; effect: string; price: number; upkeep?: number; hours?: number; owned: boolean;
  enabled: boolean; reason?: string; tiers?: SpendTier[]; sells?: number; note?: string;
}
export interface SpendView {
  wealth: number; monthly: number; living: number; hours: number;
  groups: { key: 'party' | 'men' | 'kit' | 'home'; label: string; blurb: string; cards: SpendCard[] }[];
  weekly: { ref: PersonRef; price: number }[];
  crew: { ref: PersonRef; price: number; why?: string }[];
}

export function spendView(w: World): SpendView {
  const pl = me(w);
  const src = sources(w);
  const empty: SpendView = { wealth: 0, monthly: 0, living: 0, hours: 0, groups: [], weekly: [], crew: [] };
  if (!pl) return empty;
  const hrs = w.player.ap ?? 0;
  const cards: Record<string, SpendCard[]> = { party: [], men: [], kit: [], home: [] };

  for (const o of OCCASIONS) {
    const base = { key: o.key, label: o.label, blurb: o.blurb, effect: o.effect, hours: o.hours, owned: false };
    if (o.tiers) {
      const tiers = o.tiers.map((t) => { const why = occasionWhy(w, pl, o, t); return { key: t.key, label: t.label, hint: t.hint, price: Math.round(price(w, t.price) * (o.kitchen && kitchenOn(w) ? 0.75 : 1)), enabled: !why, reason: why }; });
      cards.party.push({ ...base, price: tiers[0].price, tiers, enabled: tiers.some((t) => t.enabled), reason: tiers.every((t) => !t.enabled) ? tiers[0].reason : undefined });
    } else {
      const why = occasionWhy(w, pl, o);
      cards.party.push({ ...base, price: Math.round(o.price!(w, pl)), enabled: !why, reason: why });
    }
  }
  for (const f of FUNDS) {
    const on = owns(w, f.key);
    const setup = price(w, f.setup);
    cards.men.push({ key: f.key, label: f.label, blurb: f.blurb, effect: f.effect, price: setup, upkeep: f.cost(w, pl), owned: on, enabled: !on && pl.wealth >= setup, reason: on ? undefined : pl.wealth < setup ? `Starting it is ${money(setup)}.` : undefined, note: f.costWord });
  }
  for (const k of KIT) {
    const why = kitWhy(w, k);
    const have = owns(w, k.key);
    if (!have && why) continue;
    const s = w.player.spend;
    const oldKey = k.slot === 'gun' ? s?.gun : s?.car;
    const old = oldKey ? KITS[oldKey] : undefined;
    const refund = old && !have ? Math.round(0.4 * kitPrice(w, old)) : 0;
    const cost = kitPrice(w, k) - refund;
    cards.kit.push({ key: k.key, label: k.label, blurb: k.blurb, effect: k.effect, price: kitPrice(w, k), upkeep: kitUpkeep(w, k), owned: have, enabled: !have && pl.wealth >= cost, reason: have ? undefined : pl.wealth < cost ? `${money(cost)}${refund ? `, after ${money(refund)} for the old one` : ''}.` : undefined, sells: have ? Math.round(0.4 * kitPrice(w, k)) : undefined, note: old && !have ? `Takes ${low(old.label)} off your hands for ${money(refund)}.` : undefined });
  }
  for (const h of HOME) {
    const have = owns(w, h.key);
    const why = have ? undefined : homeWhy(w, pl, h);
    const cost = homePrice(w, h);
    // the better addresses are not shown until the one before is yours
    if (!have && h.needs && !owns(w, h.needs)) continue;
    cards.home.push({ key: h.key, label: h.label, blurb: h.blurb, effect: h.effect, price: cost, upkeep: h.upkeep ? homeUpkeep(w, h) : undefined, owned: have, enabled: !have && !why && pl.wealth >= cost, reason: have ? undefined : why ?? (pl.wealth < cost ? `It is ${money(cost)}.` : undefined) });
  }

  const set = new Set(w.player.spend?.weekly ?? []);
  const crew = crewOf(w, pl).slice(0, 14);
  const monthly = bills(w, pl).reduce((n, b) => n + b.cost, 0);
  return {
    wealth: Math.round(pl.wealth), monthly, living: 0, hours: hrs,
    groups: [
      { key: 'party', label: 'Tables and feasts', blurb: 'What it costs to be somebody people want to eat with.', cards: cards.party },
      { key: 'men', label: 'Looking after the men', blurb: 'The men will go through a wall for you if they know what happens when they go through one.', cards: cards.men },
      { key: 'kit', label: 'Guns and cars', blurb: 'A man is only as good as what he carries and what he drives. Both go to the police when you are caught, so expect to buy them again.', cards: cards.kit },
      { key: 'home', label: 'The house', blurb: 'Nobody notices a man\'s house until they are in it. Then they think of nothing else.', cards: cards.home },
    ].filter((g) => !rules.elsewhere(w).includes(g.key)) as SpendView['groups'],
    weekly: [...set].map((id) => w.people[id]).filter((p): p is Person => !!p && isAlive(p)).map((p) => ({ ref: ref(w, p, src), price: weeklyPrice(w, p) })),
    crew: crew.filter((p) => !set.has(p.id)).map((p) => ({ ref: ref(w, p, src), price: weeklyPrice(w, p), why: undefined })),
  };
}

export { ADDRESS_COST };
