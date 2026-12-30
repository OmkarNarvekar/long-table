// Where he stands when it happens. He can be there, he can give it to a man, or he can only let it be known, and somebody else will find
// the man. Each step back is safer, and leaves one more person who could name him. If the police take one of them they start up the ladder.
import { JOB, type JobDef } from '../../data/jobs';
import { murder } from '../../acts';
import { canSend, labelOf, leaderFit, sendOn, sendPlan } from '../../jobs';
import { addHeat, casesAgainst, openCase } from '../../law';
import { jail } from '../../prison';
import { moveSentiment } from '../../street';
import { nm } from '../../text';
import { remember } from '../../world';
import type { Job } from '../../types';
import { CAME, FAMILY, GONE_AWAY, HOMESICK, LAWYER, MESSED, PIECE, QUIET, SENT_OFF, STOOD_UP, SURE, TAKEN, TALKED, YOU } from '../data/high';
import { moveGood } from '../day/kit';
import { jobAt, work } from '../heard';
import { townJobOver } from '../town/page';
import { hands } from '../trail';
import type { Ladder } from '../types';
import { acts, anew, era, free, has, heeds, isAlive, isInside, known, lim, loyalty, me, mine, nid, noise, offers, orgOf, orgs, P, pay, skill, teach, tell, $, type Ctx, type Person, type World, type Z } from '../kit';
import { flip, flipActs, high, hitOf, hurt, jotHigh, say } from './kit';
import { landed } from './line';

/** His own men who could be given it, the likeliest first. */
export function doers(w: World, def: JobDef, not?: number): Person[] {
  const o = mine(w); if (!o) return [];
  return hands(w).filter((p) => p.outfitId === o.id && p.id !== not).map((p) => ({ p, n: leaderFit(p, def) + p.standing / 400 })).sort((a, b) => b.n - a.n).slice(0, 6).map((x) => x.p);
}
/** Who could carry the words: people who say little, and are near him. */
const carriers = (w: World): Person[] => hands(w).filter((p) => p.outfitId === mine(w)?.id).sort((a, b) => skill(b, 'discretion') + rankOf(b) - skill(a, 'discretion') - rankOf(a)).slice(0, 5);
const rankOf = (p: Person) => ({ underboss: 6, consigliere: 6, capo: 3 }[p.rank as string] ?? 0);
const open = (z: Z, t: number) => { const j = jobAt(z.w, t); return j && j.started === undefined && !j.done && j.leader === z.me.id && !j.score && canSend(z.w, z.me) ? j : undefined; };
const word = (p: number) => (p > 0.72 ? 'should manage it' : p > 0.55 ? 'would probably manage it' : p > 0.4 ? 'might manage it' : 'would be out of his depth');
const hers = (p: Person, s: string) => (p.sex === 'f' ? s.replace(/\bhis\b/g, 'her').replace(/\bhim\b/g, 'her').replace(/\bhe\b/g, 'she') : s);
acts('up', {
  send: {
    label: 'Give it to one of your men', hint: 'You choose who. You stay at home.', hours: 1, tip: 'You\'re nowhere near it, and a fifth of what\'s left comes up to you. It counts for you just as it would if you\'d gone. If he\'s caught, he knows who sent him.',
    can: (z, t) => { const j = open(z, t); return !j ? '' : doers(z.w, JOB[j.def]).length ? undefined : 'You\'ve nobody free to give it to.'; },
    subs: (z, t) => { const j = open(z, t)!; return doers(z.w, JOB[j.def]).flatMap((p) => { const n = sendPlan(z.w, j, [p.id]); return n ? [{ key: String(p.id), label: nm(p), hint: hers(p, `He ${word(n.odds.p)}. ${heeds(z.w, p, z.me) > 60 ? 'He wouldn\'t say who sent him.' : heeds(z.w, p, z.me) > 35 ? 'He might say who sent him, if they asked for long enough.' : 'He\'d say who sent him.'}`) }] : []; }); },
    run: (z, t, a) => { const r = sendOn(z.c, t, [Number(a)]); if (jobAt(z.w, t)?.started !== undefined) high(z.w).sent[t] = { day: z.w.day }; return r; },
  },
  word: {
    label: 'Only let it be known', hint: 'You say it to somebody, and he finds the man.', hours: 1, tip: 'Whoever does it has never spoken to you. You only pick who carries the words. He keeps a tenth of what comes up, he chooses the man himself, and he\'s the only one who could name you.',
    can: (z, t) => { const j = open(z, t); return !j ? '' : hands(z.w).filter((p) => p.outfitId === z.o?.id).length > 1 ? undefined : 'It takes two people, and you haven\'t got two.'; },
    subs: (z) => carriers(z.w).map((p) => ({ key: String(p.id), label: nm(p), hint: hers(p, skill(p, 'discretion') > 12 ? 'He never says anything.' : skill(p, 'discretion') > 8 ? 'He\'s careful, on the whole.' : 'He talks in his sleep.') })),
    run: (z, t, a) => {
      const via = z.w.people[Number(a)], j = open(z, t)!, r = sendOn(z.c, t, doers(z.w, JOB[j.def], via.id).map((p) => p.id)); if (j.started === undefined) return r;
      high(z.w).sent[t] = { via: via.id, day: z.w.day }; return `You told ${nm(via)} a story about it, over dominoes, and said what a pity it was that nobody would. ${nm(via)} moved a domino. ${nm(z.w.people[j.leader])} will do it, and has never heard you mention it.`;
    },
  },
});

/** Whoever loses by it minds as much when he wasn't there, though they may not know whom to mind about. */
function minded(c: Ctx, job: Job, came: boolean, loud: boolean): string[] {
  const { w, rng } = c, f = work(w).faces[job.id], o = mine(w), lead = P(w, job.leader), loser = P(w, f?.loser); if (!f || !came || !o) return [];
  if (f.whose === 'own') { moveGood(w, job.hood, loud ? -7 : -3); if (loser && isAlive(loser) && lead) { remember(w, loser.id, lead.id, { kind: 'slight', act: 'v2_robbed_me', w: 12 }); return [`${nm(loser)} knows whose man that was.`]; } }
  if (f.whose === 'coming') { known(w, o, 1, 3); moveSentiment(w, job.hood, o.id, 4, 1); }
  if (f.whose === 'nobody') known(w, o, 0.5, 1);
  const x = hitOf(w, job); if (!x || x === o) return []; x.cash = Math.max(0, x.cash - Math.min(x.cash * 0.3, job.take ?? 0));
  if (rng.chance(loud ? 0.7 : 0.2)) { hurt(x, o, 11); return [`${x.name.replace(/^the /, 'The ')} know who sent him.`]; }
  const it = rng.weighted(orgs(w).filter((q) => q !== x && q !== o), (q) => (q.turf.includes(job.hood) ? 5 : 1) + (x.grudges?.[q.id] ?? 0) / 5); if (it) { hurt(x, it, 9); return [`${x.name.replace(/^the /, 'The ')} think that it was ${it.name}.`]; } return [];
}
/** One that he sent somebody on is over. */
export function sentOver(c: Ctx, job: Job, caught: Person[]): string | undefined {
  const { w, rng } = c; if (!w.v2 || w.player.auto) return undefined;
  const h = high(w), s = h.sent[job.id], p = w.people[job.leader], via = P(w, s?.via), came = job.result === 'clean' || job.result === 'messy', loud = job.result !== 'clean', out: string[] = []; delete h.sent[job.id];
  const got = job.byTake ?? 0, piece = came && via && got > 0 ? Math.round(got * 0.1) : 0;
  out.push(say(anew(c, came ? 'v2:sentok' : 'v2:sentbad', came ? CAME : MESSED), { n: p, v: $(got) }));
  if (piece) { pay(w, -piece, `${nm(via!)}, for passing it on`); via!.wealth += piece; out.push(say(PIECE, { n: via, v: $(piece) })); }
  out.push(...minded(c, job, came, loud), ...landed(c, job, came, loud), ...townJobOver(c, job, came, loud, loud ? 60 : 12));
  if (caught.some((x) => x.id === p.id) || (loud && JOB[job.def].danger > 0.08 && rng.chance(0.12))) { ladder(c, p, via, labelOf(job), job.hood); out.push(say(anew(c, 'v2:taken', TAKEN), { n: p })); }
  return out.join(' ');
}
/** They have somebody. Above him there may be another, and above that one there's the player. */
export function ladder(c: Ctx, p: Person, via: Person | undefined, label: string, hood: number): Ladder {
  const { w, rng } = c, l: Ladder = { id: nid(w), label, hood, rungs: [p.id, ...(via && via.id !== p.id ? [via.id] : [])], at: 0, next: w.day + rng.int(18, 32), held: 0, since: w.day, log: [] };
  high(w).ladders.push(l); if (!isInside(w, p) && isAlive(p)) jail(c, p, 0.5, 'being asked about something');
  teach(c, 'ladder', 'Who can name you', 'You weren\'t there, and nobody can say that you were. But somebody told him to go, and he knows who. They\'ll ask him every few weeks. If he says a name they go and get that one, and ask him. At the top of it there\'s you. You\'ll find it on The Work page, and there\'s something to be done about every step.'); return l;
}
const note = (w: World, l: Ladder, t: string) => { l.log.push({ d: w.day, t }); if (l.log.length > 8) l.log.shift(); };
const end = (w: World, l: Ladder) => { const h = high(w); h.ladders = h.ladders.filter((x) => x !== l); };
const now = (w: World, l: Ladder) => P(w, l.rungs[l.at]);
/** How likely it is that he says it, each time that he is asked. */
export function talks(w: World, l: Ladder): number {
  const p = now(w, l); if (!p) return 0; const up = P(w, l.rungs[l.at + 1]) ?? me(w);
  return lim(0.6 - heeds(w, p, up) / 220 - loyalty(w, p.id, up.id) / 420 + (has(p, 'coward') ? 0.14 : 0) + (has(p, 'greedy') ? 0.05 : 0) + (has(p, 'drinker') || has(p, 'addict') ? 0.06 : 0) - (has(p, 'made') ? 0.05 : 0) - (has(p, 'proud') ? 0.04 : 0) - (l.fam ? 0.12 : 0) - (l.law ? 0.1 : 0), 0.02, 0.75);
}
export function ask(c: Ctx, l: Ladder) {
  const { w, rng } = c, p = now(w, l), o = mine(w); if (!isAlive(p)) { note(w, l, 'He can\'t be asked now.'); end(w, l); return; }
  l.next = w.day + rng.int(20, 38);
  if (!rng.chance(talks(w, l))) {
    if (++l.held >= 3) { const top = me(w); remember(w, top.id, p.id, { kind: 'debt', act: 'v2_never_said', w: 20 }); remember(w, p.id, top.id, { kind: 'debt', act: 'v2_waited', w: 6 }); end(w, l); const t = say(anew(c, 'v2:stood:up', STOOD_UP), { n: p }); jotHigh(w, t); tell(c, anew(c, 'v2:stood:up:title', ['They\'ve stopped asking', 'Nobody said your name']), t); return; }
    note(w, l, say(anew(c, 'v2:quietman', QUIET), { n: p })); return;
  }
  const up = P(w, l.rungs[l.at + 1]); l.held = 0; l.fam = l.law = undefined;
  if (l.at + 1 < l.rungs.length) {
    if (!free(w, up)) { const t = say(anew(c, 'v2:gone:away', GONE_AWAY), { n: p, m: up }); note(w, l, t); end(w, l); tell(c, anew(c, 'v2:gone:away:title', ['An empty flat', 'Nobody was at home']), t); return; }
    l.at++; remember(w, up.id, p.id, { kind: 'betrayal', act: 'informed', w: 18 }); jail(c, up, 0.5, 'being asked about something'); const t = say(anew(c, 'v2:talked', TALKED), { n: p, m: up }); note(w, l, t); tell(c, `They've come for ${up.first}`, `${t} That's one step nearer to you.`); return;
  }
  remember(w, me(w).id, p.id, { kind: 'betrayal', act: 'informed', w: 26 }); addHeat(me(w), 22); noise(w, o, 'jobs', 14); if (o && !casesAgainst(w, o.id).length) openCase(c, 'police', o, `what ${nm(p)} said about “${l.label}”`);
  end(w, l); const t = say(anew(c, 'v2:said:you', YOU), { n: p }); jotHigh(w, t); tell(c, `${p.first} has said your name`, `${t} It was about “${l.label}”.`);
}
export const week = (c: Ctx) => { const { w } = c, h = high(w); if (w.player.auto) { h.ladders = []; return; } for (const l of [...h.ladders]) { if (l.next <= w.day || !isAlive(now(w, l))) ask(c, l); } for (const k of Object.keys(h.sent)) if (w.day - h.sent[Number(k)].day > 500) delete h.sent[Number(k)]; };

// ------------------------------------------------------------------ what can be done about each step

const L = (z: Z, t: number) => high(z.w).ladders.find((l) => l.id === t), nextUp = (z: Z, l: Ladder) => P(z.w, l.rungs[l.at + 1]) as Person | undefined;
/** Who would see to it, if somebody had to. */
const hard = (z: Z, not: Person) => hands(z.w).filter((p) => p.id !== not.id && p.outfitId === z.o?.id && !has(p, 'merciful')).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0];
const goes = (z: Z, p: Person) => lim(0.3 + heeds(z.w, p, z.me) / 110 - (has(p, 'proud') ? 0.12 : 0), 0.1, 0.97);
acts('ld', {
  fam: { label: 'Look after his family', hint: 'Every Friday, until this is over.', hours: 1, price: (z) => era(z.w, 70), can: (z, t) => { const l = L(z, t); return !l ? '' : l.fam ? 'It\'s being done.' : undefined; }, tip: 'A man whose rent is paid has more patience with policemen. It helps every time that he\'s asked.', run: (z, t) => { const l = L(z, t)!, p = now(z.w, l)!; l.fam = true; remember(z.w, p.id, z.me.id, { kind: 'debt', act: 'v2_fed_mine', w: 12 }); const s = say(anew(z.c, 'v2:fam', FAMILY), { n: p }); note(z.w, l, s); return s; } },
  law: { label: 'Send him a lawyer', hint: 'One who\'ll sit next to him and cough.', hours: 1, price: (z) => era(z.w, 240), can: (z, t) => { const l = L(z, t); return !l ? '' : !z.o || orgOf(z.w, z.o).tier > 2 ? 'That kind of lawyer works for bigger people.' : l.law ? 'He\'s got one.' : undefined; }, tip: 'He\'s less likely to say anything while there\'s somebody there to stop him.', run: (z, t) => { const l = L(z, t)!, p = now(z.w, l)!; l.law = true; const s = say(LAWYER, { n: p }); note(z.w, l, s); return s; } },
  away: { label: (z, t) => { const l = L(z, t), p = l && nextUp(z, l); return `Send ${p?.first ?? 'him'} away before they get that far`; }, hint: 'If they get his name, there\'ll be nobody behind it.', hours: 1, price: (z) => era(z.w, 45), can: (z, t) => { const l = L(z, t), p = l && nextUp(z, l); return !p ? '' : !free(z.w, p) ? 'He has gone already.' : undefined; }, odds: (z, t) => goes(z, nextUp(z, L(z, t)!)!), tip: 'The one between you and the man they\'ve got. With him out of the city, it stops there. You\'re without him for four months.',
    run: (z, t) => { const l = L(z, t)!, p = nextUp(z, l)!; if (!z.rng.chance(goes(z, p))) return say(HOMESICK, { n: p }); p.away = { since: z.w.day, until: z.w.day + 120, why: 'his health', where: 'an uncle who keeps bees' }; const s = say(SENT_OFF, { n: p }); note(z.w, l, s); return s; } },
  sure: { label: (z, t) => { const l = L(z, t), p = l && nextUp(z, l); return `Make sure of ${p?.first ?? 'him'}`; }, hint: 'He knows only you. Nobody could ask him anything.', hours: 2, hard: true, can: (z, t) => { const l = L(z, t), p = l && nextUp(z, l); return !p || !free(z.w, p) ? '' : !hard(z, p) ? 'You\'ve nobody who\'d do it.' : undefined; }, tip: 'He\'s dead, and the ladder is a step short. Somebody has to do it, and that one knows. The rest of your men will work out who carried your words, and what he got for it.',
    run: (z, t) => { const { w, c } = z, l = L(z, t)!, p = nextUp(z, l)!, k = hard(z, p); murder(c, k, p, { reason: 'he knew who had said it' }); if (isAlive(w.people[p.id])) return 'He wasn\'t there. He may have been told.'; for (const q of hands(w).filter((q) => q.id !== k.id).slice(0, 14)) if (loyalty(w, q.id, p.id) > 5 || z.rng.chance(0.4)) remember(w, q.id, z.me.id, { kind: 'slight', act: 'v2_his_own', w: 9 }); end(w, l); const s = say(anew(c, 'v2:sure', SURE), { n: p, m: k }); jotHigh(w, s); return s; } },
});
export const laddersView = (z: Z) => high(z.w).ladders.map((l) => { const n = talks(z.w, l); return { id: l.id, label: l.label, hood: z.w.hoods[l.hood].name, at: l.at, rungs: [...l.rungs], days: Math.max(0, l.next - z.w.day), held: l.held, n: Math.round(n * 100), word: flip(now(z.w, l), n > 0.4 ? 'He\'s going to say it' : n > 0.24 ? 'He might say it' : n > 0.12 ? 'He\'s holding out' : 'He\'d sooner die'), log: [...l.log].reverse().slice(0, 3), acts: [...flipActs(now(z.w, l), offers(z, l.id, 'ld.fam', 'ld.law')), ...flipActs(P(z.w, l.rungs[l.at + 1]), offers(z, l.id, 'ld.away', 'ld.sure'))] }; });
