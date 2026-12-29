// The day that everybody wants it back. There isn't enough: there never is, at any bank, and that's what a bank is. From ten until three he
// stands at the window. Each person in the line can be paid, or paid slowly, or talked to, and everybody else is watching how it goes.
import { boss, era, free, isAlive, lim, me, orgs, orgOf, P, pay, skill, yearOf, $, type Ctx, type Person, type World } from '../../kit';
import { nm } from '../../../text';
import { getRel, remember } from '../../../world';
import { somebody } from '../../../somebody';
import { pickBy, say } from '../kit';
import { BANK, owedTo } from './bank';
import { CAUSES, SAID, TRICKS, WHYS } from './data/window';
import type { BankV2, HeadV2, RunV2 } from './types';

export const LONG = 300;
export const why = (w: World) => { const y = yearOf(w.day), l = CAUSES.filter((x) => x.years[0] <= y && x.years[1] >= y); return (l.find((x) => x.years[1] - x.years[0] < 20) ?? l[0]).key; };
const clock = (m: number) => { const t = 600 + m, h = Math.floor(t / 60) % 12 || 12, q = t % 60; return `${h}.${String(q).padStart(2, '0')}`; };

function head(c: Ctx, b: BankV2, r: RunV2, id?: number): HeadV2 | undefined {
  const { w, rng } = c, had = new Set([...r.line.map((x) => x.id), ...r.said.filter((s) => s.startsWith('#')).map((s) => Number(s.slice(1)))]);
  const mine = id === undefined ? b.savers.find((s) => !had.has(s.id) && free(w, P(w, s.id))) : undefined, p = P(w, id ?? mine?.id) ?? somebody(c, { age: [19, 88] }, { not: [...had, b.who] }); if (!p || had.has(p.id)) return;
  const y = WHYS[(p.id + r.first) % WHYS.length], loan = b.loans.find((l) => l.id === p.id && l.end !== 'gone'), no = b.turned.find((x) => x.id === p.id), rel = getRel(w, p.id, b.who)?.mems.length ?? 0; r.said.push(`#${p.id}`);
  const sum = Math.max(era(w, 40), Math.round((mine ? mine.sum : owedTo(b) * (0.018 + rng.next() * 0.03)) / 10) * 10);
  return { id: p.id, sum, fear: lim(y.fear + rng.int(-10, 10) - (loan ? 22 : 0) + (no ? 20 : 0)), loud: y.loud, why: loan ? 'You lent {him} the money for something, once. {He} looks sorry to be here.' : no ? 'You wouldn\'t lend to {him}. {He} has come in {his} good coat.' : y.t, warm: y.warm + (loan ? 26 : 0) - (no ? 16 : 0) + Math.min(12, rel * 3) };
}
export function openRun(c: Ctx, b: BankV2, cause: string) {
  const r: RunV2 = { minute: 0, cash: Math.max(era(c.w, 500), b.vault), owed: owedTo(b), calm: 34 + b.name * 0.22, line: [], behind: 25 + Math.round(b.nerves / 8), tricks: [], vans: [], said: [], served: 0, sent: 0, cause, first: c.w.day }; b.run = r; b.morning = undefined;
  // nobody has ever had enough. Most of it is in the oven, and the boat, and the roof
  r.cash = Math.min(r.cash, r.owed * 0.36); b.vault = r.cash; fill(c, b, r); BANK.mark(c.w, 'run');
}
function fill(c: Ctx, b: BankV2, r: RunV2) { while (r.line.length < 6 && r.behind > 0) { const h = head(c, b, r); if (!h) { r.behind = 0; break; } r.line.push(h); r.behind--; } }
export const odds = (w: World, b: BankV2, h: HeadV2, r: RunV2, half = false) => lim(0.35 + (skill(me(w), 'presence') - 9) * 0.03 + (b.name / 100) * 0.2 + h.warm / 100 + (r.calm - 45) / 130 - (h.fear - 50) / 95 + (half ? 0.3 : 0), 0.04, 0.95);
const oddsSay = (n: number) => (n > 0.8 ? 'wants to believe you' : n > 0.6 ? 'might listen' : n > 0.4 ? 'could go either way' : n > 0.22 ? 'has made up {his} mind, nearly' : 'isn\'t going to listen');

function passes(c: Ctx, b: BankV2, r: RunV2, mins: number) {
  const was = r.minute; r.minute += mins; const n = Math.floor(r.minute / 20) - Math.floor(was / 20);
  for (let i = 0; i < n; i++) { r.behind += Math.max(0, Math.round((72 - r.calm) / 16 + c.rng.next())); r.calm = lim(r.calm - 0.9); if (r.calm > 72 && r.behind > 2) r.behind -= 1; }
  for (const v of r.vans.filter((x) => x.at <= r.minute)) { r.cash += v.sum; r.calm = lim(r.calm + 15); r.said.push(v.t); } r.vans = r.vans.filter((v) => v.at > r.minute); fill(c, b, r);
}
const tellRun = (r: RunV2, t: string) => { r.said.push(t); if (r.said.filter((x) => !x.startsWith('#')).length > 6) r.said.splice(r.said.findIndex((x) => !x.startsWith('#')), 1); return t; };

export function answer(c: Ctx, b: BankV2, arg: unknown): unknown {
  const { w, rng } = c, r = b.run!, x = arg as { do: string; key?: string }, h = r.line[0], p = h && P(w, h.id); if (x.do === 'home') { if (r.end) b.run = undefined; return; } if (r.end) return;
  if (x.do === 'shut') { finish(c, b, 'shut'); return r.end; }
  if (x.do === 'trick' && x.key) { const t = trick(c, b, r, x.key); check(c, b, r); return t; }
  if (!h || !p) { check(c, b, r); return; }
  const next = (how: string, t: string, mins: number) => { r.last = { id: h.id, how }; r.line.shift(); tellRun(r, say(p, t)); passes(c, b, r, mins); check(c, b, r); return { how, t: say(p, t) }; };
  const paid = (n: number) => { r.cash -= n; r.owed -= n; r.served++; const s = b.savers.find((q) => q.id === h.id); if (s) { s.sum -= n; if (s.sum < 1) b.savers = b.savers.filter((q) => q !== s); } else b.rest = Math.max(0, b.rest - n); };
  const line = (k: keyof typeof SAID) => pickBy(SAID[k], r.served + r.sent + h.id);
  if (x.do === 'pay' && r.cash >= h.sum) { paid(h.sum); r.calm = lim(r.calm + 1.6 + h.loud * 0.35); return next('pay', line('pay'), 8); }
  if (x.do === 'small' && r.cash >= h.sum) { paid(h.sum); r.calm = lim(r.calm - 2.4 - h.loud * 0.25); return next('small', line('small'), 21); }
  if (x.do === 'talk') {
    if (rng.chance(odds(w, b, h, r))) { r.sent++; r.calm = lim(r.calm + 1.6 + h.loud * 0.8); r.behind = Math.max(0, r.behind - Math.round(h.loud / 5)); remember(w, p.id, b.who, { kind: 'esteem', act: 'v2_l_believed', w: 12 }); return next('yes', line('yes'), 11); }
    r.calm = lim(r.calm - 2 - h.loud * 0.9); if (r.cash >= h.sum) paid(h.sum); else { finish(c, b, 'broke'); return { how: 'no', t: '' }; } return next('no', line('no'), 13);
  }
  if (x.do === 'half') { if (rng.chance(odds(w, b, h, r, true))) { if (r.cash < h.sum / 2) { finish(c, b, 'broke'); return; } paid(h.sum / 2); r.calm = lim(r.calm + 1 + h.loud * 0.3); return next('half', line('half'), 10); } r.calm = lim(r.calm - 1.5 - h.loud * 0.5); if (r.cash < h.sum) { finish(c, b, 'broke'); return; } paid(h.sum); return next('no', line('no'), 12); }
}
function check(c: Ctx, b: BankV2, r: RunV2) { if (r.end) return; if (r.minute >= LONG || (!r.line.length && !r.behind)) finish(c, b, 'open'); else if (r.cash < era(c.w, 20) && !r.vans.length) finish(c, b, 'broke'); }

/** Who'd be listened to: somebody he did right by. */
export function friend(w: World, b: BankV2): Person | undefined { const in_ = new Set(b.run?.line.map((h) => h.id)); return [...b.loans.filter((l) => l.good || l.end === 'paid').map((l) => l.id), ...b.savers.map((s) => s.id)].map((id) => P(w, id)).filter((p): p is Person => free(w, p) && !in_.has(p.id)).sort((a, q) => (getRel(w, q.id, b.who)?.mems.length ?? 0) - (getRel(w, a.id, b.who)?.mems.length ?? 0))[0]; }
export const suitcases = (w: World) => orgs(w, 1, 2).filter((o) => free(w, boss(w, o)) && boss(w, o)!.id !== me(w).id).sort((a, q) => Number(orgOf(w, q).hood === me(w).hood) - Number(orgOf(w, a).hood === me(w).hood))[0];
export function noTrick(w: World, b: BankV2, k: string): string | undefined { const r = b.run!; return r.tricks.includes(k) ? 'You\'ve done that.' : k === 'own' && me(w).wealth < era(w, 40) ? 'There\'s nothing in it.' : k === 'friend' && !friend(w, b) ? 'You can\'t think of anybody.' : k === 'case' && (b.suitcase || !suitcases(w)) ? 'There\'s nobody to ring.' : undefined; }
function trick(c: Ctx, b: BankV2, r: RunV2, k: string): string {
  const { w, rng } = c, t = TRICKS.find((x) => x.key === k); if (!t || noTrick(w, b, k)) return ''; r.tricks.push(k); let s = '';
  if (k === 'window') { const real = r.cash / Math.max(1, r.owed); if (rng.chance(lim(0.34 - real, 0.03, 0.3))) { r.calm = lim(r.calm - 15); s = '"That one\'s a crossword," said a small boy, with his nose on the glass. He was very proud of it. He showed everybody.'; } else { r.calm = lim(r.calm + 17); s = 'You built it up like a wall. They came to the window one at a time and stood in front of it, the way people stand in front of a saint. Three of them went home.'; r.behind = Math.max(0, r.behind - 3); } }
  if (k === 'phone') { if (rng.chance(lim(0.45 + b.name / 130 + (skill(me(w), 'acumen') - 9) * 0.03, 0.2, 0.95))) { const n = Math.round(r.owed * 0.11); r.vans.push({ at: r.minute + 125, sum: n, t: `The van came round the corner at ${clock(r.minute + 125)}. Two men carried it in, in bags, past everybody. One of the bags had a hole in it, and a dollar fell out, and nobody picked it up.` }); b.had.vanowed = (b.had.vanowed ?? 0) + n; s = `"I can let you have ${$(n)}," said the voice, "by about ${clock(r.minute + 125)}." There was a noise behind it. It had a line of its own.`; } else s = 'It rang for a long time. When somebody answered it, they said that Mr Hale was in a meeting. You could hear Mr Hale saying so.'; }
  if (k === 'own') { const n = Math.min(me(w).wealth, r.owed * 0.08); pay(w, -n, 'on the counter'); r.cash += n; r.calm = lim(r.calm + 8); s = `You put ${$(n)} on the counter, and wrote yourself out a slip for it, and waited in the line with the slip. It took four people to understand what you were doing, and then somebody took off his hat.`; }
  if (k === 'friend') { const p = friend(w, b)!; r.cash += era(w, 60); r.calm = lim(r.calm + 15); r.behind = Math.max(0, r.behind - 2); remember(w, me(w).id, p.id, { kind: 'debt', act: 'v2_l_walkedin', w: 20 }); s = `${nm(p)} came in by the front, past all of them, with ${say(p, '{his}')} hat on. "I'd like to put some in," ${say(p, '{he}')} said. It took a long time to count, because ${say(p, '{he}')} had brought it in quarters, and ${say(p, '{he}')} counted it out loud.`; }
  if (k === 'coffee') { r.calm = lim(r.calm + 7); s = 'There were forty cups, and no two were the same. They stopped talking about the other bank, and talked about the coffee, which was terrible.'; }
  if (k === 'case') { const o = suitcases(w)!, q = boss(w, o)!, n = Math.round(r.owed * 0.2); r.vans.push({ at: r.minute + 45, sum: n, t: 'There were two of them, with a suitcase each. They wiped their feet. They put it on the counter and one of them said "good afternoon" to the whole room, and the whole room said it back.' }); b.suitcase = { outfit: o.id, boss: q.id, sum: n }; s = `"How much?" said ${nm(q)}. You told ${say(q, '{him}')}. "I'll send it round," ${say(q, '{he}')} said. "No, no. Leave it in there. I haven't got anywhere better to keep it."`; }
  tellRun(r, s); passes(c, b, r, t.mins); return s;
}
export function finish(c: Ctx, b: BankV2, k: 'open' | 'shut' | 'broke') {
  const { w } = c, r = b.run!, marks: string[] = [], left = r.line.length + r.behind; b.vault = Math.max(0, r.cash);
  if (k === 'open') {
    BANK.talk(w, 34); b.nerves = 8; me(w).standing = lim(me(w).standing + 8); marks.push(`${r.served} went home with it, and ${r.sent} went home without it, because you asked them to`); const back = Math.round(r.owed * 0.12); b.vault += back; b.rest += back; marks.push(`By Friday ${$(back)} had come back in, some of it still wrapped in your own paper`);
    if (b.had.vanowed) { b.vault -= b.had.vanowed * 0.55; b.lost += b.had.vanowed * 0.05; delete b.had.vanowed; marks.push('The other bank has had the first half of its money back, and an apology for Mr Hale'); } if (b.suitcase) marks.push('There\'s a shelf in the safe that you don\'t look at'); b.vault = Math.max(0, b.vault); BANK.mark(w, 'stood'); BANK.jot(w, 'They came for all of it, and at three o\'clock you were still open.');
    r.end = { k, marks, t: left ? 'The clock in here has always been four minutes slow. You waited for it. Then you walked to the door, past everybody, and you didn\'t lock it. "We\'re open at ten tomorrow," you said. "We\'re open at ten every day." They looked at each other. One of them said that he had to be getting back anyway.' : 'There wasn\'t anybody left. You stood at the window with your hands on the counter, and there was a boy sweeping up, and it was ten past two.' }; return;
  }
  const hurt = [...r.line.map((h) => h.id), ...b.savers.map((s) => s.id)].filter((id, i, a) => a.indexOf(id) === i && isAlive(P(w, id))), share = k === 'shut' ? 0.55 : 0; const lost = owedTo(b) * (1 - share) * 0.6;
  for (const id of hurt) remember(w, id, b.who, { kind: k === 'shut' ? 'slight' : 'wound', act: 'v2_l_bust', w: k === 'shut' ? 16 : 30 });
  marks.push(`There were ${left} people still outside`); marks.push(`${$(lost)} of it is gone, and it was other people's`); if (b.suitcase) { marks.push('There was somebody else\'s in there too. He\'ll want it'); const q = P(w, b.suitcase.boss); if (q) { remember(w, q.id, b.who, { kind: 'slight', act: 'v2_l_bust', w: 24 }); } b.suitcase = undefined; }
  b.lost += lost; b.rest = era(w, 900); b.savers = []; b.vault = era(w, 500); b.name = Math.min(b.name * (k === 'shut' ? 0.45 : 0.2), 22); b.nerves = 30; b.asks = []; for (const l of b.loans) if (!l.end) { l.end = 'let'; l.ended = w.day; } delete b.had.vanowed; me(w).standing = Math.max(0, me(w).standing - (k === 'shut' ? 6 : 14)); BANK.mark(w, 'bust'); BANK.jot(w, 'The bank shut its doors.');
  r.end = { k, marks, t: k === 'shut' ? 'You turned the card round. It says "Closed", and it has always said that, on the one side. Nobody shouted. You\'d thought that they\'d shout. Everybody will get about half, and it\'ll take two years, and you\'ll write to each of them yourself.' : 'You put your hand in the drawer, and there was the wood at the bottom of it. The next one in the line watched your hand. You\'d been going to say something, and you couldn\'t remember how it began.\n\nThey let you keep the counter, and one window. You\'ll be able to open again, to lend very little, to people who never knew you.' };
}
/** Without him, the clerk does what a clerk would do. */
export function alone(c: Ctx, b: BankV2) { const r = b.run!; for (const k of ['window', 'coffee', 'friend', 'phone']) if (!r.end) { trick(c, b, r, k); check(c, b, r); } for (let i = 0; i < 80 && !r.end; i++) { const h = r.line[0]; if (!h) { check(c, b, r); break; } answer(c, b, { do: odds(c.w, b, h, r) > 0.55 ? 'talk' : r.cash > h.sum * 4 ? 'small' : 'half' }); } if (!r.end) finish(c, b, 'shut'); b.run = undefined; }
export function runView(w: World, b: BankV2) {
  const r = b.run!, h = r.line[0], p = h && P(w, h.id), f = friend(w, b);
  return { kind: 'run' as const, bank: b.bank, year: yearOf(w.day), clock: clock(Math.min(r.minute, LONG)), left: Math.max(0, LONG - r.minute), long: LONG, cash: Math.round(r.cash), owed: Math.round(r.owed), calm: Math.round(r.calm), behind: r.behind, cause: CAUSES.find((x) => x.key === r.cause)?.t ?? '', served: r.served, sent: r.sent, inRoom: r.line.map((x) => x.id),
    line: r.line.map((x) => ({ id: x.id, sum: x.sum, loud: x.loud, sent: x.fear })).map(({ sent: _s, ...x }) => x), at: h && p ? { id: h.id, sum: h.sum, why: say(p, h.why), loud: h.loud, talk: say(p, oddsSay(odds(w, b, h, r))), half: say(p, oddsSay(odds(w, b, h, r, true))), short: r.cash < h.sum } : undefined,
    said: r.said.filter((s) => !s.startsWith('#')).slice(-1)[0], vans: r.vans.map((v) => ({ at: clock(v.at), sum: Math.round(v.sum) })), tricks: TRICKS.map((t) => ({ key: t.key, label: t.key === 'friend' && f ? `Send for ${f.first} ${f.last}` : t.label, hint: t.hint, tip: t.tip, mins: t.mins, block: noTrick(w, b, t.key) })), end: r.end };
}
