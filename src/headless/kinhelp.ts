// For kin.ts: a situation for each letter of the family, so that every one can be raised and answered every way.
import { declareWar } from '../sim/ops';
import { agree, candidatesFor, elderOf, hold, NO_TERMS } from '../sim/matches';
import { nameHeir } from '../sim/heirs';
import { members } from '../sim/outfits';
import { die } from '../sim/life';
import { murder } from '../sim/acts';
import { liveOutfits } from '../sim/family';
import { mySide, outfitOfHouse, speaker, theirHouse, unionsOf } from '../sim/unions';
import type { Outfit, Person, World } from '../sim/types';
import type { Ctx } from '../sim/world';

export const SPEC_KINDS_KIN = ['match_offer', 'match_counter', 'match_bolt', 'kin_wedding', 'kin_asks', 'kin_war', 'kin_widow', 'kin_blood', 'heir_passed', 'heir_lesson', 'heir_brother'];
type X = Record<string, number | string>;
export function wouldBe(kind: string, g: { w: World; c: Ctx; pl: Person; o: Outfit; kids: Person[] }, v: number): X | undefined {
  const { w, c, pl, o, kids } = g;
  const kid = v === 4 ? pl : kids[v % kids.length];
  const son = kids.filter((k) => k.outfitId !== null);
  if (kind === 'heir_passed') { nameHeir(c, son[1].id); return { who: v % 2 ? kids.find((k) => k.sex === 'f')!.id : son[0].id, heir: son[1].id }; }
  if (kind === 'heir_lesson') { nameHeir(c, kid.id === pl.id ? kids[0].id : kid.id); return { heir: w.player.heir!.id!, teacher: members(w, o).find((x) => x.id !== pl.id && !kids.includes(x))!.id, v: v % 3 }; }
  if (kind === 'heir_brother') return { who: son[v % 2].id };
  const other = candidatesFor(w, kid, 40).find((x) => { const y = outfitOfHouse(w, x.houseId); return y && y !== o; });
  if (!other) return undefined;
  const cash = [600, -600, 0][v % 3];
  if (kind === 'match_offer') return { kid: kid.id, other: other.id, elder: elderOf(w, other).id, cash, ...(v === 5 ? { peace: 1 } : {}) };
  if (kind === 'match_counter') return { kid: kid.id, other: other.id, elder: elderOf(w, other).id, cash: cash + 900, was: cash, place: -1, pact: 1, even: 0, bury: 0 };
  agree(c, kid, other, { ...NO_TERMS, cash });
  const m = w.matches![0];
  if (kind === 'match_bolt') return { match: m.id, kid: kid.id, other: other.id };
  if (kind === 'kin_wedding') return { match: m.id, kid: kid.id, other: other.id, low: 150, mid: 600, high: 1800 };
  hold(c, m, 0);
  const u = unionsOf(w).filter((x) => mySide(w, x) && x.ended === undefined).slice(-1)[0];
  if (!u) return undefined;
  const them = outfitOfHouse(w, theirHouse(w, u))!;
  if (kind === 'kin_asks') { const foe = liveOutfits(w).find((x) => x !== o && x !== them)!; const war = v % 2 ? declareWar(c, them, foe, 'a check') : undefined; return { union: u.id, from: speaker(w, theirHouse(w, u))!.id, what: war ? 'men' : 'money', war: war?.id ?? -1, cost: 220 }; }
  if (kind === 'kin_war') return { union: u.id, war: declareWar(c, o, them, 'a check')!.id };
  if (kind === 'kin_widow') {
    const dead = v % 2 || kid === pl ? other : kid, left = dead === other ? kid : other;
    u.mourned = true;
    if (v < 3) murder(c, members(w, liveOutfits(w).find((x) => x !== o && x !== them)!)[0], dead, { reason: 'check' }); else die(c, dead, 'illness');
    return { union: u.id, left: left.id, dead: dead.id };
  }
  const mine = members(w, o).find((x) => x.rank === 'soldier' && x.houseId !== pl.houseId)!, his = members(w, them).find((x) => x.rank === 'soldier' || x.rank === 'associate')!;
  return v % 2 ? { union: u.id, dead: his.id, by: v === 5 ? pl.id : mine.id, side: 'did' } : { union: u.id, dead: mine.id, by: his.id, side: 'lost' };
}
