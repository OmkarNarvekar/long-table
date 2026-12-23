// Word before a crackdown. The state does not go to war on an outfit overnight: somebody is given an office, somebody orders
// telephones, and somebody's sister-in-law types the letter. The player hears, and has a couple of months. What he and the outfit do
// with them decides whether it lands. Other outfits are not told here; their crackdowns begin as they always did (crackdown.ts).
import type { Outfit, Person, World } from './types';
import { crackdownOn, discipline, politicalHold, startCrackdown } from './crackdown';
import { fmtMonth } from './calendar';
import { addOutfitHeat } from './law';
import { mayRun } from './ground';
import { venuesOf } from './street';
import { members } from './outfits';
import { chron, isAlive, isInside, P, remember, type Ctx } from './world';
import { first, he, nm } from './text';
import { infl } from './kit';

export type BrewAnswer = 'quiet' | 'away' | 'strings' | 'tell' | 'ride';
export const brewHooks: { raise?: (c: Ctx, kind: string, ctx: Record<string, number | string>) => void } = {};
const me = (w: World) => w.people[w.player.charId];
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One is coming for this outfit. True when the player has been warned, and it should not start yet. */
export function brew(c: Ctx, o: Outfit, level: 'city' | 'federal', why: string): boolean {
  const { w, rng } = c;
  const pl = me(w);
  if (w.player.auto || !pl || !isAlive(pl) || pl.outfitId !== o.id || isInside(w, pl)) return false;
  if (w.brew) return true;   // it is already on its way
  if ((w.player.cool?.brew ?? 0) > w.day) return true;   // one was called off lately, and nobody downtown wants to ask for the money twice
  // a friend at the precinct or a paper that owes you means more notice
  const lead = 55 + Math.round(Math.max(0, politicalHold(w, o.id, level)) * 25) + rng.int(0, 25);
  w.brew = { outfit: o.id, level, why, since: w.day, due: w.day + Math.min(130, lead), heat0: Math.max(35, o.heat ?? 0), did: [] };
  brewHooks.raise?.(c, 'brewing', {});
  return true;
}

/** The part of the outfit's places that are being run quietly. */
export function quietShare(w: World, o: Outfit): number {
  const vs = venuesOf(w, o).filter((v) => v.racket);
  return vs.length ? vs.filter((v) => v.pace === 'quiet').length / vs.length : 1;
}
/** How likely it is to land, as things stand. */
export function brewOdds(w: World): number {
  const b = w.brew, o = b && w.outfits[b.outfit];
  if (!b || !o) return 0;
  let p = 0.85 * Math.pow(clamp((o.heat ?? 0) / b.heat0, 0.2, 1.4), 1.6);
  p *= 1 - quietShare(w, o) * 0.35;
  if (b.did.includes('away')) p *= 0.8;
  if (b.did.includes('strings')) p *= 1 - clamp(politicalHold(w, o.id, b.level) * 0.3, 0.15, 0.6);
  if (w.wars.some((x) => !x.ended && (x.a === o.id || x.b === o.id))) p *= 1.25;
  return clamp(p, 0.05, 0.95);
}
const word = (p: number) => (p >= 0.7 ? 'It is coming, unless something changes' : p >= 0.45 ? 'It could go either way' : p >= 0.22 ? 'They are losing interest' : 'It will probably come to nothing');
/** What is known about it, for The Law. */
export function brewLine(w: World): string | undefined {
  const b = w.brew, o = b && w.outfits[b.outfit];
  const pl = me(w);
  if (!b || !o || pl?.outfitId !== o.id) return undefined;
  const q = quietShare(w, o);
  return `${b.level === 'federal' ? 'The federal building' : 'Somebody downtown'} is putting together a squad for ${o.name}, and it will be settled by ${fmtMonth(b.due)}. ${word(brewOdds(w))}. The outfit's heat is ${Math.round(o.heat ?? 0)} (it was ${Math.round(b.heat0)}), and ${q >= 0.95 ? 'every place is' : q <= 0.05 ? 'none of its places are' : 'some of its places are'} being run quietly.`;
}

export const stringsPrice = (w: World) => Math.round(900 * infl(w) / 50) * 50;
/** The man of the player's own whose face is known best, for sending somewhere with cows. */
export function hottest(w: World): Person | undefined {
  const pl = me(w), o = pl?.outfitId !== null && pl ? w.outfits[pl.outfitId] : undefined;
  if (!o) return undefined;
  return members(w, o).filter((x) => x.id !== pl.id && x.rank !== 'boss' && !isInside(w, x) && !x.away && (x.heat ?? 0) >= 6 && (pl.rank === 'boss' || pl.rank === 'underboss' || x.capo === pl.id || x.pledge?.to === pl.id))
    .sort((a, b) => (b.heat ?? 0) - (a.heat ?? 0))[0];
}

export function answerBrew(c: Ctx, k: BrewAnswer): string {
  const { w, rng } = c;
  const b = w.brew, pl = me(w), o = b && w.outfits[b.outfit];
  if (!b || !o || !pl) return 'It had blown over by the time you got to it.';
  const top = pl.rank === 'boss' || pl.rank === 'underboss';
  b.did.push(k);
  if (k === 'quiet') {
    const mine = venuesOf(w, o).filter((v) => v.racket && (top || mayRun(w, v)));
    for (const v of mine) v.pace = 'quiet';
    const n = mine.length;
    pl.heat = (pl.heat ?? 0) * 0.6;
    if (top) { o.goal = { kind: 'quiet', since: w.day }; addOutfitHeat(o, -8); } else addOutfitHeat(o, -2);
    return `${n ? `${n === 1 ? 'Your place is' : 'Your places are'} running quiet, at three quarters of the money.` : 'You have no place to run quiet, so you ran quiet yourself.'} The card players went home to their wives, who were surprised. You can turn it back up when you like, on the City page.`;
  }
  if (k === 'away') {
    const x = hottest(w);
    if (!x) return 'There was nobody worth sending.';
    x.away = { since: w.day, until: b.due + rng.int(20, 50), why: 'the country', where: 'a chicken farm upstate' };
    (w.upstate ??= []).push(x.id);
    x.heat = (x.heat ?? 0) * 0.3;
    addOutfitHeat(o, -4);
    remember(w, x.id, pl.id, { kind: 'bond', act: 'got_me_out', w: 6 });
    return `${nm(x)} is on a chicken farm belonging to somebody's cousin. ${cap(he(x))} telephoned the first night to ask what the noise was. It was nothing. That's what it sounds like up there.`;
  }
  if (k === 'strings') {
    const n = stringsPrice(w);
    pl.wealth -= n; (w.ledger ??= []).push({ day: w.day, line: 'a word downtown', amount: -n });
    return `$${n.toLocaleString()} went downtown in a shoebox with shoes in it. The man said he couldn't promise anything, and kept the shoes.`;
  }
  if (k === 'tell') {
    const boss = P(w, o.boss);
    if (!boss || !isAlive(boss)) return 'There was nobody at the head of the table to tell.';
    remember(w, boss.id, pl.id, { kind: 'esteem', act: 'brought_word', w: 8 });
    if (rng.chance(discipline(w, o))) {
      o.goal = { kind: 'quiet', since: w.day }; addOutfitHeat(o, -9);
      return `${nm(boss)} listened with ${boss.sex === 'm' ? 'his' : 'her'} eyes shut, and then sent four men out with four messages. Every game in the borough was dark by Friday.`;
    }
    return `${nm(boss)} said there was always a squad. There was a squad in ${1900 + rng.int(8, 18)}. Then ${he(boss)} asked if you wanted the end piece of the lasagne. ${first(boss)} won't be doing anything about it.`;
  }
  return 'You told them you\'d seen squads before. They had a good laugh, and two of them checked the back door.';
}

/** Monthly: the day comes, and it lands or it does not. */
export function brewMonthly(c: Ctx) {
  const { w, rng } = c;
  // men come home from the country with colour in their faces
  if (w.upstate?.length) w.upstate = w.upstate.filter((id) => { const x = P(w, id); if (!x?.away || x.away.until <= w.day) { if (x) x.away = undefined; return false; } return true; });
  const b = w.brew;
  if (!b) return;
  const o = w.outfits[b.outfit], pl = me(w);
  if (!o || o.dissolved || !pl || !isAlive(pl) || crackdownOn(w, o.id)) { w.brew = undefined; return; }
  if (w.day < b.due) return;
  const p = brewOdds(w);
  w.brew = undefined;
  if (rng.chance(p)) { startCrackdown(c, o, b.level, b.why); return; }
  (w.player.cool ??= {}).brew = w.day + 500;
  w.metrics.crackdownsAverted = (w.metrics.crackdownsAverted ?? 0) + 1;
  chron(w, { kind: 'law', text: `The office they had taken for the squad was let to a dentist. Whoever wanted ${o.name} looked at the file, looked at how quiet it had got, and asked for something else.`, people: [pl.id], houses: [pl.houseId], weight: 2, public: false });
  if (pl.outfitId === o.id && !isInside(w, pl)) brewHooks.raise?.(c, 'notice', { title: 'It came to nothing', text: `The squad that was coming for ${o.name} isn't. The office they had taken for it has been let to a dentist. You can let the places run again, if you turned them down.` });
}
