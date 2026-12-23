// The slice of life: time at home with the family, the men of the crew at the club, and the quiet dealings between
// families. These extend the verbs in approaches.ts the way approaches2.ts does; nothing there imports this.
//
// What keeps them honest: every one costs hours and usually money, the same thing with the same person counts for less
// each time (the verb's `dim`), a lesson or a good word is not given twice in a season, and a man can only be taught so much.
import { dateOf, dayOf } from './calendar';
import type { Heritage, Person, SkillKey, World } from './types';
import { age, closeKin, has, hatred, houseMembers, isAlive, isInside, loyalty, P, recompute, rel, remember, skill, type Ctx } from './world';
import { addSecret, reconcile, revealSecret } from './acts';
import { favoursOwedTo } from './favours';
import { activeFeud } from './hostility';
import { addHeat } from './law';
import { members } from './outfits';
import { moveSentiment } from './street';
import { atWar } from './ops';
import { first, He, he, him, his, His, nm } from './text';
import { breakFriends, endRivals, friendBar, isFriend, isRival, makeFriends, nameRivals, rivalBar } from './ties';
import type { Role } from './data/jobs';
import { LEVELS, TRADE, TRADE_KEYS } from './data/trades';
import { aptitude, hasRoom, practise, schoolBar, schoolCost, startCourse, tradeLevel, tradesOf } from './trades';
import { clamp, secretWords, VERBS, type Ap, type AX, type Verb } from './approaches';

const RANKS = ['none', 'associate', 'soldier', 'capo', 'consigliere', 'underboss', 'boss'];
const rk = (p: Person) => RANKS.indexOf(p.rank);
/** The price of a thing in the year it is bought. */
const price = (x: AX, n: number) => Math.max(5, Math.round((n * (1 + Math.max(0, x.yr - 1945) / 60)) / 5) * 5);
/** What they think of you, from -1 to 1: the warmth between you decides how a quiet evening goes. */
const warm = (x: AX) => Math.max(-1, Math.min(1, (x.f.affection + x.f.trust) / 200));
const SKILLS: SkillKey[] = ['nerve', 'cunning', 'acumen', 'presence', 'discretion'];

/** A bond, scaled down the more often the same thing is done with the same person. It runs both ways unless `mine` is 0 (a gift is only remembered by the one who got it). */
function bond(c: Ctx, x: AX, act: string, theirs: number, mine = theirs * 0.6, kind: 'bond' | 'esteem' | 'debt' = 'bond') {
  remember(c.w, x.t.id, x.pl.id, { kind, act, w: Math.max(1, theirs * x.dim) });
  if (mine > 0) remember(c.w, x.pl.id, x.t.id, { kind: 'bond', act, w: Math.max(1, mine * x.dim) });
}
/** The rest of the household, who were there too. */
function crowd(c: Ctx, x: AX, act: string, theirs: number) {
  for (const m of houseMembers(c.w, x.pl.houseId)) {
    if (m.id === x.pl.id || m.id === x.t.id || isInside(c.w, m) || age(c.w, m) < 4) continue;
    remember(c.w, m.id, x.pl.id, { kind: 'bond', act, w: Math.max(1, theirs * x.dim) });
  }
}
const cooling = (w: World, key: string) => (w.player.cool?.[key] ?? 0) > w.day;
const cool = (w: World, key: string, days: number) => { const k = (w.player.cool ??= {}); k[key] = w.day + days; };

const ORIGIN: Partial<Record<Heritage, string>> = {
  italian: 'the town in the hills and the boat over', irish: 'the farm in Mayo and the winter they left it', jewish: 'the village, the cart, and the crossing',
  black: 'the farm in Georgia and the train north', puertorican: 'the island and the first cold winter', chinese: 'the village and the long voyage',
  russian: 'the old country and what they left in it', albanian: 'the mountains and the road out', colombian: 'the valley and the flight north', dominican: 'the island and the flight north',
};
const origin = (h: Heritage) => ORIGIN[h] ?? 'the old street and the people on it';

// ================================================================ at home

const homeKin = (x: AX) => x.kin && !isInside(x.w, x.t) && x.t.id !== x.pl.id;
const season = (x: AX) => dateOf(x.w.day).m;
const summer = (x: AX) => season(x) >= 4 && season(x) <= 8;
const winterFeast = (x: AX) => { const t = dateOf(x.w.day); return t.m === 11 || (t.m === 10 && t.d >= 20); };

const kitchen: Ap = {
  key: 'kitchen', label: 'Coffee at the kitchen table', hours: 1, stat: 'presence', show: (x) => x.a >= 10,
  hint: 'Sit down, ask how {he} is, and let {him} talk. People say things at a kitchen table that they say nowhere else.',
  odds: (x) => clamp(0.58 + warm(x) * 0.25 + (skill(x.pl, 'presence') - 8) * 0.015),
  run: (c, x, good) => {
    const { w, rng } = c;
    if (!good) {
      bond(c, x, 'kitchen_table', 2);
      return rng.pick([
        `${first(x.t)} was tired, and said so. You drank your coffee while the clock did most of the talking, and the radiator banged like an argument next door.`,
        `It began well and turned, the way it does, into an argument about who said what at a wedding years ago. You both let it go. Neither of you finished the cake, which in that kitchen is a sign of war.`,
        `${first(x.t)} had somewhere to be, and you sat a while anyway, with the cat on your lap, saying nothing.`,
      ]);
    }
    bond(c, x, 'kitchen_table', 6);
    const s = x.t.secrets.find((q) => !q.knownBy.includes(x.pl.id) && q.kind !== 'informant');
    if (s && rng.chance(0.12 + skill(x.pl, 'cunning') * 0.012 + (has(x.t, 'trusting') ? 0.08 : 0))) {
      s.knownBy.push(x.pl.id);
      return `It was past eleven when ${first(x.t)} told you, quietly, looking into the cup: ${secretWords(w, x.t, s.kind, s.about)}. ${He(x.t)} did not ask you to keep it. You both heard the clock.`;
    }
    return rng.pick([
      `${first(x.t)} put the pot on and talked for an hour: the landlord, a cousin's christening, which neighbour is ill. Nobody asked you for anything, and a plate of anise cookies appeared at your elbow without anyone seeing it arrive, and you found that you stayed.`,
      `You sat at the table with a cup that was never allowed to empty. ${first(x.t)} told you how things are on the street, which is not how the newspapers say they are, and not how your capo says.`,
      `${first(x.t)} wanted to talk about the old neighbourhood, and then about the new one, and then about what you ought to do with yourself. You listened to all of it. You had the sense of being measured for a coat.`,
    ]);
  },
};
const stories: Ap = {
  key: 'stories', label: 'Ask for the old stories', hours: 2, show: (x) => x.a >= 55,
  hint: 'The crossing, the old street, who owed whom and why it is still remembered. The old like to be asked, and it is how a family is kept.',
  run: (c, x) => {
    const { w, rng } = c;
    bond(c, x, 'old_stories', 9);
    x.pl.rep.honour = Math.min(100, x.pl.rep.honour + 0.5 * x.dim);
    const owed = favoursOwedTo(w, x.pl.houseId).filter((f) => f.debtorHouse !== x.pl.houseId && w.houses[f.debtorHouse]);
    const f = owed.length && rng.chance(0.4) ? rng.pick(owed) : undefined;
    const tail = f ? ` Then, with a wave of the hand, ${he(x.t)} reminded you that the ${w.houses[f.debtorHouse].name}s still owe this family, for ${f.what}.` : '';
    return `${first(x.t)} told it from the beginning: ${origin(x.t.heritage)}, the first rent, the first funeral, who stood up and who sat down. You had heard some of it before. This time the uncle was a hero and the priest was a thief.${tail}`;
  },
};
const bedtime: Ap = {
  key: 'bedtime', label: 'Put the little ones to bed', hours: 1, show: (x) => x.a < 13,
  hint: 'A story, a prayer, the light left on in the hall. A child remembers who was there.',
  run: (c, x) => {
    remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'put_to_bed', w: Math.max(1.5, 7 * x.dim) });
    return c.rng.pick([
      `${first(x.t)} wanted the one about the fisherman, again. You did the voices. By the end ${he(x.t)} was asleep with one hand on your sleeve, and you sat in the hall light a while longer than you needed to.`,
      `Prayers, a glass of water, a second glass of water. ${first(x.t)} asked whether you would be home in the morning. You said you would, and meant to be.`,
    ]);
  },
};
const stayin: Ap = {
  key: 'stayin', label: (x) => `An evening in with ${first(x.t)}`, hours: 3, show: (x) => x.t.id === x.pl.spouse,
  hint: 'No club, no telephone calls, the dishes done together. A marriage is kept in evenings like this one.',
  run: (c, x) => {
    bond(c, x, 'stayed_in', 9, 9);
    return c.rng.pick([
      `You stayed in. The dishes were done, then the radio, then nothing in particular, which was the point. ${first(x.t)} fell asleep against your shoulder before the end.`,
      `For once nobody came to the door. ${first(x.t)} said that it was like the first year, and then, as if to take it back, asked whether you had eaten.`,
    ]);
  },
};
VERBS.push({
  key: 'athome', group: 'home', hours: 2, label: 'Time at home', show: (x) => homeKin(x) && x.a >= 2,
  hint: 'The kitchen table, the old stories, the little ones at bedtime. None of it is work, and all of it is remembered.',
  opts: [kitchen, stories, bedtime, stayin],
});

// ---------------------------------------------------------------- a day out
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const crowded = (x: AX) => x.t.heritage === 'italian' ? 'the feast of the saint' : x.t.heritage === 'irish' ? 'the parish fair' : x.t.heritage === 'jewish' ? 'the street fair' : 'the neighbourhood festival';
const deadKin = (x: AX) => [x.pl.father, x.pl.mother, x.pl.spouse, ...x.pl.children, ...x.t.children].some((id) => { const p = P(x.w, id); return !!p && !isAlive(p); });
VERBS.push({
  key: 'daysout', group: 'home', hours: 5, label: 'A day out', show: (x) => homeKin(x) && x.a >= 3,
  hint: 'Somewhere that is not the neighbourhood, with people who are not about to ask you for anything.',
  opts: [
    {
      key: 'shore', label: 'A day at the shore', hours: 5, cost: (x) => price(x, 30), show: summer,
      hint: 'The train, the boardwalk, sand in the sandwiches. The whole house comes if it can. Nobody finds you there, which is the other half of it.',
      run: (c, x) => {
        bond(c, x, 'shore_day', 8 * (has(x.t, 'familyman') ? 1.25 : has(x.t, 'lonewolf') ? 0.8 : 1));
        crowd(c, x, 'shore_day', 3);
        if (!cooling(c.w, 'shore')) { addHeat(x.pl, -2); cool(c.w, 'shore', 20); }
        return c.rng.pick([
          `The 8:10 out, the boardwalk, a paper cone of fried clams, and a man selling saltwater taffy by the pound. ${first(x.t)} went in to the knees and came out laughing. Nobody on the sand knew who you were, and it was the best afternoon of the summer.`,
          `You took the whole house on the train. It rained for an hour and then it did not, and ${first(x.t)} said the sea was the only thing in the city that had never asked anyone for money, and then asked you for a quarter for the taffy.`,
        ]);
      },
    },
    {
      key: 'pictures', label: 'An evening at the pictures', hours: 3, cost: (x) => price(x, 8), show: (x) => x.yr >= 1912,
      hint: 'A seat in the dark and two hours when nobody can reach you.',
      run: (c, x) => {
        bond(c, x, 'pictures_night', 6);
        const what = x.yr < 1930 ? 'a silent picture, with a man at the piano doing the horses' : x.yr < 1960 ? 'a double bill and a newsreel' : x.yr < 1990 ? 'the new one everybody was talking about' : 'a late show, and the good seats';
        return `You took ${first(x.t)} to ${what}. ${He(x.t)} cried at the wrong place and laughed at the right one, loud enough that an usher came, and afterwards you walked home the long way.`;
      },
    },
    {
      key: 'feast', label: (x) => cap(crowded(x)), hours: 4, cost: (x) => price(x, 40), show: (x) => summer(x) && x.yr >= 1920,
      hint: 'The street closed for the week, lights across the avenue, sausage on every corner. A family that is seen there is seen.',
      run: (c, x) => {
        bond(c, x, 'street_feast', 7);
        if (x.pl.outfitId !== null) moveSentiment(c.w, x.pl.hood, x.pl.outfitId, 1.5, 0);
        x.pl.rep.generosity = Math.min(100, x.pl.rep.generosity + 0.5);
        return `The whole street was out. ${first(x.t)} pinned a dollar to the saint and made you do the same, and three old women told you that you looked thin and that your mother would be proud, and one of them pinched your cheek. Every one of them will mention it.`;
      },
    },
    {
      key: 'graves', label: 'Visit the family graves', hours: 2, cost: (x) => price(x, 5), show: (x) => x.a >= 8 && deadKin(x),
      hint: 'Flowers, a rosary, the names said out loud. The ones who are gone are part of what holds the living together.',
      run: (c, x) => {
        bond(c, x, 'graves_visit', 7 * (has(x.t, 'devout') ? 1.4 : 1));
        return c.rng.pick([
          `You cleared the weeds, set the flowers, and said the names. ${first(x.t)} stood for a long time at the stone, and then took your arm on the way out, which ${he(x.t)} had not done in years.`,
          `A cold morning, a short prayer, and then ${first(x.t)} told you something about the one in the ground that you had never been told. You stayed longer than you had planned.`,
        ]);
      },
    },
  ],
});

// ---------------------------------------------------------------- looking after them
const SCHOOL_GAINS: Partial<Record<SkillKey, string>> = { acumen: 'quick with figures', cunning: 'noticing more than $he lets on', presence: 'standing a little straighter', discretion: 'keeping what $he hears to $himself' };
VERBS.push({
  key: 'provide', group: 'home', hours: 1, label: 'Look after {him}', show: (x) => homeKin(x) && x.a >= 3,
  hint: 'A coat, the rent, the doctor. What a family is for, and what a family remembers.',
  opts: [
    {
      key: 'coat', label: (x) => (x.a < 16 ? 'New shoes and a winter coat' : x.t.sex === 'f' ? 'A good winter coat' : 'A suit of clothes that fits'), cost: (x) => price(x, 40),
      hint: 'Nobody asked. That is what makes it count.',
      run: (c, x) => { bond(c, x, 'new_coat', 5, 0); return c.rng.pick([`${first(x.t)} put it on in the hall and looked in the mirror for longer than ${he(x.t)} would admit, turning to see the back.`, `${first(x.t)} said it was too much and wore it out of the shop. Your mother is going to hear about it by Sunday, from three different women, each with a different price.`]); },
    },
    {
      key: 'rent', label: 'Pay the rent for the year', cost: (x) => price(x, 360), show: (x) => x.a >= 18 && x.t.wealth < price(x, 300),
      hint: 'One less thing on the first of the month. {He} will not forget it, and {he} will not mention it again.',
      run: (c, x) => {
        bond(c, x, 'paid_the_rent', 11, 0);
        x.t.wealth += Math.round(price(x, 360) * 0.4);
        x.pl.rep.generosity = Math.min(100, x.pl.rep.generosity + 1.5);
        return `The landlord was surprised to see the whole year on the table at once, and wrote the receipt twice, and then a third time, in case. ${first(x.t)} did not say thank you. ${He(x.t)} put a hand on your sleeve, and left it there a moment.`;
      },
    },
    {
      key: 'schooling', label: 'Pay for the better school', cost: (x) => price(x, 150), show: (x) => x.a >= 6 && x.a <= 17,
      hint: 'The Brothers, or the good school across the river. A child can come out of it with more than the street would have given.',
      block: (x) => cooling(x.w, `edu:${x.t.id}`) ? 'The schooling is paid by the year, and this year is settled.' : undefined,
      run: (c, x) => {
        const { rng } = c;
        cool(c.w, `edu:${x.t.id}`, 330);
        bond(c, x, 'paid_for_school', 8, 0);
        const k = rng.pick(Object.keys(SCHOOL_GAINS)) as SkillKey;
        if (rng.chance(0.55) && x.t.skills[k] < 18) {
          x.t.skills[k] += 1;
          return `${first(x.t)} came home in September in a new jacket, talking about fractions and the way the Brothers hold a pen. By Christmas ${he(x.t)} was ${(SCHOOL_GAINS[k] ?? '').replace('$he', he(x.t)).replace('$himself', him(x.t) + 'self')}.`;
        }
        return `${first(x.t)} started at the school in the autumn, in a jacket that fit. It did not take, this year. It may take the next.`;
      },
    },
    {
      key: 'doctor', label: 'The good doctor, on the park side', cost: (x) => price(x, 200), show: (x) => x.t.health < 60,
      hint: 'Not the clinic. Somebody who sits down and looks at {him} for an hour.',
      block: (x) => cooling(x.w, `doc:${x.t.id}`) ? 'The doctor has already been, and said to wait and see.' : undefined,
      run: (c, x) => {
        cool(c.w, `doc:${x.t.id}`, 45);
        x.t.health = Math.min(100, x.t.health + 12);
        bond(c, x, 'paid_the_doctor', 12, 0);
        return `The doctor on the park side came on a Tuesday and stayed two hours. ${first(x.t)} is not cured. ${He(x.t)} is better, and knows who paid.`;
      },
    },
    {
      key: 'present', label: 'A present at the holidays', cost: (x) => price(x, 50), show: winterFeast,
      hint: 'Wrapped, and with a card. Everyone in the house will see what was given to whom.',
      run: (c, x) => { bond(c, x, 'holiday_present', 7, 0); return x.a < 14 ? `${first(x.t)} was awake at four to see whether it had been left. It had, and the whole stairwell heard about nothing else for a week.` : `${first(x.t)} turned it over twice before opening it, and then said it was exactly right, which it was not, and which did not matter. It went on the shelf next to the saint.`; },
    },
  ],
});

// ---------------------------------------------------------------- birthdays
/** How many days ago was their birthday, if it was within the last week, otherwise -1. */
export function birthdayAgo(w: World, p: Person): number {
  const b = dateOf(p.born), n = dateOf(w.day);
  for (const y of [n.y, n.y - 1]) { const d = w.day - dayOf(y, b.m, b.d); if (d >= 0 && d <= 6) return d; }
  return -1;
}
const bdayKey = (x: AX) => `bday:${x.t.id}:${dateOf(x.w.day).y}`;
const bdayBlock = (x: AX) => cooling(x.w, bdayKey(x)) ? 'You have already remembered it this year.' : undefined;
VERBS.push({
  key: 'birthday', group: 'home', hours: 1, label: 'Remember {his} birthday', show: (x) => homeKin(x) && x.a >= 1 && birthdayAgo(x.w, x.t) >= 0,
  hint: 'The date itself, not the week after. People keep count of who remembered.',
  opts: [
    {
      key: 'card', label: 'A card, with something in it', cost: (x) => price(x, 10), block: bdayBlock,
      hint: 'A few dollars and a line in your own hand. It does not have to be much.',
      run: (c, x) => { cool(c.w, bdayKey(x), 330); bond(c, x, 'remembered_birthday', x.a >= 60 ? 10 : 7, 0); return x.a >= 60 ? `${first(x.t)} read the card at the window, and then again at the table, and put it in the drawer with the others. Nobody else had remembered.` : `${first(x.t)} said you did not have to, and propped it on the mantel between the saint and the wedding photograph, where everyone would see.`; },
    },
    {
      key: 'party', label: 'A party, with the whole house', hours: 3, cost: (x) => price(x, 80), block: bdayBlock,
      hint: 'A cake, a cousin with an accordion, too many people in one room. It will be talked about for a year.',
      run: (c, x) => {
        cool(c.w, bdayKey(x), 330);
        bond(c, x, 'birthday_party', 12, 0);
        crowd(c, x, 'birthday_party', 4);
        return `Eleven people in a room for six. Somebody's uncle sang, badly, and somebody's wife told him so, and the cake came out of the oven an hour late and was eaten anyway. ${first(x.t)} cried at the candles and blamed the smoke.`;
      },
    },
  ],
});

// ---------------------------------------------------------------- learning from them
const LESSON: Record<SkillKey, [string, string]> = {
  nerve: ['Nerve', 'how to stand still when it goes wrong'],
  cunning: ['Cunning', 'how to read a man by his hands'],
  acumen: ['Acumen', 'how the money really moves'],
  presence: ['Presence', 'how to walk into a room and be listened to'],
  discretion: ['Discretion', 'what you never say, and to whom'],
};
const LIFETIME = 6;
const taught = (w: World) => (w.player.taught ??= {});

/** Learning a skill from somebody better: one point, no more than one from the same person in four months, and six in a life. */
function learnFrom(group: 'home' | 'crew', key: string, label: string, hint: string, show: (x: AX) => boolean, refuse?: (x: AX) => string | undefined): Verb {
  return {
    key, group, hours: 2, label, hint, show: (x) => show(x) && SKILLS.some((k) => skill(x.t, k) >= skill(x.pl, k) + 3 && skill(x.pl, k) < 18),
    opts: SKILLS.map((k): Ap => ({
      key: k, label: `${LESSON[k][0]}: ${LESSON[k][1]}`, stat: k, hours: 2,
      hint: (x) => `${first(x.t)} has ${skill(x.t, k)} to your ${skill(x.pl, k)}. It takes months to sink in, and a man can only be taught so much by others.`,
      show: (x) => skill(x.t, k) >= skill(x.pl, k) + 3 && skill(x.pl, k) < 18,
      block: (x) => refuse?.(x) ?? ((taught(x.w)['*'] ?? 0) >= LIFETIME ? 'You have learned what other men can teach you. The rest is the street.' : (taught(x.w)[`${x.t.id}:${k}`] ?? 0) > x.w.day ? '{He} showed you this not long ago. It takes months to sink in.' : undefined),
      odds: (x) => clamp(0.5 + warm(x) * 0.2 + (skill(x.t, k) - skill(x.pl, k) - 3) * 0.015 + (skill(x.pl, 'presence') - 8) * 0.01, 0.25, 0.85),
      run: (c, x, good) => {
        const tk = taught(c.w);
        if (!good) { tk[`${x.t.id}:${k}`] = c.w.day + 8; return `${first(x.t)} tried to show you. You nodded in the right places and learned nothing you could use. Try again when you are both less tired.`; }
        tk[`${x.t.id}:${k}`] = c.w.day + 120;
        tk['*'] = (tk['*'] ?? 0) + 1;
        x.pl.skills[k] = Math.min(20, x.pl.skills[k] + 1);
        remember(c.w, x.pl.id, x.t.id, { kind: 'esteem', act: 'taught_me', w: 5 });
        remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'took_a_pupil', w: 5 });
        return `${first(x.t)} showed you ${LESSON[k][1]}, slowly, then again. It is not something you can learn from being told. By the end of the evening you had half of it, and ${he(x.t)} said that the other half would come.`;
      },
    })),
  };
}
VERBS.push(learnFrom('home', 'lessons', 'Learn from them', 'Somebody in the family who is better at something than you are. They will show you, if you ask the right way.', (x) => homeKin(x) && x.a >= 28));

// ---------------------------------------------------------------- knock their heads together
const quarrel = (x: AX): Person | undefined => {
  for (const m of new Set<Person>([...houseMembers(x.w, x.pl.houseId), ...closeKin(x.w, x.pl)])) {
    if (m.id === x.t.id || m.id === x.pl.id || !isAlive(m) || isInside(x.w, m) || age(x.w, m) < 16) continue;
    if (hatred(x.w, x.t.id, m.id) >= 25 || hatred(x.w, m.id, x.t.id) >= 25) return m;
  }
  return undefined;
};
VERBS.push({
  key: 'knock', group: 'home', hours: 2, label: 'Knock their heads together', show: (x) => homeKin(x) && x.a >= 16 && !!quarrel(x),
  hint: 'Two of the family are not speaking. A house cannot be run that way.',
  opts: [{
    key: 'sitdown', label: (x) => `Sit ${first(x.t)} and ${first(quarrel(x))} down at one table`, stat: 'presence',
    hint: 'At your mother\'s table, with the door shut and nobody allowed to leave until it is settled. You will be owed by both if it holds, and blamed by both if it does not.',
    odds: (x) => { const q = quarrel(x)!; return clamp(0.45 + (skill(x.pl, 'presence') - 8) * 0.03 + (x.pl.standing - Math.max(x.t.standing, q.standing)) / 200 - (has(x.t, 'vindictive') ? 0.2 : 0) - (has(q, 'vindictive') ? 0.2 : 0) + (has(x.t, 'forgiving') ? 0.1 : 0)); },
    run: (c, x, good) => {
      const q = quarrel(x)!;
      if (!good) {
        remember(c.w, x.t.id, x.pl.id, { kind: 'slight', act: 'meddled', w: 5 });
        remember(c.w, q.id, x.pl.id, { kind: 'slight', act: 'meddled', w: 5 });
        return `You put ${first(x.t)} and ${first(q)} at the same table. It lasted until the soup. ${first(x.t)} left by the front door and ${first(q)} by the back, and each of them thinks you took the other's side.`;
      }
      reconcile(c, x.t, q, 'at the family table');
      remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'made_us_talk', w: 8 * x.dim });
      remember(c.w, q.id, x.pl.id, { kind: 'debt', act: 'made_us_talk', w: 8 * x.dim });
      return `You sat ${first(x.t)} and ${first(q)} down and would not let either of them get up. It took until the coffee was cold. ${first(x.t)} said the first word, and it was nearly an apology, the way a cat is nearly a dog.`;
    },
  }],
});

// ================================================================ the crew
const crewmate = (x: AX) => !!x.o && x.t.outfitId === x.pl.outfitId && !x.kin && x.a >= 16 && !isInside(x.w, x.t) && x.t.id !== x.pl.id;
/** Peers and men below you: the ones you can ask for something, or show something to. */
const junior = (x: AX) => rk(x.t) <= rk(x.pl);

function clubTalk(c: Ctx, x: AX): string {
  const { w, rng } = c;
  const boss = P(w, x.o!.boss);
  const sore = boss ? members(w, x.o!).filter((m) => m.id !== boss.id && m.id !== x.pl.id && m.id !== x.t.id && hatred(w, m.id, boss.id) >= 22).sort((a, b) => hatred(w, b.id, boss.id) - hatred(w, a.id, boss.id))[0] : undefined;
  if (boss && sore && rng.chance(0.55)) return `Over the second hand of cards ${first(x.t)} let it drop that ${nm(sore)} is sore at ${nm(boss)}, and has been for a while.`;
  return rng.pick([
    `The talk was a wedding, a funeral, and whose turn it was to pay. You heard nothing you needed, and that is also information.`,
    `${first(x.t)} wanted to talk about the Series, and then about a fellow in another crew who had been seen in the wrong car. You filed it.`,
    `Coffee, cards, the radio on too loud. Somebody's cousin got out of the state prison upriver last week. Somebody else's did not.`,
  ]);
}
VERBS.push({
  key: 'club', group: 'crew', hours: 2, label: 'At the club', show: crewmate,
  hint: 'The social club on a weekday: cards, coffee, men who talk. Most of what happens in the life is decided here, or heard here first.',
  opts: [
    {
      key: 'afternoon', label: 'An afternoon at the club', hint: 'Free. Sit with them, play a hand, and listen to what the room says about everybody else.',
      run: (c, x) => { bond(c, x, 'club_afternoon', 4); return clubTalk(c, x); },
    },
    {
      key: 'round', label: 'Stand a round for the table', cost: (x) => price(x, 45), hint: 'Everyone sees who pays. A man who stands a round is a man people are glad to see coming.',
      run: (c, x) => {
        remember(c.w, x.t.id, x.pl.id, { kind: 'esteem', act: 'stood_a_round', w: Math.max(1.5, 6 * x.dim) });
        for (const m of members(c.w, x.o!).filter((m) => m.id !== x.pl.id && m.id !== x.t.id && !isInside(c.w, m) && (m.capo === x.t.capo || m.rank === x.t.rank)).slice(0, 4)) remember(c.w, m.id, x.pl.id, { kind: 'esteem', act: 'stood_a_round', w: Math.max(1, 2.5 * x.dim) });
        x.pl.rep.generosity = Math.min(100, x.pl.rep.generosity + 1);
        return `Four bottles and a plate of sausage came to the table, and you let it be known that it was no trouble. ${first(x.t)} raised a glass to you. The ones who were not at your table will hear who paid.`;
      },
    },
  ],
});

VERBS.push({
  key: 'cover', group: 'crew', hours: 2, label: (x) => `Cover for ${him(x.t)}`, show: (x) => crewmate(x) && junior(x),
  hint: 'A man who has been covered for does not forget, and neither does the man who did the covering.',
  opts: [
    {
      key: 'shift', label: (x) => `Walk ${first(x.t)}'s round for a day`, hours: 3, stat: 'discretion', show: (x) => (x.t.rank === 'associate' || x.t.rank === 'soldier') && x.t.capo !== undefined,
      hint: (x) => `${His(x.t)} collections, ${his(x.t)} stops, ${his(x.t)} cup of coffee at every one. ${He(x.t)} has something at home that cannot wait.`,
      odds: (x) => clamp(0.62 + (skill(x.pl, 'discretion') - 8) * 0.03 + (skill(x.pl, 'acumen') - 8) * 0.02),
      run: (c, x, good) => {
        if (!good) { remember(c.w, x.t.id, x.pl.id, { kind: 'slight', act: 'botched_my_round', w: 3 }); return `You got two doors wrong, called a baker by the butcher's name, and the baker complained to somebody who complained to the capo. ${first(x.t)} will hear about it before ${he(x.t)} hears about the thanks.`; }
        remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'covered_my_shift', w: Math.max(2, 10 * x.dim) });
        return `You walked ${first(x.t)}'s round: the tailor, the fruit man, the place with the back room. Nobody noticed a different face, and the envelopes were all there. ${first(x.t)} will not say thank you out loud. ${He(x.t)} will remember it.`;
      },
    },
    {
      key: 'alibi', label: (x) => `Swear ${he(x.t)} was with you`, hours: 1, stat: 'discretion', show: (x) => (x.t.heat ?? 0) >= 18,
      hint: (x) => `The police have been asking where ${he(x.t)} was on the night. You can tell them. It will cost you if it does not hold.`,
      odds: (x) => clamp(0.55 + (skill(x.pl, 'discretion') - 8) * 0.04 - (x.t.heat ?? 0) / 200),
      run: (c, x, good) => {
        if (!good) { addHeat(x.pl, 5); addHeat(x.t, 3); return `You said ${he(x.t)} was at your table. The detective wrote it down and then asked what you had eaten. You had not rehearsed the answer, and he saw that.`; }
        addHeat(x.t, -12);
        remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'gave_alibi', w: Math.max(3, 16 * x.dim) });
        return `You told them ${he(x.t)} had been at your table until two. They asked what you ate. You told them, in some detail. ${first(x.t)} is a lot less interesting to the precinct this week.`;
      },
    },
  ],
});

VERBS.push({
  key: 'vouch', group: 'crew', hours: 1, label: 'Put in a good word', show: (x) => crewmate(x) && junior(x) && x.t.standing <= x.pl.standing - 2 && x.t.standing < 75,
  hint: 'A man is as big as what is said of him in rooms he is not in. Your word counts for as much as your own name.',
  block: (x) => cooling(x.w, `vouch:${x.t.id}`) ? `You spoke for ${him(x.t)} not long ago. A word spent twice is worth nothing, like a coin you have to bite.` : undefined,
  opts: [
    {
      key: 'capo', label: (x) => `To ${his(x.t)} capo`, show: (x) => x.t.capo !== undefined && x.t.capo !== x.pl.id && isAlive(P(x.w, x.t.capo)),
      hint: (x) => `A quiet word: ${he(x.t)} is steady, ${he(x.t)} is reliable, ${he(x.t)} can be given more. It goes where it counts.`,
      run: (c, x) => { vouch(c, x, 2); return `You found ${his(x.t)} capo at the club and said, as if in passing, that ${first(x.t)} is a man to be given more. ${first(P(c.w, x.t.capo))} nodded once and went on picking at a tooth. It will be remembered at the next handing-out.`; },
    },
    {
      key: 'table', label: 'At the club, where the men can hear',
      hint: 'Louder, and slower. Everybody hears it, and everybody knows who said it.',
      run: (c, x) => { vouch(c, x, 1); return `Over cards you said, loud enough for the table, that ${first(x.t)} had done more for the crew than anyone had given ${him(x.t)} credit for. The table looked at ${first(x.t)} differently after that.`; },
    },
  ],
});
function vouch(c: Ctx, x: AX, extra: number) {
  cool(c.w, `vouch:${x.t.id}`, 120);
  const gain = 1 + extra + Math.floor(x.pl.standing / 30);
  x.t.standing = Math.max(x.t.standing, Math.min(x.pl.standing - 1, x.t.standing + gain));
  remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'spoke_well', w: Math.max(2, 9 * x.dim) });
}

// ---------------------------------------------------------------- making yourself useful to the men above you
VERBS.push({
  key: 'errand', group: 'crew', hours: 2, label: 'Make yourself useful', show: (x) => crewmate(x) && rk(x.t) > rk(x.pl),
  hint: 'The men above you notice who is dependable. A small thing done quietly, without being asked twice, is how a name begins.',
  opts: [
    {
      key: 'carry', label: (x) => `Carry something across town for ${him(x.t)}`, stat: 'discretion', hours: 2,
      hint: 'An envelope, a package, a message that cannot be written down. Do not open it, and do not be late.',
      block: (x) => cooling(x.w, `errand:${x.t.id}`) ? `${He(x.t)} has nothing else for you yet.` : undefined,
      odds: (x) => clamp(0.64 + (skill(x.pl, 'discretion') - 8) * 0.04 + (skill(x.pl, 'nerve') - 8) * 0.01, 0.2, 0.92),
      run: (c, x, good) => {
        if (!good) {
          remember(c.w, x.t.id, x.pl.id, { kind: 'slight', act: 'fumbled_errand', w: 5 });
          // a man who has just watched you fumble one does not hand you another the next morning
          cool(c.w, `errand:${x.t.id}`, 10);
          return `You were forty minutes late, in the rain, and the man at the other end had been looking at his watch for thirty-nine. ${first(x.t)} did not say a word about it. ${He(x.t)} did not need to.`;
        }
        remember(c.w, x.t.id, x.pl.id, { kind: 'esteem', act: 'carried_envelope', w: Math.max(2, 6 * x.dim) });
        cool(c.w, `errand:${x.t.id}`, 10);
        if (c.rng.chance(0.4) && !cooling(c.w, 'tipjar')) { x.pl.wealth += price(x, 25); cool(c.w, 'tipjar', 5); return `You carried it across the river and back, and did not look inside. ${first(x.t)} peeled a bill off a roll for you without counting it, and said nothing, which from ${him(x.t)} was an endorsement.`; }
        return `You carried it across the river and back, and did not look inside. ${first(x.t)} took it without a word, and gave you a nod you will think about later.`;
      },
    },
    {
      key: 'quiet', label: (x) => `Sit with ${him(x.t)} at the club, and say nothing`, stat: 'discretion', hours: 2,
      hint: 'The older men like a young man who knows when to be quiet. Sometimes they talk, if you are quiet enough.',
      odds: (x) => clamp(0.6 + (skill(x.pl, 'discretion') - 8) * 0.04 + warm(x) * 0.15, 0.2, 0.9),
      run: (c, x, good) => {
        if (!good) return `You tried to be quiet and filled the silences, which is the other thing. ${first(x.t)} read ${his(x.t)} paper, and turned the page loudly, and let you know it.`;
        remember(c.w, x.t.id, x.pl.id, { kind: 'esteem', act: 'kept_company', w: Math.max(2, 5 * x.dim) });
        return `You sat with ${first(x.t)} through the afternoon and said almost nothing. ${clubTalk(c, x)}`;
      },
    },
  ],
});

// ---------------------------------------------------------------- running together
const guysOf = (w: World, pl: Person): Person[] => (w.player.guys ?? []).map((id) => P(w, id)).filter((m): m is Person => !!m && isAlive(m) && m.outfitId !== null && m.outfitId === pl.outfitId);
const runs = (x: AX) => guysOf(x.w, x.pl).some((m) => m.id === x.t.id);
const MAX_GUYS = 6;
VERBS.push({
  key: 'runwith', group: 'crew', hours: 1, label: 'Run together', show: (x) => crewmate(x) && junior(x),
  hint: 'Men you can call on without going through the capo: for a job, a favour, a night out. They will come when you ask, and you will come when they do.',
  opts: [
    {
      key: 'ask', label: (x) => `Ask ${him(x.t)} to run with you`, stat: 'presence', show: (x) => !runs(x),
      hint: (x) => `${guysOf(x.w, x.pl).length} of ${MAX_GUYS} so far. A man who runs with you answers your call before his capo's, and his capo will not like it.`,
      block: (x) => guysOf(x.w, x.pl).length >= MAX_GUYS ? `You already run with ${MAX_GUYS} men. That is a crew, not a hobby.` : cooling(x.w, `ask:${x.t.id}`) ? `${He(x.t)} said ${he(x.t)} would think about it. Let ${him(x.t)}.` : undefined,
      odds: (x) => clamp(0.14 + loyalty(x.w, x.t.id, x.pl.id) / 140 + Math.min(5, x.w.player.set?.[x.t.id] ?? 0) * 0.05 + (x.pl.capo !== undefined && x.t.capo === x.pl.capo ? 0.1 : 0) + (x.pl.standing - x.t.standing) / 400, 0.05, 0.9),
      run: (c, x, good) => {
        const { w, rng } = c;
        if (!good) { cool(w, `ask:${x.t.id}`, 6); return `${first(x.t)} said ${he(x.t)} had ${his(x.t)} own plans for the year, and that it was nothing against you. ${He(x.t)} said it kindly. Kind is how a man says no when he means it.`; }
        const g = (w.player.guys ??= []).filter((id) => guysOf(w, x.pl).some((m) => m.id === id));
        g.push(x.t.id); w.player.guys = g;
        bond(c, x, 'ran_with', 9, 7);
        let more = '';
        if (x.t.capo !== undefined && x.t.capo !== x.pl.capo && x.t.capo !== x.pl.id && rng.chance(0.35 - skill(x.pl, 'discretion') * 0.02)) {
          remember(w, x.t.capo, x.pl.id, { kind: 'slight', act: 'poached_man', w: 8 });
          more = ` His capo will hear of it, and will not like hearing it second-hand.`;
        }
        return `${first(x.t)} shook your hand and said that when you needed somebody, ${he(x.t)} would be there before the telephone stopped ringing.${more}`;
      },
    },
    {
      key: 'release', label: (x) => `Let ${him(x.t)} go ${his(x.t)} own way`, show: (x) => runs(x),
      hint: (x) => `${He(x.t)} will not be on your list any more. Some take it as an insult, and some as a kindness.`,
      run: (c, x) => {
        c.w.player.guys = (c.w.player.guys ?? []).filter((id) => id !== x.t.id);
        if (c.rng.chance(0.4)) remember(c.w, x.t.id, x.pl.id, { kind: 'slight', act: 'cut_loose_quietly', w: 3 });
        return `You told ${first(x.t)} that you would not be calling on ${him(x.t)} as much, and that you wished ${him(x.t)} luck. ${He(x.t)} said that was all right, and shook your hand a bit too hard.`;
      },
    },
  ],
});

// ---------------------------------------------------------------- showing the ropes, and being shown
const ROPES: Record<SkillKey, string> = {
  nerve: 'Nerve: how to stand still when it turns', cunning: 'Cunning: how to look at a man\'s hands', acumen: 'Acumen: how the money moves',
  presence: 'Presence: how to walk into a room', discretion: 'Discretion: what you never say, and to whom',
};
const PUPIL_CAP = 3;
VERBS.push({
  key: 'ropes', group: 'crew', hours: 2, label: (x) => `Show ${him(x.t)} the ropes`, show: (x) => crewmate(x) && junior(x) && SKILLS.some((k) => skill(x.pl, k) >= skill(x.t, k) + 3 && x.t.skills[k] < 18),
  hint: 'The younger men learn from the older, or they learn it the hard way. A crew is only as good as its weakest man.',
  opts: SKILLS.map((k): Ap => ({
    key: k, label: ROPES[k], stat: k, hours: 2,
    hint: (x) => `You have ${skill(x.pl, k)} to ${his(x.t)} ${skill(x.t, k)}. It takes months to sink in, and no man can be taught more than three times by one teacher.`,
    show: (x) => skill(x.pl, k) >= skill(x.t, k) + 3 && x.t.skills[k] < 18,
    block: (x) => ((taught(x.w)[`>${x.t.id}`] ?? 0) >= PUPIL_CAP ? `${He(x.t)} has learned what you can show ${him(x.t)}. The rest ${he(x.t)} has to find out for ${him(x.t)}self.` : (taught(x.w)[`${x.t.id}:${k}`] ?? 0) > x.w.day ? `${He(x.t)} is still taking in the last lesson.` : undefined),
    odds: (x) => clamp(0.5 + warm(x) * 0.15 + (skill(x.pl, 'presence') - 8) * 0.02 + (skill(x.pl, k) - skill(x.t, k) - 3) * 0.015, 0.25, 0.85),
    run: (c, x, good) => {
      const tk = taught(c.w);
      if (!good) { tk[`${x.t.id}:${k}`] = c.w.day + 8; return `${first(x.t)} nodded the whole time and did the opposite when it counted. You have been nodded at before, by experts. Say it again, and louder.`; }
      tk[`${x.t.id}:${k}`] = c.w.day + 110;
      tk[`>${x.t.id}`] = (tk[`>${x.t.id}`] ?? 0) + 1;
      x.t.skills[k] = Math.min(20, x.t.skills[k] + 1);
      remember(c.w, x.t.id, x.pl.id, { kind: 'esteem', act: 'showed_the_ropes', w: Math.max(2, 6 * x.dim) });
      remember(c.w, x.pl.id, x.t.id, { kind: 'bond', act: 'took_a_pupil', w: Math.max(1, 3 * x.dim) });
      return `You walked ${first(x.t)} through it the way it was shown to you, with the mistakes left in. ${He(x.t)} asked the right question twice. A crew with ${first(x.t)} in it is a little better than it was.`;
    },
  })),
});
VERBS.push(learnFrom('crew', 'elders', 'Learn from an old hand', 'A man in the outfit who is better at something than you are. Men are proud of what they know, and they will show it to someone who asks the right way.', (x) => crewmate(x) && rk(x.t) >= rk(x.pl) && x.a >= 28,
  (x) => x.f.respect + x.f.affection < -5 ? `${first(x.t)} does not think enough of you to teach you anything.` : undefined));

// ---------------------------------------------------------------- the trades: showing one, asking for one, paying for one
const LESSON_XP = 6;
/** Can `a` show this trade to `b`? He has to be good at it, and a level above. */
const canShow = (a: Person, b: Person, r: Role) => tradeLevel(a, r) >= 2 && tradeLevel(a, r) > tradeLevel(b, r) && hasRoom(b, r);
const lvl = (p: Person, r: Role) => LEVELS[tradeLevel(p, r)].word;
/** The same three for the men of the crew and for the sons of the house: only the heading they stand under differs. */
function tradeVerbs(group: 'home' | 'crew', suffix: string, mine: (x: AX) => boolean): Verb[] {
  const out: Verb[] = [];
  out.push({
    key: `teachtrade${suffix}`, group, hours: 3, label: (x) => `Teach ${him(x.t)} a trade`, show: (x) => mine(x) && (x.kin || junior(x)) && TRADE_KEYS.some((r) => canShow(x.pl, x.t, r)),
    hint: 'You have to be good at it to teach it. Jobs ask for trades by name, and a man you taught is one you do not have to go looking for.',
    opts: TRADE_KEYS.map((r): Ap => ({
      key: r, label: TRADE[r].name, stat: TRADE[r].skill, show: (x) => canShow(x.pl, x.t, r),
      hint: (x) => `${TRADE[r].use} You are ${lvl(x.pl, r)} at it, and ${tradesOf(x.t)[r] ? `${he(x.t)} is ${lvl(x.t, r)}` : `${he(x.t)} has never tried`}.`,
      block: (x) => (taught(x.w)[`${x.t.id}:trade`] ?? 0) > x.w.day ? `${He(x.t)} is still practising what you showed ${him(x.t)}. Give it two months.` : undefined,
      odds: (x) => clamp(0.6 + warm(x) * 0.15 + (aptitude(x.t, r) - 8) * 0.03, 0.3, 0.95),
      run: (c, x, good) => {
        taught(c.w)[`${x.t.id}:trade`] = c.w.day + (good ? 60 : 12);
        if (!good) return `You showed ${first(x.t)} twice, and the second time was worse. ${He(x.t)} blamed the light.`;
        remember(c.w, x.t.id, x.pl.id, { kind: 'esteem', act: 'showed_the_ropes', w: Math.max(2, 6 * x.dim) });
        const up = practise(c, x.t, r, LESSON_XP, `shown by ${nm(x.pl)}, ${x.yr}`);
        return `You gave ${first(x.t)} three hours and told ${him(x.t)} to forget what ${his(x.t)} cousin had told ${him(x.t)} about it. ${up ?? `${He(x.t)} is coming along.`}`;
      },
    })),
  });
  out.push({
    key: `asktrade${suffix}`, group, hours: 3, label: (x) => `Ask ${him(x.t)} to teach you ${his(x.t)} trade`, show: (x) => mine(x) && TRADE_KEYS.some((r) => canShow(x.t, x.pl, r)),
    hint: 'A man who is good at something likes to be asked. It costs you an evening and a bit of pride.',
    block: (x) => x.f.respect + x.f.affection < -5 ? `${first(x.t)} does not think enough of you to teach you anything.` : undefined,
    opts: TRADE_KEYS.map((r): Ap => ({
      key: r, label: TRADE[r].name, stat: TRADE[r].skill, show: (x) => canShow(x.t, x.pl, r),
      hint: (x) => `${TRADE[r].use} ${He(x.t)} is ${lvl(x.t, r)} at it. ${tradesOf(x.pl)[r] ? `You are ${lvl(x.pl, r)}` : 'You have never tried'}.`,
      block: (x) => (taught(x.w)['me:trade'] ?? 0) > x.w.day ? 'You are still practising the last lesson. Give it two months.' : undefined,
      odds: (x) => clamp(0.55 + warm(x) * 0.2 + (aptitude(x.pl, r) - 8) * 0.03, 0.3, 0.95),
      run: (c, x, good) => {
        taught(c.w)['me:trade'] = c.w.day + (good ? 60 : 12);
        if (!good) return `${first(x.t)} said it was simple and then did it too fast to see. When you asked again ${he(x.t)} looked at the clock.`;
        remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'took_a_pupil', w: 5 });
        const up = practise(c, x.pl, r, LESSON_XP, `shown by ${nm(x.t)}, ${x.yr}`);
        return `${first(x.t)} kept you at it until your hands hurt, and told you about every man ${he(x.t)} ever knew who did it wrong, and which cemetery. ${up ?? 'You are getting there.'}`;
      },
    })),
  });
  out.push({
    key: `schooltrade${suffix}`, group, hours: 1, label: (x) => `Pay for ${him(x.t)} to learn a trade`, show: (x) => mine(x) && (x.kin || junior(x)) && TRADE_KEYS.some((r) => !schoolBar(x.w, x.t, r)),
    hint: 'Two or three months of evenings with somebody who knows. It makes a beginner able. Only the work makes him good.',
    opts: TRADE_KEYS.map((r): Ap => ({
      key: r, label: `${TRADE[r].name}: ${TRADE[r].school.label.charAt(0).toLowerCase()}${TRADE[r].school.label.slice(1)}`, cost: (x) => schoolCost(x.w, r), show: (x) => tradeLevel(x.t, r) < 1 && hasRoom(x.t, r),
      hint: (x) => `${TRADE[r].school.hint} ${aptitude(x.t, r) >= 11 ? `${He(x.t)} would take to it.` : ''}`.trim(),
      block: (x) => schoolBar(x.w, x.t, r),
      run: (c, x) => {
        startCourse(c.w, x.t, r);
        remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'paid_for_school', w: Math.max(2, 7 * x.dim) });
        return `You paid for ${TRADE[r].school.label.charAt(0).toLowerCase()}${TRADE[r].school.label.slice(1)}. ${first(x.t)} asked whether there would be a test.`;
      },
    })),
  });
  return out;
}
VERBS.push(...tradeVerbs('crew', '', crewmate), ...tradeVerbs('home', '_home', (x) => homeKin(x) && x.t.sex === 'm' && x.a >= 14));

// ================================================================ between the families
const rivalMan = (x: AX): Person | undefined => houseMembers(x.w, x.t.houseId).find((m) => m.outfitId !== null && m.outfitId !== x.pl.outfitId && m.rank !== 'none');
const holdsSeat = (w: World, p: Person) => !!w.seats?.some((s) => s.holder === p.id);
/** A family whose doings matter: one with a man in another outfit, or a man in a seat of power. */
const notable = (x: AX) => !!rivalMan(x) || houseMembers(x.w, x.t.houseId).some((m) => holdsSeat(x.w, m));
const single = (w: World, p: Person) => !isAlive(P(w, p.spouse));
const elderOf = (x: AX): Person | undefined => { const f = P(x.w, x.t.father); if (isAlive(f)) return f; const h = P(x.w, x.w.houses[x.t.houseId]?.head); return isAlive(h) && h.id !== x.t.id ? h : undefined; };
const feudWith = (x: AX) => !!activeFeud(x.w, x.pl.houseId, x.t.houseId) || (!!rivalMan(x) && x.pl.outfitId !== null && !!atWar(x.w, x.pl.outfitId, rivalMan(x)!.outfitId!));
const secretsWith = (x: AX) => x.pl.secrets.find((s) => s.kind === 'romance' && s.about === x.t.id);
const metInSecret = (x: AX) => (rel(x.w, x.pl.id, x.t.id).mems.filter((m) => m.act === 'courted_in_secret').length);

VERBS.push({
  key: 'court', group: 'family', hours: 3, label: (x) => `Court ${first(x.t)}`,
  hint: (x) => `${He(x.t)} is of a family that is not yours. What it costs depends on who ${he(x.t)} is, and on who else is watching.`,
  show: (x) => x.t.sex !== x.pl.sex && x.a >= 17 && x.a <= 40 && age(x.w, x.pl) >= 17 && Math.abs(x.a - age(x.w, x.pl)) <= 16 && !x.kin && x.t.houseId !== x.pl.houseId
    && !(x.t.outfitId !== null && x.t.outfitId === x.pl.outfitId) && single(x.w, x.t) && single(x.w, x.pl) && !isInside(x.w, x.t) && notable(x),
  block: (x) => cooling(x.w, `court:${x.t.id}`) ? 'You saw her not long ago. A man who is everywhere is a man who is talked about.' : undefined,
  opts: [
    {
      key: 'openly', label: 'Walk out with {him}, openly', cost: (x) => price(x, 60), stat: 'presence',
      hint: (x) => { const e = elderOf(x); return `Flowers, a chaperone, the front door. ${e ? `${nm(e)} will hear of it by supper, and what ${he(e)} thinks will matter.` : 'Everyone will know by Sunday.'} It is how a marriage begins, if it begins.`; },
      odds: (x) => { const e = elderOf(x); const dislike = e ? hatred(x.w, e.id, x.pl.id) : 0; return clamp(0.4 + warm(x) * 0.2 + (skill(x.pl, 'presence') - 8) * 0.025 + (x.pl.standing - 20) / 300 - dislike / 300 - (feudWith(x) ? 0.25 : 0), 0.08, 0.9); },
      run: (c, x, good) => {
        const { rng } = c;
        cool(c.w, `court:${x.t.id}`, 6);
        const e = elderOf(x);
        const liked = !feudWith(x) && !!e && rng.chance(clamp(0.45 - hatred(c.w, e.id, x.pl.id) / 150 + x.pl.standing / 250, 0.1, 0.85));
        if (good) { bond(c, x, 'courted_openly', 9, 7); } else { remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'courted_openly', w: 2 }); }
        if (e) {
          if (good && liked) remember(c.w, e.id, x.pl.id, { kind: 'esteem', act: 'courted_properly', w: 6 });
          else remember(c.w, e.id, x.pl.id, { kind: 'slight', act: 'unwelcome_suit', w: good ? 8 : 5 });
        }
        if (!good) return `${first(x.t)} was polite, and did not take the flowers into the kitchen. ${e ? `${first(e)} was polite too, for exactly as long as ${he(x.t)} was in the room.` : ''} You walked home alone, the long way.`;
        return liked && e
          ? `You walked out with ${first(x.t)} on Sunday, past the front windows, in your best ${x.pl.sex === 'f' ? 'dress' : 'suit'}. ${nm(e)} met you at the door, shook your hand, and said nothing at all, which from ${him(e)} was a speech.`
          : `You walked out with ${first(x.t)}, openly, the way it is supposed to be done. ${e ? `${nm(e)} was civil. ${He(e)} has not decided about you, and ${he(e)} wanted you to know it.` : 'The street talked, and not unkindly.'}`;
      },
    },
    {
      key: 'secretly', label: 'See {him} in secret', cost: (x) => price(x, 40), stat: 'discretion', hours: 3,
      hint: (x) => `A back pew, a bench on the pier, a friend who will say you were with ${him(x.t)}. It is easier, and it ends badly if it comes out. ${secretsWith(x) ? 'It has been going on a while already.' : ''}`,
      odds: (x) => clamp(0.42 + warm(x) * 0.25 + (skill(x.pl, 'discretion') - 8) * 0.04 - (has(x.t, 'devout') ? 0.12 : 0), 0.1, 0.85),
      run: (c, x, good) => {
        const { w, rng } = c;
        cool(w, `court:${x.t.id}`, 6);
        if (!good) return `${first(x.t)} did not come. A cousin was watching the door, or somebody was, and ${he(x.t)} thought better of it. It is quiet, which in your business is worse than over.`;
        let mine = secretsWith(x);
        if (!mine) { mine = addSecret(w, x.pl, { kind: 'romance', about: x.t.id, severity: 2 }); addSecret(w, x.t, { kind: 'romance', about: x.pl.id, severity: 2 }); }
        const before = metInSecret(x);
        bond(c, x, 'courted_in_secret', 11, 9);
        if (rng.chance(clamp(0.05 + (10 - skill(x.pl, 'discretion')) * 0.012 + before * 0.03, 0.03, 0.4))) {
          revealSecret(c, x.pl, mine, undefined, true);
          return `You met ${first(x.t)} where nobody would look, and a boy with a paper route looked. By the end of the week there was not a kitchen in two neighbourhoods that had not heard it.`;
        }
        return rng.pick([
          `A bench on the pier after dark, a coat around ${first(x.t)}'s shoulders, a bag of peanuts, and an hour in which nothing was asked of either of you. ${He(x.t)} went home first. You waited, and then you did.`,
          `The back pew at the early Mass, where nobody goes. ${first(x.t)} slid a folded note across the wood. You read it in the street. You have read it since.`,
        ]);
      },
    },
  ],
});

VERBS.push({
  key: 'go_between', group: 'family', hours: 2, label: (x) => `Call on ${first(x.t)}`,
  hint: 'The women of a family know everything about it and say a quarter. Show her respect, and some of what she knows becomes yours.',
  show: (x) => x.t.sex === 'f' && x.a >= 33 && !x.kin && x.t.houseId !== x.pl.houseId && x.t.outfitId === null && !isInside(x.w, x.t) && !!rivalMan(x) && (isAlive(P(x.w, x.t.spouse)) || x.t.children.length > 0),
  block: (x) => cooling(x.w, `visit:${x.t.id}`) ? 'You called not long ago. Twice in a month is a courtship.' : undefined,
  opts: [{
    key: 'visit', label: (x) => `Pay a call on ${first(x.t)}, with something for the children`, cost: (x) => price(x, 25), stat: 'presence', hours: 2,
    hint: (x) => `In her kitchen, in daylight, with her husband out. If it goes well she will say a word at the table, and the men of the house will think a little better of you. ${first(x.t)} knows what you are, and knows what you are doing.`,
    odds: (x) => clamp(0.5 + (skill(x.pl, 'presence') - 8) * 0.03 + x.f.affection / 250 - (feudWith(x) ? 0.15 : 0), 0.1, 0.9),
    run: (c, x, good) => {
      const { w, rng } = c;
      cool(w, `visit:${x.t.id}`, 30);
      const men = houseMembers(w, x.t.houseId).filter((m) => m.id !== x.t.id && m.sex === 'm' && age(w, m) >= 16);
      if (!good) {
        const h = men[0];
        if (h) remember(w, h.id, x.pl.id, { kind: 'slight', act: 'unwelcome_visit', w: 4 });
        return `${first(x.t)} kept you at the door, accepted the parcel for the children, and thanked you in the voice she uses for the priest. By evening her husband will know exactly who called.`;
      }
      bond(c, x, 'sent_word', 6, 0);
      for (const m of men) { const r = rel(w, m.id, x.pl.id); for (const mem of r.mems) if (mem.kind === 'wound' || mem.kind === 'humiliation' || mem.kind === 'slight') mem.w *= 0.85; recompute(r); }
      const owner = men.find((m) => m.secrets.some((q) => !q.knownBy.includes(x.pl.id) && q.kind !== 'informant'));
      const s = owner?.secrets.find((q) => !q.knownBy.includes(x.pl.id) && q.kind !== 'informant');
      if (owner && s && rng.chance(0.5)) {
        s.knownBy.push(x.pl.id);
        return `You sat in ${first(x.t)}'s kitchen for an hour, with the children's biscuits between you. She did not say a word against anyone. She did say, looking at the window, that ${secretWords(w, owner, s.kind, s.about)}. Then she asked if you would stay for coffee.`;
      }
      return `${first(x.t)} gave you coffee, and asked after your mother, and told you what the children were studying. She did not ask why you had come. At the door she said that her husband was softer than people thought, and that he cried at the pictures. She meant it as a kindness. You will never tell him.`;
    },
  }],
});

const recentDead = (x: AX): Person | undefined => [x.t.father, x.t.mother, x.t.spouse, ...x.t.children].map((id) => P(x.w, id)).find((m): m is Person => !!m && m.died !== undefined && x.w.day - m.died < 45);
VERBS.push({
  key: 'wake', group: 'family', hours: 3, label: (x) => `${first(recentDead(x))}'s wake`,
  hint: 'Whatever else is between the families, you go to the funeral. A man who is seen there is not forgotten, and a man who is not seen there is not forgiven.',
  show: (x) => !x.kin && x.t.houseId !== x.pl.houseId && x.a >= 16 && !isInside(x.w, x.t) && !!recentDead(x),
  block: (x) => cooling(x.w, `wake:${x.t.houseId}`) ? 'You have paid your respects to this family already.' : undefined,
  opts: [{
    key: 'respects', label: 'Go and pay your respects', cost: (x) => price(x, 30), stat: 'nerve',
    hint: (x) => `Flowers, a handshake at the door, a quiet word with the widow. ${feudWith(x) ? 'The families are at odds, and everyone in the room will know it. It takes nerve.' : 'It costs nothing but an afternoon, and it is remembered.'}`,
    odds: (x) => clamp(0.72 + (skill(x.pl, 'nerve') - 8) * 0.02 - (feudWith(x) ? 0.3 : 0) - hatred(x.w, x.t.id, x.pl.id) / 200, 0.1, 0.95),
    run: (c, x, good) => {
      const { w } = c;
      cool(w, `wake:${x.t.houseId}`, 120);
      const dead = recentDead(x)!;
      const men = houseMembers(w, x.t.houseId).filter((m) => m.sex === 'm' && age(w, m) >= 16);
      if (!good) {
        remember(w, x.pl.id, x.t.id, { kind: 'humiliation', act: 'turned_away', w: 8, witnesses: 20 });
        return `${first(x.t)}'s people met you on the steps and said that it was a family affair. Nothing was said that could be repeated. You put the flowers down on the step, and you left, and half the street watched you do it.`;
      }
      bond(c, x, 'paid_respects', 10, 0, 'esteem');
      for (const m of men) if (m.id !== x.t.id) remember(w, m.id, x.pl.id, { kind: 'esteem', act: 'paid_respects', w: 4 * x.dim });
      return `You came in your good black ${x.pl.sex === 'f' ? 'dress' : 'suit'}, signed the book, and knelt at the rail. ${first(x.t)} took your hand in both of hers, in front of everybody, and said that ${first(dead)} would have appreciated it. Nobody said a word against it. Everyone saw.`;
    },
  }],
});

// ---------------------------------------------------------------- friends and rivals (ties.ts)
VERBS.push({
  key: 'ties', group: 'kind', hours: 1, label: (x) => (isFriend(x.w, x.pl.id, x.t.id) ? 'Your friend' : isRival(x.w, x.pl.id, x.t.id) ? 'Your rival' : 'Friend or rival'),
  show: (x) => !x.kin && x.t.tier === 'full' && x.t.id !== x.pl.id,
  hint: 'A friend is a thing you ask for and are given, and a man can keep only a few. A rival is a thing you name. Both can be lost.',
  opts: [
    {
      key: 'ask', label: (x) => `Ask ${him(x.t)} to stand with you as a friend`, stat: 'presence',
      show: (x) => !isFriend(x.w, x.pl.id, x.t.id) && !isRival(x.w, x.pl.id, x.t.id),
      hint: 'He has to like you, and trust you, and have been through something with you. If he says yes you will both know what it means.',
      block: (x) => friendBar(x.w, x.pl, x.t) ?? (cooling(x.w, `tie:${x.t.id}`) ? `${He(x.t)} said ${he(x.t)} would think about it. Let ${him(x.t)}.` : undefined),
      odds: (x) => clamp(0.55 + (x.f.affection - 35) / 120 + (x.f.trust - 15) / 150, 0.3, 0.92),
      run: (c, x, good) => {
        if (!good) { cool(c.w, `tie:${x.t.id}`, 12); return `${first(x.t)} said ${he(x.t)} was glad to be asked, and that ${he(x.t)} needed some time. Both of you understood that it was not about time.`; }
        makeFriends(c, x.pl, x.t);
        return `${first(x.t)} did not make a speech. ${He(x.t)} said "yes," and then, because that seemed small, ${he(x.t)} said it again. Everybody who matters will know by the end of the week.`;
      },
    },
    {
      key: 'part', label: (x) => `Let the friendship with ${first(x.t)} lapse`,
      show: (x) => isFriend(x.w, x.pl.id, x.t.id),
      hint: 'It frees a place. It is not forgotten, by him or by anyone who knew.',
      run: (c, x) => { breakFriends(c, x.pl, x.t, 'You said so, in the way such things are said.'); return `You and ${first(x.t)} spoke for a minute in the doorway, and it was over. Neither of you raised your voice. Someone down the hall turned the radio up, to be polite.`; },
    },
    {
      key: 'name', label: (x) => `Make it known that ${first(x.t)} is your rival`,
      show: (x) => !isRival(x.w, x.pl.id, x.t.id) && !isFriend(x.w, x.pl.id, x.t.id) && hatred(x.w, x.pl.id, x.t.id) >= 22,
      hint: 'You will watch each other, and neither of you will work in the other\'s crew. It makes no blood. It is only said.',
      block: (x) => rivalBar(x.w, x.pl, x.t),
      run: (c, x) => { nameRivals(c, x.pl, x.t); return `Nothing was done, and nothing needed to be. You let it be understood, at two tables, that you and ${first(x.t)} are not on the same side of the room.`; },
    },
    {
      key: 'bury', label: (x) => `Put the rivalry with ${first(x.t)} aside`,
      show: (x) => isRival(x.w, x.pl.id, x.t.id),
      hint: 'You lose the watch you keep on him, and he on you.',
      run: (c, x) => { endRivals(c, x.pl, x.t); return `You sent word to ${first(x.t)} that as far as you were concerned it was over. ${He(x.t)} sent word back that ${he(x.t)} would see.`; },
    },
  ],
});
