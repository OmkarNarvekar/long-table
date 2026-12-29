// The courtroom as the player sees it. What a paper is good for, and which line is the lie, never leave the sim: only what a face gives away.
import { nm } from '../../text';
import type { Mood } from '../../face';
import { ownWords } from '../../text';
import type { Ctx, World } from '../kit';
import { ENOUGH } from './case';
import { counselName } from './lawyer';
import { ASKS } from './data/words';
import { NATURES } from './data/natures';
import { motive } from './data/motives';
import { date, fill, num, yearIn, type Ask, type Door } from './kit';
import { casesNow, inCourt } from './state';

const long = (d: number) => `${date(d)} ${yearIn(d)}`;
const ORDER: Ask[] = ['day', 'time', 'who', 'mind', 'chat'];
export function courtView(c: Ctx) {
  const { w } = c, s = inCourt(w); if (!s) return null;
  const f = s.f, n = NATURES.get(s.nature), his = f.w === f.da, accused = w.people[f.c], witness = w.people[f.w], lie = s.round === 1 ? s.lie : 'new', shaken: Mood = s.fright >= s.nerve - 1 && s.nerve > 1 ? 'uneasy' : s.round === 2 && s.broke ? 'uneasy' : n.calm;
  return {
    id: s.id, stage: s.stage, year: yearIn(w.day), round: s.round, title: f.own ? 'The People against you' : `The People against ${nm(accused)}`, his, own: f.own,
    inRoom: [f.w, f.c, f.x, f.da, f.judge, f.b, ...s.reasons.flatMap((r) => [r.o, r.b])], witness: { id: f.w, name: nm(witness), nature: n.name, tip: n.tip, mood: shaken }, accused: { id: f.c }, da: { id: f.da }, judge: f.judge !== undefined ? { id: f.judge } : undefined,
    law: { name: s.law.name, self: s.law.self }, first: casesNow(w).past.length === 0,
    brief: s.stage === 'before' ? (his ? `They say that you bought a juror. There's only one witness, and it's ${nm(witness)}.` : f.formal ? `The charge is ${f.crime}, and it comes down to one night, ${date(f.day)}, and one witness, ${nm(witness)}.` : `They say that ${f.own ? 'you were' : `${accused.first} was`} in on ${f.crime}, on the night of ${date(f.day)}. There's one witness, and it's ${nm(witness)}.`) : undefined,
    notes: s.stage === 'before' ? s.notes : [],
    lines: s.stage === 'court' ? s.lines.map((l) => ({ t: l.t, fresh: l.key === 'new', mood: l.key === lie && n.key !== 'fair' ? n.lying : shaken })) : [],
    papers: s.papers.map((p) => ({ name: p.name, text: p.text, hand: !!p.hand, gone: !!p.gone, ways: p.doors.map((d: Door) => ({ key: d, t: ASKS[d].out!, shut: s.shut.includes(d) })) })),
    asks: ORDER.map((q) => ({ key: q, name: ASKS[q].name, tip: ASKS[q].tip, shut: q !== 'chat' && s.shut.includes(q), off: s.left < 1 })),
    left: s.left, fright: s.fright, nerve: s.nerve, jury: s.jury, need: ENOUGH, hints: s.hints, hinted: s.hinted,
    why: s.stage === 'why' ? { line: s.jury >= ENOUGH ? `You have ${num(s.jury)} of the jury, and that's enough. You could sit down now.` : `You have ${num(s.jury)} of the jury, and you need seven. The right answer brings two more.`, can: !his, of: witness.sex === 'f' ? 'she' : 'he', opts: s.reasons.map((r) => { const m = motive(r.key), so = { ...f, o: r.o, b: r.b }, face = m.face(so); return { key: r.key, label: ownWords(w, fill(w, so, m.says)), who: face.who ?? -1, mood: face.mood }; }) } : undefined,
    news: s.stage === 'over' && s.news ? { ...s.news, day: undefined, date: long(s.news.day), price: yearIn(w.day) < 1945 ? 'Two cents' : yearIn(w.day) < 1975 ? 'Ten cents' : 'Fifty cents', mood: s.news.mood as Mood } : undefined, won: s.won,
  };
}
const WHAT = { pinch: 'Your own neck', friend: 'One of yours', charge: 'The big case', client: 'A client', bought: 'They say that you bought a juror' } as const;
/** What is on the list, what has been, and what the prosecutor has noticed about the way you work. */
export function docketView(w: World) {
  const x = w.v2?.court; if (!x) return undefined; const last = x.past[x.past.length - 1], k = last && x.knows[last.da], top = k && k.of === w.player.charId && k.faced >= 2 ? Object.entries(k.asked).filter(([, n]) => n! >= 3).sort((a, b) => b[1]! - a[1]!)[0]?.[0] as Door | undefined : undefined;
  if (!x.docket.length && !x.past.length) return undefined;
  return {
    due: [...x.docket].sort((a, b) => a.day - b.day).map((d) => ({ who: d.matter.who, on: long(d.day), what: d.matter.key === 'charge' && d.matter.who === w.player.charId ? 'Your own neck' : WHAT[d.matter.key], crime: d.matter.crime, by: d.self ? 'You' : counselName(w, d.grade) })),
    past: [...x.past].reverse().slice(0, 6).map((p) => ({ who: p.who, by: p.w, won: p.won, year: yearIn(p.day) })), won: x.past.filter((p) => p.won).length, of: x.past.length,
    da: k ? { who: last.da, faced: k.faced, line: top ? `Expects you to ask about ${{ day: 'the day', time: 'the time', who: 'the name', mind: 'the memory' }[top]}` : 'Hasn\'t worked out how you do it' } : undefined,
  };
}
