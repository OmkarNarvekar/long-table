// Where people live, month by month. Nobody is put anywhere, and nothing is rolled for: a man stays with his ground, and packs when the work
// has been somewhere else for months or the street has been lost, so a crew ends up living where its places are. The war counts who lives in a neighbourhood, the map hears through them
// and the Corner casts from them, so all of those move too. The player's part is in move.ts, the reasons are in mind.ts and the page is view.ts.
import { director, SubDirector, type Pitch, type Scene } from '../../director';
import { bump, crewMen } from '../../crews';
import { addHeat } from '../../law';
import { dated, paper, type Routine } from '../../paper';
import { nm } from '../../text';
import { remember } from '../../world';
import { era, free, isAlive, lim, me, members, mine, orgOf, orgs, P, pay, type Ctx, type Outfit, type Part, type Person, type World } from '../kit';
import { BED, GOING, goer, reasons } from './cards';
import { groundFor, reasonToGo, sleeps, thinks } from './mind';
import { bunkOut } from './move';
import { gangGoes, homesOf, isUnder, settle, tellsYou } from './where';
import { homesView } from './view';

class Removals extends SubDirector {
  readonly name = 'who lives where';
  readonly claim = 0.8;
  scenes(): Scene[] { return [BED, GOING]; }
  ready({ w }: Ctx) { return !!w.v2?.homes && free(w, me(w)) && !!mine(w) && w.day - (homesOf(w).last ?? -99) > 120; }
  pitches(c: Ctx): Pitch[] { return reasons(c); }
  chosen(c: Ctx) { homesOf(c.w).last = c.w.day; }
}

/** Every man with a reason to move thinks about it for some months. If it's still so at the end, he goes. */
function city(c: Ctx) {
  const { w } = c, h = homesOf(w), own = w.player.auto ? undefined : me(w)?.id;
  for (const o of orgs(w)) {
    const g = groundFor(w, o);
    for (const p of members(w, o)) {
      // whoever has married since is under one roof
      const s = P(w, p.spouse); if (isAlive(s) && s.outfitId === null && s.id !== own && p.id !== own && s.hood !== p.hood) s.hood = p.hood;
      if (p.id === own || h.bunk.includes(p.id) || h.coming[p.id] !== undefined || !free(w, p)) continue;
      const x = reasonToGo(w, p, g); if (!x || (!x.soon && w.day - (h.since[p.id] ?? -9999) < 700)) { delete h.packing[p.id]; continue; }
      const was = h.packing[p.id], n = was?.to === x.to ? was.n + 1 : 1; h.packing[p.id] = { to: x.to, n }; if (n < thinks(p, x.soon)) continue;
      // one of the player's own says so first
      if (own !== undefined && tellsYou(w, p)) { if (!h.going) h.going = { id: p.id, to: x.to, why: x.why, d: w.day }; continue; }
      settle(w, p, x.to, x.why); gangGoes(w, p);
    }
  }
  if (h.going && (!goer(w) || w.day - h.going.d > 95)) { const p = goer(w); if (p && isUnder(w, p)) settle(w, p, h.going.to, h.going.why); h.going = undefined; }
}
/** The bunk room: what it costs, what it does for the ones in it, and who has outgrown it. */
function bunks(c: Ctx) {
  const { w } = c, h = homesOf(w), y = me(w), third = Math.floor(w.day / 30) % 4 === 0; let room = sleeps(w);
  for (const id of [...h.bunk]) {
    const p = P(w, id); if (!isAlive(p) || !isUnder(w, p) || p.spouse !== undefined || p.wealth > era(w, 1500) || room <= 0) { bunkOut(w, id); continue; }
    room--; if (!free(w, p)) continue; p.hood = y.hood;
    if (third) remember(w, id, y.id, { kind: 'bond', act: 'v2_hm_bunk', w: 4, stack: 400 }); if ((p.heat ?? 0) > 45) addHeat(y, 1.5);
  }
  const n = h.bunk.length; if (n) pay(w, -Math.round(era(w, 100) / 100 * 3 * n), 'feeding the bunk room');
}
/** A crew that lives in one neighbourhood is a crew. One that meets off the tram is a list of names. */
function near(c: Ctx) {
  const { w } = c, o = mine(w); if (!o) return;
  for (const k of members(w, o)) if (k.rank === 'capo') { const men = crewMen(w, k.id); if (men.length > 1) bump(w, k.id, lim((men.filter((p) => p.hood === k.hood).length / men.length - 0.25) * 1.2, -0.3, 0.9)); }
}
function month(c: Ctx) {
  const { w } = c; if (!me(w)) return; const h = homesOf(w); bunks(c); city(c); near(c);
  for (const k of Object.keys(h.packing)) if (P(w, Number(k))?.outfitId == null || !isAlive(P(w, Number(k)))) delete h.packing[Number(k)];
  for (const k of Object.keys(h.coming)) { const p = P(w, Number(k)); if (!isAlive(p) || p.hood === h.coming[p.id]) delete h.coming[Number(k)]; }
  if (Math.floor(w.day / 30.44) % 12 === 0) { for (const m of [h.since, h.no]) for (const k of Object.keys(m)) if (!isAlive(P(w, Number(k))) || w.day - m[Number(k)] > 1500) delete m[Number(k)]; }
}
/** Who has moved, as anybody in the player's outfit would hear of it. */
export const heardOf = (w: World, days: number) => homesOf(w).moves.filter((x) => x.ours && x.id !== w.player.charId && w.day - x.d < days && w.people[x.id]).reverse();
export const moveLine = (w: World, x: { id: number; to: number; from: number; why: string }) => `${nm(w.people[x.id])} has left ${w.hoods[x.from].name} for ${w.hoods[x.to].name}, ${x.why}.`;
const ROUTINE: Routine = {
  key: 'homes', label: 'Who has moved', owns: ['homes'], page: { key: 'own', at: ['where'], label: 'Who lives where' }, tip: 'Men of your outfit stay by the places they run. They move when their work has moved, or when a street has been lost, and it takes them some months to make up their minds. A man counts for more in a war over the neighbourhood that he lives in.',
  line: (w) => { if (!w.v2?.homes) return undefined; const l = heardOf(w, 31); return !l.length ? undefined : l.length === 1 ? moveLine(w, l[0]) : `${l.length} of the outfit have moved this month. ${nm(w.people[l[0].id])} is in ${w.hoods[l[0].to].name} now.`; },
  log: (w) => (w.v2?.homes ? heardOf(w, 200).slice(0, 12).map((x) => dated(x.d, moveLine(w, x))) : []),
};
export const homes: Part = {
  key: 'homes', wire: () => { director.hire(new Removals()); paper.hire(ROUTINE); }, found: (c) => { homesOf(c.w); }, month, pages: { homes: homesView },
  keep: (w) => { const h = w.v2?.homes; return h ? [...h.bunk, ...Object.keys(h.coming).map(Number), ...(h.going ? [h.going.id] : []), ...h.moves.slice(-20).map((x) => x.id)] : []; },
};
/** Men asleep behind the door. */
export const atTheDoor = (w: World) => Math.max(0.5, 1 - 0.13 * homesOf(w).bunk.filter((id) => free(w, P(w, id))).length);
