// Layer 2 views: the street map, the Family, the Ledger. Filtered through the fog like everything else.
import { rules } from './ext';
import { rankPhrase } from './text';
import { titleOf } from './data/titles';
import { deedsIn } from './hoodwork';
import { leads, capRank, myCrewTight } from './crews';
import { placeNotes, placeView } from './ground';
import { fmtDate, fmtMonth, yearOf } from './calendar';
import { RACKETS, VENUE_KINDS } from './data/rackets';
import type { Outfit, Person, Venue, World } from './types';
import { STANCE_GLOSS } from './data/gloss';
import type { Dossier, FamilyView, LedgerView, MapView, MoneyMonth, OutfitRow, TimesView, VenueView } from './viewtypes';
import { ERA, stanceOf } from './data/eras';
import { ensureEras } from './eras';
import { ensureIndex, isAlive, P, skill } from './world';
import { mindingWords } from './minding';
import { members } from './outfits';
import { controlLevel, hoodShares, venuesOf, washesOf } from './street';
import { houseRows, toldOf } from './house';
import { booksOpen, liveOutfits, outfitStrength } from './family';
import { factionViews, pastFactions } from './factionview';
import { atWar, describeOp, warsOf } from './ops';
import { GOAL_WORDS } from './orgbrain';
import { businessActions, outfitActions, venueActions } from './table';
import { ref, sources } from './view';
import { bookOf, wordOfTrouble } from './viewfavours';
import { mapIntel } from './mapintel';
import { leansOf, MOOD_LINE, moodOf } from './mood';
import { booksShut, madeChecks, voucherFor } from './oath';

const me = (w: World) => w.people[w.player.charId];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** How many colours there are besides the player's own. */
export const HUES = 11;

/** Every outfit is drawn in a colour and a hatching that stay with it for good. The player's own outfit is always 0 (oxblood).
 *  The others take the first colour nobody living has, and keep it; only when more than eleven are standing do two share one. */
export function patternOf(w: World): Map<number, number> {
  const own = rules.colours(w);
  if (own) return own;
  const pl = me(w);
  const out = new Map<number, number>();
  const all = Object.values(w.outfits).sort((a, b) => a.id - b.id);
  const live = all.filter((o) => !o.dissolved);
  const used = new Map<number, number>();
  for (const o of live) if (pl && pl.outfitId === o.id) out.set(o.id, 0);
  for (const o of live) {
    if (out.has(o.id)) continue;
    let h = o.hue;
    if (h === undefined || h < 1 || h > HUES || used.has(h)) {
      let free = 1;
      while (free <= HUES && used.has(free)) free++;
      h = free <= HUES ? free : 1 + (o.id % HUES);
      o.hue = h;
    }
    used.set(h, (used.get(h) ?? 0) + 1);
    out.set(o.id, h);
  }
  for (const o of all) if (o.dissolved) out.set(o.id, o.hue ?? 1);
  return out;
}

export function venueView(w: World, v: Venue, src?: Set<number>): VenueView {
  const pl = me(w);
  const o = v.owner !== undefined ? w.outfits[v.owner] : undefined;
  const mgr = P(w, v.manager);
  const mineOutfit = !!(pl && o && pl.outfitId === o.id);
  const knowsBooks = !w.player.fog || mineOutfit && (v.manager === pl.id || pl.rank === 'boss' || pl.rank === 'underboss' || pl.rank === 'consigliere' || (pl.rank === 'capo' && mgr?.capo === pl.id));
  return {
    id: v.id, hood: v.hood, hoodName: w.hoods[v.hood].name, kind: v.kind, kindLabel: VENUE_KINDS[v.kind].label, name: v.name, street: v.street,
    pit: mineOutfit && P(w, v.pit) ? ref(w, P(w, v.pit)!, src) : undefined,
    owner: o?.id, ownerName: o?.name, manager: mgr && (mineOutfit || !w.player.fog || (src ?? sources(w)).has(mgr.id)) ? ref(w, mgr, src) : undefined,
    racket: v.racket, racketLabel: v.racket ? RACKETS[v.racket].label : undefined, racketTold: v.racket ? toldOf(w, v.racket) : undefined, tier: v.tier, front: v.front,
    heat: Math.round(v.heat), closed: !!(v.closedUntil && v.closedUntil > w.day), earned: knowsBooks ? v.earned ?? 0 : undefined,
    mine: !!pl && v.manager === pl.id, ours: mineOutfit, actions: venueActions(w, v), notes: placeNotes(w, v), run: placeView(w, v, src),
  };
}

/** The places a man minds, for his page, with the plain sums behind what they bring in. */
export function runsOf(w: World, p: Person, src?: Set<number>): NonNullable<Dossier['runs']> | undefined {
  const mine = w.venues.filter((v) => v.manager === p.id && v.owner !== undefined);
  const m = mindingWords(skill(p, 'acumen'), capRank(w, p));
  if (!mine.length && p.rank === 'none') return undefined;
  const places = mine.map((v) => {
    const vv = venueView(w, v, src);
    const why = v.racket ? `${RACKETS[v.racket].label}, ${['', 'small', 'middling', 'big'][v.tier] ?? ''} place, ${vv.hoodName}. ${vv.heat >= 60 ? 'Running hot with the law.' : vv.heat >= 30 ? 'Drawing some attention.' : 'Quiet.'}` : undefined;
    return { id: v.id, name: v.name, hood: vv.hoodName, hoodId: v.hood, street: v.street, racket: v.racket, racketLabel: vv.racketLabel, tier: v.tier, earned: vv.earned, why };
  });
  return { cap: m.cap, take: m.take, line: m.line, places };
}

export function mapView(w: World): MapView {
  const pl = me(w);
  const pat = patternOf(w);
  const src = sources(w);
  const hoods = w.hoods.map((h) => {
    const shares = hoodShares(w, h.id);
    const control = [...shares.entries()].filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).map(([outfit, share]) => ({ outfit, share: Math.round(share * 100) / 100, level: controlLevel(share), pattern: pat.get(outfit) ?? 1 }));
    const st = w.hoodState[h.id];
    const mineS = pl && pl.outfitId !== null ? st.sent[pl.outfitId] : undefined;
    return {
      id: h.id, name: h.name, borough: h.borough, x: h.x, y: h.y, wealth: h.wealth, heritage: h.heritage, docks: h.docks, night: h.night,
      heat: Math.round(st.heat), control, venues: w.venues.filter((v) => v.hood === h.id).length,
      deeds: deedsIn(w, h.id),
      sentiment: mineS ? { respect: Math.round(mineS.respect), fear: Math.round(mineS.fear), does: leansOf(moodOf(w, h.id, pl?.outfitId)).map((l) => MOOD_LINE[l]) } : undefined,
    };
  });
  const outfits = Object.values(w.outfits).filter((o) => !o.dissolved).map((o) => outfitRow(w, o, pat, src));
  const intel = mapIntel(w, hoods);
  return {
    ...intel,
    hoods, outfits, playerHood: pl?.hood ?? 0, playerOutfit: pl?.outfitId ?? undefined, year: yearOf(w.day),
    wars: w.wars.filter((x) => !x.ended).map((x) => ({ id: x.id, a: x.a, b: x.b, aName: w.outfits[x.a]?.name ?? '', bName: w.outfits[x.b]?.name ?? '', started: yearOf(x.started), losses: x.losses.a + x.losses.b, cause: x.cause })),
    venuesByHood: Object.fromEntries(w.hoods.map((h) => [h.id, w.venues.filter((v) => v.hood === h.id).map((v) => venueView(w, v, src))])),
    times: timesView(w),
  };
}

/** The times: the era, what it changed, and every live outfit's answer to it. */
export function timesView(w: World): TimesView {
  const st = ensureEras(w);
  const e = ERA[st.key];
  const pl = me(w);
  const mine = pl?.outfitId ?? undefined;
  const sinceOf = (oid: number) => { for (let i = st.history.length - 1; i >= 0; i--) { const h = st.history[i]; if (h.outfit === oid && h.era === st.key) return yearOf(h.day); } return yearOf(st.since); };
  const stances = liveOutfits(w).map((o) => {
    const sd = stanceOf(st.key, st.stance[o.id]);
    return sd ? { outfit: o.id, name: o.name, key: sd.key, label: sd.label, short: sd.short, hint: sd.hint, gloss: STANCE_GLOSS[sd.key] ?? '', mine: o.id === mine, since: sinceOf(o.id) } : undefined;
  }).filter(Boolean) as TimesView['stances'];
  stances.sort((a, b) => Number(b.mine) - Number(a.mine) || a.name.localeCompare(b.name));
  const past: TimesView['past'] = [];
  if (mine !== undefined) {
    for (const h of st.history) {
      if (h.outfit !== mine) continue;
      const sd = stanceOf(h.era, h.stance);
      if (!sd) continue;
      const over = h.era !== st.key;
      const row = { era: h.era, name: ERA[h.era].name, label: sd.short, misread: over && !!h.misread, year: yearOf(h.day) };
      const last = past[past.length - 1];
      if (last && last.era === h.era) past[past.length - 1] = row; else past.push(row);
    }
  }
  return { key: e.key, name: e.name, from: e.from, to: e.to, line: e.line, changes: e.changes, stances, past };
}

function outfitRow(w: World, o: Outfit, pat: Map<number, number>, src: Set<number>): OutfitRow {
  const pl = me(w);
  const boss = P(w, o.boss);
  const vs = venuesOf(w, o);
  const m = members(w, o);
  return {
    id: o.id, name: o.name, kind: o.kind, heritage: o.heritage, boss: boss && isAlive(boss) ? ref(w, boss, src) : undefined,
    venues: vs.length, members: m.length, strength: Math.round(outfitStrength(w, o)), pattern: pat.get(o.id) ?? 1,
    seat: !!w.commission?.seats.includes(o.id), mine: !!pl && pl.outfitId === o.id, atWarWithYou: !!(pl && pl.outfitId !== null && atWar(w, pl.outfitId, o.id)),
    turf: o.turf.map((t) => w.hoods[t].name), founded: yearOf(o.founded), parent: o.parent !== undefined ? w.outfits[o.parent]?.name : undefined,
    actions: outfitActions(w, o),
  };
}

/** What the oath asks of the player, and who would put his name up. */
function oathView(w: World, o: Outfit, pl: Person, src: Set<number>) {
  const checks = madeChecks(w, o, pl);
  const v = voucherFor(w, o, pl);
  return { checks: checks.map((k) => ({ key: k.key, label: k.label, ok: k.ok, note: k.note })), ready: checks.every((k) => k.ok), voucher: v ? ref(w, v, src) : undefined };
}

export function familyView(w: World): FamilyView {
  const pl = me(w);
  const src = sources(w);
  const pat = patternOf(w);
  const o = pl && pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  const high = !!pl && (pl.rank === 'boss' || pl.rank === 'underboss' || pl.rank === 'consigliere' || !w.player.fog);
  const out: FamilyView = {
    others: liveOutfits(w).filter((x) => x !== o).sort((a, b) => outfitStrength(w, b) - outfitStrength(w, a)).map((x) => outfitRow(w, x, pat, src)),
    business: businessActions(w),
    dead: Object.values(w.outfits).filter((x) => x.dissolved).sort((a, b) => (b.dissolved ?? 0) - (a.dissolved ?? 0)).slice(0, 12).map((x) => ({ name: x.name, founded: yearOf(x.founded), ended: yearOf(x.dissolved!) })),
  };
  if (o && !o.dissolved && pl) {
    const m = members(w, o);
    const by = (r: string) => m.filter((p) => p.rank === r).map((p) => ref(w, p, src));
    out.outfit = {
      id: o.id, name: o.name, kind: o.kind, heritage: o.heritage, founded: yearOf(o.founded),
      boss: P(w, o.boss) && isAlive(P(w, o.boss)) ? ref(w, P(w, o.boss)!, src) : undefined,
      underboss: by('underboss')[0], consigliere: by('consigliere')[0],
      members: m.length, made: m.filter((p) => p.traits.includes('made')).length,
      kickup: Math.round(o.kickup * 100), cash: high ? Math.round(o.cash) : undefined, clean: high ? Math.round(o.clean) : undefined,
      income: high ? (o.income ?? []).slice() : undefined, goal: high && o.goal ? GOAL_WORDS[o.goal.kind] : undefined,
      narcotics: o.narcotics, booksOpen: !booksShut(w, o), seat: !!w.commission?.seats.includes(o.id), venues: venuesOf(w, o).length,
      mattresses: !!(o.mattresses && o.mattresses > w.day),
      factions: factionViews(w, o, pl, src),
      past: pastFactions(w, o),
      wars: warsOf(w, o.id).map((x) => {
        const other = w.outfits[x.a === o.id ? x.b : x.a];
        const ours = x.a === o.id ? x.losses.a : x.losses.b, theirs = x.a === o.id ? x.losses.b : x.losses.a;
        return { id: x.id, other: other?.name ?? '', otherId: other?.id ?? -1, since: fmtMonth(x.started), ours, theirs, cause: x.cause };
      }),
      ops: w.ops.filter((x) => !x.done && x.outfit === o.id && (high || x.leader === pl.id || x.team.includes(pl.id) || P(w, x.leader)?.capo === pl.capo)).map((x) => ({ id: x.id, text: describeOp(w, x), progress: Math.min(100, Math.round(x.progress)), mine: x.leader === pl.id || !!x.player })),
      you: { rank: pl.rank, title: rankPhrase(w, pl), titleNote: titleOf(o.heritage, pl.rank)?.note, capo: P(w, pl.capo) ? ref(w, P(w, pl.capo)!, src) : undefined, faction: pl.faction },
      crew: myCrewTight(w) ? { tight: myCrewTight(w)!, yours: pl.rank !== 'soldier' && pl.rank !== 'associate' } : undefined,
      oath: o.kind === 'family' && pl.rank === 'associate' && !pl.traits.includes('made') ? oathView(w, o, pl, src) : undefined,
      kind_label: o.kind === 'family' ? 'a Family' : o.kind === 'crew' ? 'a crew' : o.kind === 'syndicate' ? 'a syndicate' : 'a street gang',
    };
  }
  const cm = w.commission;
  if (cm && (!w.player.fog || (o && cm.seats.includes(o.id)) || (pl && pl.rank !== 'associate'))) {
    const knows = !w.player.fog || (o && cm.seats.includes(o.id));
    out.commission = {
      formed: yearOf(cm.formed), booksOpen: cm.booksOpen, narcotics: cm.narcotics,
      seats: cm.seats.map((id) => ({ id, name: w.outfits[id]?.name ?? '', chair: cm.chair === id })),
      votes: knows ? cm.votes.slice(-8).reverse().map((v) => ({ year: yearOf(v.day), motion: v.motion, ayes: v.ayes.length, nays: v.nays.length, passed: v.passed })) : [],
    };
  }
  return out;
}

/** The player's own money for the last year and a bit, a page for each month that had any in it. */
function moneyMonths(w: World): MoneyMonth[] {
  const out = new Map<string, MoneyMonth>(), now = fmtMonth(w.day);
  for (const l of [...(w.ledger ?? [])].sort((a, b) => b.day - a.day)) {
    if (!Math.round(l.amount)) continue;
    const label = fmtMonth(l.day), m = out.get(label) ?? { label, now: label === now, in: [], out: [], got: 0, spent: 0 };
    if (!out.has(label)) { if (out.size >= 14) break; out.set(label, m); }
    const side = l.amount > 0 ? m.in : m.out, line = cap(l.line), n = Math.abs(l.amount), same = side.find((x) => x.line === line);
    if (same) { same.amount += n; if (!same.when.includes(fmtDate(l.day))) same.when.push(fmtDate(l.day)); } else side.push({ line, amount: n, when: [fmtDate(l.day)] });
    if (l.amount > 0) m.got += n; else m.spent += n;
  }
  for (const m of out.values()) { m.in.sort((a, b) => b.amount - a.amount); m.out.sort((a, b) => b.amount - a.amount); }
  return [...out.values()];
}
export function ledgerView(w: World): LedgerView {
  const pl = me(w);
  const src = sources(w);
  const o = pl && pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  const mine = w.venues.filter((v) => pl && v.manager === pl.id).map((v) => venueView(w, v, src));
  const crew = pl && leads(pl) ? w.venues.filter((v) => v.owner === o?.id && v.manager !== pl.id && P(w, v.manager)?.capo === pl.id).map((v) => venueView(w, v, src)) : [];
  const family = pl && o && (pl.rank === 'boss' || pl.rank === 'underboss' || pl.rank === 'consigliere' || !w.player.fog) ? venuesOf(w, o).filter((v) => v.manager !== pl.id).map((v) => venueView(w, v, src)) : [];
  let washes = 0;
  if (o) for (const v of venuesOf(w, o)) if (v.front && !(v.closedUntil && v.closedUntil > w.day)) washes += washesOf(v);
  const high = !!pl && (pl.rank === 'boss' || pl.rank === 'underboss' || pl.rank === 'consigliere' || !w.player.fog);
  const book = pl ? bookOf(w, pl.houseId, src) : { owedTo: [], owes: [] };
  return {
    wealth: pl ? Math.round(pl.wealth) : 0, months: moneyMonths(w),
    mine, crew, family, houses: houseRows(w), crewTight: myCrewTight(w),
    outfit: o && high ? { name: o.name, cash: Math.round(o.cash), clean: Math.round(o.clean), kickup: Math.round(o.kickup * 100), income: (o.income ?? []).slice(), washes, fronts: venuesOf(w, o).filter((v) => v.front).length } : o ? { name: o.name, kickup: Math.round(o.kickup * 100) } : undefined,
    ...book, word: wordOfTrouble(w, src),
  };
}

export function venueDetail(w: World, id: number): VenueView | undefined {
  const v = w.venues.find((x) => x.id === id);
  return v ? venueView(w, v) : undefined;
}

