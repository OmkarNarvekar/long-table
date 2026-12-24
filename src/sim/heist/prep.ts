// The days before. A big score has a night when the money is in, and the days until then are for finding out: a man sits across
// the street, somebody asks for work at the gate, somebody else reads the building department's copy of the plans. Each of them
// brings back something true about the building in build.ts, and every one of them is another strange face outside it.
import { JOB, type Role } from '../data/jobs';
import { crewCandidates } from '../jobs';
import { infl } from '../kit';
import { nm } from '../text';
import { tradeLevel } from '../trades';
import type { Job, Person, SkillKey, World } from '../types';
import { age, isAlive, isInside, P, skill, type Ctx } from '../world';
import { yearOf } from '../calendar';
import { fitFor, levelsOf, placeOf, postsFor, scoreOf, wayOf, waysIn, yearNow, youOf } from './build';
import type { AlarmKind, Fix, FolkSpec, Know, Leg, Place, Plan, Score, Way } from './types';
import { ways as howOpen } from './night';
import { MID, type Env } from './env';

export const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
export const dear = (w: World, n: number) => { const v = n * infl(w); return v < 40 ? Math.max(1, Math.round(v)) : Math.round(v / 5) * 5; };
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const num = (n: number) => NUM[n] ?? String(n);
const Cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** A line about a man who went to look: {m} {has|have}, {he}, {his}. */
export function about(s: string, p: Person | undefined, you: boolean, x: Record<string, string> = {}): string {
  const f = p?.sex === 'f';
  const out = s.replace(/\{([^{}]+)\}/g, (all, k: string) => {
    if (k.includes('|')) return k.split('|')[you ? 1 : 0];
    const low = k[0].toLowerCase() + k.slice(1);
    const v = low === 'm' ? (you ? 'you' : p?.first ?? 'somebody') : low === 'he' ? (you ? 'you' : f ? 'she' : 'he') : low === 'him' ? (you ? 'you' : f ? 'her' : 'him') : low === 'his' ? (you ? 'your' : f ? 'her' : 'his') : x[low];
    return v === undefined ? all : low === k ? v : Cap(v);
  });
  return Cap(out).replace(/([.?!]\s+)([a-z])/g, (_, a, b) => a + b.toUpperCase());
}

// ---------------------------------------------------------------- what there is to know

export const KNOW: Record<Know, { n: string; ask: string }> = {
  who: { n: 'Who is there', ask: 'Nobody has been inside.' },
  rounds: { n: 'When they move', ask: 'Nobody has watched it.' },
  beat: { n: 'The patrolman', ask: 'Nobody knows when he comes by.' },
  doors: { n: 'The doors', ask: 'Nobody has tried a handle.' },
  alarm: { n: 'The alarm', ask: 'There may be one. Nobody has followed a wire.' },
  box: { n: 'The safe', ask: 'Nobody knows whose make it is.' },
  goods: { n: 'What is in it', ask: 'Only what we were told.' },
  back: { n: 'The other way out', ask: 'Nobody has seen the plans.' },
};
export const alarmOf = (way: Way, year: number): AlarmKind => (way.alarm === 'era' ? (year < 1927 ? 'none' : year < 1955 ? 'bell' : 'wire') : way.alarm === 'wire' && year < 1932 ? 'bell' : way.alarm);
const goesFor = (p: Place, way: Way): Fix[] => p.fixes.filter((f) => f.goods && (way.want ? way.want.includes(f.id) : !f.extra));
/** The safe, or the vault door, that this way in has to get through. */
export function boxOf(p: Place, way: Way): { id: string; say: string; lock: number } | undefined {
  const f = goesFor(p, way).find((q) => q.k === 'safe' && (q.lock ?? 0) > 0);
  if (f) return { id: f.id, say: f.say, lock: f.lock! };
  const d = p.doors.find((q) => q.lk === 'safe' && (way.set?.[q.id] ?? q.lock) > 0);
  return d && way.enter !== 'next' ? { id: d.id, say: d.say, lock: way.set?.[d.id] ?? d.lock } : undefined;
}
const mover = (f: FolkSpec) => (f.round?.length ?? 0) > 1;
/** Is there anything of this sort to be found out, by this way in? */
export function applies(p: Place, way: Way, k: Know, year: number): boolean {
  switch (k) {
    case 'rounds': return way.folk.some((f) => mover(f) || (f.has && f.go));
    case 'beat': return !!way.beat || way.folk.some((f) => f.k === 'cop');
    case 'doors': case 'back': return way.t !== 'street';
    case 'alarm': return p.fixes.some((f) => f.k === 'alarm') && way.mode !== 'open' && (alarmOf(way, year) !== 'none' || year >= 1920);
    case 'box': return !!boxOf(p, way);
    default: return true;
  }
}
const KIND_N: Record<string, [string, string]> = { clerk: ['a clerk', 'clerks'], guard: ['a guard', 'guards'], hand: ['one of the hands', 'hands'], cust: ['a customer', 'customers'], maid: ['a maid', 'maids'], guest: ['a guest', 'guests'], watch: ['a watchman', 'watchmen'], dog: ['a dog', 'dogs'], driver: ['a driver', 'drivers'] };
const roomSay = (p: Place, id: string) => p.rooms.find((r) => r.id === id)?.say ?? 'the place';

/** What is known, said as somebody would say it across a table. All of it is read off the building, so all of it is true. */
export function factOf(w: World, job: Job, s: Score, approach: string, k: Know): string {
  const way = wayOf(job, approach), { place: p, worth } = placeOf(w, job, s, approach), year = yearNow(w);
  const boss = P(w, s.real.boss), watch = P(w, s.real.watch);
  const folk = way.folk.filter((f) => f.k !== 'cop' && f.k !== 'car');
  switch (k) {
    case 'who': {
      if (!folk.length) return 'Nobody. It is shut up at seven and there is no watchman.';
      const by = new Map<string, FolkSpec[]>();
      for (const f of folk) { const key = f.n ?? f.k; by.set(key, [...(by.get(key) ?? []), f]); }
      const said: string[] = [];
      for (const [key, fs] of by) {
        const f = fs[0];
        const real = f.k === 'boss' ? boss : f.k === 'watch' ? watch : undefined;
        const base = f.n ?? (f.k === 'boss' ? 'the owner' : f.k === 'watch' ? 'the watchman' : undefined);
        const maybe = fs.every((q) => (q.p ?? 1) < 1) ? ', some nights' : '';
        const extra = `${real && isAlive(real) ? `, ${nm(real)}, ${age(w, real)}` : ''}${f.armed ? ', armed' : ''}${f.asleep ? ', asleep by then' : f.bought ? ', who is ours' : ''}${maybe}`;
        said.push(`${base ?? (fs.length > 1 ? `${num(fs.length)} ${KIND_N[key]?.[1] ?? key}` : KIND_N[key]?.[0] ?? key)}${extra}`);
      }
      return `${Cap(said.join('; '))}.`;
    }
    case 'rounds': {
      const f = way.folk.find((q) => q.has && q.go);
      if (f) return f.k === 'car' ? `${Cap(f.n ?? 'the car')} comes down from the left, at the same minute every time, and does not stop for anybody.` : `${Cap(f.n ?? 'he')} keeps to the north pavement, passes the alley a little after the middle of the block, and never crosses over.`;
      const g = way.folk.find(mover)!;
      const secs = g.round!.reduce((n, r) => n + r[1], 0) + g.round!.length * 25;
      const stops = g.round!.slice(1, -1).map((r) => roomSay(p, r[0])).filter((r, i, a) => a.indexOf(r) === i);
      const home = roomSay(p, g.round![0][0]);
      const sits = Math.max(1, Math.round(g.round![0][1] / 60));
      return `${Cap(g.n ?? (g.k === 'watch' ? 'the watchman' : 'he'))} sits in ${home} ${sits > 1 ? `about ${num(sits)} minutes` : 'about a minute'}, goes by ${list(stops)}, and comes back. All of it takes ${num(Math.round(secs / 60))} minutes.`;
    }
    case 'beat': return s.have.beat ? 'The patrolman has had an envelope. He will be on the other side of the ward.' : way.beat ? `The patrolman comes along by ${roomSay(p, way.beat[0])} every twenty minutes or so, trying the handles.` : 'There is a patrolman on the south pavement most days, going the other way.';
    case 'doors': {
      const shut = p.doors.filter((d) => d.lk !== 'wall' && d.lk !== 'safe' && (!d.hid || s.known.back)).map((d) => ({ d, l: way.set?.[d.id] ?? d.lock })).filter((x) => x.l > 0);
      const word = (l: number) => (l >= 3 ? 'very good' : l === 2 ? 'good' : 'poor');
      if (!shut.length) return 'Nothing between the street and the money is locked at that hour.';
      const bySort = [3, 2, 1].map((l) => ({ l, xs: shut.filter((x) => x.l === l).map((x) => x.d.say) })).filter((x) => x.xs.length);
      return `${bySort.map((b) => `${Cap(list(b.xs))} ${b.xs.length > 1 ? 'have' : 'has'} ${b.xs.length > 1 ? `${word(b.l)} locks` : `a ${word(b.l)} lock`}`).join('. ')}.`;
    }
    case 'alarm': {
      const kind = alarmOf(way, year), box = p.fixes.find((f) => f.k === 'alarm')!;
      if (kind === 'none') return 'There is none. It has been looked for twice.';
      const on = [...p.doors.filter((d) => d.wired).map((d) => d.say), ...p.fixes.filter((f) => f.wired).map((f) => f.say)];
      return `${kind === 'bell' ? 'A bell, on the outside wall.' : 'It makes no noise here. It rings at the precinct.'} It is on ${list(on)}. The box is in ${roomSay(p, box.r)}.`;
    }
    case 'box': {
      const b = boxOf(p, way)!;
      return `${Cap(b.say)} is ${b.lock >= 3 ? `a ${s.maker}, their best, and nobody has ever put a drill through one in under an hour` : b.lock === 2 ? `a ${s.maker}, ten years old. It can be done` : `an old ${s.maker}, and a boy could learn on it`}.`;
    }
    case 'goods': {
      const xs = goesFor(p, way), more = p.fixes.filter((f) => f.goods && f.extra && !xs.includes(f));
      const top = [...xs].sort((a, b) => b.goods!.each * b.goods!.u - a.goods!.each * a.goods!.u);
      const bulk = xs.reduce((n, f) => n + f.goods!.bulk * f.goods!.u, 0);
      return `About ${usd(Math.round(worth / 100) * 100 || worth)}, the most of it in ${top[0]?.say ?? 'one place'}.${more.length ? ` Nobody was told about ${list(more.map((f) => f.say))}, but ${more.length > 1 ? 'they are' : 'it is'} there.` : ''}${bulk > 55 ? ' It is a great deal to carry.' : ''}`;
    }
    case 'back': return BACK[way.t] ?? 'There is another way out.';
  }
}
const BACK: Record<string, string> = {
  loft: 'Up the stairs from the cutting room and over the roof, three buildings, to a fire ladder. The freight lift comes down in the alley.',
  shop: 'Through the back hall to the alley, and the alley is open at both ends.',
  bank: 'A passage behind the counter goes to the alley. And there is one course of brick between the vault and the shop next door.',
  plant: 'The loading shutter gives on the back lane, and nobody locks the lane.',
  depot: 'Through the workshop, past the pits, and out by a door the mechanics use to smoke.',
  freight: 'Across the apron and through the fence by the fire pond. It is a quarter of a mile in the open.',
  rail: 'Over the coupling, up the far bank and through the trees. There is a farm road behind them.',
  track: 'By the stores, down to the service road where they bring in the hay.',
  house: 'Through the baize door and the kitchen, across the garden, and over a wall with a pear tree on it.',
};

// ---------------------------------------------------------------- sending somebody to look

export interface LegDef {
  k: string; role?: Role; sk: SkillKey; days: [number, number]; base: number; cost?: number;
  /** How much he is noticed when it goes well. */
  seen: number;
  gives: Know[]; have?: string;
  label: Partial<Record<string, string>> & { any: string };
  what: string;
  /** What he says when he is back, and the fact goes after it. */
  ok: string[]; bad: string[];
  /** Not offered here. */
  not?: (p: Place, way: Way, s: Score, year: number) => boolean;
}
export const LEGS: LegDef[] = [
  { k: 'sit', role: 'eyes', sk: 'discretion', days: [2, 4], base: 0.68, seen: 6, gives: ['rounds', 'beat'], what: 'When they move, and when the patrolman comes by.',
    label: { any: 'Sit across the street', loft: 'Sit in the alley, three nights', plant: 'Watch the gate', depot: 'Watch the trucks come home', freight: 'Lie in the grass by the fence', rail: 'Walk the line at night', track: 'Watch the service gate', house: 'Walk a dog past the house', street: 'Walk the same way behind him' },
    ok: ['{M} {has|have} filled two pages of a penny notebook.', '{M} {sat|sat} there three nights with a flask and {has|have} it to the minute.', '{M} {has|have} it all on the back of a laundry ticket.'],
    bad: ['{M} {fell|fell} asleep, and {says|say} so.', 'It rained, and {m} saw a great deal of rain.', 'A woman on the second floor asked {m} what {he} wanted, twice.'] },
  { k: 'walk', role: 'talker', sk: 'presence', days: [1, 2], base: 0.7, seen: 7, gives: ['who', 'doors'], what: 'Who works there, and which locks are worth anything.',
    label: { any: 'Go in and look round', loft: 'Go up as a buyer', shop: 'Have a watch strap mended', bank: 'Open an account', plant: 'Ask about work', depot: 'Deliver lunch to the wrong door', freight: 'Ask after a lost parcel', rail: 'Ride up with a crate of hens', track: 'Lose two dollars at the right window', house: 'Come to read the gas meter' },
    ok: ['{M} {was|were} in there twenty minutes and nobody asked {him} to leave.', '{M} {got|got} as far as the back, and {was|were} given a cup of coffee.', '{M} {counted|counted} them twice.'],
    bad: ['{M} {got|got} as far as the first desk.', 'They were polite to {m}. They walked {him} to the door.', '{M} {talked|talked} to one old man about the war for an hour, and {saw|saw} nothing else.'], not: (_p, way) => way.t === 'street' },
  { k: 'paper', role: 'books', sk: 'acumen', days: [2, 5], base: 0.72, seen: 1, gives: ['back', 'doors'], what: 'The building department\'s copy: walls, doors and the other way out.',
    label: { any: 'Read the plans at City Hall', rail: 'Get a railway map from a clerk' },
    ok: ['{M} {signed|signed} the book as somebody else and {copied|copied} it on greaseproof paper.', 'It cost {m} an afternoon and a box of cigars.'],
    bad: ['The drawer is there and the plan is not. Somebody has it out.', 'The clerk wanted a letter from an architect.'], not: (_p, way) => way.t === 'street' },
  { k: 'wire', role: 'mechanic', sk: 'cunning', days: [2, 3], base: 0.66, seen: 5, gives: ['alarm'], what: 'What rings, where it rings, and where the box is.',
    label: { any: 'Follow the wire' },
    ok: ['{M} {went|went} up a telephone pole in a borrowed belt.', '{M} {followed|followed} it down two floors and across a coal cellar.'],
    bad: ['{M} {lost|lost} it behind a wall.', '{M} {followed|followed} it for two hours, and it belonged to a doorbell.'], not: (p, way, _s, year) => !applies(p, way, 'alarm', year) },
  { k: 'box', role: 'mechanic', sk: 'acumen', days: [2, 4], base: 0.7, seen: 3, gives: ['box'], what: 'Whose make it is, how old, and how long it will take.',
    label: { any: 'Find out about the safe' },
    ok: ['{M} {bought|bought} lunch for a man who used to sell them.', '{M} {looked|looked} at it through a doorway for as long as it takes to tie a shoe.'],
    bad: ['Nobody would tell {m} what was in there. They were very firm about it.', '{M} {saw|saw} a green curtain, and {was|were} told it was a window.'], not: (p, way) => !boxOf(p, way) },
  { k: 'inside', role: 'inside', sk: 'presence', days: [3, 6], base: 0.56, seen: 5, cost: 15, gives: ['goods', 'who'], what: 'What is really in it. With luck, a key.',
    label: { any: 'Buy somebody a drink', street: 'Buy a drink for the porter' },
    ok: ['{M} {has|have} a new friend, who talks when he drinks.', '{M} {found|found} a man they let go in the spring. He was glad to be asked.', '{M} {has|have} been to a christening. It is a long story.'],
    bad: ['{M} {bought|bought} a great many drinks for a man who does not work there.', '{M} {found|found} a man who worked there. He likes his job.'] },
  { k: 'beat', role: 'fixer', sk: 'presence', days: [1, 2], base: 0.66, seen: 2, cost: 25, gives: ['beat'], have: 'beat', what: 'He will be on the other side of the ward that night.',
    label: { any: 'An envelope for the patrolman' },
    ok: ['{M} {saw|saw} him by the fruit stand. He put it in his hat.', 'He has four children. He told {m} all their names.'],
    bad: ['He would not take it. He was very pleasant about it, and wrote something down.', 'There is a new man on the beat, and {m} did not like his boots.'], not: (_p, way) => !way.beat && !way.folk.some((f) => f.k === 'cop') },
  { k: 'car', role: 'wheelman', sk: 'cunning', days: [1, 3], base: 0.76, seen: 1, gives: [], have: 'car', what: 'It cannot be traced, it holds a little more, and it starts.',
    label: { any: 'A car that nobody will miss' },
    ok: ['{M} {has|have} one in a lock-up under the elevated. It belongs to a man who winters in Florida.', '{M} {has|have} a grey one with a doctor\'s badge on it, and two sets of plates.'],
    bad: ['{M} {brought|brought} back a yellow one.', 'The one {m} {found|found} has a hole in the floor and somebody\'s child\'s shoes in the back.'] },
  { k: 'route', role: 'wheelman', sk: 'acumen', days: [1, 2], base: 0.82, seen: 2, gives: [], have: 'route', what: 'The lights, the one-way streets, and where a police car waits.',
    label: { any: 'Drive the way home, with a watch' },
    ok: ['{M} {drove|drove} it four times. There is a bridge that goes up at two, and nobody had thought of it.', '{M} {has|have} it with the lights and without them.'],
    bad: ['They have the street up. {M} {will|will} have to find another.', '{M} {got|got} behind a hay cart, both times.'] },
];
export const LEG: Record<string, LegDef> = Object.fromEntries(LEGS.map((l) => [l.k, l]));

/** The men who could be asked to go and look, the player first. */
export function lookers(w: World, job: Job): Person[] {
  const you = youOf(w);
  const cands = crewCandidates(w, job, 'even').filter((c) => c.word !== 'no').map((c) => w.people[c.id]);
  const out = new Set((job.score?.legs ?? []).map((l) => l.by));
  return [you, ...cands].filter((p) => !out.has(p.id));
}
export function legOdds(l: LegDef, p: Person): number {
  const lv = l.role ? tradeLevel(p, l.role) : 0;
  return Math.round(Math.max(0.1, Math.min(0.96, l.base + [-0.05, 0.08, 0.16, 0.22][lv] + (skill(p, l.sk) - MID) * 0.02)) * 100) / 100;
}
/** He goes himself, and it takes him the evening; or he sends a man, and it takes the man some days. */
export const legHours = (w: World, by: number) => (by === w.player.charId ? 3 : 1);
export const legDone = (s: Score, p: Place, way: Way, l: LegDef, year: number) => (l.have ? !!s.have[l.have] : l.gives.filter((k) => applies(p, way, k, year)).every((k) => s.known[k] || way.known?.includes(k)));
/** The errands there are for this way in: what is still worth finding out. */
export function legsFor(w: World, job: Job, s: Score, approach: string): LegDef[] {
  const way = wayOf(job, approach), { place } = placeOf(w, job, s, approach), year = yearNow(w);
  return LEGS.filter((l) => !l.not?.(place, way, s, year) && (l.have || l.gives.some((k) => applies(place, way, k, year))));
}
export function sendLeg(c: Ctx, job: Job, k: string, by: number, approach: string): string {
  const { w } = c;
  const s = job.score, l = LEG[k], p = P(w, by), you = by === w.player.charId;
  if (!s || !l || !p || !isAlive(p) || isInside(w, p)) return 'He cannot do it.';
  if (s.legs.some((x) => x.k === k)) return 'Somebody is seeing to that already.';
  if (s.legs.some((x) => x.by === by)) return you ? 'You are seeing to something else already.' : `${p.first} is seeing to something else already.`;
  if (!lookers(w, job).some((x) => x.id === by)) return `${p.first} will not do it.`;
  const h = legHours(w, by), cost = l.cost ? dear(w, l.cost) : 0;
  if ((w.player.ap ?? 0) < h) return h > 1 ? 'It would take you three hours, and you do not have them today.' : 'It takes an hour to arrange, and you do not have one left today.';
  const me = youOf(w);
  if (cost > me.wealth) return `It costs ${usd(cost)}, and you do not have it.`;
  w.player.ap = Math.max(0, (w.player.ap ?? 0) - h);
  if (cost) { me.wealth -= cost; (w.ledger ??= []).push({ day: w.day, line: `expenses on a job: ${(l.label[wayOf(job, approach).t] ?? l.label.any).toLowerCase()}`, amount: -cost }); }
  s.legs.push({ k, by, due: w.day + (you ? 1 : c.rng.int(l.days[0], l.days[1])) });
  return '';
}

/** Somebody is back. What he found is put down in the file; what he looked like doing it is noticed or not. */
export function legBack(c: Ctx, job: Job, leg: Leg): { say: string; ok: boolean } {
  const { w, rng } = c;
  const s = job.score!, l = LEG[leg.k], p = P(w, leg.by), you = leg.by === w.player.charId;
  const approach = s.plan?.approach ?? waysIn(job)[0].key, way = wayOf(job, approach), { place } = placeOf(w, job, s, approach), year = yearOf(w.day);
  s.legs = s.legs.filter((x) => x !== leg);
  if (!p || !isAlive(p) || isInside(w, p)) { const say = `${p?.first ?? 'He'} never came back with it.`; s.notes.push({ day: w.day, s: say, k: 'bad' }); return { say, ok: false }; }
  const odds = legOdds(l, p), roll = rng.next(), ok = roll < odds;
  let say = about(rng.pick(ok ? l.ok : l.bad), p, you);
  if (ok) {
    if (l.have) s.have[l.have] = 1;
    const told: string[] = [];
    for (const k of l.gives) if (applies(place, way, k, year) && !(l.have && k === 'beat')) { if (!s.known[k] && !way.known?.includes(k)) told.push(k); s.known[k] = 1; }
    if (told.length) say += ` ${told.map((k) => factOf(w, job, s, approach, k as Know)).join(' ')}`;
    // a very good evening's work brings back more than was asked for
    if (l.k === 'inside' && roll < odds * 0.36 && !s.have.combo && !s.have.key) {
      if (boxOf(place, way) && rng.chance(0.5)) { s.have.combo = 1; say += about(' And {he} {has|have} the numbers of the safe, on the inside of a matchbook.', p, you); }
      else if (way.t !== 'street' && way.mode !== 'open') { s.have.key = 1; say += about(' And {he} {has|have} a key. It has been in a bar of soap, and to a man on Cable Street.', p, you); }
    }
  }
  const seen = ok ? l.seen : l.seen * 2 + 6;
  const care = 1 - (skill(p, 'discretion') - MID) * 0.05;
  const was = s.wary;
  s.wary = Math.max(0, Math.min(100, Math.round(s.wary + seen * Math.max(0.3, care))));
  if (was < 35 && s.wary >= 35) say += ' They have begun to look twice at strangers there.';
  else if (was < 60 && s.wary >= 60) say += ' Somebody there has telephoned the precinct about a man in a car.';
  s.notes.push({ day: w.day, s: say, k: ok ? 'good' : 'bad' });
  if (s.notes.length > 14) s.notes.splice(0, s.notes.length - 14);
  return { say, ok };
}
export const waryWord = (n: number) => (n >= 60 ? 'They have rung the precinct about strangers. The police will be quicker.' : n >= 35 ? 'They have begun to look twice at strangers.' : n >= 15 ? 'One or two of them have noticed a car.' : 'Nobody has noticed anything.');

// ---------------------------------------------------------------- the bag

export interface BagDef { k: string; n: string; what: string; cost: number; from?: number; role?: Role; when?: (p: Place, way: Way, s: Score, year: number) => boolean }
export const BAG_ROOM = 3;
export const BAG: BagDef[] = [
  { k: 'masks', n: 'Stockings to go over the face', what: 'Nobody can swear to a man with no nose.', cost: 1 },
  { k: 'drill', n: 'A drill and six bits', what: 'For the safe. Slow, loud, and it always gets there.', cost: 45, when: (p, way) => !!boxOf(p, way) || p.fixes.some((f) => f.k === 'safe') },
  { k: 'soup', n: 'Soup, in a cough medicine bottle', what: 'For the safe. Three minutes, one bang. Nobody will sit next to him in the car.', cost: 70, role: 'mechanic', when: (p, way) => !!boxOf(p, way) },
  { k: 'cutters', n: 'Bolt cutters', what: 'For a chain, a gate or a grille.', cost: 6, when: (p, way) => way.t === 'street' || p.doors.some((d) => d.k === 'grille' && (way.set?.[d.id] ?? d.lock) > 0) },
  { k: 'uniforms', n: 'Coveralls, with a name on the pocket', what: 'Everybody believes a man with a name on his pocket.', cost: 24 },
  { k: 'meat', n: 'Two pounds of chuck', what: 'For the dog.', cost: 1, when: (_p, way, s) => way.folk.some((f) => f.k === 'dog') && !!s.known.who },
  { k: 'radio', n: 'A radio that gets the police band', what: 'You will hear them being sent for.', cost: 60, from: 1934 },
  { k: 'doctor', n: 'A doctor, sitting up', what: 'He is a vet. He does not ask, and he is sober on the night. If anybody is hit, he will do better for it.', cost: 40 },
];
export const bagFor = (w: World, job: Job, s: Score, approach: string): BagDef[] => { const way = wayOf(job, approach), { place } = placeOf(w, job, s, approach), y = yearNow(w); return BAG.filter((b) => (!b.from || y >= b.from) && (!b.when || b.when(place, way, s, y))); };

// ---------------------------------------------------------------- the plan nobody has touched

/** The best way in, the men who would come, and a stocking each: what is on the table before anybody has changed it. */
export function plainPlan(w: World, job: Job, best: string): Plan {
  const you = youOf(w), way = wayOf(job, best);
  const max = maxCrew(job);
  const cands = crewCandidates(w, job, 'even').filter((c) => c.word === 'yes');
  const crew: Person[] = [];
  const posts = way.posts.slice(1);
  // the man for each post, in the order the posts matter
  for (const post of posts) {
    if (crew.length >= max) break;
    const left = cands.map((c) => w.people[c.id]).filter((p) => !crew.includes(p));
    if (!left.length) break;
    crew.push(left.reduce((a, b) => (fitFor(b, post) > fitFor(a, post) ? b : a)));
  }
  const s = scoreOf(w, job);
  const bag = ['masks', ...(boxOf(placeOf(w, job, s, best).place, way) && ![you, ...crew].some((p) => (levelsOf(p).mechanic ?? 0) >= 2) ? ['drill'] : [])];
  return { approach: best, crew: crew.map((p) => p.id), posts: postsFor(way, you, crew), bag, cut: 'even' };
}
export const maxCrew = (job: Job) => JOB[job.def].crew[1];
export const minCrew = (job: Job) => JOB[job.def].crew[0];

/** How long the best man for it thinks the box will take him, and his chance: for the file, before anybody has gone near it. */
export function boxGuess(e: Env, id: string) {
  const m = e.n.men.filter((x) => x.post === 'locks')[0] ?? e.n.men[0];
  return m ? howOpen(e, m, id) : [];
}
