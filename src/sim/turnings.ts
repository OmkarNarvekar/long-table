// How a man changes. He is born with one or two things in his nature, mostly his parents'. Everything after that happens to him
// for a reason: he has killed three men, buried a brother, been given a crew, had children, got rich, got old. Each of those is
// a turning. When one comes the player gets a letter and says which way he goes; everybody else goes the way his nature leans.
// A turning comes once in a life, and never more than one in half a year.
import type { Person, World } from './types';
import { yearOf } from './calendar';
import { TRAITS } from './data/traits';
import { age, chron, closeKin, ensureIndex, gainTrait, has, isAlive, isInside, loseTrait, P, rel, type Ctx } from './world';
import { evMonth, evOpt as opt, raise, registerSpecs } from './events';
import { allowWait } from './directors/old';
import { first, nm } from './text';

export interface Way {
  key: string; label: string; hint: string;
  gain?: string; lose?: string[];
  /** How likely a man who is not the player is to go this way, before his nature has its say. */
  wt: number;
  /** Traits that push him this way. */
  push?: string[];
  said: string;
}
export interface Turning {
  key: string;
  /** What brings it on, for the page: 'Kill three men'. */
  cause: string;
  title: string;
  text: (w: World, p: Person) => string;
  /** How far along he is: [now, needed]. Nothing when it cannot come to him at all. */
  at: (w: World, p: Person) => [number, number] | undefined;
  ways: Way[];
  why: string;
}

const youngAtHome = (w: World, p: Person) => p.children.filter((id) => { const k = P(w, id); return isAlive(k) && age(w, k) < 16; }).length;
const murderedKin = (w: World, p: Person) => [p.father, p.spouse, ...p.children, ...(P(w, p.father)?.children ?? [])]
  .map((id) => P(w, id)).find((k) => k && k.id !== p.id && k.cause === 'murder' && k.died !== undefined && w.day - k.died < 1100);
const rich = (w: World) => Math.round(25000 * (1 + Math.max(0, yearOf(w.day) - 1945) / 20));
const VICES = ['drinker', 'gambler', 'addict'];
const wounds = (w: World, p: Person) => {
  let n = 0;
  for (const r of ensureIndex(w).rm.get(p.id)?.values() ?? []) for (const m of r.mems) if (!m.inherited && (m.kind === 'betrayal' || m.act === 'tried_to_kill') && ++n >= 2) return n;
  return n;
};

export const TURNINGS: Turning[] = [
  {
    key: 'blood', cause: 'Kill three men', title: 'The third one', why: 'after the third man he killed',
    at: (_w, p) => [Math.min(3, p.kills), 3],
    text: () => 'The first one, you were sick in a sink. The second one, you couldn\'t eat veal for a month. This was the third, and on the way home you stopped for a sandwich. You were halfway through it before you noticed what you were doing.',
    ways: [
      { key: 'easy', label: '"It gets easier. So what? Everything gets easier."', hint: 'You become Cruel. Men will be more afraid of you, and with reason.', gain: 'cruel', wt: 0.5, push: ['hotblooded', 'godless', 'vindictive'], said: 'You finished the sandwich. It was a good sandwich. You left a dollar under the plate and slept eight hours.' },
      { key: 'priest', label: 'Go and see the priest', hint: 'You become Devout.', gain: 'devout', wt: 1.2, push: ['merciful', 'oldschool', 'familyman', 'forgiving'], said: 'The priest listened to the whole thing through the grille and was quiet so long you thought he had gone for a policeman. Then he gave you a penance that will take until Easter. You did it all, on your knees, in your good trousers.' },
      { key: 'nothing', label: 'Pay for the sandwich and go home', hint: 'Nothing changes. You go on as you are.', wt: 3, said: 'You paid and went home, and lay there, and got up at four to check a door you knew was locked.' },
    ],
  },
  {
    key: 'betrayed', cause: 'Be betrayed twice, or have your life tried', title: 'Who else knew', why: 'after he was sold by a man he knew',
    at: (w, p) => [Math.min(2, wounds(w, p)), 2],
    text: () => 'Somebody knew where you\'d be. Somebody always knows where you\'ll be: the barber, the driver, the kid who gets the coffee, your own cousin. You have started sitting where you can see the kitchen door, and last night you made a man taste his own soup.',
    ways: [
      { key: 'wary', label: '"From now on nobody knows anything. Not even me."', hint: 'You become Paranoid: more careful, harder to fool, worse company.', gain: 'paranoid', wt: 1.4, push: ['patient', 'lonewolf', 'vindictive'], said: 'You changed the barber, the route home and the telephone. You sleep on the side of the bed away from the window, and you have moved the window. It is behind the wardrobe now.' },
      { key: 'go', label: '"I can\'t live like that. Let it go."', hint: 'You become Forgiving: your grudges fade faster.', gain: 'forgiving', wt: 1, push: ['devout', 'merciful', 'trusting', 'generous'], said: 'You went back to the same barber and sat with your back to the door while he stropped the razor. His hand shook more than yours did.' },
      { key: 'home', label: '"I have a bad back. Ask anybody."', hint: 'You become a Coward: far less nerve, and more care to be somewhere else.', gain: 'coward', wt: 0.6, push: ['sickly', 'familyman', 'greedy', 'twofaced'], said: 'You told the club about the back. You told them about the doctor, and the special chair. Now there is always somebody to go in your place, and he is always younger than you are.' },
      { key: 'nothing', label: 'Finish the soup', hint: 'Nothing changes.', wt: 2, said: 'You finished the soup. It was only soup.' },
    ],
  },
  {
    key: 'grave', cause: 'Lose someone close to murder', title: 'After the funeral', why: 'after someone close to him was murdered',
    at: (w, p) => [murderedKin(w, p) ? 1 : 0, 1],
    text: (w, p) => `The last of the cars has gone and there are eleven trays of baked ziti in the kitchen. ${murderedKin(w, p) ? `${first(murderedKin(w, p)!)}'s hat is still on the hook in the hall.` : 'There is a hat on the hook in the hall that nobody will move.'} Everybody at the grave looked at you to see what kind of man you were going to be about it.`,
    ways: [
      { key: 'count', label: '"I\'m going to remember every name."', hint: 'You become Vindictive: your grudges hardly fade.', gain: 'vindictive', wt: 0.35, push: ['proud', 'hotblooded', 'cruel', 'oldschool'], said: 'You wrote four names on the back of the Mass card and put it in your wallet, behind the money, where you would see it every time you paid for something.' },
      { key: 'candle', label: 'Light a candle, and come back tomorrow and light another', hint: 'You become Devout.', gain: 'devout', wt: 1.3, push: ['merciful', 'generous', 'forgiving', 'familyman'], said: 'You were there at six every morning until the sexton gave you a key. You have never told anybody at the club that you own a key to a church.' },
      { key: 'glass', label: 'Sit in the dark with a bottle', hint: 'You become a Drinker: looser with your tongue.', gain: 'drinker', wt: 0.8, push: ['lonewolf', 'godless', 'spendthrift'], said: 'The first week you had company. The second week you had the bottle.' },
      { key: 'nothing', label: 'Heat up the ziti', hint: 'Nothing changes.', wt: 2, said: 'You ate baked ziti for nine days and then you went back to work.' },
    ],
  },
  {
    key: 'chair', cause: 'Be made a capo', title: 'The good chair', why: 'when he was given a crew of his own',
    at: (_w, p) => (p.outfitId === null ? undefined : [['capo', 'consigliere', 'underboss', 'boss'].includes(p.rank) ? 1 : 0, 1]),
    text: () => 'There is a chair at the club with arms on it, by the radiator, and this morning when you came in the man who was sitting in it got up. He is sixty-one years old. He dusted it off for you with his own hat.',
    ways: [
      { key: 'sit', label: 'Sit down in it', hint: 'You become Proud: more presence, and insults cut deeper.', gain: 'proud', wt: 0.8, push: ['greedy', 'hotblooded', 'modern'], said: 'You sat. It was a very comfortable chair. By Friday you had a tailor.' },
      { key: 'back', label: '"Sit down, for God\'s sake. I\'ll get a stool."', hint: 'You become Humble: easier to like, slower to take offence.', gain: 'humble', wt: 0.8, push: ['generous', 'patient', 'devout', 'oldschool'], said: 'He would not sit. You would not sit. The chair stood empty by the radiator all winter, and men brought visitors in to look at it.' },
      { key: 'smile', label: '"How\'s your wife? How\'s the knee?"', hint: 'You become Two-Faced: more cunning, better company, and nobody knows what you think.', gain: 'twofaced', wt: 0.45, push: ['greedy', 'ambitious', 'smooth', 'patient', 'sharp', 'climber', 'paranoid', 'coward'], said: 'You asked after the knee for ten minutes. Then you told the boss, sadly, that the old man was slowing down. He came to thank you for the kind words. You had them ready.' },
      { key: 'nothing', label: 'Hang your coat on it', hint: 'Nothing changes.', wt: 2, said: 'You hung your coat on it and got to work.' },
    ],
  },
  {
    key: 'money', cause: 'Get rich', title: 'More than you can carry', why: 'when he got rich',
    at: (w, p) => [Math.max(0, Math.min(rich(w), Math.round(p.wealth))), rich(w)],
    text: () => 'You counted it on the bed with the shades down, and then you counted it again, and then you had to move it to sit down. Your father never saw that much money in his life. He never saw a tenth of it. He used to straighten nails.',
    ways: [
      { key: 'keep', label: 'Count it a third time', hint: 'You become Greedy: a better head for money, a tighter fist.', gain: 'greedy', wt: 1.2, push: ['modern', 'paranoid', 'cruel'], said: 'It came out four dollars short. You found the four dollars, under the pillow, at half past two in the morning.' },
      { key: 'give', label: 'Send some of it round the old street', hint: 'You become Generous.', gain: 'generous', wt: 1.2, push: ['devout', 'familyman', 'humble', 'merciful'], said: 'Coal for the widow Ferrante, a set of teeth for the shoemaker, a new boiler for the nuns. The shoemaker smiled at everybody for a week.' },
      { key: 'burn', label: '"Get your coat. We\'re going out."', hint: 'You become a Spendthrift.', gain: 'spendthrift', wt: 0.8, push: ['gambler', 'philanderer', 'drinker', 'proud'], said: 'You went out for four days. You came home in a yellow car with somebody else\'s hat on.' },
      { key: 'nothing', label: 'Put it behind the boiler', hint: 'Nothing changes.', wt: 2, said: 'You put it behind the boiler and went down to look at it twice.' },
    ],
  },
  {
    key: 'children', cause: 'Have two children under your roof', title: 'Supper at six', why: 'with children in the house',
    at: (w, p) => [Math.min(2, youngAtHome(w, p)), 2],
    text: (w, p) => { const m = P(w, p.spouse); return m && m.died === undefined ? `The little one asked ${m.first} who the man in the hall was. It was you, in a new hat. Everybody laughed, and ${m.first} laughed last and stopped first.` : 'The little one asked who the man in the hall was. It was you, in a new hat. Everybody laughed, and then somebody said it was time for bed.'; },
    ways: [
      { key: 'home', label: 'Take off the hat and sit down to supper', hint: 'You become a Family Man.', gain: 'familyman', wt: 1.8, push: ['devout', 'oldschool', 'humble', 'generous'], said: 'Home by six, four nights in the week. The men at the club set a clock by it, and one of them started doing it too, and denies it.' },
      { key: 'out', label: '"I\'ll be late. Don\'t wait up."', hint: 'You become a Philanderer. There is a girl who sings.', gain: 'philanderer', wt: 0.7, push: ['handsome', 'godless', 'proud', 'spendthrift'], said: 'She sings two shows a night at a place with a palm tree in it. The apartment is on the fourth floor. You told the landlord you travel in buttons.' },
      { key: 'nothing', label: 'Kiss them all and go out anyway', hint: 'Nothing changes.', wt: 2, said: 'You bought her a doll the size of a policeman. She knows who you are now. You are the man with the dolls.' },
    ],
  },
  {
    key: 'cooling', cause: 'Reach forty with a hot temper', title: 'Forty', why: 'when he turned forty and got tired of shouting',
    at: (w, p) => (has(p, 'hotblooded') ? [Math.min(40, age(w, p)), 40] : undefined),
    text: () => 'A kid of twenty called you a name in front of the bakery, and you had your jacket off and one sleeve rolled up before you noticed that you were out of breath from the jacket.',
    ways: [
      { key: 'cool', label: 'Put the jacket back on', hint: 'You stop being Hot-blooded and become Patient.', gain: 'patient', lose: ['hotblooded'], wt: 2, push: ['familyman', 'humble', 'devout'], said: 'You put it back on and bought him a pastry. He has been frightened of you ever since, and tells people about the pastry.' },
      { key: 'nothing', label: 'Roll up the other sleeve', hint: 'Nothing changes. You stay Hot-blooded.', wt: 1.5, push: ['proud', 'cruel'], said: 'You won. You also could not lift your arm above your shoulder until the feast of St. Joseph.' },
    ],
  },
  {
    key: 'oldnew', cause: 'Reach thirty-five in the life', title: 'The way it was done', why: 'when he was old enough to have an opinion about it',
    at: (w, p) => (p.outfitId === null || has(p, 'oldschool') || has(p, 'modern') ? undefined : [Math.min(35, age(w, p)), 35]),
    text: () => 'Two men are arguing at the club, one with white hair and one with a wristwatch. One says that a man\'s word was enough in his day. The other says that in his day they also died of toothache. They have both turned round to see what you think.',
    ways: [
      { key: 'old', label: '"He\'s right. There were rules."', hint: 'You become Old School: quieter, less likely to sell a friend.', gain: 'oldschool', wt: 1.2, push: ['patient', 'devout', 'proud', 'humble'], said: 'The old man bought you an anisette and told you about 1904. It took until midnight.' },
      { key: 'new', label: '"He\'s right. It\'s a business."', hint: 'You become Modern: a better head for money, less use for ceremony.', gain: 'modern', wt: 1.2, push: ['greedy', 'collegeman', 'sharp', 'godless'], said: 'The man with the wristwatch bought you a drink and explained trucking to you with matchsticks. It was, you had to admit, a very good explanation.' },
      { key: 'nothing', label: '"I think it\'s your deal."', hint: 'Nothing changes.', wt: 1.6, said: 'It was his deal. He had been hoping nobody would notice.' },
    ],
  },
  {
    key: 'habit', cause: 'Carry a vice until your health goes', title: 'What the doctor said', why: 'when the doctor frightened him',
    at: (_w, p) => (VICES.some((v) => has(p, v)) ? [p.health < 55 ? 1 : 0, 1] : undefined),
    text: (_w, p) => `The doctor put down his little hammer and asked you how many years you wanted. You asked what he had. ${has(p, 'drinker') ? 'He looked at your hands and said that it depended on the bottle.' : has(p, 'gambler') ? 'He said that you had not slept a night through since the season opened, and which horse was worth it.' : 'He rolled your sleeve back down for you, and buttoned it, and did not say anything else.'}`,
    ways: [
      { key: 'quit', label: '"All right. That\'s the end of it."', hint: 'You lose the habit. It is not an easy winter.', lose: VICES, wt: 2, push: ['familyman', 'devout', 'patient'], said: 'You quit on a Tuesday. On Wednesday you threw a chair. By March you could hold a cup of coffee, and you had put on eleven pounds, all of it cake.' },
      { key: 'nothing', label: '"What do you know? You\'re a doctor."', hint: 'Nothing changes.', wt: 1.5, push: ['proud', 'godless', 'lonewolf'], said: 'You found another doctor. He smoked during the examination, and you liked him very much.' },
    ],
  },
  {
    key: 'streak', cause: 'Pull fifteen jobs', title: 'Fifteen', why: 'after fifteen jobs',
    at: (_w, p) => [Math.min(15, p.scores ?? 0), 15],
    text: () => 'Somebody at the club worked it out on a napkin: fifteen jobs. A man who sold insurance for a living told you, as a friend, what the tables say about fifteen of anything. You have the napkin in your pocket.',
    ways: [
      { key: 'slow', label: '"Then we do the next one slow."', hint: 'You become Patient: more cunning, more discreet.', gain: 'patient', wt: 1.2, push: ['paranoid', 'oldschool', 'sharp'], said: 'You did the next one so slowly that the man on the door thought you had fallen asleep in the car. Nobody saw a thing.' },
      { key: 'luck', label: '"Fifteen! What does that pay at the track?"', hint: 'You become a Gambler.', gain: 'gambler', wt: 1, push: ['greedy', 'hotblooded', 'spendthrift', 'modern'], said: 'You put two hundred on number fifteen in the fifth. It came in. That was the worst thing that could have happened to you.' },
      { key: 'nothing', label: 'Throw away the napkin', hint: 'Nothing changes.', wt: 2, said: 'You threw it away. Then you went back and tore it up, because it had your name on it.' },
    ],
  },
];
export const TURNING: Record<string, Turning> = Object.fromEntries(TURNINGS.map((t) => [t.key, t]));

/** The temperament a new one would push out: two are as many as show in a man. */
const TEMPERS = (p: Person) => p.traits.filter((t) => TRAITS[t]?.group === 'temperament');
/** Can this way still be taken? Not if he is that already, and a third temperament has no room to show. */
export function wayOpen(p: Person, way: Way): boolean {
  if (way.gain) {
    if (has(p, way.gain)) return false;
    const opp = TRAITS[way.gain].opposite;
    if (TRAITS[way.gain].group === 'temperament' && TEMPERS(p).filter((t) => t !== opp && !way.lose?.includes(t)).length >= 3) return false;
  }
  if (way.key === 'quit') return VICES.some((v) => has(p, v));
  return true;
}
const due = (w: World, p: Person, t: Turning) => {
  if (p.turns?.includes(t.key)) return false;
  const a = t.at(w, p);
  return !!a && a[0] >= a[1] && t.ways.some((x) => x.key !== 'nothing' && wayOpen(p, x));
};

/** He goes that way. */
export function turn(c: Ctx, p: Person, t: Turning, key: string): string | undefined {
  const way = t.ways.find((x) => x.key === key);
  if (!way) return undefined;
  (p.turns ??= []).push(t.key);
  for (const l of way.lose ?? []) loseTrait(p, l);
  if (way.gain) gainTrait(c.w, p, way.gain, `${t.why}, ${yearOf(c.w.day)}`);
  return way.said;
}

/** The way a man goes when nobody asks him. */
export function leanWay(c: Ctx, p: Person, t: Turning): Way {
  const open = t.ways.filter((x) => wayOpen(p, x));
  return c.rng.weighted(open, (x) => x.wt * (1 + (x.push ?? []).filter((k) => has(p, k)).length * 0.9)) ?? t.ways[t.ways.length - 1];
}

/** Yearly, on his birthday: whatever has come to a man since the last one. The player's own come by letter (`myTurnings`). */
export function turningsFor(c: Ctx, p: Person) {
  const { w } = c;
  if (p.id === w.player.charId || age(w, p) < 18) return;
  const t = TURNINGS.find((x) => due(w, p, x));
  if (!t) return;
  const way = leanWay(c, p, t);
  turn(c, p, t, way.key);
  if (way.key === 'nothing') return;
  if (p.houseId === w.player.houseId || p.capo === w.player.charId || (w.player.guys ?? []).includes(p.id)) {
    const what = way.gain ? `is ${TRAITS[way.gain].label.toLowerCase()} now` : 'has given it up';
    chron(w, { kind: 'action', text: `People have noticed a change in ${nm(p)}. ${p.sex === 'm' ? 'He' : 'She'} ${what}. It came ${t.why.replace(/\bhe\b/g, p.sex === 'm' ? 'he' : 'she').replace(/\bhim\b/g, p.sex === 'm' ? 'him' : 'her').replace(/\bhis\b/g, p.sex === 'm' ? 'his' : 'her')}.`, people: [p.id], houses: [p.houseId], weight: 1, public: false });
  }
}

/** Monthly, for the player: the next turning that has come, by letter. */
export function myTurnings(c: Ctx) {
  const { w } = c;
  const p = w.people[w.player.charId];
  if (!isAlive(p) || age(w, p) < 18 || isInside(w, p) || p.away) return;
  if ((w.player.cool?.turning ?? 0) > w.day || w.pending.some((d) => d.kind === 'turning')) return;
  const t = TURNINGS.find((x) => due(w, p, x));
  if (!t) return;
  (w.player.cool ??= {}).turning = w.day + 180;
  raise(c, 'turning', { turn: t.key });
}

/** What is still ahead of him, for his page: what brings it on, how far along he is and what it could make of him. */
export function ahead(w: World, p: Person): { cause: string; now: number; of: number; to: string[] }[] {
  return TURNINGS.filter((t) => !p.turns?.includes(t.key)).flatMap((t) => {
    const a = t.at(w, p);
    const to = t.ways.filter((x) => x.key !== 'nothing' && wayOpen(p, x)).map((x) => (x.gain ? TRAITS[x.gain].label : 'free of the habit'));
    return a && to.length ? [{ cause: t.cause, now: a[0], of: a[1], to }] : [];
  });
}

const it = (c: Ctx, x: Record<string, number | string>) => TURNING[String(x.turn)];
const me = (c: Ctx) => c.w.people[c.w.player.charId];
export function wireTurnings() {
  registerSpecs({
    turning: {
      title: (c, x) => it(c, x).title,
      text: (c, x) => `${evMonth(c)}. ${it(c, x).text(c.w, me(c))}`,
      options: (c, x) => it(c, x).ways.filter((w) => wayOpen(me(c), w)).map((w) => opt(w.key, w.label, w.hint)),
      auto: (c, x) => leanWay(c, me(c), it(c, x)).key,
      resolve: (c, x, k) => turn(c, me(c), it(c, x), k),
    },
  });
  allowWait('turning', 60);
}
