// A family's money, and whose name it's in. He puts it where nobody would look, in the name of somebody real. Then that somebody goes on
// living in the city: they quarrel, they're arrested, they die, and he's the only one who knows what's theirs and what isn't.
import { dayOf } from '../../calendar';
import { his, nm } from '../../text';
import { age, remember, siblings } from '../../world';
import { acts, boss, era, free, isAlive, isInside, lim, me, nid, P, pay, raise, tell, yearOf, $, type Ctx, type Outfit, type Person, type World, type Z } from '../kit';
import { booksOf } from './state';
import type { PotV2 } from './types';

/** What it can be, and what it looks like from the street. `safe` is how well it keeps; `yields` is what it makes in a year. */
export const KEEPS: Record<string, { label: string; hint: string; safe: number; yields: number; from?: number }> = {
  house: { label: 'A row of houses', hint: 'It keeps well, and pays a little. Tenants talk.', safe: 0.95, yields: 0.05 }, shop: { label: 'Half of a business', hint: 'It pays better. The other half has a mouth.', safe: 0.86, yields: 0.1 },
  shares: { label: 'Shares', hint: 'It could double. It could be 1929.', safe: 0.7, yields: 0.12 }, box: { label: 'A box at a bank', hint: 'It does nothing at all, and very quietly.', safe: 1, yields: 0 }, abroad: { label: 'A company on an island', hint: 'It has a brass plate, and a cat.', safe: 0.9, yields: 0.08, from: 1948 },
};
export const familyOf = (w: World) => booksOf(w)?.family;
const outfit = (w: World): Outfit | undefined => { const f = familyOf(w), o = f && w.outfits[f.outfit]; return o && !o.dissolved ? o : undefined; };
/** Whose names could be used: the boss's own people, his own, and somebody with nothing to lose. None of them is in the life. */
export function holders(w: World): { p: Person; t: string }[] {
  const o = outfit(w), b = boss(w, o), you = me(w), out: { p: Person; t: string }[] = [], add = (p: Person | undefined, t: string) => { if (p && free(w, p) && p.outfitId === null && age(w, p) >= 19 && p.id !== you.id && !out.some((x) => x.p.id === p.id) && !familyOf(w)!.pots.some((x) => x.who === p.id)) out.push({ p, t }); };
  if (b) { add(P(w, b.spouse), 'Married to the boss. It\'s the first place that anybody would look.'); for (const x of siblings(w, b)) add(x, `The boss's own ${x.sex === 'm' ? 'brother' : 'sister'}. Has never asked what the forms were.`); for (const k of b.children) add(P(w, k), `The boss's ${w.people[k].sex === 'm' ? 'son' : 'daughter'}. It'd be theirs one day in any case.`); }
  add(P(w, you.spouse), 'You\'re married to them. You\'d never have to wonder what they were thinking.'); for (const x of siblings(w, you)) add(x, `Your own ${x.sex === 'm' ? 'brother' : 'sister'}. They\'d do it if you asked. That\'s the trouble with it.`);
  const quiet = Object.values(w.people).filter((p) => ['priest', 'teacher', 'retired', 'seamstress'].includes(p.role) && p.hood === you.hood && p.houseId !== you.houseId).slice(0, 14).sort((a, z) => (a.id * 7919) % 101 - (z.id * 7919) % 101); for (const p of quiet.slice(0, 2)) add(p, p.role === 'priest' ? 'A priest. Nobody asks a priest, and he won\'t ask you.' : 'Keeps canaries, and pays the rent on the day. Nobody has ever looked twice.');
  return out.slice(0, 6);
}
export const total = (w: World) => (familyOf(w)?.pots ?? []).reduce((a, x) => a + x.n, 0);
/** They start to trust him with it. Every so often there is more. */
export function drop(c: Ctx) { const { w } = c, f = familyOf(w)!; f.drop = era(w, 700 + c.rng.int(0, 9) * 150 + f.trust * 14); }
acts('bn', {
  put: {
    label: (z) => `Put ${$(familyOf(z.w)?.drop ?? 0)} in somebody's name`, hint: 'It\'s in a laundry bag, under your desk. Choose who it belongs to from now on.', hours: 3, tip: 'The money becomes theirs on paper: a house, half of a shop, a box at a bank. They\'re real people. If one of them dies, marries, or is arrested, you\'re the one who has to put it right.',
    can: (z) => (!familyOf(z.w) ? '' : !familyOf(z.w)!.drop ? '' : undefined), subs: (z) => holders(z.w).flatMap(({ p, t }) => [{ key: String(p.id), label: nm(p), hint: t }]),
    run: (z, _t, a) => { const { w } = z, f = familyOf(w)!, p = P(w, Number(a))!, k = z.rng.weighted(Object.entries(KEEPS).filter(([, x]) => (x.from ?? 0) <= yearOf(w.day)), ([, x]) => x.safe)![0]; f.pots.push({ id: nid(w), who: p.id, what: k, n: f.drop!, d: w.day }); const n = f.drop!; f.drop = undefined; f.trust = lim(f.trust + 6); pay(w, Math.round(n * 0.04), 'for finding somebody to own it'); remember(w, p.id, me(w).id, { kind: 'esteem', act: 'v2_books_name', w: 8 }); return `${nm(p)} signed in four places, and asked if there was anything to pay. You said that there wasn't. It's ${KEEPS[k].label.toLowerCase()} now, and it's ${p.sex === 'm' ? 'his' : 'hers'}, as far as anybody could tell. You got ${$(n * 0.04)} for it.`; },
  },
  skim: {
    label: 'Keep a little of it back', hint: 'You\'re the only one who knows what it comes to. So far.', hard: true, hours: 1, tip: 'Three in every hundred goes to you. The boss counts now and then, in his own way, and the more you have kept, the likelier it is that he sees it.',
    can: (z) => (!familyOf(z.w)?.pots.length ? '' : z.w.day - (booksOf(z.w)!.had.skim ?? -999) < 300 ? 'You\'ve done it once this year.' : undefined),
    run: (z) => { const { w } = z, f = familyOf(w)!, n = Math.round(total(w) * 0.03); booksOf(w)!.had.skim = w.day; for (const x of f.pots) x.n = Math.round(x.n * 0.97); f.kept += n; pay(w, n, 'a little of it'); return `It was ${$(n)}. You wrote it down under repairs. You've read other people's repairs for years, and you knew just what this one looked like.`; },
  },
});
export function namesMonth(c: Ctx) {
  const { w, rng } = c, f = familyOf(w), b = booksOf(w)!; if (!f) return; const o = outfit(w), top = boss(w, o);
  if (!o) { b.family = undefined; if (f.pots.length) tell(c, 'Nobody is asking for it', `There isn't a family any more. There's ${$(total(w))}, in ${f.pots.length === 1 ? 'one name' : `${f.pots.length} names`}, and you're the only one who knows. You waited a month for somebody to come. Then you wrote to all of them and told them that what they'd signed was theirs. ${nm(P(w, f.pots[0].who)!)} thought that it was a trick.`); return; }
  if (!top || !isAlive(top)) return; // they haven't settled on anybody yet
  if (w.player.auto) { f.boss = top.id; return; }
  // the old man has gone, and the new one wants to know what there is
  if (top.id !== f.boss) { const was = f.boss; f.boss = top.id; if (f.pots.length && top.id !== me(w).id) { raise(c, 'v2_b_count', { who: top.id, was, n: total(w) }); return; } }
  for (const x of f.pots) { const k = KEEPS[x.what]; x.n = Math.round(x.n * (1 + k.yields / 12 + (rng.next() - 0.5) * (1 - k.safe) * 0.12)); }
  if (yearOf(w.day) === 1929 && w.day >= dayOf(1929, 10, 1) && !b.had.black) { b.had.black = w.day; const sh = f.pots.filter((x) => x.what === 'shares'); for (const x of sh) x.n = Math.round(x.n * 0.25); if (sh.length) f.trust = lim(f.trust - 30); }
  const gone = f.pots.find((x) => !x.asked && (!isAlive(P(w, x.who)) || isInside(w, P(w, x.who)!))); if (gone) { gone.asked = true; const p = P(w, gone.who)!, heir = [P(w, p.spouse), ...p.children.map((q) => P(w, q)), ...siblings(w, p)].find((q) => q && free(w, q) && age(w, q) > 17 && q.id !== me(w).id); if (p.died !== undefined && heir) raise(c, 'v2_b_holder', { who: heir.id, dead: p.id, pot: gone.id, n: gone.n, what: gone.what }); else if (p.died === undefined) raise(c, 'v2_b_taken', { who: p.id, pot: gone.id, n: gone.n }); else back(w, gone.id); return; }
  if (f.drop === undefined && w.day - (b.had.drop ?? -999) > 240 && f.pots.length < 7 && rng.chance(0.3)) { b.had.drop = w.day; drop(c); if (top.id !== me(w).id) tell(c, 'There\'s a laundry bag under your desk', `It wasn't there at lunch. It's tied at the neck with a bootlace, and there's ${$(f.drop!)} in it. ${nm(top)} doesn't need to tell you what it's for. It has to be somebody's by the end of the month, and it can't be ${his(top)}${top.sex === 'm' ? '' : 's'}.`); }
}
/** Whoever the money belongs to, if some of it has been kept back, and how likely he is to look at the repairs in a month. */
export function counting(w: World): { who: number; n: number; often: number } | undefined {
  const f = familyOf(w), top = boss(w, outfit(w)); return f && f.kept > 0 && isAlive(top) && top.id !== me(w).id ? { who: top.id, n: f.kept, often: Math.min(0.055, (f.kept / Math.max(1, total(w))) * 0.33) } : undefined;
}
/** It isn't in that name any more. */
export function back(w: World, id: number): PotV2 | undefined { const f = familyOf(w), i = f?.pots.findIndex((x) => x.id === id) ?? -1; return i < 0 ? undefined : f!.pots.splice(i, 1)[0]; }
