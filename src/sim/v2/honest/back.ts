// Something behind an honest shop: a card game past the ovens. It is one of the places with a front and a back (places/kept.ts), so what the
// front hides, what the back brings, and what a raid does to the licence are the same rules as a crook's. What is different is whose it is.
// He lives by the front. Opening the back is a red line on the page about his hands, and it doesn't end the honest life. A raid can.
import { RACKETS } from '../../data/rackets';
import type { RacketKind } from '../../types';
import { SHOPS } from '../../data/shops';
import { findKept, Kept, LICENCE, type Reason } from '../../places/kept';
import { hoodShares } from '../../street';
import { nm } from '../../text';
import { acts, cap, era, isAlive, lim, me, offers, P, pay, raise, yearOf, $, type Ctx, type Outfit, type Part, type Person, type World, type Z } from '../kit';
import { addDraw, addMonth, close, hire, isShut, seats, weather } from './shop';
import { allGlad, did, honestOf, isHonest, jotShop, named, shopAt, side } from './state';
import type { ShopV2 } from './types';
import { addToPage } from './view';

/** A small one takes this much of what a whole place would. */
const SMALL = 0.24;
/** What whoever has the street takes out of it, and how much of the street they need for that. */
const THIRD = 1 / 3, THEIRS = 0.25;
/** The most that heat can come to in one month's chance of a raid, and how long the shop is shut after one. */
const KNOCK = 0.1, SHUT = 16;

export class Backed extends Kept {
  readonly own = true;
  constructor(w: World, readonly s: ShopV2) { super(w); }
  get ref() { return `s${this.s.id}`; }
  get place() { return this.s.name; }
  get hood() { return this.s.hood; }
  get shop() { return SHOPS[this.s.trade]; }
  get racket(): RacketKind | undefined { return this.s.back?.racket; }
  /** Whoever was at the counter: he may not have been there himself. */
  get keeper(): Person | undefined { return [this.s.keeper, ...this.s.hands.map((h) => h.id)].map((id) => P(this.w, id)).find((p): p is Person => isAlive(p) && p.id !== this.w.player.charId); }
  get full() { return lim(this.s.custom / seats(this.w, this.s), 0, 1); }
  get name() { return this.s.name_; }
  get hits(): number[] { return (this.s.hits ??= []); }
  get open() { const b = this.s.back; return !!b && !isShut(this.w, this.s) && (b.rests ?? 0) <= this.w.day; }

  hurt(custom: number, name: number) { this.s.custom *= 1 - custom; this.s.name_ = lim(this.s.name_ - name); }
  rest(days: number) { const b = this.s.back; if (b) b.rests = Math.max(b.rests ?? 0, this.w.day + days); }
  anew(c: Ctx) { const { s } = this, who = this.keeper?.id; if (s.keeper === who) s.keeper = undefined; s.hands = s.hands.filter((h) => h.id !== who); hire(c, s); }
  lose() { const { w, s } = this; s.back = undefined; jotShop(w, `City Hall took the licence for ${s.name}.`); did(w, `Lost ${s.name}, for what was in the back of it.`); side(w, 'city', -16); honestOf(w)!.credit = lim(honestOf(w)!.credit - 15); close(w, s); }
  crossed(t: string, knows?: number) { did(this.w, t, { crossed: true, knows }); }

  /** Whose street it is, if it's anybody's. */
  get over(): Outfit | undefined {
    const [id, n] = [...hoodShares(this.w, this.s.hood)].sort((a, b) => b[1] - a[1])[0] ?? []; const o = id !== undefined && n! >= THEIRS ? this.w.outfits[id] : undefined; return o && !o.dissolved ? o : undefined;
  }
  /** A month of it, in the money of the day. A busy shop brings more people to the curtain. */
  takes(k = this.racket): number { return k ? era(this.w, RACKETS[k].income * SMALL * (0.6 + this.full * 0.7) * [0.85, 1, 1.15][this.s.size - 1] * weather(this.w)[1]) : 0; }
  kept(k = this.racket): number { return Math.round(this.takes(k) * (this.over ? 1 - THIRD : 1)); }
  /** The chance that they come this month. */
  get knock(): number {
    const h = honestOf(this.w)!, walks = (h.envelope?.guard ?? 0) > this.w.day; // the honest policeman who looks after his window also has eyes
    return this.open ? (this.s.back!.heat / 100) * KNOCK * (walks ? 1.5 : 1) * (1.2 - h.sides.city / 250) : 0;
  }
}
export const backed = (w: World, s: ShopV2) => new Backed(w, s);

function month(c: Ctx, s: ShopV2) {
  const { w, rng } = c, b = s.back; if (!b) return;
  const x = backed(w, s), r = RACKETS[b.racket]; b.heat = lim(b.heat * 0.9 + (x.open ? r.heat * 4 * x.shows : 0)); b.earned = 0; b.share = x.over?.id;
  if (!r.live(yearOf(w.day))) { s.back = undefined; jotShop(w, `Nobody comes for the back of ${s.name} any more. They can have it anywhere.`); return; }
  if (!x.open) return;
  b.earned = x.kept(); pay(w, b.earned, `the back of ${s.name}`);
  if (r.standing < 0) for (const h of s.hands) h.glad = lim(h.glad + r.standing * 1.4);
  // left to itself, the game doesn't gamble with somebody's shop
  if (!w.player.auto && isHonest(w) && rng.chance(x.knock)) raided(c, s);
}
/** They come in through the shop. */
export function raided(c: Ctx, s: ShopV2) {
  const { w } = c, x = backed(w, s), who = x.keeper?.id, place = s.name, fine = era(w, 45);
  pay(w, -Math.min(fine, Math.max(0, me(w).wealth)), 'a fine'); s.shut = w.day + SHUT; allGlad(w, -5); side(w, 'city', -9); side(w, 'street', -5); if (s.back) s.back.heat *= 0.35;
  jotShop(w, `The police went through ${s.name}, and the back of it. It's shut for two weeks, and there was a fine.`);
  if (x.raid(c) === 'lost') raise(c, 'front_licence', { place, ...(who === undefined ? {} : { who }) }); else if (who !== undefined) raise(c, 'front_raided', { place: x.ref, who });
}

// ---------------------------------------------------------------- what can be pressed

const S = (z: Z, t: number) => shopAt(z.w, t), could = (w: World) => Object.values(RACKETS).filter((r) => r.hides(yearOf(w.day)));
acts('hb', {
  start: {
    label: 'Put something in the back', hint: 'It pays better than most shops do. It\'s against the law.', hard: true, hours: 2, tip: `You'd still be somebody who keeps a shop, and belongs to nobody. It goes on the page about your hands, in red, and somebody who works for you will know. At ${LICENCE.hits} raids in ${LICENCE.years} years, City Hall takes the shop.`,
    can: (z, t) => { const s = S(z, t); return !s || s.back || !isHonest(z.w) ? '' : isShut(z.w, s) ? 'It\'s shut.' : s.hands.length ? undefined : 'Somebody has to be out front while you\'re in the back.'; },
    subs: (z, t) => { const x = backed(z.w, S(z, t)!), o = x.over; return could(z.w).map((r) => ({ key: r.key, label: r.behind![0], hint: `${r.behind![1]} About ${$(x.kept(r.key))} a month${o ? `, after ${o.name} have had their third` : ''}.` })); },
    run: (z, t, a) => {
      const s = S(z, t)!, r = RACKETS[a as RacketKind], k = z.rng.pick(s.hands).id; s.back = { racket: r.key, since: z.w.day, heat: 6 };
      did(z.w, `Put something in the back of ${s.name}: ${low(r.behind![0])}.`, { crossed: true, knows: k }); side(z.w, 'city', -3);
      return `You hung the curtain yourself. ${nm(P(z.w, k)!)} asked what it was for, and you said that it was for the draught. The first of them came at nine, and bought something on the way out, because he thought he ought to.`;
    },
  },
  quiet: { label: 'Nothing in the back for two months', hint: 'Let them look at something else.', tip: 'It earns nothing while it\'s dark, and the attention wears off by about a tenth every month.', can: (z, t) => (S(z, t)?.back && backed(z.w, S(z, t)!).open ? undefined : ''), run: (z, t) => { backed(z.w, S(z, t)!).rest(60); return 'You turned the lamp off back there, and told them that it was the damp. Most of them have a damp place of their own.'; } },
  stop: { label: 'Clear out the back', hint: 'It would be a shop again, and nothing else.', tip: 'What you did stays on the page about your hands, and the raids stay on the licence until City Hall forgets them.', can: (z, t) => (S(z, t)?.back ? undefined : ''),
    run: (z, t) => { const s = S(z, t)!; did(z.w, `Cleared out the back of ${s.name}.`); s.back = undefined; named(s, 2); return 'It took one evening. There are sacks in there now, and the sacks have nothing behind them. You looked at it for longer than you needed to.'; } },
});
const low = (t: string) => t.charAt(0).toLowerCase() + t.slice(1), pct = (xs: Reason[], by: number) => xs.map((x) => ({ ...x, n: Math.round(x.n * by) }));

/** What the shop's page shows about it. */
export function backView(z: Z, s: ShopV2) {
  const { w } = z, x = backed(w, s), b = s.back, list = offers(z, s.id, 'hb.start', 'hb.quiet', 'hb.stop'); if (!b && !list.length && !x.marks) return undefined;
  const o = b && x.over, dark = b && (b.rests ?? 0) > w.day;
  return {
    acts: list, marks: x.marks, hits: LICENCE.hits, years: LICENCE.years,
    now: b && {
      label: RACKETS[b.racket].behind?.[0] ?? cap(RACKETS[b.racket].label), line: RACKETS[b.racket].behind?.[1] ?? '', earned: b.earned, takes: x.open ? x.kept() : 0, share: o?.name, dark: dark ? Math.ceil((b.rests! - w.day) / 7) : 0,
      heat: Math.round(b.heat), word: b.heat > 55 ? 'Somebody is writing it down' : b.heat > 30 ? 'A policeman has slowed down outside' : b.heat > 12 ? 'People know, and don\'t say' : 'Nobody is looking',
      hidden: Math.round((1 - x.shows) * 100), cover: pct(x.cover(), 100), brings: pct(x.brings(), seats(w, s)),
    },
  };
}

export const back: Part = {
  key: 'back',
  wire: () => { addToPage((z, s) => ({ back: backView(z, s) })); addDraw((w, s) => (s.back || s.hits?.length ? backed(w, s).brings() : [])); addMonth(month); findKept((w) => (isHonest(w) ? honestOf(w)!.shops.filter((s) => s.back).map((s) => backed(w, s)) : [])); },
};
