// The lawyer: a start that belongs to nobody, the sub-director that brings what happens to somebody who practises, and the month. The table is
// in table.ts, the day that a paper is read out in reading.ts, the jury in panel.ts, and whoever is on the stairs in callers.ts.
import { heard, unheard } from '../../again';
import { FIRST } from '../../data/names';
import { Card } from '../../cards/card';
import { director, SubDirector, type Pitch, type Scene, type StandIn } from '../../director';
import { Caller, type Offer } from '../../directors/caller';
import { makePerson, pickFirst, type NewGameOpts } from '../../gen';
import { beginLife } from '../../paths';
import { somebody } from '../../somebody';
import { He, he, him, his, nm } from '../../text';
import { age, bumpGen, isInside, kinWord, remember } from '../../world';
import { addHeat } from '../../law';
import { CROOKED } from '../crooked';
import { addPay } from '../openly';
import { list as docket } from '../court/letters';
import { casesNow } from '../court/state';
import { acts, bornTo, era, free, isAlive, lim, me, mine, P, pay, raise, v2, yearOf, $, type Ctx, type Part, type World } from '../kit';
import { gameOf } from '../small';
import { caseCaller, opponent, paperCaller, stairs } from './callers';
import { DECK, ERRANDS, SENT, TUESDAYS, wants, type LawCard } from './data/deck';
import { paperOf } from './data/papers';
import { call, pressPanel, seatable } from './panel';
import { arrive, dueNow, pressReading, unread } from './reading';
import { byClerk, press, sit, tell_ } from './table';
import { barred, inForce, inPractice, jot, ownPractice, practiceOf, practises, rung, secrets, talk } from './state';
import type { PracticeV2 } from './types';
import { practiceView, tableView } from './view';

// ---------------------------------------------------------------- what happens

/** Something that waits for a quiet month, and is told only while he keeps to it. */
export class Visit extends Card {
  constructor(readonly key: string, readonly d: LawCard) { super(`v2_p_${key}`, { ...d, needs: ['practises law', ...(d.needs ?? [])] }); }
  open_({ w }: Ctx): boolean { const y = yearOf(w.day), last = practiceOf(w)!.had[`d:${this.key}`]; return (!this.d.years || (y >= this.d.years[0] && y <= this.d.years[1])) && (last === undefined || w.day - last > (this.d.every ?? 40) * 30.44) && this.needs.every((f) => f.holds(w)) && (this.d.when?.(w) ?? true); }
}
export const VISITS = Object.entries(DECK).map(([k, d]) => new Visit(k, d));
const LETTERS = Object.entries(SENT).map(([k, d]) => new Card(`v2_p_${k}`, d));
/** One of them, today, if the city has the people for it. */
export function visit(c: Ctx, key: string): boolean { const x = VISITS.find((q) => q.key === key), cast = x && director.office.fill(c, x); return !!x && !!cast && director.bring(c, x.id, cast, true); }
/** The Bar has taken it off the wall. Until then nobody new can come up the stairs. */
export const shutUntil = (w: World) => { const d = practiceOf(w)?.had.shut; return d !== undefined && d > w.day ? d : undefined; };

const NOT_HIS: StandIn = { takes: (c, s) => ownPractice(c.w) && (CROOKED.test(s.id) || s.id === 'v2_client') };
class Chambers extends SubDirector {
  readonly name = 'the lawyer';
  scenes(): Scene[] { return [...VISITS, ...LETTERS]; }
  standIns(): StandIn[] { return [NOT_HIS]; }
  ready({ w }: Ctx) { const b = practiceOf(w); return practises(w) && free(w, me(w)) && !inPractice(w) && w.day - b!.since > 90 && w.day - (b!.had.visit ?? -99) > 60; }
  pitches(c: Ctx): Pitch[] { return VISITS.filter((x) => x.open_(c)).map((x) => ({ scene: x, weight: x.weight(c) * 2.4, matters: 0.6, ...(x.key === 'tuesday' ? { given: { what: unheard(c, 'p:tuesday', TUESDAYS) } } : {}) })); }
  chosen({ w }: Ctx, p: Pitch) { const b = practiceOf(w)!, what = p.given?.what; b.had.visit = w.day; b.had[`d:${(p.scene as Visit).key}`] = w.day; if (what !== undefined) heard(w, 'p:tuesday', TUESDAYS, String(what)); }
}

// ---------------------------------------------------------------- the start, and the months

export const fresh = (w: World): PracticeV2 => ({ since: w.day, who: w.player.charId, name: 8, bar: 4, small: 3, waiting: [], deals: [], told: [], foes: [], clerks: [], seen: [], had: {}, held: 0, read: 0, log: [], reached: [] });
/** The first one is a lease, because everybody knows what a lease is. */
export function openDoor(c: Ctx) { const { w } = c, b = v2(w).practice = fresh(w); opponent(c); for (const x of [paperCaller(c, 'lease'), paperCaller(c)]) if (x) b.waiting.push({ ...x, until: w.day + 80 }); }
const womens = (t: string | undefined) => !!t && Object.values(FIRST).some((x) => x.f.some((q) => q.toLowerCase() === t.trim().toLowerCase()));
function start(c: Ctx, o: NewGameOpts, year?: number) {
  beginLife(c, { path: 'boat', heritage: o.heritage ?? 'italian', firstName: o.firstName, houseName: o.houseName }, year);
  const { w, rng } = c, p = me(w), f = o.firstName ? womens(o.firstName) : rng.chance(0.4); w.pending = []; p.born -= Math.round(8.2 * 365); p.role = 'lawyer'; p.traits = p.traits.filter((t) => t !== 'offtheboat'); if (!p.traits.includes('collegeman')) p.traits.push('collegeman');
  if (f) { p.sex = 'f'; if (!o.firstName) p.first = pickFirst(c, p.heritage, 'f', [], p.houseId); }
  p.skills.cunning = Math.max(p.skills.cunning, 11); p.skills.presence = Math.max(p.skills.presence, 10); p.skills.discretion = Math.max(p.skills.discretion, 9); p.standing = 6; p.ambition = { kind: 'legit', since: w.day }; p.wealth = era(w, 190);
  const kin = Object.values(w.people).filter((q) => isAlive(q) && q.houseId === p.houseId), mother = makePerson(c, { sex: 'f', age: Math.max(...kin.map((q) => age(w, q))) + rng.int(19, 26), heritage: p.heritage, houseId: p.houseId, last: p.last, hood: p.hood, tier: 'full', role: 'homemaker' });
  for (const q of bornTo(kin)) { q.mother = mother.id; mother.children.push(q.id); }
  bumpGen(w); v2(w).start = 'law'; gameOf(w).quiet = w.day + 1; /* nobody asks somebody like this to climb over a wall */ openDoor(c); raise(c, 'v2_p_begin', {}, true);
}
/** What has been signed comes due on its own day. */
function daily(c: Ctx) {
  const { w } = c, b = practiceOf(w); if (!b || !practises(w)) return; const q = dueNow(w); if (!q) return;
  if (w.player.auto || !free(w, me(w))) { q.x.done = true; if (q.d.until < 0) q.d.until = w.day; if (isAlive(P(w, q.d.client)) || paperOf(q.d.paper).def.death) unread(c, q.d, q.x.key); return; }
  if (!inPractice(w) && director.clear(w) && w.day - (b.had.read ?? -99) >= 25 && arrive(c)) b.had.read = w.day;
}
export const wages = (w: World) => (practiceOf(w)?.clerks.length ?? 0) * era(w, 28);
export const rent = (w: World) => era(w, 10 + rung(w) * 11);
export const smallRoom = (w: World) => 5 + (practiceOf(w)?.clerks ?? []).reduce((a, x) => a + 4 + Math.round(x.craft / 14), 0);
/** What comes in every month without his having to think: letters, signatures, the family's telephone, and a robe on Tuesdays. */
export const month = (w: World) => { const b = practiceOf(w)!; return (shutUntil(w) ? 0 : b.small * era(w, 7) + (b.family?.fee ?? 0) + (b.had.bench !== undefined ? era(w, 60) : 0)) - rent(w) - wages(w); };
function ends(c: Ctx) { const { w } = c, b = practiceOf(w)!; for (const d of b.deals) if (d.until >= 0 && d.until <= w.day && !b.had[`q:${d.id}`]) { b.had[`q:${d.id}`] = 1; if (!d.past.length && paperOf(d.paper).def.quiet) { talk(w, 2); jot(w, tell_(w, d, paperOf(d.paper).def.quiet)); } } for (const k of Object.keys(b.had)) if (k.startsWith('q:') && !b.deals.some((d) => d.id === Number(k.slice(2)))) delete b.had[k]; }
/** Whoever has something to ask of a lawyer this month: somebody off a jury, whoever is on the other end of the telephone, or a man with a robe. */
function asking(c: Ctx): Offer[] {
  const { w, rng } = c, b = practiceOf(w), p = me(w), out: Offer[] = []; if (!b || !practises(w) || !free(w, p) || inPractice(w)) return out;
  const j = b.reached.find((x) => w.day - x.d > 260 && free(w, P(w, x.id))); if (j && rng.chance(0.1)) out.push({ kind: 'v2_p_juror', with: { who: j.id, for: j.for }, taken: () => { b.reached = b.reached.filter((x) => x !== j); } });
  const f = b.family, top = f && P(w, f.boss);
  if (f && top && top.id !== p.id && isAlive(top) && !isInside(w, top)) {
    if (p.outfitId === null && f.trust > 72 && w.day - f.since > 1500 && !b.had.chair && rng.chance(0.22)) out.push({ kind: 'v2_p_chair', with: { who: top.id }, weight: 2, matters: 0.8, taken: () => { b.had.chair = w.day; } });
    if (w.day - (b.had.work ?? -999) > 190 && rng.chance(0.26)) { const what = unheard(c, 'p:errand', ERRANDS); for (const kind of ['v2_p_company', 'v2_p_errand']) out.push({ kind, with: { who: top.id, ...(kind === 'v2_p_errand' ? { what } : {}) }, taken: () => { b.had.work = w.day; if (kind === 'v2_p_errand') heard(w, 'p:errand', ERRANDS, what); } }); }
  }
  if (!f && b.name >= 26 && w.day - b.since > 450 && w.day - (b.had.family ?? -9999) > 1800 && (b.had.asked ?? 0) < 3 && rng.chance(0.28)) { const big = P(w, (mine(w) ?? wants(w))?.boss); if (big && big.id !== p.id && isAlive(big)) out.push({ kind: 'v2_p_family', with: { who: big.id }, matters: 0.8, taken: () => { b.had.family = w.day; b.had.asked = (b.had.asked ?? 0) + 1; } }); }
  if (!f && b.name >= 74 && b.had.bench === undefined && p.outfitId === null && w.day - (b.had.robe ?? -9999) > 2400 && rng.chance(0.17)) out.push({ kind: 'v2_p_bench', matters: 0.8, taken: () => { b.had.robe = w.day; } });
  return out;
}
/** Not in with the visits above, which are always there to be had: these have thrown their own dice, and ask louder. */
const LAW_CALLS = new Caller('whoever wants a lawyer', { offers: asking });
function monthly(c: Ctx) {
  const { w, rng } = c, p = me(w); let b = practiceOf(w);
  // a lawyer who came in by another door has a room too
  if (!b && p?.role === 'lawyer' && !w.player.auto) { openDoor(c); return; }
  if (!b) return;
  if (b.who !== p.id) { if (w.player.auto) b.who = p.id; else if (!b.had[`heir:${p.id}`]) { b.had[`heir:${p.id}`] = w.day; b.table = b.reading = b.panel = undefined; raise(c, 'v2_p_heir', { dead: b.who }); } return; }
  if (!free(w, p)) return; b = practiceOf(w)!;
  b.bar = lim(b.bar - 0.55); b.clerks = b.clerks.filter((x) => isAlive(P(w, x.id))); for (const x of b.clerks) x.craft = Math.min(100, x.craft + 0.6); ends(c); const shut = shutUntil(w);
  if (!shut) { b.small = Math.min(smallRoom(w), Math.max(2, b.small + (rng.next() * 100 < b.name + 20 ? 1 : -1))); if (!inPractice(w)) stairs(c); } const net = month(w); pay(w, net, 'the practice');
  if (b.family) { const top = w.outfits[b.family.outfit]; if (!top || top.dissolved) b.family = undefined; else if (top.boss !== undefined && top.boss !== b.family.boss && isAlive(P(w, top.boss))) { b.family.boss = top.boss!; b.family.trust = lim(b.family.trust - 12); jot(w, `There's a new voice on the telephone. It's ${nm(P(w, top.boss)!)}.`); } else if (b.family.trust < 6) { b.family = undefined; jot(w, 'The telephone was taken out, by the same man.'); } }
  if (w.player.auto) { if (!inPractice(w)) for (const x of [...b.waiting]) { if (x.kind === 'paper') byClerk(c, x); else { take(c, x.id); } } return; }
  if (inPractice(w)) return;
  // the Bar sits when it sits, but it doesn't push in on a morning that is full already
  if (b.bar > 62 && w.day - (b.had.bar ?? -999) > 400 && b.foes.length && !director.full(w)) { b.had.bar = w.day; raise(c, 'v2_p_bar', { who: b.foes.slice().sort((x, y) => y.lost - x.lost)[0].id }); }
  if (b.had.bench !== undefined && (b.family || b.bar > 50 || p.outfitId !== null)) { delete b.had.bench; jot(w, 'Somebody came for the robe. They were very polite about it.'); }
}

// ---------------------------------------------------------------- what can be pressed

/** Somebody has been picked up, and he says that he'll do it. Now and then they know more than they ought to. */
export function take(c: Ctx, id: number, truth?: boolean) {
  const { w, rng } = c, b = practiceOf(w)!, x = b.waiting.find((q) => q.id === id)!, p = P(w, x.who)!; b.waiting = b.waiting.filter((q) => q !== x);
  docket(c, { key: 'client', who: x.who, job: x.job, years: x.years ?? 2, crime: x.words.crime ?? 'something in a warehouse', hood: x.hood, fee: x.fee, did: x.did }, { grade: 0, self: true, scene: 'v2_trial' }); b.had.cases = (b.had.cases ?? 0) + 1;
  const d = P(w, x.did); if (d && !w.player.auto && isAlive(d) && (truth ?? rng.chance(0.4))) raise(c, 'v2_p_truth', { who: p.id, did: d.id, kin: kinWord(w, me(w), d) ?? '', crime: x.words.crime ?? '' }); return p;
}
export function hire(c: Ctx) { const { w, rng } = c, b = practiceOf(w)!, p = somebody(c, { roles: ['clerk', 'teacher', 'student', 'seamstress'], age: [18, 34] }, { not: b.clerks.map((x) => x.id) }) ?? makePerson(c, { sex: rng.chance(0.5) ? 'f' : 'm', age: rng.int(19, 28), heritage: me(w).heritage, houseId: me(w).houseId, last: me(w).last, hood: me(w).hood, tier: 'full', role: 'clerk' }); p.role = 'clerk'; b.clerks.push({ id: p.id, craft: 8 + rng.int(0, 20) }); return p; }
const caller = (w: World, t: number) => practiceOf(w)?.waiting.find((x) => x.id === t), room = (w: World) => (shutUntil(w) ? `Not until ${yearOf(shutUntil(w)!)}. There's a clean square on the wall.` : undefined);
acts('pr', {
  sit: { label: 'Sit down at the table', hint: 'You, them, and whoever the other side has sent. The clock waits for you.', hours: 3, tip: 'You\'ll change what the other side has written, a line at a time. Each change costs you some of their patience, and more if it\'s a line that they\'re afraid of. That\'s how you find out what they know.', can: (z, t) => (caller(z.w, t)?.kind !== 'paper' ? '' : room(z.w)), run: (z, t) => { sit(z.c, caller(z.w, t)!); return ''; } },
  clerk: { label: 'Let a clerk do it', hint: 'Out of the book of forms. You\'ll be paid, and it\'ll have your name on it.', tip: 'It\'s done today, without you. A clerk asks for a few small things and nobody minds. If something happens to it later, you\'ll be the one who has to read it out.', can: (z, t) => (caller(z.w, t)?.kind !== 'paper' || !practiceOf(z.w)?.clerks.length ? '' : room(z.w)), run: (z, t) => { const r = byClerk(z.c, caller(z.w, t)!); return r.signed ? `${nm(r.who)} was out again in twenty minutes, with a copy. It looked very neat.` : 'They didn\'t like the clerk, and they\'ve gone somewhere else.'; } },
  take: { label: 'Take the case', hint: (z, t) => `${$(caller(z.w, t)?.fee ?? 0)} if you win, and a third of it if you don't. It'll be heard in a few weeks.`, hours: 1, tip: 'You\'ll stand up in the courtroom yourself. Before that you can help to choose the jury.', can: (z, t) => (caller(z.w, t)?.kind !== 'case' ? '' : casesNow(z.w).docket.filter((d) => d.self).length >= 2 ? 'You\'ve got two on the list already.' : room(z.w)), run: (z, t) => { const p = take(z.c, t); return `${nm(p)} asked if ${he(p)} ought to bring anything. You said a clean shirt.`; } },
  no: { label: 'Send them to somebody else', hint: 'There are other lawyers. Whoever they go to will write it their own way.', can: (z, t) => (caller(z.w, t) ? undefined : ''), run: (z, t) => { const b = practiceOf(z.w)!, x = caller(z.w, t)!, p = P(z.w, x.who)!; b.waiting = b.waiting.filter((q) => q !== x); return `${nm(p)} thanked you, and looked at your certificate on the way out, and then at the damp.`; } },
  jury: { label: 'Help to choose the jury', hint: 'Nine of them have been sent a letter. Six will sit.', hours: 2, tip: 'You can ask a few of them something, and send three home. The ones who stay start the day thinking whatever they think already. The other side chooses the other six.', can: (z, t) => (!practises(z.w) || !seatable(z.c, t) ? '' : undefined), run: (z, t) => { call(z.c, t); return ''; } },
  hire: { label: 'Take on a clerk', hint: 'Somebody young, who can spell. More people can wait, and the dull ones needn\'t wait for you.', price: (z) => era(z.w, 32), hours: 2, tip: 'A clerk writes the ordinary letters, and can write an agreement out of the book when you don\'t want to. They get better by themselves, and faster if you teach them. A good one gets you one more question at the table.', can: (z) => (room(z.w) ?? ((practiceOf(z.w)?.clerks.length ?? 0) > rung(z.w) ? 'You haven\'t got the work for another one yet.' : undefined)), run: (z) => { const p = hire(z.c); return `${nm(p)} starts on Monday. ${He(p)} has already corrected the sign on the door.`; } },
  part: { label: 'Let a clerk go', hint: 'You\'d write them a letter to show to people.', can: (z) => (practiceOf(z.w)?.clerks.length ? undefined : ''), subs: (z) => practiceOf(z.w)!.clerks.map((x) => ({ key: String(x.id), label: nm(P(z.w, x.id)!) })), run: (z, _t, a) => { const b = practiceOf(z.w)!, p = P(z.w, Number(a))!; b.clerks = b.clerks.filter((x) => x.id !== p.id); remember(z.w, p.id, z.me.id, { kind: 'slight', act: 'v2_law_walked', w: 8 }); return `${He(p)} read the letter through, and asked if ${he(p)} could change one word.`; } },
  steps: { label: 'Sit on the courthouse steps', hint: 'Somebody always comes out crying, or comes out needing something written down.', hours: 2, tip: 'One more person comes up your stairs, if there\'s a chair for them.', can: (z) => (room(z.w) ?? (z.w.day - (practiceOf(z.w)?.had.steps ?? -99) < 45 ? 'You were only just there.' : (practiceOf(z.w)?.waiting.length ?? 0) >= 5 ? 'There are enough of them on the stairs.' : undefined)), run: (z) => { const b = practiceOf(z.w)!, x = (z.rng.chance(0.35) && !b.waiting.some((q) => q.kind === 'case') ? caseCaller(z.c, true) : undefined) ?? paperCaller(z.c); b.had.steps = z.w.day; if (!x) return 'It rained, and nobody stopped.'; b.waiting.push(x); return `You gave ${nm(P(z.w, x.who)!)} your handkerchief, and then your card.`; } },
  told: {
    label: 'Use what you were told', hint: 'It was said with the door shut. You can only do this once.', hard: true, tip: 'A lawyer can\'t repeat what a client says. It\'s nearly the only rule that there is, and the Bar hears about it.', can: (z, t) => (secrets(z.w).some((x) => x.id === t) ? undefined : ''),
    subs: (z) => [{ key: 'warn', label: 'Tell them that somebody knows', hint: 'They\'d never forget it. Whoever told you would never forgive it.' }, { key: 'police', label: 'Let the prosecutor find out', hint: 'They\'d go after them. The next time that you\'re across a room, the prosecutor will remember.' }, ...(practiceOf(z.w)!.family ? [{ key: 'family', label: 'Say it on the telephone', hint: 'They\'d think more of you.' }] : []), { key: 'burn', label: 'Forget it', hint: 'Nobody will ever know that you did.' }],
    run: (z, t, a) => {
      const { w } = z, b = practiceOf(w)!, x = b.told.find((q) => q.id === t)!, p = P(w, x.about)!, from = P(w, x.by); x.used = w.day; const sore = () => { if (from && isAlive(from) && from.id !== p.id) remember(w, from.id, z.me.id, { kind: 'slight', act: 'v2_law_talked', w: 16 }); };
      if (a === 'burn') { b.bar = lim(b.bar - 4); return 'You sat there for a while, and forgot it. It took you most of the afternoon.'; }
      if (a === 'warn') { barred(w, 9); sore(); remember(w, p.id, z.me.id, { kind: 'debt', act: 'v2_law_warned', w: 20 }); return `${nm(p)} asked you who. You said that you couldn't say. ${He(p)} looked at you, and you saw ${him(p)} work it out.`; }
      sore(); barred(w, a === 'police' ? 16 : 10); addHeat(p, a === 'police' ? 40 : 10); remember(w, p.id, z.me.id, { kind: 'slight', act: 'v2_law_told', w: a === 'police' ? 34 : 18 }); if (a === 'police') { addHeat(z.me, -14); talk(w, -4); return `It was a very short conversation. The prosecutor wrote down ${his(p)} name, and offered you a mint.`; }
      if (b.family) b.family.trust = lim(b.family.trust + 16); return '"I didn\'t know that," said the voice on the telephone. You could hear it being written down.';
    },
  },
  leave: { label: 'Have the telephone taken out', hint: 'You wouldn\'t be their lawyer any more.', hard: true, can: (z) => (practiceOf(z.w)?.family && z.me.outfitId === null ? undefined : ''), run: (z) => { const b = practiceOf(z.w)!, p = P(z.w, b.family!.boss); if (p) remember(z.w, p.id, z.me.id, { kind: 'slight', act: 'v2_law_walked', w: b.family!.trust > 50 ? 22 : 14 }); b.family = undefined; b.bar = lim(b.bar - 6); return 'A man came for it. He wound the wire round his hand, all the way down the stairs, and you could hear him counting.'; } },
});

export const lawBrief = (w: World) => (practises(w) ? { on: ownPractice(w), open: inPractice(w), waiting: practiceOf(w)!.waiting.length } : undefined);
function command(c: Ctx, arg: unknown) { const b = practiceOf(c.w); return b?.panel ? pressPanel(c, arg) : b?.reading ? pressReading(c, arg) : press(c, arg); }
export const practice: Part = {
  key: 'practice', wire: () => { director.hire(new Chambers(), LAW_CALLS); addPay((w) => (practises(w) ? [{ t: 'A lawyer\'s practice', n: Math.max(0, month(w) + era(w, 25 + (practiceOf(w)!.name / 100) * 60)) }] : [])); },
  begin: (c, o, year) => { if ((o.path as string) !== 'law') return false; start(c, o, year); return true; }, day: daily, month: monthly,
  pages: { practice: practiceView, practicetable: tableView }, commands: { practice: command }, holding: inPractice,
  keep: (w) => { const b = practiceOf(w); return b ? [b.who, ...b.waiting.flatMap((x) => [x.who, ...(x.other !== undefined ? [x.other] : [])]), ...b.deals.flatMap((d) => [d.client, d.other, d.foe]), ...b.told.flatMap((x) => [x.by, x.about]), ...b.foes.map((x) => x.id), ...b.clerks.map((x) => x.id), ...b.reached.map((x) => x.id), ...(b.family ? [b.family.boss] : []), ...(b.table ? [b.table.client, b.table.other, b.table.foe] : []), ...(b.panel ? b.panel.chairs.map((x) => x.id) : []), ...Object.keys(b.had).filter((k) => k.startsWith('ruin:')).map((k) => Number(k.slice(5)))] : []; },
};

