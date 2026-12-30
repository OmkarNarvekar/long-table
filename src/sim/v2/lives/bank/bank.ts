// The banker. The money isn't his. Some of it belongs to people in this street, and most of it is in ovens and boats and roofs, and all of it
// could be asked for on the same morning. On a Tuesday three people sit down in front of him, and there's enough for about two.
import { addHeat } from '../../../law';
import { nm } from '../../../text';
import { age, remember } from '../../../world';
import { somebody } from '../../../somebody';
import { acts, boss, era, free, isAlive, lim, me, offers, orgs, orgOf, P, pay, raise, skill, yearOf, $, type Ctx, type Person, type World, type Z } from '../../kit';
import { director } from '../../../director';
import type { Offer } from '../../../directors/caller';
import { anyOf, Life, living, pickBy, say } from '../kit';
import { PURPOSES } from './data/purposes';
import { SHOWS, TOPICS } from './data/topics';
import { alone, answer, openRun, runView, why } from './run';
import type { AskV2, BankV2, LoanV2, MorningV2, Truth } from './types';

const RATE = { little: 0.012, usual: 0.026, plenty: 0.045 } as const;
/** How the times are: under 1, people can't pay. */
export const times = (w: World) => { const y = yearOf(w.day); return y >= 1930 && y <= 1933 ? 0.55 : y > 1933 && y < 1940 ? 0.85 : y >= 1974 && y <= 1976 ? 0.8 : y >= 2008 && y <= 2010 ? 0.65 : 1; };
export const owedTo = (b: BankV2) => b.rest + b.savers.reduce((a, s) => a + s.sum, 0);
export const lentOut = (b: BankV2) => b.loans.filter((l) => !l.end).reduce((a, l) => a + l.left, 0);
export const safe = (b: BankV2) => (owedTo(b) ? b.vault / owedTo(b) : 1);
/** What he can lend on one Tuesday without anybody noticing the echo. */
export const room = (w: World, b: BankV2) => Math.max(0, Math.round((b.vault - owedTo(b) * 0.2) / 10) * 10);
const alreadyIn = (b: BankV2) => [b.who, ...b.loans.filter((l) => !l.end).map((l) => l.id), ...b.asks.map((a) => a.id)];

class Bank extends Life<'bank'> {
  readonly key = 'bank'; readonly label = 'The Bank'; readonly path = 'bank'; readonly role = 'banker';
  readonly day = 'You\'ve got two windows, a safe out of a ship, and everybody else\'s money. It\'s all on the page called The Bank.';
  readonly rungs = [
    { at: 0, label: 'Two windows and a safe', line: 'The safe came out of a ship. People come in to look at it, and then they ask you what your real job is.' }, { at: 24, label: 'The bank on the corner', line: 'People say "the bank" and mean yours.' },
    { at: 48, label: 'The one that knows them', line: 'You\'ve lent to the fathers of the people who come in now. They sit in the same chair.' }, { at: 72, label: 'The bank that didn\'t close', line: 'There\'s nobody in this part of the city who hasn\'t had something out of your safe, and very nearly all of it came back.' },
  ] as const;
  readonly starts = { age: 27, wealth: 260, skills: { acumen: 11, discretion: 10, presence: 9 } };
  fresh(w: World): BankV2 { const n = (x: number) => era(w, x); return { since: w.day, who: w.player.charId, name: 8, had: {}, log: [], bank: `${w.hoods[me(w).hood]?.name ?? 'Harrow'} Savings`, vault: n(3400), savers: [], rest: n(6200), loans: [], asks: [], turned: [], pays: 'usual', nerves: 12, n: 0, helped: 0, lost: 0 }; }
  open(c: Ctx, b: BankV2) { for (let i = 0; i < 7; i++) saver(c, b); for (const [t, k] of [['sound', 0.6], ['brave', 0.8], ['thin', 0.7]] as [Truth, number][]) { const a = ask(c, b, t); if (a) { b.asks = b.asks.filter((x) => x !== a); lend(c, b, a, undefined, true); b.loans[b.loans.length - 1].left *= k; } } b.log = []; for (let i = 0; i < 3; i++) ask(c, b); }
  busy(b: BankV2) { return !!b.morning || !!b.run; }
  income(w: World, _b: BankV2) { return era(w, 28 + this.rung(w) * 16); }
  people(b: BankV2) { return [b.who, ...b.savers.map((s) => s.id), ...b.loans.filter((l) => !l.end || l.good).flatMap((l) => [l.id, l.with]), ...b.asks.map((a) => a.id), ...b.turned.slice(-12).map((x) => x.id), ...(b.run?.line.map((x) => x.id) ?? []), b.suitcase?.boss]; }
  alone(c: Ctx, b: BankV2) { if (b.morning) b.morning = undefined; if (b.run) alone(c, b); }
  heir(_c: Ctx, b: BankV2) { b.nerves = lim(b.nerves + 14); }
  press(c: Ctx, b: BankV2, arg: unknown) { return b.run ? answer(c, b, arg) : morningPress(c, b, arg); }
  now(z: Z, b: BankV2) { return b.run ? runView(z.w, b) : b.morning ? morningView(z.w, b) : null; }

  month(c: Ctx, b: BankV2) {
    const { w, rng } = c, t = times(w);
    b.asks = b.asks.filter((a) => a.until > w.day && free(w, P(w, a.id))); b.savers = b.savers.filter((s) => isAlive(P(w, s.id)) || (b.rest += s.sum, false));
    for (const l of b.loans) if (!l.end) collect(c, b, l, t);
    // who comes in with it, and who comes to take it out
    const pull = (b.name - 30) * 0.00016 + { little: -0.006, usual: 0.003, plenty: 0.014 }[b.pays] - Math.max(0, b.nerves - 40) * 0.0005 + (t - 1) * 0.02, moved = Math.min(owedTo(b) * lim(pull + (rng.next() - 0.5) * 0.012, -0.06, 0.05), era(w, 900)), top = era(w, 9000 + b.name * 900), took = moved > 0 ? moved * lim(1.15 - owedTo(b) / top, 0, 1) : moved;
    b.rest = Math.max(0, b.rest + took); b.vault += took; b.vault -= owedTo(b) * RATE[b.pays] / 12 + era(w, 14 + this.rung(w) * 8);
    // it can only pay him if there's something to pay him with
    const wage = Math.min(this.income(w, b), Math.max(0, b.vault - owedTo(b) * 0.06)); b.vault -= wage; pay(w, wage, 'the bank');
    const thin = safe(b), up = (thin < 0.12 ? 9 : thin < 0.2 ? 3 : thin > 0.4 ? -4 : -2) + (t < 1 ? 5 : 0); b.nerves = lim(b.nerves + up + (b.suitcase ? 0.6 : 0)); this.talk(w, thin > 0.18 ? 0.12 : -0.5);
    if (b.savers.length < 12 && rng.chance(0.2)) saver(c, b); while (b.asks.length < 3) if (!ask(c, b)) break; if (b.asks.length < 5 && rng.chance(0.35)) ask(c, b);
    if (w.player.auto) { if (b.vault > owedTo(b) * 0.3) { const a = b.asks.find((x) => x.truth !== 'bent' && x.sum < room(w, b)); if (a) { b.asks = b.asks.filter((x) => x !== a); lend(c, b, a); } } b.nerves = Math.min(b.nerves, 60); if (b.vault < 0) b.vault = 0; return; }
    if (b.vault < 0) { b.vault = 0; b.nerves = 100; }
    // when they've begun to worry they come, and nobody asks him if it's a good day for it
    const y = yearOf(w.day), bad = y >= 1930 && y <= 1933; if (director.full(w)) return;
    if ((bad && !b.had.run30 && rng.chance(0.09)) || (b.nerves > 72 && this.since(w, 'run') > 500 && rng.chance(0.3 + (b.nerves - 72) / 60))) { if (bad) this.mark(w, 'run30'); this.mark(w, 'run'); raise(c, 'v2_l_run', { cause: why(w) }); }
  }
  protected readonly gap = 75;
  protected calls(c: Ctx, b: BankV2): Offer[] {
    const { w, rng } = c, out: Offer[] = [], once = (k: string) => () => { b.had[k] = 1; };
    // the third month that somebody misses is the only one that they come in about
    out.push(...anyOf(b.loans.filter((l) => !l.end && l.late === 3 && free(w, P(w, l.id))), (l) => ({ kind: 'v2_l_late', with: { n: l.n }, weight: 4, matters: 0.9 })));
    if (rng.chance(0.6)) out.push(...anyOf(b.loans.filter((l) => l.good && l.ended === undefined && !b.had[`good:${l.n}`] && living(w, l.id)), (l) => ({ kind: 'v2_l_cake', with: { n: l.n }, weight: 2, taken: once(`good:${l.n}`) })));
    if (rng.chance(0.11)) out.push(...anyOf(b.turned.filter((x) => w.day - x.d > 900 && living(w, x.id) && !b.had[`turned:${x.id}`]), (x) => ({ kind: 'v2_l_turned', with: { who: x.id }, taken: once(`turned:${x.id}`) })));
    if (!b.suitcase && b.name > 18 && this.since(w, 'case') > 2400 && rng.chance(0.055)) { const o = orgs(w, 1, 2).filter((q) => free(w, boss(w, q)) && boss(w, q)!.houseId !== me(w).houseId).sort((a, q) => Number(orgOf(w, q).hood === me(w).hood) - Number(orgOf(w, a).hood === me(w).hood))[0]; if (o) out.push({ kind: 'v2_l_case', with: { who: o.boss! }, matters: 0.7, taken: () => this.mark(w, 'case') }); }
    if (b.suitcase && this.since(w, 'eyes') > 1100 && rng.chance(0.055)) out.push({ kind: 'v2_l_eyes', matters: 0.8, taken: () => this.mark(w, 'eyes') });
    return out;
  }

  page(z: Z, b: BankV2) {
    const { w } = z, owed = owedTo(b), up = b.loans.filter((l) => !l.end);
    return {
      acts: offers(z, 0, 'bk.sit', 'bk.walk', 'bk.open', 'bk.pays', 'bk.mine'), bank: b.bank, vault: Math.round(b.vault), owed: Math.round(owed), lent: Math.round(lentOut(b)), safe: Math.round(safe(b) * 100), nerves: Math.round(b.nerves), room: room(w, b), wage: Math.round(this.income(w, b)), pays: b.pays, helped: b.helped, lost: Math.round(b.lost),
      waiting: b.asks.map((a) => ({ id: a.id, label: PURPOSES[a.key].label, sum: a.sum })), savers: [...b.savers].sort((a, q) => q.sum - a.sum).slice(0, 8).map((s) => ({ id: s.id, sum: Math.round(s.sum) })),
      loans: up.sort((a, q) => q.late - a.late || q.left - a.left).slice(0, 24).map((l) => ({ k: l.n, id: l.id, label: PURPOSES[l.key].label, left: Math.round(l.left), sum: Math.round(l.sum), pays: Math.round(l.pays), late: l.late, with: l.with })),
      past: b.loans.filter((l) => l.end).slice(-8).reverse().map((l) => ({ k: l.n, id: l.id, t: say(P(w, l.id)!, l.end === 'gone' ? PURPOSES[l.key].gone : l.end === 'let' ? PURPOSES[l.key].sinks : l.good ? PURPOSES[l.key].thrives : `{He} paid back all of it. It took {him} ${Math.max(1, Math.round((l.ended! - l.since) / 365))} years, and {he} never mentioned it again.`, { thing: PURPOSES[l.key].label }), bad: l.end === 'gone' })),
      turned: b.turned.filter((x) => isAlive(P(w, x.id))).slice(-6).reverse().map((x) => ({ id: x.id, y: yearOf(x.d), label: PURPOSES[x.key].label })), family: b.suitcase ? { boss: b.suitcase.boss, sum: Math.round(b.suitcase.sum) } : undefined,
    };
  }
}
export const BANK = new Bank();

// ---------------------------------------------------------------- whose money it is, and who wants it

export function saver(c: Ctx, b: BankV2, sum = era(c.w, c.rng.int(70, 420))) { const p = somebody(c, { age: [20, 90] }, { not: [...b.savers.map((s) => s.id), b.who] }); if (!p) return; b.savers.push({ id: p.id, sum, since: c.w.day }); b.vault += sum; return p; }
export function ask(c: Ctx, b: BankV2, truth?: Truth): AskV2 | undefined {
  const { w, rng } = c, y = yearOf(w.day), key = rng.pick(Object.keys(PURPOSES).filter((k) => PURPOSES[k].years[0] <= y && PURPOSES[k].years[1] >= y && !b.asks.some((a) => a.key === k))), d = PURPOSES[key];
  const p = somebody(c, { age: d.ages, also: (q) => q.role !== 'student' }, { not: alreadyIn(b) }); if (!p) return;
  const t = truth ?? rng.weighted(['sound', 'brave', 'thin', 'bent'] as Truth[], (k) => ({ sound: 4, brave: 2.6, thin: 2.6 / times(w), bent: 1.7 })[k])!;
  const a: AskV2 = { n: ++b.n, id: p.id, key, sum: Math.max(era(w, 60), Math.round((era(w, d.sum) * (0.75 + rng.next() * 0.6) * (1 + b.name / 160)) / 10) * 10), truth: t, until: w.day + rng.int(60, 120), asked: [] };
  b.asks.push(a); return a;
}
export function lend(c: Ctx, b: BankV2, a: AskV2, second?: number, quiet = false): LoanV2 {
  const { w } = c, p = P(w, a.id)!, l: LoanV2 = { n: a.n, id: a.id, key: a.key, sum: a.sum, left: a.sum * 1.18, pays: (a.sum * 1.18) / 30, truth: a.truth, since: w.day, late: 0, ...(second !== undefined ? { with: second } : {}) };
  b.loans.push(l); b.vault -= a.sum; b.helped++; if (b.loans.length > 90) b.loans.splice(b.loans.findIndex((x) => x.end), 1);
  if (!quiet) { remember(w, p.id, b.who, { kind: 'debt', act: 'v2_l_lent', w: 9 }); BANK.jot(w, `You lent ${nm(p)} ${$(a.sum)} for ${PURPOSES[a.key].label}.`); } return l;
}
function collect(c: Ctx, b: BankV2, l: LoanV2, t: number) {
  const { w, rng } = c, p = P(w, l.id), m = (w.day - l.since) / 30.4, d = PURPOSES[l.key], over = (how: LoanV2['end']) => { l.end = how; l.ended = w.day; };
  const second = living(w, l.with), sinks = () => { if (second) { b.vault += l.left * 0.75; b.lost += l.left * 0.25; remember(w, second.id, l.id, { kind: 'slight', act: 'v2_l_signed', w: 12 }); BANK.jot(w, `${nm(p!)} couldn't pay. ${nm(second)} signed as well, and paid most of it, and hasn't spoken to ${say(p!, '{him}')} since.`); } else b.lost += l.left; };
  if (!isAlive(p)) { over('let'); if (second) b.vault += l.left * 0.6; else b.lost += l.left; return; }
  if (l.truth === 'bent' && m > 3) { over('gone'); sinks(); BANK.talk(w, -2); b.nerves = lim(b.nerves + 4); BANK.jot(w, `${nm(p)} has gone, with ${$(l.left)} of it. ${say(p, d.gone, { thing: d.label })}`); if (skill(p, 'cunning') < 12) addHeat(p, 6); return; }
  const pays = { sound: 0.985, brave: 0.95, thin: 0.72, bent: 1 }[l.truth] * (0.55 + t * 0.45);
  if (rng.chance(pays)) { const n = Math.min(l.left, l.pays); l.left -= n; b.vault += n; if (l.late > 0) l.late--; } else l.late++;
  if (l.truth === 'brave' && !l.good && m > 9) { if (rng.chance(0.09 * t)) { l.good = true; const n = l.sum * (1.2 + rng.next()); const s = b.savers.find((x) => x.id === p.id); if (s) s.sum += n; else b.savers.push({ id: p.id, sum: n, since: w.day }); b.vault += n; BANK.talk(w, 4); p.wealth += l.sum * 2; BANK.jot(w, `${nm(p)}: ${say(p, d.thrives)}`); remember(w, p.id, b.who, { kind: 'debt', act: 'v2_l_made', w: 22 }); } else if (rng.chance(0.045 / t)) { over('let'); sinks(); BANK.jot(w, `${nm(p)}: ${say(p, d.sinks)}`); return; } }
  if (l.truth === 'sound' && !l.good && m > 14 && rng.chance(0.03)) { l.good = true; BANK.talk(w, 3); BANK.jot(w, `${nm(p)}: ${say(p, d.thrives)}`); }
  if (l.late >= 6) { over('let'); sinks(); BANK.talk(w, -1); BANK.jot(w, `${nm(p)} can't pay, and isn't going to be able to. ${say(p, d.sinks)}`); return; }
  if (l.left <= 0.5) { over('paid'); BANK.talk(w, 1.1); b.nerves = lim(b.nerves - 1.5); remember(w, p.id, b.who, { kind: 'esteem', act: 'v2_l_paid', w: 8 }); }
}

// ---------------------------------------------------------------- Tuesday

export function openMorning(c: Ctx, b: BankV2): boolean {
  const { w, rng } = c; b.asks = b.asks.filter((a) => free(w, P(w, a.id))); while (b.asks.length < 3) if (!ask(c, b)) break; if (b.asks.length < 2) return false;
  const three = rng.shuffle([...b.asks]).slice(0, 3), all = three.reduce((a, x) => a + x.sum, 0), most = Math.max(...three.map((x) => x.sum));
  // there's always enough for one of them, and never for everybody
  b.morning = { room: Math.min(room(w, b), Math.max(most, Math.round((all * 0.72) / 10) * 10)), asks: three, left: 5 + (skill(me(w), 'acumen') >= 13 ? 1 : 0) + (skill(me(w), 'presence') >= 14 ? 1 : 0), heard: [], done: [] };
  b.asks = b.asks.filter((a) => !three.includes(a)); BANK.mark(w, 'tuesday'); return true;
}
/** Somebody of theirs who'd sign as well: it's how a bank asks what their own family thinks. */
export function second(c: Ctx, a: AskV2): Person | undefined {
  const { w } = c, p = P(w, a.id)!; if (a.truth === 'bent') return undefined; if (a.truth === 'thin' && a.n % 3 !== 0) return undefined;
  const near = [p.spouse, p.father, p.mother, ...(p.friends ?? []), ...p.children].map((id) => P(w, id)).filter((q): q is Person => free(w, q) && age(w, q) >= 21 && q.id !== me(w).id); return near[0] ?? somebody(c, { age: [25, 75], also: (q) => q.hood === p.hood }, { not: [p.id] });
}
function morningPress(c: Ctx, b: BankV2, arg: unknown): unknown {
  const { w, rng } = c, m = b.morning, x = arg as { do: string; n?: number; topic?: string }; if (!m) return; const a = m.asks.find((q) => q.n === x.n), p = a && P(w, a.id);
  if (x.do === 'home') { for (const q of m.asks) if (!m.done.some((d) => d.n === q.n)) refuse(c, b, q); b.morning = undefined; return; }
  if (!a || !p || m.done.some((d) => d.n === a.n)) return;
  if (x.do === 'ask' && x.topic && TOPICS[x.topic] && m.left > 0 && !a.asked.includes(x.topic)) {
    const t = TOPICS[x.topic], how = SHOWS[a.truth][x.topic], l = (how && t[how]) || t.plain, said = say(p, pickBy(l, a.n + (rng.chance(0.5) ? 1 : 0)), { thing: PURPOSES[a.key].label }); m.left--; a.asked.push(x.topic); m.heard.push({ n: a.n, topic: x.topic, t: said }); return said;
  }
  const spent = m.asks.filter((q) => m.done.some((d) => d.n === q.n && d.how !== 'no')).reduce((t, q) => t + q.sum, 0);
  if (x.do === 'lend' && a.sum <= m.room - spent) { lend(c, b, a); BANK.talk(w, 0.5); const t = say(p, pickBy(['{He} didn\'t say anything. {He} put the paper in {his} hat, and put the hat on, and then took it off again to look.', '{He} thanked you, and thanked the clock, and thanked somebody else\'s coat on the way out.', '"You won\'t be sorry," {he} said. They all say it. Most of them are right.'], a.n)); m.done.push({ n: a.n, how: 'lent', t }); return t; }
  if (x.do === 'sign' && a.sum <= m.room - spent) {
    const s = second(c, a); if (!s) { const t = say(p, a.truth === 'bent' ? '"Of course," {he} said. "I\'ll bring somebody on Thursday." {He} picked up {his} hat. You could tell from the back of it that there wasn\'t going to be a Thursday.' : '{He} went and asked. {He} was gone for an hour. Nobody would, and {he} had to come back and tell you so.'); m.done.push({ n: a.n, how: 'no', t }); if (a.truth !== 'bent') remember(w, p.id, b.who, { kind: 'humiliation', act: 'v2_l_shamed', w: 7 }); return t; }
    lend(c, b, a, s.id); const t = say(p, `{He} fetched ${nm(s)}, who read all of it, moving ${say(s, '{his}')} lips, and then signed, and didn't look at {him}.`); m.done.push({ n: a.n, how: 'signed', with: s.id, t }); BANK.talk(w, 0.3); return t;
  }
  if (x.do === 'no') { const t = refuse(c, b, a); m.done.push({ n: a.n, how: 'no', t }); return t; }
}
function refuse(c: Ctx, b: BankV2, a: AskV2): string {
  const { w } = c, p = P(w, a.id); if (!p) return ''; b.turned.push({ id: p.id, key: a.key, truth: a.truth, d: w.day }); if (b.turned.length > 30) b.turned.shift(); if (a.truth !== 'bent') remember(w, p.id, b.who, { kind: 'humiliation', act: 'v2_l_no', w: 4 });
  return say(p, pickBy(a.truth === 'bent' ? ['"Quite right," {he} said, and shook your hand warmly, and was in the bank across the road before the door had shut.', '{He} wasn\'t angry at all. You\'d have expected {him} to be a little bit angry.'] : ['{He} said that {he} understood. {He} went on sitting there for a minute, because {he} hadn\'t thought about what came after that.', '"All right," {he} said. {He} had put on a clean collar.', '{He} nodded, and asked if you\'d mind not telling anybody that {he} had come.'], a.n));
}
function morningView(w: World, b: BankV2) {
  const m = b.morning as MorningV2, spent = m.asks.filter((q) => m.done.some((d) => d.n === q.n && d.how !== 'no')).reduce((t, q) => t + q.sum, 0);
  return { kind: 'morning' as const, bank: b.bank, year: yearOf(w.day), room: m.room - spent, all: m.room, left: m.left, over: m.done.length === m.asks.length, topics: Object.entries(TOPICS).map(([key, t]) => ({ key, label: t.label, tip: t.tip })), inRoom: m.asks.map((a) => a.id),
    asks: m.asks.map((a) => { const p = P(w, a.id)!, d = PURPOSES[a.key], done = m.done.find((q) => q.n === a.n); return { n: a.n, id: a.id, years: age(w, p), label: d.label, sum: a.sum, says: say(p, `"${pickBy(d.says, a.n)}"`), heard: m.heard.filter((q) => q.n === a.n).map((q) => ({ topic: q.topic, t: q.t })), asked: a.asked, saver: b.savers.some((s) => s.id === a.id), before: b.loans.some((l) => l.id === a.id && l.end === 'paid'), done: done && { how: done.how, with: done.with, t: done.t } }; }) };
}

const can = (z: Z) => (!BANK.holds(z.w) ? '' : undefined), it = (z: Z) => BANK.of(z.w)!;
acts('bk', {
  sit: { label: 'Open the door on Tuesday morning', hint: (z) => `There are ${it(z).asks.length || 'some'} people on the bench, and ${$(room(z.w, it(z)))} that you could lend.`, hours: 3, tip: 'Three of them sit down in front of you. You can ask five things between all three. What somebody says is always what somebody like that would say, so listen for which kind they are. Then you decide.', can: (z) => can(z) ?? (BANK.since(z.w, 'tuesday') < 25 ? 'It isn\'t Tuesday. You\'ll see the next ones in a few weeks.' : room(z.w, it(z)) < era(z.w, 90) ? 'There isn\'t enough in the safe to lend to anybody.' : undefined), run: (z) => (openMorning(z.c, it(z)) ? '' : 'Nobody came. It had rained.') },
  pays: { label: 'Change what you pay the savers', hint: 'What people get for leaving it with you.', tip: 'If you pay plenty, more of them bring it in, and you have to lend more of it to pay for that. If you pay a little, they take it home, slowly.', can, subs: (z) => (['little', 'usual', 'plenty'] as const).filter((k) => k !== it(z).pays).map((k) => ({ key: k, label: { little: 'As little as you can', usual: 'What everybody pays', plenty: 'More than anybody else' }[k] })), run: (z, _t, a) => { it(z).pays = a as BankV2['pays']; return 'You had it painted on the glass. The man who paints it asked you if you were sure, and he asks everybody that.'; } },
  walk: { label: 'Walk round and see what you\'ve lent for', hint: 'The oven, the roof, the boat.', hours: 3, tip: 'People like to be seen doing well, and anybody who isn\'t doing well has to say so to your face. You\'ll hear about it before it costs you, and they\'ll be steadier for a while.', can: (z) => can(z) ?? (BANK.since(z.w, 'walk') < 40 ? 'You went round not long ago.' : it(z).loans.some((l) => !l.end) ? undefined : 'You haven\'t lent to anybody.'), run: (z) => { const b = it(z), up = b.loans.filter((l) => !l.end && isAlive(P(z.w, l.id))), bad = up.filter((l) => l.truth === 'thin' || l.late > 0).sort((a, q) => q.late - a.late)[0], gone = up.find((l) => l.truth === 'bent'); BANK.mark(z.w, 'walk'); for (const l of up) l.late = Math.max(0, l.late - 1); BANK.talk(z.w, 2); b.nerves = lim(b.nerves - 4); if (gone && z.rng.chance(0.6)) { const p = P(z.w, gone.id)!, n = gone.left * 0.6; gone.end = 'gone'; gone.ended = z.w.day; b.vault += n; b.lost += gone.left - n; return `${nm(p)} was packing. You sat down on the suitcase, and talked about the weather, and by the time you got up again you had ${$(n)} of it back.`; } if (bad) { const p = P(z.w, bad.id)!; return `${nm(p)} saw you coming and shut the door, and then opened it. ${say(p, PURPOSES[bad.key].sinks)} You stayed for an hour. You didn't talk about money, and {he} thanked you for that.`.replace('{he}', say(p, '{he}')); } return 'They all wanted you to look at something. You looked at an oven, and at the inside of a boat, and at a roof from underneath. It took all afternoon, and you were given four cups of coffee and a fish.'; } },
  open: { label: 'Let people come in and look at the safe', hint: 'You\'d open the door of it, on a Saturday, and let the children touch it.', hours: 2, price: (z) => era(z.w, 12), tip: 'People who have seen the money worry about it less. If there isn\'t much of it to see, they\'ll worry more.', can: (z) => can(z) ?? (BANK.since(z.w, 'open') < 150 ? 'They\'ve all seen it.' : undefined), run: (z) => { const b = it(z), full = safe(b); BANK.mark(z.w, 'open'); if (full < 0.16) { b.nerves = lim(b.nerves + 14); return 'It was a big safe, with a small pile at the back of it. A boy put his head in and said "hello", and it said "hello" back.'; } b.nerves = lim(b.nerves - 16 - full * 14); BANK.talk(z.w, 2); return 'They came in all day. An old man asked which part of it was his. You pointed at some, and he stood and looked at it, and went home happy.'; } },
  mine: { label: 'Put some of your own in the safe', hint: 'It\'s the only way to make it bigger by Friday.', tip: 'It belongs to the bank after that. It makes everything steadier.', can: (z) => can(z) ?? (z.me.wealth < era(z.w, 120) ? 'You haven\'t got enough to be worth it.' : undefined), subs: (z) => [0.25, 0.5, 0.9].map((k) => ({ key: String(k), label: $(z.me.wealth * k) })), run: (z, _t, a) => { const n = z.me.wealth * Number(a); pay(z.w, -n, 'put in the bank'); it(z).vault += n; it(z).nerves = lim(it(z).nerves - 6); return `You wrote it down in the book like everybody else's, and then you had to sign for it, because you'd have made anybody else sign.`; } },
});
