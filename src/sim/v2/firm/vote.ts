// The night before a vote. There are nine of them, and five is enough. Each cares about two things, and there's something that each of them would
// like. He's got eight hours, and somebody else is going round as well. Then they stand up, one at a time, and say it out loud.
import { seatsOf } from '../../seats';
import { somebody } from '../../somebody';
import { nm } from '../../text';
import { remember } from '../../world';
import { addHeat } from '../../law';
import { boss, era, free, isAlive, leads, lim, me, mine, note, orgs, P, pay, skill, yearOf, $, type Ctx, type Person, type World } from '../kit';
import { side } from '../honest/state';
import { payOf } from '../openly';
import { say } from '../lives/kit';
import { CARES, LAWS, WANTS } from './data/laws';
import { firm, jot, mark } from './state';
import type { CareKey, CouncillorV2, FirmV2, VoteV2 } from './types';

export const HOURS = 8, NEED = 5;
const KEYS = Object.keys(CARES) as CareKey[];
/** The nine of them. The real ward bosses and the council president sit in it, and the rest are people who got themselves elected. */
export function council(c: Ctx): CouncillorV2[] {
  const { w, rng } = c, f = firm(w); f.nine = f.nine.filter((x) => isAlive(P(w, x.id)) && x.id !== w.player.charId);
  const sits = seatsOf(w).filter((s) => (s.kind === 'council' || s.kind === 'ward') && s.holder !== undefined && isAlive(P(w, s.holder))).map((s) => s.holder!); const add = (p: Person | undefined) => { if (!p || f.nine.length >= 9 || f.nine.some((x) => x.id === p.id) || p.id === w.player.charId) return !!p; const a = rng.pick(KEYS), b = rng.pick(KEYS.filter((k) => k !== a)); f.nine.push({ id: p.id, cares: [a, b], bent: rng.chance(yearOf(w.day) < 1970 ? 0.5 : 0.34), want: rng.pick(Object.keys(WANTS)) }); return true; };
  for (const id of sits) add(P(w, id)); for (let g = 0; g < 12 && f.nine.length < 9; g++) add(somebody(c, { age: [36, 74], ...(g < 3 ? { roles: ['politician', 'official', 'wardheeler', 'lawyer', 'priest'] } : {}) }, { not: f.nine.map((x) => x.id) })); return f.nine;
}
export const lawful = (w: World, key: string) => firm(w).laws.find((l) => l.key === key);
/** What every law together does to one kind of business. */
export function lawIncome(w: World, racket: string): number { let m = 0; for (const l of w.v2?.firm?.laws ?? []) m += (LAWS[l.key]?.rackets?.[racket] ?? 0) * (l.soft ? 0.6 : 1); return m; }
export function lawMonth(c: Ctx) {
  const { w } = c, ls = firm(w).laws; if (!ls.length) return; let watch = 0, open = 0; for (const l of ls) { const d = LAWS[l.key], k = l.soft ? 0.6 : 1; watch += (d.watch ?? 0) * k; open += (d.open ?? 0) * k; }
  if (watch) for (const o of orgs(w, 1, 2, 3)) if (o.heat !== undefined) o.heat = lim(o.heat + watch); if (open) { const n = payOf(w).reduce((a, x) => a + x.n, 0) * open; if (Math.abs(n) >= 1) pay(w, n, n > 0 ? 'the new law, in a good month' : 'the new law'); }
}
const pull = (x: CouncillorV2, key: string, down?: boolean) => { const t = LAWS[key].tags; return ((t[x.cares[0]] ?? 0) * 15 + (t[x.cares[1]] ?? 0) * 9) * (down ? -1 : 1); };
export function openVote(c: Ctx, law: string, o: { side?: 'aye' | 'no'; by?: number; down?: boolean } = {}) {
  const { w, rng } = c, f = firm(w), nine = council(c), want = o.side ?? 'aye', sign = want === 'aye' ? 1 : -1, lean: Record<number, number> = {};
  for (const x of nine) lean[x.id] = pull(x, law, o.down) * sign + rng.int(-12, 12) + (x.off ? -40 : 0);
  // it always begins with about three of them
  const at = Object.values(lean).sort((a, b) => b - a), shift = -(at[2] + at[3]) / 2; for (const x of nine) lean[x.id] += shift; mark(w, 'vote');
  f.vote = { law, ...(o.down ? { down: true } : {}), side: want, ...(o.by !== undefined ? { by: o.by } : {}), left: HOURS + (skill(me(w), 'presence') >= 14 ? 1 : 0), lean, heard: [], did: {}, moves: 0, phase: 'before', order: [], votes: [] };
}
const word = (n: number) => (n > 34 ? 'With you, whatever happens' : n > 10 ? 'With you' : n > -10 ? 'Could go either way' : n > -34 ? 'Against you' : 'Against you, and has said so');
/** Somebody else has got a hat as well. */
function other(c: Ctx, f: FirmV2, v: VoteV2) {
  const { w, rng } = c, x = [...f.nine].filter((q) => v.lean[q.id] > 0 && v.lean[q.id] < 46).sort((a, b) => v.lean[a.id] - v.lean[b.id])[0]; if (!x) return; v.moves++; const p = P(w, x.id)!; v.lean[x.id] -= rng.int(20, 30);
  v.news = { id: x.id, t: say(p, rng.pick(['There\'s a car outside {name}\'s house. It isn\'t yours.', 'Somebody has sent {name} a ham.', '{name} has had a telephone call, and has gone to bed early.', 'The other side\'s lawyer was seen leaving {name}\'s with his coat over his arm.'])) }; if (x.known) v.heard = v.heard.filter((h) => h.id !== x.id);
}
export function pressVote(c: Ctx, arg: unknown): unknown {
  const { w, rng } = c, f = firm(w), v = f.vote, x = arg as { do: string; id?: number; key?: string }; if (!v) return; const q = f.nine.find((n) => n.id === x.id), p = q && P(w, q.id), d = LAWS[v.law];
  const tell = (t: string, ok?: boolean) => { v.last = { id: q?.id, t, ...(ok === undefined ? {} : { ok }) }; return v.last; };
  if (v.phase === 'end') { if (x.do === 'home') f.vote = undefined; return; }
  if (v.phase === 'roll') {
    if (x.do === 'eye' && v.eye === undefined && v.votes.length < 9) { const id = v.order[v.votes.length]; v.eye = id; v.lean[id] += 12 + skill(me(w), 'presence') * 1.1; return tell(say(P(w, id)!, '{name} was looking at the ceiling. Then {he} wasn\'t.')); }
    if (x.do === 'next') { const id = v.order[v.votes.length]; if (id !== undefined) { const yes = v.lean[id] + rng.int(-7, 7) > 0; v.votes.push({ id, aye: yes === (v.side === 'aye') }); v.last = undefined; if (v.votes.length === f.nine.length) count(c, f, v); return { ok: yes }; } } return;
  }
  const spend = () => { v.left--; const did = (v.did[q?.id ?? 0] ??= []); did.push(x.do === 'argue' ? `argue:${x.key}` : x.do); if (v.left === 5 || v.left === 2) other(c, f, v); else v.news = undefined; };
  if (x.do === 'roll') { v.last = v.news = undefined; v.phase = 'roll'; v.order = [...f.nine].sort((a, b) => Math.abs(v.lean[b.id]) - Math.abs(v.lean[a.id]) + rng.int(-16, 16)).map((n) => n.id); return; }
  if (v.left < 1) return;
  if (x.do === 'soft' && !v.soft) { v.soft = true; for (const n of f.nine) if (v.lean[n.id] < 12) v.lean[n.id] += v.side === 'aye' ? 13 : 9; spend(); return tell('You took out the second half of it, and half of the first. Four of them rang up to say how much better it was. None of them had read it.'); }
  if (!q || !p) return; const did = v.did[q.id] ?? [], hear = (t: string) => { v.heard = [...v.heard.filter((h) => h.id !== q.id), { id: q.id, t: word(v.lean[q.id]) }]; return t; }, he = p.sex === 'f' ? 'herself' : 'himself';
  if (x.do === 'sit' && !did.includes('sit')) { q.known = true; v.lean[q.id] += 5; spend(); return tell(hear(`${say(p, CARES[q.cares[0]].says, { himself: he })}\n\n${say(p, WANTS[q.want].says ? `"${WANTS[q.want].says}" {He} didn't say what that had to do with it.` : '')}`)); }
  if (x.do === 'argue' && x.key && CARES[x.key as CareKey] && !did.some((k) => k.startsWith('argue'))) {
    const k = x.key as CareKey, n = k === q.cares[0] ? 30 : k === q.cares[1] ? 19 : -5; v.lean[q.id] += n + (n > 0 ? skill(me(w), 'presence') * 0.5 : 0); spend();
    return tell(n > 20 ? say(p, '{He} put down {his} fork. "Say that again," {he} said, and got out a pencil.') : n > 0 ? say(p, '"There is that," {he} said. {He} was quiet all through the pudding.') : say(p, '{He} looked at the clock, and then at you, and then {he} asked after your mother.'), n > 0);
  }
  if (x.do === 'promise' && !did.includes('promise')) { v.lean[q.id] += q.off ? 8 : 33; f.promises.push({ id: q.id, want: q.want, d: w.day }); spend(); return tell(say(p, q.off ? '"You\'ve promised me something before," {he} said.' : '"I wasn\'t asking," {he} said. {He} shook your hand for a long time. You\'ve promised it now, and {he}\'ll come for it.'), !q.off); }
  if (x.do === 'pay' && !did.includes('pay') && me(w).wealth >= bribe(w)) {
    spend(); if (q.bent) { pay(w, -bribe(w), `${p.last}, in an envelope`); v.lean[q.id] += 50; addHeat(me(w), 2); return tell(say(p, '{He} put it in a drawer, and in the drawer you could see the corners of some others.'), true); }
    v.lean[q.id] -= 45; addHeat(me(w), 9); side(w, 'city', -4); remember(w, p.id, me(w).id, { kind: 'slight', act: 'v2_v_paid', w: 12 }); return tell(say(p, '{He} looked at the envelope. {He} went to the door, and held it open, and {he} was still holding it open when you got to the end of the road.'), false);
  }
  if (x.do === 'lean' && !did.includes('lean') && leads(w, mine(w))) { spend(); const grit = skill(p, 'nerve'); remember(w, p.id, me(w).id, { kind: 'dread', act: 'v2_v_leaned', w: 18 }); const others = Object.values(v.did).filter((k) => k.includes('lean')).length - 1; // they have lunch together
    if (rng.chance(lim(0.08 + grit * 0.028 + others * 0.08, 0.1, 0.92))) { for (const n of f.nine) if (n.id !== q.id) v.lean[n.id] -= 6; v.lean[q.id] = -70; addHeat(me(w), 12); return tell(say(p, '"What was that?" {he} said. {He} said it very loudly. "Would you say that again, please, for my {wife}?"'), false); } v.lean[q.id] += 58; return tell(say(p, 'You asked {him} if {he} still lived in the same house. {He} said that {he} did. You said that it was a nice house.'), true); }
}
export const bribe = (w: World) => era(w, 140);
function count(c: Ctx, f: FirmV2, v: VoteV2) {
  const { w } = c, ayes = v.votes.filter((x) => x.aye).length, passed = ayes >= NEED, won = passed === (v.side === 'aye'), d = LAWS[v.law], marks: { good: boolean; t: string }[] = [], owed = f.promises.filter((p) => p.d === w.day); v.phase = 'end'; f.had[`law:${v.law}`] = w.day;
  if (passed) { if (v.down) f.laws = f.laws.filter((l) => l.key !== v.law); else f.laws.push({ key: v.law, since: w.day, by: v.side === 'aye' ? me(w).id : v.by ?? -1, ...(v.soft ? { soft: true } : {}) }); }
  if (won) { marks.push({ good: true, t: v.side === 'no' ? 'It isn\'t going to be the law' : v.down ? 'It isn\'t the law any more' : `It's the law from Monday${v.soft ? ', or the first half of it is' : ''}. ${d.does.replace(/\.$/, '')}` }); if (v.side === 'aye') { side(w, 'street', (d.street ?? 0) * (v.down ? -1 : 1)); me(w).standing = Math.min(100, me(w).standing + 2); } } else marks.push({ good: false, t: v.side === 'no' ? `It's the law from Monday. ${d.does.replace(/\.$/, '')}` : 'You can\'t bring it back for two years' });
  if (owed.length) marks.push({ good: false, t: owed.length === 1 ? `You owe ${nm(P(w, owed[0].id)!)} something` : `You owe something to ${owed.length} of them` });
  const lost = won ? undefined : [...v.votes].reverse().find((x) => x.aye !== (v.side === 'aye')), lp = lost && P(w, lost.id); note(w, passed ? `The council has voted, by ${ayes} to ${v.votes.length - ayes}. ${v.down ? `This is over: ${d.label.toLowerCase()}` : `${d.label}`}.` : `The council has said no, by ${v.votes.length - ayes} to ${ayes}, to this: ${d.label.toLowerCase()}.`, [me(w)], 3, true, passed ? 'The council says yes' : 'The council says no', 'law'); jot(w, `${d.label}: ${ayes} for it, ${v.votes.length - ayes} against.`);
  v.end = { won, marks, t: won ? `${ayes === 5 || ayes === 4 ? 'It was one vote. ' : ''}Nobody cheered. People don't, in there. They put their papers together, and somebody asked who had taken his pen. You went and stood on the steps outside, and the city was just the same, and it isn't the same.` : `${lp ? say(lp, `It was {name} who did it. {He} didn't look at you when {he} said it, and afterwards {he} went out by the other door.`) : 'They didn\'t look at you.'} There was a lot of coughing. You sat there until a man came to turn off the lamps.` };
}
/** It's settled without him. */
export function voteAlone(c: Ctx) { const f = firm(c.w); for (let g = 0; g < 14 && f.vote && f.vote.phase !== 'end'; g++) pressVote(c, { do: f.vote.phase === 'before' ? 'roll' : 'next' }); f.vote = undefined; }
export function voteView(w: World) {
  const f = firm(w), v = f.vote; if (!v) return null; const d = LAWS[v.law], by = v.by !== undefined ? P(w, v.by) : undefined;
  return {
    kind: 'vote' as const, year: yearOf(w.day), label: d.label, line: d.line, does: d.does, down: !!v.down, side: v.side, by: isAlive(by) ? { id: by.id } : undefined, left: v.left, phase: v.phase, soft: !!v.soft, last: v.last, news: v.news, need: NEED, bribe: bribe(w), rich: me(w).wealth >= bribe(w), can: leads(w, mine(w)), eye: v.eye, end: v.end, cares: KEYS.map((k) => ({ key: k, label: CARES[k].argue })), inRoom: f.nine.map((x) => x.id),
    nine: f.nine.map((x) => ({ id: x.id, clue: CARES[x.cares[0]].clues[x.id % 3], clue2: CARES[x.cares[1]].clues[(x.id >> 2) % 3], cares: x.known ? x.cares.map((k) => CARES[k].label) : undefined, want: WANTS[x.want].label, known: !!x.known, word: v.heard.find((h) => h.id === x.id)?.t, did: v.did[x.id] ?? [], off: !!x.off })),
    order: v.order, votes: v.votes, now: v.phase === 'roll' ? v.order[v.votes.length] : undefined,
  };
}
export const sponsor = (c: Ctx) => { const { w, rng } = c; return rng.pick(orgs(w, 1, 2).filter((o) => o !== mine(w) && free(w, boss(w, o)))); };
export const cost = (w: World, n: number) => $(era(w, n));
