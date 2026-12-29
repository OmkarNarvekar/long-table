// The Thursdays. He knows about the microphone, and they don't know that he does. So every other week there are three things to say, and he
// chooses what they are and who says them. True things can be checked, and buy belief. A lie spends it, and sends somebody to stand in the
// rain. Small talk is what a real table sounds like, and one or two sorts of it get under the skin of whoever has the headphones on. That's
// how he finds out who it is. Nobody tells him how he's doing. He sees what they do about it.
import { sayPerson } from '../../directors/parts';
import { addEvidence, casesAgainst, openCase } from '../../law';
import { addOutfitHeat } from '../../law';
import { remember } from '../../world';
import { free, lim, me, noise, P, type Ctx, type Person, type World } from '../kit';
import { EARS } from './data/ears';
import { acting, dead, LEAKS, LIES, rival, SMALL, truth } from './data/lines';
import { fill, tapeNow, tapeOf, type Ear } from './kit';
import { roomOf, table } from './meeting';
import type { CardV2, PlayV2, ScriptV2 } from './types';

export const NIGHTS = 5, SAID = 3;
const GAP = 14;
export const earOf = (p: PlayV2): Ear => EARS.find((e) => e.key === p.sort)!;
export const sortFor = (c: Ctx) => c.rng.pick(EARS).key;

export function openPlay(c: Ctx, ear: number, sort: string, insider?: number): boolean {
  const { w, rng } = c, room = roomOf(w), men = table(w, insider); if (!room || !men.length) return false;
  const e = EARS.find((x) => x.key === sort)!, mind = Object.keys(e.def.minds);
  // the ones who'd be mistaken for each other are the ones who mind the same things
  const alike = EARS.filter((x) => x !== e && Object.keys(x.def.minds).some((k) => mind.includes(k))), others = EARS.filter((x) => x !== e && !alike.includes(x));
  tapeNow(w).play = { room: room.id, men: men.map((p) => p.id), told: [], insider, stage: 'who', n: 0, next: w.day, faith: 52, ear, sort, guesses: rng.shuffle([sort, ...alike.map((x) => x.key), rng.pick(others).key]), hand: [], put: [], used: [], script: [], signs: [], leaks: 0, weight: 0 };
  return true;
}
/** Everything that could be said tonight. */
function deal(c: Ctx, p: PlayV2): void {
  const { rng } = c, all: Omit<CardV2, 'id'>[] = [], o = rival(c, p.on), minds = Object.keys(earOf(p).def.minds);
  const a = truth(c, o, p.used), b = dead(c, p.used) ?? truth(c, rival(c), [...p.used, a?.card ?? '']); if (a) all.push(a); if (b) all.push(b);
  const fresh = (xs: string[]) => xs.filter((k) => !p.used.includes(k)), lies = rng.shuffle(fresh(Object.keys(LIES))).slice(0, 2);
  for (const k of lies) all.push({ card: k, kind: 'lie', t: LIES[k].say });
  // by the end, he'll have had the chance to say everything that they mind about
  const talk = fresh(Object.keys(SMALL)), want = talk.filter((k) => minds.includes(k)), first = p.n >= 1 && want.length ? [rng.pick(want)] : [];
  for (const k of [...first, ...rng.shuffle(talk.filter((x) => !first.includes(x)))].slice(0, 3)) all.push({ card: k, kind: 'small', t: rng.pick(SMALL[k].say) });
  p.hand = rng.shuffle(all).map((x, i) => ({ id: i + 1, ...x })); p.put = [];
}
export function tellThem(c: Ctx, id: number): void { const p = tapeOf(c.w)?.play; if (!p || p.stage !== 'who' || !p.men.includes(id)) return; p.told = p.told.includes(id) ? p.told.filter((x) => x !== id) : [...p.told, id]; }
export function start(c: Ctx): void { const p = tapeOf(c.w)?.play; if (!p || p.stage !== 'who') return; p.stage = 'evening'; deal(c, p); }
/** Somebody is given a line, or it's taken back. The player can say any of them himself. */
export function give(c: Ctx, id: number, by: number): void {
  const p = tapeOf(c.w)?.play; if (!p || p.stage !== 'evening' || !p.hand.some((h) => h.id === id)) return;
  p.put = p.put.filter((x) => x.id !== id); if (by && p.put.length < SAID && (by === me(c.w).id || p.told.includes(by))) p.put.push({ id, by });
}
const mark = (c: Ctx, p: PlayV2, kind: string, n: number) => { const all = earOf(p).def.notes[kind]; return all[n % all.length] ?? c.rng.pick(all); };

/** The evening happens, and then a fortnight does. */
export function perform(c: Ctx): void {
  const { w, rng } = c, p = tapeOf(w)?.play; if (!p || p.stage !== 'evening' || p.put.length !== SAID) return;
  const e = earOf(p), said = p.put.map((x) => ({ ...p.hand.find((h) => h.id === x.id)!, by: x.by })), signs: PlayV2['signs'] = [], kinds = said.map((s) => s.kind);
  const small = kinds.filter((k) => k === 'small').length, lies = kinds.filter((k) => k === 'lie').length; let faith = p.faith;
  // nobody talks business for three hours, and nobody talks about sauce for three hours either
  if (!small) faith -= 11; if (small === SAID) faith -= 5; if (new Set(said.map((s) => s.by)).size === 1) faith -= 7;
  for (const s of said) {
    const who = P(w, s.by)!, line: ScriptV2 = { n: p.n, day: w.day, by: s.by, card: s.card, kind: s.kind, t: s.t, note: '', who: s.who, place: s.place }, stiff = acting(who) < 8 && rng.chance(0.5);
    const seen = p.script.filter((q) => q.kind === s.kind).length;
    if (stiff) { faith -= 5; if (!signs.some((q) => q.k === 'stiff')) signs.push({ k: 'stiff', t: `${s.by === me(w).id ? 'You said yours' : `${who.first} said ${sayPerson(c, who, 'his')}`} like somebody reading out a gas bill.` }); }
    if (s.kind === 'true' || s.kind === 'dead') {
      faith += s.kind === 'dead' ? 15 : 11; line.acted = true; line.note = mark(c, p, s.kind, seen); const o = P(w, s.who)?.outfitId ?? undefined;
      if (o !== undefined && o !== null) { p.on ??= o; if (p.on === o) p.weight += s.kind === 'dead' ? 4 : 2; else p.weight += 1; addOutfitHeat(w.outfits[o], 6); noise(w, w.outfits[o], 'rackets', 5); }
      signs.push({ k: 'true', t: s.kind === 'dead' ? fill(c, rng.pick(['Two people from downtown have been to see {who.name}. They wanted to know where {who.he} had been, on a night that {who.he} remembers very well.', '{who.name} has stopped going to the barber\'s. There\'s always somebody in the next chair.']), { man: s.by, who: s.who }) : fill(c, rng.pick(['There\'s a van across from {place}. It says that it mends pianos.', 'Two men have been eating the same sandwich outside {place} since Tuesday.', '{place} has had its first customer in a tie.']), { man: s.by, place: s.place }) });
    } else if (s.kind === 'lie') {
      const l = LIES[s.card], sure = lim((faith + acting(who) * 2 - 24 - (lies - 1) * 22) / 100, 0.04, 0.95), ok = rng.chance(sure); line.acted = ok; line.note = ok ? mark(c, p, 'lie', seen) : 'Didn\'t send anybody. I don\'t know why. It sounded like somebody telling me.';
      signs.push({ k: ok ? 'came' : 'none', t: ok ? `${l.came} ${l.good}` : l.none }); if (ok) l.does(c); faith -= ok ? 12 : 9;
    } else {
      const m = e.def.minds[s.card]; line.note = m?.note ?? mark(c, p, 'small', seen); line.acted = !!m; faith += 3; if (m) signs.push({ k: 'mind', t: fill(c, m.sign, { man: s.by }) });
    }
    p.script.push(line); p.used.push(s.card);
  }
  // whoever knows can let it slip, and whoever doesn't goes on talking about what he really does
  if (p.insider !== undefined && p.told.includes(p.insider)) { faith -= 17; signs.push({ k: 'odd', t: 'For two days, there wasn\'t a parked car in the street. Then there was a different one.' }); }
  else if (rng.chance(Math.max(0, p.told.length - 2) * 0.09)) { faith -= 10; signs.push({ k: 'odd', t: 'Somebody at the next table asked you if it was true that you were all on the radio. He was joking. He\'d heard it from somebody.' }); }
  for (const id of p.men) if (!p.told.includes(id) && rng.chance(0.2)) { const q = P(w, id); if (!q || !free(w, q)) continue; p.leaks++; faith += 4; if (!signs.some((x) => x.k === 'leak')) signs.push({ k: 'leak', t: fill(c, LEAKS[(p.leaks + p.ear) % LEAKS.length], { man: id }) }); }
  p.faith = lim(faith); p.signs = signs; p.n++; p.stage = 'after';
}
/** He has read what came of it. Either there's another Thursday, or that was the last. */
export function next(c: Ctx): void {
  const { w } = c, p = tapeOf(w)?.play; if (!p || p.stage !== 'after') return;
  if (p.faith < 14) return finish(c, 'blown');
  if (p.n >= NIGHTS) { p.stage = 'guess'; return; }
  p.stage = 'evening'; p.next = w.day + GAP; deal(c, p);
}
/** Who does he think it is? If he's right, he can say goodnight to them. */
export function guess(c: Ctx, k: string): void {
  const p = tapeOf(c.w)?.play; if (!p || p.stage !== 'guess' || (k && !p.guesses.includes(k))) return;
  if (k) { p.guess = k; p.right = k === p.sort; p.faith = lim(p.faith + (p.right ? 14 : -12)); }
  finish(c, p.faith >= 40 && p.weight >= 6 ? 'rival' : p.faith < 18 ? 'blown' : 'even');
}
/** What it did, in the end, to somebody's case. It's the law's own file, and the law does the rest. */
export function finish(c: Ctx, end: PlayV2['end']): void {
  const { w } = c, p = tapeOf(w)?.play; if (!p || p.end) return; p.end = end; const o = p.on === undefined ? undefined : w.outfits[p.on];
  if (end === 'rival' && o && !o.dissolved) {
    const inv = casesAgainst(w, o.id)[0] ?? openCase(c, 'federal', o, 'somebody at another table, who never stopped talking');
    const them = o.boss;
    for (const s of p.script.filter((x) => x.acted && x.who !== undefined && P(w, x.who)?.outfitId === o.id)) if (inv) addEvidence(inv, 'wiretap', s.who!, s.kind === 'dead' ? 9 : 5, w.day, 'a conversation at somebody else\'s table');
    // it's played at their trial, so they hear whose voice it was
    const voices = new Set(p.script.filter((x) => x.kind !== 'small' && x.kind !== 'lie' && x.who !== undefined && P(w, x.who)?.outfitId === o.id).map((x) => x.by));
    if (them !== undefined && P(w, them)) for (const id of voices) if (P(w, id)) remember(w, them, id, { kind: 'wound', act: 'v2_tape_voice', w: 15 });
  }
}
/** Nobody is there to put it on: he has died, or gone away, or handed the game over. */
export function lapse(w: World): void { const p = tapeOf(w)?.play; if (p && !p.end) p.end = p.faith < 18 ? 'blown' : 'even'; }
/** A sensible evening: something true, something small, and a lie when it'll be believed. */
export function best(c: Ctx): void {
  const p = tapeOf(c.w)?.play; if (!p) return;
  if (p.stage === 'who') { p.told = p.men.filter((id) => id !== p.insider).sort((a, b) => acting(P(c.w, b)!) - acting(P(c.w, a)!)).slice(0, 2); start(c); }
  if (p.stage === 'evening') {
    const of = (k: string) => p.hand.filter((h) => h.kind === k), cast: Person[] = [me(c.w), ...p.told.map((id) => P(c.w, id)!)], pick = [of('dead')[0] ?? of('true')[0], of('small')[0], p.faith > 58 ? of('lie')[0] : of('true')[1] ?? of('true')[0]], ids = [...new Set([...pick, ...of('small'), ...p.hand].filter(Boolean).map((h) => h.id))].slice(0, SAID);
    p.put = ids.map((id, i) => ({ id, by: cast[(i + p.n) % cast.length].id })); perform(c);
  } else if (p.stage === 'after') next(c); else if (p.stage === 'guess') guess(c, '');
}
