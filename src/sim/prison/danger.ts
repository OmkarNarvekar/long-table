// Danger inside. A man does not get stabbed out of nowhere: word reaches him first, from somebody who owes him or
// hates him or wants his place, and he has a few days. What he does with them (his crew, a guard, a purse, a blade, his
// own reputation) decides how it lands. The same pressures act on the weak, and a marked man he stands beside is how
// a man makes a name.
import { beating as acts_beating, murder as acts_murder } from '../acts';
import type { Person, PrisonState, Threat, World } from '../types';
import { chron, hatred, isAlive, skill, type Ctx } from '../world';
import { atWar } from '../ops';
import { first, nm, he, his } from '../text';
import { YEAR } from '../calendar';
import { earnJuice } from './juice';
import { carOf, carsOf, hereIn, meOf, staffAt } from './state';
import { sectionDef, sectionName } from './kit';

const lc = (n: string) => n.split(' ').map((x) => (x === x.toUpperCase() ? x : x.toLowerCase())).join(' ');
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function tell(me: Person, line: string) {
  const n = (meOf(me.inside!).news ??= []);
  n.push(line);
  if (n.length > 30) n.splice(0, n.length - 20);
}

/** Time in the hole, and a mark on the record. A man with a record is added to when it happens again. */
export function catchOut(c: Ctx, ps: PrisonState, me: Person, p: number, why: string, addTime = false): string {
  const { w, rng } = c;
  const my = meOf(me.inside!);
  const guards = staffAt(ps, my.at ?? 'yard');
  const covered = guards.some((g) => g.owner && g.owner === carOf(carsOf(w, ps), me)?.key);
  if (!rng.chance(covered ? p * 0.3 : p)) return '';
  const days = rng.int(15, 45) + Math.min(30, (my.record ?? 0) * 10);
  my.record = (my.record ?? 0) + 1;
  my.hole = w.day + days;
  my.at = 'hole';
  if (me.inside!.job) me.inside!.job = undefined;
  let more = '';
  if (addTime && (my.record ?? 0) >= 2) { const m = rng.int(3, 12); me.inside!.until += Math.round((m * YEAR) / 12); me.prisonUntil = me.inside!.until; more = ` The board added ${m} months.`; }
  const line = `They found out. ${why} ${days} days in ${sectionName(sectionDef('hole')!, ps.key)}.${more}`;
  tell(me, line);
  // a month gone is not the small change of the day, however he came by it
  if (me.id === w.player.charId) chron(w, { kind: 'prison', head: `You go to the hole for ${days} days`, text: line, people: [me.id], houses: [me.houseId], weight: 2, public: false });
  return line;
}

/** Word reaches the player that somebody means to hurt him. */
export function promise(c: Ctx, ps: PrisonState, by: Person, me: Person, kind: Threat['kind'], why: string) {
  const { w, rng } = c;
  const my = meOf(me.inside!);
  const list = (my.threats ??= []);
  if (list.length >= 2 || list.some((t) => t.by === by.id)) return;
  const sec = rng.pick(['showers', 'block', 'yard', 'laundry', 'mess'].filter((k) => ps.sec?.[k]));
  list.push({ by: by.id, kind, due: w.day + rng.int(2, 5), sec, why });
  my.warned = w.day;
  const where = lc(sectionName(sectionDef(sec)!, ps.key));
  tell(me, kind === 'shank'
    ? `A man who cleans ${where} says ${nm(by)} has been asking what time you shower. ${why}`
    : `Word comes down the tier that ${nm(by)} means to have a talk with you, and that ${he(by)} will not be talking. ${why}`);
}

const WAR = 'The war outside has come in with the new fish.', LATE = 'You owe them, and it is late.';
/** A man who has come out into the yard for him doesn't promise it again the week after, and nobody does in the month after somebody has. */
const LIES = 75, TALKED = 28;
const letLie = (w: World, me: Person, id: number) => w.day - (meOf(me.inside!).came?.[id] ?? -9999) < LIES;

/** Who might want him hurt, and how much. */
function pressure(c: Ctx, ps: PrisonState, me: Person): { by: Person; kind: Threat['kind']; why: string; p: number } | undefined {
  const { w } = c;
  const my = meOf(me.inside!);
  const cars = carsOf(w, ps);
  const mine = carOf(cars, me);
  let best: { by: Person; kind: Threat['kind']; why: string; p: number } | undefined;
  for (const x of hereIn(w, ps, 'yard').concat(hereIn(w, ps, 'block'))) {
    if (x.id === me.id || !isAlive(x) || !x.inside || x.sex !== 'm' || letLie(w, me, x.id)) continue;
    const h = hatred(w, x.id, me.id);
    const war = me.outfitId !== null && x.outfitId !== null && x.outfitId !== me.outfitId && atWar(w, me.outfitId, x.outfitId);
    const rival = !!mine && !!x.outfitId && carOf(cars, x) !== mine && (w.outfits[x.outfitId]?.grudges?.[me.outfitId ?? -1] ?? 0) > 60;
    const p = (h >= 25 ? (h - 20) / 900 : 0) + (war ? 0.012 : 0) + (rival ? 0.004 : 0);
    if (p <= 0) continue;
    const kind: Threat['kind'] = h >= 45 || war ? 'shank' : 'beat';
    const why = war ? WAR : h >= 25 ? 'He has not forgotten what you did to him.' : 'A grudge between your people has found its way inside.';
    if (!best || p > best.p) best = { by: x, kind, why, p: p + skill(x, 'nerve') / 4000 };
  }
  // a debt that has gone bad belongs to whoever you owe it to
  for (const o of my.owes) {
    const late = w.day - o.day - 30;
    const car = cars.find((x) => x.key === o.to);
    const b = car?.boss;
    if (late > 0 && b && b.id !== me.id && !letLie(w, me, b.id)) {
      const p = 0.02 + late / 3000;
      if (!best || p > best.p) best = { by: b, kind: 'beat', why: LATE, p };
    }
  }
  return best;
}

/** One day of danger for the player. */
export function dangerDaily(c: Ctx, ps: PrisonState, me: Person) {
  const { w, rng } = c;
  const my = meOf(me.inside!);
  const inHole = !!my.hole && my.hole > w.day;
  // new word
  if (!inHole && (my.threats?.length ?? 0) < 2 && w.day - (w.player.pen?.called ?? -9999) >= TALKED) {
    const pr = pressure(c, ps, me);
    if (pr) {
      const calm = 1 - Math.min(0.5, my.fear / 200) - Math.min(0.25, me.inside!.juice / 400);
      const base = pr.p * calm * (0.6 + ps.tension / 80);
      if (rng.chance(base)) promise(c, ps, pr.by, me, pr.kind, pr.why);
    }
  }
  // old word kept
  const due = (my.threats ?? []).filter((t) => t.due <= w.day);
  if (!due.length) return;
  my.threats = (my.threats ?? []).filter((t) => t.due > w.day);
  for (const t of due) {
    const by = w.people[t.by];
    if (!by || !isAlive(by) || !by.inside || by.inside.prison !== me.inside!.prison) continue;
    if (inHole || (by.inside.me?.hole ?? 0) > w.day) { tell(me, `${nm(by)} could not get at you. It will keep.`); my.threats.push({ ...t, due: w.day + rng.int(6, 12) }); continue; }
    if (sought.call?.(c, by.id, t.why === WAR ? 'war' : t.why === LATE ? 'owed' : undefined)) continue;
    land(c, ps, me, by, t);
  }
}

/** Where the yard takes over from the dice: a man who means it comes for the player out there, and he plays it (pen/). */
export const sought: { call?: (c: Ctx, by: number, over?: 'war' | 'owed') => boolean } = {};

export function land(c: Ctx, ps: PrisonState, me: Person, by: Person, t: Threat) {
  const { w, rng } = c;
  const my = meOf(me.inside!);
  const cars = carsOf(w, ps);
  const mine = carOf(cars, me);
  const crew = (mine?.men.length ?? 1) - 1;
  const guard = staffAt(ps, t.sec ?? 'yard').some((g) => g.owner && g.owner === mine?.key);
  const armed = (my.stash.blades ?? 0) > 0;
  const defence = Math.min(0.2, crew * 0.05) + (guard ? 0.2 : 0) + (armed ? 0.12 : 0) + my.fear / 400 + me.inside!.juice / 600 + (my.warnedOff ? 0.25 : 0);
  my.warnedOff = undefined;
  const lands = rng.chance(clamp(0.78 - defence, 0.1, 0.85));
  const where = lc(sectionName(sectionDef(t.sec ?? 'yard')!, ps.key));
  if (!lands) {
    earnJuice(w, me, 'faced_down', 12);
    my.fear = Math.min(100, my.fear + 6);
    const mate = mine?.men.find((x) => x.id !== me.id);
    if (crew > 0 && mate) acts_beating(c, mate, by, `in ${where}`);
    ps.tension = Math.min(100, ps.tension + 3);
    tell(me, `${nm(by)} came for you in ${where} and found you ready. ${crew > 0 ? 'Your people were there before he was.' : 'It was over quickly.'} The block saw it.`);
    return;
  }
  acts_beating(c, by, me, `in ${where}`);
  if (t.kind === 'shank') me.health = Math.max(6, me.health - rng.int(14, 30));
  if (t.kind === 'shank' && me.health < 22 && rng.chance(0.12)) { acts_murder(c, by, me, { place: `in ${where}` }); return; }
  if (!me.inside) return;   // the beating killed him: nothing left to hurt
  me.inside.juice = Math.max(0, me.inside.juice - 6);
  my.hurtUntil = w.day + rng.int(6, 16);
  if (ps.sec?.infirmary) my.at = 'infirmary';
  ps.tension = Math.min(100, ps.tension + 5);
  if (ps.sec?.[t.sec ?? 'yard']) ps.sec[t.sec ?? 'yard'].scrut = Math.min(100, ps.sec[t.sec ?? 'yard'].scrut + 15);
  tell(me, `${nm(by)} kept ${his(by)} word in ${where}. ${t.kind === 'shank' ? 'You did not see the blade until you felt it.' : 'It was done with fists and a sock full of batteries.'} You woke up in the infirmary with ${first(by)}'s name in your mouth.`);
}

/** The guards turn a cell over. What they find depends on what you kept and who you pay. */
export function shakedown(c: Ctx, ps: PrisonState, me: Person) {
  const { w, rng } = c;
  const my = meOf(me.inside!);
  const mine = carOf(carsOf(w, ps), me);
  const paid = (ps.staff ?? []).some((g) => g.owner && g.owner === mine?.key);
  ps.tension = Math.min(100, ps.tension + 2);
  const blades = my.stash.blades ?? 0;
  if (blades > 0 && !(paid && rng.chance(0.6))) {
    my.stash.blades = 0;
    const out = catchOut(c, ps, me, 0.85, 'They turned your cell over and found what you kept in it.', true);
    if (!out) tell(me, 'They turned your cell over at dawn. They found the blade, and you found out what a guard looks like when he has decided to let it go. It cost you.');
    me.inside!.juice = Math.max(0, me.inside!.juice - 3);
  } else tell(me, `They turned the ${blades > 0 ? 'cells' : 'block'} over at dawn. ${blades > 0 ? 'Somebody had said a word, and the sergeant looked the other way.' : 'They found nothing on you, and enough on others to keep the block sour for a week.'}`);
}
