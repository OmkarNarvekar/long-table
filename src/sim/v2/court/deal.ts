// Deals a case: who the witness is, what he says, which line of it is a lie, why, and which papers are in the envelope. Everybody and every
// place in it is found by the casting office, and every piece is chosen by asking the pieces themselves.
import { nm } from '../../text';
import { heard } from './word';
import { casesNow } from './state';
import { counselName } from './lawyer';

import type { Cast } from '../../director';
import { seatsOf } from '../../seats';
import { makeThing, thing } from '../../things';
import { me, nid, P, type Ctx } from '../kit';
import { jobOf } from './state';
import { CLOCKS, CLAIMS, PAPERS } from './data/papers';
import { TURNS } from './data/turns';
import { COMMON, NATURES } from './data/natures';
import { HABITS } from './data/habits';
import { HIS_OWN, MOTIVES, extras, motive } from './data/motives';
import { FEW_HOURS, WORKPLACE } from './data/words';
import { WRINKLES } from './data/wrinkles';
import { fill, num, yearIn, type Claim, type Facts, type Motive } from './kit';
import { matterOf } from './matters';
import { nearest } from './near';
import type { CaseV2, DocketV2, KnowsV2, PaperV2 } from './types';

const MOST = 6; // papers in the envelope
const mix = <T,>(c: Ctx, xs: readonly T[]) => c.rng.shuffle([...xs]);
/** What this prosecutor knows of the player. The habit is his for as long as he lives. */
export function knowsOf(c: Ctx, da: number): KnowsV2 {
  const { w } = c, k = casesNow(w).knows, you = me(w).id, had = k[da];
  if (had) { if (had.of !== you) { had.of = you; had.note = had.slip = undefined; had.faced = Math.min(1, had.faced); had.won = 0; } return had; }
  const y = yearIn(w.day), hs = HABITS.all.filter((h) => y <= (h.to ?? 9999)); return (k[da] = { of: you, faced: 0, won: 0, asked: {}, used: {}, habit: hs[da % hs.length].key });
}
/** The same nature every time: the first of his traits that has one, or else it is in his bones. */
export function natureOf(c: Ctx, id: number): string { const p = c.w.people[id]; for (const t of p.traits) { const n = COMMON.find((x) => x.traits.includes(t)); if (n) return n.key; } return COMMON[(id * 7) % COMMON.length].key; }
/** The one that hasn't been seen for longest, out of those that would do. */
const rested = <T extends { key: string }>(c: Ctx, xs: readonly T[], seen: string[]): T | undefined => { const o = mix(c, xs); return o.sort((a, b) => seen.lastIndexOf(a.key) - seen.lastIndexOf(b.key))[0]; };
const saw = (seen: string[], k: string, most: number) => { seen.push(k); if (seen.length > most) seen.shift(); };

function open(c: Ctx, d: DocketV2, cast: Cast, da: number): { f: Facts; s: CaseV2; k: KnowsV2 } {
  const { w, rng } = c, m = d.matter, job = jobOf(w, 'job' in m ? m.job : undefined), k = knowsOf(c, da), judge = P(w, seatsOf(w).find((s) => s.kind === 'judge' && s.key === 'sessions')?.holder), at = w.venues.find((v) => v.id === Number(cast.at));
  const night = Math.min(w.day - 8, job?.due ?? w.day - rng.int(30, 70)), did = m.key === 'client' ? m.did : rng.pick((job ? [job.leader, ...job.crew] : []).filter((x) => x !== m.who && x !== w.player.charId && P(w, x)?.died === undefined));
  const f: Facts = { w: Number(cast.witness), c: m.who, x: Number(cast.other), da, judge: judge && judge.died === undefined ? judge.id : undefined, b: did, day: night, T: 1200 + rng.int(0, 12) * 10, dark: true, clock: '', at: at?.name ?? 'the drugstore', street: at?.street ?? 'Tallow Street', work: WORKPLACE[w.people[Number(cast.witness)].role] ?? FEW_HOURS[Number(cast.witness) % FEW_HOURS.length], crime: m.crime, theft: (job?.take ?? 0) > 0, own: m.who === w.player.charId, formal: m.key === 'charge', habit: k.habit! };
  f.k = nearest(w, w.people[f.w], [f.c, f.x, f.b, f.da, f.judge])?.id;
  f.clock = rng.pick(CLOCKS.all.filter((x) => x.suits(w, f))).key;
  const law = d.self ? { name: '', grade: Math.min(2, Math.max(0, Math.floor((me(w).skills.cunning - 8) / 3))), self: true } : { name: counselName(w, d.grade), grade: d.grade, self: false };
  const past = casesNow(w).past.length, weigh = matterOf(m).weighs(c, m), per = Math.max(3, 4 + law.grade + (past < 2 ? 1 : 0) + weigh.asks + Number(heard(d)));
  const s: CaseV2 = {
    id: nid(w), matter: m, scene: d.scene, f, day: w.day, law, nature: 'fair', notes: [], lines: [], papers: [], reasons: [], stage: 'before', round: 1, shut: [], pointed: false, fright: 0, nerve: 4,
    left: per, per, hints: 1 + law.grade, jury: Math.max(1, Math.min(d.seated ? 6 : 5, (past < 2 ? 3 : k.faced < 4 ? 2 : 1) + weigh.jury + Number(heard(d)) + (d.seated ?? 0))), broke: 0, tries: 0, wary: [],
  };
  if (weigh.note) s.notes.push(weigh.note);
  if (d.seated !== undefined) s.notes.push(d.seated > 0 ? 'You chose half of the jury yourself. Two or three of them have already nodded to you.' : 'You chose half of the jury yourself, and none of them has looked at you.');
  if (heard(d)) s.notes.push(`${nm(w.people[d.help!])} has had a word with somebody. The judge said good morning to you.`);
  return { f, s, k };
}

/** An ordinary case, with a witness from the neighbourhood. */
export function deal(c: Ctx, d: DocketV2, cast: Cast, da: number): CaseV2 | undefined {
  const { w, rng } = c, seen = casesNow(w).seen, past = casesNow(w).past, { f, s, k } = open(c, d, cast, da), say = (t: string, more = {}) => fill(w, f, t, { clocksays: CLOCKS.get(f.clock).says, home: w.hoods[w.people[f.c].hood].name, mark: HABITS.get(f.habit).mark, ...more });
  // the day itself. The first two are as plain as they come
  const odd = past.length < 2 || !rng.chance(0.8) ? undefined : rng.weighted(WRINKLES.all.filter((x) => x.suits(w, f)), (x) => x.weight(c, s) * (seen.wrinkles.includes(x.key) ? 0.3 : 1));
  s.nature = odd?.honest ? 'fair' : natureOf(c, f.w); s.nerve = NATURES.get(s.nature).nerve;
  s.lines = (Object.keys(CLAIMS) as Claim[]).map((key) => ({ key, t: say(CLAIMS[key]) }));
  // a prosecutor who has seen the same paper twice gets to it first
  if (k.faced >= 4) { const [top] = Object.entries(k.used).sort((a, b) => b[1] - a[1]); if (top && top[1] >= 2) { s.gone = top[0]; k.used[top[0]] = 0; } }
  const fit = PAPERS.all.filter((p) => p.key !== s.gone && p.suits(w, f)), paper = (key: string, name: string, text: string, doors: readonly PaperV2['doors'][number][], use: PaperV2['use'], hand?: boolean): PaperV2 => ({ key, name, text, doors: [...doors], use, hand });
  const dealt: PaperV2[] = [];
  if (!odd?.honest) {
    const lately = past.slice(-1)[0]?.how, p = rested(c, fit.filter((q) => q.breaks !== lately || rng.chance(0.3)), seen.papers) ?? fit[0]; if (!p) return undefined;
    const t = rested(c, TURNS.all.filter((q) => q.after === p.breaks && q.suits(w, f)), seen.turns)!;
    const true_ = odd?.motive ? { m: motive(odd.motive), o: MOTIVES.get(odd.motive).so(c, f)?.o } : (() => {
      const xs = MOTIVES.all.flatMap((m) => { const so = m.so(c, f); return so && so.weight > 0 ? [{ m, o: so.o, n: so.weight * (seen.motives.includes(m.key) ? 0.25 : 1) }] : []; }), x = rng.weighted(xs, (q) => q.n); return x;
    })(); if (!true_) return undefined;
    s.lie = p.breaks; s.paper = p.key; s.turn = t.key; s.motive = true_.m.key; f.o = true_.o; s.second = say(t.says);
    true_.m.made(c, f);
    dealt.push(paper(p.key, p.name, say(p.proves), p.doors, 'first'), paper(t.key, t.name, say(t.proves), t.doors, 'second'), paper(true_.m.key, true_.m.paper.name, say(true_.m.paper.text, extras(w, f)), [], 'why', true_.m.paper.hand));
    s.reasons = reasons(c, f, true_.m, MOTIVES.all);
    saw(seen.papers, p.key, 8); saw(seen.turns, t.key, 6); saw(seen.motives, true_.m.key, 3);
  }
  // the rest of the envelope. Nothing in it touches the line that is a lie
  for (const p of mix(c, fit)) { if (dealt.length >= MOST) break; if (dealt.some((q) => q.key === p.key) || p.breaks === s.lie) continue; dealt.push(paper(p.key, p.name, say(rng.pick(p.idle)), p.doors, 'none')); }
  s.papers = mix(c, dealt);
  if (odd) { s.wrinkle = odd.key; const n = odd.note(c, s); if (n) s.notes.push(n); odd.dealt(c, s); saw(seen.wrinkles, odd.key, 4); }
  if (d.from !== undefined) s.notes.push('This is what came of another case. A name was said out loud, and it was this one.');
  watched(s, k, w.people[da].last);
  if (s.gone) s.notes.push(`You've leaned on the ${PAPERS.get(s.gone).name.toLowerCase()} before, so ${w.people[da].last} got to it first. There isn't one today.`);
  return s;
}
/** The truth, and two others that it could have been. */
function reasons(c: Ctx, f: Facts, m: Motive, from: readonly Motive[]) {
  const o = f.o, out = [{ key: m.key, o, b: f.b }];
  for (const x of mix(c, from)) { if (out.length > 2) break; if (x === m || x.key === 'coached') continue; const could = x.could(c, f); if (could && (could.o === undefined || !out.some((q) => q.o === could.o))) out.push({ key: x.key, o: could.o, b: f.b }); }
  return mix(c, out);
}
/** He has watched the player work, and has told the witness what to expect. */
function watched(s: CaseV2, k: KnowsV2, name: string) {
  if (k.faced < 2 || s.nature === 'fair') return;
  s.wary = Object.entries(k.asked).filter(([, n]) => n! >= 3).sort((a, b) => b[1]! - a[1]!).slice(0, k.faced >= 6 ? 2 : 1).map(([q]) => q as CaseV2['wary'][number]);
  if (s.wary.length) s.notes.push(`${name} has watched you work, and has told the witness to expect questions about ${s.wary.map((q) => ({ day: 'the day', time: 'the time', who: 'the name', mind: 'the memory' })[q]).join(' and ')}.`);
}

/** The prosecutor himself. Two papers have been kept for years: the note, and the receipt. */
export function dealReckoning(c: Ctx, d: DocketV2, cast: Cast, da: number): CaseV2 | undefined {
  const { w } = c, { f, s, k } = open(c, d, { ...cast, witness: da }, da), h = HABITS.get(k.habit!), note = thing(w, k.note), slip = thing(w, k.slip); if (!note || !slip) return undefined;
  const say = (t: string, more = {}) => fill(w, f, t, more), lost = k.won, yr = k.first !== undefined ? yearIn(k.first) : yearIn(w.day), beaten = HIS_OWN.all[0];
  s.nature = 'counsel'; s.nerve = NATURES.get('counsel').nerve;
  s.lines = [{ key: 'a', t: 'I\'ve been putting guilty people where they belong for a good many years.' }, { key: 'b', t: `Since ${yr} this one has walked out of here ${lost === 1 ? 'once' : `${num(lost)} times`}, laughing, and I know how it was done. A juror was bought.` }, { key: 'c', t: 'I have never given a witness a cent in my life. Not one.' }, { key: 'd', t: 'I take no pleasure in saying any of this.' }, { key: 'e', t: 'I\'m only sorry that it took me so long.' }];
  s.lie = 'c'; s.paper = 'slip'; s.turn = 'note'; s.motive = beaten.key; s.second = h.shift;
  const spare = PAPERS.all.filter((p) => p.suits(w, f) && p.breaks === 'rel');
  s.papers = mix(c, [
    { key: 'slip', name: slip.name, text: slip.past[0].text, doors: ['who', 'mind'], use: 'first', hand: true }, { key: 'note', name: note.name, text: note.past[0].text, doors: ['time', 'mind'], use: 'second', hand: true },
    { key: beaten.key, name: beaten.paper.name, text: say(beaten.paper.text, extras(w, f, lost)), doors: [], use: 'why' }, { key: 'spare', name: h.spare.name, text: h.spare.text, doors: ['who', 'day'], use: 'none' },
    ...mix(c, spare).slice(0, 2).map((p): PaperV2 => ({ key: p.key, name: p.name, text: say(p.idle[0]), doors: [...p.doors], use: 'none' })),
  ]);
  s.reasons = mix(c, HIS_OWN.all.map((m) => ({ key: m.key, o: undefined, b: undefined })));
  s.notes.push('You\'ve got six papers. Two of them you\'ve been carrying for years.');
  return s;
}
/** What is kept in the drawer: the note after the first case, and a receipt that nobody signed. */
export function keep(c: Ctx, da: number, what: 'note' | 'slip', text: string, name: string) { const k = knowsOf(c, da); if (k[what] === undefined) k[what] = makeThing(c.w, `court_${what}`, name, { owner: me(c.w), text }).id; }
