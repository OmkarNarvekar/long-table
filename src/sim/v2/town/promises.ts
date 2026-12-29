// Promises are what politics is paid in. A promise is somebody's word, with a day on it. The player's are kept or broken by what he
// does. Other people's are given to him, and some of them turn out to have bad memories.
import { evOpt as opt, registerSpecs } from '../../events';
import { agree, He, he, nm } from '../../text';
import type { Job } from '../../types';
import { remember } from '../../world';
import { BROKE, CALLED_IN, KEPT, PAID_BACK, PROMISES, WELSHED } from '../data/town';
import { addFind, jobMade, learn } from '../heard';
import { findWork, labelOf } from '../../jobs';
import type { Pledge, PromiseKind, Question } from '../types';
import { acts, anew, era, free, has, isAlive, known, lim, loyalty, me, mine, nid, noise, P, pay, raise, tell, v2, $, type Ctx, type Person, type World, type Z } from '../kit';
import { near, openPledges, say, town, work } from './kit';
import { titleOf, sideOf, questionAt, answerOf } from './questions';
import { tell as story } from './tales';


/** The player gives his word. A job goes straight on his list. */
export function pledge(c: Ctx, who: Person, k: PromiseKind, more: Partial<Pledge> = {}): Pledge {
  const { w } = c, sum = more.sum ?? era(w, 120), q = more.q !== undefined ? questionAt(w, more.q) : undefined;
  const p: Pledge = { id: nid(w), who: who.id, mine: true, k, day: w.day, due: q && k === 'voice' ? q.due : w.day + (k === 'one' ? 9999 : 60), hood: who.hood, sum: k === 'money' ? sum : undefined, what: '', ...more };
  p.what = say(agree(PROMISES[k].what, who), w, { h: p.hood, sum, s: q ? `“${answerOf(w, q, p.side ?? 1)}”` : undefined }).replace(/^./, (x) => (k === 'money' ? x : x.toLowerCase())); if (k === 'voice' && q) { p.what = `to say “${answerOf(w, q, p.side ?? 1)}”, about “${titleOf(w, q)}”`; q.said = p.side; }
  if (k === 'job') { const j = findWork(c, who.hood); if (j) { jobMade(c, j); if (!(w.jobs ??= []).includes(j)) w.jobs.push(j); j.expires = Math.max(j.expires, p.due + 1); const f = work(w).faces[j.id]; if (f) { f.by = who.id; f.want = undefined; f.pr = p.id; } p.what = `to do “${labelOf(j)}”`; } else p.k = 'one', p.due = w.day + 9999, p.what = PROMISES.one.what; }
  town(w).promises.push(p); return p;
}
/** Somebody owes the player one. */
export function owed(c: Ctx, who: Person, why: string): Pledge | undefined {
  const { w } = c; if (!isAlive(who) || openPledges(w).some((p) => p.who === who.id && !p.mine)) return undefined; const p: Pledge = { id: nid(w), who: who.id, mine: false, k: 'one', day: w.day, due: w.day + 9999, what: why }; town(w).promises.push(p); return p;
}
/** How it ended, and who hears. */
export function close(c: Ctx, p: Pledge, how: 'kept' | 'broken' | 'let'): string {
  const { w } = c, who = P(w, p.who); if (p.over) return ''; p.over = { d: w.day, how }; const t = town(w); if (t.promises.length > 60) t.promises = t.promises.filter((x) => !x.over || w.day - x.over.d < 2000); if (!who || !isAlive(who) || how === 'let' || !p.mine) return '';
  const u = mine(w), kept = how === 'kept'; known(w, u, 0.5, kept ? 3 : -9); remember(w, who.id, me(w).id, kept ? { kind: 'debt', act: 'v2_kept_word', w: 14 } : { kind: 'betrayal', act: 'v2_broke_mine', w: 20 });
  story(c, { k: kept ? 'kept' : 'broke', what: kept ? `what was promised to ${nm(who)}` : `a promise to ${nm(who)}`, hood: who.hood, saw: who.id });
  return say(anew(c, `v2:${kept ? 'kept' : 'broke'}`, kept ? KEPT : BROKE), w, { n: who });
}
/** The question is settled: whoever was promised a voice on it has been counting. `side` is undefined if it came to nothing. */
export function settlePledges(c: Ctx, q: Question, side?: 1 | -1): string[] {
  const { w, rng } = c, out: string[] = [];
  for (const p of openPledges(w).filter((x) => x.q === q.id && x.k === 'voice')) { const s = side === undefined ? close(c, p, 'let') : close(c, p, q.said === p.side ? 'kept' : 'broken'); if (s) out.push(s); }
  // whoever got what he wanted, and saw the player get it for him, is in his debt
  if (side !== undefined && (q.hand ?? 0) * side > 8) { const s = q.ps.filter((x) => x.n * side > 60 && x.w >= 11 && isAlive(P(w, x.who)) && x.who !== me(w).id).sort((a, b) => b.w - a.w)[0], who = s && P(w, s.who); if (who && rng.chance(0.7) && owed(c, who, `for what you did about “${titleOf(w, q)}”`)) out.push(`${nm(who)} says that ${he(who)} owes you one.`); }
  return out;
}
export function jobKeeps(c: Ctx, job: Job, came: boolean): string[] {
  const { w } = c, f = work(w).faces[job.id], out: string[] = [];
  for (const p of openPledges(w).filter((x) => x.mine)) {
    if (p.k === 'job' && f?.pr === p.id) { if (came) out.push(close(c, p, 'kept')); else { const who = P(w, p.who); close(c, p, 'let'); if (who && isAlive(who)) out.push(`${nm(who)} knows that you tried. ${He(who)} has said so to several people, and what you tried, and how it went.`); } }
    if (p.k === 'quiet' && p.hood === job.hood && job.id !== f?.pr) out.push(close(c, p, 'broken'));
  }
  return out.filter(Boolean);
}
const WANT = ['money', 'man', 'silence'] as const;
export function daily(c: Ctx) {
  const { w, rng } = c, t = v2(w).town; if (!t || w.player.auto) return;
  for (const p of openPledges(w)) {
    const who = P(w, p.who); if (!isAlive(who)) { close(c, p, 'let'); continue; }
    if (p.mine && p.due <= w.day && p.k !== 'voice') { const s = close(c, p, p.k === 'quiet' ? 'kept' : 'broken'); if (s) tell(c, p.k === 'quiet' ? 'You said that you would' : 'You said that you would, and you didn\'t', s); }
    // he comes for it when he needs it
    if (p.mine && p.k === 'one' && !p.asked && w.day - p.day > 40 && w.day % 7 === 0 && !w.pending.length && free(w, who) && free(w, me(w)) && rng.chance(0.06)) { p.asked = true; raise(c, 'v2_called_in', { p: p.id, k: rng.pick(WANT), hood: rng.pick(w.hoods.filter((h) => h.id !== who.hood)).id, sum: Math.round(era(w, 90) / 5) * 5 }); }
  }
}

// ------------------------------------------------------------------ calling in what he's owed

const mineIs = (z: Z, t: number, m: boolean) => openPledges(z.w).find((p) => p.id === t && p.mine === m);
const good = (z: Z, who: Person) => lim(0.62 + loyalty(z.w, who.id, z.me.id) / 160 + (has(who, 'honest') ? 0.2 : 0) + (has(who, 'loyal') ? 0.12 : 0) - (has(who, 'twofaced') ? 0.3 : 0) - (has(who, 'greedy') ? 0.12 : 0), 0.15, 0.97);
acts('pr', {
  pay: { label: 'Take him the money', hint: 'In an envelope, before the day.', hours: 1, price: (z, t) => mineIs(z, t, true)?.sum ?? 0, can: (z, t) => (mineIs(z, t, true)?.k === 'money' ? undefined : ''), run: (z, t) => { const p = mineIs(z, t, true)!; const who = P(z.w, p.who); if (who) who.wealth += p.sum ?? 0; return close(z.c, p, 'kept'); } },
  off: { label: 'Tell him that you can\'t', hint: 'To his face, before the day. It\'s better than the other way.', hours: 1, hard: true, tip: 'It costs you some of your word, and half as much as if he\'d had to find out.', can: (z, t) => { const p = mineIs(z, t, true); return p && p.k !== 'one' ? undefined : ''; }, run: (z, t) => { const p = mineIs(z, t, true)!, who = P(z.w, p.who)!; close(z.c, p, 'let'); known(z.w, z.o, 0, -3); remember(z.w, who.id, z.me.id, { kind: 'slight', act: 'v2_broke_mine', w: 7 }); return `${nm(who)} said that ${he(who)} appreciated being told. ${He(who)} shut the door very gently.`; } },
  call: {
    label: 'Ask for what he owes you', hint: 'Once. Then you\'re even.', hours: 1, tip: 'He may do it, or he may have forgotten. An honest man remembers. So does somebody who likes you.', odds: (z, t) => { const p = mineIs(z, t, false), who = p && P(z.w, p.who); return who ? good(z, who) : 0; }, can: (z, t) => (mineIs(z, t, false) ? undefined : ''),
    subs: (z, t) => { const p = mineIs(z, t, false)!, qs = town(z.w).questions.filter((q) => { const s = sideOf(q, p.who); return s && q.said && s.n * q.said < 60 && near(z.w, q.hood); }); return [{ key: 'money', label: 'Money', hint: `${$(era(z.w, 140))}, if he's got it.` }, { key: 'work', label: 'A job that nobody else has heard of', hint: 'On his street, and he\'d know.' }, { key: 'hush', label: 'A word with the policeman', hint: 'They\'d stop looking so hard.' }, ...qs.map((q) => ({ key: `q${q.id}`, label: `His voice, on “${titleOf(z.w, q)}”`, hint: 'He\'d change his mind for you.' }))]; },
    run: (z, t, a) => {
      const { w, c, rng } = z, p = mineIs(z, t, false)!, who = P(w, p.who)!; if (!rng.chance(good(z, who))) { close(c, p, 'broken'); remember(w, z.me.id, who.id, { kind: 'slight', act: 'v2_welshed', w: 10 }); story(c, { k: 'broke', of: -2, who: who.id, what: 'a promise to you', hood: who.hood, saw: z.me.id }); return `${say(anew(c, 'v2:welshed', WELSHED), w, { n: who })} You can tell people about it. It's true.`; }
      close(c, p, 'kept'); const start = say(anew(c, 'v2:paid_back', PAID_BACK), w, { n: who });
      if (a === 'money') { const n = era(w, 140); pay(w, n, `${nm(who)}, who owed you one`); who.wealth -= n; return `${start} It was ${$(n)}, in very small notes.`; }
      if (a === 'work') { learn(w, who.hood, 12); const j = findWork(c, who.hood); if (j) { jobMade(c, j); if (!(w.jobs ??= []).includes(j)) w.jobs.push(j); j.expires = Math.max(j.expires, w.day + 60); j.mod = (j.mod ?? 0) + 0.1; const f = work(w).faces[j.id]; if (f) { f.by = who.id; f.known = true; f.seen = f.scenes.length; } return `${start} “${labelOf(j)}” is on The Work page, and ${he(who)} has told you everything that there is to know about it.`; } addFind(c, who.hood); return `${start} It's only a small thing. It's on The Work page.`; }
      if (a === 'hush') { noise(w, z.o, 'jobs', -14); for (const k of work(w).cases ?? []) k.hot = Math.max(0, k.hot - 25); return `${start} The policeman has a cousin, and ${nm(who)} was at school with the cousin.`; }
      const q = questionAt(w, Number(a.slice(1))), s = q && sideOf(q, p.who); if (q && s && q.said) { s.n = 90 * q.said; s.got = q.said; s.two = undefined; q.hand = (q.hand ?? 0) + s.w * q.said * 0.5; } return `${start} ${He(who)} will say “${q ? answerOf(w, q, q.said ?? 1) : 'yes'}”, and ${he(who)} has started telling people.`;
    },
  },
});
export function wire() {
  type K = keyof typeof CALLED_IN; const at = (c: Ctx, x: Record<string, unknown>) => town(c.w).promises.find((p) => p.id === Number(x.p)), names = (w: World, x: Record<string, unknown>, who?: Person) => ({ n: who, h: Number(x.hood), sum: Number(x.sum) });
  registerSpecs({
    v2_called_in: {
      title: (c, x) => anew(c, `v2:calledin:${String(x.k)}`, CALLED_IN[x.k as K].t), text: (c, x) => say(CALLED_IN[x.k as K].s, c.w, names(c.w, x, P(c.w, at(c, x)?.who))),
      options: (c, x) => [opt('yes', CALLED_IN[x.k as K].yes[0], say(CALLED_IN[x.k as K].yes[1], c.w, names(c.w, x)), x.k === 'money' && me(c.w).wealth < Number(x.sum) ? 'You haven\'t got it.' : undefined), opt('later', '"Ask me next month."', 'He\'ll ask. He\'ll be less nice about it.'), opt('no', '"I don\'t remember saying that."', 'You remember. So does he, and he\'ll tell people.')], auto: () => 'yes',
      resolve: (c, x, k) => {
        const { w } = c, p = at(c, x), who = p && P(w, p.who); if (!p || p.over || !isAlive(who)) return 'He never came back for the answer.';
        if (k === 'no') return close(c, p, 'broken'); if (k === 'later') { p.asked = false; p.day = w.day; known(w, mine(w), 0, -1); return `"Next month," said ${nm(who)}, and wrote it on ${who.sex === 'f' ? 'her' : 'his'} hand.`; }
        if (x.k === 'money') { pay(w, -Number(x.sum), `${nm(who)}, for a favour owed`); who.wealth += Number(x.sum); } else noise(w, mine(w), 'jobs', x.k === 'man' ? 5 : 3); return `${say(CALLED_IN[x.k as K].did, w, names(w, x, who))} ${close(c, p, 'kept')}`;
      },
    },
  });
}
export function pledgesView(z: Z) {
  const { w } = z, row = (p: Pledge) => ({ id: p.id, who: p.who, k: p.k, label: agree(PROMISES[p.k].label, P(w, p.who)), tip: agree(PROMISES[p.k].tip, P(w, p.who)), what: p.what, days: p.due - w.day > 5000 ? undefined : Math.max(0, p.due - w.day), over: p.over?.how }), all = openPledges(w), gone = town(w).promises.filter((p) => p.over && p.over.how !== 'let');
  return { given: all.filter((p) => p.mine).map(row), owed: all.filter((p) => !p.mine).map(row), kept: gone.filter((p) => p.mine && p.over!.how === 'kept').length, broken: gone.filter((p) => p.mine && p.over!.how === 'broken').length, past: gone.slice(-8).reverse().map(row) };
}
