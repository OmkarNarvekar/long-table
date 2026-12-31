// The war board. The base game fights the war month by month: fronts, hunts, men in hiding. This lays the whole of it out so that
// it can be played: everything of theirs that can be gone for, everything of yours that can be, and one job a week for each crew.
// You see what somebody has found out, and no more. What you may order depends on the chair you sit in.
import { ground } from './homes/ground';
import { did } from './town/trades';
import { beating, failedHit, murder } from '../acts';
import { addHeat as hoodHeat, claimVenue } from '../street';
import { crewMen, isPicked } from '../crews';
import { crewNameOf } from '../crewnames';
import { evOpt as opt } from '../events';
import { director, type Cast } from '../director';
import { Caller, type Offer } from '../directors/caller';
import { Live } from '../cards/live';
import type { Stage } from '../cards/stage';
import { addHeat } from '../law';
import { atWar, closeWar, declareWar, recordLoss } from '../ops';
import { inmates } from '../prison';
import { scuffle } from '../threads/rivalry';
import { diary, isHiding, sideOf } from '../war';
import { closeKin, kinLabel, remember } from '../world';
import { He, he, him, his, nm } from '../text';
import type { War, WarFront } from '../types';
import type { CallCount } from '../viewtypes';
import { KINDS } from './data/kinds';
import { COMMUNITIES, communityOf } from './data/tables';
import { heard, unheard } from '../again';
import { AIMS, CALLED, CALLED_TITLES, CATS, COMING, COMING_REST, COMING_TITLES, COMING_TOP, HABITS, LIST, LIST_AGAIN, LIST_TITLES, NERVES, NIGHT, RUN_END, STAKE_WHY, TABLE, TASK_KEYS, TASKS, TERMS, WHY_OPEN, type CatKey } from './data/war';
import { contact, patronOf, strike, under } from './affiliates';
import { consOf, isUp, upstairs } from './office';
import { TIERS } from './data/tiers';
import type { Board, TaskKey } from './types';
import { acts, anew, another, boss, cap, era, free, has, isAlive, isInside, known, leads, lim, list, loyalty, me, members, mine, monthsSince, offers, officeOf, orgOf, orgs, P, pay, raise, rest, rested, skill, teach, tell, v2, venuesOf, $, type Ctx, type Outfit, type Part, type Person, type World, type Z } from './kit';

const warOf = (w: World, b: Board | undefined): War | undefined => (b ? w.wars.find((x) => x.id === b.war) : undefined);
export const boardsOf = (w: World) => v2(w).boards.filter((b) => { const x = warOf(w, b); return x && !x.ended; });
const foe = (w: World, war: War, o: Outfit) => w.outfits[war.a === o.id ? war.b : war.a];
const sign = (war: War, o: Outfit) => (war.a === o.id ? 1 : -1);
const say = (s: string, p: Person, m?: Person) => s.replace(/\{n\}/g, nm(p)).replace(/\{m\}/g, m ? nm(m) : '').replace(/\{He\}/g, He(p)).replace(/\{he\}/g, he(p)).replace(/\{his\}/g, his(p)).replace(/\{him\}/g, him(p));
const log = (b: Board, w: World, t: string, tone?: string) => { b.log.push({ d: w.day, t, tone }); if (b.log.length > 40) b.log.shift(); };
export const crewLeads = (w: World, o: Outfit): Person[] => members(w, o).filter((p) => (p.rank === 'capo' || p.rank === 'underboss') && free(w, p));
export const push = (war: War, o: Outfit, hood: number, n: number) => { const f = (war.fronts ?? []).find((x) => x.hood === hood && x.ended === undefined); if (f) f.push = (f.push ?? 0) + n * sign(war, o); };

// ------------------------------------------------------------------ who may order what

const TOP = ['boss', 'underboss', 'consigliere'];
/** The men he can send himself: nobody, his own crew, or everybody. */
function mySquad(z: Z): Person[] { const { w, me: p, o } = z; if (!o) return []; if (leads(w, o) || p.rank === 'underboss') return members(w, o).filter((x) => x.id !== p.id && free(w, x) && !isUp(w, x) && x.rank !== 'consigliere'); return crewMen(w, p.id).filter((x) => free(w, x)); }
const mayCrew = (z: Z, capo: number) => capo === z.me.id || leads(z.w, z.o) || z.me.rank === 'underboss';
const mayQuiet = (z: Z) => leads(z.w, z.o) || z.me.rank === 'consigliere';
const cur = (z: Z): { b: Board; war: War; o: Outfit; e: Outfit } | undefined => { const { w, o } = z; if (!o) return undefined; const b = boardsOf(w).find((x) => { const q = warOf(w, x)!; return q.a === o.id || q.b === o.id; }), war = warOf(w, b); return b && war ? { b, war, o, e: foe(w, war, o) } : undefined; };
const watched = (b: Board, id: number) => b.seen[id] ?? 0;
const open = (w: World, b: Board, id: number) => b.exposed.find((x) => x.who === id && x.until > w.day);
/** What stands round a man: the crew told to guard him, unless they have been given a reason to look the other way. */
export function guarded(w: World, t: Person, by: number): number {
  if (!w.v2) return 0; let n = 0;
  for (const b of boardsOf(w)) { const war = warOf(w, b)!; if (!sideOf(war, t.outfitId) || !sideOf(war, by)) continue; for (const g of b.guards) if (g.of === t.id) { const c = w.people[g.from]; if (!isAlive(c)) continue; n += loyalty(w, c.id, t.id) < -18 ? -0.12 : 0.16; } for (const [id, k] of Object.entries(b.tasks)) if (k.k === 'guard' && k.target === t.id && isAlive(w.people[Number(id)])) n += 0.16; }
  if (atWar(w, t.outfitId ?? -1, by) && ['boss', 'underboss'].includes(t.rank)) n += 0.05;
  return Math.min(0.35, n);
}
const hitOdds = (w: World, b: Board, war: War, x: Person, t: Person) => { const e = w.outfits[t.outfitId ?? -1], s = watched(b, t.id); return lim(0.28 + s * 0.09 + (open(w, b, t.id) ? 0.2 : 0) + (skill(x, 'nerve') - skill(t, 'cunning')) / 40 - guarded(w, t, x.outfitId ?? -1) - (t.rank === 'boss' ? 0.14 : TOP.includes(t.rank) ? 0.08 : 0) - (isHiding(w, t) && !(war.found ?? []).includes(t.id) ? 0.3 : 0) - (e?.mattresses && e.mattresses > w.day ? 0.12 : 0), 0.04, 0.9); };

// ------------------------------------------------------------------ the beginning

function begin(c: Ctx, war: War) {
  const { w, rng } = c, a = w.outfits[war.a], b = w.outfits[war.b]; if (!a || !b) return;
  for (const [o, e] of [[a, b], [b, a]] as const) answerCall(c, war, o, e);
  const o = mine(w); if (!o || (o !== a && o !== b)) return;
  const e = foe(w, war, o), bd: Board = { war: war.id, seen: {}, exposed: [], tasks: {}, guards: [], round: 0, next: w.day + 7, log: [], orders: [], nerve: {}, stake: {}, watched: 0, pace: v2(w).boards[v2(w).boards.length - 1]?.pace ?? 'big' };
  v2(w).boards.push(bd); if (v2(w).boards.length > 6) v2(w).boards.shift();
  // the faces everybody knows are known from the start
  for (const p of members(w, e)) if (TOP.includes(p.rank) || p.rank === 'capo') bd.seen[p.id] = 1;
  for (const p of members(w, o)) if (TOP.includes(p.rank) || p.rank === 'capo') bd.stake[p.id] = Math.round((p.rank === 'capo' ? 12 : p.rank === 'consigliere' ? -28 : 0) + (has(p, 'hotblooded') ? 24 : 0) + (has(p, 'ambitious') ? 14 : 0) - (has(p, 'greedy') ? 18 : 0) - (has(p, 'patient') ? 14 : 0) + (e.turf.includes(p.hood) ? 20 : -6) + rng.int(-10, 10));
  teach(c, 'board', 'How a war is run', 'It\'s all on one board now. Yours on the left, theirs on the right, and the streets you are fighting over between. You see what your people have found out, and nothing else. Each crew does one thing a week: hit, hold a street, guard, watch or earn. A crew that is guarding a man is not guarding a door. Every name has under it what could be done about it, and by whom. If you would rather not run it week by week, say so among your orders, and it will run itself.');
  tie(c, war, o, e);
}
/** The gangs that answer to each side: some turn out, some have a cold, and some have had a better offer. */
function answerCall(c: Ctx, war: War, o: Outfit, e: Outfit) {
  const { w, rng } = c, came: string[] = [], stalled: string[] = [], gone: string[] = [];
  for (const d of under(w, o)) {
    const g = w.outfits[d.gang]; if (!g || d.depth === 'paying' && !d.war) continue;
    const h = d.leash + (d.war ? 12 : -10) + (d.depth === 'close' ? 15 : 0) + rng.int(-14, 14) - (orgOf(w, o).kind === 'cells' ? 16 : 0);
    if (hands(w, g)) { raise(c, 'v2_called', { war: war.id, to: o.id, against: e.id }); continue; }
    if (h > 52) { came.push(g.name); d.war = true; push(war, o, orgOf(w, g).hood, 4 * TIERS[orgOf(w, g).tier].weight); (e.grudges ??= {})[g.id] = (e.grudges[g.id] ?? 0) + 5; }
    else if (h > 22) { stalled.push(g.name); d.leash = lim(d.leash - 3); }
    else { gone.push(g.name); v2(w).deals = v2(w).deals.filter((x) => x !== d); strike(c, g, e, { depth: 'record', leash: 50, war: true }); }
  }
  // (two wars in one month call the same gangs, and he has heard how they answer)
  if (mine(w) !== o || !(came.length + stalled.length + gone.length) || !rested(w, 'called', 60)) return; rest(w, 'called');
  const line = (k: keyof typeof CALLED, gs: string[]) => cap(anew(c, `v2:called:${k}`, CALLED[k]).replace(/\{g\}/g, list(gs)).replace(/\{e\}/g, e.name));
  tell(c, anew(c, 'v2:called:title', CALLED_TITLES[leads(w, o) ? 'you' : 'them']), [line(came.length ? 'came' : 'nobody', came), stalled.length ? line('stalled', stalled) : '', gone.length ? line('gone', gone) : ''].filter(Boolean).join(' '));
}
const hands = (w: World, o: Outfit) => leads(w, o) && !w.player.auto;
/** Somebody on the other side is yours, or was once. */
function tie(c: Ctx, war: War, o: Outfit, e: Outfit) {
  const { w } = c, p = me(w), kin = closeKin(w, p).concat(closeKin(w, p).flatMap((k) => closeKin(w, k))).find((x) => isAlive(x) && x.id !== p.id && x.outfitId === e.id), old = members(w, e).find((x) => (v2(w).small?.class1920.includes(x.id) || loyalty(w, p.id, x.id) > 35) && free(w, x)), x = kin ?? old;
  if (!x || w.player.auto || !rested(w, `tie:${x.id}`, 1100)) return; rest(w, `tie:${x.id}`); raise(c, 'v2_tie', { who: x.id, blood: kin ? 1 : 0, how: kin ? kinLabel(w, p, x) ?? (x.sex === 'f' ? 'kinswoman' : 'kinsman') : 'an old friend', war: war.id, code: orgOf(w, o).code });
}

// ------------------------------------------------------------------ a week of it

/** A war has its board from its first morning. */
function fresh(c: Ctx) {
  const { w } = c, v = v2(w);
  for (const war of w.wars) { if (war.ended || (v.tried ??= {})[-war.id] !== undefined) continue; v.tried[-war.id] = w.day; begin(c, war); }
}
function weekly(c: Ctx) {
  const { w } = c, v = v2(w);
  for (const b of v.boards) { const war = warOf(w, b); if (war?.ended && b.host !== -1) { b.host = -1; after(c, war); } }
  const o = mine(w); if (!o) return;
  for (const b of boardsOf(w)) { const war = warOf(w, b)!; if ((war.a === o.id || war.b === o.id) && b.next <= w.day) { b.next = w.day + 7; round(c, b, war, o, foe(w, war, o)); } }
}
/** Both sides move at once. A crew sent out leaves something open behind it, and may find nobody at home. */
function round(c: Ctx, b: Board, war: War, o: Outfit, e: Outfit) {
  const { w, rng } = c; b.round++;
  const auto = w.player.auto || b.pace === 'none' || !(TOP.includes(me(w).rank) && me(w).rank !== 'consigliere');
  const ours = crewLeads(w, o), theirs = crewLeads(w, e), plan = new Map<number, TaskKey>();
  for (const k of ours) if (!b.tasks[k.id] || (auto && k.id !== me(w).id)) b.tasks[k.id] = pick(c, w, war, o, k, (b.stake[k.id] ?? 0) / 100);
  for (const k of theirs) plan.set(k.id, pick(c, w, war, e, k, 0).k);
  const guardsOut = [...plan.values()].filter((x) => x === 'guard').length, lines: string[] = [];
  const muscle = (o2: Outfit) => KINDS[orgOf(w, o2).kind].war;
  for (const k of ours) {
    const t = b.tasks[k.id], men = crewMen(w, k.id).filter((x) => free(w, x) && x.id !== w.player.charId), n = men.length + 1, f = (muscle(o).hit + (b.hired?.ours ? 0.25 : 0)); if (!t) continue;
    if (t.k === 'hold') push(war, o, t.target ?? war.fronts?.find((x) => x.ended === undefined)?.hood ?? -1, Math.min(9, 1.4 * n) * muscle(o).hold);
    else if (t.k === 'earn') o.cash += era(w, 60) * n;
    else if (t.k === 'hunt') { const m = rng.pick(members(w, e).filter((p) => watched(b, p.id) < 3)); if (m && rng.chance(0.3 + skill(k, 'cunning') / 40)) { b.seen[m.id] = watched(b, m.id) + 1; lines.push(`${nm(k)}'s men have been following ${nm(m)}. ${m.sex === 'm' ? 'He' : 'She'} ${habit(m)}.`); } }
    else if (t.k === 'hit') {
      const tk = rng.pick(theirs), foes = tk ? crewMen(w, tk.id).filter((x) => free(w, x) && x.id !== w.player.charId) : [], x = rng.pick(men), y = rng.pick(foes);
      if (!x || !y) continue; const at = plan.get(tk!.id);
      if (at === 'hunt' || at === 'hit') { if (rng.chance(0.35)) { lines.push(`${nm(k)} sent four men to ${nm(tk!)}'s club, and there was only an old man there, asleep. The rest of them were out looking for you.`); continue; } }
      blow(c, b, war, x, y, rng.chance(lim(0.5 * f - guardsOut * 0.05 + (skill(k, 'nerve') - 10) * 0.02, 0.15, 0.8)), lines);
    }
  }
  for (const k of theirs) {
    const t = plan.get(k.id), men = crewMen(w, k.id).filter((x) => free(w, x) && x.id !== w.player.charId), x = rng.pick(men);
    if (t === 'hold') { const f = rng.pick((war.fronts ?? []).filter((q) => q.ended === undefined)); if (f) push(war, e, f.hood, Math.min(9, 1.4 * men.length + 1) * muscle(e).hold); }
    if (t !== 'hit' || !x || !rng.chance(0.75)) continue;
    // they look for a crew that is not at home
    const soft = ours.filter((q) => b.tasks[q.id]?.k !== 'guard'), tk = rng.pick(soft.length ? soft : ours), y = tk && rng.pick(crewMen(w, tk.id).filter((q) => free(w, q) && q.id !== w.player.charId));
    if (y) blow(c, b, war, x, y, rng.chance(0.42 * muscle(e).hit), lines);
  }
  runs(c, b, war, o, e, lines); nerves(c, b, o, e, lines); openings(c, b, e, lines); yard(c, o, e, lines); guardsPolitics(c, b, war, o); money(c, b, o, e); vultures(c, war, o, e, lines);
  for (const l of lines.slice(0, 6)) log(b, w, l);
  if (lines[0]) diary(war, w.day, lines[0]);
  if (b.round > 1 && reached(w, b, war, o, e) && !b.aim?.done) { b.aim!.done = true; if (leads(w, o) && !w.player.auto) raise(c, 'v2_won', { war: war.id }); }
  if (b.pace === 'all' && lines.length && director.clear(w) && !w.player.auto) raise(c, 'v2_morning', { text: lines.slice(0, 4).join(' ') });
}
function pick(c: Ctx, w: World, war: War, o: Outfit, k: Person, stake: number): { k: TaskKey; target?: number } {
  const { rng } = c, front = rng.pick((war.fronts ?? []).filter((f) => f.ended === undefined)) as WarFront | undefined, bs = boss(w, o);
  const t = rng.weighted(TASK_KEYS, (x) => ({ hit: 1 + (has(k, 'hotblooded') ? 1 : 0) + stake, hold: front ? 1.2 : 0, guard: 0.5 + (has(k, 'loyal') ? 0.6 : 0), hunt: 0.6 + skill(k, 'cunning') / 25, earn: 0.5 + (has(k, 'greedy') ? 1 : 0) + (o.cash < 0 ? 1.5 : 0) })[x])!;
  return { k: t, target: t === 'hold' ? front?.hood : t === 'guard' ? bs?.id : undefined };
}
const habit = (p: Person) => { const h = HABITS[p.id % HABITS.length]; return p.sex === 'm' ? h : h.replace('his mother', 'her mother').replace('his shoes', 'her shoes').replace(' he ', ' she ').replace('a girl', 'a man').replace('himself', 'herself'); };
function blow(c: Ctx, b: Board, war: War, x: Person, y: Person, ok: boolean, lines: string[]) {
  const { w, rng } = c, [win, lose] = ok ? [x, y] : [y, x], r = rng.next(), night = (k: keyof typeof NIGHT, n: Person, m: Person) => say(anew(c, `v2:night:${k}`, NIGHT[k]), n, m);
  if (r < 0.07) { murder(c, win, lose, { reason: 'the war', war: war.id, place: 'on the way home' }); recordLoss(w, war.id, lose); lines.unshift(night('dead', lose, win)); }
  else if (r < 0.5) { scuffle(c, win, lose, true); lines.push(night('hurt', lose, win)); }
  else lines.push(ok ? night('missed', y, x) : night('turned', x, y));
  hoodHeat(w, y.hood, 2); b.watched = lim(b.watched + 3);
}
/** Envelopes still have to be carried, every week, by somebody, down a street. */
function carrierFor(w: World, o: Outfit, rng: Ctx['rng']): Person | undefined {
  const cons = consOf(w, o) ?? boss(w, o); if (!cons) return undefined; const wise = skill(cons, 'acumen') + skill(cons, 'discretion');
  const pool = [...upstairs(w, o), ...members(w, o).filter((p) => isPicked(w, p) || p.rank === 'soldier')].filter((p) => free(w, p) && p.id !== w.player.charId);
  return wise < 22 ? rng.pick(upstairs(w, o).filter((p) => free(w, p))) ?? rng.pick(pool) : rng.weighted(pool, (p) => Math.max(0.05, (has(p, 'coward') ? 0.05 : 1) * (0.2 + skill(p, 'nerve') / 12) * (p.rank === 'soldier' ? 1.2 : 1) * (officeOf(w, o).pencil === p.id ? 0.1 : 1)));
}
function hitRun(c: Ctx, war: War, by: Outfit, on: Outfit, x: Person): { t: string; how: keyof typeof RUN_END } {
  const { w, rng } = c, nerve = skill(x, 'nerve'), how = rng.weighted(['fled', 'fought', 'gave', 'taken'] as const, (k) => ({ fled: 1 + skill(x, 'cunning') / 10, fought: nerve / 9, gave: has(x, 'coward') ? 3 : 0.6, taken: 0.7 + (isUp(w, x) ? 0.4 : 0) })[k])!;
  const n = Math.min(Math.max(0, on.cash), era(w, 900));
  if (how === 'gave' || how === 'taken') { on.cash -= n; by.cash += n; for (const d of on.turf) hoodHeat(w, d, 3); }
  if (how === 'fought') x.health = Math.max(10, x.health - 25); if (how === 'fought' || how === 'fled') x.standing = Math.min(100, x.standing + 4);
  if (how === 'taken') { const k = Math.min(3, officeOf(w, on).book); officeOf(w, on).book -= k; officeOf(w, by).book += k; const cons = consOf(w, on); if (x.rank === 'soldier' && x.capo !== undefined && cons) remember(w, x.capo, cons.id, { kind: 'slight', act: 'v2_sent_mine', w: 12 }); }
  const ours = by === mine(w), t = say(anew(c, `v2:run:${how}`, RUN_END[how]).replace(/\{T\}/g, ours ? 'Your people' : 'They').replace(/\{t\}/g, ours ? 'your people' : 'they'), x); diary(war, w.day, t); return { t, how };
}
function runs(c: Ctx, b: Board, war: War, o: Outfit, e: Outfit, lines: string[]) {
  const { w, rng } = c; if (!rng.chance(0.22)) return; if (b.hired?.theirs === undefined && rng.chance(0.1)) b.hired = { ...b.hired, theirs: w.day };
  const chosen = P(w, b.tasks[-1]?.target), x = isAlive(chosen) && free(w, chosen) ? chosen : carrierFor(w, o, rng); if (!x) return;
  if (b.tasks[-2]) { if (rng.chance(0.5)) return; }                              // the other road: slower, dearer and safer
  if (b.bait) { b.bait = undefined; const y = rng.pick(members(w, e).filter((p) => free(w, p) && p.rank === 'soldier')); if (y) { b.seen[y.id] = 3; b.exposed.push({ who: y.id, until: w.day + 14, why: 'He took an empty envelope, and he has been followed home' }); lines.push(`They took the bait. There was a laundry list in the envelope, and ${nm(y)} was followed all the way home with it.`); } return; }
  const r = hitRun(c, war, e, o, x); lines.push(r.t); if (r.how !== 'taken') return;
  // (it can go twice in a month: that one is on the board, and the next letter knows about it)
  b.lists = (b.lists ?? 0) + 1; if (!rested(w, 'list', 120)) return; rest(w, 'list'); tell(c, anew(c, 'v2:list:title', LIST_TITLES), `${r.t} ${b.lists > 1 ? anew(c, 'v2:list:again', LIST_AGAIN) : anew(c, 'v2:list', LIST)}`);
}
function nerves(c: Ctx, b: Board, o: Outfit, e: Outfit, lines: string[]) {
  const { w, rng } = c, deep = (x: Outfit) => (x.mattresses && x.mattresses > w.day ? 2 : 1), all = members(w, o).filter((p) => p.rank === 'soldier' && free(w, p) && p.id !== w.player.charId);
  for (const p of rng.shuffle(all).slice(0, 5)) b.nerve[p.id] = lim((b.nerve[p.id] ?? 0) + rng.int(2, 9) * deep(o) - skill(p, 'nerve') * 0.35);
  const cr = all.find((p) => (b.nerve[p.id] ?? 0) > 55); if (cr) { b.nerve[cr.id] = 10; const t = `${nm(cr)} ${say(anew(c, 'v2:nerve', NERVES), cr)}.`; lines.push(t); const cons = consOf(w, e); if (cons && skill(cons, 'cunning') > 11 && rng.chance(0.4)) { const h = members(w, e).find((p) => p.rank === 'soldier' && free(w, p)); if (h) { const war = warOf(w, b)!; if (rng.chance(0.4)) { murder(c, h, cr, { reason: 'the war', war: war.id, place: 'outside his own front door' }); recordLoss(w, war.id, cr); lines.unshift(`Somebody let slip that ${nm(cr)} had gone home for an evening. ${nm(h)} was there first.`); } else failedHit(c, h, cr); } } }
  const th = rng.pick(members(w, e).filter((p) => p.rank === 'soldier' && free(w, p))), cons = consOf(w, o); if (th && cons && rng.chance(0.08 + skill(cons, 'cunning') / 120)) { b.seen[th.id] = 3; b.exposed.push({ who: th.id, until: w.day + 12, why: 'He couldn\'t stand it any more, and has gone home to his wife' }); lines.push(`Word from the neighbourhood: ${nm(th)} of ${e.name} has slipped off home. It won't last.`); }
}
function openings(c: Ctx, b: Board, e: Outfit, lines: string[]) {
  const { w, rng } = c; b.exposed = b.exposed.filter((x) => x.until > w.day && isAlive(w.people[x.who]));
  const p = rng.pick(members(w, e).filter((x) => watched(b, x.id) >= 2 && free(w, x) && !open(w, b, x.id))); if (p && rng.chance(0.3)) { const why = rng.pick(WHY_OPEN); b.exposed.push({ who: p.id, until: w.day + rng.int(8, 18), why }); lines.push(`${nm(p)}: ${why.charAt(0).toLowerCase()}${why.slice(1).replace(/\bHis\b/g, his(p))}. It is a chance, for a week or so.`); }
}
/** Men of both sides, one yard, and no doors that lock from the inside. */
function yard(c: Ctx, o: Outfit, e: Outfit, lines: string[]) {
  const { w, rng } = c; if (!rng.chance(0.12)) return; const pr = inmates(w).filter((p) => p.outfitId === o.id || p.outfitId === e.id), keys = new Set(pr.map((p) => p.inside?.prison));
  for (const k of keys) { const x = pr.filter((p) => p.inside?.prison === k && p.outfitId === o.id && p.id !== w.player.charId), y = pr.filter((p) => p.inside?.prison === k && p.outfitId === e.id); if (!x.length || !y.length) continue; const we = rng.chance(x.length / (x.length + y.length)), a = rng.pick(we ? x : y)!, d = rng.pick(we ? y : x)!; beating(c, a, d, 'in the yard'); lines.push(`Inside, ${nm(a)} got to ${nm(d)} by the laundry door. There are ${x.length} of ours in there and ${y.length} of theirs, and one yard.`); return; }
}
/** Men to stand round the top are offered by somebody, and he has his reasons. */
function guardsPolitics(c: Ctx, b: Board, war: War, o: Outfit) {
  const { w, rng } = c; b.guards = b.guards.filter((g) => isAlive(w.people[g.of]) && isAlive(w.people[g.from])); if (!rng.chance(0.16)) return;
  const tops = members(w, o).filter((p) => ['boss', 'underboss'].includes(p.rank) && isAlive(p)), k = rng.pick(crewLeads(w, o).filter((p) => p.rank === 'capo' && p.id !== w.player.charId)), t = rng.pick(tops); if (!k || !t || b.guards.some((g) => g.of === t.id && g.from === k.id)) return;
  if (t.id === w.player.charId) return; // he is asked himself (BOARD_CALLS)
  if (accepts(w, t, k)) { b.guards.push({ of: t.id, from: k.id, since: w.day }); log(b, w, `${nm(k)} has put four of ${his(k)} men on ${nm(t)}'s door.`); } else remember(w, k.id, t.id, { kind: 'slight', act: 'v2_no_guards', w: 7 });
}
/** What a war has to say to the player himself: that one is coming, and once there is one, a captain who wants his own men on his door. */
const BOARD_CALLS = new Caller('a war, and the weeks before one', { offers: (c) => [...brewing(c), ...guards(c)] });
function guards(c: Ctx): Offer[] {
  const { w, rng } = c, p = me(w), o = mine(w); if (!w.v2 || !o || w.player.auto || !isAlive(p) || !['boss', 'underboss'].includes(p.rank)) return [];
  const tops = members(w, o).filter((q) => ['boss', 'underboss'].includes(q.rank) && isAlive(q)).length, often = Math.min(0.9, 1.1 * (1 - (1 - 0.16 / Math.max(1, tops)) ** 4.3));
  // a captain asks once in a war, and not the same one every year. Two of them don't come in one season.
  const had = v2(w).doors ?? {}, may = (k: Person, war: number) => had[k.id] === undefined || (had[k.id].war !== war && w.day - had[k.id].d > 365); if (!rested(w, 'doors', 150)) return [];
  return boardsOf(w).filter((b) => { const war = warOf(w, b)!; return (war.a === o.id || war.b === o.id) && rng.chance(often); }).flatMap((b) => crewLeads(w, o).filter((k) => k.rank === 'capo' && k.id !== p.id && !b.guards.some((g) => g.of === p.id && g.from === k.id) && may(k, b.war)).map((k) => ({ kind: 'v2_guards', with: { from: k.id, war: b.war }, taken: () => rest(w, 'doors') })));
}
const accepts = (w: World, t: Person, k: Person) => loyalty(w, t.id, k.id) - (has(t, 'paranoid') ? 45 : 0) - (has(t, 'proud') ? 10 : 0) > -4;
/** Nobody can tell you exactly how long the money lasts. A good consigliere can come close. */
function money(c: Ctx, b: Board, o: Outfit, e: Outfit) {
  const { w, rng } = c, cost = (x: Outfit) => Math.max(1, members(w, x).length * era(w, 26) * (x.mattresses && x.mattresses > w.day ? 1.5 : 1) * (b.hired ? 1.15 : 1));
  o.cash -= cost(o) * 0.35; e.cash -= cost(e) * 0.35; const cons = consOf(w, o), eye = cons ? skill(cons, 'acumen') : 4, fog = (n: number, k: number) => Math.max(0, Math.round(n * (1 + (rng.next() - 0.5) * Math.max(0.04, (18 - eye) / 10) * k)));
  b.weeks = { ours: fog(Math.max(0, o.cash) / cost(o), 0.6), theirs: fog(Math.max(0, e.cash) / cost(e), 1.6) };
}
function vultures(c: Ctx, war: War, o: Outfit, e: Outfit, lines: string[]) {
  const { w, rng } = c; if (!rng.chance(0.035)) return; const weak = o.cash < e.cash ? o : e, v = rng.pick(venuesOf(w, weak).filter((q) => q.tier <= 2 && q.id !== orgOf(w, weak).home)), th = v && rng.pick(orgs(w, 1, 2).filter((x) => ground(w, x, v) !== undefined && x !== o && x !== e && !hands(w, x) && patronOf(w, x) !== weak && !atWar(w, x.id, weak.id)));
  if (!th || !v) return; claimVenue(c, v, th, true); (weak.grudges ??= {})[th.id] = (weak.grudges[th.id] ?? 0) + 16; lines.push(`While everybody was looking the other way, ${th.name} walked into ${v.name} and changed the locks.`); diary(war, w.day, `${cap(th.name)} helped themselves to ${v.name}.`);
}
function reached(w: World, b: Board, war: War, o: Outfit, e: Outfit): boolean { const a = b.aim; if (!a) return false; if (a.kind === 'street') return !venuesOf(w, e).some((v) => v.hood === a.target) || (war.fronts ?? []).some((f) => f.hood === a.target && f.won === o.id); if (a.kind === 'man') return !isAlive(w.people[a.target]); if (a.kind === 'debt') return e.cash < era(w, 500); return !!e.dissolved || members(w, e).length < 6; }

/** How long a side's money lasts it, in words. */
const warLasts = (n: number) => (n > 60 ? 'more than a year' : n < 1 ? 'gone already' : n === 1 ? 'about a week' : `about ${n} weeks`);
const menWord = (n: number) => (n ? `${n} ${n === 1 ? 'man' : 'men'}` : 'Nobody left');

/** Before anybody declares anything there are a few weeks when everybody knows. */
function brewing(c: Ctx): Offer[] {
  const { w, rng } = c, o = mine(w); if (!w.v2 || !o || orgOf(w, o).tier > 2 || boardsOf(w).length) return [];
  const e = threat(w, o), v = v2(w); if (!e || (v.tried?.[e.id * 1000 + 7] ?? 0) > w.day - 400 || !rested(w, 'coming', 150) || !rng.chance(0.8)) return [];
  const tails = TOP.includes(me(w).rank) || leads(w, o) ? COMING_TOP : COMING_REST, sign = unheard(c, 'v2:coming', COMING), tail = unheard(c, 'v2:coming:what', tails), title = unheard(c, 'v2:coming:title', COMING_TITLES);
  return [{ kind: 'v2_note', matters: 0.9, taken: () => { (v.tried ??= {})[e.id * 1000 + 7] = w.day; rest(w, 'coming'); heard(w, 'v2:coming', COMING, sign); heard(w, 'v2:coming:what', tails, tail); heard(w, 'v2:coming:title', COMING_TITLES, title); }, with: { title, text: `${sign} ${tail}`.replace(/(^|\. )\{e\}/g, (_m, p: string) => `${p}${cap(e.name)}`).replace(/\{e\}/g, e.name) } }];
}
const threat = (w: World, o: Outfit): Outfit | undefined => orgs(w, 1, 2).filter((e) => e !== o && !atWar(w, o.id, e.id)).map((e) => ({ e, n: (e.grudges?.[o.id] ?? 0) + (o.grudges?.[e.id] ?? 0) * 0.5 })).filter((x) => x.n > 42).sort((a, b) => b.n - a.n)[0]?.e;

/** What a war leaves: widows, chairs, heroes, and young men who only know how to do one thing. */
function after(c: Ctx, war: War) {
  const { w } = c, o = mine(w); if (!o || (war.a !== o.id && war.b !== o.id)) return;
  const dead = (war.dead ?? []).map((id) => w.people[id]).filter((p) => p && p.outfitId === o.id), widows = dead.filter((p) => { const x = P(w, p.spouse); return isAlive(x) && x.sex === 'f'; });
  for (const h of o.turf) v2(w).temp[h] = lim((v2(w).temp[h] ?? 0) + 8);
  if (!hands(w, o) || (!dead.length && !rested(w, 'after', 200))) return; rest(w, 'after');
  // (whoever has been thanked for one war isn't sitting there again after the next)
  const hero = members(w, o).filter((p) => p.id !== w.player.charId && p.rank === 'soldier' && p.kills > 0 && rested(w, `hero:${p.id}`, 1500)).sort((a, b) => b.kills - a.kills)[0]; if (hero) rest(w, `hero:${hero.id}`);
  raise(c, 'v2_after', { war: war.id, widows: widows.length, dead: dead.length, hero: hero ? hero.id : -1 });
}

// ------------------------------------------------------------------ what it is stopped for

interface Sides { war: War; o: Outfit; e: Outfit }
/** A letter about the war that you are in, and who is on the other side of it. */
class AtWar extends Live<Sides> {
  protected matter(s: Stage): Sides | undefined { const war = s.w.wars.find((q) => q.id === s.n('war')), o = mine(s.w); return war && o ? { war, o, e: foe(s.w, war, o) } : undefined; }
  private gone(c: Ctx, x: Cast) { return this.matter(this.stage(c, x)) === undefined; }
  protected get over() { return { title: 'What you want for stopping', words: 'There is nothing left to talk about.' }; }
  override options(c: Ctx, x: Cast) { return this.gone(c, x) ? [{ key: 'gone', label: 'Let it go' }] : super.options(c, x); }
  override auto(c: Ctx, x: Cast) { return this.gone(c, x) ? 'gone' : super.auto(c, x); }
  override resolve(c: Ctx, x: Cast, key: string) { return this.gone(c, x) ? undefined : super.resolve(c, x, key); }
}
const terms = () => new AtWar('v2_terms', {
  stamp: 'THE WAR', art: 'car', waits: null,
  title: 'What you want for stopping',
  // (how they do things is worth saying when it isn't how your own people do them)
  words: (s, { war, o, e }) => { const r = standing(s.w, war, o), who = communityOf(e.heritage), at = TABLE[r > 12 ? 'ahead' : r > -8 ? 'level' : 'behind']; return `${cap(String(s.x.look || TABLE.look[0]).replace('{e}', e.name))} ${who !== communityOf(o.heritage) ? `${COMMUNITIES[who].custom} ` : ''}${at[war.id % at.length]} ${s.x.last || TABLE.last[0]}`; },
  choices: (s, { war, o }) => { if (war.ended) return [opt('gone', 'Let it go')]; const r = standing(s.w, war, o); return TERMS.filter((t) => t.harsh * 6 - 8 <= r || t.key === 'nothing').map((t) => opt(t.key, t.label, t.hint)).concat(r < -8 ? [opt('yield', 'Ask what they want', 'You give up some ground, and it stops.')] : []); },
  auto: (_s, { war }) => (war.ended ? 'gone' : 'nothing'),
  chosen: (s, { war, o }, k) => { if (!war.ended) return peace(s.c, war, o, k); },
});
/** They come to the table. What they look like is settled then, and not again each time that the letter is opened. */
export const atTable = (c: Ctx, war: number) => raise(c, 'v2_terms', { war, look: anew(c, 'v2:table:look', TABLE.look), last: anew(c, 'v2:table:last', TABLE.last) });
function wire() { director.add(terms()); director.hire(BOARD_CALLS); }
/** Who is ahead, from our side of it. */
export function standing(w: World, war: War, o: Outfit): number { const s = sideOf(war, o.id)!, t = s === 'a' ? 'b' : 'a', e = foe(w, war, o); return (war.losses[t] - war.losses[s]) * 5 + (war.leaders[t] - war.leaders[s]) * 9 + (war.fronts ?? []).reduce((n, f) => n + (f.won === o.id ? 12 : f.won !== undefined ? -12 : (f.p * sign(war, o)) / 9), 0) + (o.cash > 0 && e.cash <= 0 ? 10 : 0) - (o.cash <= 0 ? 10 : 0); }
function peace(c: Ctx, war: War, o: Outfit, k: string): string {
  const { w } = c, e = foe(w, war, o), lb = boss(w, e), terms: string[] = [], win = k === 'yield' ? e : o, los = win === o ? e : o, line = (x: 'yield' | 'streets' | 'man' | 'sorry' | 'gang' | 'nothing') => anew(c, `v2:table:${x}`, TABLE[x]); let t = '';
  if (k === 'streets' || k === 'yield') { const vs = venuesOf(w, los).filter((v) => v.id !== orgOf(w, los).home).map((v) => ({ v, n: ground(w, win, v) ?? -99 })).filter((x) => win === o || x.n > -99).sort((a, b) => b.n - a.n).slice(0, 2).map((x) => x.v); for (const v of vs) claimVenue(c, v, win, true); terms.push(vs.length ? `${list(vs.map((v) => v.name))} ${vs.length === 1 ? 'goes' : 'go'} to ${win.name}` : 'ground that neither of them had'); t = line(k); }
  else if (k === 'money') { const n = Math.round(Math.max(0, e.cash) * 0.25); e.cash -= n; o.cash += n; terms.push(n ? `${$(n)} changes hands` : 'nothing that anybody could find'); t = n ? another(c, 'v2:table:money', [`${$(n)}, in a cake box, tied up with string.`, `${$(n)}. One of them carried it in, and the other one said that it was all there.`]) : 'They turned the box upside down to show you. There is no money left over there.'; }
  else if (k === 'man') { const m = members(w, e).filter((p) => p.rank !== 'boss' && p.kills > 0).sort((a, b) => b.kills - a.kills)[0]; if (m && lb) { terms.push(`${nm(m)} is given up`); murder(c, lb, m, { reason: 'the peace', sanctioned: true }); (e.grudges ??= {})[o.id] = (e.grudges[o.id] ?? 0) + 30; t = say(line('man'), m); } else t = 'They said that there was nobody left who fitted.'; }
  else if (k === 'sorry') { terms.push('an apology, in front of people'); if (lb) remember(w, lb.id, me(w).id, { kind: 'humiliation', act: 'v2_apology', w: 18 }); known(w, o, 4, 4); t = line('sorry').replace('{n}', lb ? nm(lb) : 'Their boss'); }
  else if (k === 'gang') { const d = under(w, e)[0]; if (d) { v2(w).deals = v2(w).deals.filter((x) => x !== d); strike(c, w.outfits[d.gang], o, { depth: 'record', leash: 42 }); terms.push(`${w.outfits[d.gang].name} answers to ${o.name}`); t = cap(line('gang').replace('{g}', w.outfits[d.gang].name)); } else t = 'They had nobody left to give.'; }
  else { terms.push('nothing, and everybody goes home'); if (lb) remember(w, lb.id, me(w).id, { kind: 'esteem', act: 'showed_mercy', w: 20 }); t = line('nothing'); }
  closeWar(c, war, win, los, terms); return t;
}

// ------------------------------------------------------------------ what can be pressed

const person = (z: Z, t: number) => { const q = cur(z), p = z.w.people[t]; return q && isAlive(p) && p.outfitId === q.e.id ? { ...q, p } : undefined; };
const place = (z: Z, t: number) => { const q = cur(z), v = z.w.venues.find((x) => x.id === t); return q && v?.owner === q.e.id ? { ...q, v } : undefined; };
const squadSubs = (z: Z, odds: (x: Person) => number) => { const q = cur(z); return [z.me, ...mySquad(z).filter((x) => ['soldier', 'associate', 'capo'].includes(x.rank)).sort((a, b) => odds(b) - odds(a)).slice(0, 7)].filter((x) => free(z.w, x)).map((x) => { const l = x.capo !== undefined ? P(z.w, x.capo) : undefined, tk = l && q?.b.tasks[l.id]; return { key: String(x.id), label: x.id === z.me.id ? 'Go yourself' : nm(x), hint: `${cap(word(odds(x)))}.${isPicked(z.w, x) ? ` ${l?.rank === 'consigliere' ? 'A Bag Man' : 'A Button Man'}: if he is seen, everybody knows who sent him.` : ''}${tk?.k === 'guard' ? ` It takes him off ${tk.target !== undefined && z.w.people[tk.target] ? `${nm(z.w.people[tk.target])}'s door` : 'a door'}.` : tk?.k === 'hold' ? ' It leaves his corner a man short.' : ''}` }; }); };
const word = (p: number) => (p >= 0.65 ? 'likely' : p >= 0.45 ? 'about even' : p >= 0.28 ? 'a long shot' : 'next to none');
const spent = (z: Z, b: Board, k: string, n = 6) => (b.orders.some((x) => x.key === k && x.t > z.w.day - n) ? 'That was done this week. Give it a few days.' : undefined);
const mark = (z: Z, b: Board, k: string) => { b.orders.push({ key: k, t: z.w.day }); if (b.orders.length > 30) b.orders.shift(); };
const caught = (z: Z, x: Person, n: number) => { addHeat(x, n); cur(z)!.b.watched = lim(cur(z)!.b.watched + n / 2); };

acts('wb', {
  watch: { label: 'Have somebody watch', hint: 'Turns the card over a little further: who he is with, what he does, where he will be.', hours: 1, tip: 'Three steps: seen, his habits, where he will be. Each makes everything else about him easier.', can: (z, t) => { const q = person(z, t); return !q ? '' : watched(q.b, t) >= 3 ? 'There is nothing left to find out.' : spent(z, q.b, `watch${t}`, 3); }, odds: (z, t) => lim(0.45 + skill(z.me, 'cunning') / 40, 0, 0.92) - (person(z, t)?.p.rank === 'boss' ? 0.1 : 0), run: (z, t) => { const q = person(z, t)!; mark(z, q.b, `watch${t}`); if (!z.rng.chance(lim(0.45 + skill(z.me, 'cunning') / 40, 0, 0.92))) return 'Three nights in a cold car, and he never came out. There was a back door. There is always a back door.'; q.b.seen[t] = watched(q.b, t) + 1; return q.b.seen[t] === 1 ? `You know his face now, and his car.` : q.b.seen[t] === 2 ? `${nm(q.p)} ${habit(q.p)}.` : `You know where ${nm(q.p)} is going to be, and when. That's a heavy thing to know about anybody.`; } },
  hit: { label: 'Have him killed', hint: 'One of yours, one of theirs. What it leaves unguarded is beside each name.', hours: 2, hard: true, can: (z, t, a) => { const q = person(z, t); return !q ? '' : !watched(q.b, t) ? 'Nobody knows what he looks like.' : isInside(z.w, q.p) ? 'He is inside.' : spent(z, q.b, 'hit', 4) ?? (a !== undefined && a !== '' && !z.w.people[Number(a)] ? 'Not possible.' : undefined); }, subs: (z, t) => { const q = person(z, t); return q ? squadSubs(z, (x) => hitOdds(z.w, q.b, q.war, x, q.p)) : []; }, run: (z, t, a) => {
    const q = person(z, t)!, x = z.w.people[Number(a)], ok = z.rng.chance(hitOdds(z.w, q.b, q.war, x, q.p)); mark(z, q.b, 'hit'); caught(z, x, 7);
    if (ok) { murder(z.c, x, q.p, { reason: 'the war', war: q.war.id, place: watched(q.b, t) >= 3 ? 'where he always was on that day' : 'outside his door' }); recordLoss(z.w, q.war.id, q.p); x.standing = Math.min(100, x.standing + 5); if (isPicked(z.w, x)) for (const d of q.o.turf) hoodHeat(z.w, d, 1); const s = `${nm(q.p)} is dead.`; log(q.b, z.w, s, 'good'); return x.id === z.me.id ? `${s} You had thought that he would be taller.` : `${s} ${nm(x)} came back at four in the morning and asked if there was anything to eat.`; }
    failedHit(z.c, x, q.p, undefined, true); q.b.seen[t] = 1; if (x.id !== z.me.id && z.rng.chance(0.2)) { murder(z.c, q.p, x, { reason: 'the war', war: q.war.id, defence: true }); recordLoss(z.w, q.war.id, x); return `${nm(x)} didn't come back. ${nm(q.p)} is alive, and has moved house.`; } q.p.hiding = z.w.day + 40; return `He bent down to tie his shoe. That's all. The rest of it went into a wall, and now he has gone to ground.`; } },
  turn: { label: 'Try to turn him', hint: 'Money, or a grievance. A man on the inside is worth ten outside.', hours: 2, price: (z) => era(z.w, 350), can: (z, t) => { const q = person(z, t); return !q || q.p.rank === 'boss' ? '' : watched(q.b, t) < 2 ? 'You don\'t know enough about him to know what he wants.' : q.p.turned ? 'He is yours already.' : !mayQuiet(z) && z.me.rank !== 'capo' && z.me.rank !== 'underboss' ? 'That is not for you to offer.' : spent(z, q.b, `turn${t}`, 40); }, odds: (z, t) => turnOdds(z, t), run: (z, t) => { const q = person(z, t)!; mark(z, q.b, `turn${t}`); if (z.rng.chance(turnOdds(z, t))) { q.p.turned = { by: z.me.id, outfit: q.o.id, since: z.w.day }; for (const x of members(z.w, q.e)) if (z.rng.chance(0.25)) q.b.seen[x.id] = Math.max(2, watched(q.b, x.id)); return `${nm(q.p)} counted it twice and then started talking, and it took two of you to write it all down. Half their cards are face up.`; } q.p.hiding = undefined; remember(z.w, q.p.id, z.me.id, { kind: 'slight', act: 'tried_to_turn', w: 8 }); return `He took the money, and thanked you, and went straight to his boss and told him about it. He kept the money.`; } },
  warn: { label: 'Send him a warning', hint: 'Some men go and stay with relatives. It saves everybody trouble.', hours: 1, can: (z, t) => { const q = person(z, t); return !q || TOP.includes(q.p.rank) ? '' : !watched(q.b, t) ? 'Nobody knows where to send it.' : spent(z, q.b, `warn${t}`, 30); }, odds: (z, t) => { const q = person(z, t)!; return lim(0.7 - skill(q.p, 'nerve') / 30 + (has(q.p, 'coward') ? 0.35 : 0), 0.05, 0.95); }, run: (z, t) => { const q = person(z, t)!; mark(z, q.b, `warn${t}`); if (z.rng.chance(lim(0.7 - skill(q.p, 'nerve') / 30 + (has(q.p, 'coward') ? 0.35 : 0), 0.05, 0.95))) { q.p.hiding = z.w.day + 120; return `You had his own hat sent to him, with his address in it. He has gone to see a cousin in the country, and has taken his winter coat.`; } return 'He sent it back, with the postage to pay.'; } },
  home: { label: 'Go to his house', hint: 'His wife, his children, his front door. In most of the city this is the thing that is not done.', hours: 2, hard: true, tip: 'Every outfit has a code about this: never, only in answer, or anything goes. If you break yours, some of your own men will leave. The rest of the city thinks again about you either way.', can: (z, t) => { const q = person(z, t); return !q || !(TOP.includes(q.p.rank) || q.p.rank === 'capo') || !(mayCrew(z, z.me.id)) || z.me.rank === 'soldier' ? '' : watched(q.b, t) < 2 ? 'You don\'t know where it is.' : spent(z, q.b, `home${t}`, 60); }, run: (z, t) => home(z, t) },
  raid: { label: 'Hit them where they drink', hint: 'The whole crew, at its own table. It scatters them for weeks.', hours: 3, hard: true, can: (z, t) => { const q = person(z, t); return !q || q.p.rank !== 'capo' ? '' : watched(q.b, t) < 2 ? 'You don\'t know where they drink.' : mySquad(z).length < 3 ? 'You need at least three men.' : spent(z, q.b, 'raid', 10); }, odds: (z, t) => raidOdds(z, t), run: (z, t) => { const q = person(z, t)!, ok = z.rng.chance(raidOdds(z, t)), them = crewMen(z.w, t).filter((x) => free(z.w, x)), us = mySquad(z).slice(0, 6); mark(z, q.b, 'raid'); caught(z, z.me, 5); hoodHeat(z.w, q.p.hood, 10); const pairs = Math.min(3, them.length, us.length); for (let i = 0; i < pairs; i++) scuffle(z.c, ok ? us[i] : them[i], ok ? them[i] : us[i], true); if (ok) { for (const x of them) if (z.rng.chance(0.5)) x.hiding = z.w.day + 25; push(q.war, q.o, q.p.hood, 9); log(q.b, z.w, `${crewNameOf(z.w, q.p.id) ?? `${nm(q.p)}'s crew`} have nowhere to drink.`, 'good'); return 'They were playing cards. Somebody put the light out, and somebody put it on again, and in between it was very quick. They\'re scattered over half the borough.'; } push(q.war, q.e, q.p.hood, 5); return them.length ? 'They had been told. There was a table across the door, and there were more of them behind it than there should have been.' : 'There was nobody there. There were eleven warm glasses, and nobody there.'; } },
  rob: { label: 'Rob it', hint: 'Its money, this week. It shuts for a while.', hours: 2, can: (z, t) => { const q = place(z, t); return !q ? '' : !mySquad(z).length ? 'You have nobody to take.' : spent(z, q.b, `v${t}`, 20); }, odds: (z, t) => placeOdds(z, t, 0.08), run: (z, t) => { const q = place(z, t)!; mark(z, q.b, `v${t}`); if (!z.rng.chance(placeOdds(z, t, 0.08))) { const x = z.rng.pick(mySquad(z)); if (x) x.health = Math.max(15, x.health - 25); return 'The man behind the counter had been waiting all his life for somebody to try it.'; } const n = Math.max(era(z.w, 200), (q.v.earned ?? 0) * 1.2); q.v.closedUntil = z.w.day + 21; q.e.cash -= n; if (leads(z.w, q.o)) q.o.cash += n; else pay(z.w, n * 0.6, `out of ${q.v.name}`); hoodHeat(z.w, q.v.hood, 5); return `${$(n)}, and a clock that somebody fancied. ${cap(q.v.name)} is shut until they find another clock.`; } },
  burn: { label: 'Burn it', hint: 'It will not open again for a long time. The whole street will talk about it.', hours: 2, hard: true, can: (z, t) => { const q = place(z, t); return !q ? '' : !mySquad(z).length ? 'You have nobody to take.' : spent(z, q.b, `v${t}`, 20); }, odds: (z, t) => placeOdds(z, t, 0.14), run: (z, t) => { const q = place(z, t)!; mark(z, q.b, `v${t}`); if (!z.rng.chance(placeOdds(z, t, 0.14))) return 'It rained. You have never been so angry with rain.'; q.v.tier = Math.max(1, q.v.tier - 1); q.v.closedUntil = z.w.day + z.rng.int(90, 200); hoodHeat(z.w, q.v.hood, 14); caught(z, z.me, 6); known(z.w, q.o, 3, -3); return `${cap(q.v.name)} burned for four hours. People brought chairs out to watch, and somebody was selling lemonade.`; } },
  take: { label: 'Take it', hint: 'Walk in, and stay. It wants men to hold it.', hours: 3, can: (z, t) => { const q = place(z, t); return !q ? '' : mySquad(z).length < 3 ? 'You need at least three men.' : spent(z, q.b, `v${t}`, 20); }, odds: (z, t) => placeOdds(z, t, -0.06), run: (z, t) => { const q = place(z, t)!; mark(z, q.b, `v${t}`); if (!z.rng.chance(placeOdds(z, t, -0.06))) { const x = z.rng.pick(mySquad(z)); if (x) x.health = Math.max(15, x.health - 30); return 'You had it for about ten minutes.'; } claimVenue(z.c, q.v, q.o); q.v.manager = z.me.rank === 'capo' || leads(z.w, q.o) ? z.me.id : undefined; push(q.war, q.o, q.v.hood, 7); return `${cap(q.v.name)} is yours. The man who ran it handed over his apron and asked if he should come in on Monday.`; } },
  buy: { label: 'Make them an offer', hint: 'They pay somebody. It might as well be you.', hours: 2, price: (z) => era(z.w, 220), can: (z, t) => { const q = cur(z), d = q && under(z.w, q.e).find((x) => x.gang === t); return !d ? '' : !['capo', 'underboss', 'boss', 'consigliere'].includes(z.me.rank) ? '' : spent(z, q!.b, `g${t}`, 40); }, odds: (z, t) => lim(0.85 - (under(z.w, cur(z)!.e).find((x) => x.gang === t)?.leash ?? 50) / 100, 0.05, 0.9), run: (z, t) => { const q = cur(z)!, d = under(z.w, q.e).find((x) => x.gang === t)!, g = z.w.outfits[t]; mark(z, q.b, `g${t}`); if (!z.rng.chance(lim(0.85 - d.leash / 100, 0.05, 0.9))) { d.leash = lim(d.leash + 5); return 'They gave you a drink, and they gave you the money back. "They came to my father\'s funeral," the boy said.'; } z.v.deals = z.v.deals.filter((x) => x !== d); strike(z.c, g, q.o, { capo: z.me.rank === 'capo' ? z.me.id : undefined, depth: 'record', leash: 52, war: true }); push(q.war, q.o, orgOf(z.w, g).hood, 6); return `${cap(g.name)} are with you. They want it kept quiet until Friday, because they are being paid on Friday.`; } },
  scare: { label: 'Frighten them off', hint: 'They stay at home, and their patron wonders why.', hours: 2, can: (z, t) => { const q = cur(z), d = q && under(z.w, q.e).find((x) => x.gang === t); return !d ? '' : !mySquad(z).length ? 'You have nobody to take.' : spent(z, q!.b, `g${t}`, 40); }, odds: (z) => lim(0.4 + skill(z.me, 'presence') / 40 + mySquad(z).length / 80, 0.1, 0.9), run: (z, t) => { const q = cur(z)!, d = under(z.w, q.e).find((x) => x.gang === t)!, g = z.w.outfits[t]; mark(z, q.b, `g${t}`); if (z.rng.chance(lim(0.4 + skill(z.me, 'presence') / 40 + mySquad(z).length / 80, 0.1, 0.9))) { d.leash = lim(d.leash - 14); d.war = false; push(q.war, q.o, orgOf(z.w, g).hood, 4); return 'You stood on their corner for one evening with your hands in your pockets. They\'ve remembered that they have school.'; } (g.grudges ??= {})[q.o.id] = (g.grudges[q.o.id] ?? 0) + 12; d.leash = lim(d.leash + 6); return 'They are seventeen, and they don\'t know enough to be frightened. One of them asked if your car was for sale.'; } },
  ambush: { label: 'Go for one of their envelope runs', hint: 'Somebody carries it every week, to a real door. The money is the least of it. The list of who gets paid is what you want.', hours: 3, tip: 'If you take the man and his book, some of the people they pay can be paid by you instead. And the captain who was not paid this week will not be holding anybody back.', can: (z) => { const q = cur(z); return !q ? '' : !mySquad(z).length ? 'You have nobody to take.' : spent(z, q.b, 'ambush', 14); }, odds: (z) => lim(0.3 + (z.me.rank === 'consigliere' ? 0.15 : 0) + Object.keys(cur(z)!.b.seen).length / 120 + skill(z.me, 'cunning') / 50, 0.1, 0.85), run: (z) => { const q = cur(z)!; mark(z, q.b, 'ambush'); const p = lim(0.3 + (z.me.rank === 'consigliere' ? 0.15 : 0) + Object.keys(q.b.seen).length / 120 + skill(z.me, 'cunning') / 50, 0.1, 0.85), x = carrierFor(z.w, q.e, z.rng); if (!x || !z.rng.chance(p)) return 'You waited on the right street, on the right day. They had sent it by a different road, with a grandmother.'; const r = hitRun(z.c, q.war, q.o, q.e, x); log(q.b, z.w, r.t, 'good'); return r.how === 'taken' ? `${r.t} There are three names in the book that you had wondered about for years.` : r.t; } },
  task: { label: (z, t) => (cur(z)?.b.tasks[t] ? 'Change the orders' : 'Give them orders'), hint: 'One job a week. It stays at it until you say something else.', can: (z, t) => { const q = cur(z), k = z.w.people[t]; return !q || !isAlive(k) || k.outfitId !== q.o.id || !['capo', 'underboss'].includes(k.rank) && k.id !== z.me.id ? '' : !mayCrew(z, t) ? 'That is not your crew.' : undefined; }, subs: (z) => { const q = cur(z)!; const fs = (q.war.fronts ?? []).filter((f) => f.ended === undefined), tops = members(z.w, q.o).filter((p) => TOP.includes(p.rank) && isAlive(p)); return [{ key: 'hit', label: TASKS.hit.label, hint: TASKS.hit.hint }, ...fs.map((f) => ({ key: `hold/${f.hood}`, label: `Hold ${z.w.hoods[f.hood].name}`, hint: TASKS.hold.hint })), ...tops.map((p) => ({ key: `guard/${p.id}`, label: p.id === z.me.id ? 'Guard you' : `Guard ${nm(p)}`, hint: p.id === z.me.id ? TASKS.guard.hint : 'He has to agree to it. A frightened man may see something else at his door.' })), { key: 'hunt', label: TASKS.hunt.label, hint: TASKS.hunt.hint }, { key: 'earn', label: TASKS.earn.label, hint: TASKS.earn.hint }]; }, run: (z, t, a) => { const q = cur(z)!, [k, x] = a.split('/'), kp = z.w.people[t]; if (k === 'guard' && Number(x) !== z.me.id && !leads(z.w, q.o)) { const p = z.w.people[Number(x)]; if (!accepts(z.w, p, t === z.me.id ? z.me : kp)) return `${nm(p)} looked at your men on ${his(p)} stairs for a while. "No," ${he(p)} said. "Thank you. No."`; remember(z.w, p.id, z.me.id, { kind: 'esteem', act: 'stood_with', w: 6, stack: 100 }); } q.b.tasks[t] = { k: k as TaskKey, target: x ? Number(x) : undefined }; return { hit: 'They went to find their gloves.', hold: 'They will be on the corners by dark.', guard: 'There is a car outside with four men in it, and one of them has brought a cushion.', hunt: 'They were pleased. It is mostly sitting in cafes.', earn: '"Somebody has to," he said.' }[k] ?? 'They know.'; } },
  aim: { label: 'Decide what this is for', hint: 'One thing. When you have it, it is time to stop, and somebody will tell you so.', can: (z) => { const q = cur(z); return !q || !leads(z.w, q.o) ? '' : undefined; }, subs: (z) => { const q = cur(z)!; return [...(q.war.fronts ?? []).filter((f) => f.ended === undefined).map((f) => ({ key: `street/${f.hood}`, label: z.w.hoods[f.hood].name, hint: AIMS.street })), ...members(z.w, q.e).filter((p) => TOP.includes(p.rank) || p.rank === 'capo').slice(0, 6).map((p) => ({ key: `man/${p.id}`, label: nm(p), hint: AIMS.man })), { key: 'debt/0', label: 'Until they have nothing left', hint: 'You are after their money.' }, { key: 'end/0', label: 'Until there is no such outfit', hint: 'Long. Everybody else in the city gets a vote on it, one way or another.' }]; }, run: (z, _t, a) => { const [k, x] = a.split('/'); cur(z)!.b.aim = { kind: k as 'street', target: Number(x) }; return 'You said it out loud, in a room with four people in it. That makes it real.'; } },
  pace: { label: 'How much of it do you want to see?', hint: 'You can change your mind at any time.', anywhere: true, can: (z) => (cur(z) ? undefined : ''), subs: () => [{ key: 'all', label: 'All of it', hint: 'Every morning after, and every crew is yours to order.' }, { key: 'big', label: 'The big things', hint: 'Crews keep to their last orders. You hear about deaths, chances and offers.' }, { key: 'none', label: 'Let them run it', hint: 'The underboss gives the orders. You can still step in.' }], run: (z, _t, a) => { cur(z)!.b.pace = a as Board['pace']; return { all: 'You had a bigger table brought in.', big: 'They\'ll wake you if it matters.', none: 'You gave the map to somebody else and went home to bed.' }[a] ?? ''; } },
  carrier: { label: 'Choose who carries the envelopes', hint: 'In peace it doesn\'t matter much. In a war you want somebody young, with a cool head, that nobody would know.', can: (z) => { const q = cur(z); return !q || !mayQuiet(z) ? '' : undefined; }, subs: (z) => { const q = cur(z)!; return [...new Set([...upstairs(z.w, q.o), ...members(z.w, q.o).filter((p) => isPicked(z.w, p)), ...members(z.w, q.o).filter((p) => p.rank === 'soldier').sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve')).slice(0, 5)])].filter((p) => free(z.w, p) && p.id !== z.me.id).slice(0, 12).map((p) => ({ key: String(p.id), label: nm(p), hint: `${isUp(z.w, p) ? 'Upstairs, and knows every name in the book' : isPicked(z.w, p) ? 'A picked man' : 'A soldier'}. ${has(p, 'coward') ? 'Would hand it over to a boy with a stick.' : skill(p, 'nerve') > 13 ? 'Steady.' : 'Ordinary nerves.'}` })); }, run: (z, _t, a) => { const q = cur(z)!; q.b.tasks[-1] = { k: 'earn', target: Number(a) }; return `${nm(z.w.people[Number(a)])} has the satchel. ${He(z.w.people[Number(a)])} asked what to do if somebody wanted it. You told ${him(z.w.people[Number(a)])} that somebody will.`; } },
  bait: { label: 'Send an empty envelope', hint: 'And have it followed.', hours: 1, can: (z) => { const q = cur(z); return !q || !mayQuiet(z) ? '' : q.b.bait ? 'It is out there now.' : undefined; }, run: (z) => { cur(z)!.b.bait = true; return 'It has a laundry list in it. Somebody went to the trouble of sealing it with wax.'; } },
  road: { label: 'Pay another way for now', hint: 'Slower, and it costs more. Half as many are lost.', price: (z) => era(z.w, 180), can: (z) => { const q = cur(z); return !q || !mayQuiet(z) ? '' : q.b.tasks[-2] ? 'You are doing that already.' : undefined; }, run: (z) => { cur(z)!.b.tasks[-2] = { k: 'earn' }; return 'It goes in the bread now, three streets round. One captain got a roll.'; } },
  guns: { label: 'Hire men from outside', hint: 'They are good, and they belong to nobody. They won\'t die for you, and they can be bought twice.', price: (z) => era(z.w, 900), hours: 1, can: (z) => { const q = cur(z); return !q || !['boss', 'underboss', 'consigliere'].includes(z.me.rank) ? '' : q.b.hired?.ours ? 'They are here already, eating.' : undefined; }, run: (z) => { const q = cur(z)!; q.b.hired = { ...q.b.hired, ours: z.w.day }; const g = z.rng.pick(orgs(z.w, 2, 3).filter((x) => x !== q.o && x !== q.e && !patronOf(z.w, x))); if (g) { g.cash += era(z.w, 900); (q.e.grudges ??= {})[g.id] = (q.e.grudges[g.id] ?? 0) + 4; } return `Four men came on the train${g ? `, and three more from ${g.name}` : ''}. One of them asked which side this was.`; } },
  blame: { label: 'Make it look like somebody else', hint: 'The next thing that happens to them will have a stranger\'s hat beside it. If it comes out, you will answer for it at a table.', hours: 2, can: (z) => { const q = cur(z); return !q || !mayQuiet(z) ? '' : spent(z, q.b, 'blame', 60); }, subs: (z) => { const q = cur(z)!; return orgs(z.w, 1, 2).filter((x) => x !== q.o && x !== q.e && !atWar(z.w, x.id, q.e.id)).slice(0, 8).map((x) => ({ key: String(x.id), label: cap(x.name) })); }, odds: (z) => lim(0.3 + skill(z.me, 'cunning') / 32, 0.1, 0.85), run: (z, _t, a) => { const q = cur(z)!, th = z.w.outfits[Number(a)]; mark(z, q.b, 'blame'); if (z.rng.chance(lim(0.3 + skill(z.me, 'cunning') / 32, 0.1, 0.85))) { (q.e.grudges ??= {})[th.id] = (q.e.grudges[th.id] ?? 0) + 40; return `They found a matchbook from a bar that ${th.name} own. They have been reading it all week.`; } (th.grudges ??= {})[q.o.id] = (th.grudges[q.o.id] ?? 0) + 25; known(z.w, q.o, 0, -10); return `The hat had your hatter's name in it. ${cap(th.name)} sent it back to you, in a box.`; } },
  plant: { label: 'Let them think he has turned', hint: 'A bank book in his name and a careless telephone call. If they believe it, they will do the rest.', hours: 2, price: (z) => era(z.w, 200), can: (z, t) => { const q = person(z, t); return !q || q.p.rank === 'boss' || !mayQuiet(z) ? '' : watched(q.b, t) < 2 ? 'You don\'t know enough about him.' : spent(z, q.b, 'plant', 50); }, odds: (z, t) => plantOdds(z, t), run: (z, t) => { const q = person(z, t)!, b = boss(z.w, q.e); mark(z, q.b, 'plant'); if (b && z.rng.chance(plantOdds(z, t))) { if (has(b, 'cruel') || has(b, 'paranoid') || z.rng.chance(0.35)) { const x = members(z.w, q.e).find((p) => p.id !== t && p.rank === 'soldier' && free(z.w, p)); if (x) murder(z.c, x, q.p, { reason: 'they thought that he had turned', sanctioned: true }); return `They found the bank book. ${nm(q.p)} had been with them since ${he(q.p)} was a boy. ${He(q.p)} had never had a bank account in ${his(q.p)} life.`; } q.p.standing = Math.max(0, q.p.standing - 15); remember(z.w, q.p.id, b.id, { kind: 'slight', act: 'v2_doubted', w: 14 }); return 'They don\'t quite believe it. They have stopped giving him the keys, though.'; } return 'They laughed. It was the wrong bank.'; } },
  peace: { label: 'Ask for a table', hint: 'It wants a neutral place, somebody to stand for each side, and nobody losing his temper.', hours: 2, can: (z) => { const q = cur(z); return !q || !(leads(z.w, q.o) || z.me.rank === 'consigliere') ? '' : spent(z, q.b, 'peace', 21); }, subs: (z) => { const q = cur(z)!; return [{ key: '0', label: 'The usual restaurant', hint: 'Nobody is answerable for it. Most of them end quietly.' }, ...orgs(z.w, 2, 3).filter((x) => x !== q.o && x !== q.e && !under(z.w, q.o).some((d) => d.gang === x.id) && !under(z.w, q.e).some((d) => d.gang === x.id)).sort((a, b) => orgOf(z.w, b).word - orgOf(z.w, a).word).slice(0, 4).map((x) => ({ key: String(x.id), label: cap(x.name), hint: `Their word is good for ${Math.round(orgOf(z.w, x).word)} in a hundred. They want ${$(era(z.w, 300))} for the room, and they will lend a man to sit with the other side until you are home.` }))]; }, run: (z, _t, a) => talks(z, Number(a)) },
  send: { label: 'Send a picked man on one job', hint: 'He does what you sent him for, and comes home. Nobody else can give him orders, and if he is recognised everybody knows whose hand it was.', hours: 1, can: (z) => { const q = cur(z); return !q || !TOP.includes(z.me.rank) ? '' : !sendable(z).length ? 'You have no picked man to send.' : spent(z, q.b, 'send', 14); }, subs: (z) => { const q = cur(z)!; return sendable(z).flatMap((x) => { const bag = P(z.w, x.capo)?.rank === 'consigliere'; return bag ? [{ key: `raid/${x.id}`, label: `${nm(x)}: get a raid called off`, hint: 'The heat on your streets drops.' }, ...under(z.w, q.e).slice(0, 2).map((d) => ({ key: `gang/${x.id}/${d.gang}`, label: `${nm(x)}: buy the leader of ${z.w.outfits[d.gang].name}`, hint: 'One gang, one evening.' }))] : [...(q.war.fronts ?? []).filter((f) => f.ended === undefined).slice(0, 2).map((f) => ({ key: `door/${x.id}/${f.hood}`, label: `${nm(x)}: hold ${z.w.hoods[f.hood].name}`, hint: 'For one week, by himself.' })), ...q.b.exposed.filter((e) => e.until > z.w.day).slice(0, 2).map((e) => ({ key: `off/${x.id}/${e.who}`, label: `${nm(x)}: take ${nm(z.w.people[e.who])} off the street`, hint: 'A broken leg will do.' }))]; }); }, run: (z, _t, a) => { const q = cur(z)!, [k, id, on] = a.split('/'), x = z.w.people[Number(id)]; mark(z, q.b, 'send'); const seen = z.rng.chance(0.25); if (seen) { (q.e.grudges ??= {})[q.o.id] = (q.e.grudges[q.o.id] ?? 0) + 8; q.b.watched = lim(q.b.watched + 8); } const tail = seen ? ` Somebody knew his face, and has told people.` : ''; if (k === 'raid') { for (const h of q.o.turf) { const s = z.w.hoodState[h]; if (s) s.heat = Math.max(0, s.heat - 18); } return `${nm(x)} had lunch with a lieutenant, and the lieutenant has lost an address.${tail}`; } if (k === 'gang') { const d = under(z.w, q.e).find((y) => y.gang === Number(on)); if (d && z.rng.chance(lim(1.05 - d.leash / 100, 0.1, 0.95))) { z.v.deals = z.v.deals.filter((y) => y !== d); strike(z.c, z.w.outfits[d.gang], q.o, { depth: 'record', leash: 45, war: true }); return `${nm(x)} came back with a handshake, and with a boy who wanted to see your car.${tail}`; } return `${nm(x)} came back with the money still in ${his(x)} pocket, which is something.${tail}`; } if (k === 'door') { push(q.war, q.o, Number(on), 13); return `${nm(x)} sat on a kitchen chair on the corner for six nights. Nobody came.${tail}`; } const p = z.w.people[Number(on)]; if (isAlive(p)) { beating(z.c, x, p); p.health = Math.min(p.health, 35); } return `${nm(p)} will be on ${his(p)} back until spring.${tail}`; } },
});
const sendable = (z: Z) => members(z.w, z.o!).filter((x) => isPicked(z.w, x) && free(z.w, x) && x.id !== z.me.id && (leads(z.w, z.o) || x.capo === z.me.id));
const turnOdds = (z: Z, t: number) => { const q = person(z, t)!, b = boss(z.w, q.e); return lim(0.3 + skill(z.me, 'cunning') / 60 - (b ? loyalty(z.w, t, b.id) / 130 : 0) + (has(q.p, 'greedy') ? 0.18 : 0) - (has(q.p, 'loyal') ? 0.3 : 0) - (has(q.p, 'oldschool') ? 0.12 : 0), 0.02, 0.85); };
const plantOdds = (z: Z, t: number) => { const q = person(z, t)!, b = boss(z.w, q.e); return lim(0.3 + skill(z.me, 'cunning') / 45 - (b ? loyalty(z.w, b.id, t) / 120 : 0) + (b && has(b, 'paranoid') ? 0.25 : 0), 0.05, 0.85); };
const raidOdds = (z: Z, t: number) => { const q = person(z, t); return q ? lim(0.42 + watched(q.b, t) * 0.05 + (mySquad(z).length - crewMen(z.w, t).length) * 0.02 + skill(z.me, 'nerve') / 90, 0.1, 0.88) : 0; };
const placeOdds = (z: Z, t: number, k: number) => { const q = place(z, t); return q ? lim(0.52 + k + Math.min(6, mySquad(z).length) * 0.02 - q.v.tier * 0.06 + skill(z.me, 'cunning') / 80, 0.1, 0.9) : 0; };
/** Homes and families. What it costs depends on whose code is broken. */
function home(z: Z, t: number): string {
  const { w, rng } = z, q = person(z, t)!, g = orgOf(w, q.o); mark(z, q.b, `home${t}`);
  const kin = closeKin(w, q.p).find((x) => isAlive(x) && x.outfitId === null);
  q.p.hiding = undefined; remember(w, q.p.id, z.me.id, { kind: 'dread', act: 'v2_house', w: 45 }); if (kin) remember(w, kin.id, z.me.id, { kind: 'dread', act: 'v2_house', w: 30 });
  const cost = { never: 26, answer: 14, any: 3 }[g.code]; known(w, q.o, 5, -cost); hoodHeat(w, q.p.hood, 8);
  if (g.code !== 'any') for (const p of members(w, q.o)) if (p.id !== z.me.id && (has(p, 'oldschool') || has(p, 'devout') || has(p, 'merciful'))) remember(w, p.id, z.me.id, { kind: 'slight', act: 'v2_too_far', w: g.code === 'never' ? 16 : 7 });
  for (const o of orgs(w, 1, 2)) if (o !== q.o && o !== q.e) { const n = { never: 12, answer: 5, any: 1 }[orgOf(w, o).code]; (o.grudges ??= {})[q.o.id] = (o.grudges[q.o.id] ?? 0) + n; }
  if (rng.chance(0.5)) { q.p.hiding = w.day + 90; return `You did not touch anybody. You sat in ${nm(q.p)}'s kitchen, and ate an apple out of the bowl, and told his wife what a nice house it was. He has taken them all out of the city. Two of your own men won't look at you.`; }
  (q.e.grudges ??= {})[q.o.id] = (q.e.grudges[q.o.id] ?? 0) + 20; return `The children were on the stairs. You left. It was all round the city by noon: which house, and who, and that there were children on the stairs.`;
}
function talks(z: Z, host: number): string {
  const { w, c, rng } = z, q = cur(z)!, h = w.outfits[host]; mark(z, q.b, 'peace'); if (h) { pay(w, -Math.min(z.me.wealth, era(w, 300)), `a room, from ${h.name}`); h.cash += era(w, 300); }
  const eb = boss(w, q.e), want = lim(0.35 + monthsSince(w, q.war.started) * 0.02 + standing(w, q.war, q.o) / 120 + (h ? orgOf(w, h).word / 400 : 0) - (eb && has(eb, 'vindictive') ? 0.15 : 0), 0.05, 0.92), trick = rng.chance((eb && (has(eb, 'cruel') || has(eb, 'deceitful')) ? 0.12 : 0.03) * (h ? 0.35 : 1));
  if (trick) { const x = members(w, q.o).find((p) => p.rank === 'consigliere' && isAlive(p)) ?? rng.pick(members(w, q.o).filter((p) => p.id !== z.me.id && free(w, p))), y = members(w, q.e).find((p) => p.rank === 'soldier' && free(w, p)); if (x && y && x.id !== z.me.id) { murder(c, y, x, { reason: 'a peace talk', war: q.war.id, place: 'at the table, before the soup' }); recordLoss(w, q.war.id, x); known(w, q.e, 4, -22); if (h) known(w, h, 0, -30); return `You sent ${nm(x)} to talk. ${He(x)} was dead before the soup came.${h ? ` ${cap(h.name)} had promised that it was safe. Nobody will ever take that room again.` : ''}`; } }
  if (!rng.chance(want)) return `They heard your man out. ${eb ? nm(eb) : 'Their boss'} asked for the bill before he had finished.`;
  if (h) known(w, h, 5, 8); if (leads(w, q.o)) atTable(c, q.war.id); else { const b = boss(w, q.o)!; raise(c, 'v2_note', { title: 'They will talk', text: `${another(c, 'v2:brought', [`You brought it to ${nm(b)}, and ${he(b)} listened.`, `${nm(b)} let you get to the end of it, which isn't usual, and sent somebody for ${his(b)} coat.`])} ${peace(c, q.war, q.o, standing(w, q.war, q.o) > 10 ? 'money' : 'nothing')}` }); }
  return 'They will talk. They\'ve asked what sort of cake you like.';
}

// other people's wars: ways to live on them
acts('vw', {
  hire: { label: 'Hire your men out', hint: 'Guns and bats, by the week, to one side. You belong to nobody, and somebody will remember which side it was.', hours: 2, can: (z, t) => other(z, t) ?? ((z.v.tried?.[t * 10 + 1] ?? 0) > z.w.day - 40 ? 'You did that this month.' : members(z.w, z.o!).length < 4 ? 'You need at least four men.' : undefined), subs: (z, t) => { const q = z.w.wars.find((x) => x.id === t)!; return [q.a, q.b].map((id) => ({ key: String(id), label: `For ${z.w.outfits[id].name}`, hint: `${$(fee(z))} now.` })); }, run: (z, t, a) => { const war = z.w.wars.find((x) => x.id === t)!, o = z.w.outfits[Number(a)], e = foe(z.w, war, o); (z.v.tried ??= {})[t * 10 + 1] = z.w.day; const n = fee(z); if (leads(z.w, z.o) && orgOf(z.w, z.o!).tier <= 2) z.o!.cash += n; else pay(z.w, n, `three nights' work for ${o.name}`); (e.grudges ??= {})[z.o!.id] = (e.grudges[z.o!.id] ?? 0) + 9; push(war, o, rngHood(z, war), 5); known(z.w, z.o, 5, 3); did(z.w, 'men', 10); const x = z.rng.pick(members(z.w, z.o!).filter((p) => p.id !== z.me.id)); if (x && z.rng.chance(0.3)) { x.health = Math.max(15, x.health - 35); return `${$(n)}. ${nm(x)} was hit in the leg, by one of the people who were paying you. They sent flowers.`; } return `${$(n)} for three nights in a doorway. Nobody fired at you, and you have never been so tired.`; } },
  arm: { label: 'Sell guns to both of them', hint: 'Good money. It lasts as long as neither of them compares receipts.', hours: 2, price: (z) => era(z.w, 160), hard: true, can: (z, t) => other(z, t) ?? ((z.v.tried?.[t * 10 + 2] ?? 0) > z.w.day - 60 ? 'They have all the guns they can carry.' : undefined), odds: (z) => lim(0.45 + skill(z.me, 'cunning') / 40, 0, 0.9), run: (z, t) => { const war = z.w.wars.find((x) => x.id === t)!; (z.v.tried ??= {})[t * 10 + 2] = z.w.day; const n = era(z.w, 520); pay(z.w, n, 'two crates, two customers'); did(z.w, 'guns', 10); if (z.rng.chance(lim(0.45 + skill(z.me, 'cunning') / 40, 0, 0.9))) return `${$(n)}. The two crates went out of the same garage, an hour apart, in opposite directions.`; for (const id of [war.a, war.b]) (z.w.outfits[id].grudges ??= {})[z.o!.id] = (z.w.outfits[id].grudges?.[z.o!.id] ?? 0) + 14; known(z.w, z.o, 4, -12); return `${$(n)}. Then somebody got shot with one, and noticed that it was the same as his own.`; } },
  host: { label: 'Offer them your back room', hint: 'Neutral ground, a fee from each, and your name for it. If anything happens in that room, nobody will ever trust it again.', hours: 3, can: (z, t) => other(z, t) ?? (!venuesOf(z.w, z.o!).length ? 'You have no back room.' : orgOf(z.w, z.o!).word < 45 ? 'Nobody would trust you with it yet.' : (z.v.tried?.[t * 10 + 3] ?? 0) > z.w.day - 120 ? 'They have said no already.' : undefined), odds: (z, t) => hostOdds(z, t), run: (z, t) => { const war = z.w.wars.find((x) => x.id === t)!; (z.v.tried ??= {})[t * 10 + 3] = z.w.day; if (!z.rng.chance(hostOdds(z, t))) return 'One side came. They sat there for an hour with their coats on, and drank your coffee, and went home.'; const [a, b] = [z.w.outfits[war.a], z.w.outfits[war.b]], win = standing(z.w, war, a) >= 0 ? a : b; closeWar(z.c, war, win, win === a ? b : a, ['a room lent, and a handshake in it']); pay(z.w, era(z.w, 400), 'the use of a room'); known(z.w, z.o, 9, 14); did(z.w, 'peace', 24); return 'It took nine hours. You carried the plates yourself so that nobody else would hear. At the end the two of them shook hands, and then they both shook yours.'; } },
  grab: { label: 'Help yourself while they are busy', hint: 'A small place of theirs, with nobody watching it. They will be back, sooner or later.', hours: 3, hard: true, can: (z, t) => other(z, t) ?? ((z.v.tried?.[t * 10 + 4] ?? 0) > z.w.day - 120 ? 'Don\'t be greedy.' : undefined), subs: (z, t) => { const war = z.w.wars.find((x) => x.id === t)!; return [war.a, war.b].flatMap((id) => venuesOf(z.w, z.w.outfits[id]).filter((v) => v.tier <= 2).sort((a, b) => (a.hood === z.me.hood ? -1 : 0) - (b.hood === z.me.hood ? -1 : 0)).slice(0, 3)).map((v) => ({ key: String(v.id), label: v.name, hint: `${z.w.hoods[v.hood].name}. ${cap(z.w.outfits[v.owner!].name)}.` })); }, run: (z, t, a) => { const v = z.w.venues.find((x) => x.id === Number(a))!, o = z.w.outfits[v.owner!]; (z.v.tried ??= {})[t * 10 + 4] = z.w.day; (o.grudges ??= {})[z.o!.id] = (o.grudges[z.o!.id] ?? 0) + 26; if (!z.rng.chance(0.62)) return 'There was one old man left to watch it. He turned out to be enough.'; claimVenue(z.c, v, z.o!); v.manager = z.me.id; known(z.w, z.o, 7, -3); return `${cap(v.name)} is yours, for now. The regulars looked up, and looked down again.`; } },
});
const rngHood = (z: Z, war: War) => z.rng.pick((war.fronts ?? []).filter((f) => f.ended === undefined))?.hood ?? -1;
const fee = (z: Z) => era(z.w, 35) * Math.min(12, members(z.w, z.o!).length);
const hostOdds = (z: Z, t: number) => { const war = z.w.wars.find((x) => x.id === t); return war ? lim(0.08 + orgOf(z.w, z.o!).word / 220 + monthsSince(z.w, war.started) * 0.015 + (war.losses.a + war.losses.b) * 0.015, 0.03, 0.75) : 0; };
const other = (z: Z, t: number): string | undefined => { const q = z.w.wars.find((x) => x.id === t); return !q || q.ended || !z.o || !leads(z.w, z.o) || sideOf(q, z.o.id) || orgOf(z.w, z.o).tier === 4 && members(z.w, z.o).length < 3 ? '' : undefined; };
acts('bf', {
  talk: { label: 'Go and see them, before it starts', hint: 'With a present. It may cool things. It may look like fear.', hours: 3, price: (z) => era(z.w, 250), can: (z, t) => before(z, t), odds: (z) => lim(0.35 + skill(z.me, 'presence') / 45, 0, 0.9), run: (z, t) => { const e = z.w.outfits[t], o = z.o!; if (z.rng.chance(lim(0.35 + skill(z.me, 'presence') / 45, 0, 0.9))) { (e.grudges ??= {})[o.id] = (e.grudges[o.id] ?? 0) * 0.45; return 'You talked about horses for an hour, and about the other thing for four minutes. Their wives have started coming home.'; } (e.grudges ??= {})[o.id] = (e.grudges[o.id] ?? 0) + 6; return 'They were polite. They gave you the present back, and it had been unwrapped.'; } },
  ready: { label: 'Get everybody ready', hint: 'Houses to sleep in, cars with other people\'s plates, and money put by.', hours: 2, can: (z, t) => before(z, t) ?? (z.v.tried?.[t * 1000 + 8] ? 'You\'re as ready as you will be.' : undefined), run: (z, t) => { (z.v.tried ??= {})[t * 1000 + 8] = z.w.day; z.o!.cash -= era(z.w, 500); for (const p of members(z.w, z.o!)) if (p.rank === 'capo') p.standing = Math.min(100, p.standing + 1); (z.o!.mattresses ??= 0); z.o!.mattresses = z.w.day + 45; return 'There are cots in the laundry, and forty tins of beans. If it doesn\'t come to anything you will be eating beans until June.'; } },
  first: { label: 'Go first', hint: 'It is a great advantage. Everybody will say that you started it, because you will have.', hours: 1, hard: true, can: (z, t) => before(z, t) ?? (leads(z.w, z.o) ? undefined : ''), run: (z, t) => { const e = z.w.outfits[t], war = declareWar(z.c, z.o!, e, 'something that had been coming for a long time'); if (!war) return 'Somebody at the table said to wait, and he was listened to.'; for (const f of war.fronts ?? []) f.push = 16 * sign(war, z.o!); known(z.w, z.o, 6, -5); return `It was a Sunday, and they were all at lunch. You've got the start of them. It is a war, and it has your name first.`; } },
});
const before = (z: Z, t: number): string | undefined => { const e = z.w.outfits[t]; return !z.o || !e || e.dissolved || atWar(z.w, z.o.id, e.id) || threat(z.w, z.o)?.id !== t || !TOP.includes(z.me.rank) ? '' : undefined; };

// ------------------------------------------------------------------ the page

const KEYS: Record<CatKey, string[]> = { leaders: ['watch', 'hit', 'turn', 'plant', 'home'], crews: ['watch', 'raid', 'hit', 'turn', 'plant', 'home'], men: ['watch', 'hit', 'turn', 'warn', 'plant'], places: ['rob', 'burn', 'take'], upstairs: ['watch', 'hit', 'turn', 'warn', 'plant'], gangs: ['buy', 'scare'] };
export function boardView(z: Z) {
  const { w, o } = z, q = cur(z), soon = o ? threat(w, o) : undefined;
  const others = w.wars.filter((x) => !x.ended && !(o && sideOf(x, o.id))).map((x) => ({ id: x.id, a: w.outfits[x.a].name, b: w.outfits[x.b].name, months: Math.round(monthsSince(w, x.started)), dead: x.losses.a + x.losses.b, acts: offers(z, x.id, 'vw.hire', 'vw.arm', 'vw.host', 'vw.grab') }));
  const brew = !q && soon && o && orgOf(w, o).tier <= 2 && TOP.includes(z.me.rank) && v2(w).tried?.[soon.id * 1000 + 7] ? { id: soon.id, name: soon.name, acts: offers(z, soon.id, 'bf.talk', 'bf.ready', 'bf.first') } : undefined;
  if (!q || !o) return { war: undefined, others, brew };
  const { b, war, e } = q, open1 = (p: Person) => { const x = open(w, b, p.id); return x && { why: x.why, days: x.until - w.day }; };
  const face = (p: Person, cat: CatKey) => ({ id: p.id, seen: watched(b, p.id), name: watched(b, p.id) ? nm(p) : 'Somebody', line: watched(b, p.id) >= 2 ? `${cap(habit(p))}.` : watched(b, p.id) ? 'You know the face.' : 'Nobody has a name for this one yet.', open: open1(p), hiding: isHiding(w, p) && !(war.found ?? []).includes(p.id), inside: isInside(w, p), acts: offers(z, p.id, ...KEYS[cat].map((k) => `wb.${k}`)) });
  const em = members(w, e), men = em.filter((p) => ['soldier', 'associate'].includes(p.rank) && !isUp(w, p) && watched(b, p.id)).sort((x, y) => (open(w, b, y.id) ? 9 : 0) + watched(b, y.id) - (open(w, b, x.id) ? 9 : 0) - watched(b, x.id));
  const theirs = [
    { key: 'leaders', ...CATS.leaders, rows: em.filter((p) => TOP.includes(p.rank)).map((p) => ({ ...face(p, 'leaders'), tag: cap(p.rank) })) },
    { key: 'crews', ...CATS.crews, rows: em.filter((p) => p.rank === 'capo').map((p) => ({ ...face(p, 'crews'), tag: watched(b, p.id) >= 2 ? `${menWord(crewMen(w, p.id).length)}, in ${w.hoods[p.hood].name}` : 'A capo' })) },
    { key: 'men', ...CATS.men, rows: men.slice(0, 14).map((p) => ({ ...face(p, 'men'), tag: cap(p.rank) })), hidden: em.filter((p) => ['soldier', 'associate'].includes(p.rank) && !watched(b, p.id)).length },
    { key: 'upstairs', ...CATS.upstairs, rows: upstairs(w, e).map((p) => ({ ...face(p, 'upstairs'), tag: 'Upstairs' })) },
  ];
  const places = venuesOf(w, e).filter((v) => o.turf.includes(v.hood) || (war.fronts ?? []).some((f) => f.hood === v.hood) || watched(b, v.manager ?? -1) >= 2 || v.tier >= 3).sort((x, y) => (y.earned ?? 0) - (x.earned ?? 0)).slice(0, 12).map((v) => ({ id: v.id, name: v.name, where: `${v.street}, ${w.hoods[v.hood].name}`, tier: v.tier, shut: (v.closedUntil ?? 0) > w.day, acts: offers(z, v.id, 'wb.rob', 'wb.burn', 'wb.take') }));
  const gangsRow = (x: Outfit, ours: boolean) => under(w, x).map((d) => ({ id: d.gang, name: w.outfits[d.gang].name, men: members(w, w.outfits[d.gang]).length, hood: w.hoods[orgOf(w, w.outfits[d.gang]).hood]?.name, war: d.war, behind: contact(w, d)?.id, leash: ours ? d.leash : undefined, acts: ours ? [] : offers(z, d.gang, 'wb.buy', 'wb.scare') }));
  const s = sideOf(war, o.id)!, t = s === 'a' ? 'b' : 'a', st = standing(w, war, o), weeks = b.weeks;
  return {
    war: { id: war.id, heads: { a: o.boss, b: e.boss }, us: o.name, them: e.name, cause: war.cause, months: Math.round(monthsSince(w, war.started)), dead: { ours: war.losses[s], theirs: war.losses[t] }, round: b.round, days: Math.max(0, b.next - w.day), standing: Math.round(st), word: st > 25 ? 'You are winning' : st > 8 ? 'A little ahead' : st > -8 ? 'Nobody is winning' : st > -25 ? 'A little behind' : 'You are losing', aim: b.aim ? b.aim.kind === 'street' ? w.hoods[b.aim.target].name : b.aim.kind === 'man' ? nm(w.people[b.aim.target]) : AIMS[b.aim.kind] : undefined, pace: b.pace, weeks: weeks && { ours: warLasts(weeks.ours), theirs: consOf(w, o) && skill(consOf(w, o)!, 'acumen') > 9 ? (warLasts(weeks.theirs)) : 'nobody can tell you' }, style: KINDS[orgOf(w, e).kind].war, code: orgOf(w, o).code, hired: !!b.hired?.ours, noise: b.watched },
    top: offers(z, 0, 'wb.aim', 'wb.pace', 'wb.peace', 'wb.guns', 'wb.send', 'wb.ambush', 'wb.carrier', 'wb.bait', 'wb.road', 'wb.blame'),
    fronts: (war.fronts ?? []).map((f) => ({ hood: f.hood, name: w.hoods[f.hood].name, p: Math.round(f.p * sign(war, o)), won: f.won === o.id ? 'ours' : f.won !== undefined ? 'theirs' : f.ended !== undefined ? 'quiet' : undefined, crews: Object.entries(b.tasks).filter(([id, k]) => Number(id) > 0 && k.k === 'hold' && k.target === f.hood && isAlive(w.people[Number(id)])).map(([id]) => Number(id)) })),
    ours: { crews: crewLeads(w, o).map((k) => ({ id: k.id, name: crewNameOf(w, k.id), men: crewMen(w, k.id).length, task: b.tasks[k.id]?.k, taskLabel: b.tasks[k.id] ? TASKS[b.tasks[k.id].k].label : 'No orders yet', target: b.tasks[k.id]?.target !== undefined ? (b.tasks[k.id].k === 'hold' ? w.hoods[b.tasks[k.id].target!]?.name : w.people[b.tasks[k.id].target!] && nm(w.people[b.tasks[k.id].target!])) : undefined, stake: stakeLine(w, b, k), acts: mayCrew(z, k.id) ? offers(z, k.id, 'wb.task') : [] })).sort((x, y) => Number(y.id === z.me.id) - Number(x.id === z.me.id)), guards: [...b.guards.map((g) => ({ of: g.of, from: g.from })), ...Object.entries(b.tasks).filter(([, k]) => k.k === 'guard' && k.target !== undefined).map(([id, k]) => ({ of: k.target!, from: Number(id) }))].filter((g, i, all) => isAlive(w.people[g.of]) && w.people[g.of].outfitId === o.id && all.findIndex((x) => x.of === g.of && x.from === g.from) === i), top: members(w, o).filter((p) => TOP.includes(p.rank) && isAlive(p)).map((p) => ({ id: p.id, stake: stakeLine(w, b, p), guarded: guarded(w, p, e.id) > 0.1 })), carrier: b.tasks[-1]?.target, gangs: gangsRow(o, true), shaky: members(w, o).filter((p) => (b.nerve[p.id] ?? 0) > 38).slice(0, 4).map((p) => p.id) },
    theirs, places, gangs: gangsRow(e, false), log: b.log.slice(-14).reverse(), others, brew: undefined,
  };
}
const stakeLine = (w: World, b: Board, p: Person) => { const n = b.stake[p.id]; if (n === undefined || p.id === w.player.charId) return undefined; const [f, a] = STAKE_WHY[p.id % STAKE_WHY.length]; return n > 14 ? { want: 'war', why: f } : n < -14 ? { want: 'peace', why: a } : undefined; };
/** Beside The War Room in the menu: who is in the open this week. */
function waiting(w: World): Record<string, CallCount> {
  const o = mine(w), b = o && boardsOf(w).find((x) => { const war = warOf(w, x)!; return war.a === o.id || war.b === o.id; }), out = b?.exposed.filter((e) => e.until > w.day && watched(b, e.who)) ?? [];
  return out.length ? { war: { n: out.length, soon: out.some((e) => e.until - w.day < 4), lines: out.slice(0, 4).map((e) => ({ who: nm(w.people[e.who]), text: `in the open. ${e.why}` })) } } : {};
}
export const warboard: Part = { key: 'warboard', wire, day: fresh, week: weekly, pages: { board: boardView }, calls: waiting };
