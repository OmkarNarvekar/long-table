// The household's own callers: a child who is old enough to be sent somewhere, and a match for the player or his sons.
import { hasAName } from '../events';
import { offerMatch } from '../matches';
import { age, houseMembers, isAlive, P, type Ctx } from '../world';
import { Caller, type Offer } from './caller';

const me = ({ w }: Ctx) => { const p = P(w, w.player.charId); return isAlive(p) ? p : undefined; };

/** Each child, in the year that it is eight. */
export const SCHOOL_CALLS = new Caller('a child of eight', {
  often: 0.28, alone: 0.25,
  offers: (c) => (me(c)?.children ?? []).map((id) => c.w.people[id]).filter((k) => isAlive(k) && age(c.w, k) === 8 && !k.upbringing).map((k) => ({ kind: 'upbringing', with: { child: k.id }, matters: 0.8 })),
});

/** A match, now and then, for the player or the player's sons: but a father does not bring his daughter to a nobody. */
export const MATCH_CALLS = new Caller('a match', {
  often: 0.055, alone: 0.05,
  offers: (c): Offer[] => {
    const { w, rng } = c, p = me(c), house = w.houses[w.player.houseId];
    if (!p || !hasAName(p)) return [];
    // a house in the life with somebody to marry; and only if there is none, a girl from the wider city
    const x = offerMatch(c); if (x) return [x];
    const free = (q: typeof p) => !isAlive(P(w, q.spouse)), groom = [p, ...p.children.map((id) => w.people[id])].find((g) => isAlive(g) && g.sex === 'm' && age(w, g) >= 19 && age(w, g) <= 40 && free(g));
    if (!groom) return [];
    const girl = (b: typeof p) => isAlive(b) && b.sex === 'f' && age(w, b) >= 17 && age(w, b) <= 30 && free(b);
    const brides = Object.values(w.houses).filter((h) => !h.civilian && h.id !== house.id).flatMap((h) => houseMembers(w, h.id)).filter((b) => girl(b) && b.birthHouse === b.houseId && b.tier === 'full');
    const any = brides.length ? brides : Object.values(w.people).filter((b) => girl(b) && b.heritage === groom.heritage && b.houseId !== house.id);
    return any.length ? [{ kind: 'marriage_offer', with: { groom: groom.id, bride: rng.pick(any).id } }] : [];
  },
});
