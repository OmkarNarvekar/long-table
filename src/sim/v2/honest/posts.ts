// Who does what in a shop. He can give anybody any job. If he hasn't said, they've sorted it out among themselves, and not badly.
import { He, nm } from '../../text';
import type { Lift } from '../../data/shops/kit';
import { acts, lim, P, skill, type World } from '../kit';
import { POST, POSTS, type PostDef } from './data/posts';
import { honestOf } from './state';
import type { HandV2, ShopV2 } from './types';

/** How good he'd be at it, from 0 to 1. */
export const suits = (w: World, h: HandV2, d: PostDef) => (d.by === 'craft' ? h.craft / 100 : lim((skill(P(w, h.id)!, d.by) - 4) / 13, 0, 1));
/** Who has which job. The ones that he has given out come first. */
export function posted(w: World, s: ShopV2): { h: HandV2; d: PostDef }[] {
  const all = s.hands.filter((h) => P(w, h.id)), out = all.filter((h) => h.post && POST[h.post]).map((h) => ({ h, d: POST[h.post!] }));
  let left = all.filter((h) => !out.some((x) => x.h === h));
  for (const d of [...POSTS, ...POSTS]) {
    if (!left.length) break; if (out.some((x) => x.d === d) && out.length < POSTS.length) continue;
    const h = left.reduce((a, b) => (suits(w, b, d) > suits(w, a, d) ? b : a)); out.push({ h, d }); left = left.filter((x) => x !== h);
  }
  return out;
}
/** All of them together. A second pair of hands at the same job is worth less than half of the first. */
export function postLift(w: World, s: ShopV2): Lift {
  const sum: Lift = {}, times: Record<string, number> = {};
  for (const { h, d } of posted(w, s).sort((a, b) => suits(w, b.h, b.d) - suits(w, a.h, a.d))) {
    const n = (times[d.key] = (times[d.key] ?? 0) + 1), by = [1, 0.4, 0.2, 0.1][Math.min(3, n - 1)];
    for (const [k, x] of Object.entries(d.lift(suits(w, h, d))) as [keyof Lift, number][]) sum[k] = (sum[k] ?? 0) + x * by;
  }
  return sum;
}
export const makerOf = (w: World, s: ShopV2): HandV2 | undefined => posted(w, s).filter((x) => x.d.by === 'craft').sort((a, b) => b.h.craft - a.h.craft)[0]?.h;
const WORD = ['No good at it', 'Gets by', 'Good at it', 'Very good at it', 'Born to it'];
export const wordFor = (n: number) => WORD[Math.min(4, Math.floor(n * 5))];
export const shopOfHand = (w: World, id: number) => honestOf(w)?.shops.find((s) => s.hands.some((h) => h.id === id));

acts('hw', {
  post: { label: 'Give them another job', hint: 'Everybody is better at something.', can: (z, t) => (shopOfHand(z.w, t) ? undefined : ''), tip: 'Five jobs, and each goes by something different in a person. If you leave it alone, they sort it out themselves.',
    subs: (z, t) => {
      const s = shopOfHand(z.w, t)!, h = s.hands.find((x) => x.id === t)!, on = posted(z.w, s);
      return POSTS.map((d) => {
        const now = on.filter((x) => x.d === d && x.h !== h).map((x) => P(z.w, x.h.id)!.first), here = on.some((x) => x.h === h && x.d === d);
        return { key: d.key, label: d.label, hint: `${wordFor(suits(z.w, h, d))}.${here ? ' That\'s what they do now.' : now.length ? ` ${now.join(' and ')} ${now.length === 1 ? 'does' : 'do'} it now.` : ' Nobody does it.'}` };
      });
    },
    run: (z, t, a) => { const s = shopOfHand(z.w, t)!, h = s.hands.find((x) => x.id === t)!, d = POST[a], p = P(z.w, t)!; for (const x of s.hands) if (x !== h && x.post === a) x.post = undefined; h.post = a; return `From tomorrow ${nm(p)} ${d.at}. ${He(p)} went and stood there for a minute, to see what it was like.`; } },
});
