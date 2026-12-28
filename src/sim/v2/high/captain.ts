// Being a captain: somebody above him has a line, and wants things for it. He can do them, say yes and do nothing, or say no. And he can
// keep a few of his men to himself, whose work nobody upstairs has been told about.
import { evOpt as opt, registerSpecs } from '../../events';
import { labelOf } from '../../jobs';
import { He, he, nm } from '../../text';
import { remember } from '../../world';
import type { Job, Outfit } from '../../types';
import { city, headOf, isPower, powers } from '../chairs/kit';
import { ASKS, CAUGHT_SLOW, NO, QC, SLOW, UNNOTICED, YES } from '../data/high';
import { rate } from '../regard';
import { hands } from '../trail';
import type { AskKind, AskV2 } from '../types';
import { acts, anew, boss, era, free, has, isAlive, lim, loyalty, me, members, mine, noise, offers, P, pay, raise, skill, tell, $, type Ctx, type Person, type World, type Z } from '../kit';
import { high, isCaptain, jobAgainst, jotHigh, say } from './kit';

const askOf = (w: World): AskV2 | undefined => { const a = w.v2?.high?.ask; return a && isAlive(P(w, a.by)) ? a : undefined; };
const names = (w: World, a: AskV2) => ({ n: P(w, a.by), m: P(w, a.m), x: a.o !== undefined ? w.outfits[a.o]?.name : undefined, v: a.sum ? $(a.sum) : undefined });
const mineToLend = (w: World) => hands(w).filter((p) => p.capo === w.player.charId && p.outfitId === mine(w)?.id);

/** What serves his line this season, and could be asked of a captain. */
export function want(c: Ctx, b: Person, o: Outfit, only?: AskKind): AskV2 | undefined {
  const { w, rng } = c, l = headOf(w, o)?.line, foe = l?.o !== undefined ? w.outfits[l.o] : undefined, x = foe && !foe.dissolved && isPower(w, foe) ? foe : undefined, at = (k: AskKind, days: number, more: Partial<AskV2> = {}): AskV2 => ({ k, by: b.id, since: w.day, due: w.day + days, ...more });
  const other = x ?? rng.pick(powers(w).filter((q) => q !== o)), ks: [AskKind, number][] = [['hit', x && l && ['hold', 'repay', 'swallow', 'deny'].includes(l.k) ? 5 : 0], ['hear', other ? 1.5 : 0], ['money', o.cash < era(w, 1500) ? 3 : 1.2], ['men', mineToLend(w).length >= 3 ? 1.2 : 0], ['still', l?.k === 'quiet' ? 5 : l?.k === 'court' ? 2 : 0.4]];
  const k = only ?? rng.weighted(ks, (q) => q[1])?.[0]; if (!k) return undefined;
  if (k === 'hit') { const y = x ?? other; if (!y) return undefined; const j = jobAgainst(c, y, b.id); return j ? at('hit', 75, { o: y.id, job: j.id }) : undefined; }
  if (k === 'hear') { const y = [x, ...rng.shuffle(powers(w).filter((q) => q !== o))].find((q) => q && headOf(w, q) && isAlive(boss(w, q))); return y ? at('hear', 80, { o: y.id, m: y.boss }) : undefined; }
  return k === 'money' ? at('money', 32, { sum: era(w, rng.int(24, 60) * 10) }) : k === 'men' ? at('men', 14) : at('still', 60);
}
export function month(c: Ctx) {
  const { w, rng } = c, h = high(w), o = mine(w), b = boss(w, o), p = me(w); if (h.ask && (!isCaptain(w) || !isAlive(P(w, h.ask.by)) || h.ask.by !== o?.boss)) h.ask = undefined;
  if (!isCaptain(w)) { if (h.own.length && (!o || o.boss === p.id)) h.own = []; return; } if (w.player.auto || !free(w, p) || !free(w, b)) return;
  h.own = h.own.filter((id) => isAlive(P(w, id)) && P(w, id)!.outfitId === o!.id);
  if (!h.ask && rng.chance(0.34)) { const a = want(c, b, o!); if (a) { h.ask = a; raise(c, 'v2_order', {}); return; } }
  if (h.own.length && !h.ownKnown && rng.chance(0.006 * h.own.length + 0.03 * (h.ownJobs ?? 0) + (has(b, 'paranoid') ? 0.03 : 0))) { h.ownJobs = 0; raise(c, 'v2_second', { by: b.id }); }
}
const over = (c: Ctx, a: AskV2, good: boolean, line: string) => {
  const { w } = c, h = high(w), b = P(w, a.by)!, p = me(w); h.ask = undefined; if (good) { h.kept++; p.standing = Math.min(100, p.standing + 4); remember(w, b.id, p.id, { kind: 'esteem', act: 'v2_did_as_asked', w: 10 }); rate(w, b, 5, 'talk', 'asked you for something, and got it.'); } else { h.broke++; p.standing = Math.max(0, p.standing - 4); remember(w, b.id, p.id, { kind: 'slight', act: 'v2_let_it_go', w: 9 }); }
  jotHigh(w, line); return line;
};
const kept = (c: Ctx, a: AskV2) => over(c, a, true, say(anew(c, `v2:kept:${a.k}`, ASKS[a.k].kept), names(c.w, a)));
const broke = (c: Ctx, a: AskV2) => over(c, a, false, say(anew(c, `v2:broke:${a.k}`, ASKS[a.k].broke), names(c.w, a)));
export function daily(c: Ctx) {
  const { w, rng } = c, a = askOf(w); if (!a || a.due > w.day || w.player.auto) return;
  if (a.k === 'still' && !a.loud) { tell(c, 'Two quiet months', kept(c, a)); return; }
  // he may not have been watching, if he was told yes
  if (a.slow && rng.chance(0.45)) { high(w).ask = undefined; jotHigh(w, say(UNNOTICED, names(w, a))); return; }
  const t = broke(c, a); tell(c, 'He was waiting for something', a.slow ? `${say(CAUGHT_SLOW, names(w, a))} ${t}` : t);
}
/** A job is over. It may be the one that he was asked for, or the noise that he was asked not to make. */
export function wanted(c: Ctx, job: Job, came: boolean, loud: boolean, x?: Outfit): string[] {
  const { w } = c, a = askOf(w); if (!a || !isCaptain(w)) return [];
  if (a.k === 'hit' && came && x && x.id === a.o) return [kept(c, a)];
  if (a.k === 'still' && loud && !a.loud) { a.loud = true; return [broke(c, a)]; }
  return [];
}
/** Work that was done only by the ones who keep it to themselves. */
export const offBooks = (w: World, job: Job): boolean => { const own = w.v2?.high?.own ?? []; return own.length > 0 && job.crew.length > 0 && isCaptain(w) && job.crew.every((id) => own.includes(id)); };
export function ownOver(c: Ctx, job: Job, came: boolean): string[] { const { w } = c; if (!offBooks(w, job) || job.leader !== w.player.charId) return []; const h = high(w); h.ownJobs = (h.ownJobs ?? 0) + 1; noise(w, mine(w), 'jobs', -4); return came ? [QC.took] : []; }

const A = (z: Z, ...k: AskKind[]) => { const a = askOf(z.w); return a && k.includes(a.k) ? a : undefined; };
/** Something about that boss which is still news. */
const heardOf = (w: World, a: AskV2) => Object.values(city(w).known[a.m ?? -1] ?? {}).some((r) => r && w.day - r.d < 300);
acts('as', {
  pay: { label: 'Take it to him', hint: 'In an envelope, before the day.', hours: 1, price: (z) => A(z, 'money')?.sum ?? 0, can: (z) => (A(z, 'money') ? undefined : ''), run: (z) => { const a = A(z, 'money')!; z.o!.cash += a.sum ?? 0; return kept(z.c, a); } },
  lend: { label: 'Send him two', hint: 'The two that you can spare.', hours: 1, can: (z) => (!A(z, 'men') ? '' : mineToLend(z.w).length < 2 ? 'You haven\'t got two.' : undefined), tip: 'You\'re without them for two months. He\'ll ask them what you\'re like to work for, and they\'ll tell him.', run: (z) => { const { w } = z, a = A(z, 'men')!, two = mineToLend(w).sort((x, y) => x.standing - y.standing).slice(0, 2); for (const p of two) p.away = { since: w.day, until: w.day + 60, why: 'a loan', where: 'the boss\'s wall' }; const low = two.find((p) => loyalty(w, p.id, z.me.id) < -5); if (low) remember(w, a.by, z.me.id, { kind: 'slight', act: 'v2_heard_from_mine', w: 5 }); return `${kept(z.c, a)}${low ? ` ${nm(low)} has been telling ${P(w, a.by)!.first} things about you, though.` : ''}`; } },
  tell: { label: 'Go and tell him what you\'ve heard', hint: 'What you know, and how you know it.', hours: 1, can: (z) => { const a = A(z, 'hear'); return !a ? '' : heardOf(z.w, a) ? undefined : 'You haven\'t heard anything new about that man. Ask about him, further down this page.'; }, run: (z) => kept(z.c, A(z, 'hear')!) },
  no: { label: 'Tell him that you won\'t', hint: 'To his face, before the day.', hours: 1, hard: true, can: (z) => (askOf(z.w) ? undefined : ''), tip: 'He won\'t like it. He\'ll like it better than finding out.', run: (z) => refuse(z.c) },
});
function refuse(c: Ctx): string { const { w } = c, a = askOf(w)!, b = P(w, a.by)!; high(w).ask = undefined; high(w).broke++; remember(w, b.id, me(w).id, { kind: 'slight', act: 'v2_told_him_no', w: has(b, 'proud') ? 10 : 5 }); me(w).standing = Math.max(0, me(w).standing - 2); const t = say(anew(c, 'v2:orderno', NO), names(w, a)); jotHigh(w, t); return t; }

acts('qc', {
  in: { label: 'Take one of them aside', hint: 'He works for you, and nobody else has been told.', hours: 1, can: (z) => (z.me.rank === 'capo' && isCaptain(z.w) ? undefined : ''), tip: 'When you go out with nobody but these, nothing goes up to the family and the police don\'t connect it with them. Your boss would give a lot to know. Every man that you add is another who could tell him.', subs: (z) => mineToLend(z.w).filter((p) => !high(z.w).own.includes(p.id)).sort((a, b) => loyalty(z.w, b.id, z.me.id) - loyalty(z.w, a.id, z.me.id)).slice(0, 10).map((p) => ({ key: String(p.id), label: nm(p), hint: loyalty(z.w, p.id, z.me.id) > 30 ? 'Would never say' : loyalty(z.w, p.id, z.me.id) > 5 ? 'Probably wouldn\'t say' : 'Might say' })), run: (z, _t, a) => { high(z.w).own.push(Number(a)); return say(anew(z.c, 'v2:qcin', QC.in), { n: P(z.w, Number(a)) }); } },
  out: { label: 'Put one back with the others', hint: 'He goes on the books again.', can: (z) => (high(z.w).own.length && isCaptain(z.w) ? undefined : ''), subs: (z) => high(z.w).own.map((id) => ({ key: String(id), label: nm(z.w.people[id]) })), run: (z, _t, a) => { const h = high(z.w); h.own = h.own.filter((id) => id !== Number(a)); return say(QC.out, { n: P(z.w, Number(a)) }); } },
});

export function wire() {
  registerSpecs({
    v2_order: {
      title: (c) => { const a = askOf(c.w); return a ? ASKS[a.k].label : 'Nothing'; }, text: (c) => { const a = askOf(c.w); return a ? `${say(anew(c, `v2:order:${a.k}`, ASKS[a.k].ask), names(c.w, a))}${a.k === 'hit' && a.job !== undefined ? ` “${labelOf(c.w.jobs!.find((j) => j.id === a.job)!)}” is on The Work page, if you can't think of anything better.` : ''}` : 'He has forgotten what he wanted.'; },
      options: () => [opt('yes', '"I\'ll see to it."', 'It\'s on The Chairs page, with the day on it.'), opt('slow', 'Say yes, and see how you feel', 'He may never ask. If he does, he\'ll know what you did.'), opt('no', '"I can\'t."', 'He won\'t like it.')], auto: () => 'yes',
      resolve: (c, _x, k) => { const a = askOf(c.w); if (!a) return 'He had forgotten by the Monday.'; if (k === 'no') return refuse(c); if (k === 'slow') { a.slow = true; return say(SLOW, names(c.w, a)); } return say(anew(c, 'v2:orderyes', YES), names(c.w, a)); },
    },
    v2_second: {
      title: () => 'How many men have you got?', text: (c, x) => say(anew(c, 'v2:second', QC.found), { n: P(c.w, Number(x.by)) }),
      options: (c, x) => [opt('his', '"They\'re yours, whenever you want them."', 'He\'ll use them. He\'ll also stop looking.'), opt('sorry', 'Break it up, and bring him something', `${$(era(c.w, 300))}, and a long face.`), opt('deny', '"Who told you that?"', `${skill(me(c.w), 'cunning') > 11 ? 'You\'re good at this.' : 'You aren\'t much good at this.'} ${He(P(c.w, Number(x.by)) ?? me(c.w))} may know already.`)], auto: () => 'sorry',
      resolve: (c, x, k) => {
        const { w, rng } = c, h = high(w), b = P(w, Number(x.by)), p = me(w); if (!isAlive(b)) return 'He never got the chance to ask you again.';
        if (k === 'his') { h.ownKnown = true; p.standing = Math.min(100, p.standing + 8); remember(w, b.id, p.id, { kind: 'esteem', act: 'v2_offered_them', w: 12 }); return `${nm(b)} was pleased, and tried not to be. "Good," ${he(b)} said. "Then I'll know whom to ask." Nobody will look for them now, and nothing that they do will be a secret from ${nm(b)}.`; }
        if (k === 'sorry') { h.own = []; pay(w, -Math.min(p.wealth, era(w, 300)), `${nm(b)}, to say that you were sorry`); remember(w, b.id, p.id, { kind: 'slight', act: 'v2_second_crew', w: 5 }); return `${nm(b)} took the envelope and patted your cheek, slightly harder than was needed. They're all back on the books.`; }
        if (rng.chance(lim(0.35 + (skill(p, 'cunning') - 8) * 0.05 + loyalty(w, b.id, p.id) / 250 - (has(b, 'paranoid') ? 0.15 : 0), 0.08, 0.9))) return `"My barber," ${nm(b)} said, and laughed, and let it go. The barber has had a bad week.`;
        remember(w, b.id, p.id, { kind: 'betrayal', act: 'v2_second_crew', w: 22 }); p.standing = Math.max(0, p.standing - 15); h.own = []; return `${nm(b)} told you their names, one by one, and what each of them liked to eat. Then ${he(b)} told you to go home.`;
      },
    },
  });
}
export function captainView(z: Z) {
  const { w } = z; if (!isCaptain(w)) return undefined; const h = high(w), a = askOf(w), n = a && names(w, a);
  return {
    boss: z.o!.boss, kept: h.kept, broke: h.broke, men: members(w, z.o!).filter((p) => p.capo === z.me.id).length,
    ask: a && n ? { label: ASKS[a.k].label, tip: ASKS[a.k].tip, what: say(ASKS[a.k].due, n), days: Math.max(0, a.due - w.day), slow: !!a.slow, job: a.job !== undefined && w.jobs?.some((j) => j.id === a.job && !j.done) ? labelOf(w.jobs.find((j) => j.id === a.job)!) : undefined } : undefined,
    own: [...h.own], ownKnown: !!h.ownKnown, acts: offers(z, 0, 'as.pay', 'as.lend', 'as.tell', 'as.no'), ownActs: offers(z, 0, 'qc.in', 'qc.out'),
  };
}
