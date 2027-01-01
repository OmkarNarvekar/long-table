// What the things are for that aren't worn or driven: a bottle that's opened with somebody, a day out of town, an animal that has to be fed
// and might win something, and a picture that turned out to be a copy. Rules ask what a thing is like (`quals`), and never which it is.
import { addHeat } from '../../law';
import { somebody } from '../../somebody';
import { He, he, him, his, nm } from '../../text';
import { age, houseMembers, remember, tieWord } from '../../world';
import { acts, anew, cap, era, free, lim, me, P, pay, skill, tell, type Ctx, type Person, type World, type Z, $ } from '../kit';
import { worth } from './dealers';
import { def, gone, ownOf, the, thing, wearing, wrote } from './state';
import { gets } from './things';
import type { Item, Quality } from './types';

const is = (x: Item, q: Quality) => !!def(x).quals?.includes(q), money = (w: World, n: number) => Math.max(1, Math.round(era(w, 100) / 100 * n));
const some = (z: Z, t: number, sort: string) => { const x = thing(z.w, t); return x && !x.pawn && def(x).sort === sort ? x : undefined; };
const choose = (z: Z, from = 12) => gets(z.w, from).map((q) => ({ key: String(q.id), label: nm(q), hint: cap(tieWord(z.w, z.me, q)) }));
const REST = 28;
const bond = (w: World, q: Person, act: string, n: number, what?: string) => remember(w, q.id, me(w).id, { kind: 'bond', act, w: n, what, stack: 300 });
/** Somebody who would like it, and knows less about it than he does. */
const fooled = (z: Z) => lim(0.3 + (skill(z.me, 'cunning') - 9) * 0.04 + (skill(z.me, 'presence') - 9) * 0.015, 0.1, 0.85);

acts('os', {
  open: {
    label: 'Open it with somebody', hint: 'There\'d be none left. They\'d remember who was there.', hours: 1, tip: 'The better it is, the more they\'ll think of you for it. A second one inside a year adds to the first.', can: (z, t) => (some(z, t, 'drink') ? undefined : ''), subs: (z) => choose(z, 18),
    run: (z, t, k) => { const { w } = z, x = some(z, t, 'drink')!, q = P(w, Number(k))!; bond(w, q, 'v2_o_opened', 4 + Math.min(9, Math.log10(1 + worth(w, x)) * 3.2), def(x).n); gone(w, x, `finished, with ${nm(q)}`); return anew(z.c, 'own:opened', [`You talked until the street was quiet. ${nm(q)} told you something about somebody you both know, and you won't repeat it.`, `${nm(q)} held it up to the lamp, and praised it, and then had it all down ${his(q)} front.`, `${nm(q)} sang. You'd never known that about ${him(q)}.`, `It was gone by eleven. ${nm(q)} shook your hand at the door, and then came back up to shake it again.`]); },
  },
  go: {
    label: 'Go there for the day', hours: 3, hint: (z, t) => { const x = some(z, t, 'place'); return x ? (is(x, 'away') ? 'Some of the heat would come off you, and off whoever you took.' : 'People would see you there, and see who with.') : ''; }, tip: 'Once a month, to any one of them. Take whoever you\'d like to have think better of you.',
    can: (z, t) => (!some(z, t, 'place') ? '' : z.w.day - (ownOf(z.w).had.went ?? -999) < REST ? 'You\'ve been away this month. There\'s sand in everything.' : undefined), subs: (z) => [{ key: 'alone', label: 'Nobody', hint: 'You\'d have it to yourself.' }, ...choose(z, 3)],
    run: (z, t, k) => {
      const { w } = z, x = some(z, t, 'place')!, q = k === 'alone' ? undefined : P(w, Number(k)), o = ownOf(w); o.had.went = w.day;
      if (is(x, 'away')) { addHeat(z.me, -6); if (q) addHeat(q, -4); } if (is(x, 'public')) z.me.standing = lim(z.me.standing + 1);
      if (q) { bond(w, q, 'v2_o_dayout', 7, def(x).n); if (x.log.length < 9) wrote(w, x, `You took ${nm(q)}.`); }
      const day = anew(z.c, `own:go:${x.k}`, def(x).go!); return !q ? `${day}\n\nYou didn't say a word to anybody until you got home.` : `${day}\n\n${anew(z.c, 'own:goes', [`${nm(q)} was asleep before the first bridge on the way back.`, `${nm(q)} wants to know when you're going again, and asked before you'd left.`, `${nm(q)} talked all the way there and was quiet all the way home, and you'd be glad to have either again.`, `${nm(q)} has told everybody about it, and in the telling ${he(q)} did most of it.`])}`;
    },
  },
  pass: {
    label: 'Sell it as the real thing', hint: (z, t) => { const x = some(z, t, 'art'); return x ? `About ${$(worth(z.w, { ...x, fake: undefined }) * 0.9)}, from somebody who doesn't know. It goes by your cunning.` : ''; }, hours: 2, tip: 'You know that it\'s a copy. If they find out while you\'re standing there, they\'ll tell people, and somebody may write it down.', odds: fooled, can: (z, t) => (some(z, t, 'art')?.fake === 2 ? undefined : ''),
    run: (z, t) => {
      const { w, rng } = z, x = some(z, t, 'art')!, n = Math.round(worth(w, { ...x, fake: undefined }) * 0.9), ok = rng.chance(fooled(z)), q = somebody(z.c, { roles: ['lawyer', 'official', 'undertaker', 'wardheeler', 'shopkeeper'], age: [30, 80], also: (p) => p.houseId !== z.me.houseId }, {}); if (!q) return 'Nobody is buying pictures this month.';
      if (ok) { pay(w, n, `${the(x)}, sold`); q.wealth = Math.max(0, q.wealth - n); gone(w, x, `sold to ${nm(q)}, who thinks that it's real`); return `You said that you were sorry to see it go, and for a minute you were. ${nm(q)} has had a small lamp put over it.`; }
      remember(w, q.id, z.me.id, { kind: 'slight', act: 'v2_o_copied', w: 9 }); addHeat(z.me, 5); z.me.standing = Math.max(0, z.me.standing - 1); return `${nm(q)} put on another pair of glasses. ${He(q)} asked you what year it was painted, and then ${he(q)} showed you what year the nails were made. You carried it home under your coat.`;
    },
  },
});

/** What it costs to keep everything that eats, or that somebody has to sweep. */
export const keepCost = (w: World) => { const n = ownOf(w).things.reduce((s, x) => s + (def(x).kit || x.pawn ? 0 : def(x).upkeep ?? 0), 0); return n ? money(w, n) : 0; };
/** About once in eight months. */
const WINS = 0.125;
/** A month of it: the bills, Saturday's race, and what the years do. */
export function pastimes(c: Ctx) {
  const { w, rng } = c, o = ownOf(w), p = me(w), all = () => o.things.filter((x) => !def(x).kit && def(x).upkeep && !x.pawn);
  while (keepCost(w) > p.wealth && all().length) { const x = all().sort((a, b) => def(b).upkeep! - def(a).upkeep!)[0], n = Math.round(worth(w, x) * 0.5); pay(w, n, `${the(x)}, let go`); gone(w, x, 'there wasn\'t the money to keep it'); }
  const n = keepCost(w); if (n) pay(w, -n, 'animals, and places to go');
  for (const x of wearing(w)) if (is(x, 'races') && rng.chance(WINS)) {
    const won = money(w, def(x).price * 0.18), off = Math.min(o.loud, won); pay(w, won, `${the(x)}, in first`); o.loud -= off; o.can += won - off; wrote(w, x, `It won, and it paid ${$(won)}.`); if (def(x).show >= 8) p.standing = lim(p.standing + 1);
  }
  const home = houseMembers(w, p.houseId).filter((q) => q.id !== p.id && free(w, q) && age(w, q) > 3);
  if (Math.floor(w.day / 30) % 4 === 1 && wearing(w).some((x) => is(x, 'company'))) for (const q of home) remember(w, q.id, p.id, { kind: 'bond', act: 'v2_o_beast', w: 2, stack: 400 });
  for (const x of [...o.things]) {
    const d = def(x); if (!d.lives || x.pawn) continue; const years = (w.day - (x.log[0]?.d ?? w.day)) / 365.25; if (years < d.lives * 0.8 || !rng.chance(1 / Math.max(2, d.lives * 4.8))) continue;
    gone(w, x, `it was old, and it died in ${Math.round(years) === 1 ? 'a year' : `the ${ordinal(Math.round(years))} year that you had it`}`);
    if (is(x, 'company') && free(w, p)) tell(c, anew(c, 'own:died:title', ['It\'s very quiet this morning', 'Nobody has moved its dish', 'There\'s a box in the yard']), anew(c, 'own:died', ['{X} died in the night. It had been slow on the stairs since the winter. Somebody put a coat over it, and it was one of your good ones, and you didn\'t say anything.', '{X} didn\'t come when it was called. It was under the stove, where it\'s warm. You dug the hole yourself, in your shirt, and people looked out of their windows and then stopped looking.', '{X} died on a Sunday, while everybody was at church. It had waited until it had the place to itself. There\'s still hair on all your trousers.']).replace('{X}', cap(the(x))));
  }
}
const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
