// What the player sees of a score, at each part of it: the file before anybody has gone, the plan with the men on it, the streets
// afterwards, and the table with the money. Only what the crew could know is in here; the building keeps the rest to itself.
import { fmtDate, fmtMonth } from '../calendar';
import { JOB, ROLE_LABEL, type Role } from '../data/jobs';
import { LEVELS } from '../data/trades';
import { approachOk, crewCandidates, groundOf, jobCapacity, jobLoad, keeperName, labelOf, loadOf, oddsOf, paceWord, twistOf } from '../jobs';
import { jobPlace } from '../deaths';
import { Cap, nm } from '../text';
import { tradeLevel } from '../trades';
import type { Job, Person, World } from '../types';
import type { PersonRef } from '../viewtypes';
import { ref, sources } from '../view';
import { age, isAlive, isInside, P } from '../world';
import { carOf, law, levelsOf, placeOf, POST, scoreOf, wayOf, waysIn, yearNow, youOf } from './build';
import { applies, bagFor, BAG_ROOM, dear, factOf, KNOW, legDone, legHours, legOdds, legsFor, lookers, maxCrew, minCrew, plainPlan, waryWord } from './prep';
import { clockFace, hears, manLine, sharesOf, takeOf, yourEnd } from './after';
import { covert, envOf, verbsFor, wants, type Verb } from './night';
import { canCarry, unitsIn } from './deeds';
import { cardOf } from './trouble';
import { moment } from './kerb';
import { openTo, watched, type Env } from './env';
import { burstOdds, choices, field, roadOpts, seen as roadSeen, sees, shootOdds, straight } from './road';
import type { Env4, Know, Man, Mode, NightLine, Place, Plan, Post, Score, Way } from './types';

export type Stage = 'file' | 'night' | 'road' | 'count' | 'end';
export function stageOf(s: Score | undefined): Stage {
  if (!s) return 'file';
  if (s.end) return 'end';
  if (s.night && !s.night.over) return 'night';
  if (s.road && !s.road.over) return 'road';
  if (s.night) return 'count';
  return 'file';
}

// ---------------------------------------------------------------- the plan, as a drawing

export interface MapRoom { id: string; n: string; x: number; y: number; w: number; h: number; out?: 1; lit?: 1; floor?: string }
export interface MapDoor { id: string; x: number; y: number; v?: 1; k: string; x2?: number; y2?: number; /** weight of the lock, when it is known */ lock?: number; wired?: 1; say: string }
export interface MapFix { id: string; k: string; x: number; y: number; r: string; say: string; goods?: 1; lock?: number; wired?: 1 }
export interface MapView {
  t: string; h: number; flip?: 1;
  rooms: MapRoom[]; doors: MapDoor[]; fixes: MapFix[];
  solid?: Place['solid']; deco?: Place['deco'];
  /** By day, on the file: who is known to be there, the way he walks, the patrolman's walk, and where the crew goes in. */
  folk?: { k: string; x: number; y: number; n: string; round?: [number, number][] }[];
  beat?: [number, number][];
  enter?: { x: number; y: number }; car?: { x: number; y: number };
}
const mid = (p: Place, id: string): [number, number] => { const r = p.rooms.find((q) => q.id === id); return r ? [r.x + r.w / 2, r.y + r.h / 2] : [50, 50]; };
function mapOf(p: Place, know: (k: Know) => boolean, shown: (id: string) => boolean, doorShown: (id: string) => boolean, lockNow: (id: string, l: number) => number): MapView {
  return {
    t: p.t, h: p.h, ...(p.flip ? { flip: 1 as const } : {}),
    rooms: p.rooms.map((r) => ({ id: r.id, n: r.n, x: r.x, y: r.y, w: r.w, h: r.h, ...(r.out ? { out: 1 as const } : {}), ...(r.lit ? { lit: 1 as const } : {}), ...(r.floor ? { floor: r.floor } : {}) })),
    doors: p.doors.filter((d) => doorShown(d.id)).map((d) => ({ id: d.id, x: d.x, y: d.y, ...(d.v ? { v: 1 as const } : {}), k: d.k, ...(d.x2 !== undefined ? { x2: d.x2, y2: d.y2 } : {}), ...(know('doors') || d.lk === 'safe' || d.lk === 'wall' ? { lock: lockNow(d.id, d.lock) } : {}), ...(know('alarm') && d.wired ? { wired: 1 as const } : {}), say: d.say })),
    fixes: p.fixes.filter((f) => shown(f.id)).map((f) => ({ id: f.id, k: f.k, x: f.x, y: f.y, r: f.r, say: f.say, ...(f.goods ? { goods: 1 as const } : {}), ...(f.lock ? { lock: f.lock } : {}), ...(know('alarm') && f.wired ? { wired: 1 as const } : {}) })),
    ...(p.solid ? { solid: p.solid } : {}), ...(p.deco ? { deco: p.deco } : {}),
  };
}

// ---------------------------------------------------------------- the file

export interface WayCard { key: string; label: string; hint: string; why?: string; mode: Mode; how: string; pay: [number, number]; /** the hands it needs, in words */ wants: string; months?: number; cost?: number; at: string }
export interface LegCard { k: string; label: string; what: string; cost?: number; done?: 1; out?: { n: string; days: number }; men: { id: number; n: string; p: number; hours: number; lv: number }[]; no?: string; role?: string }
export interface ManCard { id: number; n: string; you?: 1; sex: 'm' | 'f'; post: Post; trades: { r: string; n: string; lv: number }[]; ref?: PersonRef; good: 0 | 1 | 2 | 3; note: string; /** why he will not be there on the night, as things stand */ out?: string }
export interface CandCard { id: number; n: string; ref: PersonRef; word: 'yes' | 'maybe' | 'no'; why: string; trades: { r: string; n: string; lv: number }[]; in?: 1; asked?: -1 | 1; jobs: number }
export interface FileView {
  id: number; label: string; blurb: string; hood: string; street: string; place: string; source: string; giver?: PersonRef; ground?: string; roles: string[];
  taken: boolean; tonight: boolean; night: string; days?: number; takes: string; expires: string;
  ways: WayCard[]; way: string; plan: Plan; map: MapView;
  facts: { k: Know; n: string; known: boolean; s: string }[];
  legs: LegCard[]; notes: { when: string; s: string; k?: string }[];
  wary: number; waryWord: string;
  men: ManCard[]; cands: CandCard[]; crew: [number, number]; posts: { k: Post; n: string; say: string }[];
  bag: { k: string; n: string; what: string; cost: number; on?: 1; no?: string }[]; bagRoom: number;
  /** Everybody who could be sent on something beforehand. */
  faces: Record<number, PersonRef>;
  law: string; car: string; /** what is said to be in the place, what is known to be, and the most of it that could be his own */ pay: [number, number]; worth?: number; end: number;
  upFront: number; hours: number; wealth: number; load: number;
  no?: string;
}
const SOURCE: Record<Job['source'], string> = { capo: 'from your capo', tip: 'a tip from somebody who owes you', own: 'your own idea', boss: 'from the boss', crew: 'brought by one of your crew' };
export const MODE_WORD: Record<Mode, string> = { quiet: 'At night, and quietly', guise: 'In the open, with a story', open: 'With guns, and quickly' };
const tradesFor = (w: World, p: Person, n = 3) => { void w; const l = levelsOf(p); return Object.entries(l).sort((a, b) => b[1] - a[1]).slice(0, n).map(([r, lv]) => ({ r, n: ROLE_LABEL[r as Role], lv })); };

/** The best way in there is for him today, by the odds as they stand. */
export function bestWay(w: World, job: Job): string {
  const pl = youOf(w), list = waysIn(job);
  const open = list.filter((a) => !approachOk(w, job, a, pl));
  return (open.length ? open : list).reduce((a, b) => (oddsOf(w, job, b.key, [], 'even').p > oddsOf(w, job, a.key, [], 'even').p ? b : a)).key;
}
export function fileView(w: World, job: Job, look?: string): FileView {
  const pl = youOf(w), s = scoreOf(w, job), src = sources(w), def = JOB[job.def], year = yearNow(w);
  const taken = job.started !== undefined;
  const plan = s.plan ?? plainPlan(w, job, look ?? bestWay(w, job));
  const key = look && !taken ? look : plan.approach;
  const way = wayOf(job, key), { place, worth } = placeOf(w, job, s, key);
  const know = (k: Know) => !!s.known[k] || !!way.known?.includes(k);
  const ap = def.approaches.find((a) => a.key === key)!;
  const o = oddsOf(w, job, key, plan.crew, plan.cut);
  const tonight = w.pending.some((d) => d.kind === 'score_tonight' && Number(d.ctx.job) === job.id);
  const crew = plan.crew.map((id) => w.people[id]).filter((x): x is Person => !!x);
  const cands = crewCandidates(w, job, plan.cut);
  const canGo = lookers(w, job);
  const hours = w.player.ap ?? 0;
  const goods = new Set(place.fixes.filter((f) => f.goods && (way.want ? way.want.includes(f.id) : !f.extra)).map((f) => f.id));
  const shown = (id: string) => { const f = place.fixes.find((q) => q.id === id)!; return goods.has(id) || (f.k === 'alarm' ? know('alarm') : f.extra ? know('goods') : f.k === 'phone' || f.k === 'button' ? know('who') || know('alarm') : f.k === 'look' ? true : know('goods')); };
  const map = mapOf(place, know, shown, (id) => { const d = place.doors.find((q) => q.id === id)!; return !d.hid || know('back'); }, (id, l) => way.set?.[id] ?? l);
  if (know('who')) map.folk = way.folk.filter((f) => f.from === undefined && f.k !== 'cop' && !f.go).map((f) => { const [mx, my] = mid(place, f.r); const x = f.x !== undefined ? (place.flip ? 100 - f.x : f.x) : mx; return { k: f.k, x, y: f.y ?? my, n: f.n ?? f.k, ...(know('rounds') && f.round ? { round: f.round.map((r) => mid(place, r[0])) } : {}) }; });
  else if (know('rounds')) map.folk = way.folk.filter((f) => f.round).map((f) => { const [x, y] = mid(place, f.r); return { k: f.k, x, y, n: f.n ?? f.k, round: f.round!.map((r) => mid(place, r[0])) }; });
  if (way.t === 'street' && know('rounds')) { const g = way.folk.find((f) => f.go && f.has); if (g) map.beat = g.go!.map((q) => [q[1], q[2]] as [number, number]); }
  { const [x, y] = mid(place, way.enter); map.enter = { x, y }; const [cx, cy] = mid(place, way.car); map.car = { x: cx, y: cy }; }
  const boss = P(w, s.real.boss);
  const load = jobLoad(def), carrying = loadOf(w, pl), room = jobCapacity(w, pl);
  const no = taken ? undefined : isInside(w, pl) ? 'You are inside. The work waits.' : age(w, pl) < 16 ? 'Too young for this.' : carrying > 0 && carrying + load > room ? `That would be ${load} more on top of the ${carrying} you are carrying, and you can carry ${room}.` : hours < 1 ? 'It takes an hour to set going, and you do not have one left today.' : waysIn(job).every((a) => approachOk(w, job, a, pl)) ? 'There is no way in that you could manage yet.' : undefined;
  const bag = bagFor(w, job, s, key);
  const costs = plan.bag.reduce((n, k) => n + dear(w, bag.find((b) => b.k === k)?.cost ?? 0), 0) + (ap.cost ?? 0);
  const post = (p: Person): Post => plan.posts[p.id] ?? 'bags';
  const absent = (p: Person) => { const k = cands.find((c) => c.id === p.id); return p.died !== undefined ? 'dead' : isInside(w, p) ? 'in a cell' : !k ? 'out on other work' : k.word === 'no' ? 'will not come now' : undefined; };
  const men: ManCard[] = [pl, ...crew].map((p) => {
    const q = POST[post(p)], lv = Math.max(tradeLevel(p, q.role), q.or ? tradeLevel(p, q.or) : 0) as 0 | 1 | 2 | 3;
    return { id: p.id, n: p === pl ? 'You' : p.first, ...(p === pl ? { you: 1 as const } : {}), sex: p.sex, post: post(p), trades: tradesFor(w, p), ref: ref(w, p, src), ...(p !== pl && absent(p) ? { out: absent(p) } : {}), good: lv, note: lv ? `${LEVELS[lv].word} ${ROLE_LABEL[q.or && tradeLevel(p, q.or) > tradeLevel(p, q.role) ? q.or : q.role]}` : 'new to it' };
  });
  const tw = twistOf(job);
  const lawNow = law.response(w, job.hood, job.outfit);
  return {
    id: job.id, label: labelOf(job), blurb: blurbOf(w, job, job.note ?? tw?.blurb ?? def.blurb), hood: w.hoods[job.hood]?.name ?? '', street: s.street, place: jobPlace(w, job), source: SOURCE[job.source],
    giver: job.giver !== undefined && P(w, job.giver) ? ref(w, P(w, job.giver)!, src) : undefined, ground: groundWordOf(w, job), roles: def.roles.map((r) => ROLE_LABEL[r]),
    taken, tonight, night: job.due !== undefined ? fmtDate(job.due) : '', days: job.due !== undefined ? Math.max(0, job.due - w.day) : undefined, takes: paceWord(job.def, def.months ?? 0), expires: fmtMonth(job.expires),
    ways: waysIn(job).map((a) => { const x = wayOf(job, a.key), q = oddsOf(w, job, a.key, [], 'even'); return { key: a.key, label: a.label, hint: a.hint, why: approachOk(w, job, a, pl), mode: x.mode, how: MODE_WORD[x.mode], pay: q.pay, wants: wantsOf(x), ...(a.months ? { months: a.months } : {}), ...(a.cost ? { cost: a.cost } : {}), at: clockFace(x.at[0] * 3600 + x.at[1] * 60) }; }),
    way: key, plan: { ...plan, approach: key }, map,
    facts: (['who', 'rounds', 'beat', 'doors', 'alarm', 'box', 'goods', 'back'] as Know[]).filter((k) => applies(place, way, k, year)).map((k) => ({ k, n: k === 'who' && boss && know('who') ? KNOW[k].n : KNOW[k].n, known: know(k), s: know(k) ? factOf(w, job, s, key, k) : KNOW[k].ask })),
    legs: taken ? legsFor(w, job, s, key).map((l) => {
      const out = s.legs.find((x) => x.k === l.k), done = legDone(s, place, way, l, year), cost = l.cost ? dear(w, l.cost) : 0;
      const left = (job.due ?? w.day) - w.day;
      return { k: l.k, label: l.label[way.t] ?? l.label.any, what: l.what, ...(cost ? { cost } : {}), ...(done ? { done: 1 as const } : {}), ...(l.role ? { role: ROLE_LABEL[l.role] } : {}),
        ...(out ? { out: { n: out.by === pl.id ? 'You' : P(w, out.by)?.first ?? '', days: Math.max(1, out.due - w.day) } } : {}),
        no: out || done ? undefined : left < 2 ? 'There is no time left for it.' : cost > 0 && cost > pl.wealth ? `It costs $${cost}.` : undefined,
        men: out || done ? [] : canGo.map((p) => ({ id: p.id, n: p === pl ? 'You' : p.first, p: legOdds(l, p), hours: legHours(w, p.id), lv: l.role ? tradeLevel(p, l.role) : 0 })).sort((a, b) => b.p - a.p).slice(0, 7) };
    }) : [],
    notes: [...s.notes].reverse().map((n) => ({ when: fmtDate(n.day), s: n.s, ...(n.k ? { k: n.k } : {}) })), wary: s.wary, waryWord: waryWord(s.wary),
    men, cands: cands.map((c) => ({ id: c.id, n: w.people[c.id].first, ref: ref(w, w.people[c.id], src), word: c.word as CandCard['word'], why: c.why, trades: tradesFor(w, w.people[c.id]), ...(plan.crew.includes(c.id) ? { in: 1 as const } : {}), ...(s.asked?.[c.id] ? { asked: s.asked[c.id] } : {}), jobs: c.jobs })),
    crew: [minCrew(job), maxCrew(job)], posts: [...new Set(way.posts.concat('lead', 'bags', 'watch', 'wheel'))].map((k) => ({ k, n: POST[k].n, say: POST[k].say })),
    bag: bag.map((b) => ({ k: b.k, n: b.n, what: b.what, cost: dear(w, b.cost), ...(plan.bag.includes(b.k) ? { on: 1 as const } : {}), no: b.role && ![pl, ...crew].some((p) => tradeLevel(p, b.role!) >= 1) ? `Nobody here is ${ROLE_LABEL[b.role]}, and it is not a thing to learn on the night.` : undefined })), bagRoom: BAG_ROOM,
    faces: taken ? Object.fromEntries(canGo.map((p) => [p.id, ref(w, p, src)])) : {},
    law: s.have.beat ? `${lawNow.word} The man on the beat has been seen to.` : lawNow.word, car: carOf(w, s).n, pay: o.pay, ...(know('goods') ? { worth } : {}), end: yourEnd(w, job, plan.crew.length || minCrew(job), plan.cut, know('goods') ? worth : o.pay[1]),
    upFront: costs, hours, wealth: Math.round(pl.wealth), load, no,
  };
}
const HANDS: Record<Post, string> = { lead: 'somebody to do the talking', locks: 'a man for the locks', bags: 'arms to carry it', watch: 'eyes outside', wheel: 'a driver', mind: 'somebody to hold the room' };
function wantsOf(way: Way): string { const h = [...new Set(way.posts)].filter((k) => k !== 'lead' || way.mode === 'guise').map((k) => HANDS[k]); return h.length > 1 ? `${h.slice(0, -1).join(', ')} and ${h[h.length - 1]}` : h[0] ?? HANDS.bags; }
function blurbOf(w: World, job: Job, t: string): string {
  const v = job.venue !== undefined ? w.venues.find((x) => x.id === job.venue) : undefined;
  const s = scoreOf(w, job), g = P(w, job.giver);
  return t.replace(/\{street\}/g, s.street).replace(/\{place\}/g, v?.name ?? 'the place').replace(/\{hood\}/g, w.hoods[job.hood]?.name ?? 'the neighbourhood').replace(/\{owner\}/g, keeperName(w, v)).replace(/\{giver\}/g, () => (g ? nm(g) : 'a friend')).replace(/\{victim\}/g, 'a man').replace(/\{[a-z0-9]+\}/g, '').replace(/(^|[.!?] )([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());
}
function groundWordOf(w: World, job: Job): string | undefined {
  const o = job.outfit !== null ? w.outfits[job.outfit] : undefined;
  if (!o || o.turf.includes(job.hood)) return undefined;
  const owner = groundOf(w, job.hood, o.id);
  return owner ? `${owner.name.replace(/^the /, 'The ')} hold that ground, and will hear about a loud night.` : undefined;
}

// ---------------------------------------------------------------- the night

export interface ManDot { id: number; n: string; you?: 1; x: number; y: number; r: string; st: Man['st']; post: string; hurt: number; calm: number; load: number; doing: string; pct?: number; told?: 1; mark: string }
export interface FolkDot { id: string; k: string; n: string; x: number; y: number; r: string; st: string; ghost?: 1; armed?: 1; sex: 'm' | 'f' }
export interface CardView { k: string; title: string; text: string; opts: { key: string; label: string; hint?: string; p?: number; who?: string; off?: string; cost?: number }[] }
export interface NightView {
  mode: Mode; clock: string; t: number; hush?: 1; out?: 1; signal?: 1;
  stir: number; gauge: string; /** whose temper it is */ meter: string; calmest?: string;
  men: ManDot[]; folk: FolkDot[]; light: string[];
  doors: Record<string, 0 | 1>; fix: Record<string, { u: number; of: number; open?: 1; off?: 1; pct?: number }>; show: string[];
  car: { x: number; y: number; r: string; load: number; v: number; away?: 1; gone?: 1 }; hand: number; worth?: number;
  law?: { s: string; secs?: number; here?: 1; cover?: string[] };
  moment?: { p: number; why: string[] };
  log: NightLine[]; stop?: CardView; /** where on the plan it is happening */ spot?: [number, number]; word?: { s: string; ok?: boolean };
  over?: 1;
}
const DOING: Record<string, string> = { door: 'On the lock', wire: 'On the wire', box: 'On the safe', bag: 'Filling a bag', load: 'Loading', take: 'Closing in', tie: 'Tying knots', talk: 'Talking', hold: 'Holding them', watch: 'Lookout', wheel: 'At the wheel', make: 'Asking for the numbers', line: 'Keeping them talking', help: 'Carrying a man', lie: 'Flat on the floor', stand: 'Waiting', grab: 'Reaching for it' };
const HOW_ING: Record<string, string> = { pick: 'Picking the lock', force: 'Leaning on the bar', cut: 'Cutting glass', paper: 'Pasting the paper', palm: 'Working the catch', smash: 'Breaking glass', dig: 'Digging', dial: 'On the dial', drill: 'Drilling', soup: 'Pouring soup', peel: 'Peeling the back off', bar: 'On the bar', cutters: 'Cutting it', combo: 'Trying the numbers', ask: 'Asking nicely', make: 'Asking for the numbers' };
function doingOf(e: Env, m: Man): string {
  const n = e.n;
  if (m.st === 'dead') return 'Down';
  if (m.st === 'held') return 'The police have him'.replace('him', m.you ? 'you' : m.sex === 'f' ? 'her' : 'him');
  if (m.st === 'gone') return 'Gone over the wall';
  if (m.st === 'left') return 'Left behind';
  if (m.st === 'car') return m.post === 'wheel' ? 'At the wheel' : 'In the car';
  if (m.hurt >= 2) return 'Cannot stand';
  if (m.stuck) return n.hush ? 'Not breathing' : 'Has his hands full'.replace('his', m.you ? 'your' : m.sex === 'f' ? 'her' : 'his').replace('Has your', 'Have your');
  if (n.hush && n.mode === 'quiet') return 'Flat against a wall';
  if (m.path?.length) return m.load && (m.then === undefined || m.then.k === 'load') ? 'Carrying it down' : 'Moving';
  if (m.doing?.k === 'bag' && covert(e)) return `Filling ${m.you ? 'your' : m.sex === 'f' ? 'her' : 'his'} coat`;
  if (m.doing) return (m.doing.how && HOW_ING[m.doing.how]) || DOING[m.doing.k] || 'Waiting';
  return n.signal ? 'Waiting for the word' : 'Waiting';
}
const gaugeWord = (e: Env): string => {
  const v = e.n.stir;
  if (e.p.t === 'street') return v < 20 ? 'Nobody has turned round' : v < 44 ? 'Heads are turning' : v < 66 ? 'A crowd' : v < 86 ? 'Somebody is shouting' : 'They are all running';
  if (e.n.mode === 'quiet') return v < 12 ? 'Asleep' : v < 32 ? 'Settled' : v < 55 ? 'Listening' : v < 78 ? 'Awake' : 'Up and about';
  if (e.n.mode === 'guise') return v < 14 ? 'Nobody is looking' : v < 36 ? 'A glance or two' : v < 60 ? 'Wondering' : v < 82 ? 'Asking each other' : 'They know';
  return v < 20 ? 'Face down' : v < 44 ? 'Quiet' : v < 66 ? 'Restless' : v < 86 ? 'Somebody will run' : 'Coming apart';
};
const METER: Record<Mode, string> = { quiet: 'The house', guise: 'Their eyes', open: 'The room' };
/** What came of the last thing said stays up for a dozen ticks or so, and is in the log after that. */
const WORD_S: Record<Mode, number> = { quiet: 150, guise: 90, open: 45 };

export function nightView(w: World, job: Job): { map: MapView; night: NightView } | undefined {
  const s = job.score, way = wayOf(job, job.approach);
  const e = s && envOf(s, way, yearNow(w));
  if (!s || !e) return undefined;
  return { map: nightMap(e), night: nightNow(e) };
}
const shownFix = (e: Env, id: string): boolean => {
  const f = e.p.fixes.find((q) => q.id === id)!;
  if (e.n.had[`r_${f.r}`] || watched(e).has(f.r)) return !f.extra || !!e.n.had[`found_${id}`] || f.k === 'look' || f.k === 'phone';
  if (f.goods) return wants(e).includes(f);
  return f.k === 'alarm' ? !!e.s.known.alarm : f.k === 'look' ? true : f.k === 'phone' || f.k === 'button' ? !!e.s.known.who || !!e.s.known.alarm : !!e.s.known.goods && !f.extra;
};
export function nightMap(e: Env): MapView {
  const know = (k: Know) => !!e.s.known[k];
  return mapOf(e.p, know, () => true, () => true, (id, l) => e.n.doors[id]?.lock ?? l);
}
export function nightNow(e: Env): NightView {
  const { n, p } = e;
  const lit = watched(e), street = p.t === 'street';
  const doors: NightView['doors'] = {};
  for (const d of p.doors) { if (d.hid && !e.s.known.back && !n.doors[d.id]?.open) continue; doors[d.id] = n.doors[d.id]?.open || !(n.doors[d.id]?.lock ?? d.lock) ? 1 : 0; }
  const fix: NightView['fix'] = {};
  for (const f of p.fixes) {
    const q = n.fix[f.id];
    const m = n.men.find((o) => o.doing?.on === f.id && o.doing.of > 0 && ['box', 'wire', 'bag'].includes(o.doing.k));
    fix[f.id] = { u: unitsIn(e, f.id), of: f.goods?.u ?? 0, ...(q?.open || !(q?.lock ?? f.lock) ? { open: 1 as const } : {}), ...(q?.off ? { off: 1 as const } : {}), ...(m ? { pct: 1 - m.doing!.left / m.doing!.of } : {}) };
  }
  const folk: FolkDot[] = [];
  for (const f of n.folk) {
    if (f.from !== undefined || f.st === 'off' || f.st === 'fled') continue;
    const see = street || lit.has(f.r) || [...lit].some((r) => openTo(e, r, f.r));
    const known = !!e.s.known.rounds || (!!e.s.known.who && !f.round);
    if (!see && !known && !f.seen) continue;
    folk.push({ id: f.id, k: f.k, n: f.name && e.s.known.who ? f.name : f.n, x: see || known ? f.x : f.lx ?? f.x, y: see || known ? f.y : f.ly ?? f.y, r: f.r, st: f.st, ...(see ? {} : { ghost: 1 as const }), ...(f.armed ? { armed: 1 as const } : {}), sex: f.sex });
  }
  const L = n.law;
  const m = n.signal ? moment(e) : undefined;
  const c = n.stop ? cardOf(e) : undefined;
  const men = n.men.map((q): ManDot => ({
    id: q.id, n: q.you ? 'You' : q.n, ...(q.you ? { you: 1 as const } : {}), x: Math.round(q.x * 10) / 10, y: Math.round(q.y * 10) / 10, r: q.r, st: q.st, post: POST[q.post].n, hurt: q.hurt, calm: q.calm,
    load: q.load ? Math.min(1, q.load / canCarry(q)) : 0, doing: doingOf(e, q), ...(q.doing && q.doing.of > 0 && q.doing.k !== 'stand' ? { pct: 1 - q.doing.left / q.doing.of } : {}), ...(q.told ? { told: 1 as const } : {}), mark: q.you ? 'You' : q.n.slice(0, 1),
  }));
  // two men with the same letter get two letters
  for (const a of men) if (!a.you && men.some((b) => b !== a && !b.you && b.mark[0] === a.mark[0])) a.mark = a.n.slice(0, 2);
  const hand = n.men.reduce((q, x) => q + (x.st === 'in' || x.st === 'car' ? x.v : 0), 0);
  return {
    mode: n.mode, clock: clockFace(n.at + n.t), t: n.t, ...(n.hush ? { hush: 1 as const } : {}), ...(n.out ? { out: 1 as const } : {}), ...(n.signal ? { signal: 1 as const } : {}),
    stir: Math.round(n.stir), gauge: gaugeWord(e), meter: street ? 'The street' : METER[n.mode], men, folk, light: street ? p.rooms.map((r) => r.id) : [...lit],
    doors, fix, show: p.fixes.filter((f) => shownFix(e, f.id)).map((f) => f.id),
    car: { x: n.car.x, y: n.car.y, r: n.car.r, load: Math.min(1, n.car.load / n.car.cap), v: Math.round(n.car.v), ...(n.car.away !== undefined && n.car.away > n.t ? { away: 1 as const } : {}), ...(n.car.gone ? { gone: 1 as const } : {}) }, hand: Math.round(hand),
    ...(e.s.known.goods ? { worth: e.s.worth } : {}),
    ...(L.here !== undefined ? { law: { s: 'They are outside', here: 1 as const, cover: L.cover ?? [] } } : L.called !== undefined && L.known ? { law: { s: 'On their way', secs: Math.max(0, L.due! - n.t) } } : {}),
    ...(m ? { moment: { p: m.p, why: m.why } } : {}),
    log: n.log.slice(-14), ...(c ? { stop: { k: c.k, title: c.title, text: c.text, opts: c.opts.map((o) => ({ key: o.key, label: o.label, ...(o.hint ? { hint: o.hint } : {}), ...(o.p !== undefined ? { p: o.p } : {}), ...(o.who ? { who: o.who.you ? 'You' : o.who.n } : {}), ...(o.off ? { off: o.off } : {}), ...(o.cost ? { cost: o.cost } : {}) })) } } : {}),
    ...(c ? { spot: spotOf(e) } : {}), ...(n.word && n.t - (n.word.at ?? n.t) < WORD_S[n.mode] ? { word: { s: n.word.s, ...(n.word.ok !== undefined ? { ok: n.word.ok } : {}) } } : {}), ...(n.over ? { over: 1 as const } : {}),
  };
}
/** Where the eye should go when the clock stops: the stranger it is about, or the man, or the thing. */
function spotOf(e: Env): [number, number] | undefined {
  const st = e.n.stop;
  if (!st) return undefined;
  const f = st.f !== undefined ? e.n.folk.find((q) => q.id === st.f && q.st !== 'off') : undefined;
  const m = st.m !== undefined ? e.n.men.find((q) => q.id === st.m) : undefined;
  const o = st.on !== undefined ? e.p.fixes.find((q) => q.id === st.on) ?? e.p.doors.find((q) => q.id === st.on) : undefined;
  // out in the street with nobody named, it is happening beside whoever is doing the work
  const near = e.p.t === 'street' ? [...e.n.men].filter((q) => q.st === 'in' && q.post !== 'watch').sort((a, b) => Number(b.post === 'lead') - Number(a.post === 'lead'))[0] : undefined;
  const at = f ?? m ?? o ?? near;
  return at ? [at.x, at.y] : undefined;
}
/** Everything one man could be told to do from where he is, for the drawing to light up. */
export interface OrderTarget { id: string; k: 'folk' | 'fix' | 'door' | 'room' | 'car'; n: string; x: number; y: number; verbs: Verb[] }
export function ordersView(w: World, job: Job, man: number): OrderTarget[] {
  const s = job.score;
  if (!s || stageOf(s) !== 'night') return [];
  const e = envOf(s, wayOf(job, job.approach), yearNow(w)), m = e?.n.men.find((q) => q.id === man);
  if (!e || !m || e.n.stop || e.n.signal || m.hurt >= 2) return [];
  const out: OrderTarget[] = [];
  const add = (id: string, k: OrderTarget['k'], n: string, x: number, y: number) => { const verbs = verbsFor(e, m, id); if (verbs.length) out.push({ id, k, n, x, y, verbs }); };
  for (const r of e.p.rooms) add(r.id, 'room', r.say, r.x + r.w / 2, r.y + r.h / 2);
  const seen = nightNow(e);
  for (const d of e.p.doors) if (d.id in seen.doors) add(d.id, 'door', d.say, d.x, d.y);
  for (const f of e.p.fixes) if (seen.show.includes(f.id)) add(f.id, 'fix', f.say, f.x, f.y);
  for (const f of seen.folk) if (!f.ghost) add(f.id, 'folk', f.n, f.x, f.y);
  add('car', 'car', 'the car', e.n.car.x, e.n.car.y);
  return out;
}

// ---------------------------------------------------------------- the road

export interface RoadView {
  corners: { id: number; x: number; y: number }[]; lanes: { a: number; b: number; k: string; shut?: 1 }[];
  at: number; was?: number; turn: number; dark?: 1;
  cops: { at: number; ghost?: 1; out?: 1; lost?: 1 }[]; exits: { at: number; k: string; n: string }[];
  go: { at: number; k: string; p?: number; shut?: 1; far?: number }[]; burst: number;
  seen: boolean; hid: number; canThrow: boolean; shoot?: number; load: number;
  log: NightLine[]; stop?: CardView; over?: string;
}
export function roadView(s: Score): RoadView | undefined {
  const r = s.road;
  if (!r) return undefined;
  const d = field(r, [r.at]);
  const inSight = r.cops.filter((c) => !c.out && sees(r, c.at, r.at));
  return {
    corners: r.corners, lanes: r.lanes.map((l) => ({ a: l.a, b: l.b, k: l.k, ...(l.shut && (r.had.route || r.had[`up_${l.a}_${l.b}`]) ? { shut: 1 as const } : {}) })),
    at: r.at, ...(r.was !== undefined ? { was: r.was } : {}), turn: r.turn, ...(r.had.dark ? { dark: 1 as const } : {}),
    // you can hear a bell for three streets. The car with the radio does not use one
    cops: r.cops.filter((c) => c.out || sees(r, c.at, r.at) || (d[c.at] <= 3 && c.id <= 3)).map((c) => ({ at: c.at, ...(c.out ? { out: 1 as const } : sees(r, c.at, r.at) ? {} : { ghost: 1 as const }), ...(c.lost ? { lost: 1 as const } : {}) })),
    exits: r.exits, burst: burstOdds(r),
    go: choices(r).map((c) => ({ at: c.at, k: c.k, ...(c.p !== undefined ? { p: c.p } : {}), ...(c.shut ? { shut: 1 as const } : {}), ...(c.k === 'street' && !c.shut && straight(r, r.at, c.at) !== undefined ? { far: straight(r, r.at, c.at) } : {}) })),
    seen: roadSeen(r), hid: r.hid, canThrow: r.thrown < 3 && inSight.length > 0 && (s.night?.car.v ?? 0) > 0, ...(r.had.gun && inSight.length ? { shoot: shootOdds(r) } : {}), load: Math.round((s.night?.car.v ?? 0) * Math.max(0.4, 1 - r.thrown * 0.14)),
    log: r.log.slice(-8), ...(r.stop ? { stop: { k: r.stop.k, title: 'Across the road', text: r.log[r.log.length - 1]?.s ?? '', opts: roadOpts(r) } } : {}), ...(r.over ? { over: r.over } : {}),
  };
}

// ---------------------------------------------------------------- the table

export interface CountRow { id: number; n: string; you?: 1; ref?: PersonRef; end: string; hurt: number; line: string; env: Env4; got: number; to?: string }
export interface CountView { take: number; worth: number; rows: CountRow[]; house?: { n: string; got: number; who?: string; told: number }; capo?: number; up: 'true' | 'short'; can: boolean; why?: string; cut: string }
export function countView(w: World, job: Job, s: Score): CountView {
  const n = s.night!, take = takeOf(s), k = s.count ?? { take, env: {}, up: 'true' as const }, src = sources(w);
  const sh = sharesOf(w, job, s, k), o = job.outfit !== null ? w.outfits[job.outfit] : undefined, ear = hears(w, job);
  const y = n.men.find((m) => m.you);
  const can = !!s.count;
  return {
    take, worth: s.worth, cut: s.plan?.cut ?? 'even',
    rows: n.men.map((m) => { const p = w.people[m.id]; const wife = p?.spouse !== undefined && isAlive(P(w, p.spouse)); return { id: m.id, n: m.you ? 'You' : m.n, ...(m.you ? { you: 1 as const } : {}), ...(p ? { ref: ref(w, p, src) } : {}), end: m.end ?? 'home', hurt: m.hurt - (m.did.sore ? 1 : 0), line: manLine(s, m), env: k.env[m.id] ?? 0, got: sh.men[m.id] ?? 0, ...(m.end === 'dead' ? { to: wife ? (p!.sex === 'f' ? 'to her husband' : 'to his wife') : 'to the family' } : m.end === 'caught' ? { to: 'kept until there is a hand free to take it' } : {}) }; }),
    ...(o ? { house: { n: Cap(o.name), got: sh.house, told: k.up === 'short' ? Math.round(take * 0.6) : take, ...(ear ? { who: ear.first } : {}) } } : {}), ...(sh.capo ? { capo: sh.capo } : {}), up: k.up, can,
    ...(can ? {} : { why: take <= 0 ? 'There is nothing to count.' : y?.end === 'dead' ? 'You are not there to count it.' : 'You are not there to count it. The others will do it the way it was agreed.' }),
  };
}
export interface EndView { label: string; result: string; text: string; end: NonNullable<Score['end']>; refs: Record<number, PersonRef>; }
export function endView(w: World, job: Job): EndView | undefined { const e = job.score?.end; if (!e) return undefined; const src = sources(w); return { label: labelOf(job), result: job.result ?? '', text: job.text ?? '', end: e, refs: Object.fromEntries(e.men.flatMap((m) => (w.people[m.id] ? [[m.id, ref(w, w.people[m.id], src)]] : []))) }; }

export interface ScoreScreen { stage: Stage; id: number; label: string; msg?: string; file?: FileView; map?: MapView; night?: NightView; road?: RoadView; count?: CountView; end?: EndView }
export function scoreScreen(w: World, job: Job, o: { map?: boolean; look?: string; msg?: string } = {}): ScoreScreen {
  const s = job.score, stage = stageOf(s), base = { stage, id: job.id, label: labelOf(job), ...(o.msg ? { msg: o.msg } : {}) };
  if (stage === 'file') return { ...base, file: fileView(w, job, o.look) };
  if (stage === 'end') return { ...base, end: endView(w, job) };
  if (stage === 'road') return { ...base, road: roadView(s!) };
  if (stage === 'count') return { ...base, count: countView(w, job, s!) };
  const way: Way = wayOf(job, job.approach), e = envOf(s!, way, yearNow(w))!;
  return { ...base, night: nightNow(e), ...(o.map ? { map: nightMap(e) } : {}) };
}
