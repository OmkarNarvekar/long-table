// Putting out the fire. Heat fades by itself, and the retainers in precautions.ts speed it up a little, but a man in a hurry can
// pay for it to be done now. Every one of these is fast, none of them is cheap, and the ones that lean on a policeman can go wrong
// and leave you poorer and watched. Four kinds of heat: yours, your outfit's, a place's and a neighbourhood's.
import { asked, price } from './scenekit';
import { policeCover } from './seats';
import { addHeat, venuesOf } from './street';
import { members } from './outfits';
import { chron, has, isAlive, loyalty, remember, type Ctx } from './world';
import type { Outfit, Person, World } from './types';

export type CoolScope = 'you' | 'outfit' | 'place' | 'hood';
export interface CoolOffer {
  key: string; scope: CoolScope; target?: number; label: string; hint: string;
  cost: number; odds: number;          // odds 1 means certain
  enabled: boolean; reason?: string;
  wait?: number;                        // days until it can be done again
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const me = (w: World): Person | undefined => w.people[w.player.charId];
const MADE = ['capo', 'underboss', 'consigliere', 'boss'];
const TOP = ['underboss', 'boss'];
const left = (w: World, k: string) => Math.max(0, (w.player.cool?.[k] ?? 0) - w.day);
const stamp = (w: World, k: string, days: number) => { (w.player.cool ??= {})[k] = w.day + days; };
/** The bigger the name, the more it costs to be seen paying. */
const grand = (pl: Person) => 1 + (pl.standing ?? 0) / 80;
const money = (w: World, n: number, pl: Person) => price(w, Math.round(n * grand(pl)));
const cover = (w: World, pl: Person) => (pl.outfitId === null ? 0 : policeCover(w, pl.outfitId));
const bribeOdds = (w: World, pl: Person) => clamp(0.5 + cover(w, pl) * 0.25, 0.25, 0.9);
/** The same odds for an outfit's own boss, so a collection and the player's envelopes agree. */
export const outfitBribeOdds = (w: World, oid: number) => clamp(0.5 + policeCover(w, oid) * 0.25, 0.25, 0.9);

/** What the envelopes do when they land, in full or in part (`frac` is how much of the sum was there). The one rule for both the
 *  player's envelopes and a collection among the made men. */
export function envelopeEffect(w: World, o: Outfit, ok: boolean, frac = 1) {
  if (ok) {
    const h = o.heat ?? 0; o.heat = Math.max(0, h - Math.max(20, h * 0.4) * frac);
    for (const m of members(w, o)) if (m.heat) m.heat *= 1 - 0.2 * frac;
  } else o.heat = Math.min(100, (o.heat ?? 0) + 4);
}

// ---------------------------------------------------------------- passing the hat
/** What the Department costs to put envelopes through, in the money of the year. */
export const hatTarget = (w: World) => price(w, 1800);
/** What a made man is asked to put in the hat: it goes with his place, and it is less for everybody when there are more of them.
 *  If every man pays, the hat comes to half as much again as is wanted, because some of them never do. */
export function hatShare(w: World, p: Person): number {
  const full = asked(w, p, 450), o = p.outfitId === null ? undefined : w.outfits[p.outfitId];
  if (!o) return full;
  const all = members(w, o).filter((m) => (m.rank === 'boss' || GIVERS.includes(m.rank)) && isAlive(m) && !m.inside).reduce((s, m) => s + asked(w, m, 450), 0);
  return Math.max(10, Math.round((full * Math.min(1, (hatTarget(w) * 1.5) / Math.max(1, all))) / 10) * 10);
}
const GIVERS = ['capo', 'underboss', 'consigliere', 'soldier'];
/** The made men who are asked, apart from the one passing the hat and the player (who gets a letter). */
export const hatGivers = (w: World, o: Outfit, by: Person): Person[] =>
  members(w, o).filter((m) => m.id !== by.id && m.id !== w.player.charId && GIVERS.includes(m.rank) && isAlive(m) && !m.inside);

/** The men who are not the player put in what they will. A man who is loyal and open-handed pays; a greedy or sore one pays short or
 *  not at all, and the one who passed the hat remembers it. Returns the pot and how many paid and held back. */
export function gatherHat(c: Ctx, o: Outfit, by: Person): { pot: number; paid: number; held: number } {
  const { w, rng } = c;
  let pot = 0, paid = 0, held = 0;
  for (const m of hatGivers(w, o, by)) {
    const share = hatShare(w, m);
    const will = clamp(0.62 + loyalty(w, m.id, by.id) / 200 + (has(m, 'generous') ? 0.15 : 0) - (has(m, 'greedy') ? 0.25 : 0) - (has(m, 'proud') ? 0.08 : 0), 0.1, 0.95);
    if (m.wealth >= share && rng.chance(will)) { m.wealth -= share; pot += share; paid++; }
    else {
      held++;
      if (m.wealth >= share / 2 && rng.chance(0.5)) { m.wealth -= share / 2; pot += share / 2; }
      remember(w, by.id, m.id, { kind: 'slight', act: 'refused_the_hat', w: 5 });
    }
  }
  return { pot, paid, held };
}

/** The hat has been round. The Department gets what is in it, less what the man holding it keeps. */
export function settleHat(c: Ctx, o: Outfit, by: Person, pot: number, skim: number): { ok: boolean; frac: number } {
  const { w, rng } = c;
  by.wealth += skim;
  const frac = clamp((pot - skim) / hatTarget(w), 0, 1);
  const ok = rng.chance(outfitBribeOdds(w, o.id));
  envelopeEffect(w, o, ok, frac);
  o.hatDay = w.day;
  return { ok, frac };
}
/** A greedy man holding the hat keeps a piece of it, and two of the men who paid may notice. */
export function skimOf(c: Ctx, o: Outfit, by: Person, pot: number): number {
  if (!has(by, 'greedy') || by.id === c.w.player.charId || !c.rng.chance(0.6)) return 0;
  const skim = Math.round(pot * 0.25);
  for (const m of hatGivers(c.w, o, by).sort(() => c.rng.next() - 0.5).slice(0, 2)) {
    if (c.rng.chance(0.3)) remember(c.w, m.id, by.id, { kind: 'betrayal', act: 'skimmed', w: 8 });
  }
  return skim;
}

const hoodsMine = (w: World, pl: Person): number[] => {
  const o = pl.outfitId === null ? undefined : w.outfits[pl.outfitId];
  const set = new Set<number>([pl.hood]);
  if (o) for (const v of venuesOf(w, o)) set.add(v.hood);
  return [...set];
};

export function coolOffers(w: World): CoolOffer[] {
  const pl = me(w);
  if (!pl || !isAlive(pl) || pl.inside) return [];
  const o = pl.outfitId === null ? undefined : w.outfits[pl.outfitId];
  const out: CoolOffer[] = [];
  const add = (x: Omit<CoolOffer, 'enabled' | 'cost'> & { cost: number; no?: string }) => {
    const wait = left(w, x.key + (x.target !== undefined ? `:${x.target}` : ''));
    const no = x.no ?? (wait > 0 ? `Not again for ${wait} days.` : pl.wealth < x.cost ? `You would need $${x.cost.toLocaleString()}.` : undefined);
    out.push({ key: x.key, scope: x.scope, target: x.target, label: x.label, hint: x.hint, cost: x.cost, odds: x.odds, enabled: !no, reason: no, wait: wait || undefined });
  };
  const h = pl.heat ?? 0;
  const cold = (n: number, what: string) => (n < 10 ? `${what} ${what === 'You' ? 'are' : 'is'} cool enough already.` : undefined);

  add({ key: 'trip', scope: 'you', label: 'Leave town for a few weeks', odds: 1, cost: money(w, 300, pl), no: cold(h, 'You'),
    hint: 'A house on the water, a cousin upstate, nothing in the papers. Certain. Takes off about half your heat, and at least 18 points.' });
  add({ key: 'file', scope: 'you', label: 'Have a captain lose your file', odds: bribeOdds(w, pl), cost: money(w, 800, pl), no: cold(h, 'You'),
    hint: 'Takes most of your heat off at once (60 percent, at least 25 points). A friend in the seats of the Department makes it likelier. If he takes the money and does nothing, you are poorer, watched and a little hotter.' });

  if (o && MADE.includes(pl.rank)) {
    const oh = o.heat ?? 0;
    add({ key: 'envelopes', scope: 'outfit', label: 'Put envelopes through the whole Department', odds: bribeOdds(w, pl), cost: money(w, 1800, pl), no: cold(oh, 'The outfit'),
      hint: 'Takes about 40 percent off the outfit\'s heat (at least 20 points) and a fifth off every made man\'s. Dear, and it leans on the same friends in the Department. A miss costs the money and four points.' });
  }
  if (o && o.boss === pl.id) {
    const n = hatGivers(w, o, pl).length, share = hatShare(w, pl);
    add({ key: 'hat', scope: 'outfit', label: 'Pass the hat round the made men', odds: outfitBribeOdds(w, o.id), cost: share,
      no: cold(o.heat ?? 0, 'The outfit') ?? (n < 2 ? 'There are too few made men to pass a hat to.' : (o.hatDay !== undefined && w.day - o.hatDay < 150 ? 'The hat went round not long ago.' : undefined)),
      hint: `Every capo, underboss, consigliere and soldier puts in by his rank, and you put in first. The pot goes through the Department like the envelopes, and takes off less if it comes up short. A man who is sore pays short or not at all, and you will remember who. It takes $${hatTarget(w).toLocaleString()} to cover the city.` });
  }
  if (o && TOP.includes(pl.rank)) {
    add({ key: 'stand_down', scope: 'outfit', label: 'Order everybody to stand down', odds: 1, cost: 0, no: cold(o.heat ?? 0, 'The outfit'),
      hint: 'No money out of your pocket. The outfit\'s heat falls by 12 and every place of ours runs quiet and keeps its head down. They earn less while it lasts, and the capos will say so.' });
  }
  if (o && MADE.includes(pl.rank)) {
    for (const v of venuesOf(w, o).filter((x) => x.heat >= 15).sort((a, b) => b.heat - a.heat).slice(0, 6)) {
      add({ key: 'scrub', scope: 'place', target: v.id, label: `Scrub ${v.name}`, odds: 0.85, cost: money(w, 100 * v.tier, pl),
        hint: `${w.hoods[v.hood].name}. Moves the books, the men and the stock, and sends a man round to the precinct with an envelope. Takes about two thirds off its heat. Once in a while the envelope sticks to the wrong hands.` });
    }
    for (const id of hoodsMine(w, pl).filter((x) => (w.hoodState[x]?.heat ?? 0) >= 15).sort((a, b) => w.hoodState[b].heat - w.hoodState[a].heat).slice(0, 4)) {
      add({ key: 'street', scope: 'hood', target: id, label: `Spend on the street in ${w.hoods[id].name}`, odds: 1, cost: money(w, 500, pl),
        hint: 'Coal for the winter, a feast day paid for, a priest with a new roof. Certain, slow to be forgotten, and the neighbourhood\'s heat falls by 40 percent (at least 12 points).' });
    }
  }
  return out;
}

function pay(w: World, pl: Person, n: number, line: string) {
  pl.wealth -= n;
  if (n > 0) (w.ledger ??= []).push({ day: w.day, line, amount: -n });
}

export function cmdCool(c: Ctx, key: string, target?: number): string {
  const { w, rng } = c;
  const pl = me(w);
  const o = pl && pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  const offer = coolOffers(w).find((x) => x.key === key && x.target === target);
  if (!pl || !offer) return 'That is not on offer just now.';
  if (!offer.enabled) return offer.reason ?? 'Not now.';
  const ck = key + (target !== undefined ? `:${target}` : '');
  const ok = offer.odds >= 1 || rng.chance(offer.odds);
  pay(w, pl, offer.cost, offer.label.charAt(0).toLowerCase() + offer.label.slice(1));
  const cash = offer.cost ? ` It cost $${offer.cost.toLocaleString()}.` : '';
  switch (key) {
    case 'trip': {
      const h = pl.heat ?? 0; pl.heat = Math.max(0, h - Math.max(18, h * 0.5)); stamp(w, ck, 90);
      return `You were three weeks on the water and came home brown. Nobody in a good hat has asked after you.${cash}`;
    }
    case 'file': {
      stamp(w, ck, ok ? 60 : 30);
      if (ok) { const h = pl.heat ?? 0; pl.heat = Math.max(0, h - Math.max(25, h * 0.6)); return `The captain found the file and, being careful, misplaced it. Your name is a good deal quieter downtown.${cash}`; }
      pl.heat = Math.min(100, (pl.heat ?? 0) + 5);
      chron(w, { kind: 'notice', text: 'A captain took your envelope and did nothing. He mentioned it to a sergeant, as a joke.', people: [pl.id], houses: [w.player.houseId], weight: 1, public: false });
      return `He took it, thanked you, and nothing changed. By the end of the week his sergeant knew about the envelope.${cash}`;
    }
    case 'envelopes': {
      stamp(w, ck, 120);
      if (!o) return 'You have no outfit.';
      envelopeEffect(w, o, ok);
      if (ok) return `Every precinct got something in a plain envelope, with a Christmas card in July. The city is looking at somebody else.${cash}`;
      return `The money went round the Department and came back with nothing on it. Two of the captains told each other what you had paid.${cash}`;
    }
    case 'hat': {
      if (!o) return 'You have no outfit.';
      stamp(w, ck, 150);
      const g = gatherHat(c, o, pl), pot = g.pot + offer.cost, r = settleHat(c, o, pl, pot, 0);
      const sum = `$${Math.round(pot).toLocaleString()}`;
      const room = g.held ? ` ${g.held === 1 ? 'One man' : `${g.held} men`} paid short, or did not, and you have noted it.` : ' Nobody held back.';
      if (!r.ok) return `The hat came to ${sum} and went into the Department and out of the other side. Nobody can say where.${room}${cash}`;
      return r.frac >= 0.99 ? `The hat came back full, ${sum} in all, and every precinct got an envelope.${room}${cash}` : `The hat came to ${sum}, which is not enough to cover the city, and the Department took what there was.${room}${cash}`;
    }
    case 'stand_down': {
      if (!o) return 'You have no outfit.';
      o.heat = Math.max(0, (o.heat ?? 0) - 12);
      for (const v of venuesOf(w, o)) { v.pace = 'quiet'; v.heat *= 0.85; }
      stamp(w, ck, 90);
      return 'You sent word down the line: nothing loud, nothing late, nobody on the corner. It is a quiet month, and the capos know whose word it was.';
    }
    case 'scrub': {
      const v = w.venues.find((x) => x.id === target)!;
      stamp(w, ck, 60);
      if (ok) { v.heat *= 0.35; addHeat(w, v.hood, -Math.min(10, w.hoodState[v.hood].heat * 0.2)); return `${v.name} was scrubbed in a night, and the precinct has lost the page it was written on.${cash}`; }
      v.heat *= 0.8;
      return `The man at the precinct kept the envelope and kept the page. ${v.name} is a little cooler, and you are a little poorer.${cash}`;
    }
    case 'street': {
      const st = w.hoodState[target!]; stamp(w, ck, 90);
      st.heat = Math.max(0, st.heat - Math.max(12, st.heat * 0.4));
      return `The priest has said a kind word from the pulpit, and the block remembers who paid for the coal. ${w.hoods[target!].name} is looking at something else.${cash}`;
    }
  }
  return 'Nothing happened.';
}
