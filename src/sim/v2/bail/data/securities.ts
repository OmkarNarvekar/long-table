// What can be put up against a bond. Each one is something real, and each goes to somebody else if the man doesn't come to court.
import { kinLabel, remember, age, siblings } from '../../../world';
import { befell, makeThing, thing } from '../../../things';
import { releaseVenue } from '../../../street';
import { nm } from '../../../text';
import type { Person, World } from '../../../types';
import { $, free, isAlive, me, mine, P, pay, venuesOf } from '../../kit';
import { bailOf, Table, type Security } from '../kit';

/** Whoever in his family would sign for him: grown up, about, and not in the life if there's a choice. */
export function signer(w: World, p: Person): Person | undefined {
  const xs = [P(w, p.mother), P(w, p.spouse), P(w, p.father), ...siblings(w, p), ...p.children.map((k) => P(w, k))].filter((q): q is Person => isAlive(q) && free(w, q) && age(w, q) >= 18 && q.id !== w.player.charId);
  return xs.find((q) => q.outfitId === null) ?? xs[0];
}
const pledged = (w: World, key: string) => bailOf(w).bonds.filter((b) => b.on.key === key && b.theirs === undefined).map((b) => b.on.id);
export const SECURITIES = new Table<Security>([
  {
    key: 'money', label: 'All of it, in cash', hint: 'You get it back when he comes to court.', runs: 1,
    so: ({ w }, m) => ({ t: `${$(m.sum)} in an envelope`, block: me(w).wealth < m.sum ? 'You haven\'t got it.' : undefined }), given: ({ w }, b) => pay(w, -b.sum, 'bail money, in an envelope'),
    back: ({ w }, b) => pay(w, b.sum, 'bail money, back again'), lost: (_c, b) => `The ${$(b.sum)} stays where it is.`,
  },
  {
    key: 'shop', label: 'A place of yours', hint: 'It\'s theirs if he runs.', runs: 0.95,
    so: ({ w }) => { const o = mine(w), had = pledged(w, 'shop'), v = o && venuesOf(w, o).filter((x) => !had.includes(x.id)).sort((a, b) => a.tier - b.tier || a.id - b.id)[0]; return v && { id: v.id, t: v.name }; },
    back: () => {}, lost: ({ w }, b) => { const v = w.venues.find((x) => x.id === b.on.id); if (v && v.owner === mine(w)?.id) releaseVenue(w, v); return `There's a new lock on ${b.on.t}, and a new name on the glass.`; },
  },
  {
    key: 'kin', label: 'Somebody in his family signs', hint: 'He\'s much less likely to run. If he does, they lose the house, and they\'ll know whom to thank.', runs: 0.35,
    so: ({ w }, _m, p) => { const q = signer(w, p); return q && { id: q.id, t: `${q.first} ${q.last}, ${p.sex === 'f' ? 'her' : 'his'} ${kinLabel(w, p, q) ?? 'cousin'}` }; },
    back: () => {}, lost: ({ w }, b) => { const q = P(w, b.on.id); if (!isAlive(q)) return 'There was nobody left to collect from.'; q.wealth = Math.max(0, q.wealth - b.sum); remember(w, q.id, me(w).id, { kind: 'betrayal', act: 'v2_bail_house', w: 28 }); remember(w, q.id, b.who, { kind: 'betrayal', act: 'v2_bail_house', w: 22 }); return `${nm(q)}'s furniture is on the pavement. ${q.sex === 'f' ? 'She' : 'He'}'s sitting in the middle of it, in an armchair.`; },
  },
  {
    key: 'ring', label: 'Your mother\'s ring', hint: 'There\'s only one, and it isn\'t worth much to anybody else.', runs: 0.85,
    so: ({ w }) => { const t = w.things?.find((x) => x.kind === 'ring:mother'); return t && (t.gone !== undefined || t.owner !== me(w).id) || pledged(w, 'ring').length ? undefined : { id: t?.id, t: 'the ring' }; },
    given: ({ w }, b) => { const t = thing(w, b.on.id) ?? makeThing(w, 'ring:mother', 'Your mother\'s ring', { owner: me(w) }); b.on.id = t.id; const q = P(w, b.by); befell(w, t, `Went into a bondsman's drawer, for ${nm(w.people[b.who])}.`, q); },
    back: ({ w }, b) => { const t = thing(w, b.on.id); if (t) befell(w, t, 'Came back out of the drawer.', me(w)); }, lost: ({ w }, b) => { const t = thing(w, b.on.id); if (t) befell(w, t, 'Stayed in the drawer.'); return 'It\'s in the drawer with the others now. They showed you which one it was.'; },
  },
  {
    key: 'name', label: 'Your word', hint: 'Nothing on the table. If he runs, everybody hears what your word was worth.', runs: 1.1, trust: 45,
    so: () => ({ t: 'your word' }), back: () => {}, lost: ({ w }, b) => { const q = P(w, b.by); pay(w, -Math.min(me(w).wealth, b.sum), 'a bond that was your word'); return `${q ? nm(q) : 'The bondsman'} came for the money in person, and took it, and asked for your word back as well.`; },
  },
]);
