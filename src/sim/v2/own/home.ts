// The house: where it is, what each room is for, and what the family lives on. And dinner, when somebody comes to look at all of it.
import { HOMES, spendOf } from '../../kit';
import { addHeat } from '../../law';
import { gameOf } from '../small';
import { moveSentiment } from '../../street';
import { He, he, him, his, nm } from '../../text';
import { age, houseMembers, remember } from '../../world';
import { acts, anew, cap, era, free, has, isAlive, lim, me, P, pay, yearOf, type Ctx, type Person, type World, type Z, $ } from '../kit';
import { BOARD, EXTRAS, LAY, PLACES, SPOTS, USE, USES, type UseDef } from './data/homes';
import { COMPANY, type CompanyDef } from './data/company';
import { gone, indoors, ownOf, place, tellBase, useOf, wearing, def, the } from './state';
import { due, seenOf, show, showOf, spent } from './show';
import type { SpotKey } from './types';

export const SPOT_KEYS = Object.keys(SPOTS) as SpotKey[];
export const mouths = (w: World) => Math.min(9, Math.max(1, houseMembers(w, me(w).houseId).filter((p) => p.outfitId === null || p.id === me(w).id).length));
export const boardCost = (w: World, n = ownOf(w).board) => Math.round(era(w, 100) / 100 * BOARD[n].cost * mouths(w));
const open = (w: World, spot: SpotKey) => PLACES[place(w)].spots.includes(spot), money = (w: World, n: number) => Math.max(1, Math.round(era(w, 100) / 100 * n));
const barred = (z: Z, u: UseDef) => { const y = yearOf(z.w.day); return (u.from ?? 0) > y || (u.to ?? 9999) < y ? '' : u.can?.(z.w); };
/** Everything that a room could be, and what it would take. */
const uses = (z: Z, spot: SpotKey) => USES.filter((u) => u.spots.includes(spot) && !useOf(z.w, u.key) && barred(z, u) === undefined);
const moving = (z: Z) => PLACES[place(z.w) + 1], price = (z: Z) => { const b = moving(z)?.base; return b ? era(z.w, HOMES[b].price) : 0; };
acts('oh', {
  room: {
    label: (z, t) => { const s = SPOT_KEYS[t], u = ownOf(z.w).rooms[s]; return u ? 'Use it for something else' : 'Decide what it\'s for'; }, hint: (z, t) => { const u = ownOf(z.w).rooms[SPOT_KEYS[t]]; return u ? `${USE[u].label} would go, and you\'d get nothing for it.` : 'There\'s nothing in it but a chair.'; }, hours: 1, tip: 'A room does one thing. There are always more things than rooms.', can: (z, t) => (SPOT_KEYS[t] && open(z.w, SPOT_KEYS[t]) ? undefined : ''),
    subs: (z, t) => [...uses(z, SPOT_KEYS[t]).map((u) => { const n = era(z.w, u.price); return { key: u.key, label: `${u.label}: ${$(n)}`, hint: `${u.does}${z.me.wealth < n ? ' You haven\'t got the money.' : ''}` }; }), ...(ownOf(z.w).rooms[SPOT_KEYS[t]] ? [{ key: 'none', label: 'Clear it out', hint: 'An empty room.' }] : [])],
    run: (z, t, k) => {
      const { w } = z, o = ownOf(w), s = SPOT_KEYS[t]; if (k === 'none') { delete o.rooms[s]; tellBase(w); return 'It echoes.'; } const u = USE[k], n = era(w, u.price); if (z.me.wealth < n) return `It would take ${$(n)}, and you haven't got it.`;
      pay(w, -n, `the house: ${u.label.toLowerCase()}`); spent(w, n * (s === 'cellar' || s === 'up' ? 0.3 : 0.8)); o.rooms[s] = k; tellBase(w); if (k === 'bed') o.hid = undefined; return `${cap(u.label)}. ${u.line}`;
    },
  },
  move: { label: 'Look for somewhere better', hint: (z) => (moving(z) ? `${moving(z).label}. ${moving(z).line}` : ''), hours: 3, price, tip: 'More rooms, and people will know where you live. It\'s the most that anybody can see you spend, so it\'s worth thinking about what you\'d say. Living there costs more by the month.', can: (z) => (moving(z) ? undefined : ''),
    run: (z) => { const { w } = z, d = moving(z), s = spendOf(w); spent(w, price(z)); s.home = [...(s.home ?? []), d.base!]; tellBase(w); for (const p of houseMembers(w, z.me.houseId)) if (p.id !== z.me.id && age(w, p) > 5) remember(w, p.id, z.me.id, { kind: 'bond', act: 'v2_o_moved', w: 7 }); return `${d.label}. ${d.line}\n\nIt took two men and a cart until dark. When everything was in there was a lot of floor left. Somebody ran from one end of it to the other, and it wasn't one of the children.`; } },
  extra: { label: (z, t) => EXTRAS[t]?.label ?? '', hint: (z, t) => EXTRAS[t]?.does ?? '', price: (z, t) => era(z.w, EXTRAS[t]?.price ?? 0), can: (z, t) => { const e = EXTRAS[t], h = z.w.player.spend?.home ?? []; return !e || h.includes(e.base) ? '' : e.key === 'driver' && place(z.w) < 1 ? 'He\'d have nowhere to wait.' : undefined; }, run: (z, t) => { const { w } = z, e = EXTRAS[t], s = spendOf(w); s.home = [...(s.home ?? []), e.base]; spent(w, era(w, e.price) * 0.6); return `${e.label}. ${e.line}`; } },
  board: { label: 'Change what the family lives on', hint: (z) => `${BOARD[ownOf(z.w).board].label}, as it is.`, tip: 'It\'s paid for by the month, for everybody in the house. They notice, and so does the butcher.', anywhere: true, subs: (z) => BOARD.map((b, i) => ({ key: String(i), label: b.label, hint: `${b.line} ${b.cost ? `${$(boardCost(z.w, i as 0 | 1 | 2))} a month.` : 'Nothing extra.'}` })).filter((_b, i) => i !== ownOf(z.w).board), run: (z, _t, k) => { const o = ownOf(z.w), n = Number(k) as 0 | 1 | 2, up = n > o.board; o.board = n; return up ? 'Nobody mentioned it. There was a second helping, and then somebody asked if there was something wrong.' : 'You said that it was only for a while. An orange was cut into five.'; } },
  lay: { label: 'How the table is laid', hint: (z) => `${LAY[ownOf(z.w).lay].label}.`, tip: 'What whoever comes to dinner will see. Some people want to be impressed, and some would think less of you for trying.', anywhere: true, subs: (z) => LAY.map((l, i) => ({ key: String(i), label: l.label, hint: l.hint })).filter((_l, i) => i !== ownOf(z.w).lay), run: (z, _t, k) => { ownOf(z.w).lay = Number(k) as 0 | 1 | 2; return ''; } },
  dinner: {
    label: 'Have somebody to dinner', hint: 'Once a month. They\'ll look at everything.', hours: 2, price: (z) => era(z.w, (useOf(z.w, 'kitchen') ? 4 : 6) + BOARD[ownOf(z.w).board].cost), tip: 'Everybody likes to see something different. Too little, and they think that you\'re finished. Too much, and they go home and think about it. Lay the table for whoever is coming.',
    can: (z) => (ownOf(z.w).dined !== undefined && z.w.day - ownOf(z.w).dined! < 28 ? 'You\'ve had people in this month. There\'s still some of the lamb.' : undefined),
    subs: (z) => guests(z.w).map(([p, d]) => ({ key: String(p.id), label: nm(p), hint: `${d.who}. ${d.likes(z.w, p).t}` })), run: (z, _t, k) => dine(z.c, P(z.w, Number(k))!),
  },
});
/** Who'd come. A table for twelve brings the ones who wouldn't sit in a kitchen. */
export function guests(w: World): [Person, CompanyDef][] {
  const big = !!useOf(w, 'twelve'), out: [Person, CompanyDef][] = []; for (const d of COMPANY) { if (d.big && !big) continue; for (const p of d.find(w)) if (free(w, p) && p.id !== me(w).id && !out.some(([q]) => q.id === p.id)) { out.push([p, d]); break; } } return out.slice(0, 7);
}
function dine(c: Ctx, p: Person): string {
  const { w, rng } = c, o = ownOf(w), d = guests(w).find(([q]) => q.id === p.id)?.[1] ?? COMPANY[COMPANY.length - 1], [lo, hi] = d.likes(w, p).at, s = lim(show(w) + LAY[o.lay].by + (useOf(w, 'kitchen') ? 3 : 0)), you = me(w); o.dined = w.day;
  const how = s < lo ? 'poor' : s > hi ? 'rich' : 'right', best = indoors(w).filter((x) => def(x).show >= 4).sort((q, r) => def(r).show - def(q).show)[0], saw = o.lay && best ? the(best) : seenOf(w)[0]?.t.toLowerCase() ?? 'the wallpaper';
  const bottle = wearing(w).find((x) => def(x).sort === 'drink'), drunk = bottle ? ` ${cap(the(bottle))} went round the table, and came back empty.` : ''; if (bottle) gone(w, bottle, `finished, the night that ${nm(p)} came`);
  const first = anew(c, 'own:dinner', [`There was soup, and then there was lamb. ${nm(p)} asked for the recipe, which nobody has ever done.`, `${nm(p)} came at seven with a cake in a box, and held on to it until somebody took it.`, `It was veal. Somebody's elbow went in the butter, and ${nm(p)} was very kind about it.`, `${nm(p)} was early. You could hear ${p.sex === 'f' ? 'her' : 'him'} on the stairs, waiting for it to be seven.`]) + drunk;
  const said = d.says[how], last = Array.isArray(said) ? anew(c, `own:dinner:${d.key}:${how}`, said) : said, told = last.replace(/\{saw\}/g, saw).replace(/\{n\}/g, nm(p)).replace(/\{he\}/g, he(p)).replace(/\{He\}/g, He(p)).replace(/\{his\}/g, his(p)).replace(/\{him\}/g, him(p));
  if (how === 'right') { remember(w, p.id, you.id, { kind: 'bond', act: 'v2_o_dined', w: bottle ? 13 : 9 }); d.good(c, p); return `${first}\n\n${told}`; }
  if (how === 'rich') { remember(w, p.id, you.id, { kind: 'slight', act: 'v2_o_outdone', w: has(p, 'proud') || has(p, 'greedy') ? 8 : 5 }); d.rich?.(c, p); } else { d.poor?.(c, p); if (rng.chance(0.4)) you.standing = lim(you.standing - 1); }
  return `${first}\n\n${told}`;
}
/** A month in the house. */
export function keep(c: Ctx) {
  const { w, rng } = c, o = ownOf(w), p = me(w), n = boardCost(w);
  if (n && p.wealth < n) { o.board = 0; } else if (n) { pay(w, -n, 'what the family lives on'); spent(w, n * 0.3); }
  const home = houseMembers(w, p.houseId).filter((q) => q.id !== p.id && age(w, q) > 6 && !isAway_(w, q)), third = Math.floor(w.day / 30) % 4 === 0;
  if (third) for (const q of home) { const good = o.board * 1.5 + (useOf(w, 'garden') ? 1 : 0); if (good >= 1.5) remember(w, q.id, p.id, { kind: 'bond', act: 'v2_o_table', w: good, stack: 400 }); else if (!o.board && p.wealth > era(w, 900)) remember(w, q.id, p.id, { kind: 'slight', act: 'v2_o_soup', w: 3, stack: 400 }); }
  for (const u of Object.values(o.rooms)) { const d = USE[u!]; if (d?.pays) { if (d.to && yearOf(w.day) > d.to) { for (const [k, v] of Object.entries(o.rooms)) if (v === d.key) delete o.rooms[k as SpotKey]; continue; } pay(w, money(w, d.pays), d.label.toLowerCase()); } }
  if (useOf(w, 'still') && rng.chance(0.08)) addHeat(p, 5);
  if (useOf(w, 'mother') && third) moveSentiment(w, p.hood, p.outfitId, 1, 0);
  if (useOf(w, 'garden') && Math.floor((w.day % 365.25) / 30.44) === 7) moveSentiment(w, p.hood, p.outfitId, 2, 0);
  if (useOf(w, 'bed')) {
    const men = [...new Set([...gameOf(w).friends.map((f) => f.id), ...(w.player.guys ?? [])])].map((id) => P(w, id)).filter((q): q is Person => free(w, q) && (q.heat ?? 0) > 30).sort((a, b) => (b.heat ?? 0) - (a.heat ?? 0)), was = P(w, o.hid), now = was && free(w, was) && (was.heat ?? 0) > 18 ? was : men[0];
    if (now) { if (now.id !== o.hid) remember(w, now.id, p.id, { kind: 'debt', act: 'v2_o_hid', w: 14 }); addHeat(now, -7); } o.hid = now?.id;
  } else o.hid = undefined;
}
const isAway_ = (w: World, q: Person) => !free(w, q);
export { due, showOf, isAlive, money };
