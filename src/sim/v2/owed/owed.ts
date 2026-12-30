// Money with names on. What he's owed, what he owes, and what he's looking after for somebody. Nothing here has a rate of interest: what it
// costs is what people think, and what they can be asked to do.
import { heard, unheard } from '../../again';
import { dateOf, fmtMonth } from '../../calendar';
import { director } from '../../director';
import { Caller, type Offer } from '../../directors/caller';
import { He, he, him, his, nm } from '../../text';
import { age, remember, siblings } from '../../world';
import { acts, anew, boss, cap, era, free, isAlive, isInside, lim, me, members, mine, offers, P, pay, raise, $, type Ctx, type Part, type Person, type World, type Z } from '../kit';
import { side } from '../honest/state';
import { kindnessOf } from './data/kinds';
import { LENDER, LENDERS } from './data/lenders';
import { LATE, PAID, REASON, REASONS, type Reason } from './data/reasons';
import { TINS } from './data/tins';
import { about, fill, inBook, jot, owedNow, owedOf, person } from './kit';
import { ASK, BACK, HOLD, SOLD, sumOf, THEIRS } from './letters';
import type { BorrowedV2, LentV2 } from './types';

// ---------------------------------------------------------------- who comes, and why

/** Whether it's so, when what somebody wants money for has somebody else in it. */
const KIN: Record<NonNullable<Reason['kin']>, (w: World, p: Person) => boolean> = {
  sister: (w, p) => siblings(w, p).some((q) => isAlive(q) && q.sex === 'f' && age(w, q) > 17 && age(w, q) < 50 && !person(w, q.spouse)), abroad: (w, p) => !P(w, p.mother),
  son: (w, p) => p.children.some((k) => { const q = person(w, k); return q?.sex === 'm' && age(w, q) > 3 && age(w, q) < 13; }), girl: (w, p) => p.children.some((k) => { const q = person(w, k); return q?.sex === 'f' && age(w, q) > 6 && age(w, q) < 18; }),
};
/** Somebody who'd ask him. They know him, or they know somebody who does. Nobody asks twice in three years, and it's for something that he hasn't heard about lately. */
export function asks(c: Ctx): Offer | undefined {
  const { w, rng } = c, { y, m } = dateOf(w.day), { had } = owedNow(w), p = about(c, (q) => q.houseId !== me(w).houseId && q.outfitId === null && age(w, q) >= 20 && age(w, q) < 66 && q.hood === me(w).hood && q.role !== 'child' && q.wealth < era(w, 260) && w.day - (had[`ask:${q.id}`] ?? -9999) > 1100); if (!p) return undefined;
  const all = REASONS.filter((x) => (!x.years || (y >= x.years[0] && y <= x.years[1])) && (!x.cold || m > 9 || m < 3) && (!x.men || p.sex === 'm' || y >= x.men) && age(w, p) >= (x.from ?? 0)), one = (l: Reason[]) => { const t = unheard(c, 'od:why', l.map((x) => x.says)); return l.find((x) => x.says === t)!; };
  let r = one(all); const bent = rng.chance(r.bent); if (!bent && r.kin && !KIN[r.kin](w, p)) r = one(all.filter((x) => !x.kin || KIN[x.kin](w, p)));
  return { kind: 'v2_d_ask', with: { who: p.id, key: r.key, bent: bent ? 'yes' : 'no', sum: sumOf(w, r.key), asked: 'no' }, taken: () => { had.asked = had[`ask:${p.id}`] = w.day; heard(w, 'od:why', all.map((x) => x.says), r.says); } };
}
/** Somebody who has some, and would rather that somebody else had it. The reason is the one that he has waited longest for. */
export function brings(c: Ctx): Offer | undefined {
  const { w, rng } = c, o = mine(w), not = inBook(w), { had } = owedNow(w), l: Person[] = (o ? members(w, o) : Object.values(w.people).filter((q) => isAlive(q) && q.hood === me(w).hood && q.outfitId === null && q.houseId !== me(w).houseId)).filter((q) => free(w, q) && !not.has(q.id) && q.id !== o?.boss && age(w, q) > 22 && age(w, q) < 70), some = rng.shuffle([...l]).slice(0, 8);
  for (const t of rng.shuffle([...TINS]).sort((a, b) => (had[`t:${a.key}`] ?? 0) - (had[`t:${b.key}`] ?? 0))) for (const p of some) {
    const mate = person(w, p.spouse), kid = p.children.map((k) => person(w, k)).find((k) => k && (t.child ? k.sex === t.child.sex && age(w, k) >= t.child.age[0] && age(w, k) <= t.child.age[1] && !(t.child.sex === 'f' && person(w, k.spouse)) : age(w, k) > 17)), to = t.to === 'mate' ? mate : t.to === 'child' ? kid : t.to === 'mother' ? person(w, p.mother) : t.to === 'sibling' ? siblings(w, p).find((q) => isAlive(q) && q.id !== me(w).id && age(w, q) > 27) : Object.values(w.people).find((q) => isAlive(q) && q.sex !== p.sex && q.houseId !== p.houseId && q.outfitId === null && Math.abs(age(w, q) - age(w, p)) < 12 && age(w, q) > 19 && !not.has(q.id) && q.id !== me(w).id);
    if (!to || to.id === me(w).id || (t.key === 'wife' && !mate)) continue; return { kind: 'v2_d_hold', with: { who: p.id, to: to.id, key: t.key, sum: era(w, rng.int(180, 620)) }, taken: () => { had.brought = had[`t:${t.key}`] = w.day; } };
  }
  return undefined;
}
/** Has them come today, whatever the month is like. False if there's nobody. */
export function now(c: Ctx, x: Offer | undefined): boolean { if (!x) return false; x.taken?.(c); return director.bring(c, x.kind, x.with ?? {}); }
/** Whoever would like to borrow some this month, and whoever would like some looked after, for the Director to choose from. */
export const MONEY_CALLS = new Caller('money between people', {
  offers: (c) => {
    const { w, rng } = c, o = owedOf(w), you: Person | undefined = me(w); if (!o || !free(w, you) || age(w, you) < 19) return [];
    return [
      you.wealth > era(w, 220) && w.day - (o.had.asked ?? -9999) > 200 && o.lent.length < 6 && rng.chance(0.145) ? asks(c) : undefined,
      w.day - (o.had.brought ?? -9999) > 700 && o.tins.length < 3 && rng.chance(0.055) ? brings(c) : undefined,
    ].filter((x) => x !== undefined);
  },
});

// ---------------------------------------------------------------- the month

const owesNow = (w: World) => owedOf(w)?.owes ?? [];
function month(c: Ctx) {
  const { w, rng } = c, you: Person | undefined = me(w); if (!you || w.player.auto) return; const o = owedNow(w);
  for (const l of [...o.lent]) {
    const p = P(w, l.id); if (!isAlive(p)) { o.lent = o.lent.filter((x) => x !== l); jot(w, `${p ? nm(p) : 'Somebody'} has died, and owed you ${$(l.left)}.`); continue; } if (isInside(w, p) || l.due > w.day) continue;
    const odds = lim((l.bent ? 0.34 : 0.84) - l.late * 0.08, 0.06, 0.95);
    if (rng.chance(odds)) { const n = Math.min(l.left, l.sum / 10); l.left -= n; l.late = 0; pay(w, n, `${p.first}, paying it back`); if (l.left < 1) { o.lent = o.lent.filter((x) => x !== l); remember(w, p.id, you.id, { kind: 'esteem', act: 'v2_d_all_paid', w: 8 }); side(w, 'street', 3); o.had[`paid:${p.id}`] = w.day; jot(w, fill(anew(c, 'od:paid', PAID), p)); } }
    else { l.late++; jot(w, l.late === 1 ? fill(anew(c, 'od:late', LATE), p) : l.late === 3 && l.bent ? `It wasn't for ${REASON[l.why].for_}. It was ${REASON[l.why].real}.` : `${p.first} is ${l.late} months behind.`); if (l.late === 3 && l.bent) l.knows = true; }
  }
  for (const b of [...o.owes]) {
    const p = P(w, b.id), L = LENDER[b.k]; if (!isAlive(p)) { o.owes = o.owes.filter((x) => x !== b); jot(w, `${p ? nm(p) : 'Whoever lent it to you'} has died. Nobody else knows what you owed.`); continue; }
    if (you.wealth >= b.pays) { pay(w, -b.pays, `${p.first}, by the month`); b.left -= b.pays; b.late = 0; if (b.left < 1) { o.owes = o.owes.filter((x) => x !== b); remember(w, p.id, you.id, { kind: 'esteem', act: 'v2_d_all_paid', w: 9 }); jot(w, `You don't owe ${nm(p)} anything any more.`); } }
    else { b.late++; jot(w, L.late(c, p, b.late)); }
    if (L.sells && b.late > 0 && o.owes.includes(b) && rng.chance(L.sells * b.late)) { const s = about(c, (q) => LENDER.shark.is(w, q)); if (s && b.k !== 'shark') { b.was = b.id; b.id = s.id; b.k = 'shark'; raise(c, 'v2_d_sold', { who: s.id }); } }
  }
  for (const t of [...o.tins]) {
    const p = P(w, t.id); if (!p) { o.tins = o.tins.filter((x) => x !== t); continue; }
    if (!isAlive(p)) { if (!w.pending.some((e) => e.kind === 'v2_d_theirs')) raise(c, 'v2_d_theirs', { dead: t.id }); } else if (t.until <= w.day && free(w, p) && !w.pending.some((e) => e.kind === 'v2_d_back')) { t.until = w.day + 120; raise(c, 'v2_d_back', { who: p.id }); }
  }
}

// ---------------------------------------------------------------- what can be pressed

const L_ = (z: Z, id: number): LentV2 | undefined => owedOf(z.w)?.lent.find((x) => x.id === id), B_ = (z: Z, id: number): BorrowedV2 | undefined => owesNow(z.w).find((x) => x.id === id), T_ = (z: Z, id: number) => owedOf(z.w)?.tins.find((x) => x.id === id);
const gone = (z: Z, l: LentV2) => { const o = owedNow(z.w); o.lent = o.lent.filter((x) => x !== l); };
const lenders = (w: World) => { const not = inBook(w); return LENDERS.flatMap((l) => { const p = Object.values(w.people).filter((q) => isAlive(q) && free(w, q) && !not.has(q.id) && age(w, q) >= 21 && l.is(w, q)).sort((a, b) => (b.hood === me(w).hood ? 1 : 0) - (a.hood === me(w).hood ? 1 : 0) || b.wealth - a.wealth || a.id - b.id)[0]; return p ? [{ l, p }] : []; }); };
acts('od', {
  work: { label: 'Take it out in something else', hint: 'There are things that somebody can do for you that you can\'t buy.', hours: 1, tip: 'What people can do depends on what they do all day. It settles all of what they owe, however much it was.', can: (z, id) => { const l = L_(z, id); return !l ? '' : free(z.w, P(z.w, id)) ? undefined : 'Not where they are now.'; }, subs: (z, id) => { const p = P(z.w, id)!, k = kindnessOf(z.c, p); return [{ key: 'yes', label: k.label, hint: k.hint.replace(/^He |\bhe\b/g, (x) => (x === 'he' ? he(p) : `${He(p)} `)).replace(/\bhis\b/g, his(p)) }]; },
    run: (z, id) => { const l = L_(z, id)!, p = P(z.w, id)!, t = kindnessOf(z.c, p).does(z.c, p); gone(z, l); jot(z.w, `${nm(p)} did something for you, and doesn't owe you anything.`); return t; } },
  wait: { label: 'Give them until the spring', hint: 'They won\'t have to cross the road for a while.', can: (z, id) => { const l = L_(z, id); return l?.late ? undefined : ''; }, run: (z, id) => { const l = L_(z, id)!, p = P(z.w, id)!; l.due = z.w.day + 100; l.late = 0; remember(z.w, id, z.me.id, { kind: 'debt', act: 'v2_d_waited', w: 9 }); return `You said that there wasn't any hurry. ${nm(p)} breathed out. ${He(p)} had been holding it since about November.`; } },
  press: { label: 'Go round and sit in their kitchen', hint: 'You don\'t have to say anything.', hours: 1, can: (z, id) => { const l = L_(z, id); return l?.late ? undefined : ''; }, tip: 'They\'ll find some of it. You\'ll see where from.', run: (z, id) => { const l = L_(z, id)!, p = P(z.w, id)!, n = Math.min(l.left, l.sum * 0.3); l.left -= n; l.late = 0; l.due = z.w.day + 31; pay(z.w, n, `${p.first}, in the kitchen`); remember(z.w, id, z.me.id, { kind: 'humiliation', act: 'v2_d_kitchen', w: 11 }); side(z.w, 'street', -5); if (l.left < 1) gone(z, l); return `You sat there with your hat on your knee. Somebody put a plate in front of you. After a while ${nm(p)} went into the other room, and you heard a clock being taken off a shelf. It came to ${$(n)}.`; } },
  forget: { label: 'Tell them to forget it', hint: 'They won\'t.', can: (z, id) => (L_(z, id) ? undefined : ''), run: (z, id) => { const l = L_(z, id)!, p = P(z.w, id)!; gone(z, l); remember(z.w, id, z.me.id, { kind: 'debt', act: 'v2_d_forgot', w: Math.min(32, 14 + l.left / Math.max(1, era(z.w, 9))) }); side(z.w, 'street', 6); return `${He(p)} said that ${he(p)} couldn't let you. You said that you couldn't remember what it was for. ${He(p)} told you, at some length, and you both looked at the ground.`; } },
  sell: { label: 'Sell it to somebody else', hint: 'You\'d get six tenths, today. They\'d find out from him.', hard: true, tip: 'There are people who buy what other people are owed. They always get it back.', can: (z, id) => (L_(z, id) ? undefined : ''), run: (z, id) => { const l = L_(z, id)!, p = P(z.w, id)!; gone(z, l); pay(z.w, l.left * 0.6, `${p.first}'s debt, sold`); remember(z.w, id, z.me.id, { kind: 'wound', act: 'v2_d_sold_me', w: 20 }); side(z.w, 'street', -9); p.health = Math.max(20, p.health - 8); jot(z.w, `Somebody saw ${p.first} on Thursday, with ${his(p)} arm in a scarf.`); return `He gave you ${$(l.left * 0.6)} and asked for the address. You wrote it down for him. You'd have thought that you'd have to be asked twice.`; } },
  borrow: { label: 'Borrow from somebody', hint: 'Not a bank. Somebody who knows you.', hours: 1, tip: 'They all lend different amounts, and none of them wants quite the same thing for it. You pay it back every month. When you can\'t, you\'ll find out who they are.', can: (z) => (owesNow(z.w).length >= 3 ? 'You owe enough people.' : lenders(z.w).length ? undefined : 'You don\'t know anybody who has any.'),
    subs: (z) => lenders(z.w).map(({ l, p }) => ({ key: `${l.key}:${p.id}`, label: `${nm(p)}: ${$(era(z.w, l.sum))}`, hint: `${l.label}. ${l.key === 'widow' ? l.wants : l.wants.replace(/\bHe\b/g, He(p)).replace(/\bhe\b/g, he(p))} You'd pay ${$(era(z.w, l.sum) * (1 + l.more) / l.months)} a month, for ${l.months} months.` })),
    run: (z, _t, a) => { const [k, id] = a.split(':'), l = LENDER[k], p = P(z.w, Number(id)); if (!l || !p) return ''; const n = era(z.w, l.sum), all = n * (1 + l.more); owedNow(z.w).owes.push({ id: p.id, k, sum: n, left: all, since: z.w.day, pays: all / l.months, late: 0 }); pay(z.w, n, `from ${nm(p)}`); remember(z.w, z.me.id, p.id, { kind: 'debt', act: 'v2_d_lent', w: 10 }); return l.gives(p); } },
  clear: { label: 'Pay all of it', hint: 'Today, in one go.', price: (z, id) => Math.round(B_(z, id)?.left ?? 0), can: (z, id) => (B_(z, id) ? undefined : ''), run: (z, id) => { const o = owedNow(z.w), b = B_(z, id)!, p = P(z.w, id)!; o.owes = o.owes.filter((x) => x !== b); remember(z.w, id, z.me.id, { kind: 'esteem', act: 'v2_d_all_paid', w: 12 }); return b.k === 'boss' ? `${nm(p)} looked at the money, and then at you. "You didn't have to do that," ${he(p)} said. ${He(p)} was sorry that you had.` : `${nm(p)} was so surprised that ${he(p)} gave you some of it back.`; } },
  dip: { label: 'Take some of it', hint: 'Only until Friday.', hard: true, tip: 'Nobody will know, unless it isn\'t there when it\'s wanted. You can put it back whenever you like. People don\'t say when they\'re coming.', can: (z, id) => { const t = T_(z, id); return !t ? '' : t.sum - t.dipped < 1 ? 'There\'s only the rubber band.' : undefined; }, subs: (z, id) => { const t = T_(z, id)!, l = t.sum - t.dipped; return [0.25, 0.5, 1].map((q) => ({ key: String(q), label: $(l * q), hint: q === 1 ? 'All of it.' : '' })); }, run: (z, id, a) => { const t = T_(z, id)!, n = Math.round((t.sum - t.dipped) * Number(a)); t.dipped += n; pay(z.w, n, 'out of a tin'); return 'You put the lid back on and then the board, and then you put the chair back. You did it all rather quietly, though there was nobody in the house.'; } },
  mend: { label: 'Put it back', hint: 'All that you took.', price: (z, id) => T_(z, id)?.dipped ?? 0, can: (z, id) => (T_(z, id)?.dipped ? undefined : ''), run: (z, id) => { T_(z, id)!.dipped = 0; return 'They aren\'t the same notes. These are newer. You rubbed them between your hands for a time.'; } },
});

// ---------------------------------------------------------------- the page

export function owedView(z: Z) {
  const { w } = z, o = owedOf(w), when = (d: number) => fmtMonth(d);
  return {
    lent: (o?.lent ?? []).filter((l) => isAlive(P(w, l.id))).map((l) => ({ id: l.id, for_: l.knows ? `${cap(REASON[l.why].for_)}, or so you were told` : cap(REASON[l.why].for_), left: Math.round(l.left), sum: Math.round(l.sum), late: l.late, word: isInside(w, P(w, l.id)!) ? 'Is in prison' : l.due > w.day + 35 ? 'Has until later in the year' : l.late > 2 ? 'Has stopped opening the door' : l.late ? 'Is behind' : 'Pays by the month', acts: offers(z, l.id, 'od.work', 'od.wait', 'od.press', 'od.forget', 'od.sell') })),
    owes: (o?.owes ?? []).filter((b) => isAlive(P(w, b.id))).map((b) => ({ id: b.id, label: LENDER[b.k].label, left: Math.round(b.left), pays: Math.round(b.pays), late: b.late, was: b.was, acts: offers(z, b.id, 'od.clear') })),
    tins: (o?.tins ?? []).filter((t) => P(w, t.id)).map((t) => ({ id: t.id, sum: Math.round(t.sum), short: Math.round(t.dipped), since: when(t.since), told: t.told, acts: offers(z, t.id, 'od.dip', 'od.mend') })), acts: offers(z, 0, 'od.borrow'), log: [...(o?.log ?? [])].reverse().slice(0, 8),
  };
}
export const owed: Part = {
  key: 'owed', wire: () => { director.add(ASK, HOLD, BACK, THEIRS, SOLD); director.hire(MONEY_CALLS); }, month, pages: { owed: owedView },
  keep: (w) => { const o = owedOf(w); return o ? [...o.lent.map((x) => x.id), ...o.owes.flatMap((x) => [x.id, ...(x.was !== undefined ? [x.was] : [])]), ...o.tins.flatMap((x) => [x.id, x.to])] : []; },
};
void him; void boss;
