// What the player can do with a person, and the different ways of doing it. Every verb has approaches; the odds
// come from the player's own skills and the other person's character, and every approach has its own risks.
import { YEAR, yearOf } from './calendar';
import type { Favour, Feelings, Outfit, Person, SkillKey, World } from './types';
import type { ActionOpt, ActionView } from './viewtypes';
import { age, chron, closeKin, feel, has, hatred, houseMembers, isAlive, isInside, P, remember, siblings, skill, type Ctx } from './world';
import { befriend, doFavour, gift, insult, mentor, slap, threaten, beating, addSecret, reconcile } from './acts';
import { activeScheme, describeScheme, startScheme } from './schemes';
import { dig } from './mind';
import { decideCallIn, grantFavour, owedBy, settleFavour } from './favours';
import { activeFeud, definingMemory, swearVendetta } from './hostility';
import { wedding } from './life';
import { nm, first, he, him, his, He, His } from './text';
import { members } from './outfits';
import { addHeat as hoodHeat } from './street';
import { PARISHES } from './data/seats';
import { raise } from './events';
import { matchBar, NO_TERMS, proposeMatch } from './matches';
import { promised } from './unions';
import { openOwnVendetta } from './threads/vendetta';

export type Group = ActionView['group'];

/** Everything an approach needs to know about the two people. */
export interface AX {
  w: World; pl: Person; t: Person; a: number; yr: number; o?: Outfit;
  f: Feelings;        // what they feel about the player
  mine: Feelings;     // what the player feels about them
  owed: Favour[];     // what their family owes the player's
  busy: boolean;      // the player already has a scheme running
  dim: number;        // diminishing returns: 1 fresh, less for the same thing again this month
  close?: string;     // why they make time
  kin: boolean;
}

export interface Ap {
  key: string;
  label: string | ((x: AX) => string);
  hint: string | ((x: AX) => string);
  hours?: number;
  cost?: number | ((x: AX) => number);
  stat?: SkillKey;
  show?: (x: AX) => boolean;
  block?: (x: AX) => string | undefined;
  odds?: (x: AX) => number;
  run: (c: Ctx, x: AX, good: boolean) => string;
}
export interface Verb {
  key: string; group: Group; hours: number;
  label: string | ((x: AX) => string); hint: string | ((x: AX) => string);
  show: (x: AX) => boolean;
  block?: (x: AX) => string | undefined;
  opts: Ap[];
  def?: string;
}

const S = (v: string | ((x: AX) => string), x: AX) => (typeof v === 'function' ? v(x) : v);
export const clamp = (v: number, lo = 0.05, hi = 0.96) => Math.max(lo, Math.min(hi, v));
const t2 = (p: Person, m: string, f: string) => (p.sex === 'm' ? m : f);

// ---------------------------------------------------------------- the city at night, by era and by people

const TABLES: Record<string, string[]> = {
  italian: ['Vitale\'s on Pell Row', 'the Grotto Azzurra', 'Dinallo\'s', 'the back room at Sorrento\'s', 'Café Fortuna'],
  irish: ['Murtagh\'s Chophouse', 'Keane\'s Steak House', 'the Harp and Crown', 'the grill room at the Hibernian'],
  jewish: ['Kessler\'s Delicatessen', 'the Royal Dairy', 'Golden\'s Roumanian', 'Shapiro\'s on Ludlow Way'],
  black: ['Wells\' Supper Club', 'the Tip Top Grill', 'Mrs. Odom\'s kitchen'],
  chinese: ['the Golden Lotus on Doyers Bend', 'the Peking Pavilion'],
  default: ['the Lantern Room', 'Delmonte\'s', 'the Copper Kettle', 'the oyster bar at the Grand Terminal'],
};
const WINE: Record<string, string> = { italian: 'Barolo from the old country', irish: 'whiskey from Cork', jewish: 'Carmel wine', russian: 'Crimean brandy', default: 'good Scotch' };
const cabaret = (yr: number) => yr < 1934 ? 'a speakeasy behind a florist\'s, with a floor show' : yr < 1960 ? 'the Club Ondine, with the floor show and the girls' : yr < 1980 ? 'the Velvet Room on the Strip' : 'a club uptown with a line round the block';
const table = (x: AX) => { const pool = TABLES[x.pl.heritage] ?? TABLES.default; return pool[(x.t.id + Math.floor(x.w.day / 30)) % pool.length]; };
const parish = (x: AX) => PARISHES[x.w.hoods[x.pl.hood]?.borough ?? ''] ?? "St. Anthony's";

/** How much they will enjoy a kind of evening, from their character. 1 is an ordinary good time. */
function taste(x: AX, kind: string): number {
  const t = x.t;
  let m = 1;
  const T = (k: string, v: number) => { if (has(t, k)) m *= v; };
  switch (kind) {
    case 'dinner': T('proud', 1.2); T('familyman', 1.15); T('greedy', 1.1); T('lonewolf', 0.8); break;
    case 'drinks': T('drinker', 1.8); T('hotblooded', 1.2); T('addict', 1.3); T('devout', 0.7); T('familyman', 0.85); if (x.a < 25) m *= 1.15; break;
    case 'cabaret': T('philanderer', 2); T('handsome', 1.25); T('spendthrift', 1.4); T('devout', 0.45); T('familyman', 0.6); if (t.sex === 'f') m *= 0.85; break;
    case 'cards': T('gambler', 1.9); T('greedy', 1.15); T('collegeman', 1.1); T('devout', 0.85); break;
    case 'fights': T('veteran', 1.5); T('hotblooded', 1.4); T('raisedinside', 1.4); T('cruel', 1.25); T('merciful', 0.8); if (t.sex === 'f') m *= 0.8; break;
    case 'track': T('gambler', 1.9); T('spendthrift', 1.3); T('greedy', 1.1); break;
    case 'church': T('devout', 2); T('oldschool', 1.25); T('godless', 0.2); if (x.a >= 50) m *= 1.2; break;
    case 'sunday': T('familyman', 1.8); T('oldschool', 1.3); T('offtheboat', 1.4); T('lonewolf', 0.6); break;
    case 'ruckus': T('hotblooded', 2); T('drinker', 1.4); T('cruel', 1.3); T('patient', 0.4); T('devout', 0.6); T('familyman', 0.6); if (x.a < 26) m *= 1.4; if (x.a > 45) m *= 0.6; if (t.sex === 'f') m *= 0.8; break;
    case 'piers': T('paranoid', 1.6); T('patient', 1.3); T('lonewolf', 1.4); T('trusting', 1.1); break;
    case 'ballgame': if (x.a < 18) m *= 1.8; T('familyman', 1.2); break;
    case 'business': T('greedy', 1.4); T('collegeman', 1.3); T('modern', 1.2); T('ambitious', 1.2); break;
  }
  return m;
}
const tasteWord = (v: number) => v >= 1.5 ? 'they will love it' : v >= 1.1 ? 'should go well' : v >= 0.8 ? 'could go either way' : 'not their kind of evening';

/** An evening out: a bond on both sides, scaled by how much they enjoyed it and how good the player is at it. */
function evening(c: Ctx, x: AX, kind: string, stat: SkillKey, act: string, place: string, good: boolean): number {
  const { w } = c;
  const v = taste(x, kind);
  const wt = 6 * v * (0.75 + skill(x.pl, stat) / 25) * x.dim * (good ? 1.15 : 0.55);
  remember(w, x.t.id, x.pl.id, { kind: 'bond', act, w: Math.max(1.5, wt), place: `at ${place}` });
  remember(w, x.pl.id, x.t.id, { kind: 'bond', act, w: Math.max(1.5, wt * 0.6), place: `at ${place}` });
  w.metrics.evenings++;
  return v;
}
function eveningOdds(x: AX, kind: string, stat: SkillKey): number { return clamp(0.4 + (taste(x, kind) - 1) * 0.45 + (skill(x.pl, stat) - 9) * 0.03); }

/** A secret of theirs the player does not know yet. */
export const unknownSecret = (x: AX) => x.t.secrets.find((s) => !s.knownBy.includes(x.pl.id) && s.kind !== 'informant');
const knownSecret = (x: AX) => x.t.secrets.find((s) => s.knownBy.includes(x.pl.id));
const married = (p: Person, w: World) => isAlive(P(w, p.spouse));

// ---------------------------------------------------------------- the verbs

export const VERBS: Verb[] = [
  // ================================================================ kindness and debt
  {
    key: 'evening', group: 'kind', hours: 3, label: 'Spend an evening together', hint: 'Somewhere to go, something to do. The kind of evening decides how it goes.',
    show: (x) => x.a >= 12,
    opts: [
      { key: 'dinner', label: (x) => `Dinner at ${table(x)}`, hint: 'A good table, a bottle of wine, the waiter who knows your name.', cost: 30, stat: 'presence', odds: (x) => eveningOdds(x, 'dinner', 'presence'), show: (x) => x.a >= 16,
        run: (c, x, good) => { evening(c, x, 'dinner', 'presence', 'night_out', table(x), good); return good ? `You took ${first(x.t)} to ${table(x)}. The veal was good, the talk was better, and the waiter pretended not to see you slip the headwaiter a ten. ${He(x.t)} stayed until they put the chairs on the tables.` : `Dinner at ${table(x)}. ${first(x.t)} was polite, ate fast, looked at ${his(x.t)} watch twice, and left a quarter on the cloth like a man tipping a stranger.`; } },
      { key: 'drinks', label: 'Go drinking', hint: 'A long night, loose tongues on both sides. Cunning to hear what slips; discretion to keep your own mouth shut. Fights happen.', cost: 20, stat: 'cunning', hours: 4, odds: (x) => eveningOdds(x, 'drinks', 'presence'), show: (x) => x.a >= 16,
        run: (c, x, good) => drinking(c, x, good) },
      { key: 'cabaret', label: (x) => `A night at ${cabaret(x.yr).split(',')[0]}`, hint: (x) => `${cabaret(x.yr)}. Expensive. Some people come home with secrets.`, cost: 120, stat: 'presence', hours: 5, odds: (x) => eveningOdds(x, 'cabaret', 'presence'), show: (x) => x.a >= 18,
        run: (c, x, good) => cabaretNight(c, x, good) },
      { key: 'cards', label: 'Cards in a back room', hint: 'Acumen and cunning against theirs. Win their money and their respect, or lose it and win their affection.', cost: 100, stat: 'acumen', hours: 4, odds: (x) => clamp(0.5 + (skill(x.pl, 'acumen') + skill(x.pl, 'cunning') - skill(x.t, 'acumen') - skill(x.t, 'cunning')) * 0.03), show: (x) => x.a >= 16,
        run: (c, x, good) => cards(c, x, good) },
      { key: 'fights', label: 'Ringside at the fights', hint: 'The arena on a Friday night. Hard men like it. A bet, if you want one.', cost: 40, stat: 'nerve', odds: (x) => eveningOdds(x, 'fights', 'nerve'), show: (x) => x.a >= 14 && x.yr < 2000,
        run: (c, x, good) => { const v = evening(c, x, 'fights', 'nerve', 'ringside', 'the Garrison Arena', good); if (good && v > 1.2) remember(c.w, x.t.id, x.pl.id, { kind: 'esteem', act: 'ringside', w: 5 * x.dim }); const bet = c.rng.chance(0.45 + skill(x.pl, 'acumen') * 0.015) ? c.rng.int(40, 200) : -c.rng.int(40, 120); x.pl.wealth += bet; return `Ringside at the Garrison Arena. A middleweight from ${x.w.hoods[x.pl.hood]?.name ?? 'the neighbourhood'} took a beating for six rounds, spat out a tooth, and won in the seventh. ${good ? `${first(x.t)} was on ${his(x.t)} feet shouting for most of it.` : `${first(x.t)} watched it with ${his(x.t)} arms folded and a face like a closed shop.`} You ${bet > 0 ? `won $${bet} on the side` : `lost $${-bet} on the side`}.`; } },
      { key: 'track', label: 'A day at the track', hint: 'The Gardens, the fifth race, a tip from a groom. Gamblers love it.', cost: 50, stat: 'acumen', hours: 5, odds: (x) => eveningOdds(x, 'track', 'acumen'), show: (x) => x.a >= 16,
        run: (c, x, good) => { evening(c, x, 'track', 'acumen', 'the_track', 'the Gardens', good); const win = c.rng.chance(0.38 + skill(x.pl, 'acumen') * 0.02); const amt = win ? c.rng.int(100, 500) : -c.rng.int(50, 200); x.pl.wealth += amt; return `A day at the Gardens with ${first(x.t)}. ${win ? `Your horse came in at six to one, and you bought dinner with it.` : `Your horse is still running. Somewhere. Possibly in another state.`} ${good ? `${He(x.t)} talked about it all week.` : ''}`; } },
      { key: 'church', label: (x) => `Mass at ${parish(x)}, and coffee after`, hint: 'Free. The devout notice who sits beside them. The godless notice too.', hours: 2, stat: 'presence', odds: (x) => eveningOdds(x, 'church', 'presence'),
        run: (c, x, good) => { const v = evening(c, x, 'church', 'presence', 'at_mass', parish(x), good); if (v >= 1.5) remember(c.w, x.t.id, x.pl.id, { kind: 'esteem', act: 'at_mass', w: 6 * x.dim }); if (v < 0.5) remember(c.w, x.t.id, x.pl.id, { kind: 'slight', act: 'at_mass', w: 4 }); x.pl.rep.honour = Math.min(100, x.pl.rep.honour + 1); return v >= 1.5 ? `Seven o'clock Mass at ${parish(x)}, and coffee and sfogliatelle after. ${first(x.t)} introduced you to the monsignor.` : v < 0.5 ? `${first(x.t)} sat through Mass like a man waiting for a train, looked at the candles like they owed ${him(x.t)} money, and did not stay for coffee.` : `Mass at ${parish(x)}, and coffee after. It was pleasant.`; } },
      { key: 'sunday', label: 'Sunday dinner at your table', hint: 'Your family, your mother\'s gravy, your children underfoot. It says: you are one of us.', cost: 20, stat: 'presence', hours: 4, odds: (x) => eveningOdds(x, 'sunday', 'presence'), show: (x) => !x.kin && houseMembers(x.w, x.pl.houseId).some((m) => m.id !== x.pl.id && age(x.w, m) >= 16),
        run: (c, x, good) => { const v = evening(c, x, 'sunday', 'presence', 'sunday_dinner', 'your table', good); remember(c.w, x.t.id, x.pl.id, { kind: 'esteem', act: 'sunday_dinner', w: 4 * v * x.dim }); return good ? `${first(x.t)} came to Sunday dinner and stayed for the whole afternoon. ${v > 1.3 ? `${He(x.t)} held the baby. ${He(x.t)} asked for the recipe.` : 'Nobody argued about anything important.'}` : `${first(x.t)} came to Sunday dinner, sat stiff between your aunts while they asked when ${he(x.t)} was getting married, and left before the coffee.`; } },
      { key: 'ruckus', label: 'Make a ruckus', hint: 'A bar, a crowd, a lot to drink and somebody who looks at you wrong. Nerve. The young and the hot-blooded never forget a night like it. The precinct might not either.', cost: 50, stat: 'nerve', hours: 4, odds: (x) => eveningOdds(x, 'ruckus', 'nerve'), show: (x) => x.a >= 16,
        run: (c, x, good) => ruckus(c, x, good) },
      { key: 'piers', label: 'A walk along the piers', hint: 'Free, private, and honest. Trust more than fondness. You learn what they want, and what they fear.', hours: 2, stat: 'discretion', odds: (x) => eveningOdds(x, 'piers', 'discretion'),
        run: (c, x, good) => { const v = evening(c, x, 'piers', 'discretion', 'walk_piers', 'the piers', good); remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'confided', w: 3 * v * x.dim }); return `You walked the length of the piers with ${first(x.t)} while the ferries came in. ${good ? `${He(x.t)} told you what ${he(x.t)} wants: ${ambitionWords(x.t)}. And what ${he(x.t)} is afraid of: ${fearWords(x.t)}.` : `${He(x.t)} said very little, mostly about the weather and the price of coal. It was a start.`}`; } },
      { key: 'ballgame', label: 'Take them to a ball game', hint: 'Bleachers, hot dogs, nine innings. The young never forget who took them.', cost: 15, stat: 'presence', show: (x) => x.a >= 8 && x.yr >= 1920, odds: (x) => eveningOdds(x, 'ballgame', 'presence'),
        run: (c, x, good) => { const v = evening(c, x, 'ballgame', 'presence', 'ballgame', 'the ballpark', good); if (x.a < 18) remember(c.w, x.t.id, x.pl.id, { kind: 'esteem', act: 'ballgame', w: 6 * v * x.dim }); return `Nine innings in the bleachers. ${x.a < 18 ? `${first(x.t)} kept the scorecard and will keep it for the rest of ${his(x.t)} life.` : 'The home side lost, as usual. A man behind you cursed the umpire\'s mother for nine innings and nobody minded.'}`; } },
      { key: 'business', label: 'Talk business', hint: 'Show them how the money works: the books, the angles, what you are building. Respect, if you are worth respecting.', hours: 2, stat: 'acumen', show: (x) => x.a >= 16, odds: (x) => clamp(0.3 + (skill(x.pl, 'acumen') - 8) * 0.04 + x.pl.standing / 200 + (x.pl.wealth > 3000 ? 0.1 : 0)),
        run: (c, x, good) => { const v = taste(x, 'business'); if (good) { remember(c.w, x.t.id, x.pl.id, { kind: 'esteem', act: 'talked_business', w: 9 * v * x.dim }); return `You showed ${first(x.t)} how the money moves: where it comes from, where it goes, where it waits. ${He(x.t)} looked at you differently afterwards.`; } remember(c.w, x.t.id, x.pl.id, { kind: 'slight', act: 'talked_business', w: 3 }); return `You talked about money for an hour. ${first(x.t)} nodded in the right places, and ordered a second coffee to get through it, and did not believe a word.`; } },
      { key: 'advice', label: 'Ask their advice', hint: 'Go to them with a problem. People think better of the ones who come to them, and older ones most of all.', hours: 1, stat: 'presence', show: (x) => x.a >= 25, odds: (x) => clamp(0.55 + (x.a > age(x.w, x.pl) ? 0.2 : -0.1) + (has(x.t, 'proud') ? 0.15 : 0)),
        run: (c, x, good) => { remember(c.w, x.t.id, x.pl.id, { kind: good ? 'bond' : 'slight', act: 'asked_advice', w: good ? 7 * x.dim : 2 }); if (good) remember(c.w, x.pl.id, x.t.id, { kind: 'esteem', act: 'asked_advice', w: 4 }); return good ? `You took a problem to ${first(x.t)}. ${He(x.t)} thought about it for a long time and gave you an answer you had not thought of, and liked being asked.` : `${first(x.t)} told you what ${he(x.t)} thought you wanted to hear, and kept looking at the clock while ${he(x.t)} did it.`; } },
    ],
  },
  {
    key: 'gift', group: 'kind', hours: 1, label: 'Send a gift', hint: 'A gift with no request attached. What kind, and when, says as much as how much.', show: (x) => x.a >= 12,
    opts: [
      { key: 'envelope', label: 'An envelope ($150)', hint: 'Cash, by way of their mother.', cost: 150, run: (c, x) => { gift(c, x.pl, x.t, 150 * x.dim); return `The envelope went by way of ${his(x.t)} mother, who put it in her apron without counting it, and that is a good mother. ${first(x.t)} will know who sent it.`; } },
      { key: 'wine', label: (x) => `A case of ${WINE[x.t.heritage] ?? WINE.default}`, hint: 'Cheaper than money and more personal. Better if it comes from their own old country.', cost: 60,
        run: (c, x) => { remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'wine', w: (x.t.heritage === x.pl.heritage ? 8 : 5) * x.dim }); return `A case of ${WINE[x.t.heritage] ?? WINE.default} went round to ${first(x.t)}'s with your card.`; } },
      { key: 'toys', label: 'Toys for the children at Christmas ($80)', hint: 'The children will remember. So will the parents.', cost: 80, show: (x) => x.t.children.some((k) => isAlive(P(x.w, k)) && age(x.w, P(x.w, k)!) < 13),
        run: (c, x) => { remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'toys', w: (has(x.t, 'familyman') ? 14 : 9) * x.dim }); return `A box of toys went up ${first(x.t)}'s stairs: a fire engine, a doll with real hair. The children wrote you a letter, in pencil, with the doll's name spelled wrong.`; } },
      { key: 'doctor', label: 'Pay the doctor\'s bills ($300)', hint: 'Somebody in their house is sick. This is the kind of thing nobody forgets.', cost: 300,
        show: (x) => x.t.health < 60 || houseMembers(x.w, x.t.houseId).some((m) => m.health < 50 || age(x.w, m) >= 72),
        run: (c, x) => { remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'paid_doctor', w: 22 * x.dim }); return `The specialist on Fifth Parade sent his bill to you. ${first(x.t)} found out who paid it from the nurse.`; } },
      { key: 'funeral', label: 'Pay for the funeral ($400)', hint: 'Somebody in their house died this year. The best thing a man can do for a family, and the most remembered.', cost: 400,
        show: (x) => houseMembers(x.w, x.t.houseId, false).some((m) => m.died !== undefined && x.w.day - m.died < 200),
        run: (c, x) => { const dead = houseMembers(c.w, x.t.houseId, false).find((m) => m.died !== undefined && c.w.day - m.died < 200); remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'paid_funeral', w: 30 * x.dim, victim: dead?.id }); for (const k of closeKin(c.w, x.t)) if (isAlive(k)) remember(c.w, k.id, x.pl.id, { kind: 'debt', act: 'paid_funeral', w: 14, victim: dead?.id }); return `You paid for ${dead ? nm(dead) : 'the'}'s funeral: the casket, the flowers, the cars. At the cemetery ${first(x.t)} took your hand in both of ${his(x.t)} and could not say anything.`; } },
      { key: 'christening', label: 'A gold cross for the baby ($80)', hint: 'A child was born in their house this year.', cost: 80,
        show: (x) => houseMembers(x.w, x.t.houseId).some((m) => x.w.day - m.born < YEAR),
        run: (c, x) => { remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'gold_cross', w: 12 * x.dim }); return `A gold cross on a fine chain, in a box from the jeweller on the avenue. ${first(x.t)}'s wife cried, and made the man from the jeweller's sit down and eat.`; } },
      { key: 'tribute', label: 'A tribute ($500)', hint: 'For a man above you. Not a bribe: a sign that you know your place, and intend to rise in it.', cost: 500,
        show: (x) => x.t.outfitId !== null && x.t.outfitId === x.pl.outfitId && ['boss', 'underboss', 'consigliere', 'capo'].includes(x.t.rank) && x.t.rank !== x.pl.rank,
        run: (c, x) => { x.t.wealth += 500; remember(c.w, x.t.id, x.pl.id, { kind: 'esteem', act: 'tribute', w: 12 * x.dim }); x.pl.standing = Math.min(100, x.pl.standing + 1); return `An envelope at the christening, thicker than it needed to be. ${first(x.t)} weighed it in ${his(x.t)} hand without opening it, nodded once, and put it where only a don puts things.`; } },
    ],
  },
  {
    key: 'favour', group: 'kind', hours: 2, label: 'Do them a favour', hint: 'Their family will owe yours. Debts outlive people. What you can do depends on who you know.', show: (x) => x.a >= 16 && x.t.houseId !== x.pl.houseId,
    opts: [
      { key: 'loan', label: 'Lend money, no interest ($300)', hint: 'Money when they need it, from a man who could have charged them.', cost: 300, run: (c, x) => { x.t.wealth += 300; doFavour(c, x.pl, x.t, 'small', 'lent money and asked no interest'); x.pl.wealth += 50; return `You peeled off three hundred dollars for ${first(x.t)} and told ${him(x.t)} to pay it back when ${he(x.t)} could, no hurry. ${He(x.t)} owes your house now.`; } },
      { key: 'work', label: 'Find work for someone in their family', hint: 'A job at one of your places, or one your people run.', show: (x) => !!x.o && x.w.venues.some((v) => v.owner === x.o!.id && v.hood === x.t.hood),
        run: (c, x) => { const v = c.w.venues.find((y) => y.owner === x.o!.id && y.hood === x.t.hood)!; doFavour(c, x.pl, x.t, 'small', `found work for the family at ${v.name}`); return `${first(x.t)}'s nephew starts Monday at ${v.name}. ${first(x.t)} owes your house now.`; } },
      { key: 'landlord', label: 'Straighten out their landlord', hint: 'Nerve. A landlord who raises the rent on the wrong family learns something.', stat: 'nerve', odds: (x) => clamp(0.55 + (skill(x.pl, 'nerve') - 8) * 0.04),
        run: (c, x, good) => { if (!good) { hoodHeat(c.w, x.t.hood, 4); return `The landlord's brother-in-law is a desk sergeant. You found that out in a cell, with a drunk singing.`; } doFavour(c, x.pl, x.t, 'small', 'straightened out the landlord'); x.pl.rep.menace = Math.min(100, x.pl.rep.menace + 1); return `The landlord came round in person, hat in hand, to say there had been a misunderstanding about the rent, and that his wife sent regards. ${first(x.t)} owes your house now.`; } },
      { key: 'precinct', label: 'A word at the precinct', hint: 'Somebody in their family is in trouble with the police. You know the captain, or someone who knows him.', show: (x) => x.w.seats?.some((s) => s.kind === 'captain' && s.hoods.includes(x.t.hood) && x.o && s.payroll?.[x.o.id]) ?? false,
        run: (c, x) => { doFavour(c, x.pl, x.t, 'large', 'had a word at the precinct'); x.pl.wealth += 300; return `${first(x.t)}'s boy walked out of the precinct at midnight carrying his shoelaces, and no charge, and a desk sergeant who would not meet his eye. ${first(x.t)} owes your house a great deal.`; } },
      { key: 'draft', label: 'Keep a son out of the war', hint: 'A doctor\'s letter, or a word with the draft board through the ward.', cost: 600,
        show: (x) => { const yr = x.yr; return ((yr >= 1917 && yr <= 1918) || (yr >= 1941 && yr <= 1945) || (yr >= 1950 && yr <= 1953) || (yr >= 1965 && yr <= 1972)) && houseMembers(x.w, x.t.houseId).some((m) => m.sex === 'm' && age(x.w, m) >= 18 && age(x.w, m) <= 26); },
        run: (c, x) => { grantFavour(c, x.pl, x.t, 'life', 'kept a son out of the war'); return `A doctor on the avenue found a heart murmur nobody had ever heard before, including the boy. ${first(x.t)}'s son is staying home. ${first(x.t)}'s mother lit a candle for you.`; } },
      { key: 'papers', label: 'Papers for a cousin from the old country', hint: 'A judge, a ward man, a lawyer who knows which form.', cost: 400,
        show: (x) => x.yr >= 1921 && x.yr <= 1965 && ['italian', 'irish', 'jewish', 'chinese', 'russian'].includes(x.t.heritage),
        run: (c, x) => { doFavour(c, x.pl, x.t, 'large', 'got papers for a cousin from the old country'); x.pl.wealth += 400; return `A cousin from ${x.t.heritage === 'irish' ? 'Mayo' : x.t.heritage === 'italian' ? 'a village outside Palermo' : x.t.heritage === 'jewish' ? 'Bialystok' : x.t.heritage === 'chinese' ? 'Taishan' : 'Odessa'} came off the boat with the right papers. ${first(x.t)} owes your house a great deal.`; } },
      { key: 'shylock', label: 'Pay off their shylock ($800)', hint: 'You know they owe the wrong people. Now they owe you instead, and they know that you know.', cost: 800,
        show: (x) => x.t.secrets.some((s) => s.kind === 'debt' && s.knownBy.includes(x.pl.id)),
        run: (c, x) => { x.t.secrets = x.t.secrets.filter((s) => s.kind !== 'debt'); grantFavour(c, x.pl, x.t, 'large', 'paid off a shylock'); return `You paid ${first(x.t)}'s shylock in full and told him to forget the name. ${first(x.t)} owes you instead now: less, and differently.`; } },
      { key: 'hospital', label: 'A bed for their mother at the good hospital ($200)', hint: 'Their mother is old. A private room, a good doctor.', cost: 200,
        show: (x) => { const m = P(x.w, x.t.mother); return !!m && isAlive(m) && age(x.w, m) >= 65; },
        run: (c, x) => { doFavour(c, x.pl, x.t, 'small', 'found a hospital bed for a mother'); remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'hospital_bed', w: 10 * x.dim }); return `${first(x.t)}'s mother has a private room at St. Vincent's, with a window. ${first(x.t)} owes your house now.`; } },
    ],
  },
  {
    key: 'callin', group: 'kind', hours: 1, label: 'Call in a debt', hint: (x) => x.owed.length === 1 ? `Their family owes yours: ${x.owed[0].what}. Hard to refuse; a refusal is remembered.` : `Their family owes yours ${x.owed.length} times.`,
    show: (x) => x.owed.length > 0,
    opts: [
      { key: 'money', label: 'Ask for money', hint: 'What it is worth, in cash.', run: (c, x) => callIn(c, x, 'money') },
      { key: 'ears', label: 'Ask them to keep their ears open', hint: 'What they hear on their block: who is talking to whom, who is plotting against you.', run: (c, x) => callIn(c, x, 'ears') },
      { key: 'pull_in', label: (x) => { const who = pullCandidate(x); return who ? `Put ${who.id === x.t.id ? t2(x.t, 'him', 'her') : first(who)} to work for you` : 'Put someone to work for you'; }, hint: 'A deniable: works for you off the books, with no connection anyone can see. Their family will not thank you.',
        show: (x) => !!x.o && !!pullCandidate(x), run: (c, x) => callIn(c, x, 'pull_in') },
      { key: 'hide', label: 'Ask them to hide something for you', hint: 'A gun, a ledger, a bag of money, under the floor of an honest house. Evidence the police were counting on goes missing.',
        show: (x) => (x.w.cases ?? []).some((v) => v.phase !== 'closed' && v.evidence.some((e) => e.against === x.pl.id && !e.lost && (e.kind === 'physical' || e.kind === 'financial'))),
        run: (c, x) => callIn(c, x, 'hide') },
      { key: 'introduce', label: 'Ask for an introduction', hint: 'They know somebody worth knowing: an official, a captain, a judge.',
        show: (x) => !!introTarget(x), run: (c, x) => callIn(c, x, 'introduce') },
    ],
  },
  {
    key: 'askfavour', group: 'kind', hours: 1, label: 'Ask for a favour', hint: 'Ask them to help you. If they do, you will owe them.', show: (x) => x.t.id !== x.pl.mother && x.t.id !== x.pl.spouse && (x.t.standing > x.pl.standing + 10 || x.t.wealth > x.pl.wealth * 3 + 1000),
    opts: [
      { key: 'word', label: 'Ask them to put in a word for you', hint: 'With the men above you. Standing, if they do it.', stat: 'presence', odds: (x) => clamp(0.3 + x.f.affection / 100 + x.f.respect / 200 + (has(x.t, 'generous') ? 0.15 : 0) + skill(x.pl, 'presence') * 0.015),
        run: (c, x, good) => { if (!good) { remember(c.w, x.pl.id, x.t.id, { kind: 'slight', act: 'refused_favour', w: 6 }); return `${first(x.t)} said ${he(x.t)} would see what ${he(x.t)} could do. That is what they say when the answer is no and the lunch is paid.`; } doFavour(c, x.t, x.pl, 'small', 'put in a word'); x.pl.standing = Math.min(100, x.pl.standing + 3); return `${first(x.t)} said your name at the right table. You owe ${him(x.t)}.`; } },
      { key: 'loan', label: 'Ask for a loan ($500)', hint: 'Money now, a debt that will be called.', stat: 'presence', odds: (x) => clamp(0.3 + x.f.affection / 100 + x.f.trust / 150 + (has(x.t, 'generous') ? 0.15 : 0) - (has(x.t, 'greedy') ? 0.15 : 0)),
        run: (c, x, good) => { if (!good) { remember(c.w, x.pl.id, x.t.id, { kind: 'slight', act: 'refused_loan', w: 6 }); return `${first(x.t)} said money was tight just now, wearing a new overcoat.`; } x.pl.wealth += 500; x.t.wealth -= 500; doFavour(c, x.t, x.pl, 'small', 'lent money'); x.t.wealth += 50; return `${first(x.t)} counted five hundred dollars onto the table. You owe ${him(x.t)}.`; } },
    ],
  },
  {
    key: 'reconcile', group: 'kind', hours: 2, label: 'Offer to make peace', hint: 'They may refuse. How you offer it matters.', show: (x) => hatred(x.w, x.pl.id, x.t.id) > 10 || hatred(x.w, x.t.id, x.pl.id) > 10,
    opts: [
      { key: 'priest', label: 'Send a priest with the message', hint: 'The old way. Hard to refuse a priest.', stat: 'presence', odds: (x) => peaceOdds(x, 0), run: (c, x, good) => peace(c, x, good, 'in a priest\'s study', 'The priest came back alone.') },
      { key: 'dinner', label: 'Sit down over dinner', hint: 'Face to face. Presence decides it.', stat: 'presence', odds: (x) => peaceOdds(x, (skill(x.pl, 'presence') - 10) * 0.03), run: (c, x, good) => peace(c, x, good, `over dinner at ${table(x)}`, `${first(x.t)} came to dinner, ate, and left without shaking your hand.`) },
      { key: 'blood', label: 'Pay the blood price ($1,000)', hint: 'Money for what was done. The old men respect it. The proud may be insulted.', cost: 1000, odds: (x) => peaceOdds(x, 0.25 - (has(x.t, 'proud') ? 0.15 : 0)),
        run: (c, x, good) => { if (good) { x.t.wealth += 1000; remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'blood_price', w: 20 }); } return peace(c, x, good, 'over an envelope', `${first(x.t)} sent the money back.`); } },
      { key: 'apologise', label: 'Apologise in front of people', hint: 'It costs you standing and some menace. Proud men can forgive almost anything said in public.', odds: (x) => peaceOdds(x, 0.2 + (has(x.t, 'proud') ? 0.2 : 0)),
        run: (c, x, good) => { x.pl.standing = Math.max(0, x.pl.standing - 3); x.pl.rep.menace = Math.max(0, x.pl.rep.menace - 3); remember(c.w, x.t.id, x.pl.id, { kind: 'esteem', act: 'apologised', w: 14 }); return peace(c, x, good, 'in front of half the club', `You said it in front of everyone. ${first(x.t)} heard it, and turned away.`); } },
    ],
  },
  // ================================================================ pressure
  {
    key: 'insult', group: 'hard', hours: 1, label: 'Insult them', hint: 'A wound, small or not so small. Choose the knife.', show: (x) => x.a >= 16,
    opts: [
      { key: 'mock', label: 'Make a joke at their expense at the club', hint: 'Cunning against their presence. If the room laughs, they lose face. If it doesn\'t, you do.', stat: 'cunning', odds: (x) => clamp(0.5 + (skill(x.pl, 'cunning') - skill(x.t, 'presence')) * 0.04),
        run: (c, x, good) => { if (good) { remember(c.w, x.t.id, x.pl.id, { kind: 'humiliation', act: 'mocked', w: 12, witnesses: 8 }); x.t.standing = Math.max(0, x.t.standing - 1); return `The whole table laughed. ${first(x.t)} laughed too, a second late, and went on laughing a second too long.`; } x.pl.standing = Math.max(0, x.pl.standing - 1); remember(c.w, x.t.id, x.pl.id, { kind: 'slight', act: 'mocked', w: 6 }); return `Nobody laughed. A fork scraped a plate. ${first(x.t)} looked at you with great patience, and you could hear your joke dying on the floor.`; } },
      { key: 'hand', label: 'Refuse their hand in front of people', hint: 'Simple, public, and impossible to misunderstand.', run: (c, x) => { remember(c.w, x.t.id, x.pl.id, { kind: 'humiliation', act: 'refused_hand', w: 14, witnesses: 6 }); return `${first(x.t)} held out ${his(x.t)} hand. You looked at it like a fish on a plate until ${he(x.t)} put it away.`; } },
      { key: 'spouse', label: (x) => `Say something about ${his(x.t)} ${x.t.sex === 'm' ? 'wife' : 'husband'}`, hint: 'A deep wound. Hot-blooded men answer it on the spot.', show: (x) => married(x.t, x.w),
        run: (c, x) => { remember(c.w, x.t.id, x.pl.id, { kind: 'wound', act: 'insulted_spouse', w: 22 }); const sp = P(c.w, x.t.spouse); if (sp) remember(c.w, sp.id, x.pl.id, { kind: 'wound', act: 'insulted', w: 12 }); if (has(x.t, 'hotblooded') && c.rng.chance(0.45)) { slap(c, x.t, x.pl); return `${first(x.t)} did not let you finish the sentence. You ended up on the floor of the club with the whole room watching.`; } return `${first(x.t)} went white and said nothing at all. You have seen that kind of quiet on a man before, and it did not end at the dinner table.`; } },
      { key: 'oldcountry', label: 'An insult from the old country', hint: 'In the old language, in front of the old men. Only works on your own people, and it works very well.', show: (x) => x.t.heritage === x.pl.heritage && x.pl.heritage !== 'anglo',
        run: (c, x) => { remember(c.w, x.t.id, x.pl.id, { kind: 'wound', act: 'old_country_insult', w: 20, witnesses: 5 }); x.pl.rep.honour = Math.max(-100, x.pl.rep.honour - 2); return `You said it in the old language, the word grandmothers use for a boy who steals from the poor box. The old men at the next table put down their cards.`; } },
    ],
  },
  {
    key: 'slap', group: 'hard', hours: 1, label: 'Humiliate them in public', hint: 'The room will remember. So will they.', show: (x) => x.a >= 16,
    opts: [
      { key: 'slap', label: 'Slap them in a restaurant', hint: (x) => `Nerve ${skill(x.pl, 'nerve')}. Witnesses make it heavier. If they hit back, it is you on the floor.`, stat: 'nerve', odds: (x) => clamp(0.85 - x.mine.fear * 0.004 + (skill(x.pl, 'nerve') - skill(x.t, 'nerve')) * 0.02),
        run: (c, x, good) => { if (good) { slap(c, x.pl, x.t); return `${first(x.t)} took it. The sound went through the restaurant like a dropped tray, and everybody saw ${him(x.t)} take it.`; } slap(c, x.t, x.pl); return `${first(x.t)} did not take it. It was you who ended up on the floor.`; } },
      { key: 'wait', label: 'Keep them waiting three hours at the club', hint: 'No violence. A status move: you have to stand higher than them for it to work.', show: (x) => x.pl.standing >= x.t.standing - 5,
        run: (c, x) => { remember(c.w, x.t.id, x.pl.id, { kind: 'humiliation', act: 'made_wait', w: 14, witnesses: 4 }); return `${first(x.t)} sat on a hard chair outside your table for three hours while men walked past ${him(x.t)}. Then you sent word you were busy.`; } },
      { key: 'drink', label: 'Throw a drink in their face', hint: 'Fast, public, and some men swing.', stat: 'nerve', odds: (x) => clamp(0.8 - (has(x.t, 'hotblooded') ? 0.3 : 0) + (skill(x.pl, 'nerve') - skill(x.t, 'nerve')) * 0.02),
        run: (c, x, good) => { remember(c.w, x.t.id, x.pl.id, { kind: 'humiliation', act: 'threw_drink', w: 18, witnesses: 10 }); if (!good) { slap(c, x.t, x.pl); return `${first(x.t)} wiped ${his(x.t)} face with a napkin, folded it, and hit you in the mouth.`; } return `${first(x.t)} stood there with gin running off ${his(x.t)} chin while the band kept playing.`; } },
      { key: 'dressdown', label: 'Dress them down in front of the crew', hint: 'For your own people. Fear and resentment both.', show: (x) => x.t.capo === x.pl.id || (x.pl.rank === 'boss' && x.t.outfitId === x.pl.outfitId),
        run: (c, x) => { remember(c.w, x.t.id, x.pl.id, { kind: 'humiliation', act: 'dressed_down', w: 16, witnesses: 6 }); remember(c.w, x.t.id, x.pl.id, { kind: 'dread', act: 'dressed_down', w: 10 }); if (x.o) for (const m of members(c.w, x.o).filter((y) => y.capo === x.pl.id && y.id !== x.t.id).slice(0, 6)) remember(c.w, m.id, x.pl.id, { kind: 'dread', act: 'dressed_down', w: 4 }); return `You told ${first(x.t)} what you thought of ${his(x.t)} work in front of every man in the crew. Nobody looked at ${him(x.t)} while you did it.`; } },
    ],
  },
  {
    key: 'threaten', group: 'hard', hours: 1, label: 'Threaten them', hint: 'Fear, which can be pressed on. Resentment, which grows.', show: (x) => x.a >= 16,
    opts: [
      { key: 'word', label: 'A quiet word', hint: 'Nothing anyone could repeat in court.', run: (c, x) => { threaten(c, x.pl, x.t, false); return `${first(x.t)} heard you.`; } },
      { key: 'men', label: 'Send two men to stand outside their house', hint: 'For a week. They do not do anything. They stand.', show: (x) => !!x.o && members(x.w, x.o).some((m) => m.capo === x.pl.id || (x.pl.rank === 'boss' && m.rank === 'soldier')),
        run: (c, x) => { remember(c.w, x.t.id, x.pl.id, { kind: 'dread', act: 'sent_men', w: 26 * x.dim }); remember(c.w, x.t.id, x.pl.id, { kind: 'wound', act: 'sent_men', w: 10 }); for (const k of houseMembers(c.w, x.t.houseId).filter((m) => m.tier === 'full' && m.id !== x.t.id).slice(0, 4)) remember(c.w, k.id, x.pl.id, { kind: 'dread', act: 'sent_men', w: 10 }); return `Two of your men stood across the street from ${first(x.t)}'s building for a week, in all weathers. ${His(x.t)} children stopped playing on the stoop.`; } },
      { key: 'canary', label: 'A dead canary in the mailbox', hint: 'Everybody in this city knows what it means. Civilians sometimes go to the police.', stat: 'cunning',
        run: (c, x) => { remember(c.w, x.t.id, x.pl.id, { kind: 'dread', act: 'dead_canary', w: 22 * x.dim }); x.pl.rep.menace = Math.min(100, x.pl.rep.menace + 2); if (x.t.outfitId === null && (has(x.t, 'honest') || has(x.t, 'trusting')) && c.rng.chance(0.25)) { hoodHeat(c.w, x.t.hood, 5); return `${first(x.t)} found it in the morning, and took it to the precinct in a shoebox.`; } return `${first(x.t)} found it in the morning with the milk. ${He(x.t)} buried it in the yard and did not tell ${his(x.t)} wife.`; } },
      { key: 'car', label: 'Burn their car', hint: 'Nerve. A car burning in the street at two in the morning. Heat, fear, and a long memory.', stat: 'nerve', show: (x) => x.yr >= 1915 && (x.t.wealth >= 300 || x.t.rank !== 'none'), odds: (x) => clamp(0.75 + (skill(x.pl, 'nerve') - 10) * 0.02),
        run: (c, x, good) => { remember(c.w, x.t.id, x.pl.id, { kind: 'dread', act: 'burned_car', w: 30 * x.dim }); remember(c.w, x.t.id, x.pl.id, { kind: 'wound', act: 'burned_car', w: 16 }); x.t.wealth = Math.max(0, x.t.wealth - 300); hoodHeat(c.w, x.t.hood, 8); x.pl.rep.menace = Math.min(100, x.pl.rep.menace + 3); if (!good) { hoodHeat(c.w, x.t.hood, 6); return `It went up beautifully, a column of orange you could see from the river, and a patrolman saw your face in the light of it.`; } return `At two in the morning ${first(x.t)}'s car burned in the street outside ${his(x.t)} building. ${He(x.t)} watched it from the window in ${his(x.t)} undershirt.`; } },
      { key: 'kids', label: 'Ask after their children', hint: 'A threat that names the children. It works on some. It is never forgotten.', show: (x) => x.t.children.length > 0,
        run: (c, x) => { threaten(c, x.pl, x.t, true); return `${first(x.t)} went very pale, and asked if you wanted more coffee, to have something to do with ${his(x.t)} hands.`; } },
      { key: 'business', label: 'Lean on their business', hint: 'Their shop, their stall, their truck. Money, now, and fear.', stat: 'nerve', show: (x) => x.t.outfitId === null && ['shopkeeper', 'baker', 'barber', 'grocer', 'tailor', 'butcher', 'restaurateur'].includes(x.t.role),
        run: (c, x) => { const take = Math.max(60, Math.min(Math.max(0, x.t.wealth) * 0.2, 400) | 0); x.t.wealth -= take; x.pl.wealth += take; remember(c.w, x.t.id, x.pl.id, { kind: 'dread', act: 'shakedown', w: 18 * x.dim }); remember(c.w, x.t.id, x.pl.id, { kind: 'wound', act: 'shakedown', w: 8 }); return `${first(x.t)} took $${take} out of the register and put it in your hand without counting it.`; } },
    ],
  },
  {
    key: 'squeeze', group: 'hard', hours: 2, label: 'Squeeze them', hint: 'For money, or for more than money.', show: (x) => x.a >= 18 && x.t.outfitId !== x.pl.outfitId && (x.t.outfitId === null || x.t.rank === 'associate'),
    opts: [
      { key: 'envelope', label: 'Put them on an envelope', hint: 'A cut of what they make, every week. Nerve. The street notices who squeezes too hard.', stat: 'nerve', odds: (x) => clamp(0.6 + (skill(x.pl, 'nerve') - skill(x.t, 'nerve')) * 0.03 + x.mine.fear * 0),
        run: (c, x, good) => { if (!good) { remember(c.w, x.t.id, x.pl.id, { kind: 'wound', act: 'squeezed', w: 10 }); hoodHeat(c.w, x.t.hood, 3); return `${first(x.t)} told you to go to hell, and the whole block heard ${him(x.t)} say it.`; } const take = Math.round(Math.min(800, Math.max(80, x.t.wealth * 0.25))); x.t.wealth -= take; x.pl.wealth += take; remember(c.w, x.t.id, x.pl.id, { kind: 'dread', act: 'squeezed', w: 16 * x.dim }); remember(c.w, x.t.id, x.pl.id, { kind: 'wound', act: 'squeezed', w: 10 }); (c.w.ledger ??= []).push({ day: c.w.day, line: `squeezed ${nm(x.t)}`, amount: take }); return `$${take}, and the same again next month. ${first(x.t)} did not argue. ${His(x.t)} wife did, after you left, and the neighbours got every word.`; } },
      { key: 'vig', label: 'Lend to them at the vig ($500)', hint: 'Six for five, by Friday. A debtor is an asset: a recruit, a witness who will not testify, a source.', cost: 500,
        run: (c, x) => { x.t.wealth += 500; addSecret(c.w, x.t, { kind: 'debt', about: x.pl.id, severity: 2 }).knownBy.push(x.pl.id); grantFavour(c, x.pl, x.t, 'large', 'borrowed at the vig'); remember(c.w, x.t.id, x.pl.id, { kind: 'dread', act: 'lent_vig', w: 10 }); return `${first(x.t)} took the five hundred, and the arithmetic that comes with it: six for five, every Friday, forever. ${He(x.t)} will be paying for a long time, one way or another.`; } },
      { key: 'pull_in', label: 'Lean on them until they work for you', hint: 'Fear, not debt. A deniable who hates you is still a deniable, for a while.', show: (x) => !!x.o && eligibleCutout(x.w, x.t), block: (x) => x.f.fear >= 30 || skill(x.pl, 'nerve') >= 12 ? undefined : 'They are not afraid enough of you (fear 30, or your nerve 12).',
        run: (c, x) => pullHook(c, x.pl, x.t, 'fear') },
    ],
  },
  {
    key: 'blackmail', group: 'hard', hours: 1, label: 'Use what you know', hint: (x) => { const s = knownSecret(x); return s ? `You know their secret. It is worth something, once.` : ''; }, show: (x) => !!knownSecret(x),
    opts: [
      { key: 'money', label: 'For money', hint: 'A quarter of what they have, in an envelope. They will hate you for it.', odds: (x) => clamp(0.75 - (has(x.t, 'proud') ? 0.15 : 0) - (has(x.t, 'hotblooded') ? 0.1 : 0) + (skill(x.pl, 'nerve') - 10) * 0.02),
        run: (c, x, good) => blackmail(c, x, good, 'money') },
      { key: 'favour', label: 'For a favour, when you ask for it', hint: 'Their family owes yours a great deal now, and they know why.', odds: (x) => clamp(0.8 - (has(x.t, 'proud') ? 0.15 : 0)),
        run: (c, x, good) => blackmail(c, x, good, 'favour') },
      { key: 'service', label: (x) => x.t.outfitId !== null && x.t.outfitId !== x.pl.outfitId ? 'Make them your man inside their outfit' : 'Put them to work for you', hint: (x) => x.t.outfitId !== null && x.t.outfitId !== x.pl.outfitId ? 'They tell you what their people are planning. If their boss finds out, they die.' : 'A deniable, held by what you know.',
        show: (x) => !!x.o && ((x.t.outfitId !== null && x.t.outfitId !== x.pl.outfitId && x.t.rank !== 'boss') || eligibleCutout(x.w, x.t)), odds: (x) => clamp(0.6 + (skill(x.pl, 'cunning') - 10) * 0.03 - (has(x.t, 'oldschool') ? 0.15 : 0)),
        run: (c, x, good) => blackmail(c, x, good, 'service') },
    ],
  },
  {
    key: 'standup', group: 'hard', hours: 2, label: 'Stand up for them', hint: (x) => { const e = enemyOf(x); return e ? `${nm(e)} has it in for ${first(x.t)}. Go and see ${him(e)} about it.` : ''; },
    show: (x) => x.a >= 14 && !!enemyOf(x) && x.f.affection > -10,
    opts: [
      { key: 'word', label: (x) => `Have a word with ${first(enemyOf(x)!)}`, hint: 'Presence. You make it your business. Respect from the one you stood for, if it works.', stat: 'presence', odds: (x) => clamp(0.45 + (skill(x.pl, 'presence') - skill(enemyOf(x)!, 'presence')) * 0.04 + (x.pl.standing - enemyOf(x)!.standing) / 100),
        run: (c, x, good) => { const e = enemyOf(x)!; if (good) { remember(c.w, x.t.id, x.pl.id, { kind: 'esteem', act: 'stood_up_for', w: 16 * x.dim }); remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'stood_up_for', w: 8 * x.dim }); remember(c.w, e.id, x.pl.id, { kind: 'dread', act: 'threatened', w: 10 }); return `You told ${nm(e)} that ${first(x.t)} was your business now. ${He(e)} heard it. ${first(x.t)} heard about it by suppertime, with garlic.`; } remember(c.w, e.id, x.pl.id, { kind: 'slight', act: 'threatened', w: 8 }); return `${nm(e)} listened to you, smiled with every tooth, and said ${he(e)} would bear it in mind. Nothing changed. Nothing ever changes when a man smiles that wide.`; } },
      { key: 'fists', label: (x) => `Put ${first(enemyOf(x)!)} on the ground`, hint: 'Nerve. In front of people. Your brother will not forget who stood up for him.', stat: 'nerve', odds: (x) => clamp(0.5 + (skill(x.pl, 'nerve') - skill(enemyOf(x)!, 'nerve')) * 0.04),
        run: (c, x, good) => { const e = enemyOf(x)!; if (good) { beating(c, x.pl, e); remember(c.w, x.t.id, x.pl.id, { kind: 'esteem', act: 'stood_up_for', w: 22 * x.dim }); remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'stood_up_for', w: 10 * x.dim }); return `You found ${nm(e)} outside a bar on the avenue and settled it there, in front of ${his(e)} friends. ${first(x.t)} will not forget who stood up for ${him(x.t)}.`; } beating(c, e, x.pl); remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'stood_up_for', w: 8 * x.dim }); return `${nm(e)} was ready for you, and so were ${his(e)} brothers. You came home bloody, with a lip like a plum. ${first(x.t)} came to see you, with soup, which is something.`; } },
    ],
  },
  // ================================================================ schemes
  {
    key: 'dig', group: 'scheme', hours: 2, label: 'Find out what they hide', hint: (x) => `Everyone has something. Cunning ${skill(x.pl, 'cunning')}.`, show: (x) => x.a >= 16,
    opts: [
      { key: 'ask', label: 'Ask around', hint: 'Barbers, bartenders, their old friends.', stat: 'cunning', run: (c, x) => digRun(c, x, 1) },
      { key: 'tail', label: 'Have them followed for a week ($100)', hint: 'A man with a newspaper and a lot of patience. Better odds.', cost: 100, hours: 1, run: (c, x) => digRun(c, x, 2) },
      { key: 'buy', label: 'Pay the doorman, the barber and the maid ($250)', hint: 'Money opens mouths. The best odds.', cost: 250, hours: 1, run: (c, x) => digRun(c, x, 3) },
      { key: 'file', label: 'Pull their file from the precinct', hint: 'If you own a captain, the police already know things.', show: (x) => !!x.o && (x.w.seats ?? []).some((s) => (s.kind === 'captain' || s.kind === 'detectives') && s.payroll?.[x.o!.id]), run: (c, x) => digRun(c, x, 4) },
    ],
  },
  {
    key: 'plot_beating', group: 'scheme', hours: 2, label: 'Have them beaten', hint: 'Who does it changes everything: who is seen, who is blamed, who is caught.', show: (x) => x.a >= 16,
    block: (x) => x.busy ? busyWord(x) : undefined,
    opts: [
      { key: 'crew', label: 'Find somebody to do it with you', hint: 'It takes weeks. Every man you ask is a man who knows.', run: (c, x) => { startScheme(c, 'beating', x.pl, x.t, 'your order', { noRecruit: true }); return `You are finding out where ${he(x.t)} drinks, and which way ${he(x.t)} walks home. It would go quicker with somebody else.`; } },
      { key: 'self', label: 'Do it yourself, tonight', hint: (x) => `Nerve ${skill(x.pl, 'nerve')} against theirs. Immediate, personal, and everybody will know it was you.`, stat: 'nerve', odds: (x) => clamp(0.5 + (skill(x.pl, 'nerve') - skill(x.t, 'nerve')) * 0.04 + (has(x.pl, 'robust') ? 0.08 : 0)),
        run: (c, x, good) => { if (good) { beating(c, x.pl, x.t); x.pl.rep.menace = Math.min(100, x.pl.rep.menace + 2); return `You waited for ${first(x.t)} outside ${his(x.t)} building. It did not take long.`; } beating(c, x.t, x.pl); return `${first(x.t)} saw you coming, and had a pipe. You came home with a broken nose and a story you will not be telling.`; } },
      { key: 'deniable', label: (x) => { const d = freeDeniable(x); return d ? `Send ${first(d)}, a deniable` : 'Send a deniable'; }, hint: 'Someone with no connection to you. If they are caught, they know who sent them.', show: (x) => !!freeDeniable(x),
        run: (c, x) => proxyHook(c, x.pl, x.t, 'beat') },
    ],
  },
  {
    key: 'plot_murder', group: 'scheme', hours: 3, label: 'Have them killed', hint: 'Their family will want blood. The only question is whose.', show: (x) => x.a >= 16,
    block: (x) => x.busy ? busyWord(x) : undefined,
    opts: [
      { key: 'crew', label: 'Find who will do it with you', hint: 'It takes months. You go round and ask, and every man you ask is a man who knows.', run: (c, x) => { startScheme(c, 'murder', x.pl, x.t, 'your order', { noRecruit: true }); return `You have said it, if only to yourself. ${nm(x.t)}. Now it wants people: somebody with the nerve, and somebody ${he(x.t)} lets in at the door. Who you ask is up to you, and so is who you do not ask.`; } },
      { key: 'lure', label: 'Invite them to dinner', hint: 'They come because they trust you. Better odds; the worst kind of name if it is ever known.', show: (x) => x.f.trust >= 10,
        run: (c, x) => { const s = startScheme(c, 'murder', x.pl, x.t, 'your order', { noRecruit: true }); s.how = 'lure'; s.progress = 35; return `You sent word to ${first(x.t)}: dinner, just the two of you, to talk about old times. ${He(x.t)} said yes.`; } },
      { key: 'deniable', label: (x) => { const d = freeDeniable(x); return d ? `Send ${first(d)}, a deniable` : 'Send a deniable'; }, hint: 'Nobody connects them to you, unless they are caught. Then everybody does.', show: (x) => !!freeDeniable(x),
        run: (c, x) => proxyHook(c, x.pl, x.t, 'kill') },
      { key: 'self', label: 'Do it yourself', hint: 'Nobody else knows. Nobody else can talk.', run: (c, x) => { startScheme(c, 'murder', x.pl, x.t, 'your order', { noRecruit: true }); return 'You will do it yourself. You have started learning where they go.'; } },
    ],
  },
  {
    key: 'plot_ruin', group: 'scheme', hours: 2, label: 'Ruin them', hint: 'Take away their name, their freedom or their living.', show: (x) => x.a >= 16,
    block: (x) => x.busy ? busyWord(x) : undefined,
    opts: [
      { key: 'secret', label: 'Let the street know what they hide', hint: 'Their secret, everywhere at once.', show: (x) => !!knownSecret(x), run: (c, x) => { startScheme(c, 'ruin', x.pl, x.t, 'your order', { noRecruit: true }); return 'You have begun to let it be known.'; } },
      { key: 'smear', label: 'Spread a lie about them', hint: (x) => `No secret needed. Cunning ${skill(x.pl, 'cunning')}; if it is traced back to you, it is your name that suffers.`, run: (c, x) => { startScheme(c, 'smear', x.pl, x.t, 'your order', { noRecruit: true }); return `You told a barber something in confidence, and then watched him reach for the scissors with a happy face. By Friday it will be all over ${x.w.hoods[x.t.hood]?.name ?? 'the neighbourhood'}.`; } },
      { key: 'frame', label: 'Frame them for the police', hint: 'A gun in their car, a call to the right detective. Cunning, or a captain who owes you.', show: (x) => x.t.outfitId !== null || x.t.wealth > 500,
        block: (x) => skill(x.pl, 'cunning') >= 10 || (!!x.o && (x.w.seats ?? []).some((s) => s.kind === 'captain' && s.payroll?.[x.o!.id])) ? undefined : 'Needs cunning 10, or a captain on the payroll.',
        run: (c, x) => { startScheme(c, 'frame', x.pl, x.t, 'your order', { noRecruit: true }); return 'You have a gun nobody can trace, and the name of a detective who likes an easy arrest.'; } },
      { key: 'torch', label: 'Burn their business', hint: 'The place they run. Gone in a night.', show: (x) => x.w.venues.some((v) => v.manager === x.t.id),
        run: (c, x) => { startScheme(c, 'torch', x.pl, x.t, 'your order', { noRecruit: true }); return 'A man who knows about fires has been sent for.'; } },
    ],
  },
  {
    key: 'plot_rig', group: 'scheme', hours: 2, label: 'Get them in over their head', hint: 'A debtor is an asset. Gamblers and drinkers go under fastest.', show: (x) => x.a >= 18,
    block: (x) => x.busy ? busyWord(x) : undefined,
    opts: [
      { key: 'cards', label: 'A rigged card game', hint: (x) => `A mechanic deals, they lose, you lend them the money to keep playing. ${has(x.t, 'gambler') || has(x.t, 'drinker') ? 'They will sit down.' : 'They may not sit down.'}`, stat: 'cunning',
        run: (c, x) => { const s = startScheme(c, 'rig', x.pl, x.t, 'your order', { noRecruit: true }); s.how = 'cards'; return `There is a game on Thursday, and ${first(x.t)} has been invited.`; } },
      { key: 'horses', label: 'A sure thing at the track', hint: 'A tip that goes wrong, a loan to cover it, another tip.', stat: 'acumen',
        run: (c, x) => { const s = startScheme(c, 'rig', x.pl, x.t, 'your order', { noRecruit: true }); s.how = 'horses'; return `${first(x.t)} is going to hear about a horse.`; } },
    ],
  },
  {
    key: 'plot_turn', group: 'scheme', hours: 2, label: 'Turn them', hint: 'Make them yours inside their own outfit. They tell you what is coming. If they are found out, they die.',
    show: (x) => !!x.o && x.t.outfitId !== null && x.t.outfitId !== x.pl.outfitId && x.t.rank !== 'boss' && !x.t.turned && x.a >= 18,
    block: (x) => x.busy ? busyWord(x) : undefined,
    opts: [
      { key: 'grievance', label: 'Through their grievance', hint: 'They hate someone above them. Give it somewhere to go.', show: (x) => grievanceUp(x) > 20, run: (c, x) => { const s = startScheme(c, 'turn', x.pl, x.t, 'your order', { noRecruit: true }); s.how = 'grievance'; return `You let ${first(x.t)} know, through a friend of a friend, that some people understand how ${he(x.t)} has been treated.`; } },
      { key: 'money', label: 'With money ($1,500)', hint: 'Greedy men are cheap. Others are expensive, or not for sale.', cost: 1500, run: (c, x) => { const s = startScheme(c, 'turn', x.pl, x.t, 'your order', { noRecruit: true }); s.how = 'money'; return `An envelope is on its way to ${first(x.t)}, by a careful route.`; } },
      { key: 'secret', label: 'With what you know', hint: 'They do it because the alternative is worse.', show: (x) => !!knownSecret(x), run: (c, x) => { const s = startScheme(c, 'turn', x.pl, x.t, 'your order', { noRecruit: true }); s.how = 'secret'; return `You have asked for a quiet word with ${first(x.t)}, about something ${he(x.t)} would rather nobody knew.`; } },
    ],
  },
  {
    key: 'seduce', group: 'scheme', hours: 3, label: 'Seduce them', hint: 'A secret, and a betrayal, if anyone finds out.', show: (x) => x.t.sex !== x.pl.sex && x.a >= 18 && x.t.spouse !== x.pl.id && (x.t.spouse !== undefined || x.pl.spouse !== undefined),
    block: (x) => x.busy ? busyWord(x) : undefined,
    opts: [
      { key: 'charm', label: 'Charm', hint: (x) => `Presence ${skill(x.pl, 'presence')}. It begins with a look across a room.`, run: (c, x) => { startScheme(c, 'seduce', x.pl, x.t, 'desire', { noRecruit: true }); return 'It begins with a look across a room.'; } },
      { key: 'gifts', label: 'Gifts ($300)', hint: 'Flowers, a bracelet, a dinner somewhere nobody knows you.', cost: 300, run: (c, x) => { const s = startScheme(c, 'seduce', x.pl, x.t, 'desire', { noRecruit: true }); s.progress = 25; return 'Flowers with no card, and then a bracelet with one.'; } },
    ],
  },
];

// ---------------------------------------------------------------- the longer approaches

function drinking(c: Ctx, x: AX, good: boolean): string {
  const { w, rng } = c;
  evening(c, x, 'drinks', 'presence', 'drank_together', w.hoods[x.pl.hood] ? `a bar in ${w.hoods[x.pl.hood].name}` : 'a bar', good);
  const parts = [good ? `You and ${first(x.t)} closed ${rng.pick(['the Anchor', 'the Brass Rail', 'the Gaslight', 'the Old Tom'])} and then found somewhere else that was open.` : `You drank with ${first(x.t)} until the talk ran out, which was early.`];
  const s = unknownSecret(x);
  if (s && rng.chance(0.12 + skill(x.pl, 'cunning') * 0.015 + (has(x.t, 'drinker') ? 0.18 : 0))) { s.knownBy.push(x.pl.id); parts.push(`After the fourth glass ${he(x.t)} told you something ${he(x.t)} will not remember telling you: ${secretWords(w, x.t, s.kind, s.about)}.`); }
  const mine = x.pl.secrets.find((q) => !q.knownBy.includes(x.t.id));
  if (mine && rng.chance(0.04 + (10 - skill(x.pl, 'discretion')) * 0.012 + (has(x.pl, 'drinker') ? 0.1 : 0))) { mine.knownBy.push(x.t.id); parts.push('You said more than you meant to. You are not sure how much.'); }
  if (rng.chance(0.14 + (has(x.t, 'hotblooded') || has(x.pl, 'hotblooded') ? 0.12 : 0))) {
    raise(c, 'moment', { kind: 'brawl', t: x.t.id, place: rng.pick(['the Anchor', 'the Brass Rail', 'the Gaslight', 'the Old Tom']) });
    parts.push('And then, past midnight, somebody said something.');
  }
  return parts.join(' ');
}

function cabaretNight(c: Ctx, x: AX, good: boolean): string {
  const { w, rng } = c;
  const place = cabaret(x.yr).split(',')[0];
  const v = evening(c, x, 'cabaret', 'presence', 'night_out', place, good);
  const parts = [good ? `A table near the stage at ${place}, champagne nobody ordered, and the second show. ${first(x.t)} ${v > 1.4 ? 'knew half the chorus by name before midnight' : 'had a fine time'}.` : `${first(x.t)} sat through the show with a long face, ordered one ginger ale, and went home after the first set to ${his(x.t)} mother.`];
  if (married(x.t, w) && (has(x.t, 'philanderer') || rng.chance(0.12)) && !x.t.secrets.some((s) => s.kind === 'vice' && s.knownBy.includes(x.pl.id))) { raise(c, 'moment', { kind: 'dancer', t: x.t.id }); parts.push(`At closing time ${first(x.t)} was putting on ${his(x.t)} coat, and not to go home.`); }
  if (married(x.pl, w) && (has(x.pl, 'philanderer') || rng.chance(0.06)) && !x.pl.secrets.some((s) => s.kind === 'vice')) { const sec = addSecret(w, x.pl, { kind: 'vice', severity: 2 }); sec.knownBy.push(x.t.id); parts.push(`You did not go home alone either, and ${first(x.t)} noticed, and will bring it up at a christening in ten years.`); }
  return parts.join(' ');
}

function cards(c: Ctx, x: AX, good: boolean): string {
  const { w, rng } = c;
  const stake = rng.int(100, 350);
  if (rng.chance(0.16)) {
    const house = w.venues.find((v) => v.hood === x.pl.hood && v.owner !== undefined && v.owner !== x.pl.outfitId);
    raise(c, 'moment', { kind: 'dealer', t: x.t.id, house: house ? w.outfits[house.owner!]?.name ?? 'somebody' : 'nobody you know', oid: house?.owner ?? -1 });
    return `Seven-card stud in the room over the social club. Somewhere after two in the morning you started watching the dealer instead of the cards.`;
  }
  if (good) {
    x.pl.wealth += stake; x.t.wealth = Math.max(0, x.t.wealth - stake);
    remember(w, x.t.id, x.pl.id, { kind: 'esteem', act: 'won_at_cards', w: (has(x.t, 'gambler') ? 9 : 6) * x.dim });
    if (has(x.t, 'greedy') || has(x.t, 'proud')) remember(w, x.t.id, x.pl.id, { kind: 'slight', act: 'won_at_cards', w: 4 });
    else remember(w, x.t.id, x.pl.id, { kind: 'bond', act: 'won_at_cards', w: 3 * x.dim });
    return `Seven-card stud in the room over the social club until four in the morning. You took $${stake} off ${first(x.t)} and ${he(x.t)} shook your hand at the end of it.`;
  }
  x.pl.wealth -= stake; x.t.wealth += stake;
  remember(w, x.t.id, x.pl.id, { kind: 'bond', act: 'lost_at_cards', w: (has(x.t, 'gambler') ? 9 : 6) * x.dim });
  return `${first(x.t)} took $${stake} off you at stud and bought everybody eggs with it. ${He(x.t)} liked you better for it, which tells you something about ${him(x.t)} and your pocketbook.`;
}

function ruckus(c: Ctx, x: AX, good: boolean): string {
  const { w, rng } = c;
  const v = taste(x, 'ruckus');
  const parts: string[] = [];
  if (good && v >= 1) {
    remember(w, x.t.id, x.pl.id, { kind: 'bond', act: 'raised_hell', w: 12 * v * x.dim, place: `in ${w.hoods[x.pl.hood]?.name ?? 'the city'}` });
    remember(w, x.t.id, x.pl.id, { kind: 'esteem', act: 'raised_hell', w: 6 * x.dim });
    remember(w, x.pl.id, x.t.id, { kind: 'bond', act: 'raised_hell', w: 8 });
    x.pl.rep.menace = Math.min(100, x.pl.rep.menace + 2);
    parts.push(rng.pick([
      `You and ${first(x.t)} drank your way down the avenue and ended the night standing on the bar at the Anchor, singing, while the bartender threatened you with a mop. Then a sailor took exception, and then the whole bar did.`,
      `It started with a bet about who could lift the piano, and ended with the piano in the street, and a priest's nephew playing it. ${first(x.t)} laughed until ${he(x.t)} cried.`,
      `Three bars, one wedding you were not invited to, and a fight with half a ship's crew on the corner of the avenue. You won. ${first(x.t)} has a black eye ${he(x.t)} is proud of.`,
    ]));
    w.metrics.evenings++;
  } else {
    remember(w, x.t.id, x.pl.id, { kind: 'slight', act: 'raised_hell', w: 5 });
    parts.push(`It was not ${first(x.t)}'s kind of night. ${He(x.t)} left when the first chair went, shaking ${his(x.t)} head and muttering about ${his(x.t)} mother's opinion of you.`);
  }
  hoodHeat(w, x.pl.hood, 6);
  if (rng.chance(0.14 + (w.hoodState[x.pl.hood]?.heat ?? 0) / 300)) {
    raise(c, 'moment', { kind: 'cells', t: x.t.id });
    parts.push('Then somebody outside blew a whistle.');
  }
  if (rng.chance(0.2)) { x.pl.wealth -= 80; parts.push('You paid for the damage. Some of it.'); }
  return parts.join(' ');
}

function callIn(c: Ctx, x: AX, what: 'money' | 'ears' | 'pull_in' | 'hide' | 'introduce'): string {
  const { w, rng } = c;
  const f = x.owed.sort((a, b) => (a.size === 'small' ? 0 : 1) - (b.size === 'small' ? 0 : 1))[0];
  const cost = what === 'money' ? 15 : what === 'pull_in' ? 30 : what === 'hide' ? 25 : 10;
  const yes = decideCallIn(c, f, x.t, x.pl, cost);
  settleFavour(c, f, yes, x.t, x.pl);
  if (!yes) return `${first(x.t)} refused. It has been written down, in the only book that matters, and the ink does not fade.`;
  switch (what) {
    case 'money': { const amt = f.size === 'small' ? 200 : f.size === 'large' ? 1000 : 3000; x.pl.wealth += amt; x.pl.standing = Math.min(100, x.pl.standing + 2); return `${first(x.t)} paid what ${his(x.t)} family owed, $${amt}, in full, and did not meet your eye.`; }
    case 'ears': {
      const plot = w.schemes.find((s) => !s.done && s.target === x.pl.id && s.owner !== x.pl.id);
      if (plot && rng.chance(0.6)) { const o = P(w, plot.owner); if (o) remember(w, x.pl.id, o.id, { kind: 'wound', act: 'plotted_murder', w: 20 }); return `${first(x.t)} came back in a week. ${o ? `${nm(o)} has been asking questions about you: where you eat, when you go home.` : 'Somebody has been asking questions about you.'}`; }
      const near = Object.values(w.people).find((p) => isAlive(p) && p.hood === x.t.hood && p.tier === 'full' && p.id !== x.pl.id && p.secrets.some((s) => !s.knownBy.includes(x.pl.id) && s.kind !== 'informant'));
      if (near) { const s = near.secrets.find((q) => !q.knownBy.includes(x.pl.id) && q.kind !== 'informant')!; s.knownBy.push(x.pl.id); return `${first(x.t)} came back in a week with something: ${secretWords(w, near, s.kind, s.about)}.`; }
      return `${first(x.t)} kept ${his(x.t)} ears open for a month, sat on the stoop till all hours, and heard nothing but the radiators. The block is quiet, for now.`;
    }
    case 'pull_in': { const who = pullCandidate(x); return who ? pullHook(c, x.pl, who, 'debt', x.t) : 'There was nobody in the family to send.'; }
    case 'hide': {
      for (const v of w.cases ?? []) { if (v.phase === 'closed') continue; const e = v.evidence.find((q) => q.against === x.pl.id && !q.lost && (q.kind === 'physical' || q.kind === 'financial')); if (e) { e.lost = true; return `It went under the floor of ${first(x.t)}'s kitchen, behind the stove. When the detectives came with their warrant, there was nothing where it was supposed to be.`; } }
      return 'There was nothing left to hide.';
    }
    case 'introduce': { const h = introTarget(x); if (!h) return 'They know nobody worth knowing after all.'; remember(w, h.id, x.pl.id, { kind: 'bond', act: 'introduced', w: 12 }); remember(w, h.id, x.pl.id, { kind: 'esteem', act: 'introduced', w: 6 }); return `${first(x.t)} brought you to a christening where ${nm(h)} was a guest, and said you were a friend of the family. ${nm(h)} shook your hand and remembered your name.`; }
  }
}

function peaceOdds(x: AX, plus: number): number {
  const back = hatred(x.w, x.t.id, x.pl.id);
  return clamp((back < 45 ? 0.75 : back < 80 && (has(x.t, 'forgiving') || has(x.t, 'merciful')) ? 0.6 : 0.15) + plus + skill(x.pl, 'presence') * 0.008 - (x.t.vendetta?.target === x.pl.id ? 0.5 : 0));
}
function peace(c: Ctx, x: AX, good: boolean, where: string, no: string): string {
  if (good && !(x.t.vendetta?.target === x.pl.id && has(x.t, 'vindictive'))) { reconcile(c, x.pl, x.t, where); return `${first(x.t)} came. You shook hands ${where}.`; }
  remember(c.w, x.pl.id, x.t.id, { kind: 'slight', act: 'refused_favour', w: 8 });
  return no;
}

function blackmail(c: Ctx, x: AX, good: boolean, what: 'money' | 'favour' | 'service'): string {
  const { w } = c;
  const s = knownSecret(x)!;
  if (!good) {
    remember(w, x.t.id, x.pl.id, { kind: 'wound', act: 'blackmailed', w: 26 });
    if (has(x.t, 'hotblooded') && c.rng.chance(0.4)) { slap(c, x.t, x.pl); return `${first(x.t)} hit you before you finished the sentence, and told you what you could do with your worst.`; }
    return `${first(x.t)} told you to do your worst, and meant it. The secret is still yours, for what it is worth now.`;
  }
  remember(w, x.t.id, x.pl.id, { kind: 'dread', act: 'blackmailed', w: 22 });
  remember(w, x.t.id, x.pl.id, { kind: 'wound', act: 'blackmailed', w: 18 });
  if (what === 'money') { const amt = Math.round(Math.min(5000, Math.max(150, x.t.wealth * 0.25))); x.t.wealth -= amt; x.pl.wealth += amt; (w.ledger ??= []).push({ day: w.day, line: `${nm(x.t)}, for silence`, amount: amt }); return `$${amt} in an envelope, left where you said. ${first(x.t)} will hate you for the rest of ${his(x.t)} life, quietly, over soup.`; }
  if (what === 'favour') { grantFavour(c, x.pl, x.t, 'large', 'paid for silence'); return `${first(x.t)} understood. ${His(x.t)} family owes yours now, and ${he(x.t)} knows exactly why.`; }
  if (x.t.outfitId !== null && x.t.outfitId !== x.pl.outfitId) { x.t.turned = { by: x.pl.id, outfit: x.pl.outfitId, since: w.day }; w.metrics.turned++; s.knownBy = s.knownBy.filter((id) => id === x.pl.id); return `${first(x.t)} works for you now, inside ${w.outfits[x.t.outfitId]?.name ?? 'his outfit'}. You will hear what they are planning before they do it. If ${he(x.t)} is found out, ${he(x.t)} is dead.`; }
  return pullHook(c, x.pl, x.t, 'blackmail');
}

function digRun(c: Ctx, x: AX, tries: number): string {
  const { w } = c;
  let found = false;
  for (let i = 0; i < tries; i++) found = dig(c, x.pl, x.t) || found;
  if (tries >= 4) for (const s of x.t.secrets) if ((s.kind === 'record' || s.kind === 'debt' || s.kind === 'vice') && !s.knownBy.includes(x.pl.id)) { s.knownBy.push(x.pl.id); found = true; }
  const s = x.t.secrets.find((q) => q.knownBy.includes(x.pl.id));
  return found && s ? `You learned something: ${secretWords(w, x.t, s.kind, s.about)}.` : x.t.secrets.length ? 'Nothing yet. There is something; you can feel it.' : 'Nothing. Either there is nothing, or it is buried deep.';
}

// ---------------------------------------------------------------- who, for the approaches

/** Someone who has it in for the target: the rival you could stand up to. */
export function enemyOf(x: AX): Person | undefined {
  const idx = x.w.idx;
  if (!idx) return undefined;
  let best: Person | undefined, bh = 25;
  const by = idx.relsBy;
  for (const [a, set] of by) {
    if (!set.has(x.t.id) || a === x.pl.id) continue;
    const p = x.w.people[a];
    if (!isAlive(p) || p.tier !== 'full' || isInside(x.w, p)) continue;
    const h = hatred(x.w, a, x.t.id);
    if (h > bh) { bh = h; best = p; }
  }
  return best;
}
export const ambitionWords = (p: Person) => (p.ambition as { kind?: string })?.kind ? String((p.ambition as { kind: string }).kind).replace(/_/g, ' ') : 'to be left alone';
export const fearWords = (p: Person) => ({ prison: 'prison', poverty: 'being poor again', bullet: 'a bullet in a parked car', disgrace: 'disgrace', god: 'God', children: 'something happening to the children' } as Record<string, string>)[p.fear] ?? 'nothing he will name';
function grievanceUp(x: AX): number {
  const o = x.t.outfitId !== null ? x.w.outfits[x.t.outfitId] : undefined;
  if (!o) return 0;
  return Math.max(hatred(x.w, x.t.id, o.boss ?? -1), x.t.capo !== undefined ? hatred(x.w, x.t.id, x.t.capo) : 0);
}
function introTarget(x: AX): Person | undefined {
  for (const s of x.w.seats ?? []) {
    const h = P(x.w, s.holder);
    if (!h || !isAlive(h) || h.id === x.pl.id) continue;
    if (h.houseId === x.t.houseId || feel(x.w, h.id, x.t.id).affection >= 15) return h;
  }
  return undefined;
}

// the deniables live in their own module; these are bound at startup
export const denHooks: {
  eligible?: (w: World, p: Person) => boolean;
  pull?: (c: Ctx, by: Person, x: Person, hold: 'debt' | 'fear' | 'blackmail', via?: Person) => string;
  free?: (w: World, by: Person) => Person | undefined;
  proxy?: (c: Ctx, by: Person, target: Person, kind: 'beat' | 'kill') => string;
  secret?: (w: World, owner: Person, kind: string, about?: number) => string;
  jobWith?: (c: Ctx, other: Person) => string;
} = {};
const eligibleCutout = (w: World, p: Person) => denHooks.eligible?.(w, p) ?? false;
const pullHook = (c: Ctx, by: Person, x: Person, hold: 'debt' | 'fear' | 'blackmail', via?: Person) => denHooks.pull?.(c, by, x, hold, via) ?? '';
const freeDeniable = (x: AX) => denHooks.free?.(x.w, x.pl);
const proxyHook = (c: Ctx, by: Person, t: Person, kind: 'beat' | 'kill') => denHooks.proxy?.(c, by, t, kind) ?? '';
export const secretWords = (w: World, owner: Person, kind: string, about?: number) => denHooks.secret?.(w, owner, kind, about) ?? 'something';
/** Someone in the target's family who could be pulled into the work: the target, or a son or daughter. */
function pullCandidate(x: AX): Person | undefined {
  const fam = [x.t, ...x.t.children.map((id) => x.w.people[id]), ...siblings(x.w, x.t)].filter((p): p is Person => !!p && eligibleCutout(x.w, p) && p.houseId !== x.pl.houseId);
  return fam.sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0];
}

// ---------------------------------------------------------------- building and running

/** How many times the player has done this with this person in the last month. */
export function recentCount(w: World, tid: number, verb: string): number {
  const r = (w.player as { recent?: Record<string, number[]> }).recent?.[`${tid}:${verb}`];
  return r ? r.filter((d) => w.day - d < 30).length : 0;
}
function noteRecent(w: World, tid: number, verb: string) {
  const pl = w.player as { recent?: Record<string, number[]> };
  const k = `${tid}:${verb}`;
  const r = ((pl.recent ??= {})[k] ??= []);
  r.push(w.day);
  pl.recent[k] = r.filter((d) => w.day - d < 30);
  if (Object.keys(pl.recent).length > 400) for (const key of Object.keys(pl.recent)) if (!pl.recent[key].some((d) => w.day - d < 30)) delete pl.recent[key];
}

/** Why a second scheme cannot be started: names the one that is running, and says where it can be seen. */
function busyWord(x: AX): string {
  const s = activeScheme(x.w, x.pl.id);
  return s ? `You already have a scheme going: ${describeScheme(x.w, s)}. It is on The Threads page, where you can see how far it has come or call it off.` : 'You are already running a scheme.';
}

export function axFor(w: World, pl: Person, t: Person, verb = ''): AX {
  const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  const n = verb ? recentCount(w, t.id, verb) : 0;
  return {
    w, pl, t, a: age(w, t), yr: yearOf(w.day), o, f: feel(w, t.id, pl.id), mine: feel(w, pl.id, t.id), owed: owedBy(w, pl.houseId, t.houseId),
    busy: !!activeScheme(w, pl.id), dim: Math.pow(0.6, n), kin: t.houseId === pl.houseId || closeKin(w, pl).some((k) => k.id === t.id),
  };
}

const oddsWord = (p: number) => p >= 0.8 ? 'near certain' : p >= 0.62 ? 'good odds' : p >= 0.45 ? 'even odds' : p >= 0.3 ? 'long odds' : 'a long shot';

/** The verbs, each with its approaches, for a dossier. `discount` is the hour saved with people who make time. */
export function approachActions(w: World, pl: Person, t: Person, hours: number, discount: number): ActionView[] {
  const out: ActionView[] = [];
  for (const v of VERBS) {
    const x = axFor(w, pl, t, v.key);
    if (!v.show(x)) continue;
    const blocked = v.block?.(x);
    const opts: ActionOpt[] = [];
    for (const a of v.opts) {
      if (a.show && !a.show(x)) continue;
      const cost = typeof a.cost === 'function' ? a.cost(x) : a.cost ?? 0;
      const need = Math.max(1, (a.hours ?? v.hours) - discount);
      const why = blocked ?? a.block?.(x) ?? (cost > pl.wealth ? `You cannot spare $${cost.toLocaleString()}.` : hours < need ? `Not enough hours left today (${need} needed).` : undefined);
      const p = a.odds?.(x);
      const kindWord = v.key === 'evening' && ['dinner', 'drinks', 'cabaret', 'fights', 'track', 'church', 'sunday', 'ruckus', 'piers', 'ballgame'].includes(a.key) ? tasteWord(taste(x, a.key)) : undefined;
      opts.push({
        key: a.key, label: S(a.label, x), hint: S(a.hint, x) + (x.dim < 1 && v.group !== 'scheme' ? ' You have done this with them recently: it will count for less.' : ''),
        enabled: !why, reason: why, odds: kindWord ?? (p !== undefined ? oddsWord(p) : undefined), oddsN: p !== undefined ? Math.round(p * 100) : undefined,
        stat: `${need}h${cost ? ` · $${cost.toLocaleString()}` : ''}${a.stat ? ` · ${a.stat} ${skill(pl, a.stat)}` : ''}`,
      });
    }
    if (!opts.length) continue;
    const enabled = opts.filter((o) => o.enabled);
    const def = enabled.slice().sort((a, b) => (b.oddsN ?? 50) - (a.oddsN ?? 50))[0]?.key ?? opts[0].key;
    out.push({ key: v.key, label: S(v.label, x), hint: S(v.hint, x), group: v.group, enabled: !blocked && enabled.length > 0, reason: blocked ?? (enabled.length ? undefined : opts[0].reason), opts, def, free: discount > 0 });
  }
  return out;
}

/** Do it. Returns the story, or why not. */
export function runApproach(c: Ctx, verbKey: string, optKey: string | undefined, t: Person, discount: number): { ok: boolean; text: string; hours: number } {
  const { w, rng } = c;
  const pl = w.people[w.player.charId];
  const v = VERBS.find((x) => x.key === verbKey);
  if (!v || !isAlive(pl) || !isAlive(t)) return { ok: false, text: 'Not possible.', hours: 0 };
  const x = axFor(w, pl, t, v.key);
  if (!v.show(x)) return { ok: false, text: 'Not possible.', hours: 0 };
  const blocked = v.block?.(x);
  if (blocked) return { ok: false, text: blocked, hours: 0 };
  const a = v.opts.find((o) => o.key === optKey && (!o.show || o.show(x))) ?? v.opts.find((o) => !o.show || o.show(x));
  if (!a) return { ok: false, text: 'Not possible.', hours: 0 };
  const why = a.block?.(x);
  if (why) return { ok: false, text: why, hours: 0 };
  const cost = typeof a.cost === 'function' ? a.cost(x) : a.cost ?? 0;
  if (cost > pl.wealth) return { ok: false, text: `You cannot spare $${cost.toLocaleString()}.`, hours: 0 };
  const need = Math.max(1, (a.hours ?? v.hours) - discount);
  if ((w.player.ap ?? 0) < need) return { ok: false, text: `Not enough hours left today (${need} needed).`, hours: 0 };
  w.player.ap = (w.player.ap ?? 0) - need;
  if (cost) { pl.wealth -= cost; (w.ledger ??= []).push({ day: w.day, line: `${S(a.label, x).toLowerCase()}, with ${nm(t)}`, amount: -cost }); }
  const good = a.odds ? rng.chance(a.odds(x)) : true;
  const text = a.run(c, x, good);
  noteRecent(w, t.id, v.key);
  chron(w, { kind: 'action', text, people: [pl.id, t.id], houses: [pl.houseId], weight: 1, public: false });
  return { ok: true, text, hours: need };
}

// ---------------------------------------------------------------- family business: marriage, mentoring, a job together

export function familyActions(w: World, pl: Person, t: Person, hours: number, discount: number): ActionView[] {
  const out: ActionView[] = [];
  const a = age(w, t);
  const need = (h: number) => Math.max(1, h - discount);
  const add = (key: string, label: string, hint: string, h: number, ok = true, reason?: string) => out.push({ key, label, hint: `${hint}`, group: 'family', enabled: ok && hours >= need(h), reason: hours < need(h) ? `Not enough hours left today (${need(h)} needed).` : reason, free: discount > 0, opts: undefined });
  if (age(w, pl) >= 35 && a >= 12 && a <= 22 && t.mentor === undefined) add('mentor', 'Take under your wing', 'Teach them. A bond that lasts, and a young one who owes you. 2h.', 2);
  if (t.sex !== pl.sex && a >= 17 && a <= 40 && !isAlive(P(w, t.spouse)) && !isAlive(P(w, pl.spouse)) && Math.abs(age(w, pl) - a) <= 16 && t.houseId !== pl.houseId) add('propose', 'Propose marriage', 'To their family, properly, through a priest, with nothing on the table. To put something on it, use the House page. 3h.', 3);
  for (const kid of pl.children.map((id) => w.people[id])) {
    if (!isAlive(kid) || kid.sex === t.sex || isAlive(P(w, kid.spouse)) || isAlive(P(w, t.spouse)) || promised(w, kid.id) || promised(w, t.id)) continue;
    const ka = age(w, kid);
    if (ka >= 17 && a >= 17 && Math.abs(ka - a) <= 14 && t.houseId !== kid.houseId) add(`match:${kid.id}`, `Propose a match with ${kid.first}`, `Marry ${kid.first} into their family. Asked plainly, with no money offered. To bargain, use the House page. 3h.`, 3);
  }
  if (!pl.vendetta && hatred(w, pl.id, t.id) >= 40) add('vendetta', 'Swear vengeance on them', 'Make them your nemesis, in front of the family. It cannot be taken back lightly. 1h.', 1);
  const workable = (t.outfitId !== null && t.outfitId === pl.outfitId) || (closeKin(w, pl).some((k) => k.id === t.id) && t.outfitId === null && a >= 17 && a <= 55) || (t.cutout?.by === pl.id && !t.cutout.done);
  if (workable && a >= 16 && !isInside(w, t)) add('job_with', 'Pull a job together', `Put a piece of work on your board with ${t.first} in mind: something that suits what ${he(t)} is good at. Men who work together trust each other. 1h.`, 1);
  return out;
}

export function runFamily(c: Ctx, key: string, t: Person, discount: number): { ok: boolean; text: string } {
  const { w, rng } = c;
  const pl = w.people[w.player.charId];
  const h = key === 'mentor' ? 2 : key === 'vendetta' || key === 'job_with' ? 1 : 3;
  const need = Math.max(1, h - discount);
  if ((w.player.ap ?? 0) < need) return { ok: false, text: `Not enough hours left today (${need} needed).` };
  w.player.ap = (w.player.ap ?? 0) - need;
  let msg = '';
  if (key === 'mentor') { mentor(c, pl, t); msg = `${t.first} will learn from you now.`; }
  else if (key === 'vendetta') { swearVendetta(c, pl, t, definingMemory(w, pl.id, t.id)); openOwnVendetta(c, pl, t); msg = `You said it in front of the family. ${nm(t)}. It is a story now, and it will be on the Threads page.`; }
  else if (key === 'job_with') { msg = denHooks.jobWith?.(c, t) ?? ''; }
  else {
    const groom = key.startsWith('match:') ? w.people[Number(key.split(':')[1])] : pl;
    // a house in the life is asked the way any match is asked for (matches.ts); anybody else just has a father
    if (!w.houses[t.houseId]?.civilian && t.birthHouse === t.houseId && !matchBar(w, groom, t, NO_TERMS)) return { ok: true, text: proposeMatch(c, groom.id, t.id, NO_TERMS, true) };
    const bride = t;
    const elder = P(w, bride.father) ?? P(w, w.houses[bride.houseId]?.head) ?? bride;
    const f = feel(w, elder.id, pl.id);
    const feud = activeFeud(w, groom.houseId, bride.houseId);
    const score = f.affection + f.respect * 0.5 + pl.standing * 0.3 + skill(pl, 'presence') + (feud ? -10 : 0) + rng.gauss() * 10;
    const [g, b] = groom.sex === 'm' ? [groom, bride] : [bride, groom];
    if (score > 12) { wedding(c, g, b); msg = `${nm(elder)} said yes. The banns will be read on Sunday.`; }
    else { remember(w, pl.id, elder.id, { kind: 'slight', act: 'refused_favour', w: 8 }); msg = `${nm(elder)} sent back a polite refusal and a bottle of wine.`; }
  }
  chron(w, { kind: 'action', text: msg, people: [pl.id, t.id], houses: [pl.houseId], weight: 1, public: false });
  return { ok: true, text: msg };
}

export { insult, befriend };
