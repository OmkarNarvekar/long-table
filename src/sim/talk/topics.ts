// What the player can say across a table. Every move does something real: the soft ones bring a man's guard down if they
// suit him (a family man never tires of his children, a paranoid one wonders why you ask), the questions get whatever he
// truly knows, what you give him changes what he believes, and leaning on him works on some men and not on others.
import type { Memory, Person, Talk, TalkMove, World } from '../types';
import { YEAR, yearOf } from '../calendar';
import { age, closeKin, feel, getRel, has, hatred, isAlive, isInside, isLawman, kinLabel, loyalty, P, recompute, remember, skill, type Ctx } from '../world';
import { rankValue } from '../outfits';
import { friendsOf, isFriend, rivalsOf } from '../ties';
import { warn as warnHim, revealSecret } from '../acts';
import { secretPhrase } from '../player';
import { Cap, first, He, he, him, his, memoryLine, nm, yearOfDay } from '../text';
import { about, line } from './voice';
import { beliefOdds, blames, deadToAsk, hearsay, knowsPlot, learnPlot, learnSecret, plotOn, rethink, tellsAbout, toldOf, worstEnemy, type Tell } from './tells';
import { reads } from './sitdown';
import { giveWord, wordOn } from './word';
import { giversOf, helpWant, knowsWant, learnWant, outfitFor, placeOf, tendWant, wantSays } from './wants';
import { got, hear, luck, PLACES, registerTopics, room, shift, WANTS, type TopicDef, type Vars } from './kit';

const isPrivate = (t: Talk) => !!PLACES[t.place]?.private;
const over = (me: Person, x: Person) => me.outfitId !== null && me.outfitId === x.outfitId && rankValue(me.rank) > rankValue(x.rank);
const under = (me: Person, x: Person) => me.outfitId !== null && me.outfitId === x.outfitId && rankValue(me.rank) < rankValue(x.rank);

// ---------------------------------------------------------------- the soft ways round

/** How it would go down with him, from about -2 to 2, by his nature and the day he is having. */
const TASTE: Record<string, Record<string, number>> = {
  kids: { familyman: 1.5, widower: -0.3, lonewolf: -1.1, paranoid: -1, philanderer: -0.4, oldschool: 0.4, merciful: 0.4 },
  work: { greedy: 1, proud: 0.5, climber: 1, paranoid: -1, spendthrift: -0.4, collegeman: 0.4, lonewolf: -0.2 },
  old: { oldschool: 1.5, offtheboat: 0.4, orphan: -1.2, modern: -1.1, raisedinside: -0.6, widower: 0.3 },
  praise: { proud: 1.5, climber: 0.9, humble: -0.7, paranoid: -1.3, sharp: -0.7, hotblooded: 0.6, handsome: 0.4, trusting: 0.4 },
  quiet: { hotblooded: 0.9, proud: 0.5, trusting: 0.6, drinker: 0.5, lonewolf: -0.6, paranoid: -1.1, patient: -0.8, sharp: -0.8, cruel: -0.4 },
  yours: { merciful: 1, familyman: 0.9, trusting: 0.7, widower: 0.6, orphan: 0.5, forgiving: 0.5, cruel: -1.3, lonewolf: -0.6, greedy: -0.4 },
  drink: { drinker: 1.6, spendthrift: 0.5, hotblooded: 0.3, devout: -1.5, patient: -0.3, paranoid: -0.7, addict: 0.3 },
  joke: { hotblooded: 0.4, drinker: 0.5, gambler: 0.4, spendthrift: 0.3, devout: -0.9, cruel: -0.5, humble: 0.3, lonewolf: -0.5 },
  health: { sickly: 0.8, proud: -1, robust: -0.5, veteran: -0.3, humble: 0.4, paranoid: -0.9 },
  odds: { gambler: 1.6 }, war: { veteran: 0.4, scarred: -0.4, lonewolf: -0.5, drinker: 0.4 }, village: { offtheboat: 1.1, oldschool: 0.4, modern: -0.6 }, pray: { devout: 1.7, godless: -2 },
  pay: { greedy: 1.5, proud: -0.6, humble: 0.4, spendthrift: -0.2 },
};
const BASE: Record<string, number> = { kids: 0.5, work: 0.45, old: 0.25, praise: 0.35, quiet: -0.25, yours: 0.35, drink: 0.45, joke: 0.05, health: 0.4, odds: 0.3, war: 0.1, village: 0.4, pray: 0.1, pay: 0.35 };
export function reception(w: World, me: Person, x: Person, t: Talk, key: string): number {
  let v = BASE[key] ?? 0;
  for (const k of x.traits) v += TASTE[key]?.[k] ?? 0;
  if (key === 'kids' && x.sex === 'f') v += 0.4;
  if (key === 'old') v += (age(w, x) - 45) * 0.03;
  if (key === 'work') v += x.outfitId !== null && x.outfitId !== me.outfitId ? -1.1 : 0.2;
  if (key === 'quiet') v += (skill(me, 'cunning') - 10) * 0.07 + (t.guard <= 40 ? 0.4 : 0);
  if (key === 'joke') v += (skill(me, 'presence') - 9) * 0.13 - (t.temper > 40 ? 0.9 : 0);
  if (key === 'yours') v += isFriend(w, x.id, me.id) ? 0.7 : x.houseId === me.houseId ? 0.5 : 0;
  if (key === 'health') v += age(w, x) >= 60 ? 0.6 : 0;
  // a man on his guard hears a question behind the question; a man enjoying himself does not
  return v - Math.max(0, t.guard - 58) * 0.028 - Math.max(0, t.temper - 45) * 0.02 + Math.max(0, t.warm) * 0.012 + (luck(w, x, `r:${key}`, 40) - 0.5) * 0.5;
}
const readHint = (key: string) => (w: World, me: Person, x: Person, t: Talk): string | undefined => {
  if (!reads(w, x)) return undefined;
  const v = reception(w, me, x, t, key);
  return v >= 1.3 ? `${He(x)} never tires of it.` : v >= 0.35 ? 'It should go down well.' : v >= -0.3 ? 'It could go either way.' : `${He(x)} does not care for it.`;
};
/** What a soft subject comes close to, if he is after something. */
const NEAR: Record<string, readonly string[]> = {
  kids: ['boy_in', 'boy_out', 'match', 'let_in', 'home'], work: ['button', 'crew', 'place', 'ease', 'over', 'chair'], old: ['blood', 'amends', 'rid'],
  yours: ['home', 'boy_out', 'let_in', 'match'], praise: ['button', 'crew', 'chair'], health: ['chair', 'crew'], drink: ['rid', 'over', 'amends'],
};
const near = (x: Person) => [
  `${Cap(his(x))} hand stopped on the way to the cup, and then went on.`, `${He(x)} started to say something else, and moved the salt an inch, and moved it back.`,
  `${He(x)} looked at the door, and then at you, and then at nothing.`, `Something went across ${his(x)} face. It was gone before you could put a name to it.`,
  `${He(x)} laughed a second late.`,
];
export function soft(c: Ctx, me: Person, x: Person, t: Talk, key: string, vars: Vars = {}, say?: string): boolean {
  const { w, rng } = c;
  const v = reception(w, me, x, t, key), good = v + (rng.next() - 0.5) * 1.1 > 0;
  const said = line(c, x, say ?? `${key}_${good ? 'good' : 'bad'}`, vars) || line(c, x, good ? 'glad' : 'sour');
  hear(t, said);
  const k = t.again ? 0.6 : 1;
  if (good) shift(t, -(7 + Math.min(6, 2.4 * Math.max(0, v))) * k, -5, (6 + Math.min(6, 2.4 * Math.max(0, v))) * k);
  else shift(t, 4, 5, -4);
  if (good && x.want && !knowsWant(w, x) && NEAR[key]?.includes(x.want.kind) && !t.near) {
    t.near = 16;
    room(t, rng.pick(near(x)));
  }
  return good;
}

const child = (w: World, x: Person) => { const k = x.children.map((id) => P(w, id)).filter((q): q is Person => isAlive(q) && age(w, q) >= 2 && q.id !== w.player.charId); return k.length ? k[Math.floor(luck(w, x, 'child', 60) * k.length)] : undefined; };
const lost = (w: World, x: Person) => x.children.map((id) => P(w, id)).find((q) => q?.died !== undefined && w.day - q.died < 25 * YEAR);

/** Something about the player's own house that is true today. */
function ownHouse(w: World, me: Person, x: Person): string {
  const xs: string[] = [], n = nm, wife = P(w, me.spouse), ma = P(w, me.mother), pa = P(w, me.father);
  const kid = me.children.map((id) => P(w, id)).filter((q): q is Person => isAlive(q));
  if (isAlive(wife) && wife.id !== x.id && feel(w, wife.id, me.id).affection < 12) xs.push(`${first(wife)} has not said ten words to you since Sunday`);
  const baby = kid.find((q) => age(w, q) < 2);
  if (baby) xs.push(`the baby has not let anybody sleep since it got here`);
  const ill = kid.find((q) => q.health < 55) ?? (isAlive(ma) && ma.health < 45 ? ma : undefined);
  if (ill) xs.push(`${first(ill)} is not well, and the doctor has started taking the stairs slowly`);
  if (pa?.died !== undefined && w.day - pa.died < 4 * YEAR) xs.push(`you still take your hat off in the hall, for your father`);
  const away = closeKin(w, me).find((q) => isAlive(q) && q.id !== x.id && isInside(w, q));
  if (away) xs.push(`${first(away)} writes from inside, and it is all about the food`);
  if (me.wealth < 120) xs.push(`you know to the dollar what is in the tin over the stove`);
  if (isAlive(ma) && ma.id !== x.id) xs.push(`your mother has stopped asking what you do and started lighting candles`);
  xs.push(`the roof leaks on the landing and you have been meaning to see to it since the spring`, `you lie awake some nights and count the doors`);
  void n;
  return xs[Math.floor(luck(w, x, 'own', 21) * xs.length)];
}
/** Something he has really done that he would not mind hearing about. */
function credit(w: World, me: Person, x: Person): string {
  const xs: string[] = [];
  const v = w.venues.find((q) => q.manager === x.id);
  if (has(x, 'didtime')) xs.push(`${he(x)} did ${his(x)} time and never said a name`);
  if (has(x, 'hero')) xs.push(`they still talk about ${him(x)} on ${his(x)} own street`);
  if (v) xs.push(`${v.name} was a hole before ${he(x)} had it`);
  if ((x.scores ?? 0) >= 4) xs.push(`people ask for ${him(x)} by name when there is work`);
  if (x.rep.honour >= 22) xs.push(`${his(x)} word is good, and that people say so`);
  if (x.rep.generosity >= 22) xs.push(`there are families who eat because of ${him(x)}`);
  if (x.rep.menace >= 34) xs.push(`rooms go quiet when ${he(x)} comes in`);
  if (getRel(w, me.id, x.id)?.mems.some((m) => (m.kind === 'debt' || m.kind === 'bond') && m.w >= 10)) xs.push(`you have not forgotten what ${he(x)} did for you`);
  xs.push(`${he(x)} is looking well, and that it must be the work`);
  return xs[Math.floor(luck(w, x, 'credit', 30) * xs.length)];
}
const sipping = new Set(['bar', 'dinner', 'cabaret', 'cards', 'kitchen', 'sunday', 'fights']);
const bought = new Set(['bar', 'dinner', 'cabaret', 'coffee']);

const SOFT: TopicDef[] = [
  {
    key: 'kids', tone: 'soft', label: (_w, _m, x) => `Ask after ${his(x)} family`, hint: readHint('kids'),
    weight: (w, me, x) => (x.houseId === me.houseId ? 0 : child(w, x) ? 1.5 : 0) + (x.want && NEAR.kids.includes(x.want.kind) ? 0.2 : 0),
    run: (c, me, x, t) => {
      const k = child(c.w, x), d = lost(c.w, x);
      if (d && c.rng.chance(0.45) && t.guard < 62) { soft(c, me, x, t, 'kids', { dead: first(d), year: yearOfDay(d.died ?? c.w.day), kid: k ? first(k) : undefined }, 'kids_lost'); shift(t, -4, -8, 3); return; }
      soft(c, me, x, t, 'kids', { kid: k ? first(k) : undefined });
    },
  },
  { key: 'work', tone: 'soft', label: () => 'Ask how business is', hint: readHint('work'), weight: (w, _m, x) => (x.outfitId !== null || w.venues.some((v) => v.proprietor === x.id) ? 1.3 : 0.4), run: (c, me, x, t) => { soft(c, me, x, t, 'work'); } },
  { key: 'old', tone: 'soft', label: () => 'Get on to the old days', hint: readHint('old'), weight: (w, me, x) => (age(w, x) >= 42 || age(w, x) - age(w, me) >= 10 ? 1.2 : 0), run: (c, me, x, t) => { soft(c, me, x, t, 'old'); } },
  { key: 'praise', tone: 'soft', label: (w, me, x) => `Tell ${him(x)} ${credit(w, me, x)}`, hint: readHint('praise'), weight: () => 1.05, run: (c, me, x, t) => { soft(c, me, x, t, 'praise'); } },
  { key: 'quiet', tone: 'soft', label: () => 'Say nothing, and wait', hint: readHint('quiet'), weight: (_w, me, _x, t) => (t.turn > 0 ? 0.75 + skill(me, 'cunning') * 0.02 : 0), run: (c, me, x, t) => { if (soft(c, me, x, t, 'quiet')) shift(t, -5); } },
  {
    key: 'yours', tone: 'soft', label: (w, me, x) => `Tell ${him(x)} ${ownHouse(w, me, x)}`, hint: (w, me, x, t) => readHint('yours')(w, me, x, t) ?? 'A man who has been told something will often tell you something.', weight: (_w, _m, x) => (x.houseId === _m.houseId ? 0 : 1.1),
    run: (c, me, x, t) => { if (soft(c, me, x, t, 'yours')) { shift(t, -5); remember(c.w, x.id, me.id, { kind: 'bond', act: 'confided_in', w: 3, stack: 300 }); } },
  },
  { key: 'drink', tone: 'soft', label: (_w, _m, x) => `Fill ${his(x)} glass`, hint: readHint('drink'), weight: (w, _m, x, t) => (sipping.has(t.place) && age(w, x) >= 17 ? 1.2 : 0), run: (c, me, x, t) => { if (soft(c, me, x, t, 'drink')) shift(t, has(x, 'drinker') ? -9 : -3, has(x, 'hotblooded') ? 9 : 3); } },
  { key: 'joke', tone: 'soft', label: () => 'Tell the one about the bishop and the bookmaker', hint: readHint('joke'), weight: (_w, me) => 0.45 + skill(me, 'presence') * 0.03, run: (c, me, x, t) => { if (soft(c, me, x, t, 'joke')) shift(t, 0, -8); } },
  { key: 'health', tone: 'soft', label: (_w, _m, x) => `Ask how ${he(x)} is, and wait for the answer`, hint: readHint('health'), weight: (w, _m, x) => (age(w, x) >= 52 || x.health < 55 || has(x, 'sickly') ? 1.1 : 0), run: (c, me, x, t) => { soft(c, me, x, t, 'health'); } },
  { key: 'odds', tone: 'soft', label: (_w, _m, x) => `Ask what ${he(x)} likes on Saturday`, hint: readHint('odds'), weight: (_w, _m, x) => (has(x, 'gambler') ? 1.7 : 0), run: (c, me, x, t) => { soft(c, me, x, t, 'odds'); } },
  { key: 'war', tone: 'soft', label: (_w, _m, x) => `Ask where ${he(x)} served`, hint: readHint('war'), weight: (_w, me, x) => (has(x, 'veteran') ? (has(me, 'veteran') ? 1.8 : 1) : 0), run: (c, me, x, t) => { if (soft(c, me, x, t, 'war') && has(me, 'veteran')) shift(t, -8, 0, 6); } },
  { key: 'village', tone: 'soft', label: () => 'Ask about the other side', hint: readHint('village'), weight: (_w, _m, x) => (has(x, 'offtheboat') ? 1.4 : 0), run: (c, me, x, t) => { soft(c, me, x, t, 'village'); } },
  { key: 'pray', tone: 'soft', label: (_w, _m, x) => `Go back in and light one with ${him(x)}`, hint: readHint('pray'), weight: (_w, _m, x, t) => (t.place === 'mass' ? 2 : has(x, 'devout') && t.place === 'sunday' ? 1 : 0), run: (c, me, x, t) => { if (soft(c, me, x, t, 'pray')) shift(t, -4, -14); } },
  { key: 'pay', tone: 'soft', label: () => 'Pick up the bill before it is put down', hint: readHint('pay'), weight: (_w, _m, _x, t) => (bought.has(t.place) && t.left <= 2 ? 1.4 : 0), run: (c, me, x, t) => { soft(c, me, x, t, 'pay'); } },
];

// ---------------------------------------------------------------- questions

/** He will not say. Remember how shut he was, so that asking again has to wait until that has moved. */
function refuse(t: Talk, key: string) { (t.tried ??= {})[key] = t.guard; t.refused = key; }
/** Is there any use in asking (again)? */
const open = (t: Talk, key: string) => t.tried?.[key] === undefined || t.tried[key] - t.guard >= 9;
const NEARLY: Record<string, string> = {
  button: 'It has to do with the outfit.', crew: 'It has to do with the outfit.', chair: 'It has to do with the outfit, and with somebody above him.', over: 'It has to do with the outfit, and he looked round first.',
  place: 'It is about a place.', ease: 'It is about the shop.', rid: 'There is a name in it.', blood: 'There is a name in it, and he would not say the name.', boy_in: 'It is something at home.', boy_out: 'It is something at home, and he is not sleeping over it.',
  let_in: 'It is about you, and what you do.', match: 'It is something at home.', home: 'It is about you.', amends: 'It is about you.',
};

export function askWant(c: Ctx, me: Person, x: Person, t: Talk, force = false) {
  const { w, rng } = c;
  const g = force ? 0 : t.guard - (t.near ?? 0);
  const want = tendWant(c, x, me);
  if (!want) { hear(t, line(c, x, 'want_none') || 'Nothing. I am all right.'); room(t, `You believed ${him(x)}, more or less.`); t.said.push('want'); return; }
  const d = WANTS[want.kind];
  if (d.hidden?.(w, x, want, me)) {
    hear(t, line(c, x, 'want_lie') || line(c, x, 'want_shut'));
    if (rng.chance(0.3 + (skill(me, 'cunning') - skill(x, 'cunning')) * 0.045)) { room(t, `${He(x)} said it well. ${He(x)} had had it ready.`); got(t, `${first(x)} is after something, and it is not what ${he(x)} says it is.`); }
    t.said.push('want');
    return;
  }
  if (g <= 42) {
    const s = wantSays(w, x, want);
    hear(t, line(c, x, s.key, s.vars) || Cap(d.what(w, x, want)) + '.');
    learnWant(w, x);
    got(t, `${first(x)} wants ${d.what(w, x, want)}.`);
    t.said.push('want'); t.refused = undefined;
    shift(t, -5, 0, 3);
  } else if (g <= 66) {
    hear(t, line(c, x, 'want_half'));
    const n = NEARLY[want.kind];
    if (n) room(t, x.sex === 'm' ? n : n.replace(/\bhim\b/g, 'her').replace(/\bhe\b/g, 'she'));
    refuse(t, 'want');
  } else { hear(t, line(c, x, 'want_shut')); shift(t, 2, 2); refuse(t, 'want'); }
}

/** The best thing he will say with his guard where it is, and whether he is sitting on something better. */
function pickTell(w: World, x: Person, t: Talk, list: Tell[], force: boolean): { say?: Tell; held?: Tell } {
  const quiet = isPrivate(t), pay = (q: Tell) => q.guard - (!quiet && /^(plot|secret|faction)/.test(q.key) ? 14 : 0);
  const fresh = list.filter((q) => !t.said.includes(q.key));
  const ok = force ? fresh[0] : fresh.find((q) => t.guard <= pay(q));
  void w; void x;
  return { say: ok, held: fresh.find((q) => q !== ok && q.weight > (ok?.weight ?? 0) && t.guard <= q.guard + 16) };
}
function tellIt(c: Ctx, x: Person, t: Talk, q: Tell, key: string) {
  hear(t, line(c, x, key) || line(c, x, 'tell_lead'));
  room(t, q.text);
  q.learn?.(c);
  if (q.got) got(t, q.got);
  t.said.push(q.key);
  if (q.once) (c.w.player.marks ??= {})[q.once] = c.w.day;
}
function holding(c: Ctx, x: Person, t: Talk) {
  room(t, !isPrivate(t) ? c.rng.pick([`${He(x)} looked round the room before ${he(x)} answered. There is more, and it is not going to be said in here.`, `${He(x)} stopped, and looked at who was near. Another place, and ${he(x)} might have gone on.`])
    : c.rng.pick([`There is more. You could see ${him(x)} decide to keep it.`, `${He(x)} got as far as the start of a name, and coughed.`]));
}

export function askAbout(c: Ctx, me: Person, x: Person, t: Talk, id: number, force = false) {
  const { w } = c, y = P(w, id);
  if (!isAlive(y)) { hear(t, line(c, x, 'about_shut', {})); return; }
  const f = feel(w, x.id, y.id), v = about(w, x, y), h = hatred(w, x.id, y.id), key = `about:${id}`;
  if (!force && t.guard > 74) { hear(t, line(c, x, 'about_shut', v)); shift(t, 2, 1); refuse(t, key); return; }
  hear(t, line(c, x, h >= 20 ? 'about_hate' : f.affection >= 22 ? 'about_like' : f.fear >= 34 ? 'about_fear' : f.respect >= 28 ? 'about_respect' : 'about_none', v));
  const { say, held } = pickTell(w, x, t, tellsAbout(w, me, x, y), force);
  if (say) { tellIt(c, x, t, say, 'tell_lead'); if (h >= 20) shift(t, -5, 6, 3); t.refused = undefined; }
  else if (getRel(w, x.id, y.id)) { hear(t, line(c, x, 'tell_none')); }
  if (held) { holding(c, x, t); refuse(t, key); }
}
export function askHear(c: Ctx, me: Person, x: Person, t: Talk, force = false) {
  const { w } = c;
  const { say, held } = pickTell(w, x, t, hearsay(w, me, x), force);
  if (say) { tellIt(c, x, t, say, 'heard_lead'); t.refused = undefined; } else hear(t, line(c, x, 'heard_none'));
  if (held) { holding(c, x, t); refuse(t, 'hear'); } else if (!say) t.said.push('hear');
}
export function askDeed(c: Ctx, me: Person, x: Person, t: Talk, id: number, force = false) {
  const { w, rng } = c;
  const q = deadToAsk(w, me, x).find((y) => y.who.id === id);
  if (!q) { hear(t, line(c, x, 'deed_shut')); return; }
  const b = blames(q.deed, x.id), did = q.deed.actor === x.id;
  // the man who did it does not say so; a cunning one gives you somebody else
  if (did) {
    const foe = worstEnemy(w, x, [me.id]);
    if (foe && skill(x, 'cunning') >= 11 && rng.chance(0.6)) {
      hear(t, line(c, x, 'deed_lead')); room(t, `${He(x)} says it was ${nm(foe.who)}.`);
      if (rng.chance(0.3 + (skill(me, 'cunning') - skill(x, 'cunning')) * 0.05)) { room(t, `${He(x)} said it too quickly, and then ${he(x)} said it again.`); got(t, `${first(x)} says ${nm(foe.who)} killed ${first(q.who)}. You did not like how ${he(x)} said it.`); }
      else { rethink(c, q.deed, me, foe.who.id); got(t, `${first(x)} says ${nm(foe.who)} killed ${nm(q.who)}.`); }
    } else { hear(t, line(c, x, 'deed_shut')); shift(t, 8, 6); }
    return;
  }
  const y = P(w, b);
  const loyalTo = y ? loyalty(w, x.id, y.id) - loyalty(w, x.id, me.id) : 0;
  if (y && (force || t.guard <= 46 - Math.max(0, loyalTo) * 0.6 - (isPrivate(t) ? 0 : 10))) {
    hear(t, line(c, x, 'deed_lead'));
    room(t, `${He(x)} says it was ${y.id === me.id ? 'you, and waits' : nm(y)}.`);
    if (y.id !== me.id) { rethink(c, q.deed, me, y.id); got(t, `${first(x)} says ${nm(y)} killed ${nm(q.who)}.`); }
    t.refused = undefined;
    return;
  }
  hear(t, line(c, x, 'deed_shut'));
  if (y && t.guard <= 72) { room(t, `${He(x)} knows a name. It got as far as ${his(x)} teeth.`); refuse(t, `deed:${id}`); }
}

/** People worth asking him about. Only the ones anybody would think to ask about: the list itself gives nothing away. */
function people(w: World, me: Person, x: Person, t: Talk): TalkMove[] {
  const n = new Map<number, number>();
  const add = (p: Person | undefined, v: number) => { if (isAlive(p) && p.id !== me.id && p.id !== x.id && p.houseId !== me.houseId && age(w, p) >= 16) n.set(p.id, Math.max(n.get(p.id) ?? 0, v)); };
  const o = outfitFor(w, me), q = outfitFor(w, x);
  for (const r of rivalsOf(w, me)) add(r, 6);
  if (o) { add(P(w, o.boss), 4); add(P(w, me.capo), 4.4); }
  if (q && q.id !== o?.id) { add(P(w, q.boss), 5); add(P(w, x.capo), 3); }
  for (const id of [...w.player.guys ?? []]) add(P(w, id), 2.4);
  for (const r of friendsOf(w, me)) add(r, 2);
  for (const r of [...friendsOf(w, x), ...rivalsOf(w, x)]) add(r, 3.4);
  for (const k of closeKin(w, x)) if (k.outfitId !== null) add(k, 2.6);
  if (o) for (const id of w.idx?.relsBy.get(x.id) ?? []) { const p = w.people[id]; if (isAlive(p) && p.outfitId === o.id && (p.rank === 'capo' || p.rank === 'underboss' || p.rank === 'consigliere')) add(p, 3); }
  return [...n].filter(([id]) => open(t, `about:${id}`) && !t.said.includes(`about:${id}`)).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 7)
    .map(([id]) => { const p = w.people[id]; const k = kinLabel(w, x, p); return { key: String(id), label: nm(p), hint: k ? `${Cap(his(x))} ${k}` : p.outfitId !== null ? `${Cap(p.rank)}${p.outfitId !== me.outfitId ? `, ${w.outfits[p.outfitId]?.name ?? ''}` : ''}` : undefined }; });
}
const chanceWord = (n: number) => (n <= 42 ? 'would tell you' : n <= 66 ? 'might tell you half of it' : 'is not going to tell you yet');

const ASK: TopicDef[] = [
  {
    key: 'want', tone: 'ask', again: true, label: (_w, _m, x) => `Ask what ${he(x)} is after`, hint: (_w, _m, x, t) => `As ${he(x)} is now, ${he(x)} ${chanceWord(t.guard - (t.near ?? 0))}.`,
    weight: (w, _m, x, t) => (knowsWant(w, x) || t.said.filter((k) => k === 'want').length > 1 || (x.want && t.lines.length > 0 && t.said.includes('want') && !t.tried?.want) || !open(t, 'want') ? 0 : 2 + Number(t.guard <= 46) + Number(!!t.near)),
    run: (c, me, x, t) => askWant(c, me, x, t),
  },
  {
    key: 'about', tone: 'ask', again: true, label: (_w, _m, x) => `Ask ${him(x)} about somebody`, hint: (_w, _m, x) => `What ${he(x)} thinks of them, and whatever ${he(x)} knows.`,
    weight: (_w, _m, _x, t) => 1.5 - t.said.filter((k) => k === 'about').length * 0.5, subs: people,
    said: (w, _m, x, _t, sub) => `You ask ${him(x)} about ${nm(P(w, Number(sub)))}.`,
    run: (c, me, x, t, sub) => { t.said.push(`about:${sub}`); askAbout(c, me, x, t, Number(sub)); },
  },
  {
    key: 'hear', tone: 'ask', again: true, label: (_w, _m, x) => `Ask what ${he(x)} is hearing`, hint: () => undefined,
    weight: (_w, _m, _x, t) => (t.said.filter((k) => k === 'hear').length > 1 || !open(t, 'hear') ? 0 : 1.4 + Number(t.guard <= 50) * 0.5 - t.said.filter((k) => k === 'hear').length * 0.8),
    run: (c, me, x, t) => askHear(c, me, x, t),
  },
  {
    key: 'deed', tone: 'ask', again: true, label: (_w, _m, x) => `Ask ${him(x)} who killed somebody`, hint: (_w, _m, x) => `${He(x)} will tell you what ${he(x)} believes. It may not be so.`,
    weight: (w, me, x) => { const q = deadToAsk(w, me, x)[0]; return q ? 1.2 + (q.who.houseId === me.houseId ? 1.6 : 0) : 0; },
    subs: (w, me, x, t) => deadToAsk(w, me, x).filter((q) => open(t, `deed:${q.who.id}`) && !t.said.includes(`deed:${q.who.id}`)).map((q) => ({ key: String(q.who.id), label: nm(q.who), hint: `${yearOf(q.deed.day)}, ${q.deed.place}` })),
    said: (w, _m, x, _t, sub) => `You ask ${him(x)} who killed ${nm(P(w, Number(sub)))}.`,
    run: (c, me, x, t, sub) => { t.said.push(`deed:${sub}`); askDeed(c, me, x, t, Number(sub)); },
  },
  {
    key: 'you', tone: 'ask', label: (_w, _m, x) => `Ask how you stand with ${him(x)}`, hint: () => 'You will be told what is counted, on both sides.', weight: () => 0.95,
    run: (c, me, x, t) => {
      const { w } = c, r = getRel(w, x.id, me.id), f = feel(w, x.id, me.id);
      const bad = r?.mems.filter((m) => BAD.has(m.kind) && m.w >= 5).sort((a, b) => b.w - a.w)[0], good = r?.mems.filter((m) => (m.kind === 'bond' || m.kind === 'debt' || m.kind === 'esteem') && m.w >= 5).sort((a, b) => b.w - a.w)[0];
      if (t.guard > 72 && f.fear < 30) { hear(t, line(c, x, 'you_even')); shift(t, 1); return; }
      hear(t, line(c, x, bad && (bad.w >= (good?.w ?? 0) || f.affection < 0) ? 'you_bad' : f.fear >= 40 && f.affection < 14 ? 'you_fear' : good || f.affection >= 16 ? 'you_good' : 'you_even', { year: bad ? yearOfDay(bad.day) : undefined }));
      if (bad) { room(t, memoryLine(w, x, bad, false)); got(t, `What ${first(x)} holds against you goes back to ${yearOfDay(bad.day)}.`); }
      if (good && (!bad || t.guard <= 50)) room(t, `${bad ? `On the other side, ${he(x)} has not forgotten this. ` : ''}${memoryLine(w, x, good, false)}`);
      toldOf(w, x.id);
      shift(t, -4, bad ? 4 : -2, 3);
    },
  },
];

// ---------------------------------------------------------------- what you give

const BAD = new Set(['wound', 'betrayal', 'humiliation', 'slight']);
/** What he has most against the player, if it is worth clearing up. */
export const sorest = (w: World, x: Person, me: Person): Memory | undefined => getRel(w, x.id, me.id)?.mems.filter((m) => BAD.has(m.kind) && m.w >= 6).sort((a, b) => b.w - a.w)[0];
/** Clearing the air: `sorry`, `explain` or `stand`. The odds are his nature's, and how bad it was. */
export function squareOdds(w: World, me: Person, x: Person, t: Talk, m: Memory, how: string): number {
  const f = feel(w, x.id, me.id), deep = Math.max(0, m.w - 12) * 0.009, kin = m.act === 'killed_kin' ? 0.3 : 0;
  const base = how === 'sorry' ? 0.6 + (has(x, 'proud') ? 0.12 : 0) + (has(x, 'forgiving') ? 0.25 : 0) + (has(x, 'devout') ? 0.08 : 0) + (skill(me, 'presence') - 9) * 0.012
    : how === 'explain' ? 0.44 + (skill(me, 'cunning') - skill(x, 'cunning')) * 0.02 + (skill(me, 'presence') - 9) * 0.015 + (has(x, 'patient') ? 0.12 : 0) + (has(x, 'trusting') ? 0.12 : 0) - (has(x, 'hotblooded') ? 0.12 : 0)
      : 0.36 + (has(x, 'oldschool') ? 0.14 : 0) + (has(x, 'cruel') ? 0.12 : 0) + (has(x, 'hotblooded') ? 0.06 : 0) + f.fear * 0.004 + me.rep.menace * 0.002 - (has(x, 'proud') ? 0.12 : 0);
  return Math.max(0.03, Math.min(0.94, base - deep - kin - (has(x, 'vindictive') ? 0.24 : 0) - t.temper * 0.003 + f.trust * 0.002));
}
export function square(c: Ctx, me: Person, x: Person, t: Talk, m: Memory, how: string) {
  const { w, rng } = c;
  const ok = rng.chance(squareOdds(w, me, x, t, m, how)), r = getRel(w, x.id, me.id);
  hear(t, line(c, x, `${how}_${ok ? 'good' : 'bad'}`, { year: yearOfDay(m.day) }));
  if (!r) return;
  if (ok) {
    m.w *= how === 'sorry' ? 0.4 : how === 'explain' ? 0.55 : 0.8;
    recompute(r);
    remember(w, x.id, me.id, how === 'stand' ? { kind: 'esteem', act: 'said_it_to_my_face', w: 9 } : { kind: 'bond', act: how === 'sorry' ? 'apologised' : 'cleared_the_air', w: 7 });
    if (how === 'sorry' && has(me, 'proud')) me.standing = Math.max(0, me.standing - 1);
    shift(t, -12, -22, 10);
    got(t, how === 'stand' ? `${first(x)} knows where you stand on ${yearOfDay(m.day)}, and can live with it.` : `What happened in ${yearOfDay(m.day)} weighs less with ${first(x)} than it did.`);
    tendWant(c, x, me);
  } else {
    if (how !== 'sorry') remember(w, x.id, me.id, { kind: 'slight', act: how === 'stand' ? 'no_regrets' : 'made_excuses', w: 5 });
    shift(t, 7, how === 'stand' ? 24 : how === 'explain' ? 16 : 9, -7);
  }
}
const SQUARES: { key: string; label: string }[] = [{ key: 'sorry', label: 'Say you are sorry' }, { key: 'explain', label: 'Tell him how it was' }, { key: 'stand', label: 'Say you would do it again' }];
export const squareSubs = (w: World, me: Person, x: Person, t: Talk, m: Memory): TalkMove[] => SQUARES.map((s) => ({ key: s.key, label: s.label.replace(' him ', ` ${him(x)} `), tone: s.key === 'stand' ? 'hard' : 'give', hint: `${Math.round(squareOdds(w, me, x, t, m, s.key) * 100)} in 100` }));

/** What the player knows that this man would want to. */
interface News { key: string; label: string; hint?: string; said: string; run: (c: Ctx, me: Person, x: Person, t: Talk) => void }
export function news(w: World, me: Person, x: Person): News[] {
  const out: News[] = [];
  for (const s of w.schemes) {
    if (s.done || s.target !== x.id || s.owner === me.id || !(knowsPlot(w, s) || s.accomplices.includes(me.id))) continue;
    const y = P(w, s.owner);
    if (!isAlive(y)) continue;
    out.push({
      key: `plot:${s.id}`, label: `Warn ${him(x)} about ${nm(y)}`, hint: `${He(x)} would owe you a good deal, and ${first(y)} would find out who talked.`, said: `You tell ${him(x)} what ${nm(y)} is planning.`,
      run: (c, m, p, t) => {
        s.done = true; s.exposed = true; c.w.metrics.schemesExposed++;
        hear(t, line(c, p, 'told_plot', about(c.w, p, y)));
        warnHim(c, m, p, y);
        remember(c.w, y.id, m.id, { kind: 'betrayal', act: 'gave_up_plot', w: s.accomplices.includes(m.id) ? 45 : 22 });
        shift(t, -30, -6, 24); got(t, `${first(p)} owes you ${his(p)} life, and knows it.`);
      },
    });
  }
  for (const d of w.deeds) {
    if (d.act !== 'murder' || out.length > 7) continue;
    const k = d.known[me.id], b = d.known[x.id], v = P(w, d.target);
    if (k === undefined || k === b || k === me.id || k === x.id || !v) continue;
    if (!closeKin(w, x).some((q) => q.id === v.id) && v.houseId !== x.houseId) continue;
    const y = P(w, k), was = P(w, b);
    if (!isAlive(y)) continue;
    const p = beliefOdds(w, me, x, y, false);
    out.push({
      key: `killer:${d.id}`, label: `Tell ${him(x)} who killed ${first(v)}`, hint: `You have it that it was ${nm(y)}. ${was ? `${He(x)} thinks it was ${nm(was)}.` : `${He(x)} does not know.`} ${Math.round(p * 100)} in 100 ${he(x)} believes you.`, said: `You tell ${him(x)} it was ${nm(y)} who killed ${first(v)}.`,
      run: (c, m, q, t) => {
        const ok = c.rng.chance(p);
        hear(t, line(c, q, ok ? 'told_killer' : 'told_doubt', about(c.w, q, y)));
        if (ok) { rethink(c, d, q, y.id); remember(c.w, q.id, m.id, { kind: 'debt', act: 'told_who', w: 20, victim: v.id }); shift(t, -20, 10, 14); got(t, `${first(q)} believes ${nm(y)} killed ${first(v)}.`); }
        else { shift(t, 8, 6, -4); got(t, `${first(q)} does not believe you about ${first(v)}.`); }
      },
    });
  }
  const wife = P(w, x.spouse);
  const aff = isAlive(wife) ? wife.secrets.find((s) => s.kind === 'affair' && s.knownBy.includes(me.id)) : undefined;
  if (wife && aff && aff.about !== me.id) out.push({
    key: `affair:${aff.id}`, label: `Tell ${him(x)} about ${first(wife)}`, hint: `${He(x)} will not thank you for a year, and then ${he(x)} will.`, said: `You tell ${him(x)} about ${first(wife)} and ${nm(P(w, aff.about))}.`,
    run: (c, m, q, t) => { hear(t, line(c, q, 'told_affair', about(c.w, q, wife))); revealSecret(c, wife, aff, m, false); remember(c.w, q.id, m.id, { kind: 'debt', act: 'told_the_truth', w: 14 }); shift(t, -16, 26, 2); got(t, `${first(q)} knows about ${first(wife)}.`); },
  });
  for (const id of w.idx?.relsBy.get(me.id) ?? []) {
    const y = w.people[id];
    if (!isAlive(y) || y.id === x.id) continue;
    const s = y.secrets.find((q) => q.kind === 'skim' && q.about === x.id && q.knownBy.includes(me.id));
    if (s) out.push({
      key: `skim:${y.id}`, label: `Tell ${him(x)} ${nm(y)} has been skimming`, hint: `It will be the end of something for ${first(y)}.`, said: `You tell ${him(x)} the envelopes from ${nm(y)} have been light.`,
      run: (c, m, q, t) => { hear(t, line(c, q, 'told_skim', about(c.w, q, y))); revealSecret(c, y, s, m, false); remember(c.w, q.id, m.id, { kind: 'debt', act: 'told_the_truth', w: 16 }); remember(c.w, y.id, m.id, { kind: 'betrayal', act: 'told_on_me', w: 30 }); shift(t, -14, 12, 10); got(t, `${first(q)} knows about ${first(y)}'s envelopes.`); },
    });
    if (out.length > 9) break;
  }
  // somebody else's business, that he would be glad to have
  for (const id of Object.keys(w.player.wants ?? {})) {
    const y = P(w, Number(id));
    if (!isAlive(y) || y.id === x.id || !y.want || !knowsWant(w, y)) continue;
    const for_him = giversOf(w, y, y.want).some((g) => g.id === x.id) || y.want.who === x.id || x.rivals?.includes(y.id) || (y.outfitId !== null && y.outfitId === x.outfitId && over(x, y));
    if (!for_him || out.length > 9) continue;
    const what = WANTS[y.want.kind]?.what(w, y, y.want) ?? 'something';
    out.push({
      key: `want:${y.id}`, label: `Tell ${him(x)} what ${nm(y)} is after`, hint: `${Cap(what)}. ${first(y)} told you that, or somebody did.`, said: `You tell ${him(x)} what ${nm(y)} is after.`,
      run: (c, m, q, t) => {
        hear(t, line(c, q, 'told_want', about(c.w, q, y)));
        const sore = y.want?.kind === 'chair' && y.want.who === q.id;
        if (sore) { remember(c.w, q.id, y.id, { kind: 'slight', act: 'wants_my_chair', w: 14 }); remember(c.w, q.id, m.id, { kind: 'debt', act: 'told_the_truth', w: 14 }); }
        shift(t, -8, sore ? 8 : 0, 7);
        if (c.rng.chance(0.3)) { remember(c.w, y.id, m.id, { kind: 'slight', act: 'told_on_me', w: 7 }); got(t, `It will get back to ${nm(y)} that you said so.`); }
        else got(t, `${first(q)} was glad to know what ${first(y)} is after.`);
      },
    });
  }
  return out;
}

/** The dead of his whose killing could be hung on somebody else. */
function framable(w: World, me: Person, x: Person): { victim: Person; deed: World['deeds'][number] } | undefined {
  for (let i = w.deeds.length - 1; i >= 0; i--) {
    const d = w.deeds[i];
    if (d.act !== 'murder' || d.public || w.day - d.day > 20 * YEAR || d.witnesses.includes(x.id)) continue;
    const v = P(w, d.target);
    if (v && (closeKin(w, x).some((q) => q.id === v.id) || v.houseId === x.houseId) && d.actor !== x.id) return { victim: v, deed: d };
  }
  return undefined;
}
function scapegoats(w: World, me: Person, x: Person, known: number | undefined): Person[] {
  const xs = [...rivalsOf(w, me)], foe = worstEnemy(w, me);
  if (foe) xs.push(foe.who);
  return [...new Set(xs)].filter((q) => q.id !== x.id && q.id !== known && isAlive(q) && q.houseId !== x.houseId && q.houseId !== me.houseId).slice(0, 4);
}

const GIVE: TopicDef[] = [
  {
    key: 'square', tone: 'give', label: (w, me, x) => { const m = sorest(w, x, me); return `Bring up what happened in ${m ? yearOfDay(m.day) : 'the past'}`; },
    hint: (w, me, x) => { const m = sorest(w, x, me); return m ? memoryLine(w, x, m, false) : undefined; },
    weight: (w, me, x) => { const m = sorest(w, x, me); return m ? 2.4 + m.w * 0.02 : 0; },
    subs: (w, me, x, t) => { const m = sorest(w, x, me); return m ? squareSubs(w, me, x, t, m) : []; },
    said: (_w, _m, x, _t, sub) => (sub === 'sorry' ? `You tell ${him(x)} you are sorry for it.` : sub === 'explain' ? `You tell ${him(x)} how it came about.` : `You tell ${him(x)} you would do it again.`),
    run: (c, me, x, t, sub) => { const m = sorest(c.w, x, me); if (m && sub) square(c, me, x, t, m, sub); },
  },
  {
    key: 'tell', tone: 'give', again: true, label: (_w, _m, x) => `Tell ${him(x)} something ${he(x)} does not know`, hint: () => undefined,
    weight: (w, me, x, t) => { const n = news(w, me, x).filter((q) => !t.said.includes(q.key)); return n.length ? 2 + Number(/^(plot|killer)/.test(n[0].key)) : 0; },
    subs: (w, me, x, t) => news(w, me, x).filter((q) => !t.said.includes(q.key)).slice(0, 6).map((q) => ({ key: q.key, label: q.label, hint: q.hint })),
    said: (w, me, x, _t, sub) => news(w, me, x).find((q) => q.key === sub)?.said ?? `You tell ${him(x)} something.`,
    run: (c, me, x, t, sub) => { const n = news(c.w, me, x).find((q) => q.key === sub); t.said.push(String(sub)); n?.run(c, me, x, t); },
  },
  {
    key: 'word', tone: 'give', label: (_w, _m, x) => `Give ${him(x)} your word on it`, hint: (w, me, x) => { const q = x.want, d = q ? WANTS[q.kind] : undefined, n = q && d ? (d.word ? d.word(w, me, x, q) : 360) : false; return q && d && n ? `To see to it: ${d.what(w, x, q)}. ${n >= 700 ? 'Two years' : n >= 500 ? 'Eighteen months' : 'A year'} to do it in. ${He(x)} will be counting.` : undefined; },
    weight: (w, me, x) => { const q = x.want, d = q ? WANTS[q.kind] : undefined; return q && d && knowsWant(w, x) && (d.word ? d.word(w, me, x, q) !== false : true) && !wordOn(w, me.id, 'want', { to: x.id }) ? 2.6 : 0; },
    said: (_w, _m, x) => `You give ${him(x)} your word that you will see to it.`,
    run: (c, me, x, t) => {
      const { w } = c, q = x.want, d = q ? WANTS[q.kind] : undefined;
      if (!q || !d) return;
      const days = d.word ? d.word(w, me, x, q) : 360;
      if (days === false) return;
      giveWord(c, { by: me.id, to: x.id, what: 'want', days, want: q.kind, since: q.since, who: q.who, ref: q.venue });
      const doubt = me.rep.honour < -6 || (w.words ?? []).some((y) => y.by === me.id && y.end === 'broken' && w.day - (y.done ?? 0) < 6 * YEAR);
      hear(t, line(c, x, doubt ? 'word_doubt' : 'word_good'));
      shift(t, doubt ? -6 : -16, -8, doubt ? 5 : 14);
      got(t, `You gave ${first(x)} your word that you would see to it: ${d.what(w, x, q).replace(/ out of you$/, '')}.`);
    },
  },
  {
    key: 'aim', tone: 'give', label: (_w, _m, x) => `Tell ${him(x)} what you are after yourself`, hint: () => 'It opens a man up. It also means that he knows.', weight: (_w, me, x, t) => (x.houseId !== me.houseId && t.turn > 0 ? 0.8 : 0),
    said: (w, me, x) => { const b = P(w, outfitFor(w, me)?.boss); return `You tell ${him(x)} ${me.rank === 'boss' ? 'you mean to be the last boss in this city who dies in his bed' : me.rank === 'capo' || me.rank === 'underboss' || me.rank === 'consigliere' ? `you think about ${b ? `${first(b)}'s` : 'the'} chair, and that you think about it a good deal` : me.rank === 'soldier' ? 'you want a crew of your own' : me.rank === 'associate' ? 'you want to be made, and that you are tired of holding coats' : 'you want your name to mean something on this street'}.`; },
    run: (c, me, x, t) => {
      const { w } = c, b = P(w, outfitFor(w, me)?.boss);
      hear(t, line(c, x, 'told_you'));
      shift(t, -15, -2, 6);
      remember(w, x.id, me.id, { kind: 'bond', act: 'confided_in', w: 6, stack: 300 });
      // told to the wrong man, it travels
      if (isAlive(b) && b.id !== x.id && b.id !== me.id && TOP.has(me.rank) && loyalty(w, x.id, b.id) > loyalty(w, x.id, me.id) + 8 && c.rng.chance(0.55)) { remember(w, b.id, me.id, { kind: 'slight', act: 'wants_my_chair', w: 12 }); got(t, `You told ${nm(x)} you think about the chair. ${He(x)} is closer to ${first(b)} than to you.`); }
    },
  },
  {
    key: 'lie', tone: 'give', label: (w, me, x) => { const f = framable(w, me, x); return `Say who killed ${f ? first(f.victim) : 'him'}, and lie`; }, hint: (_w, _m, x) => `If ${he(x)} believes it, ${he(x)} will hate the wrong man. If ${he(x)} does not, ${he(x)} will wonder about you.`,
    weight: (w, me, x) => { const f = framable(w, me, x); return f && scapegoats(w, me, x, f.deed.known[x.id]).length ? 0.7 + skill(me, 'cunning') * 0.05 : 0; },
    subs: (w, me, x) => { const f = framable(w, me, x); return f ? scapegoats(w, me, x, f.deed.known[x.id]).map((q) => ({ key: String(q.id), label: `Say it was ${nm(q)}`, hint: `${Math.round(beliefOdds(w, me, x, q, true) * 100)} in 100 ${he(x)} believes you` })) : []; },
    said: (w, me, x, _t, sub) => `You tell ${him(x)} it was ${nm(P(w, Number(sub)))} who killed ${first(framable(w, me, x)?.victim)}.`,
    run: (c, me, x, t, sub) => {
      const { w, rng } = c, f = framable(w, me, x), y = P(w, Number(sub));
      if (!f || !isAlive(y)) return;
      if (rng.chance(beliefOdds(w, me, x, y, true))) {
        hear(t, line(c, x, 'told_killer', about(w, x, y)));
        rethink(c, f.deed, x, y.id);
        shift(t, -10, 14, 4); got(t, `${first(x)} believes ${nm(y)} killed ${first(f.victim)}. It is not so, and you know it is not.`);
      } else {
        hear(t, line(c, x, 'told_doubt', about(w, x, y)));
        remember(w, x.id, me.id, { kind: 'slight', act: 'lied_to_me', w: 10 });
        shift(t, 16, 14, -10); got(t, `${first(x)} did not believe you, and is asking ${x.sex === 'm' ? 'himself' : 'herself'} why you said it.`);
      }
    },
  },
];
const TOP = new Set(['capo', 'consigliere', 'underboss']);

// ---------------------------------------------------------------- leaning

function pressOdds(w: World, me: Person, x: Person, t: Talk): number {
  const f = feel(w, x.id, me.id);
  const v = 0.42 + (skill(me, 'nerve') - skill(x, 'nerve')) * 0.022 + me.rep.menace * 0.003 + f.fear * 0.005 + (over(me, x) ? 0.14 : 0) - (under(me, x) ? 0.34 : 0)
    - (has(x, 'proud') ? 0.09 : 0) - (has(x, 'hotblooded') ? 0.08 : 0) - (has(x, 'hardened') || has(x, 'raisedinside') ? 0.1 : 0) - (has(x, 'cruel') ? 0.05 : 0) + (t.place === 'office' || t.place === 'drive' ? 0.08 : 0) - (isLawman(w, x) ? 0.2 : 0);
  return Math.max(0.03, Math.min(0.92, v));
}
interface Charge { key: string; label: string; true_: boolean; proof?: boolean }
/** What he could be taxed with to his face. Everything on the list is something anybody in the player's place might wonder; being on it says nothing. */
function charges(w: World, me: Person, x: Person): Charge[] {
  const out: Charge[] = [], s = plotOn(w, x, me), o = outfitFor(w, me);
  if (x.houseId !== me.houseId && (hatred(w, x.id, me.id) >= 10 || x.rivals?.includes(me.id) || (s && knowsPlot(w, s)))) out.push({ key: 'plot', label: `Meaning you harm`, true_: !!s, proof: s && knowsPlot(w, s) });
  if (o && over(me, x)) {
    const k = x.secrets.find((q) => q.kind === 'skim');
    out.push({ key: 'skim', label: 'Holding back on the envelope', true_: !!k, proof: k?.knownBy.includes(me.id) });
    const r = x.secrets.find((q) => q.kind === 'informant');
    out.push({ key: 'rat', label: 'Talking to the police', true_: !!r || (w.informants ?? []).some((q) => (q as { id?: number; person?: number }).person === x.id), proof: r?.knownBy.includes(me.id) });
    out.push({ key: 'spy', label: `Carrying tales to somebody else's table`, true_: !!x.turned });
  }
  if (x.houseId !== me.houseId) for (const q of deadToAsk(w, me, x)) if (q.who.houseId === me.houseId && !closeKin(w, x).some((k) => k.id === q.who.id)) { out.push({ key: `did:${q.who.id}`, label: `Having a hand in ${first(q.who)}`, true_: q.deed.actor === x.id }); break; }
  return out;
}
const HARD: TopicDef[] = [
  {
    key: 'press', tone: 'hard', again: true, label: (_w, _m, x) => `Lean on ${him(x)} for it`, hint: (w, me, x, t) => `${Math.round(pressOdds(w, me, x, t) * 100)} in 100 ${he(x)} says it. ${He(x)} will not thank you either way.`,
    weight: (_w, _m, _x, t) => (t.refused && !t.said.includes(`press:${t.refused}`) ? 2.6 : 0),
    said: (_w, _m, x) => `You put your cup down and ask ${him(x)} again, slower.`,
    run: (c, me, x, t) => {
      const { w, rng } = c, q = t.refused ?? '', f = feel(w, x.id, me.id);
      t.said.push(`press:${q}`);
      if (rng.chance(pressOdds(w, me, x, t))) {
        hear(t, line(c, x, 'press_good'));
        remember(w, x.id, me.id, { kind: 'dread', act: 'leant_on_me', w: 6, stack: 200 });
        remember(w, x.id, me.id, { kind: 'slight', act: 'leant_on_me', w: 4, stack: 200 });
        shift(t, 4, 12, -6);
        t.refused = undefined;
        const [k, id] = q.split(':');
        if (k === 'want') askWant(c, me, x, t, true); else if (k === 'hear') askHear(c, me, x, t, true); else if (k === 'about') askAbout(c, me, x, t, Number(id), true); else if (k === 'deed') askDeed(c, me, x, t, Number(id), true);
        return;
      }
      const small = under(me, x) || (me.rep.menace < 6 && me.standing + 20 < x.standing && f.fear < 12);
      hear(t, line(c, x, small ? 'press_laugh' : 'press_bad') || line(c, x, 'press_bad'));
      remember(w, x.id, me.id, { kind: 'slight', act: 'leant_on_me', w: small ? 3 : 7, stack: 200 });
      shift(t, 12, small ? 10 : has(x, 'hotblooded') ? 40 : 28, -9);
      t.refused = undefined;
    },
  },
  {
    key: 'remind', tone: 'hard', label: (_w, _m, x) => `Remind ${him(x)} who ${he(x)} works for`, hint: (_w, _m, x) => (has(x, 'proud') ? `${He(x)} is a proud ${x.sex === 'm' ? 'man' : 'woman'}.` : undefined), weight: (_w, me, x) => (over(me, x) ? 1.1 : 0),
    run: (c, me, x, t) => {
      const { w, rng } = c, f = feel(w, x.id, me.id);
      const ok = rng.chance(Math.max(0.08, Math.min(0.94, 0.58 + (me.standing - x.standing) * 0.008 + f.fear * 0.004 + f.respect * 0.003 - (has(x, 'proud') ? 0.24 : 0) - (has(x, 'hotblooded') ? 0.1 : 0) + (has(x, 'oldschool') ? 0.1 : 0) - (hatred(w, x.id, me.id) > 14 ? 0.18 : 0))));
      hear(t, line(c, x, ok ? 'remind_good' : 'remind_bad'));
      if (ok) { remember(w, x.id, me.id, { kind: 'esteem', act: 'kept_his_place', w: 6, stack: 200 }); shift(t, 3, 6, -2); got(t, `${first(x)} was reminded, and took it.`); }
      else { remember(w, x.id, me.id, { kind: 'slight', act: 'talked_down_to', w: 7, stack: 200 }); shift(t, 9, 26, -9); }
    },
  },
  {
    key: 'accuse', tone: 'hard', again: true, label: (_w, _m, x) => `Put something to ${him(x)}, and watch ${his(x)} face`, hint: (w, me, x) => `Your cunning against ${his(x)}. If ${he(x)} is innocent, ${he(x)} will remember that you asked.${skill(me, 'cunning') + 3 < skill(x, 'cunning') ? ` ${He(x)} is the sharper of you.` : ''}`,
    weight: (w, me, x) => { const q = charges(w, me, x); return q.length ? 0.9 + Number(q.some((y) => y.proof)) * 2 : 0; },
    subs: (w, me, x, t) => charges(w, me, x).filter((q) => !t.said.includes(`accuse:${q.key}`)).map((q) => ({ key: q.key, label: q.label, hint: q.proof ? 'You know this for a fact.' : undefined })),
    said: (w, me, x, _t, sub) => `You ask ${him(x)} to ${his(x)} face about ${(charges(w, me, x).find((q) => q.key === sub)?.label ?? 'it').replace(/^[A-Z]/, (s) => s.toLowerCase())}.`,
    run: (c, me, x, t, sub) => {
      const { w, rng } = c, q = charges(w, me, x).find((y) => y.key === sub);
      t.said.push(`accuse:${sub}`);
      if (!q) return;
      const read = rng.chance(Math.max(0.3, Math.min(0.95, 0.62 + (skill(me, 'cunning') - skill(x, 'cunning')) * 0.035))), looks = q.proof ? true : read ? q.true_ : !q.true_;
      hear(t, line(c, x, looks ? 'accuse_dirty' : 'accuse_clean'));
      room(t, looks ? rng.pick([`${He(x)} answered before you had finished asking.`, `${He(x)} looked you in the eye the whole time, which ${he(x)} never does.`, `A small thing: ${he(x)} did not ask who told you.`]) : rng.pick([`You have seen ${him(x)} lie. This did not look like it.`, `${He(x)} was too angry to be careful, and that is hard to act.`]));
      got(t, looks ? `You think ${first(x)} is lying about ${q.label.replace(/^[A-Z]/, (s) => s.toLowerCase())}.` : `You believe ${first(x)} about ${q.label.replace(/^[A-Z]/, (s) => s.toLowerCase())}.`);
      if (!q.true_) { remember(w, x.id, me.id, { kind: 'slight', act: 'accused_me', w: isFriend(w, x.id, me.id) ? 13 : 8 }); shift(t, 12, 26, -10); return; }
      shift(t, 14, 12, -6);
      if (sub === 'plot') {
        const s = plotOn(w, x, me);
        if (!s) return;
        learnPlot(w, s);
        if (rng.chance(0.38 + feel(w, x.id, me.id).fear * 0.006 + (q.proof ? 0.16 : 0))) { s.done = true; s.exposed = true; w.metrics.schemesExposed++; remember(w, x.id, me.id, { kind: 'dread', act: 'saw_through_me', w: 14 }); got(t, `Whatever ${first(x)} had in hand against you, ${he(x)} has let go of it.`); }
        else { s.progress = Math.min(99, s.progress + 18); got(t, `${first(x)} knows that you know. ${He(x)} will want to be quick now.`); }
      } else if (sub === 'skim') { const s = x.secrets.find((y) => y.kind === 'skim'); if (s && looks) { learnSecret(w, s); remember(w, x.id, me.id, { kind: 'dread', act: 'saw_through_me', w: 12 }); } } else if (sub === 'rat') { const s = x.secrets.find((y) => y.kind === 'informant'); if (s && looks) learnSecret(w, s); }
    },
  },
];

// ---------------------------------------------------------------- doing something about it there and then

const BIZ: TopicDef[] = [
  {
    key: 'grant', tone: 'biz', label: (w, _m, x) => { const q = x.want, d = q ? WANTS[q.kind] : undefined; return q && d?.giveLabel ? d.giveLabel(w, x, q) : 'Give it to him'; },
    hint: (w, _m, x) => { const q = x.want, d = q ? WANTS[q.kind] : undefined; return q && d ? `What ${he(x)} wants: ${d.what(w, x, q)}. It is yours to give.` : undefined; },
    req: (w, me, x) => { const q = x.want, d = q ? WANTS[q.kind] : undefined; return q && d ? d.bar?.(w, me, x, q) : undefined; },
    weight: (w, me, x) => { const q = x.want, d = q ? WANTS[q.kind] : undefined; return q && d?.give && knowsWant(w, x) && !isInside(w, me) && giversOf(w, x, q).some((g) => g.id === me.id) ? 3 : 0; },
    said: (_w, _m, x) => `You tell ${him(x)} ${he(x)} can have it.`,
    run: (c, me, x, t) => {
      const q = x.want, d = q ? WANTS[q.kind] : undefined;
      if (!q || !d?.give) return;
      helpWant(c.w, x);
      hear(t, line(c, x, 'glad'));
      room(t, d.give(c, me, x, q));
      got(t, `You gave ${first(x)} what ${he(x)} wanted.`);
      tendWant(c, x, me);
      shift(t, -30, -20, 30);
    },
  },
];
void secretPhrase; void placeOf;

registerTopics([...SOFT, ...ASK, ...GIVE, ...BIZ, ...HARD]);
