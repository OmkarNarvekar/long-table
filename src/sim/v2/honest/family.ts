// The family, in the shop. He can ask any relative who isn't in the other trade. Whether they'd come has reasons, and no dice: what they think
// of him, what they do now, and what he pays. They put up with more than a stranger would, and if it goes wrong it follows him home.
import { closeKin, feel, getRel, hatred, houseMembers, kinWord, remember, age } from '../../world';
import { ROLES } from '../../data/places';
import { He, he, his, him, nm } from '../../text';
import { known } from '../../somebody';
import { acts, anew, era, free, isAlive, lim, me, P, pay, has, skill, $, type Person, type World, type Z } from '../kit';
import { FAMILY } from './data/words';
import { POSTS } from './data/posts';
import { posted, suits } from './posts';
import { need, tradeOf } from './shop';
import { honestOf, jotShop, shopAt } from './state';
import type { HandV2, ShopV2 } from './types';

/** What somebody is to him, by blood or by marriage. Nothing, if they're no relation. */
export const kinTo = (w: World, p: Person): string | undefined => (p.id === w.player.charId ? undefined : kinWord(w, me(w), p) ?? (p.houseId === me(w).houseId ? 'family' : undefined));
/** Everybody he could call family, wherever they live and whatever their name is now. */
function relatives(w: World): Person[] {
  const you = me(w), all = new Set<Person>([you]); let edge = [you];
  for (let i = 0; i < 3; i++) { const next = edge.flatMap((p) => closeKin(w, p)).filter((p) => !all.has(p)); for (const p of next) all.add(p); edge = [...new Set(next)]; }
  for (const p of houseMembers(w, you.houseId)) all.add(p);
  return [...all].filter((p) => p !== you && isAlive(p) && !!kinTo(w, p));
}
/** Work that somebody might leave to stand in a shop. Nobody gives up a parish or a bench for it. */
const LEAVES = new Set(['homemaker', 'idle', 'retired', 'student', 'clerk', 'shopkeeper', 'baker', 'seamstress', 'dockworker', 'mechanic', 'undertaker', 'driver', 'waiter', 'teacher', 'laborer', 'factory', 'teamster', 'carpenter', 'bricklayer', 'waitress', 'cook', 'grocer', 'butcher', 'tailor', 'barber', 'hairdresser', 'doorman', 'watchman', 'maid', 'operator', 'nurse']);
const does = (p: Person) => (ROLES[p.role]?.label ?? p.role);

/** How good they'd be on the first day: years at the same trade count, and nothing else does much. */
const craftOf = (w: World, p: Person, s: ShopV2) => (p.role === tradeOf(s).role ? lim(38 + (age(w, p) - 20) * 0.8, 38, 72) : lim(18 + skill(p, 'acumen') * 0.7, 18, 32));

interface Mind { n: number; up: number; no?: string }
/** Would they? `up` is what they'd want in their hand first, in dollars of the day, and `no` is why not. */
export function mindOf(w: World, p: Person, s: ShopV2): Mind {
  const f = getRel(w, p.id, me(w).id)?.f ?? { affection: 14, trust: 12 }, sore = hatred(w, p.id, me(w).id), same = p.role === tradeOf(s).role;
  if (!LEAVES.has(p.role) && !same) return { n: 0, up: 0, no: `${He(p)} has work already (${does(p)}), and wouldn't leave it.` };
  if (w.venues.some((v) => v.proprietor === p.id)) return { n: 0, up: 0, no: `${He(p)} has a place of ${his(p)} own.` };
  const small = p.role === 'homemaker' && p.children.some((id) => { const k = P(w, id); return isAlive(k) && age(w, k) < 5; });
  const why: [number, string][] = [
    [f.affection * 0.5 + f.trust * 0.1 - sore * 0.6, `${He(p)} hasn't forgiven you for something.`],
    [[-14, 0, 12][s.wage], 'Everybody knows what you pay.'],
    [small ? -16 : 0, `${He(p)} has a small child at home.`],
    [p.hood === s.hood ? 0 : -6, `${He(p)} lives on the other side of the city.`],
    [has(p, 'proud') ? -8 : has(p, 'lonewolf') ? -10 : has(p, 'familyman') ? 8 : 0, `${He(p)} wouldn't work for family.`],
    [(s.name_ - 40) * 0.2, `${He(p)} has heard what people say about the shop.`],
  ];
  const n = 50 + why.reduce((a, [x]) => a + x, 0) + (same ? 10 : p.role === 'idle' ? 22 : ROLES[p.role]?.income ? -4 : 4);
  if (n >= 50) return { n, up: 0 };
  if (n >= 28) return { n, up: era(w, 10 + (50 - n) * 2) };
  return { n, up: 0, no: why.reduce((a, b) => (b[0] < a[0] ? b : a))[1] };
}
const taken = (w: World) => new Set(honestOf(w)!.shops.flatMap((s) => [...s.hands.map((h) => h.id), ...(s.keeper !== undefined ? [s.keeper] : [])]));
/** Whoever there is to ask, the likeliest first, and among them whoever knows the work. */
export function askable(w: World, s: ShopV2) {
  const busy = taken(w);
  return relatives(w).filter((p) => p.outfitId === null && p.rank === 'none' && p.role !== 'child' && free(w, p) && !busy.has(p.id) && age(w, p) >= 16 && age(w, p) < 70)
    .map((p) => ({ p, m: mindOf(w, p, s), craft: craftOf(w, p, s) })).sort((a, b) => Number(!!a.m.no) - Number(!!b.m.no) || b.craft - a.craft || b.m.n - a.m.n || a.p.id - b.p.id).slice(0, 9);
}
const small = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const bestAt = (w: World, h: HandV2) => POSTS.map((d) => ({ d, n: suits(w, h, d) })).reduce((a, b) => (b.n > a.n ? b : a)).d;

// ---------------------------------------------------------------- what it does to a month

/** What a month does to how they feel about the place. A relative takes low wages better, and minds more what he's like. */
export function gladMonth(w: World, s: ShopV2, h: HandV2): number {
  const p = P(w, h.id), kin = !!p && !!kinTo(w, p), short = s.hands.length < need(s) ? -1.2 : 0;
  if (!kin) return [-2.2, 0.2, 1.5][s.wage] + short + (55 - h.glad) * 0.03;
  const at = lim(58 + feel(w, h.id, me(w).id).affection * 0.25, 10, 85);
  if (h.glad < 25) remember(w, h.id, me(w).id, { kind: 'slight', act: 'v2_h_kin_kept', w: 2, stack: 400 });
  return [-1.1, 0.2, 1.5][s.wage] + short + (at - h.glad) * 0.03;
}
/** One of the family has had enough, and it doesn't stay in the shop. */
export function walksOut(w: World, s: ShopV2, p: Person): boolean {
  const kin = kinTo(w, p); if (!kin) return false;
  remember(w, p.id, me(w).id, { kind: 'slight', act: 'v2_h_kin_left', w: 9 });
  jotShop(w, `${nm(p)} has left ${s.name}. ${He(p)} is still ${kin === 'family' ? 'family' : `your ${kin}`}, and you'll hear about it at every table this year.`); return true;
}

// ---------------------------------------------------------------- asking

const at = (z: Z, t: number) => shopAt(z.w, t)!;
acts('hf', {
  ask: {
    label: 'Ask one of the family', hint: 'Somebody who\'s related to you, by blood or by marriage.', hours: 1,
    tip: 'Whether they\'d come depends on what they think of you, what they do now, what you pay and what people say about the shop. Somebody who isn\'t sure may want money first. If they\'ve done the same trade, they\'re good from the first day. A relative puts up with low wages for longer than a stranger. If you make one unhappy, they hold it against you at home as well. There\'s room for one more of the family than you could hire from the street.',
    can: (z, t) => { const s = shopAt(z.w, t); return !s ? '' : s.hands.length >= need(s) + 2 ? 'There isn\'t room behind the counter for anybody else.' : !askable(z.w, s).length ? 'There\'s nobody in the family to ask.' : undefined; },
    subs: (z, t) => { const s = at(z, t); return askable(z.w, s).map(({ p, m, craft }) => { const kin = kinTo(z.w, p)!, b = bestAt(z.w, { id: p.id, craft, glad: 50 });
      return { key: String(p.id), label: nm(p), hint: `${kin === 'family' ? 'Family' : `Your ${kin}`}. ${m.no ? `Would say no. ${m.no}` : `${p.role === tradeOf(s).role ? 'Knows the work already.' : 'Would have to learn the work.'} Best at ${small(b.label)}. ${m.up ? `Would want ${$(m.up)} first.` : 'Would come if you asked.'}`}` }; }); },
    run: (z, t, a) => {
      const { w } = z, s = at(z, t), x = askable(w, s).find((q) => q.p.id === Number(a)); if (!x) return 'Not possible.';
      const { p, m, craft } = x; if (m.no) return `${nm(p)} let you finish, and said no. ${m.no}`;
      if (m.up > z.me.wealth) return `${nm(p)} wants ${$(m.up)} first, and you haven't got it.`;
      if (m.up) pay(w, -m.up, `${p.first}, to come and work at ${s.name}`);
      known(w, p); if (p.role !== tradeOf(s).role) p.role = tradeOf(s).role;
      const h: HandV2 = { id: p.id, craft, glad: lim(55 + feel(w, p.id, z.me.id).affection * 0.25, 40, 85) }, best = bestAt(w, h);
      // what they're best at, if nobody is doing it. Otherwise they all sort it out among themselves
      if (!posted(w, s).some((q) => q.d === best)) h.post = best.key;
      s.hands.push(h);
      remember(w, p.id, z.me.id, { kind: 'bond', act: 'gave_honest_work', w: 8 });
      return anew(z.c, 'v2:kinhired', FAMILY).replace(/\{n\}/g, nm(p)).replace(/\{He\}/g, He(p)).replace(/\{he\}/g, he(p)).replace(/\{his\}/g, his(p)).replace(/\{him\}/g, him(p));
    },
  },
});
