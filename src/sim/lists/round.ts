// A round: the shopkeepers who hand something over every month so that nothing happens to the window. Where the city has the shop, it is that
// shop, and whoever keeps it. When they die the shop goes to somebody else, and so does the envelope.
import { ensureProprietors, SHOP_KINDS } from '../proprietors';
import { nm } from '../text';
import type { Person, Venue } from '../types';
import { age, ensureIndex, isInside, P, remember, type Ctx } from '../world';
import { anew } from '../again';
import { close } from '../house';
import { lim, me, mix, People, type Why } from './list';
import type { Payer } from './types';

/** Somebody who keeps a shop that the city has no place for. */
const KEEPS = new Set(['shopkeeper', 'baker', 'grocer', 'butcher', 'barber', 'tailor']);
const ADD = [
  '{n} listened to all of it, and then asked what would happen if there weren\'t anybody to pay. You said that you had wondered about that yourself.',
  'You admired the window. {n} said that it had been dear. You said you could see that.',
  '{n} had been expecting somebody. There was an envelope in the drawer already, and it had last year\'s date on it.',
];
const DROP = ['{n} counted it back to you, thinking that it was a mistake, and then thinking that it was a trick. You had to put it in the till yourself.', 'You told {n} that there was nothing to pay any more. The shop was shut on the Monday, and open again on the Tuesday, with a new lamp.'];

export class Round extends People {
  readonly kind = 'round';
  readonly title = 'WHO PAYS'; readonly line = 'The ones on the round';
  readonly tip = 'The shopkeepers with names. The first few make up about a third of what an ordinary place like this takes. Every one past those is a fifth of an ordinary month on top, more if the shop does well, and less if they come up short. You can call on shops here and in the next neighbourhood. A long round of shops that are looked after is worth twice a short one.';
  readonly asks = [
    { label: 'Something small', hint: 'Six tenths of the usual. They think better of you every month that it stays there, and a shop that is left some money grows.' },
    { label: 'The usual', hint: 'What everybody pays, and grumbles about.' },
    { label: 'All they can bear', hint: 'Nearly half as much again. They like you less every month, more of them come up short, and a shop that is squeezed gets poorer.' },
  ] as const;
  readonly words = {
    add: 'Call on them', addTip: 'You go in and admire the window. They pay from the next month.', drop: 'Take them off it', dropTip: 'They pay nothing from now on, for years at least, and they\'ll remember that you let them.',
    off: 'Let them off', offTip: 'Nothing for two months. It clears what they\'re behind with, and they\'ll think better of you.', none: 'Nobody here or in the next neighbourhood keeps a shop that isn\'t on it already, or somebody else\'s.',
  };
  /** This trade is nothing but its shops, so there is room for more of them, and each one counts in full. */
  get most(): number { return 6 + this.v.tier * 2; }
  protected get past(): number { return 0.2; }
  protected get best(): number { return 3; }
  private shop(x: Payer): Venue | undefined { const v = this.w.venues.find((q) => q.id === x.spot); return v?.proprietor === x.who ? v : undefined; }
  worth(x: Payer) { return x.can * [0.6, 1, 1.45][x.ask]; }
  protected also(x: Payer): Why[] {
    const v = this.shop(x), taken = v && v.owner !== undefined && v.owner !== me(this.w)?.outfitId;
    return [...(taken ? [{ t: 'They pay somebody else as well', n: -0.22, tip: 'Another outfit has its hand on the same shop. Nobody can feed two.' }] : []), ...(x.can < 0.8 ? [{ t: 'The shop is poorer than it was', n: -0.06, tip: 'You can only pick a pocket so many times. Ask for less, and it comes back slowly.' }] : []), ...(x.can > 1.2 ? [{ t: 'A shop that does well', n: 0.05, tip: 'The money is there. It\'s only a matter of asking.' }] : [])];
  }
  about(x: Payer) { const v = this.shop(x), p = this.person(x); return v ? `Keeps ${v.name}${v.name.includes(v.street) ? '' : `, on ${v.street}`}` : `Has a ${p?.role === 'baker' ? 'bakery' : 'shop'} ${p && p.hood !== this.v.hood ? `in ${this.w.hoods[p.hood].name}` : 'round the corner'}`; }
  could(): Payer[] {
    const { w, v } = this, had = this.not(), mine = me(w), out: Payer[] = [], add = (p: Person | undefined, spot?: Venue) => {
      if (!p || had.has(p.id) || p.outfitId !== null || p.died !== undefined || p.houseId === mine?.houseId || p.conn || isInside(w, p) || age(w, p) < 21) return;
      had.add(p.id); out.push({ who: p.id, since: w.day, like: 36, fear: 38, ask: 1, late: 0, can: Math.round((spot ? 0.75 + spot.tier * 0.25 : 0.75 + (mix(w, 3) + p.id) % 5 * 0.08) * 100) / 100, ...(spot ? { spot: spot.id } : {}) });
    };
    for (const q of w.venues) if (q !== v && close(w, q.hood, v.hood) && SHOP_KINDS.has(q.kind) && !q.book?.on && (q.owner === undefined || q.owner === mine?.outfitId)) add(P(w, q.proprietor), q);
    // the rest have a shop that the city has no page for
    const keeps = new Set(w.venues.map((q) => q.proprietor));
    if (out.length < this.most) for (const id of ensureIndex(w).alive) { const p = w.people[id]; if (close(w, p.hood, v.hood) && KEEPS.has(p.role) && !keeps.has(id)) add(p); }
    // his own streets first, and then the ones next to them
    const far = (x: Payer) => Number((this.shop(x)?.hood ?? P(w, x.who)?.hood) !== v.hood);
    return out.sort((a, b) => far(a) - far(b) || mix(w, a.who) - mix(w, b.who));
  }
  protected wears(x: Payer) { if (x.ask === 2) x.can = Math.max(0.45, x.can * 0.975); else if (x.ask === 0) x.can = Math.max(x.can, Math.min(1.5, x.can + 0.014)); else if (x.can < 1) x.can = Math.min(1, x.can + 0.005); }
  protected paid() { /* it is in the take already */ }
  protected lost(_c: Ctx, x: Payer) { const p = this.person(x); if (p) this.note(`${nm(p)} has stopped paying, and the rest of the street has noticed.`); }
  protected died(_c: Ctx, x: Payer) {
    const was = P(this.w, x.who), v = this.w.venues.find((q) => q.id === x.spot), next = v && (ensureProprietors(this.w), P(this.w, v.proprietor)); this.drop(x); if (!was) return;
    if (!next || next.died !== undefined || next.id === x.who || next.outfitId !== null || this.of(next.id)) { this.note(`${nm(was)} has died, and the shop has shut.`); return; }
    this.xs.push({ ...x, who: next.id, since: this.w.day, like: lim(x.like - 8), fear: 30, late: 0, seen: undefined, talks: undefined, off: undefined }); this.note(`${nm(was)} has died. ${nm(next)} has the shop now, and has found the envelope under the till.`);
  }
  saidAdd(c: Ctx, _x: Payer, p: Person) { return anew(c, 'round:add', ADD).split('{n}').join(nm(p)); }
  saidDrop(c: Ctx, _x: Payer, p: Person) { remember(this.w, p.id, me(this.w)!.id, { kind: 'debt', act: 'favour', w: 7 }); return anew(c, 'round:drop', DROP).split('{n}').join(nm(p)); }
}
