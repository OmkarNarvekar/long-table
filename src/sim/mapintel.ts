// What the map adds to the street view: how well the player hears in each neighbourhood, who he knows there, where the money is,
// and the markers for what is going on (see watch.ts for what he is allowed to know, and why).
import type { World } from './types';
import { isAlive, P } from './world';
import { hoodShares } from './street';
import { eyesOf, earsIn, favourView, GRADE_WORD, markersOf, MONTHLY_LIMIT, watchOf } from './watch';
import { ref, sources } from './view';
import { JOB } from './data/jobs';
import { manOutKnown } from './ground';
import { outNow } from './out';
import { nm } from './text';
import type { MapHood, MapMark, MapTick, MapView, FavourBox } from './viewtypes';

const me = (w: World) => w.people[w.player.charId];

export function mapIntel(w: World, hoods: MapHood[]): Pick<MapView, 'day' | 'marks' | 'ticker' | 'favours' | 'favourLeft' | 'favourMax'> {
  const pl = me(w);
  const mine = pl?.outfitId ?? undefined;
  const eyes = eyesOf(w);
  const src = sources(w);
  const friends = new Set(pl?.friends ?? []), rivals = new Set(pl?.rivals ?? []);
  // friends and rivals live somewhere, and some keep a place on a hood's streets
  const fr = new Map<number, Set<number>>(), rv = new Map<number, Set<number>>();
  const put = (m: Map<number, Set<number>>, h: number, id: number) => { let s = m.get(h); if (!s) m.set(h, (s = new Set())); s.add(id); };
  for (const id of friends) { const p = P(w, id); if (p && isAlive(p)) put(fr, p.hood, id); }
  for (const id of rivals) { const p = P(w, id); if (p && isAlive(p)) put(rv, p.hood, id); }
  for (const v of w.venues) {
    if (v.manager === undefined) continue;
    if (friends.has(v.manager)) put(fr, v.hood, v.manager);
    if (rivals.has(v.manager)) put(rv, v.hood, v.manager);
  }
  const closed = new Map<number, number>(), income = new Map<number, number>(), rival = new Map<number, number>();
  for (const v of w.venues) {
    if (v.closedUntil && v.closedUntil > w.day) closed.set(v.hood, (closed.get(v.hood) ?? 0) + 1);
    if (v.owner === mine && mine !== undefined) income.set(v.hood, (income.get(v.hood) ?? 0) + (v.earned ?? 0));
    else if (v.owner !== undefined) rival.set(v.hood, (rival.get(v.hood) ?? 0) + (v.earned ?? 0));
  }
  for (const h of hoods) {
    const e = earsIn(w, h.id, eyes, hoodShares(w, h.id));
    h.ears = { grade: e.grade, word: GRADE_WORD[e.grade], share: Math.round(e.share * 100) / 100, why: e.why, canAct: e.grade === 'dominion' || e.grade === 'medium' };
    if (mine !== undefined && (income.get(h.id) ?? 0) > 0) h.income = Math.round(income.get(h.id)!);
    // other outfits' books are only reckoned by a man who holds enough of the street to hear what they pay
    if (e.score >= 0.5 && (rival.get(h.id) ?? 0) > 0) h.rivalIncome = Math.round(rival.get(h.id)! / 50) * 50;
    const f = [...(fr.get(h.id) ?? [])].map((id) => ref(w, w.people[id], src));
    const r = [...(rv.get(h.id) ?? [])].map((id) => ref(w, w.people[id], src));
    if (f.length) h.friends = f;
    if (r.length) h.rivals = r;
    const cl = closed.get(h.id) ?? 0;
    if (cl && e.score > 0.2) h.closed = cl;
    const bl = w.hoodState[h.id].blood ?? 0;
    if (bl >= 0.8) h.blood = Math.round(bl);
  }
  const marks: MapMark[] = [];
  const fresh = (age: number) => age <= 35;
  for (const k of markersOf(w)) {
    const live = k.stage === 'planned' || k.stage === 'underway' || k.stage === 'rumour';
    marks.push({ id: `op${k.op}`, hood: k.hood, kind: k.kind as MapMark['kind'], sure: k.sure && k.stage !== 'rumour', stage: k.stage, text: k.text, fresh: fresh(k.ageDays), against: k.against, who: k.who, op: live ? k.op : undefined, ageDays: k.ageDays });
  }
  // whoever is looking at one of his own places: seen here, and dealt with on the Corner
  for (const r of w.player.corner?.raids ?? []) {
    const v = w.venues.find((x) => x.id === r.venue);
    if (!r.known || !v) continue;
    const text = `${r.known >= 3 ? 'They have picked a night for' : r.known === 2 ? 'Somebody means to take' : 'Somebody has been looking at'} ${v.name}, which is yours. See to it on the Corner.`, at = marks.find((m) => m.op === r.op);
    if (at) { at.text = text; at.against = true; } else marks.push({ id: `corner${r.op}`, hood: v.hood, kind: 'takeover', sure: r.known >= 2, stage: 'watch', text, fresh: true, against: true, ageDays: 0 });
  }
  // the player's own work in progress
  for (const j of w.jobs ?? []) {
    if (j.started === undefined || j.done) continue;
    if (!(pl && (j.leader === pl.id || j.crew.includes(pl.id)))) continue;
    const def = JOB[j.def];
    marks.push({ id: `job${j.id}`, hood: j.hood, kind: 'job', sure: true, stage: 'underway', text: `Your work under way: ${def?.label ?? 'a job'}.`, fresh: false, ageDays: w.day - j.started });
  }
  // other outfits' places with nobody in them tonight
  let gone = 0;
  const away = outNow(w);
  for (const v of w.venues) {
    if (gone >= 4 || v.manager === undefined || v.owner === undefined || v.owner === mine || !away.has(v.manager)) continue;
    const m = manOutKnown(w, v);
    if (!m) continue;
    gone++;
    marks.push({ id: `out${v.id}`, hood: v.hood, kind: 'takeover', sure: true, stage: 'watch', text: `${nm(m)} of ${w.outfits[v.owner].name} is out on a job. Nobody is minding ${v.name}.`, fresh: true, ageDays: 0 });
  }
  for (const h of hoods) {
    if (h.heat > 55) marks.push({ id: `raid${h.id}`, hood: h.id, kind: 'raid', sure: true, stage: 'watch', text: `The precinct is under pressure in ${h.name}. Raids are coming.`, fresh: false, ageDays: 0 });
    else if (h.closed) marks.push({ id: `raid${h.id}`, hood: h.id, kind: 'raid', sure: true, stage: 'after', text: `${h.closed === 1 ? 'A place' : `${h.closed} places`} in ${h.name} padlocked after a raid.`, fresh: false, ageDays: 0 });
    if (h.blood) marks.push({ id: `blood${h.id}`, hood: h.id, kind: 'blood', sure: true, stage: 'after', text: `${h.blood === 1 ? 'A killing' : 'Killings'} in ${h.name} lately.`, fresh: false, ageDays: 0 });
  }
  const S = watchOf(w);
  const ticker: MapTick[] = S.feed.filter((f) => w.day - f.day <= 45).map((f) => ({ day: f.day, hood: f.hood, text: f.text, sure: f.sure, kind: f.kind, op: f.op })).reverse();
  const favours: Record<number, FavourBox> = {};
  for (const m of marks) {
    if (m.op === undefined) continue;
    const f = favourView(w, m.op);
    if (f) favours[m.op] = f as FavourBox;
  }
  const used = S.used && S.used.m === Math.floor(w.day / 30.44) ? S.used.n : 0;
  return { day: w.day, marks, ticker, favours, favourLeft: Math.max(0, MONTHLY_LIMIT - used), favourMax: MONTHLY_LIMIT };
}
