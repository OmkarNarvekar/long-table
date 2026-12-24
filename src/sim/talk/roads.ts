// How far off a thing is, from where the player is standing. A man asks for what he thinks he might get: nobody asks an
// associate for a seat at the table, and nobody gives him a year to do what takes three. So before anybody puts anything to
// the player, and before the player gives his word on it, this file adds up what he could really do about it himself
// (`ways`), whom he could ask, and what it would take to get a yes out of them. The same sum is on the page, in words.
import type { Person, Want, World } from '../types';
import { loyalty, P } from '../world';
import { rankValue } from '../outfits';
import { isFriend } from '../ties';
import { infl } from '../kit';
import { intelOn } from '../view';
import { Cap, He, he, him, nm, numberWord } from '../text';
import { sumFor } from './asks';
import { WANTS } from './kit';
import { giversOf, waysFor } from './wants';
import { proofToCome } from './ways';

/** 0 nothing to be done; 1 a long way up; 2 it can be done; 3 he could see to it now. */
export type Reach = 0 | 1 | 2 | 3;
export interface Road { n: Reach; /** The part of it he could do with his own hands, asking nobody. */ own: Reach; line: string; /** What a promise about it would run for, or false: nobody would hold him to it. */ days: number | false; how?: string }
export interface Toward { n: Reach; verdict: 'yes' | 'near' | 'no'; text: string; bar?: string }

const LINE = [
  'There\'s nothing you could do about it from where you\'re standing.', 'It\'s a long way up from where you\'re standing.',
  'It can be done, and it would take some doing.', 'You could see to this.',
];
const PLAIN = /^(It is (a |something)|You are asking for|You came straight out)/;
const list = (xs: string[]) => (xs.length < 2 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** What it would take to get it out of the one whose it is to give. */
export function towards(w: World, me: Person, x: Person, g: Person): Toward {
  const t = x.want, d = t ? WANTS[t.kind] : undefined;
  if (!t || !d) return { n: 0, verdict: 'no', text: '' };
  const bar = d.bar?.(w, g, x, t);
  if (bar) return { n: 0, verdict: 'no', text: bar, bar };
  const s = sumFor(w, me, g, 'for_him', String(x.id));
  if (!s) return { n: 1, verdict: 'near', text: `You could go and ask ${him(g)} for it.` };
  if (s.total >= 0) return { n: 3, verdict: 'yes', text: `${He(g)} would say yes if you asked ${him(g)} today.` };
  const need = -s.total, home = g.houseId === me.houseId, now = w.player.talk, sat = !!now && !now.done && now.who === g.id;
  const known = home || intelOn(w, g.id).level >= 2;
  const more: { n: number; text: string }[] = [];
  if (!sat) more.push({ n: home ? 10 : 17, text: 'a good evening first' });
  const debt = s.sweets.find((q) => q.key.startsWith('debt:') && !q.off), word = s.sweets.find((q) => q.key === 'word' && !q.off), proof = proofToCome(w, me, x, t);
  if (proof) more.push(proof);
  if (debt) more.push({ n: debt.n, text: `what ${he(g)} owes you` });
  if (word) more.push({ n: word.n, text: `your word on what ${he(g)} wants ${g.sex === 'm' ? 'himself' : 'herself'}` });
  const envs = [{ n: 0, text: '' }, ...s.sweets.filter((q) => q.key.startsWith('cash') && !q.off).map((q) => ({ n: q.n, text: q.label.toLowerCase().replace(/ one, /, ' envelope, ').replace(/, \$/, ' of $') }))];
  // the fewest things that would tip him
  let best: { k: number; xs: string[] } | undefined, most = 0;
  for (let i = 0; i < envs.length; i++) for (let m = 0; m < 1 << more.length; m++) {
    const xs = more.filter((_, j) => m & (1 << j)), sum = envs[i].n + xs.reduce((n, q) => n + q.n, 0), k = xs.length * 1.1 + (i ? 0.8 + i * 0.1 : 0);
    most = Math.max(most, sum);
    if (sum >= need && (!best || k < best.k)) best = { k, xs: [...(i ? [envs[i].text] : []), ...xs.map((q) => q.text)] };
  }
  const why = s.notes.find((q) => q.n <= -6 && !PLAIN.test(q.text) && (known || !q.hide));
  const tip = best ? `${Cap(list(best.xs))} ${best.xs.length === 1 && !best.xs[0].startsWith('a good evening') ? 'would' : 'might'} do it.` : `You haven't got enough to put on the scale.`;
  return {
    n: best ? (best.xs.length === 1 ? 3 : 2) : need - most <= 18 ? 1 : 0, verdict: best && best.xs.length < 3 ? 'near' : 'no',
    text: `${He(g)} would say no today.${why ? ` ${why.text}.` : ''} ${tip}`,
  };
}

/** What it all comes to. */
export function roadTo(w: World, me: Person, x: Person): Road | undefined {
  const t = x.want, d = t ? WANTS[t.kind] : undefined;
  if (!t || !d) return undefined;
  const how = d.how?.(w, me, x, t);
  let n: number = how?.n ?? 0;
  for (const y of waysFor(w, me, x)) {
    if (y.block) continue;
    const r = Math.max(1, y.reach ?? 3), cost = y.cost ?? 0;
    n = Math.max(n, cost > me.wealth ? Math.min(r, cost > me.wealth * 4 + 300 * infl(w) ? 1 : 2) : r);
  }
  const own = n as Reach;
  if (n < 3) for (const g of giversOf(w, x, t)) if (g.id !== me.id) n = Math.max(n, towards(w, me, x, g).n);
  const base = d.word ? d.word(w, me, x, t) : 360;
  return { n: n as Reach, own, line: LINE[n], days: n < 2 || base === false ? false : n === 3 ? base : Math.max(base, d.word && base < 300 ? base : 720), how: how?.text };
}
/** The next thing the player could do about what a man is after, as a sentence, or nothing if there is none he can see. */
export function nextStep(w: World, me: Person, x: Person): string | undefined {
  const t = x.want;
  if (!t) return undefined;
  const y = waysFor(w, me, x).filter((z) => !z.block && (z.reach ?? 3) > 0 && (z.cost ?? 0) <= me.wealth).sort((a, b) => (b.reach ?? 3) - (a.reach ?? 3))[0];
  if (y) return `You could ${y.label.charAt(0).toLowerCase()}${y.label.slice(1)}.`;
  const g = giversOf(w, x, t).find((z) => z.id !== me.id && !WANTS[t.kind].bar?.(w, z, x, t));
  // nothing to be done today: then why not, from whoever would have to say yes
  return roadTo(w, me, x)?.how ?? (g ? `It is ${nm(g)}'s to give, and you could ask.` : giversOf(w, x, t).map((z) => WANTS[t.kind].bar?.(w, z, x, t)).find(Boolean));
}
/** How long that is, said aloud. */
export const span = (days: number) => { const m = Math.round(days / 30.4); return m >= 34 ? 'Three years' : m >= 22 ? 'Two years' : m >= 17 ? 'Eighteen months' : m >= 12 ? 'A year' : `${Cap(numberWord(m))} months`; };

const OWN = new Set(['match', 'rid', 'blood', 'place', 'seat', 'crew', 'chair', 'move', 'over']);
const near = (w: World, me: Person, x: Person) => x.houseId === me.houseId || isFriend(w, x.id, me.id) || loyalty(w, x.id, me.id) >= 34;
/**
 * How likely he is to put it to the player at all, nought being not at all. He asks a man who could do something about it.
 * What nobody in the player's shoes could do, he only tells to somebody he is fond of; and a man three steps up has people
 * of his own to send for a husband or a bakery.
 */
export function wouldAsk(w: World, me: Person, x: Person, t: Want, came: boolean): number {
  const r = roadTo(w, me, x);
  if (!r) return 0;
  const tie = near(w, me, x), up = rankValue(x.rank) - rankValue(me.rank);
  if (r.n < 2) return tie && !came ? 0.25 : 0;
  // what can only be had by going to somebody and asking, he can go and ask for himself, unless the player stands better there
  if (r.own < 2 && up >= 0 && !giversOf(w, x, t).some((g) => g.id === me.id || loyalty(w, g.id, me.id) > loyalty(w, g.id, x.id) + 4)) return tie && !came ? 0.25 : 0;
  if (up >= 3 && !tie && OWN.has(t.kind)) return came ? 0 : 0.2;
  return r.n === 3 ? 1 : 0.7;
}
/** Has the player given his word on something he could not do? */
export const beyond = (w: World, me: Person, to: number): boolean => { const x = P(w, to), r = x ? roadTo(w, me, x) : undefined; return !!r && r.n < 2; };
