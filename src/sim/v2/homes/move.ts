// The player moves, at any time and as often as he likes: what it costs, who comes, what comes with him, and who'd rather that he hadn't.
import { busy, cornerOf } from '../../corner/kit';
import { ownPlaces } from '../../corner/raids';
import { groundOf } from '../../jobs';
import { He, he, him, nm } from '../../text';
import { remember } from '../../world';
import { place } from '../own/state';
import { spent } from '../own/show';
import { acts, anew, another, cap, era, free, list, loyalty, me, mine, note, P, pay, $, type Ctx, type Person, type World, type Z } from '../kit';
import { beds, bedFor, circle, isOpen, mindOf, NEEDED } from './mind';
import { addressOf, gangGoes, homesOf, household, settle } from './where';

/** The same sort of place somewhere else: a cart and a month's rent, or a van and a deed. */
export const costOf = (w: World, hood: number) => era(w, (4 + w.hoods[hood].wealth * 6) * [1, 4, 10, 22][place(w)]);
export const CART = 40;
/** A person and a neighbourhood in one number, since a button carries one. */
export const both = (id: number, hood: number) => id * 100 + hood;
const who = (z: Z, t: number) => P(z.w, Math.floor(t / 100)), at = (t: number) => t % 100;
/** Whoever holds it, if it isn't his own. */
export const holder = (w: World, hood: number) => { const o = mine(w); return o?.turf.includes(hood) ? undefined : groundOf(w, hood, o?.id); };
export const willCome = (w: World, hood: number): Person[] => Object.entries(homesOf(w).coming).filter(([id, h]) => h === hood && free(w, P(w, Number(id)))).map(([id]) => w.people[Number(id)]);

function move(z: Z, to: number): string {
  const { c, w, me: y } = z, h = homesOf(w), old = y.hood, was = w.hoods[old].name, name = w.hoods[to].name, coming = willCome(w, to), out: string[] = [];
  spent(w, costOf(w, to) * 0.4);
  const all = settle(w, y, to, 'it was time').filter((q) => q.id !== y.id), friends: Person[] = [];
  for (const id of [...h.bunk]) { const q = P(w, id); if (q) { h.since[id] = w.day; q.hood = to; } }
  for (const p of coming) { settle(w, p, to, `to come with ${y.first} ${y.last}`); friends.push(p); remember(w, p.id, y.id, { kind: 'bond', act: 'v2_hm_came', w: 7, stack: 900 }); }
  gangGoes(w, y);
  out.push(another(c, 'v2:moved', [
    `It all went on one cart, with the mattress on top and a chair on top of that. By six o'clock you had a key, and a lamp that didn't work. It's ${addressOf(w, y).toLowerCase()}, in ${name}.`,
    `A woman on the second floor watched everything go in, and asked who the piano was for. There isn't a piano. You live ${addressOf(w, y).replace(/^.*? (at|behind) /, '$1 ')} now, in ${name}.`,
    `Whoever had it before left a cup, a calendar and a smell of cabbage. You opened the windows. That's ${name} out there.`,
  ]));
  if (all.length) out.push(all.length === 1 ? `${nm(all[0])} came with you, and has already moved the bed.` : `${cap(list(all.slice(0, 3).map((q) => q.first)))}${all.length > 3 ? ' and the rest' : ''} came with you, and have fallen out over the rooms.`);
  if (friends.length) out.push(`${list(friends.slice(0, 5).map(nm))}${friends.length > 5 ? ` and ${friends.length - 5} more` : ''} ${friends.length === 1 ? `has taken a place round the corner, as ${he(friends[0])} said that ${he(friends[0])} would` : 'have taken places round the corner, as they said that they would'}.`);
  if (h.bunk.length) out.push(h.bunk.length === 1 ? `${nm(w.people[h.bunk[0]])} carried the bunk up ${w.people[h.bunk[0]].sex === 'f' ? 'her' : 'him'}self.` : 'The bunks went in first, with their owners.');
  // the table goes too, when there's nothing of his left in the old place to sit in
  const k = w.v2?.honest ? undefined : cornerOf(w); if (k && k.hood === old && !busy(w) && !ownPlaces(w).some((v) => v.hood === old)) { k.hood = to; out.push(`People will come to you at your table in ${name} from now on.`); }
  const lord = holder(w, to), o = mine(w);
  if (lord && o) {
    const n = 2 + coming.length + h.bunk.length; (lord.grudges ??= {})[o.id] = (lord.grudges[o.id] ?? 0) + Math.min(9, n);
    out.push(`${cap(lord.name)} ${/s$/.test(lord.name) ? 'hold' : 'holds'} most of ${name}. Somebody was across the road all afternoon, counting ${coming.length ? 'hats' : 'chairs'}.`);
  }
  // the ones who thought that they'd be asked
  const hurt = circle(w).filter((q) => q.hood === old && !coming.includes(q) && !h.no[q.id] && free(w, q) && loyalty(w, q.id, y.id) > 30).slice(0, 2);
  for (const q of hurt) remember(w, q.id, y.id, { kind: 'slight', act: 'v2_hm_left', w: 3, stack: 700 });
  if (hurt.length) out.push(`${list(hurt.map(nm))} heard about it in ${was}, from the man with the cart.`);
  note(w, `${nm(y)} has left ${was}, and lives in ${name} now${coming.length ? `, and ${coming.length === 1 ? nm(coming[0]) : `${coming.length} others`} went too` : ''}.`, [y, ...coming.slice(0, 3)], 2, true, `${y.first} ${y.last} has moved to ${name}`, 'homes');
  return out.join('\n\n');
}

acts('hm', {
  go: {
    label: (z, t) => `Move to ${z.w.hoods[t]?.name ?? ''}`, hours: 3, price: (z, t) => costOf(z.w, t), tip: 'You can move whenever you like. Your household and whoever sleeps in your bunk room come with you, and so does anybody who has said that they would.',
    hint: (z, t) => { const n = willCome(z.w, t).length, l = holder(z.w, t); return `${n ? `${n} would come with you. ` : 'Nobody has said that they\'d come with you yet. '}${l && z.o ? `${cap(l.name)} wouldn't like it.` : 'The street would have to get to know you.'}`; },
    can: (z, t) => (!z.w.hoods[t] || t === z.me.hood ? '' : !isOpen(z.w, t) ? 'There\'s nothing there to live in.' : undefined), run: (z, t) => move(z, t),
  },
  ask: {
    label: (z, t) => { const p = who(z, t); return p ? `Ask ${him(p)} to come` : ''; }, tip: 'Whoever says yes goes when you go. If you live there already, they come now. They decide by what they think of you, who they\'d have to bring, what they\'d be leaving and whose ground it is.',
    hint: (z, t) => { const p = who(z, t); return p ? mindOf(z.w, p, at(t)).word + '.' : ''; }, hours: 1,
    can: (z, t) => {
      const p = who(z, t), h = homesOf(z.w); if (!p || !z.w.hoods[at(t)]) return ''; const same = at(t) === z.me.hood;
      return p.hood === at(t) || h.coming[p.id] === at(t) || h.bunk.includes(p.id) ? '' : !free(z.w, p) ? `${He(p)} isn't in a position to go anywhere.` : z.w.day - (h.no[p.id] ?? -999) < 30 ? `${He(p)} has said no. Give it a month.` : same || isOpen(z.w, at(t)) ? undefined : '';
    },
    subs: (z, t) => { const p = who(z, t); return !p ? [] : [{ key: 'ask', label: 'Just ask', hint: 'It costs nothing.' }, { key: 'cart', label: `Pay for the move: ${$(era(z.w, CART))}`, hint: 'The cart, and the first month.' }, ...(bedFor(z.w, p) && beds(z.w) > 0 ? [{ key: 'bed', label: 'Offer a bed in your bunk room', hint: `${beds(z.w)} free.` }] : [])]; },
    run: (z, t, how) => {
      const { w, c } = z, p = who(z, t)!, to = at(t), h = homesOf(w), n = era(w, CART); if (how === 'cart' && z.me.wealth < n) return `You haven't got ${$(n)}.`;
      const m = mindOf(w, p, to, how === 'cart' ? 5 : how === 'bed' ? 7 : 0), name = w.hoods[to].name;
      if (m.n < NEEDED) { h.no[p.id] = w.day; const why = [...m.notes].sort((a, b) => a.n - b.n)[0]; return another(c, 'v2:wontmove', [`${nm(p)} looked at the wall for some time. "What would I do in ${name}?" ${he(p)} said. ${why && why.n < 0 ? `(${why.t}.)` : ''}`, `"I'd come and see you," said ${nm(p)}. "On Sundays." ${why && why.n < 0 ? `(${why.t}.)` : ''}`, `${nm(p)} said that ${he(p)} would think about it, and ${he(p)} has thought about it, and no. ${why && why.n < 0 ? `(${why.t}.)` : ''}`]).trim(); }
      if (how === 'cart') pay(w, -n, `the cart, for ${nm(p)}`); delete h.no[p.id];
      if (how === 'bed') { h.bunk.push(p.id); if (to !== z.me.hood) return `${nm(p)} is in the bunk room from tonight, and will come along when you go to ${name}.`; settle(w, p, to, 'for a bed at yours'); return `${nm(p)} came at nine with a bag and a pillow. ${He(p)} has the one by the window.`; }
      if (to === z.me.hood) { settle(w, p, to, 'to be near you'); return `${another(c, 'v2:nearyou', [`"Is there a baker?" said ${nm(p)}. There's a baker.`, `${nm(p)} came to look on Thursday, and brought the bed on Friday.`, `${nm(p)} opened all the taps and then shut them, and said that it'd do.`])} ${He(p)} lives ${addressOf(w, p).replace(/^.*? (at|behind) /, '$1 ')} now${household(w, p).length > 1 ? ', with everybody' : ''}.`; }
      h.coming[p.id] = to; const many = household(w, p).length > 1; return `${another(c, 'v2:willmove', [`"${name}," said ${nm(p)}, and tried it again.`, `${nm(p)} asked what the rent was, and then ${he(p)} asked again.`, `${nm(p)} said that ${he(p)}'d been meaning to throw out the table anyway.`, `"Who else is going?" said ${nm(p)}. You told ${him(p)}.`, many ? `${nm(p)} will have to tell them at home. ${He(p)} went off to do it, and came back for ${he(p) === 'he' ? 'his' : 'her'} hat.` : `${nm(p)} owns two shirts and a saucepan. It won't be a long job.`])} ${He(p)}'ll come when you go.`;
    },
  },
  stay: { label: (z, t) => { const p = P(z.w, t); return p ? `Tell ${him(p)} not to pack` : ''; }, hint: 'You\'ve changed your mind about it.', can: (z, t) => (homesOf(z.w).coming[t] === undefined ? '' : undefined), run: (z, t) => { delete homesOf(z.w).coming[t]; return `${nm(P(z.w, t))} hadn't started.`; } },
});
acts('hb', {
  in: {
    label: 'Give somebody a bed', hint: (z) => `${beds(z.w)} free.`, hours: 1, tip: 'Soldiers and associates under you, with nobody of their own to bring. They eat at your table, get closer to you and to each other, and stand between you and whoever comes to the door. When one of them is wanted, the police look at your windows too.',
    can: (z) => (!beds(z.w) ? '' : undefined), subs: (z) => circle(z.w).filter((p) => bedFor(z.w, p) && free(z.w, p) && mindOf(z.w, p, z.me.hood, 7).n >= NEEDED).slice(0, 14).map((p) => ({ key: String(p.id), label: nm(p), hint: `Lives in ${z.w.hoods[p.hood].name}.` })),
    run: (z, _t, k) => { const p = P(z.w, Number(k))!; bunkIn(z.c, p); return anew(z.c, 'v2:bunkin', ['came at nine with a bag and a pillow, and has the one by the window.', 'has hung a coat on the end nail. That\'s that, then.', 'ate two suppers, and was asleep by ten with both shoes on.']).replace(/^/, `${nm(p)} `); },
  },
  out: { label: (z, t) => { const p = P(z.w, t); return p ? `Tell ${him(p)} to find a room` : ''; }, hint: 'It would be somewhere near.', can: (z, t) => (homesOf(z.w).bunk.includes(t) ? undefined : ''), run: (z, t) => { const p = P(z.w, t)!; bunkOut(z.w, t); remember(z.w, t, z.me.id, { kind: 'slight', act: 'v2_hm_out', w: 4 }); return `${nm(p)} folded the blanket, and has a room ${addressOf(z.w, p).replace(/^.*? (at|behind) /, '$1 ')}.`; } },
});
export function bunkIn(c: Ctx, p: Person) { const { w } = c, h = homesOf(w), y = me(w); if (h.bunk.includes(p.id)) return; h.bunk.push(p.id); if (p.hood !== y.hood) settle(w, p, y.hood, 'for a bed at yours'); remember(w, p.id, y.id, { kind: 'debt', act: 'v2_hm_bed', w: 8, stack: 900 }); }
export const bunkOut = (w: World, id: number) => { const h = homesOf(w); h.bunk = h.bunk.filter((x) => x !== id); };
