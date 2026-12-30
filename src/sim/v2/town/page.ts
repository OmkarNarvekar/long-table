// The Talk: what the city is arguing about, and everything that he can do about it. He says what he thinks, goes to see people, pays them,
// frightens them, promises them things, finds out who has promised twice, and does the jobs that move it.
import { director } from '../../director';
import { findWork, labelOf } from '../../jobs';
import { He, nm } from '../../text';
import type { Job } from '../../types';
import { age, remember } from '../../world';
import { jobOf } from '../../connected';
import { BOUGHT, EXPOSED, FOUND_TWO, LEANED, PROMISES, QUESTIONS, TALKED, UNBOUGHT, UNLEANED, UNTALKED } from '../data/town';
import type { PromiseKind, Question, Side } from '../types';
import { oddsWord } from '../oddsword';
import { acts, anew, era, free, has, isAlive, known, leads, lim, loyalty, noise, offers, P, pay, skill, v2, $, type Act, type Ctx, type Part, type Person, type World, type Z } from '../kit';
import { jobMade, knows } from '../heard';
import { about, isHome, near, outfitAt, owes, seatAt, town, voiceOf, work } from './kit';
import * as questions from './questions';
import * as promises from './promises';
import * as offices from './offices';
import * as trades from './trades';
import * as rooms from './rooms';
import * as tales from './tales';
import type { Audience } from '../data/tales';

const { answerOf, askOf, going, jobMoves, line, push, questionAt, sideOf, tally, titleOf } = questions;
const Q = (z: Z, t: number) => questionAt(z.w, t);
/** Which sort of person is he, when it comes to stories? */
const earOf = (w: World, s: Side): Audience => { const p = P(w, s.who); return s.o !== undefined ? 'bosses' : p && (w.seats ?? []).some((x) => x.holder === p.id && x.inst === 'police') ? 'police' : 'street'; };
const he = (p: Person, s: string) => about(p, p.sex === 'f' ? s.replace(/\bHe\b/g, 'She').replace(/\bhe\b/g, 'she').replace(/\bHis\b/g, 'Her').replace(/\bhis\b/g, 'her').replace(/\bhim\b/g, 'her').replace(/\bhimself\b/g, 'herself') : s);
/** The ones that can still be moved to the player's side. */
const open = (z: Z, q: Question) => q.ps.filter((s) => !s.hidden && isAlive(P(z.w, s.who)) && s.n * (q.said ?? 1) < 60 && !s.got && Math.abs(s.n) < 95 && s.who !== z.me.id);
const base = (z: Z, q: Question, s: Side) => { const p = P(z.w, s.who)!; return 0.46 + (skill(z.me, 'presence') - 8) * 0.03 + loyalty(z.w, p.id, z.me.id) / 150 + tales.standingOfPlayer(z.w, earOf(z.w, s)) / 230 - (s.n * -(q.said ?? 1)) / 260 - (has(p, 'proud') ? 0.07 : 0) - (s.tried ?? 0) * 0.1; };
const talkOdds = (z: Z, q: Question, s: Side) => lim(base(z, q, s), 0.05, 0.94);
const costOf = (w: World, s: Side) => era(w, s.o !== undefined ? 700 : 14 * s.w);
const payOdds = (z: Z, q: Question, s: Side) => { const p = P(z.w, s.who)!; return has(p, 'honest') ? 0.06 : lim(base(z, q, s) + 0.28 + (has(p, 'greedy') ? 0.2 : 0) + (has(p, 'crooked') ? 0.12 : 0), 0.1, 0.96); };
const leanOdds = (z: Z, q: Question, s: Side) => { const p = P(z.w, s.who)!; return lim(0.5 + (skill(z.me, 'nerve') - 8) * 0.03 + tales.standingOfPlayer(z.w, 'crews') / 260 + (has(p, 'coward') ? 0.25 : 0) - (has(p, 'fearless') ? 0.3 : 0) - (s.o !== undefined ? 0.4 : 0) - s.w / 90 + (q.said ? 0 : 0), 0.04, 0.93); };
const WORDS: [number, string][] = [[0.7, 'He\'d probably listen.'], [0.5, 'He might.'], [0.3, 'It\'d take some doing.'], [0, 'You\'d be wasting your shoes.']];
const word = (n: number) => WORDS.find(([k]) => n >= k)![1];
const row = (z: Z, q: Question, s: Side, n: number, more = '') => { const p = P(z.w, s.who)!; return { key: String(s.who), label: `${nm(p)}, ${standingAs(z.w, p, s)}`, hint: `${he(p, word(n))}${more}` }; };
/** What he is, to somebody reading a list. */
function standingAs(w: World, p: Person, s: Side): string { const o = s.o !== undefined ? outfitAt(w, s.o) : undefined; if (o) return `who runs ${o.name}`; const x = (w.seats ?? []).find((y) => y.holder === p.id); if (x) return x.title.charAt(0).toLowerCase() + x.title.slice(1); const j = jobOf(p); return !j || j === 'nothing' ? `${age(w, p)}` : j.toLowerCase(); }
/** He has come round, or he hasn't. */
function swing(z: Z, q: Question, s: Side, by: number) { const to = q.said!; s.n = Math.round(lim(s.n + to * by, -100, 100)); if (s.n * to > 0 && s.n * to < 25) s.n = 25 * to; const pool = to > 0 ? QUESTIONS[q.k].for : QUESTIONS[q.k].against; if (s.n * to > 0 && !pool.includes(s.why)) s.why = 'You came to see him about it, and he thought about what you\'d said.'; q.hand = (q.hand ?? 0) + (to * by * s.w) / 100; }
const needSide = (z: Z, t: number) => { const q = Q(z, t); return !q?.said ? '' : open(z, q).length ? undefined : 'Everybody that you know of has made up his mind.'; };
const who = (z: Z, q: Question, a: string) => { const s = sideOf(q, Number(a)), p = s && P(z.w, s.who); return s && p && isAlive(p) ? { s, p } : undefined; };
function declare(z: Z, q: Question, side: 1 | -1): string {
  const { w } = z, was = q.said; q.said = side; if (was && was !== side) { known(w, z.o, 0, -4); for (const s of q.ps) if (s.n * was > 50 && isAlive(P(w, s.who))) remember(w, s.who, z.me.id, { kind: 'slight', act: 'v2_other_side', w: 5 }); return `You've changed your mind, in front of people. They'd liked the other one better. “${answerOf(w, q, side)}”, then.`; }
  return `You said it in the barber's, with the towel on. “${answerOf(w, q, side)}.” By the evening it had got to everybody that it was meant to get to, and to one or two others.`;
}
const canSay = (side: 1 | -1) => (z: Z, t: number) => { const q = Q(z, t); return !q ? '' : q.said === side ? 'That\'s what you\'ve said.' : undefined; };
acts('qu', {
  yes: { label: (z, t) => (Q(z, t) ? `Say “${answerOf(z.w, Q(z, t)!, 1)}”` : ''), hint: 'And be heard saying it.', tip: 'Your own voice goes on that side, for what it\'s worth, and people will remember where you stood. You can change your mind, and they\'ll remember that too.', can: canSay(1), run: (z, t) => declare(z, Q(z, t)!, 1) },
  no: { label: (z, t) => (Q(z, t) ? `Say “${answerOf(z.w, Q(z, t)!, -1)}”` : ''), hint: 'And be heard saying it.', tip: 'Your own voice goes on that side, for what it\'s worth, and people will remember where you stood. You can change your mind, and they\'ll remember that too.', can: canSay(-1), run: (z, t) => declare(z, Q(z, t)!, -1) },
  see: { label: 'Go and talk to somebody', hint: 'You\'ll need a clean shirt, and an answer about his knee.', hours: 2, tip: 'Whoever likes you, or has heard good things of you, is easier to bring round. Asking the same man twice is harder.', can: needSide, subs: (z, t) => { const q = Q(z, t)!; return open(z, q).map((s) => row(z, q, s, talkOdds(z, q, s))); }, run: (z, t, a) => {
    const q = Q(z, t)!, x = who(z, q, a); if (!x) return 'He was out.'; const n = talkOdds(z, q, x.s); x.s.tried = (x.s.tried ?? 0) + 1; if (z.rng.chance(n)) { swing(z, q, x.s, 60); return he(x.p, anew(z.c, 'v2:talked', TALKED)); } swing(z, q, x.s, -6); return he(x.p, anew(z.c, 'v2:untalked', UNTALKED)); } },
  pay: { label: 'Give somebody something', hint: 'In an envelope. You\'ll be told what it costs.', hours: 1, tip: 'It works better than talking, except on an honest man. He\'s given his word when he takes it. The other side could still give him more.', can: needSide, subs: (z, t) => { const q = Q(z, t)!; return open(z, q).filter((s) => z.me.wealth >= costOf(z.w, s)).map((s) => row(z, q, s, payOdds(z, q, s), ` ${$(costOf(z.w, s))}.`)); }, run: (z, t, a) => {
    const q = Q(z, t)!, x = who(z, q, a); if (!x) return 'He was out.'; if (!z.rng.chance(payOdds(z, q, x.s))) { remember(z.w, x.p.id, z.me.id, { kind: 'slight', act: 'v2_tried_buy', w: 7 }); swing(z, q, x.s, -20); return he(x.p, anew(z.c, 'v2:unbought', UNBOUGHT)); }
    const n = costOf(z.w, x.s); pay(z.w, -n, `${nm(x.p)}, about “${titleOf(z.w, q)}”`); x.p.wealth += n; swing(z, q, x.s, 110); x.s.got = q.said; if (!has(x.p, 'honest') && z.rng.chance(has(x.p, 'twofaced') ? 0.6 : 0.16)) x.s.two = true; return he(x.p, anew(z.c, 'v2:bought', BOUGHT)); } },
  lean: { label: 'Frighten somebody', hint: 'He\'ll do as he\'s told. He\'ll also remember who told him.', hours: 1, hard: true, tip: 'It moves him all the way. It costs you with the neighbours, and it may get about.', can: needSide, subs: (z, t) => { const q = Q(z, t)!; return open(z, q).map((s) => row(z, q, s, leanOdds(z, q, s))); }, run: (z, t, a) => {
    const q = Q(z, t)!, x = who(z, q, a); if (!x) return 'He was out.'; const ok = z.rng.chance(leanOdds(z, q, x.s)); remember(z.w, x.p.id, z.me.id, { kind: 'dread', act: 'threatened', w: ok ? 16 : 9 }); if (z.rng.chance(ok ? 0.4 : 0.75)) tales.tell(z.c, { k: 'leaned', what: nm(x.p), hood: x.p.hood, saw: x.p.id });
    if (ok) { swing(z, q, x.s, 130); x.s.got = q.said; return he(x.p, anew(z.c, 'v2:leaned', LEANED)); } swing(z, q, x.s, -45); return he(x.p, anew(z.c, 'v2:unleaned', UNLEANED)); } },
  word: { label: 'Promise somebody something', hint: 'It costs nothing today.', hours: 1, tip: 'He\'ll come over for it, and he\'ll expect it. Your promises are listed on this page, with the day that each is due. Break one and everybody hears.', can: needSide, subs: (z, t) => { const q = Q(z, t)!, other = z.v.town!.questions.find((x) => x !== q && near(z.w, x.hood) && !x.said); return open(z, q).filter((s) => !owes(z.w, s.who, true)).slice(0, 6).flatMap((s) => { const p = P(z.w, s.who)!, ks: PromiseKind[] = [...(other && sideOf(other, s.who) ? ['voice' as const] : []), ...(s.o === undefined && z.w.hoods[p.hood] ? ['quiet' as const] : []), 'job', 'money', 'one']; return ks.filter((_k, i) => i < 4).map((k) => ({ key: `${k}.${s.who}`, label: `${nm(p)}: ${he(p, PROMISES[k].label.charAt(0).toLowerCase() + PROMISES[k].label.slice(1))}`, hint: he(p, PROMISES[k].hint) })); }); }, run: (z, t, a) => {
    const [k, id] = a.split('.') as [PromiseKind, string], q = Q(z, t)!, x = who(z, q, id); if (!x) return 'He was out.'; const other = z.v.town!.questions.find((y) => y !== q && !y.said && sideOf(y, x.p.id)), os = other && sideOf(other, x.p.id); if (k === 'voice' && !os) return 'He couldn\'t think of anything.';
    const p = promises.pledge(z.c, x.p, k, k === 'voice' ? { q: other!.id, side: os!.n >= 0 ? 1 : -1 } : k === 'money' ? { sum: Math.round((costOf(z.w, x.s) * 1.3) / 5) * 5 } : {}); swing(z, q, x.s, 120); x.s.got = q.said; if (z.rng.chance(has(x.p, 'twofaced') ? 0.5 : 0.1)) x.s.two = true; return `You promised ${nm(x.p)} ${p.k === 'money' ? `${$(p.sum ?? 0)}` : p.what}. ${He(x.p)} spat on ${x.p.sex === 'f' ? 'her' : 'his'} hand, and held it out.`; } },
  ask: { label: 'Ask around about it', hint: 'Who else has a say, and who has been to see them.', hours: 1, tip: 'It turns up people that you hadn\'t heard of. It also turns up anybody who has given his word to both sides.', can: (z, t) => { const q = Q(z, t); return !q ? '' : q.ps.some((s) => s.hidden || (s.two && !s.caught)) ? undefined : 'You know as much about it as anybody does.'; }, run: (z, t) => {
    const q = Q(z, t)!, two = q.ps.find((s) => s.two && !s.caught && !s.hidden && isAlive(P(z.w, s.who))); if (two && z.rng.chance(0.6)) { two.caught = true; const p = P(z.w, two.who)!; return `${nm(p)}. ${he(p, anew(z.c, 'v2:two', FOUND_TWO))}`; }
    const s = q.ps.find((x) => x.hidden && isAlive(P(z.w, x.who))); if (!s) return 'Somebody has promised more than he\'s got. Nobody would say who.'; s.hidden = undefined; const p = P(z.w, s.who)!; return `Nobody had mentioned ${nm(p)}. ${He(p)} says “${answerOf(z.w, q, s.n >= 0 ? 1 : -1)}”. ${he(p, line(z.w, q, s.why))}`; } },
  expose: { label: 'Let both sides know about him', hint: 'He has sold the same thing twice.', hours: 1, tip: 'Nobody will count his voice after that, whichever way he goes. If you\'d sooner, keep it, and ask him for something.', can: (z, t) => (Q(z, t)?.ps.some((s) => s.two && s.caught && s.n !== 0 && isAlive(P(z.w, s.who))) ? undefined : ''), subs: (z, t) => Q(z, t)!.ps.filter((s) => s.two && s.caught && s.n !== 0 && isAlive(P(z.w, s.who))).map((s) => ({ key: String(s.who), label: nm(P(z.w, s.who)!) })), run: (z, t, a) => { const q = Q(z, t)!, x = who(z, q, a); if (!x) return 'He was out.'; x.s.n = 0; push(z.w, q, 0, `${nm(x.p)} was found to have promised both sides.`); remember(z.w, x.p.id, z.me.id, { kind: 'slight', act: 'v2_exposed', w: 13 }); tales.tell(z.c, { k: 'broke', of: -2, who: x.p.id, what: 'the same promise, twice', hood: x.p.hood }); return he(x.p, anew(z.c, 'v2:exposed', EXPOSED)); } },
  hold: { label: 'Tell him that you know', hint: 'He\'d do a good deal to keep it quiet.', hours: 1, hard: true, tip: 'He goes over to your side, and he owes you one. He won\'t like you.', can: (z, t) => { const q = Q(z, t); return q?.said && q.ps.some((s) => s.two && s.caught && s.n !== 0 && isAlive(P(z.w, s.who))) ? undefined : ''; }, subs: (z, t) => Q(z, t)!.ps.filter((s) => s.two && s.caught && s.n !== 0 && isAlive(P(z.w, s.who))).map((s) => ({ key: String(s.who), label: nm(P(z.w, s.who)!) })), run: (z, t, a) => { const q = Q(z, t)!, x = who(z, q, a); if (!x) return 'He was out.'; x.s.two = undefined; x.s.caught = undefined; x.s.n = 90 * q.said!; x.s.got = q.said; q.hand = (q.hand ?? 0) + q.said! * x.s.w * 0.6; remember(z.w, x.p.id, z.me.id, { kind: 'dread', act: 'threatened', w: 10 }); promises.owed(z.c, x.p, 'for keeping quiet about his two promises'); return `${nm(x.p)} asked what you wanted, before you'd sat down. ${he(x.p, 'He\'s on your side now, and he owes you one. He has started crossing himself when he sees you.')}`; } },
  work: { label: 'Ask if there\'s anything that wants doing', hint: 'Of somebody who\'d like it to go your way.', hours: 1, tip: 'You\'re given a job that pushes it your way, and it goes on The Work page. Doing it moves the question more than any talk, and whoever asked will remember.', can: (z, t) => { const q = Q(z, t); return !q?.said ? '' : q.ps.some((s) => s.n * q.said! > 25 && !s.hidden && free(z.w, P(z.w, s.who))) ? undefined : 'Nobody on your side has shown his face yet.'; }, subs: (z, t) => { const q = Q(z, t)!; return q.ps.filter((s) => s.n * q.said! > 25 && !s.hidden && free(z.w, P(z.w, s.who))).map((s) => { const p = P(z.w, s.who)!; return { key: String(s.who), label: `${nm(p)}, ${standingAs(z.w, p, s)}`, hint: he(p, line(z.w, q, s.why)) }; }); }, run: (z, t, a) => {
    const q = Q(z, t)!, x = who(z, q, a), hood = q.hood ?? x?.p.hood ?? z.me.hood; if (!x) return 'He was out.'; const j = findWork(z.c, hood); if (!j) return `${nm(x.p)} thought about it, and couldn't think of anything that wasn't a crime. Then ${x.p.sex === 'f' ? 'she' : 'he'} couldn't think of any that were.`; jobMade(z.c, j); if (!(z.w.jobs ??= []).includes(j)) z.w.jobs.push(j); const f = work(z.w).faces[j.id]; if (f) f.q = undefined; questions.tag(z.c, j, { q, side: q.said!, who: x.p.id }); j.expires = Math.max(j.expires, q.due); return `${nm(x.p)} looked over both shoulders. ${line(z.w, q, QUESTIONS[q.k].work[q.said! > 0 ? 0 : 1])} “${labelOf(j)}” is on The Work page.`; } },
});

// ------------------------------------------------------------------ the page

/** One thing that can be done about one person: `arg` says that it's him. */
export type Way = Act & { arg?: string };
const ONE: Record<string, { label: string; hint?: string }> = {
  'qu.see': { label: 'Go and talk to him' }, 'qu.pay': { label: 'Give him something', hint: 'In an envelope.' }, 'qu.word': { label: 'Promise him something' }, 'qu.lean': { label: 'Frighten him' },
  'qu.work': { label: 'Ask what wants doing', hint: 'He\'d like it to go your way too.' }, 'qu.expose': { label: 'Let both sides know', hint: 'He has sold the same thing twice.' }, 'qu.hold': { label: 'Tell him that you know' },
};
/** What can be done about one of them, with the chance and the price for him. */
function waysWith(z: Z, q: Question, s: Side, p: Person, all: Act[]): Way[] {
  const out: Way[] = [], mine = String(s.who);
  for (const a of all) {
    const k = a.key.split(':')[0], t = ONE[k], label = he(p, t.label), hint = he(p, t.hint ?? a.hint), tip = a.tip && he(p, a.tip), cost = k === 'qu.pay' ? costOf(z.w, s) : undefined;
    if (k === 'qu.word') { const subs = a.subs?.filter((x) => x.key.endsWith(`.${mine}`)).map((x) => { const l = x.label.slice(x.label.indexOf(': ') + 2); return { ...x, label: l.charAt(0).toUpperCase() + l.slice(1) }; }); if (subs?.length) out.push({ ...a, label, hint, tip, subs }); continue; }
    const on = a.subs?.some((x) => x.key === mine), poor = !on && cost !== undefined && open(z, q).includes(s) && z.me.wealth < cost;
    if (!on && !poor) continue;
    const odds = k === 'qu.see' ? talkOdds(z, q, s) : k === 'qu.pay' ? payOdds(z, q, s) : k === 'qu.lean' ? leanOdds(z, q, s) : undefined;
    out.push({ ...a, subs: undefined, arg: mine, label, hint, tip, price: cost, odds: odds === undefined ? undefined : oddsWord(odds), block: poor ? `${he(p, 'He')}'d want ${$(cost!)}, and you haven't got it.` : a.block });
  }
  return out;
}
function questionView(z: Z, q: Question) {
  const { w } = z, n = tally(w, q), all = offers(z, q.id, 'qu.see', 'qu.pay', 'qu.word', 'qu.lean', 'qu.work', 'qu.expose', 'qu.hold'), d = QUESTIONS[q.k], seat = seatAt(w, q.seat);
  return {
    id: q.id, k: q.k, title: titleOf(w, q), ask: askOf(w, q), tip: line(w, q, d.tip), yes: answerOf(w, q, 1), no: answerOf(w, q, -1), days: Math.max(0, q.due - w.day), hood: q.hood === undefined ? undefined : w.hoods[q.hood].name, home: q.hood !== undefined && isHome(w, q.hood), seat: seat?.title,
    n: Math.round(lim(50 + n * 0.9, 3, 97)), word: going(n), lead: { way: n >= 2 ? 1 : n < -2 ? -1 : 0, word: going(Math.abs(n) < 2 ? 0 : Math.abs(n)) }, said: q.said, weight: voiceOf(w, q.hood), hand: Math.round(q.hand ?? 0), unseen: q.ps.filter((s) => s.hidden).length, about: q.n, other: q.m,
    sides: q.ps.filter((s) => !s.hidden && isAlive(P(w, s.who))).sort((a, b) => b.w - a.w).map((s) => { const p = P(w, s.who)!; return { who: s.who, as: standingAs(w, p, s), n: s.n, w: s.w, why: he(p, line(w, q, s.why)), got: s.got, two: !!(s.two && s.caught), owes: !!owes(w, s.who, false), promised: !!owes(w, s.who, true), ways: waysWith(z, q, s, p, all) }; }),
    log: [...q.log].slice(-6).reverse(), jobs: (w.jobs ?? []).filter((j) => work(w).faces[j.id]?.q?.id === q.id && j.started === undefined && !j.done).map((j) => labelOf(j)), acts: offers(z, q.id, 'qu.yes', 'qu.no', 'qu.see', 'qu.work', 'qu.word', 'qu.pay', 'qu.lean', 'qu.ask', 'qu.expose', 'qu.hold', 'rm.local', 'rm.sit'),
  };
}
/** The buttons under one person, saying "she" where it's a woman. */
const hers = <T extends ReturnType<typeof offers>>(p: Person | undefined, l: T): T => (p?.sex === 'f' ? (l.map((a) => ({ ...a, label: he(p, a.label), hint: a.hint && he(p, a.hint), tip: a.tip && he(p, a.tip) })) as T) : l);
export function townView(z: Z) {
  const { w } = z, t = town(w), seen = t.questions.filter((q) => near(w, q.hood) || q.said || Math.abs(q.hand ?? 0) > 3), rank = (q: Question) => (q.said ? 0 : 2) + (q.hood !== undefined && isHome(w, q.hood) ? 0 : 1);
  const pr = promises.pledgesView(z), withActs = (p: (typeof pr.given)[number]) => ({ ...p, acts: hers(P(w, p.who), offers(z, p.id, 'pr.pay', 'pr.off', 'pr.call')), tip: P(w, p.who) ? he(P(w, p.who)!, p.tip) : p.tip });
  return {
    you: { id: z.me.id }, inRoom: [z.me.id, ...seen.flatMap((q) => q.ps.filter((p) => !p.hidden).map((p) => p.who))],
    questions: seen.sort((a, b) => rank(a) - rank(b) || a.due - b.due).map((q) => questionView(z, q)), elsewhere: t.questions.length - seen.length, done: [...t.done].slice(-8).reverse().map((d) => ({ d: d.d, t: d.t })), promises: { ...pr, given: pr.given.map(withActs), owed: pr.owed.map(withActs) },
    offices: offices.officesView(z).map((o) => ({ ...o, acts: hers(P(w, o.who), o.acts) })), trades: trades.tradesView(z), rooms: rooms.roomsView(z), tales: tales.talesView(z), knows: knows(w, z.me.hood), leads: leads(w, z.o),
  };
}
/** What has a day on it that's nearly here. */
export function waitingInTown(w: World): { who: string; text: string; days: number }[] {
  const t = w.v2?.town; if (!t) return [];
  return [...t.questions.filter((q) => q.said && q.due - w.day < 14 && q.due >= w.day).map((q) => ({ who: 'The city', text: `“${titleOf(w, q)}”`, days: q.due - w.day })), ...t.promises.filter((p) => p.mine && !p.over && p.k !== 'voice' && p.due - w.day < 14 && isAlive(P(w, p.who))).map((p) => ({ who: nm(P(w, p.who)!), text: `you promised ${p.k === 'money' ? $(p.sum ?? 0) : p.what}`, days: Math.max(0, p.due - w.day) }))];
}
/** Everything here that wants to know when a job is over. */
export function townJobOver(c: Ctx, job: Job, came: boolean, loud: boolean, din: number): string[] {
  const { w } = c; if (!v2(w).town || w.player.auto || !work(w).faces[job.id]) return []; const f = work(w).faces[job.id], out = [...trades.hired(c, job, came, loud), ...jobMoves(c, job, came, loud), ...promises.jobKeeps(c, job, came)]; tales.jobTale(c, job, came, loud, din);
  // the police hear stories as well
  const p = tales.standingOfPlayer(w, 'police'); if (came && p < -15 && !f.hire) noise(w, P(w, w.player.charId)?.outfitId === null ? undefined : outfitAt(w, P(w, w.player.charId)!.outfitId!), 'jobs', -p / 25); return out;
}
export const townPart: Part = {
  key: 'town', wire: () => { director.hire(promises.PROMISE_CALLS, trades.TRADE_CALLS, rooms.ROOM_CALLS); },
  day: (c) => { if (!c.w.v2?.town) return; questions.daily(c); promises.daily(c); },
  month: (c, m) => { const first = !c.w.v2?.town?.questions.length; if (first || !Object.keys(town(c.w).heads).length) offices.quarter(c); trades.monthly(c); questions.stir(c); questions.openSome(c); tales.spread(c); rooms.monthly(c); void m; },
  quarter: (c) => { if (c.w.v2?.town) offices.quarter(c); },
  pages: { town: townView, door: (z) => ({ ...rooms.roomsView(z), led: leads(z.w, z.o), you: { id: z.me.id } }) },
  keep: (w) => { const t = w.v2?.town; return t ? [...t.questions.flatMap((q) => [q.n, q.m, ...q.ps.map((s) => s.who)]), ...t.promises.filter((p) => !p.over).map((p) => p.who), ...t.needs.map((n) => n.who), ...t.tales.flatMap((x) => [x.who, x.saw])].filter((x): x is number => x !== undefined && x >= 0) : []; },
};
