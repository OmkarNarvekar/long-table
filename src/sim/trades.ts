// What a man can do, and how he came to be able to. Jobs ask for nine trades by name. A man holds up to five of them, at
// one of three levels, and gets them the way anybody gets a trade: by doing the work, by minding a place that runs on it, by
// being shown, by paying to be taught, in the army or in prison. Each step up adds a point to the attribute behind it.
//
// The practice lives on the man (`Person.trades`). A man nobody has looked at yet has none written down: what he would have is
// worked out from his history, always the same way, and is written down the day he joins an outfit or first practises.
import type { Person, SkillKey, World } from './types';
import { yearOf } from './calendar';
import { ROLE_LABEL, type JobDef, type Role } from './data/jobs';
import { LEVELS, TRADE, TRADE_KEYS, TRADE_SLOTS } from './data/trades';
import { chron, ensureIndex, has, isAlive, isInside, P, skill, type Ctx } from './world';
import { first, He, nm } from './text';
import { RACKETS } from './data/rackets';

/** How he takes to a trade: his attributes, and the traits that help. 11 and up is a natural. */
export function aptitude(p: Person, r: Role): number {
  const d = TRADE[r];
  let s = 0;
  for (const k in d.leans) s += skill(p, k as SkillKey) * d.leans[k as SkillKey]!;
  for (const t of p.traits) s += d.traits[t] ?? 0;
  if (r === 'gun') s += Math.min(4, p.kills);
  return s;
}
export const levelAt = (xp: number): number => (xp >= LEVELS[3].at ? 3 : xp >= LEVELS[2].at ? 2 : xp >= LEVELS[1].at ? 1 : 0);

type Trades = Partial<Record<Role, number>>;

/** What a man's life so far has taught him: the best two or three of what he takes to and what he has worked at. */
export function historyOf(p: Person): Trades {
  const out: Trades = {};
  const ranked = TRADE_KEYS.map((r) => [r, aptitude(p, r) + (TRADE[r].jobs.includes(p.role) ? 3 : 0)] as const).sort((a, b) => b[1] - a[1]);
  for (const [r, s] of ranked.slice(0, TRADE_SLOTS)) if (s >= 12) out[r] = Math.min(p.rank === 'associate' || p.rank === 'none' ? 14 : LEVELS[3].at - 4, Math.round(6 + (s - 12) * 5));
  // everybody in the life has been useful for something, or he would not be in it
  const [r0] = ranked[0];
  if (!out[r0]) out[r0] = p.outfitId !== null && p.rank !== 'none' && p.rank !== 'associate' ? 6 : 3;
  return out;
}

// worked out for the asking, and kept for as long as nothing it is worked out from has changed
const guessed = new WeakMap<Person, { sig: string; t: Trades }>();
export function tradesOf(p: Person): Trades {
  if (p.trades) return p.trades;
  const s = p.skills;
  const sig = `${s.nerve},${s.cunning},${s.acumen},${s.presence},${s.discretion}|${p.kills}|${p.role}|${p.rank}|${p.traits.join()}`;
  let e = guessed.get(p);
  if (!e || e.sig !== sig) guessed.set(p, (e = { sig, t: historyOf(p) }));
  return e.t;
}
/** Write his trades down, so that from here on they are what he has practised and nothing else. */
export function settle(p: Person): Trades { return (p.trades ??= { ...tradesOf(p) }); }

export const tradeLevel = (p: Person, r: Role): number => levelAt(tradesOf(p)[r] ?? 0);

/** The trades he can fill on a job, best first. */
const ranked = new WeakMap<Trades, { sum: number; list: Role[] }>();
export function specialities(p: Person, n = 2): Role[] {
  const t = tradesOf(p);
  let sum = 0;
  for (const r in t) sum = Math.imul(sum, 31) + t[r as Role]! * (r.length + r.charCodeAt(0)) | 0;
  let e = ranked.get(t);
  if (!e || e.sum !== sum) ranked.set(t, (e = { sum, list: (Object.keys(t) as Role[]).filter((r) => levelAt(t[r]!) >= 1).sort((a, b) => t[b]! - t[a]!) }));
  return e.list.slice(0, n);
}

/** Can he take up this trade at all? A man carries five; a sixth only finds room if one of them never came to anything. */
export function hasRoom(p: Person, r: Role): boolean {
  const t = tradesOf(p);
  const ks = Object.keys(t) as Role[];
  return t[r] !== undefined || ks.length < TRADE_SLOTS || ks.some((k) => t[k]! < LEVELS[1].at);
}

/** Is he one of the player's people, whose progress the player would hear about? */
const watched = (w: World, p: Person) => p.id === w.player.charId || p.houseId === w.player.houseId || p.capo === w.player.charId || p.pledge?.to === w.player.charId || (w.player.guys ?? []).includes(p.id);

/** Practice. `why` is how he came by it, kept for his page. Returns a line when he has stepped up, for the story of the day. */
export function practise(c: Ctx, p: Person, r: Role, pts: number, why: string): string | undefined {
  const { w } = c;
  if (pts <= 0 || !hasRoom(p, r)) return undefined;
  const t = settle(p);
  if (t[r] === undefined && Object.keys(t).length >= TRADE_SLOTS) {
    const weakest = (Object.keys(t) as Role[]).sort((a, b) => t[a]! - t[b]!)[0];
    delete t[weakest];
    if (p.got) delete p.got[`t:${weakest}`];
  }
  const was = levelAt(t[r] ?? 0);
  // quick hands get more out of the same night, slow ones less
  const quick = pts >= 2 ? (aptitude(p, r) >= 11 ? 1 : 0) - (has(p, 'slow') ? 1 : 0) : 0;
  t[r] = Math.min(90, (t[r] ?? 0) + pts + quick);
  const got = (p.got ??= {});
  if (!got[`t:${r}`]) got[`t:${r}`] = { d: w.day, w: why };
  const now = levelAt(t[r]!);
  if (now <= was) return undefined;
  got[`t:${r}`] = { d: w.day, w: why };
  const k = TRADE[r].skill;
  for (let i = was; i < now; i++) if (p.skills[k] < 18) p.skills[k]++;
  if (!watched(w, p)) return undefined;
  const you = p.id === w.player.charId;
  const name = TRADE[r].name.toLowerCase();
  return now === 1 ? `${you ? 'You can' : `${first(p)} can`} do ${name} now, and be counted on for it.`
    : now === 2 ? `${you ? 'You are' : `${first(p)} is`} good at ${name} now. Men have started asking for ${you ? 'you' : p.sex === 'm' ? 'him' : 'her'}.`
      : `There is nobody in the city better at ${name} than ${you ? 'you are' : first(p)}, or nobody who will say so.`;
}
/** Practice that nothing else is going to tell the player about: a line in the chronicle when it comes to something. */
export function practiseQuietly(c: Ctx, p: Person, r: Role, pts: number, why: string) {
  const line = practise(c, p, r, pts, why);
  if (line) chron(c.w, { kind: 'action', text: line, people: [p.id], houses: [p.houseId], weight: 1, public: false });
}

// ---------------------------------------------------------------- who does what on a job

export interface Part { role: Role; who?: Person; level: number }
/** Who fills each place on a job: the best man for it. A place nobody can fill goes to whoever is standing idle and would take
 *  to it, and he learns it the hard way (level 0: he is no help yet, but he will be). */
export function partsOf(need: Role[], leader: Person, crew: Person[]): Part[] {
  const all = [leader, ...crew];
  const load = new Map<number, number>();
  const parts: Part[] = need.map((role) => {
    let who: Person | undefined, best = 0, bx = 0;
    for (const x of all) { const xp = tradesOf(x)[role] ?? 0, l = levelAt(xp); if (l > best || (l === best && l > 0 && xp > bx)) { who = x; best = l; bx = xp; } }
    if (who) load.set(who.id, (load.get(who.id) ?? 0) + 1);
    return { role, who, level: best };
  });
  for (const part of parts) {
    if (part.who) continue;
    let pick: Person | undefined, ps = -Infinity;
    for (const x of all) {
      if (!hasRoom(x, part.role)) continue;
      const s = aptitude(x, part.role) + (tradesOf(x)[part.role] ?? 0) * 2 - (load.get(x.id) ?? 0) * 12;
      if (s > ps) { ps = s; pick = x; }
    }
    if (pick) { part.who = pick; load.set(pick.id, (load.get(pick.id) ?? 0) + 1); }
  }
  return parts;
}

/** After a job: everybody practised what he did there. A hard one teaches more, a lost one less, and working beside a master
 *  is worth a little extra. A man who had no place of his own picks up the nearest thing to what he already does. */
export function learnFromJob(c: Ctx, def: JobDef, need: Role[], leader: Person, crew: Person[], came: boolean, what: string): string[] {
  const parts = partsOf(need, leader, crew);
  const pts = (came ? 2 : 1) + (def.danger >= 0.15 ? 1 : 0);
  const why = `on ${what}, ${yearOf(c.w.day)}`;
  const lines: string[] = [];
  const busy = new Set<number>();
  for (const part of parts) {
    if (!part.who) continue;
    busy.add(part.who.id);
    const l = practise(c, part.who, part.role, pts, why);
    if (l) lines.push(l);
  }
  for (const x of [leader, ...crew]) {
    if (busy.has(x.id)) continue;
    const near = need.slice().sort((a, b) => (tradesOf(x)[b] ?? 0) - (tradesOf(x)[a] ?? 0) || aptitude(x, b) - aptitude(x, a)).find((r) => hasRoom(x, r));
    if (!near) continue;
    const shown = parts.some((q) => q.role === near && q.level >= 2 && q.who !== x);
    const l = practise(c, x, near, shown ? 2 : 1, why);
    if (l) lines.push(l);
  }
  return lines;
}

// ---------------------------------------------------------------- paying to be taught

export const MAX_LESSON_DAYS = 75;
export function schoolCost(w: World, r: Role): number { return Math.round((TRADE[r].school.cost * (1 + Math.max(0, yearOf(w.day) - 1945) / 60)) / 5) * 5; }
/** Why he cannot be sent to learn it, if he cannot. A school makes a beginner; only the work makes a good man. */
export function schoolBar(w: World, p: Person, r: Role): string | undefined {
  const you = p.id === w.player.charId;
  if (p.course) return `${you ? 'You are' : `${He(p)} is`} already learning ${TRADE[p.course.role].name.toLowerCase()}. One thing at a time.`;
  if (isInside(w, p)) return 'There are lessons inside, but not this one.';
  if (tradeLevel(p, r) >= 1) return `${you ? 'You know' : `${He(p)} knows`} what a teacher can show. The rest comes from doing the work.`;
  if (!hasRoom(p, r)) return `A man can carry five trades, and ${you ? 'you have' : `${first(p)} has`} five.`;
  return undefined;
}
export function startCourse(w: World, p: Person, r: Role) { p.course = { role: r, until: w.day + MAX_LESSON_DAYS }; }

/** The player's own trades, from the Work screen: pay to learn one, or let one go to make room. */
export function cmdTrade(c: Ctx, op: 'learn' | 'drop', r: Role): string {
  const { w } = c;
  const pl = w.people[w.player.charId];
  if (!pl || !isAlive(pl) || !TRADE[r]) return 'Not possible.';
  if (op === 'drop') {
    if (tradesOf(pl)[r] === undefined) return 'You have nothing of that to let go.';
    const t = settle(pl);
    if (Object.keys(t).length < 2) return 'It is the only thing you know how to do.';
    delete t[r];
    if (pl.got) delete pl.got[`t:${r}`];
    return `You let it be known that you don't do ${TRADE[r].name.toLowerCase()} any more. Your hands will forget it before your friends do.`;
  }
  const bar = schoolBar(w, pl, r);
  if (bar) return bar;
  const cost = schoolCost(w, r);
  if (pl.wealth < cost) return `It costs $${cost.toLocaleString()} and you do not have it.`;
  if ((w.player.ap ?? 0) < 2) return 'It takes two hours to arrange, and you do not have them today.';
  w.player.ap = (w.player.ap ?? 0) - 2;
  pl.wealth -= cost;
  (w.ledger ??= []).push({ day: w.day, line: `lessons: ${TRADE[r].name.toLowerCase()}`, amount: -cost });
  startCourse(w, pl, r);
  return `${TRADE[r].school.label}. It is paid for, and it will take a couple of months of evenings.`;
}

// ---------------------------------------------------------------- the months go by

/** Monthly: courses end. Quarterly: men in the life who have nothing written down get it written down; the man who minds a place
 *  learns what the place runs on; the men inside learn what there is to learn there. */
export function tradesMonthly(c: Ctx, month: number) {
  const { w } = c;
  const idx = ensureIndex(w);
  const quarter = month % 3 === 1;
  for (const id of idx.alive) {
    const p = w.people[id];
    if (p.course && p.course.until <= w.day) {
      const r = p.course.role;
      p.course = undefined;
      const line = practise(c, p, r, Math.max(2, LEVELS[1].at + 1 - (tradesOf(p)[r] ?? 0)), `${TRADE[r].school.label.charAt(0).toLowerCase()}${TRADE[r].school.label.slice(1)}, ${yearOf(w.day)}`);
      const you = p.id === w.player.charId;
      if (line || you) chron(w, { kind: 'action', text: you ? `${TRADE[r].school.done} ${line ?? ''}`.trim() : `The lessons are over. ${line}`, people: [p.id], houses: [p.houseId], weight: 2, public: false });
    }
    if (p.outfitId === null || p.rank === 'none') continue;
    if (!p.trades) settle(p);
    if (quarter && p.inside && !p.inside.pretrial && (w.day - p.inside.since) > 120) {
      const r = (['mechanic', 'muscle', 'inside'] as Role[]).sort((a, b) => aptitude(p, b) - aptitude(p, a))[0];
      practiseQuietly(c, p, r, 1, `in prison, ${yearOf(w.day)}`);
    }
  }
  if (!quarter) return;
  for (const v of w.venues) {
    if (v.manager === undefined || !v.racket || (v.closedUntil ?? 0) > w.day) continue;
    const m = P(w, v.manager);
    if (!m || !isAlive(m) || isInside(w, m)) continue;
    const can = TRADE_KEYS.filter((r) => RACKETS[v.racket!].minds?.includes(r) && hasRoom(m, r));
    if (!can.length) continue;
    const r = can.sort((a, b) => (tradesOf(m)[b] ?? 0) - (tradesOf(m)[a] ?? 0) || aptitude(m, b) - aptitude(m, a))[0];
    practiseQuietly(c, m, r, 1, `minding ${v.name}, ${yearOf(w.day)}`);
  }
}

/** A son at sixteen: what the house does, he has been watching since he could stand. */
export function fathersTrade(c: Ctx, p: Person) {
  const from = [P(c.w, p.father), P(c.w, p.mentor)].filter((x): x is Person => !!x).map((x) => ({ x, r: specialities(x, 1)[0] })).filter((x) => x.r);
  if (!from.length) return;
  const { x, r } = from.sort((a, b) => tradeLevel(b.x, b.r) - tradeLevel(a.x, a.r))[0];
  p.trades = undefined;
  settle(p);
  practiseQuietly(c, p, r, p.upbringing === 'trade' ? 8 : tradeLevel(x, r) >= 2 ? 6 : 3, `at ${nm(x)}'s elbow, as a boy`);
}

/** 'a driver', 'muscle', 'an insider'. */
export const aRole = (r: Role) => (r === 'muscle' ? 'muscle' : `${/^[aeiou]/.test(ROLE_LABEL[r]) ? 'an' : 'a'} ${ROLE_LABEL[r]}`);
