// The day that somebody comes back with it. Something has happened, and the other side has read the paper and says what it says. He has the
// same paper, and has to put his finger on the line that answers them, if he ever wrote one.
import { remember } from '../../world';
import { nm } from '../../text';
import { anew, era, isAlive, lim, me, nid, P, pay, raise, skill, yearOf, type Ctx, type World } from '../kit';
import { paperOf } from './data/papers';
import { castOf, tell_ } from './table';
import { dealOf, foeOf, jot, practiceOf, talk } from './state';
import type { ComingV2, DealV2, Outcome, ReadingV2 } from './types';

const TRIES = 2;
/** What has come due today, if anything has. A will has come due when somebody has died. */
export function dueNow(w: World): { d: DealV2; x: ComingV2 } | undefined {
  for (const d of practiceOf(w)?.deals ?? []) { const x = d.coming.find((q) => !q.done && !q.never && (q.at >= 0 ? q.at <= w.day : !isAlive(P(w, d.client)))); if (x) return { d, x }; } return undefined;
}
/** Nobody is left to come up the stairs about it. */
const standing = (w: World, d: DealV2) => (paperOf(d.paper).def.death ? isAlive(P(w, d.other)) : isAlive(P(w, d.client)) && isAlive(P(w, d.other)));
export function arrive(c: Ctx, now = false): boolean {
  const { w } = c, q = dueNow(w); if (!q) return false; const { d, x } = q; if (!standing(w, d)) { x.done = true; if (d.until < 0) d.until = w.day; return false; }
  const f = P(w, d.foe); if (!isAlive(f)) d.foe = practiceOf(w)!.foes.find((y) => isAlive(P(w, y.id)))?.id ?? d.other;
  if (d.until < 0) d.until = w.day; x.done = true; const t = paperOf(d.paper).trouble(x.key); raise(c, 'v2_p_trouble', { who: paperOf(d.paper).def.death ? d.other : d.client, deal: d.id, trouble: x.key, come: tell_(w, d, t.comes), label: paperOf(d.paper).def.label.toLowerCase(), year: String(yearSigned(d)) }, now); return true;
}
const yearSigned = (d: DealV2) => yearOf(d.signed);
export function open(c: Ctx, d: DealV2, trouble: string): ReadingV2 { const { w } = c, p = paperOf(d.paper), t = p.trouble(trouble), r: ReadingV2 = { id: nid(w), deal: d.id, trouble, stage: 'read', tries: TRIES, laid: [], says: [{ by: 'foe', t: tell_(w, d, t.claim) }] }; const bite = p.bites(t, d.lines)[0]; if (bite) r.says.push({ by: 'foe', t: tell_(w, d, t.bites![bite]) }); practiceOf(w)!.reading = r; const f = foeOf(w, d.foe); if (f) f.met++; return r; }

const client = (w: World, d: DealV2) => P(w, paperOf(d.paper).def.death ? d.other : d.client);
const NOT = ['"That\'s very interesting," {f} said. "It\'s about something else."', '{f} read it, and turned the page over, to see if there was any more of it. There wasn\'t.', '"Yes," said {f}. "I remember that one. And?"',
  '{f} read it out, very fairly, and left a gap at the end for somebody to say what it had to do with anything.', '"I\'d have tried that as well," said {f}, and gave it back to you the right way up.', 'It was a good line. {f} agreed that it was. You all sat there and thought of some other day when it would have been useful.'];
const NEAR = ['It didn\'t say that. It nearly did. You talked for forty minutes about what it nearly said, and at the end of it {f} was tired, and offered you half.', '"It\'s the spirit of the thing," you said. {f} said that {f.he} hadn\'t brought {f.his} spirit. But {f.he} shut the folder, and named a figure, and it wasn\'t a bad one.',
  '"If it meant that, it would say that," said {f}. You asked what it did mean, then. {f} opened {f.his} mouth. It was a quarter past four before anybody could tell you, and by that time there was a figure on the table.', 'You read it out slowly, and stopped one word before the end, and {f} had to ask you for the word. After that {f.he} was arguing about the word. {f.He} was so pleased to win it that {f.he} gave you most of the rest.'];
/** What it's like to have somebody let off half of it. */
const HALF = ['"Half," you said, before anybody could breathe out. {c} looked at you as if you\'d given away {c.his} hat. {o} looked at you for rather longer.', '"We\'ll say half," you told them. {f} wrote it down quickly, before you could change your mind. {c} didn\'t say a word until the street. Then {c.he} said several.', 'You let {o} read the line. Then you said that half of it would do. {c} kicked you, under the table. {o} had already got {o.his} coat on, and had to sit down again.'];
const MIDDLE = ['{f} said a figure, and you said another one, and you met in the middle. It cost {c} half of it. {c.He} said thank you, in the way that people do to a dentist.', 'You and {f} wrote down a figure each, and passed them across. It came out at half. {c} folded {c.his} copy up again, along all the old creases.', 'It was half. It took five minutes, and most of that was coats. {c} asked if it would have been different if you\'d read it out, and {f} was kind enough to look out of the window.'];
const SHARED = ['You sat them down, and they each gave up something that they wanted, and each of them thinks that it was more than the other did. It\'ll hold until Christmas.', 'They went round the table, taking turns, as if it was cards. There was a clock left over at the end. It\'s on your shelf until somebody asks for it.'];
/** How far a line that isn't about it can be made to go. */
export const stretch = (w: World) => lim(0.14 + skill(me(w), 'cunning') * 0.016 + (practiceOf(w)!.name / 100) * 0.22, 0.05, 0.62);
export function lay(c: Ctx, head: string): { how: 'held' | 'argued' | 'not' | 'lost' } | undefined {
  const { w, rng } = c, b = practiceOf(w)!, r = b.reading; if (!r || r.stage !== 'read' || r.laid.includes(head)) return undefined; const d = dealOf(w, r.deal)!, p = paperOf(d.paper), t = p.trouble(r.trouble), ref = `${head}.${d.lines[head]}`; if (!p.has(ref)) return undefined; r.laid.push(head); r.tries--;
  if (t.holds[ref]) { r.line = head; r.says.push({ by: 'nar', t: tell_(w, d, t.holds[ref]) }); r.how = 'held'; r.stage = p.def.death || p.def.crooked ? 'over' : 'mercy'; b.held++; b.read++; if (r.stage === 'over') close(c, d, r, 'held'); return { how: 'held' }; }
  if (!p.bites(t, d.lines).includes(ref) && t.digs === head && rng.chance(stretch(w))) { r.line = head; r.says.push({ by: 'nar', t: tell_(w, d, anew(c, 'p:near', NEAR)) }); b.read++; close(c, d, r, 'argued'); return { how: 'argued' }; }
  r.says.push({ by: 'foe', t: tell_(w, d, anew(c, 'p:not', NOT)) }); if (r.tries < 1) { b.read++; close(c, d, r, 'lost'); return { how: 'lost' }; } return { how: 'not' };
}
/** He puts it back in the drawer, and they meet somewhere in the middle. */
export function meet(c: Ctx) { const b = practiceOf(c.w)!, r = b.reading; if (!r || r.stage !== 'read') return; b.read++; close(c, dealOf(c.w, r.deal)!, r, 'settled'); }
/** He has them. What he does with it is up to him. */
export function mercy(c: Ctx, k: 'all' | 'half') {
  const { w } = c, b = practiceOf(w)!, r = b.reading; if (!r || r.stage !== 'mercy') return; const d = dealOf(w, r.deal)!, o = P(w, d.other)!, cl = client(w, d);
  if (k === 'half') { remember(w, o.id, me(w).id, { kind: 'debt', act: 'v2_law_mercy', w: 20 }); if (cl) remember(w, cl.id, me(w).id, { kind: 'slight', act: 'v2_law_soft', w: 4 }); talk(w, 2.5); r.says.push({ by: 'nar', t: tell_(w, d, anew(c, 'p:half', HALF)) }); }
  else { o.wealth = Math.max(0, o.wealth - d.stake); remember(w, o.id, me(w).id, { kind: 'slight', act: 'v2_law_letter', w: 10 + Math.min(8, d.hard) }); if (d.hard >= 6) b.had[`ruin:${o.id}`] = w.day; }
  close(c, d, r, 'held', k === 'half');
}
const FEE: Record<Outcome, number> = { held: 0.16, argued: 0.09, settled: 0.06, lost: 0 }, SAID: Record<Outcome, number> = { held: 9, argued: 5, settled: 0.5, lost: -7 };
function close(c: Ctx, d: DealV2, r: ReadingV2, how: Outcome, half = false) {
  const { w } = c, b = practiceOf(w)!, p = paperOf(d.paper), t = p.trouble(r.trouble), cl = client(w, d), g = (r.gains = [] as string[]), f = foeOf(w, d.foe); r.how = how; r.stage = 'over'; d.past.push({ d: w.day, k: r.trouble, how }); talk(w, SAID[how]);
  const fee = Math.max(how === 'lost' ? 0 : era(w, 8), Math.round((d.stake * FEE[how] * (half ? 0.5 : 1)) / 5) * 5); if (fee && cl) { pay(w, fee, `${nm(cl)}, for reading it out`); g.push(`You were paid $${fee.toLocaleString('en-US')}.`); }
  if (how === 'held') { if (f) f.lost++; if (cl) remember(w, cl.id, me(w).id, { kind: 'debt', act: 'v2_law_held', w: 16 }); g.push('People will hear that it held.'); if (half) g.push(`${nm(w.people[d.other])} won't forget what you didn't do.`); r.ends = ''; if (d.clerk) g.push('A clerk wrote that. You ought to say something.'); }
  if (how === 'argued') { if (f) f.lost++; if (cl) remember(w, cl.id, me(w).id, { kind: 'esteem', act: 'v2_law_held', w: 9 }); g.push('You got away with it. You won\'t always.'); r.ends = ''; }
  if (how === 'settled') { if (cl) cl.wealth = Math.max(0, cl.wealth - Math.round(d.stake / 2)); r.ends = tell_(w, d, p.def.death ? anew(c, 'p:shared', SHARED) : anew(c, 'p:middle', MIDDLE)); g.push('Nobody will talk about it, one way or the other.'); }
  if (how === 'lost') { if (f) f.won++; if (cl) { cl.wealth = Math.max(0, cl.wealth - d.stake); remember(w, cl.id, me(w).id, { kind: 'slight', act: 'v2_law_lost', w: 13 }); } r.ends = tell_(w, d, t.lost); g.push(p.holds(t, d.lines).length ? 'There was a line in it that would have done. You\'ll find it tonight, when you can\'t sleep.' : 'You wrote it. There wasn\'t a line in it that would have helped.'); if (p.def.crooked && b.family) b.family.trust = lim(b.family.trust - 26); }
  if (how === 'held' && p.def.crooked && b.family) b.family.trust = lim(b.family.trust + 12);
  jot(w, tell_(w, d, `${p.def.label}, for {c.full}: ${{ held: 'it held', argued: 'you talked them round', settled: 'they met in the middle', lost: 'there was nothing in it' }[how]}.`));
}
export function pressReading(c: Ctx, arg: unknown): unknown { const b = practiceOf(c.w)!, r = b.reading; if (!r) return undefined; const a = (typeof arg === 'string' ? { k: arg } : arg) as { k: string; h?: string }; if (a.k === 'lay' && a.h) return lay(c, a.h); if (a.k === 'meet') meet(c); if (a.k === 'all' || a.k === 'half') mercy(c, a.k); if (a.k === 'home' && r.stage === 'over') b.reading = undefined; return {}; }
/** For when he has handed the game over, or isn't there. */
export function unread(c: Ctx, d: DealV2, trouble: string) { const p = paperOf(d.paper), r = open(c, d, trouble), h = p.holds(p.trouble(trouble), d.lines)[0]; if (h) { lay(c, h.split('.')[0]); mercy(c, 'all'); } else meet(c); practiceOf(c.w)!.reading = undefined; return r; }
export { castOf };
