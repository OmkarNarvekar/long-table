// What it is all for: the dream he is putting money by for, the small signs that he is somebody on that street, the thing he is told as
// he gets his coat, and a picture of the street, kept every year so that he can look back at it.
import { yearOf } from '../calendar';
import { sentiment, usualGross } from '../street';
import { first, he, his, nm } from '../text';
import type { Person, World } from '../types';
import { age, ensureIndex, hatred, isAlive, isInside, loyalty, P, remember, type Ctx } from '../world';
import { connAt } from '../connected';
import { hoodsOf } from './court';
import { $, busy, cornerOf, deed, era, lim, mark, me, monthNo, oldMan, once, purse, say, spendQuiet, street, yr } from './kit';
import { ownPlaces, venueOf } from './raids';

// ---------------------------------------------------------------- the dream

export interface Dream { k: string; label: string; cost: number; line: string; done: string; when?: (w: World) => boolean; from?: number; to?: number }
const mother = (w: World): Person | undefined => { const m = P(w, me(w).mother); return isAlive(m) ? m : undefined; };
const wife = (w: World): Person | undefined => { const m = P(w, me(w).spouse); return isAlive(m) ? m : undefined; };
export const DREAMS: Dream[] = [
  { k: 'mother', label: 'A house for your mother', cost: 1900, when: (w) => !!mother(w), line: 'With a yard, and stairs that she doesn\'t have to share.', done: 'You gave her the key in a matchbox. She went through every room and turned on every tap. Then she sat down in the kitchen in her coat and hat, and asked you what you\'d done to get it, and before you could answer she said that the light was very good.' },
  { k: 'suit', label: 'A suit from the man on the avenue', cost: 260, line: 'You have stood outside his window since you were nine.', done: 'He measured you in silence, eleven times. When you put it on he stepped back and touched his own lapel. You walked home the long way. You walked it twice.' },
  { k: 'club', label: 'A club with your name on it', cost: 4200, line: 'In lights. The whole name.', done: 'They lit it at eight. One of the letters went out at ten past, and nobody has ever been able to mend it. You wouldn\'t let them now.' },
  { k: 'stone', label: 'A proper stone for your father', cost: 520, when: (w) => { const f = P(w, me(w).father); return !!f && !isAlive(f); }, line: 'There is a wooden one there now, and it has his name wrong.', done: 'It\'s black, and it\'s taller than he was. You went by yourself. You\'d thought that you\'d have something to say to him, and in the end you told him the score.' },
  { k: 'boat', label: 'A boat', cost: 1500, line: 'You can\'t swim. It isn\'t about swimming.', done: 'She\'s thirty feet, and white. You had them take you out until you couldn\'t see the city. It was very quiet, and you were sick, and you\'ve never been so happy.' },
  { k: 'window', label: 'A window in the church', cost: 1300, line: 'Coloured glass, with the family\'s name at the bottom, small.', done: 'The sun comes through it at ten past ten and turns the whole third pew blue. It\'s your pew. The saint has got your uncle\'s nose, and everybody\'s been very good about it.' },
  { k: 'ring', label: 'The ring that you couldn\'t give her', cost: 700, when: (w) => !!wife(w), line: 'She said at the time that she preferred the small one.', done: 'She put it on over the small one. She said that it was too much, and what had you been thinking of, and she went on holding her hand out in front of her while she said it.' },
  { k: 'school', label: 'A school with a gymnasium', cost: 5200, line: 'In the street where they threw you out of the last one.', done: 'There are two hundred of them in there, making a noise. The headmaster is the man who threw you out. He\'s very old. He shook your hand, and said that he\'d always known, and you both let it go.' },
  { k: 'car', label: 'The long black car', cost: 1100, from: 1922, line: 'You washed one just like it, for a dime.', done: 'You drove it down your own street at four miles an hour. A boy ran beside it the whole way. You let him wash it, and you gave him twenty dollars, and he looked just as you must have.' },
  { k: 'table', label: 'The best table in the best place in town', cost: 1700, line: 'They turned you away from it once, because of your shoes.', done: 'It\'s by the window, and it\'s got a little brass plate on it. The man who turned you away held the chair. You asked him to sit down. You had them bring him a pair of shoes.' },
  { k: 'home', label: 'To see the village again', cost: 900, to: 1985, line: 'Your grandmother drew it for you, on a paper bag.', done: 'It\'s eleven houses and a dog. An old woman looked at you in the road, said your grandfather\'s name, and slapped you across the face. He\'d owed her for a goat. You paid it.' },
  { k: 'team', label: 'Your own ball team', cost: 2600, from: 1925, line: 'Bad ones come quite cheap.', done: 'They\'ve lost nineteen in a row. You\'ve got your own seat, with a cushion. You\'ve never minded anything less.' },
  { k: 'land', label: 'Forty acres with nobody on it', cost: 3400, line: 'You have never been anywhere that you couldn\'t hear a tram.', done: 'You stood in the middle of it. There was a bird. You didn\'t know what kind, and there was nobody to ask, and after an hour you rang up and had somebody bring a radio.' },
];
export const dreamDef = (k?: string) => DREAMS.find((d) => d.k === k);
export const dreamsFor = (w: World): Dream[] => { const k = cornerOf(w), y = yr(w); return DREAMS.filter((d) => !(k.dreams ?? []).includes(d.k) && (d.from ?? 0) <= y && (d.to ?? 9999) >= y && (!d.when || d.when(w))); };
export function dreamAct(c: Ctx, what: string, arg?: string): string {
  const { w } = c, k = cornerOf(w), no = busy(w);
  if (no) return no;
  if (what === 'pick') { const d = dreamsFor(w).find((x) => x.k === arg); if (!d) return 'Not that one.'; k.dream = { k: d.k, saved: k.dream?.saved ?? 0, since: w.day }; return `${d.label}. You haven't told anybody. You've started to walk past it.`; }
  const d = dreamDef(k.dream?.k); if (!d || !k.dream) return 'You haven\'t said what you want.';
  const cost = era(w, d.cost), left = Math.max(0, cost - k.dream.saved), n = Math.min(left, Math.max(10, Math.round((cost * 0.1) / 10) * 10));
  if (purse(w) < n) return `You put by ${$(n)} at a time, and you haven't got it.`;
  spendQuiet(w, n, `put by: ${d.label.toLowerCase()}`); k.dream.saved += n;
  if (k.dream.saved < cost - 1) return `That's ${$(k.dream.saved)} of ${$(cost)}. It's behind the bath.`;
  (k.dreams ??= []).push(d.k); k.dream = undefined; deed(w, { love: 5, show: 6, reach: 4 }); street(w, 3); mark(w, `${d.label}. You'd said that you would.`);
  const who = d.k === 'mother' ? mother(w) : d.k === 'ring' ? wife(w) : undefined; if (who) remember(w, who.id, me(w).id, { kind: 'debt', act: 'gift', w: 20 });
  me(w).standing = Math.min(100, me(w).standing + 2);
  return say(w, d.done, who);
}

// ---------------------------------------------------------------- the signs

/** Small things that people do for a man they think well of, or are afraid of. Each comes and goes with how they feel. */
export function signs(w: World, hood = cornerOf(w).hood): { t: string; on: boolean; why: string }[] {
  const o = me(w).outfitId, s = o === null ? { respect: 0, fear: 0 } : sentiment(w, hood, o), a = cornerOf(w).axis, r = s.respect, f = s.fear, best = Math.max(r, f);
  const row = (on: boolean, t: string, why: string) => ({ t, on, why });
  return [
    row(best >= 6, 'Somebody at the bakery knows your name', 'Any respect or fear at all on the street.'), row(r >= 15, 'Your coffee is free', 'Respect of 15 in the neighbourhood.'), row(best >= 22, 'There is a chair that nobody else sits in', 'Respect or fear of 22.'),
    row((a.secrets ?? 0) >= 25 || cornerOf(w).regs.some((x) => x.k === 'drinks'), 'The policeman on the corner nods', 'Know enough people\'s secrets, or have a policeman among your regulars.'), row(f >= 28, 'Cars slow down when you cross', 'Fear of 28.'), row(r >= 38, 'Women hand you their babies', 'Respect of 38.'),
    row(best >= 50, 'Boys have started to walk like you', 'Respect or fear of 50.'), row(r >= 62, 'Old men stand up', 'Respect of 62.'), row(f >= 60, 'Nobody says your name out loud', 'Fear of 60.'), row(r >= 78 || (r >= 55 && f >= 45), 'They won\'t start the procession until you come', 'Respect of 78, or a good deal of both.'),
  ];
}

// ---------------------------------------------------------------- the last word

/** One true thing, said in the doorway. */
function lastWord(c: Ctx): string {
  const { w, rng } = c, k = cornerOf(w), pl = me(w), old = oldMan(w), l: [string, number][] = [];
  const raid = k.raids.find((r) => r.known === 0), rv = raid && venueOf(w, raid.venue);
  if (raid && rv) { l.push([`“There was a man counting the windows at ${rv.name},” the boy says. “He did it twice.”`, 5]); }
  const cold = ownPlaces(w).flatMap((v) => connAt(w, v).map((x) => ({ v, p: x.p }))).find((x) => loyalty(w, x.p.id, pl.id) < 2);
  if (cold) l.push([`“${first(cold.p)} at ${cold.v.name} is looking for something else,” somebody says. “I wouldn't leave ${first(cold.p)} with the key.”`, 3]);
  if (k.env.sus > 35 && old) l.push([`“${nm(old)} was asking what your shoes cost,” says the waiter. “I said that I didn't know. Then ${he(old)} asked what mine cost.”`, 4]);
  const hater = [...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => p.outfitId !== null && p.id !== pl.id && !isInside(w, p) && hatred(w, p.id, pl.id) > 28).sort((a, b) => hatred(w, b.id, pl.id) - hatred(w, a.id, pl.id))[0];
  if (hater) l.push([`“I saw ${nm(hater)} today,” somebody says, helping you with the sleeve. “I said your name to see what ${he(hater)}'d do. ${first(hater)} stopped eating.”`, 4]);
  const m = mother(w); if (m && age(w, m) > 62) l.push([m.health < 45 ? '“Your mother didn\'t come down for the bread,” the baker\'s girl says. “That\'s two days.”' : '“Your mother was on the steps in the cold,” somebody says. “She said that she was only looking.”', m.health < 45 ? 5 : 1]);
  const t = k.theft && venueOf(w, k.theft.venue); if (t) l.push([`“It was short again at ${t.name},” says the boy. “I counted it, and then I counted it with my shoes off.”`, 2]);
  const seed = k.seeds.find((s) => s.o === 'well' && s.due - w.day < 400 && isAlive(P(w, s.who))), sp = seed && P(w, seed.who); if (sp) l.push([`“You remember ${nm(sp)}?” says the man at the door. “${first(sp)} was asking if you still sit here.”`, 2]);
  const ill = k.seeds.find((s) => s.o === 'ill' && isAlive(P(w, s.who))), ip = ill && P(w, ill.who); if (ip) l.push([`“${nm(ip)} went by, and looked in,” somebody says. “${first(ip)} didn't wave.”`, 2]);
  const sick = w.venues.find((v) => ownPlaces(w).includes(v) && v.heat > 45); if (sick) l.push([`“That grey car's outside ${sick.name} again,” they tell you. “They've got a flask this time.”`, 3]);
  if (!l.length) return rng.pick(['“Nothing,” says the man with your coat. “Honest to God. Nothing.” It\'s the nicest thing that you\'ve heard all week.', '“It\'s going to snow,” somebody tells you. You don\'t get many like that.', '“They\'re saying that you\'re all right,” says the boy, and goes red.']);
  return rng.weighted(l, (x) => x[1])![0];
}

// ---------------------------------------------------------------- the street, as it was

/** How a neighbourhood looks: lights, shops, people out, fear, his places, and how rich it is; each from 0 to 10. */
export function lookOf(w: World, hood: number): number[] {
  const o = me(w).outfitId, s = o === null ? { respect: 0, fear: 0 } : sentiment(w, hood, o), h = w.hoodState?.[hood], own = ownPlaces(w).filter((v) => v.hood === hood), a = (n: number) => lim(Math.round(n), 0, 10);
  const take = own.reduce((n, v) => n + usualGross(w, v), 0);
  return [a(3 + s.respect / 14 + own.length - (h?.heat ?? 0) / 40), a(4 + s.respect / 16 + own.length * 0.7), a(3 + s.respect / 12 - (h?.heat ?? 0) / 20 - s.fear / 30), a(s.fear / 9), own.length, a(take / Math.max(1, era(w, 120)))];
}
export function lifeMonthly(c: Ctx) {
  const { w } = c, k = cornerOf(w), y = yearOf(w.day), own = ownPlaces(w);
  // his table follows him home if he has nothing left in that neighbourhood
  if (own.length && !own.some((v) => v.hood === k.hood) && k.hood !== me(w).hood) k.hood = own[0].hood;
  for (const h of hoodsOf(w)) if (!k.look.some((x) => x.y === y && x.h === h)) k.look.push({ y, h, s: lookOf(w, h) });
  if (k.look.length > 160) k.look.splice(0, k.look.length - 160);
  if (own.length) once(w, 'room', `The first place that was yours: ${own[0].name}. ${own[0].tier > 1 ? 'You kept the key in your hand all night.' : 'It had one lamp and a smell of cats, and you wouldn\'t have changed it for a palace.'}`);
  if (own.length >= 5) once(w, 'five', 'The fifth place. You had to write them down.');
  if (signs(w).filter((x) => x.on).length >= 5) once(w, 'stood', 'The first time that somebody stood up when you came in, and it wasn\'t to leave.');
  if (k.told !== undefined && k.told > (k.last?.d ?? -1) && !busy(w)) { k.last = { d: w.day, t: lastWord(c) }; }
}
export function moveTable(c: Ctx, hood: number): string {
  const { w } = c, k = cornerOf(w), no = busy(w), v = ownPlaces(w).find((x) => x.hood === hood);
  if (no) return no;
  if (hood === k.hood) return 'You sit there already.';
  if (!v && hood !== me(w).hood) return 'You have nowhere to sit there.';
  if ((k.used.moved ?? 0) > w.day) return 'You have only just moved it. People need time to find you.';
  k.used.moved = w.day + 330; const was = w.hoods[k.hood].name; k.hood = hood; mark(w, `You moved your table to ${w.hoods[hood].name}.`);
  return say(w, `You sit ${v ? `at ${v.name}` : 'in the corner place'}, in ${w.hoods[hood].name}, from tonight. In ${was} they've left your chair where it was, with a hat on it.`);
}
export { his, monthNo };
