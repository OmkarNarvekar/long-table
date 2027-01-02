// What he owns, month by month: the part that plugs into the second edition, and the sub-director for the letters that come of it.
// Things are in things.ts, the shops in dealers.ts, the house in home.ts, and the two figures that it all turns on in show.ts.
import { frontOf } from '../../places/front';
import { director, SubDirector, type Pitch, type Scene } from '../../director';
import { Caller } from '../../directors/caller';
import { nm } from '../../text';
import { acts, anew, cap, era, free, me, P, tell, type Ctx, type Part, type Person, type World, type Z, $ } from '../kit';
import { addGear } from '../gear';
import { addPay } from '../openly';
import { DRAWER, LATE, SCENES, TAX, drawer, reasons } from './cards';
import { dealers, ticks } from './dealers';
import { EYES } from './data/eyes';
import { STORIES } from './data/stories';
import { USE } from './data/homes';
import { def, hearBase, ownOf, say } from './state';
import { loudness, reckon } from './show';
import { MORE, moreReasons } from './cards2';
import { afterWork, gear, opener, passed } from './things';
import { pastimes } from './pastimes';
import { begin, buried, shopping } from './theirs';
import { theirsView, townView } from './round';
import { OTHERS, othersReasons } from './cards3';
import { keep } from './home';
import { ownView } from './view';

const DAY = 30.44;
class Belongings extends SubDirector {
  readonly name = 'what he owns';
  readonly claim = 1;
  scenes(): Scene[] { const all: Scene[] = [...SCENES, ...MORE, ...OTHERS]; for (const s of all) s.aside = true; return all; }
  ready({ w }: Ctx) { return !!w.v2?.own && free(w, me(w)) && w.day - (ownOf(w).last ?? -99) > 75; }
  pitches(c: Ctx): Pitch[] { return [...reasons(c), ...moreReasons(c), ...othersReasons(c)]; }
  chosen(c: Ctx, p: Pitch) { const o = ownOf(c.w); o.last = c.w.day; o.had[p.scene.id] = c.w.day; }
}
/** One or two people say what they think, and do something small about it. */
export function heard(c: Ctx, n = 1): void {
  const { w, rng } = c, o = ownOf(w), had = new Set(o.talk.filter((t) => w.day - t.d < 150).map((t) => t.id));
  for (let i = 0; i < n; i++) {
    const all = EYES.flatMap((e) => e.who(w).filter((p): p is Person => free(w, p) && p.id !== me(w).id && !had.has(p.id)).slice(0, 5).map((p) => ({ e, p, n: e.when(w, p) }))).filter((x) => x.n > 0), x = rng.weighted(all, (y) => y.n / Math.max(1, all.filter((q) => q.e === y.e).length));
    if (!x) return; had.add(x.p.id); say(w, x.p.id, anew(c, `own:eye:${x.e.key}`, x.e.says)(w, x.p), x.e.good); x.e.does?.(c, x.p);
  }
}
/** Somebody has added it up. */
export function taxed(c: Ctx): boolean { const { w } = c, cast = director.office.fill(c, TAX); if (!cast) return false; ownOf(w).had.tax = w.day; return director.bring(c, TAX.id, cast, true); }
/** How loudly his money talks is how likely they are to come, and not twice in a year and a half. */
const TAX_CALLS = new Caller('the tax office', {
  often: ({ w }) => (w.v2?.own && free(w, me(w)) && loudness(w) > 35 && w.day - (ownOf(w).had.tax ?? -9999) > 480 ? (loudness(w) - 28) / 380 : 0),
  offers: ({ w }) => [{ kind: TAX.id, matters: 0.8, taken: () => { ownOf(w).had.tax = w.day; } }],
});
function month(c: Ctx) {
  const { w, rng } = c, p = me(w); if (!p) return; const o = ownOf(w); if (o.of !== p.id) inherit(c);
  const went = hearBase(w); if (w.player.auto) { o.loud *= 0.9; return; }
  if (went.length && free(w, p)) tell(c, anew(c, 'v2:unowned:title', ['It isn\'t there any more', 'There\'s a space where it was']), anew(c, 'v2:unowned', ['You couldn\'t keep it, or somebody has taken it: {x}. There\'s a clean patch where it used to be.', 'It went with the money, or with the police: {x}. Nobody left a receipt.', 'You still put your hand out for it, and it\'s gone: {x}.']).replace('{x}', went.map((x) => x.toLowerCase()).join(', ')));
  dealers(c); begin(c); keep(c); pastimes(c); const { late } = ticks(c); reckon(w);
  if (!free(w, p)) return; heard(c, rng.chance(0.4) ? 2 : 1);
  if (late) { const d = o.dealers[late]; director.bring(c, LATE.id, { who: d.who, dealer: late, what: d.tick!.what, cost: d.tick!.owed }, true); d.tick!.due = w.day + 31; }
}
/** Everybody else goes round the shops, a quarter of them in any week, and what the dead had goes to whoever it goes to. */
function week(c: Ctx) {
  const { w } = c, o = w.v2?.own; if (!o?.theirs || !me(w)) return; shopping(c, Math.floor(w.day / 7) % 4);
  const best = buried(c).sort((a, b) => def(b).show - def(a).show)[0]; if (best && !w.player.auto && free(w, me(w))) director.bring(c, DRAWER.id, drawer(w, best), true);
}
function inherit(c: Ctx) { const { w } = c, best = passed(c).sort((a, b) => b.had.length - a.had.length || def(b).show - def(a).show)[0]; if (best && !w.player.auto) director.bring(c, DRAWER.id, drawer(w, best), true); }

// ---------------------------------------------------------------- what can be said about money

const S = (t: number) => STORIES[t], cost = (w: World, t: number) => Math.round(S(t).costs(w, S(t).covers(w)));
acts('oe', {
  say: {
    label: (_z, t) => S(t)?.label ?? '', hint: (z, t) => (S(t) ? `${S(t).hint} It would explain ${$(S(t).covers(z.w))}${cost(z.w, t) ? `, and cost ${$(cost(z.w, t))}` : ''}.` : ''), hours: 1, price: (z, t) => (S(t) ? cost(z.w, t) : 0),
    can: (z, t) => { const x = S(t), o = ownOf(z.w), last = x && o.told[x.key]; return !x ? '' : o.loud < era(z.w, 10) ? '' : last !== undefined && x.rest && z.w.day - last < x.rest * DAY ? (x.rest > 999 ? 'You\'ve only got so many uncles.' : 'Nobody is that lucky twice in a year.') : x.can?.(z.w); },
    run: (z, t) => tellIt(z, t),
  },
  sign: { label: S(3).label, hint: (z) => `${S(3).hint} It would explain ${$(S(3).covers(z.w))}.`, tip: S(3).tip, hours: 1, can: (z) => (ownOf(z.w).loud < era(z.w, 10) ? '' : S(3).can?.(z.w)), subs: (z) => S(3).who!(z.w).map((p) => ({ key: String(p.id), label: nm(p) })), run: (z, _t, k) => tellIt(z, 3, P(z.w, Number(k))) },
});
function tellIt(z: Z, t: number, who?: Person): string { const x = S(t), o = ownOf(z.w), n = x.covers(z.w); o.told[x.key] = z.w.day; o.loud = Math.max(0, o.loud - n); x.does?.(z, n, who); return x.says(z, who); }

// ---------------------------------------------------------------- the part

/** What the base game pays him that has a door on the street, and what the house brings in. */
const openly = (w: World) => {
  const p = me(w), o = w.v2?.own, out = [{ t: 'What people think that you do', n: era(w, 12) }];
  for (const v of w.venues) if ((v.manager === p.id || v.partner === p.id) && v.shop) out.push({ t: v.name, n: Math.max(0, frontOf(w, v)?.settled() ?? 0) });
  if (o) for (const u of Object.values(o.rooms)) { const d = USE[u!]; if (d?.says && d.pays) out.push({ t: cap(d.says), n: era(w, d.pays) }); }
  return out;
};
export const own: Part = {
  key: 'own', wire: () => { director.hire(new Belongings(), TAX_CALLS); director.add(TAX, LATE, DRAWER); addPay(openly); addGear(gear); addGear(opener); },
  day: (c) => { const o = c.w.v2?.own; if (o && o.of !== me(c.w)?.id && me(c.w)) inherit(c); }, week, month, jobOver: afterWork, pages: { own: (z) => ({ ...ownView(z), town: townView(z) }), theirs: theirsView },
  keep: (w) => { const o = w.v2?.own; return o ? [...Object.values(o.dealers).map((d) => d.who), ...o.things.flatMap((x) => [...x.had, ...(x.whose !== undefined ? [x.whose] : [])]), ...(o.name ? [o.name.who] : []), ...(o.hid !== undefined ? [o.hid] : []), ...o.talk.map((t) => t.id)] : []; },
};
