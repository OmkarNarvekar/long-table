// One neighbourhood, in full: the law and whose pocket it is in, every outfit with a stake and the men based on the spot (as much
// of them as the player could know), the people there who hold something against the player, and the shops with the families
// behind them. Filtered through the fog like everything else: a rival's capos are always named, his rank and file only if the
// player could know them, and the rest are counted, never named.
import { blockView } from './blockview';
import { VENUE_KINDS } from './data/rackets';
import { members } from './outfits';
import { reach } from './orgview';
import { SHOP_KINDS } from './proprietors';
import { holderOf, policeCover, seatOpen, seatsOf } from './seats';
import { memoryLine } from './text';
import { intelOn, ref, sources } from './view';
import { patternOf } from './view2';
import type { HoodHub, HubOutfit, HubShop } from './viewtypes';
import { ensureIndex, getRel, grudgeLevel, hatred, isAlive, P } from './world';
import type { Person, World } from './types';

const RANK_ORDER: Record<string, number> = { boss: 0, underboss: 1, consigliere: 2, capo: 3 };
const LEAD = new Set(['boss', 'underboss', 'consigliere', 'capo']);
const coverWord = (v: number) => (v >= 0.8 ? 'yours' : v >= 0.4 ? 'leaning your way' : v > 0.05 ? 'a friend or two' : v < -0.3 ? 'against you' : 'nobody');

export function hoodView(w: World, id: number): HoodHub | undefined {
  const h = w.hoods[id];
  if (!h) return undefined;
  const pl = w.people[w.player.charId];
  const oid = pl?.outfitId ?? null;
  const src = sources(w);
  const pat = patternOf(w);
  const live = Object.values(w.outfits).filter((o) => !o.dissolved);
  const alive = [...ensureIndex(w).alive].map((x) => w.people[x]).filter((p) => p.hood === id);

  // ---- the law
  const seats: HoodHub['law']['seats'] = [];
  for (const s of seatsOf(w)) {
    if (!s.hoods.includes(id) || !seatOpen(w, s)) continue;
    const holder = holderOf(w, s);
    if (!holder) continue;
    const payers = Object.entries(s.payroll).filter(([k, v]) => v > 0 && w.outfits[Number(k)] && !w.outfits[Number(k)].dissolved).sort((a, b) => b[1] - a[1]);
    const mine = oid !== null && (s.payroll[oid] ?? 0) > 0;
    seats.push({ id: s.id, inst: s.inst, title: s.title, holder: ref(w, holder, src), take: mine ? 'yours' : payers.length ? 'theirs' : 'nobody', by: mine ? undefined : payers.length ? w.outfits[Number(payers[0][0])].name : undefined, pay: mine && oid !== null ? s.payroll[oid] : undefined });
  }
  seats.sort((a, b) => (seatsOf(w).find((s) => s.id === b.id)?.weight ?? 0) - (seatsOf(w).find((s) => s.id === a.id)?.weight ?? 0) || a.id - b.id);
  const cops = alive.filter((p) => p.role === 'patrolman');
  const named = cops.slice().sort((a, b) => intelOn(w, b.id, src).level - intelOn(w, a.id, src).level || a.id - b.id).slice(0, 4).map((p) => ref(w, p, src));
  const cv = oid === null ? 0 : policeCover(w, oid, id);

  // ---- the outfits with a stake here
  const fog = w.player.fog;
  const far = pl ? reach(pl.rank) : 50;
  const outfits: HubOutfit[] = [];
  for (const o of live) {
    const here = members(w, o).filter((p) => p.hood === id);
    const venues = w.venues.filter((v) => v.hood === id && v.owner === o.id).length;
    if (!here.length && !venues && !o.turf.includes(id)) continue;
    const mine = oid === o.id;
    const known = (p: Person) => !fog || mine || p.standing >= far || intelOn(w, p.id, src).level >= 1;
    const leaders = here.filter((p) => LEAD.has(p.rank)).sort((a, b) => RANK_ORDER[a.rank] - RANK_ORDER[b.rank] || b.standing - a.standing || a.id - b.id);
    const rest = here.filter((p) => !LEAD.has(p.rank)).sort((a, b) => b.standing - a.standing || a.id - b.id);
    const men = rest.filter(known);
    outfits.push({
      id: o.id, name: o.name, mine, pattern: pat.get(o.id) ?? 0, venues, based: here.length,
      leaders: leaders.map((p) => ref(w, p, src)), men: men.map((p) => ref(w, p, src)), hidden: rest.length - men.length,
    });
  }
  outfits.sort((a, b) => Number(b.mine) - Number(a.mine) || b.venues - a.venues || b.based - a.based || a.id - b.id);

  // ---- the people who hold something against the player
  const opps: HoodHub['opps'] = [];
  if (pl) {
    for (const p of alive) {
      if (p.id === pl.id) continue;
      const level = grudgeLevel(w, p.id, pl.id);
      if (level === 'none') continue;
      const intel = intelOn(w, p.id, src).level;
      if (intel < 1 && level !== 'nemesis') continue;
      let line: string | undefined;
      if (intel >= 2) {
        const top = getRel(w, p.id, pl.id)?.mems.slice().sort((x, y) => y.w - x.w)[0];
        if (top) line = memoryLine(w, p, top, false);
      }
      opps.push({ ref: ref(w, p, src), level, line });
    }
    const order = { nemesis: 0, rival: 1, grudge: 2 };
    opps.sort((a, b) => order[a.level] - order[b.level] || hatred(w, b.ref.id, pl.id) - hatred(w, a.ref.id, pl.id) || a.ref.id - b.ref.id);
  }

  // ---- the shops, and the families behind the counters
  const shops: HubShop[] = w.venues.filter((v) => v.hood === id && SHOP_KINDS.has(v.kind)).map((v) => {
    const k = P(w, v.proprietor);
    const keeper = isAlive(k) ? k : undefined;
    const owner = v.owner !== undefined ? w.outfits[v.owner] : undefined;
    return {
      id: v.id, name: v.name, street: v.street, kindLabel: VENUE_KINDS[v.kind].label, closed: !!(v.closedUntil && v.closedUntil > w.day),
      proprietor: keeper ? ref(w, keeper, src) : undefined, family: keeper ? { id: keeper.houseId, name: w.houses[keeper.houseId]?.name ?? keeper.last } : undefined,
      pays: owner && !owner.dissolved ? owner.name : undefined, ours: !!owner && oid === owner.id,
    };
  }).sort((a, b) => a.name.localeCompare(b.name));

  return { id, name: h.name, borough: h.borough, law: { cover: { value: Math.round(cv * 100) / 100, word: coverWord(cv) }, seats, beat: { count: cops.length, named } }, outfits, opps, shops, block: blockView(w, id) };
}
