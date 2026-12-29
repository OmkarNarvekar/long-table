// A night at the courthouse. Some of your people are in the cage, a magistrate is hearing them until morning, and you have so many calls to
// make. Everybody who's still in there at dawn has been asked about you, and some of them have answered.
import { addEvidence, addHeat, addOutfitHeat, casesAgainst, defendantOf, caseFor } from '../../law';
import { lawyerKept } from '../../precautions';
import { jail, releaseFromPrison } from '../../prison';
import { HOODS } from '../../data/places';
import { ownWords, He, he, him, his, nm } from '../../text';
import { seatsOf } from '../../seats';
import { age, remember } from '../../world';
import { holder } from '../desks';
import { $, anew, era, heeds, isAlive, known, lim, me, mine, nid, noise, orgOf, P, pay, skill, type Ctx, type Person, type World } from '../kit';
import { wasAsked, whoCould } from '../room';
import { FLAWS } from './data/flaws';
import { LENDERS } from './data/lenders';
import { NATURES_B, WORDS_B } from './data/natures';
import { SECURITIES } from './data/securities';
import { bailOf, clock, jotBail, round5, sumFor, type Raid, type Sheet } from './kit';
import { lendersNow, sign } from './bonds';
import type { HeldV2, LineB, NightB } from './types';

export const sayB = (w: World, t: string, p: Person) => ownWords(w, t.replace(/\{n\}/g, nm(p)).replace(/\{f\}/g, p.first).replace(/\{He\}/g, He(p)).replace(/\{he\}/g, he(p)).replace(/\{him\}/g, him(p)).replace(/\{himself\}/g, p.sex === 'f' ? 'herself' : 'himself').replace(/\{his\}/g, his(p)).replace(/\{His\}/g, his(p).replace(/^h/, 'H')));

const lines = (s: Sheet, p: Person): LineB[] => [
  { key: 'name', label: 'Name', t: s.name }, { key: 'age', label: 'Age', t: String(s.age) }, { key: 'at', label: 'Picked up', t: s.at }, { key: 'taken', label: 'When', t: clock(s.taken) },
  { key: 'by', label: 'By', t: `Officer ${s.by}` }, { key: 'charge', label: 'Charge', t: s.charge }, { key: 'had', label: p.sex === 'f' ? 'In her pockets' : 'In his pockets', t: s.had }, { key: 'booked', label: 'At the station', t: clock(s.booked) },
];
const FLOORS = ['The first floor', 'The second floor', 'The back room', 'The stairs'];
const HAD = ['$14 and a pack of gum', 'A door key and $6', 'A watch that had stopped', '$31, and a letter from his aunt', 'Three pencils', 'A handkerchief, and $9', 'A ticket for the tram, and a clean collar', 'Four cigars, and one that he\'d started', '$22, folded very small', 'A photograph of a dog', 'A list. Eggs, soap, string', 'Peppermints'];
/** How many mistakes they still make. Every one that's shown to a magistrate is one that somebody gets shouted at for. */
const careless = (w: World) => { const n = Object.values(bailOf(w).spotted).reduce((a, x) => a + x, 0); return lim(0.52 - n * 0.018, 0.26, 0.52); };

export function openNight(c: Ctx, men: Person[], o: { why: 'raid' | 'charge'; hood: number; hot: number; inv?: number }): NightB | undefined {
  const { w, rng } = c, b = bailOf(w), us = mine(w), pl = me(w); if (!men.length || b.night) return undefined;
  const h = w.hoods[o.hood] ?? w.hoods[pl.hood], came = 21 * 60 + rng.int(5, 140), officers = rng.shuffle(['Doyle', 'Hanratty', 'Kemp', 'Brannigan', 'Voss', 'Tully', 'Meade']).slice(0, 3);
  const raid: Raid = { no: rng.int(11, 88), street: rng.pick(HOODS[h.id]?.streets ?? ['Mill Street']), signed: came - rng.int(18, 45), came, officers, what: 'Gaming, and anything else that\'s there', charge: o.why === 'charge' ? 'As it says in the indictment' : 'Being found in a common gaming room' };
  const scale = [1, 3, 2, 1.35, 1][us ? orgOf(w, us).tier : 4] * (o.why === 'charge' ? 5 : 1) * (o.hot ? 1.45 : 1), ears = us && holder(w, us, 'widows') ? 12 : 0, fresh = b.nights === 0;
  const pockets = rng.shuffle([...HAD]); const kinds = FLAWS.all.filter((f) => f.after <= b.nights), used: string[] = [];
  const held = men.slice(0, 5).map((p, i): HeldV2 => {
    const s: Sheet = { name: `${p.last}, ${p.first}`, age: Math.floor(age(w, p)), at: `${rng.pick(FLOORS)}, number ${raid.no}`, taken: came + rng.int(4, 22), booked: 0, by: rng.pick(officers), charge: raid.charge, had: pockets[i % pockets.length].replace(/ he'd/, p.sex === 'f' ? ' she\'d' : ' he\'d') }; s.booked = s.taken + rng.int(25, 60);
    const bad = fresh && i === 0 || rng.chance(careless(w) * (o.why === 'charge' ? 0.55 : 1)), flaw = bad ? rng.weighted(kinds.filter((f) => !used.includes(f.key)), (f) => 1 / (1 + (b.spotted[f.key] ?? 0))) : undefined, laid = flaw?.make(c, raid, s, p) ? flaw : undefined; if (laid) used.push(laid.key);
    const twin = rng.pick(FLAWS.all.filter((f) => f.near && f.line !== laid?.line && f.key !== laid?.key && f.after <= b.nights && !(laid && ['hour', 'clock'].includes(laid.key) && ['hour', 'clock'].includes(f.key)))); if (twin && !fresh && rng.chance(0.45)) twin.near!(c, raid, s);
    const nature = rng.weighted(NATURES_B.all, (x) => x.weight(w, p, us))!, says = anew(c, `bail:${nature.key}`, [...nature.says]);
    const knows = o.why === 'charge' ? 2 + Number(rng.chance(0.5)) : Math.min(3, ({ boss: 3, underboss: 3, consigliere: 3, capo: 2, soldier: 1, associate: 0 } as Record<string, number>)[p.rank] ?? 0) + Number(rng.chance(0.45));
    return { id: p.id, sum: round5(sumFor(w, rng.int(190, 420)) * scale * (p.rank === 'capo' ? 1.5 : 1)), knows: Math.min(3, knows), nature: nature.key, says, hold: lim(nature.hold + (heeds(w, p, pl) - 45) * 0.3 + (skill(p, 'discretion') - 9) * 1.5 + ears + rng.int(-6, 6), 4, 96), sheet: lines(s, p), wrong: laid?.line, flaw: laid?.key, tried: [] };
  });
  const of = Math.min(6, 1 + Math.ceil(held.length / 2) + (us && holder(w, us, 'fix') ? 1 : 0) + (lawyerKept(w) ? 1 : 0));
  const judge = seatsOf(w).find((s) => s.kind === 'judge' && s.key === 'night')?.holder;
  const warrant: LineB[] = [{ key: 'at', label: 'For', t: `Number ${raid.no}, ${raid.street}. All of it, and the roof` }, { key: 'signed', label: 'Signed at', t: clock(raid.signed) }, { key: 'by', label: 'Given to', t: `Officers ${officers[0]}, ${officers[1]} and ${officers[2]}` }, { key: 'what', label: 'To look for', t: o.why === 'charge' ? 'Whoever is named in the indictment' : raid.what }];
  lendersNow(c); b.nights++; b.last = w.day;
  return (b.night = { id: nid(w), day: w.day, why: o.why, hood: h.id, inv: o.inv, hot: o.hot, title: o.why === 'charge' ? 'The morning after the arrests' : anew(c, 'bail:title', ['Night court', 'Eleven at night, and the cage is full', 'The magistrate has had his supper']), warrant, men: held, left: of, of, stage: 'night', cross: 0, judge, log: [], spent: 0, first: fresh });
}

// ---------------------------------------------------------------- the calls

export type PressB = { k: 'word'; who: number; word: string } | { k: 'show'; who: number; line: string } | { k: 'bond'; who: number; by: number; on: string } | { k: 'friend'; who: number; key: string } | { k: 'dawn' | 'home' | 'lawyer' };
export interface Answer { t: string; good?: boolean; stamp?: string; who?: number }
const CROSS = ['"That\'s in order," he said. He looked at you for longer than he looked at the paper.', '"There\'s nothing wrong with that line," he said. "Is there anything wrong with you?"'];
/** What the fee is for this one, from this one. */
export const feeOf = (w: World, m: HeldV2, by: number) => { const l = bailOf(w).lenders.find((x) => x.id === by)!; return Math.max(era(w, 5), round5(m.sum * LENDERS.get(l.kind).fee * (1.15 - l.like / 250))); };
export function ways(c: Ctx, m: HeldV2) {
  const { w } = c, p = w.people[m.id];
  return lendersNow(c).map((l) => { const k = LENDERS.get(l.kind), fee = feeOf(w, m, l.id); return { l, k, fee, wont: k.will && !k.will(w, p) ? k.wont : undefined, on: k.takes.flatMap((key) => { const s = SECURITIES.get(key), so = s.so(c, m, p); return so ? [{ key, label: s.label, hint: s.hint, t: so.t, id: so.id, block: so.block ?? (s.trust && !k.easy && l.like < s.trust ? 'They don\'t know you well enough for that yet.' : key === 'money' && me(w).wealth < m.sum + fee ? 'You haven\'t got it.' : me(w).wealth < fee ? `You haven't got the ${$(fee)}.` : undefined) }] : []; }) }; });
}
export function pressNight(c: Ctx, a: PressB): Answer | undefined {
  const { w } = c, b = bailOf(w), n = b.night; if (!n) return undefined;
  if (a.k === 'home') { if (n.stage === 'dawn') b.night = undefined; return { t: '' }; }
  if (n.stage !== 'night') return undefined;
  if (a.k === 'dawn') { dawn(c, n); return { t: '' }; }
  if (a.k === 'lawyer') { forYou(c, n); dawn(c, n); return { t: '' }; }
  if (!('who' in a)) return undefined;
  const m = n.men.find((x) => x.id === a.who), p = m && w.people[m.id]; if (!m || !p || m.out || n.left < 1) return undefined; const say = (t: string) => sayB(w, t, p);
  if (a.k === 'word') { if (m.word) return undefined; n.left--; return speak(c, m, a.word); }
  if (a.k === 'show') {
    if (m.tried.includes(a.line) || !m.sheet.some((x) => x.key === a.line)) return undefined; n.left--; const f = m.flaw ? FLAWS.get(m.flaw) : undefined;
    if (f && (f.line === a.line || f.also === a.line)) { m.out = { how: 'paper' }; b.spotted[f.key] = (b.spotted[f.key] ?? 0) + 1; return { t: f.says, good: true, stamp: n.why === 'charge' ? 'On his own word' : 'Dismissed' }; }
    m.tried.push(a.line); n.cross++; for (const x of n.men) if (!x.out) x.sum = round5(x.sum * 1.2); return { t: `${anew(c, 'bail:cross', CROSS)} Everybody\'s bail has gone up by a fifth.`, good: false, stamp: 'In order' };
  }
  if (a.k === 'friend') { const q = whoCould(c, 'bench', n.hood).find((x) => x.key === a.key); if (!q || n.log.includes(`f:${q.key}`)) return undefined; n.left--; n.log.push(`f:${q.key}`); m.out = { how: 'friend', by: q.who }; const t = wasAsked(c, q.key, 'bench', `Lost a page about ${nm(p)}, the night that he was taken`, n.why === 'charge' ? 1.6 : 1); return { t: `${q.t} ${t}`.trim(), good: true, stamp: 'Mislaid', who: q.who }; }
  if (a.k !== 'bond') return undefined; const way = ways(c, m).find((x) => x.l.id === a.by), on = way?.on.find((x) => x.key === a.on); if (!way || way.wont || !on || on.block) return undefined;
  n.left--; pay(w, -way.fee, `${nm(w.people[way.l.id])}, for ${p.first}'s bail`); n.spent += way.fee; if (n.why === 'charge') asked(c, n, way.fee);
  sign(c, { who: p.id, by: way.l.id, sum: m.sum, on: { key: on.key, id: on.id, t: on.t }, why: n.why, inv: n.inv }); m.out = { how: 'bond', by: way.l.id, on: on.t }; return { t: say(c.rng.pick(way.k.says)), good: true, stamp: 'Bailed', who: way.l.id };
}
function speak(c: Ctx, m: HeldV2, key: string): Answer | undefined { const x = WORDS_B.all.find((q) => q.key === key), p = c.w.people[m.id]; if (!x) return undefined; const n = NATURES_B.get(m.nature), right = n.needs === x.key; m.hold = lim(m.hold + (right ? 34 : n.needs ? -9 : 0), 3, 97); const t = sayB(c.w, n.needs ? anew(c, `bail:w:${x.key}:${right}`, [...(right ? x.right : x.wrong)]) : '"Are you still here?" {he} said, and turned the page.', p); m.word = { key: x.key, right, t }; return { t, good: right || !n.needs }; }
/** In a big case the court asks where the money came from, and somebody writes down the answer. */
function asked(c: Ctx, n: NightB, fee: number) {
  const { w } = c, o = mine(w); if (!o || n.dirty !== undefined) return; if (o.clean >= fee || holder(w, o, 'books')) { n.dirty = false; return; } n.dirty = true;
  const inv = caseFor(w, n.inv ?? -1); if (inv) addEvidence(inv, 'financial', me(w).id, 3, w.day, 'where the bail money came from');
}

// ---------------------------------------------------------------- the morning

const TALK = (hold: number) => lim((60 - hold) / 72, 0, 0.88);
function dawn(c: Ctx, n: NightB) {
  const { w, rng } = c, b = bailOf(w), pl = me(w), o = mine(w); n.stage = 'dawn'; let home = 0, held = 0, talked = 0;
  for (const m of n.men) {
    const p = w.people[m.id], say = (t: string) => sayB(w, t, p), k = NATURES_B.get(m.nature); if (!isAlive(p)) { m.end = { k: 'held', t: 'He died in the night.' }; continue; }
    if (m.out) {
      home++; if (n.why === 'charge') { if (p.inside) releaseFromPrison(c, p, 'bail'); const d = defendantOf(caseFor(w, n.inv!)!, p.id); if (d) d.bail = true; }
      remember(w, p.id, pl.id, { kind: 'debt', act: 'got_me_out', w: m.out.how === 'bond' ? 14 : 11 });
      m.end = { k: 'home', t: say(anew(c, `bail:home:${m.out.how}`, HOME[m.out.how])) }; continue;
    }
    if (rng.chance(TALK(m.hold))) {
      talked++; m.end = { k: 'talked', t: `${say(anew(c, `bail:t:${m.nature}`, [...k.talked]))} ${say(TOLD[m.knows])}` };
      noise(w, o, 'jobs', 3 + m.knows * 6); addOutfitHeat(o, 1 + m.knows * 3); addHeat(pl, m.knows * 4); remember(w, pl.id, p.id, { kind: 'betrayal', act: 'v2_bail_talked', w: 8 + m.knows * 5 });
      const inv = o && m.knows ? casesAgainst(w, o.id)[0] : undefined; if (inv) addEvidence(inv, 'informant', m.knows > 1 ? pl.id : p.id, 2 + m.knows * 2, w.day, `what ${nm(p)} said on the night that ${he(p)} was taken`, p.id);
      continue; // they let him go home first
    }
    held++; m.end = { k: 'held', t: say(anew(c, `bail:h:${m.nature}`, [...k.held])) }; p.standing = Math.min(100, p.standing + 3);
    if (n.why === 'raid') jail(c, p, rng.int(20, 45) / 100, 'being in the wrong room');
    remember(w, p.id, pl.id, m.word?.right ? { kind: 'bond', act: 'v2_bail_came', w: 7 } : m.word ? { kind: 'bond', act: 'v2_bail_came', w: 2 } : { kind: 'slight', act: 'v2_bail_left', w: 7 + m.knows * 2 });
  }
  known(w, o, 1, (home - talked) * 1.2); if (home === n.men.length) known(w, o, 1, 4);
  b.past.push({ d: w.day, home, held, talked, of: n.men.length }); if (b.past.length > 24) b.past.shift();
  jotBail(w, `${home} of ${n.men.length} home by breakfast.${talked ? ` ${talked === 1 ? 'One' : talked} talked.` : ''}`);
}
const HOME: Record<'bond' | 'paper' | 'friend', string[]> = {
  bond: ['{n} came down the steps with {his} laces in {his} hand, and asked who\'d paid.', '{n} went straight to the barber, and slept in the chair.', '{n} says that {he} was never worried. There\'s a button gone from {his} coat, and {he} was holding it.', '{n} was out by two, and ate three eggs. {He} said that the coffee in there was better than yours.', '{n} shook hands with everybody on the steps, including somebody who was waiting for a bus.'],
  paper: ['{n} was out before {he} knew what you\'d done. {He} thinks that it was {his} own face that did it.', '{n} has asked for the sheet. {He}\'d like to frame it.', '{n} was thrown out, at half past one, by somebody who was trying not to say sorry.', '{n} walked home. {He} wanted to see if anybody would stop {him}.'],
  friend: ['Nobody could find {n}\'s sheet, and there was nothing to say that {he}\'d ever been there. {He} walked out past the desk, and said goodnight to it.', '{n} was home by one. The sergeant is still looking under things.'],
};
const TOLD = ['{He} doesn\'t know anything, so {he} told them about people that you\'ve never met.', '{He} gave them a street, and a day. They let {him} go home first.', '{He} gave them two names, and one of them was yours. They sent {him} home in a car.', '{He} started at the beginning. They had to send out for more paper.'];
/** Somebody else sees to it: the lawyer reads for mistakes and pays for the rest, and never goes near the cage. */
export function forYou(c: Ctx, n: NightB) {
  n.left = Math.max(1, n.left - 1); const { w, rng } = c, by = [...n.men].sort((a, z) => z.knows - a.knows || a.hold - z.hold);
  for (const m of by) { if (n.left < 1) break; if (m.flaw && rng.chance(0.55)) { pressNight(c, { k: 'show', who: m.id, line: m.wrong! }); continue; } const way = ways(c, m).filter((x) => !x.wont).flatMap((x) => x.on.filter((q) => !q.block && q.key !== 'ring').map((q) => ({ x, q }))).sort((a, z) => a.x.fee - z.x.fee)[0]; if (way) pressNight(c, { k: 'bond', who: m.id, by: way.x.l.id, on: way.q.key }); }
}
