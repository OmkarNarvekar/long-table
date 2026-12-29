// Where two people sit down. The place is the first thing the player decides, and it decides a good deal: how long there
// is, who can hear, what it costs, and what sort of mood the other one is in before anybody has said a word. A church step
// softens a devout man and ends early; a car with the windows up is private, and a frightened man counts the doors.
import type { Person, Venue, World } from '../types';
import { yearOf, dateOf } from '../calendar';
import { age, has, hatred, houseMembers, isAlive, isJailed, isLawman, kinLabel, P } from '../world';
import { infl } from '../kit';
import { prisonShort } from '../prison';
import { parish } from '../stories/kit';
import { shopsOf } from '../proprietors';
import { rankValue } from '../outfits';
import { isFriend } from '../ties';
import { first, He, he, him, his, theirs } from '../text';
import { luck, registerPlaces, type PlaceDef } from './kit';
import { outfitFor } from './wants';

/** This year's money for a price in 1945 dollars. */
export const sum = (w: World, n: number) => { const v = n * infl(w); return v < 20 ? Math.max(1, Math.round(v)) : Math.round(v / 5) * 5; };
const yr = (w: World) => yearOf(w.day);
const month = (w: World) => dateOf(w.day).m;
const dry = (w: World) => yr(w) < 1934;
const of = <T,>(w: World, x: Person, salt: string, xs: readonly T[]): T => xs[Math.floor(luck(w, x, salt, 45) * xs.length)];
const JEWISH = new Set(['jewish']);
const CHRISTIAN = (p: Person) => !JEWISH.has(p.heritage) && p.heritage !== 'chinese' && !has(p, 'godless');

const TABLES: Record<string, string[]> = {
  italian: ["Vitale's on Pell Row", 'the Grotto Azzurra', "Dinallo's", "Sorrento's", 'Café Fortuna'],
  irish: ["Murtagh's Chophouse", "Keane's Steak House", 'the Harp and Crown', 'the Hibernian grill room'],
  jewish: ["Kessler's Delicatessen", 'the Royal Dairy', "Golden's Roumanian", "Shapiro's on Ludlow Way"],
  black: ["Wells' Supper Club", 'the Tip Top Grill', "Mrs. Odom's kitchen"],
  chinese: ['the Golden Lotus on Doyers Bend', 'the Peking Pavilion'],
  default: ['the Lantern Room', "Delmonte's", 'the Copper Kettle', 'the oyster bar at the Grand Terminal'],
};
export const restaurant = (w: World, me: Person, x: Person) => of(w, x, 'table', TABLES[me.heritage] ?? TABLES.default);
const DISH: Record<string, string[]> = {
  italian: ['a dish of peppers and eggs', 'the end of a pot of gravy, with bread', 'pastina, because it was that sort of day', 'veal, cut thin, and a lemon'],
  irish: ['a ham, and the good knife', 'a stew that had been on since morning', 'brown bread and a plate of butter'],
  jewish: ['a brisket, cold, with horseradish', 'soup with one enormous dumpling in it', 'a herring on the good china'],
  black: ['smothered chops and a pan of cornbread', 'a pound cake with a towel over it', 'red beans, and rice under them'],
  chinese: ['a whole fish, with its eyes', 'six small dishes and a big pot of tea'],
  puertorican: ['rice, pigeon peas and a plate of pork', 'strong coffee and a flat loaf'],
  russian: ['black bread, salt fish and a glass each', 'beet soup with an egg in it'],
  default: ['cold chicken and a jar of pickles', 'a pie with one slice out of it'],
};
const dish = (w: World, me: Person, x: Person) => of(w, x, 'dish', DISH[me.heritage] ?? DISH.default);

/** Would he come if the player simply asked him along? A man does not whistle for his boss. */
function wouldCome(w: World, me: Person, x: Person): boolean {
  if (x.houseId === me.houseId || isFriend(w, me.id, x.id) || kinLabel(w, me, x)) return true;
  const f = w.idx?.rm.get(x.id)?.get(me.id)?.f;
  if (hatred(w, x.id, me.id) >= 24) return false;
  if ((f?.affection ?? 0) >= 18 || (f?.fear ?? 0) >= 35) return true;
  return rankValue(x.rank) - rankValue(me.rank) <= 1 && !atOdds(w, me, x);
}
/** Their outfits are at war, or have been looking at each other across the street. */
export function atOdds(w: World, me: Person, x: Person): boolean {
  if (me.outfitId === null || x.outfitId === null || me.outfitId === x.outfitId) return false;
  return w.wars.some((v) => !v.ended && ((v.a === me.outfitId && v.b === x.outfitId) || (v.b === me.outfitId && v.a === x.outfitId)));
}
/** Which prison somebody is in, as the street says it. */
const jail = (p: Person) => (p.inside ? prisonShort(p.inside.prison) : 'the county jail');
const loose = (w: World, me: Person, x: Person) => !isJailed(w, me) && !isJailed(w, x);
const over = (me: Person, x: Person) => me.outfitId !== null && me.outfitId === x.outfitId && rankValue(me.rank) > rankValue(x.rank) && me.rank !== 'associate';
const under = (me: Person, x: Person) => me.outfitId !== null && me.outfitId === x.outfitId && rankValue(x.rank) - rankValue(me.rank) >= 2;

const venueNear = (w: World, p: Person, kinds: Venue['kind'][], outfit?: number | null): Venue | undefined => {
  const open = (v: Venue) => kinds.includes(v.kind) && (v.closedUntil ?? 0) <= w.day;
  const pool = w.venues.filter((v) => open(v) && (outfit === undefined || v.owner === outfit));
  return pool.find((v) => v.hood === p.hood) ?? pool.sort((a, b) => a.id - b.id)[0];
};
const club = (w: World, me: Person) => (me.outfitId === null ? undefined : venueNear(w, me, ['social_club'], me.outfitId));
const cafe = (w: World, me: Person) => venueNear(w, me, ['bakery', 'candy_store']);
const barOf = (w: World, me: Person) => venueNear(w, me, ['bar']);
const water = (w: World, me: Person) => !!w.hoods[me.hood]?.docks;
/** Whoever would be in the player's kitchen. */
const cook = (w: World, me: Person): Person | undefined => {
  const wife = P(w, me.spouse), ma = P(w, me.mother);
  return isAlive(wife) && !isJailed(w, wife) ? wife : isAlive(ma) ? ma : houseMembers(w, me.houseId).find((q) => q.id !== me.id && q.sex === 'f' && age(w, q) >= 16);
};
const cookWord = (w: World, me: Person) => { const k = cook(w, me); return !k ? undefined : k.id === me.spouse ? first(k) : k.id === me.mother ? 'Your mother' : first(k); };
const isNight = (x: Person) => !has(x, 'familyman');

const LIST: PlaceDef[] = [
  {
    key: 'kitchen', hours: 2, turns: 6, private: true, guard: -12, temper: -4,
    label: (_w, me, x) => (x.houseId === me.houseId ? 'The kitchen table' : `Have ${him(x)} round to your kitchen`),
    hint: (_w, me, x) => (x.houseId === me.houseId ? 'Nobody else up. The door shut.' : 'Your own house. It says something that you ask.'),
    at: () => 'your kitchen',
    fits: (w, me, x) => loose(w, me, x) && !isLawman(w, x) && (x.houseId === me.houseId || isFriend(w, me.id, x.id) || (wouldCome(w, me, x) && !under(me, x) && (w.idx?.rm.get(x.id)?.get(me.id)?.f.affection ?? 0) >= 12)),
    taste: (_w, x) => (has(x, 'familyman') ? 1 : 0) + (has(x, 'oldschool') ? 1 : 0) - (has(x, 'lonewolf') ? 1 : 0),
    scene: (c, me, x) => {
      const w = c.w, k = cookWord(w, me), d = dish(w, me, x);
      if (x.houseId === me.houseId) return c.rng.pick([
        `The kitchen, after the others had gone up. The tap has dripped since ${Math.max(yr(w) - 7, 1919)}. ${first(x)} sat where ${he(x)} always sits.`,
        `You found ${first(x)} in the kitchen with the light on and nothing in front of ${x.sex === 'm' ? 'him' : 'her'}. You put the kettle on for something to do.`,
      ]);
      return k ? c.rng.pick([`${k} put out ${d} and shut the door after her. You could hear her not listening.`, `Your kitchen. ${k} had put out ${d}, and had put away anything with a chip in it.`])
        : `Your kitchen. You had bought ${d} and forgotten to buy anything to eat it with, so you shared the fork.`;
    },
    room: (w, me) => [
      `Upstairs somebody ran a bath, and the pipes had their say.`, `A neighbour's wireless was going, through the wall: a dance band, and then a man with the price of eggs.`,
      ...(cook(w, me) ? [`The door opened four inches. A plate came through it, and the door closed.`] : []), `The clock over the stove struck six. It was ten past eight.`,
    ],
  },
  {
    key: 'club', hours: 1, turns: 4, guard: 0,
    label: (w, me) => `The back of ${club(w, me)?.name ?? 'the club'}`,
    hint: () => 'Quick, and free. The whole table sees who you sit with.',
    at: (w, me) => club(w, me)?.name ?? 'the club',
    fits: (w, me, x) => loose(w, me, x) && me.outfitId !== null && x.outfitId === me.outfitId && !!club(w, me) && !under(me, x),
    taste: (_w, x) => (has(x, 'oldschool') ? 1 : 0) - (has(x, 'paranoid') ? 1 : 0),
    scene: (c, me, x) => c.rng.pick([
      `${club(c.w, me)?.name ?? 'The club'}, the table by the coffee machine. The pinochle game stopped to see who it was, and went on.`,
      `The back room of ${club(c.w, me)?.name ?? 'the club'}. Somebody had left half a sandwich and a scratch sheet. ${first(x)} read the sheet and ate the sandwich.`,
      `${club(c.w, me)?.name ?? 'The club'} at the dead end of the afternoon: two old men asleep, one of them holding cards.`,
    ]).replace(/^the /, 'The '),
    room: () => ['One of the old men woke up, said "Clubs," and went back to sleep.', 'A boy came in with six coffees for four people, and stood there doing the arithmetic.', 'Somebody put a coin in the box and it played the only song it has.', 'The telephone rang. Nobody looked at it. It stopped.'],
  },
  {
    key: 'coffee', hours: 1, turns: 4, guard: -2,
    label: (w, me) => `Coffee at ${cafe(w, me)?.name ?? 'the counter on the corner'}`,
    hint: () => 'An hour, in daylight, where anybody can see there is nothing in it.',
    at: (w, me) => { const v = cafe(w, me); return v ? `${v.name}, ${v.street}` : 'the counter on the corner'; },
    fits: (w, me, x) => loose(w, me, x) && wouldCome(w, me, x) && !under(me, x) && x.houseId !== me.houseId,
    taste: (_w, x) => (has(x, 'humble') ? 1 : 0) - (has(x, 'proud') || has(x, 'spendthrift') ? 1 : 0) + (has(x, 'greedy') ? 1 : 0),
    scene: (c, me, x) => {
      const v = cafe(c.w, me), k = v ? P(c.w, v.proprietor) : undefined;
      return c.rng.pick([
        `${v?.name ?? 'The counter on the corner'}, the two stools at the end. ${k && isAlive(k) ? `${first(k)} wiped the counter in front of you, which was clean, and went to count the spoons.` : 'The boy wiped the counter in front of you, which was clean.'}`,
        `The window table at ${v?.name ?? 'the corner place'}. ${first(x)} put three sugars in and did not stir it.`,
      ]).replace(/^the /, 'The ');
    },
    room: (w) => ['A woman came in for a quarter pound of something and took it as slowly as a quarter pound can be taken.', 'A patrolman looked in at the window, at the cakes, and then at the two of you, and then at the cakes.', ...(month(w) >= 10 || month(w) <= 1 ? ['The door let the cold in, and a priest, and then it let the priest out again.'] : ['A fly had got into the case with the cannoli, and the whole counter was following it.'])],
  },
  {
    key: 'dinner', hours: 3, turns: 7, guard: -8, temper: -6, cost: (w) => sum(w, 14),
    label: (w, me, x) => `Dinner at ${restaurant(w, me, x)}`,
    hint: () => 'A whole evening, and you are paying. There is time to get round to it.',
    at: (w, me, x) => `${restaurant(w, me, x)}, the back booth`,
    fits: (w, me, x) => loose(w, me, x) && wouldCome(w, me, x) && !under(me, x) && x.houseId !== me.houseId,
    taste: (_w, x) => (has(x, 'proud') ? 1 : 0) + (has(x, 'greedy') ? 1 : 0) + (has(x, 'spendthrift') ? 1 : 0) - (has(x, 'lonewolf') ? 1 : 0),
    scene: (c, me, x) => {
      const r = restaurant(c.w, me, x);
      return c.rng.pick([
        `The back booth at ${r}. The waiter knew what ${first(x)} drinks, which told you how often ${he(x)} comes, and with other people.`,
        `${r}. ${first(x)} had the seat against the wall already, and a heel of bread, and ${his(x)} napkin tucked in ${x.sex === 'm' ? 'like a man starting a job' : 'and an eye on the door'}.`,
        `You had the veal. ${first(x)} had the fish, sent it back, and had it again.`,
      ]).replace(/^the /, 'The ');
    },
    room: () => ['The waiter took the plates away one at a time, so as to hear a sentence each trip.', 'At the next table a man was proposing. It took him three goes and a glass of water.', 'The lights dipped and came back. Everybody looked at the door first and the bulbs after.', 'The owner came over with something in small glasses, on the house, and stood there until it had been praised.'],
  },
  {
    key: 'bar', hours: 2, turns: 5, guard: -14, temper: 6, cost: (w) => sum(w, 5),
    label: (w, me) => (dry(w) ? 'Drinks, behind a door with a slot in it' : `Drinks at ${barOf(w, me)?.name ?? 'the bar on the corner'}`),
    hint: () => 'It loosens the tongue. It loosens the temper too.',
    at: (w, me) => (dry(w) ? 'a cellar with a slot in the door' : barOf(w, me)?.name ?? 'the bar on the corner'),
    fits: (w, me, x) => loose(w, me, x) && wouldCome(w, me, x) && !under(me, x) && age(w, x) >= 17 && isNight(x) && !isLawman(w, x),
    taste: (_w, x) => (has(x, 'drinker') ? 2 : 0) + (has(x, 'hotblooded') ? 1 : 0) - (has(x, 'devout') ? 2 : 0) - (has(x, 'familyman') ? 1 : 0),
    scene: (c, me, x) => (dry(c.w) ? c.rng.pick([
      `Down six steps, a slot, an eye in it, and then a warm room full of people breaking the law with their coats on. ${first(x)} ordered for both of you.`,
      `They served it in teacups. ${first(x)} held ${his(x)} by the handle, with a finger out, and took it down in one.`,
    ]) : c.rng.pick([
      `${barOf(c.w, me)?.name ?? 'The bar'}, two stools round the corner of the bar where the light is no good.`,
      `${first(x)} had a head start on you. There were two rings on the wood already, and a third under the glass.`,
    ])).replace(/^the /, 'The '),
    room: (w) => ['Two men at the other end began to argue about a horse that has been dead for ten years.', 'A girl came round with cigarettes and was told no, and then was told a long story.', ...(yr(w) >= 1950 ? ['There was a ball game on over the bar with the sound off, and every head in the place went up at once and came down again.'] : ['Somebody at the piano knew half of a song, and played it, and then played it again.']), 'A glass went, over by the till. The whole room cheered it.'],
  },
  {
    key: 'walk', hours: 1, turns: 4, private: true, guard: -4,
    label: (w, me) => (water(w, me) ? 'A walk along the piers' : 'A walk round the block, twice'),
    hint: () => 'Nobody can hear, and nobody can say who said what. Not to everybody\'s liking.',
    at: (w, me) => (water(w, me) ? 'the piers' : w.hoods[me.hood]?.name ?? 'the street'),
    fits: (w, me, x) => loose(w, me, x) && wouldCome(w, me, x) && !under(me, x) && age(w, x) < 74,
    taste: (_w, x) => (has(x, 'paranoid') ? 2 : 0) + (has(x, 'lonewolf') ? 1 : 0) + (has(x, 'veteran') ? 1 : 0),
    scene: (c, me, x) => (water(c.w, me) ? c.rng.pick([
      `You walked out past the last shed, where the gulls are. ${first(x)} kept to the side away from the water.`,
      `The piers, in a wind. You both had to hold your hats, which left each of you one hand, and each of you noticed.`,
    ]) : c.rng.pick([
      `You went round the block the slow way. ${first(x)} knew every stoop, and was greeted from most of them.`,
      `It was too cold to stand and too early to go in, so you walked. ${first(x)} walks fast. You talked to ${his(x)} shoulder.`,
    ])),
    room: (w, me) => (water(w, me) ? ['A tug went by and gave you its opinion.', 'Somebody had written a girl\'s name on a bollard, and somebody else had corrected the spelling.', 'A watchman put his lamp on you, saw who it was, and put it on something else.']
      : ['A kid on a bicycle went by for the third time. Kids do that.', 'A window went up over your heads, and a rug came out of it.', 'You stopped to let a coal cart by, and neither of you said anything until it had gone.'].filter((s) => yr(w) < 1950 || !s.includes('coal cart'))),
  },
  {
    key: 'mass', hours: 1, turns: 3, guard: -6, temper: -18,
    label: (w, me) => `The steps after Mass, at ${parish(w, me)}`,
    hint: () => 'Nobody shouts on a church step. It does not last long, either.',
    at: (w, me) => `the steps of ${parish(w, me)}`,
    fits: (w, me, x) => loose(w, me, x) && CHRISTIAN(me) && CHRISTIAN(x) && !isLawman(w, x),
    taste: (_w, x) => (has(x, 'devout') ? 2 : 0) + (has(x, 'oldschool') ? 1 : 0),
    scene: (c, me, x) => c.rng.pick([
      `The steps of ${parish(c.w, me)}, after the ten o'clock. ${first(x)} was still holding the hymn sheet, folded small.`,
      `They came out blinking, and stood about in good hats. ${first(x)} had a word with the priest first, and then with you.`,
    ]),
    room: () => ['An old woman in black stopped in front of you, looked from one to the other, and crossed herself, in case.', 'The bells started. You both stood and waited them out.', 'The priest went by and asked after your mother. He asked it kindly, and he waited for an answer.'],
  },
  {
    key: 'cards', hours: 3, turns: 5, guard: -10, temper: 2, cost: (w) => sum(w, 12),
    label: () => 'A few hands of cards',
    hint: () => 'It gives the hands something to do. It costs what it costs.',
    at: () => 'a table with a green cloth',
    fits: (w, me, x) => loose(w, me, x) && wouldCome(w, me, x) && !under(me, x) && age(w, x) >= 17 && (has(x, 'gambler') || has(x, 'greedy') || has(x, 'collegeman') || has(x, 'sharp') || has(me, 'gambler')) && !isLawman(w, x),
    taste: (_w, x) => (has(x, 'gambler') ? 2 : 0) + (has(x, 'sharp') ? 1 : 0) - (has(x, 'devout') ? 1 : 0),
    scene: (c, _me, x) => c.rng.pick([
      `Two-handed, on a green cloth with a burn in it. ${first(x)} shuffles like somebody who learned it before ${he(x)} learned to read.`,
      `${first(x)} dealt. ${Math.floor(luck(c.w, x, 'hand', 9) * 2) ? 'You had nothing.' : 'You had two kings and kept your face still.'} It was a good way to start.`,
    ]),
    room: (_w, _me, x) => ['You drew to a flush and got a red one.', `${He(x)} laid down three queens and apologised to each of them.`, 'Somebody came to the door, looked at the size of the pot, and went to find a better game.'],
  },
  {
    key: 'track', hours: 3, turns: 5, guard: -10, temper: 0, cost: (w) => sum(w, 12),
    label: () => 'An afternoon at the track',
    hint: () => 'Eight races, and ten minutes between each for talking.',
    at: () => 'the rail, by the finishing post',
    fits: (w, me, x) => loose(w, me, x) && wouldCome(w, me, x) && !under(me, x) && age(w, x) >= 17 && (has(x, 'gambler') || has(x, 'spendthrift') || has(x, 'drinker') || has(me, 'gambler')),
    taste: (_w, x) => (has(x, 'gambler') ? 2 : 0) + (has(x, 'spendthrift') ? 1 : 0) - (has(x, 'devout') ? 1 : 0),
    scene: (c, _me, x) => c.rng.pick([
      `The rail, in the sun. ${first(x)} had a pencil behind one ear and a theory about the third race.`,
      `You found ${first(x)} by the paddock, talking to a horse. It was a private conversation, and you waited.`,
    ]),
    room: () => ['They were off. For two minutes there was no talking to anybody.', 'Yours came in fourth. It was cheered on by a man who had it to lose.', 'It was a photograph. Eleven thousand people stood and looked at a board.'],
  },
  {
    key: 'fights', hours: 3, turns: 4, private: true, guard: -8, temper: 8, cost: (w) => sum(w, 9),
    label: () => 'Ringside at the fights',
    hint: () => 'Loud enough that nobody hears a word. It gets the blood up.',
    at: () => 'the third row',
    fits: (w, me, x) => loose(w, me, x) && wouldCome(w, me, x) && !under(me, x) && age(w, x) >= 17 && (has(x, 'veteran') || has(x, 'hotblooded') || has(x, 'cruel') || has(x, 'raisedinside') || has(x, 'gambler')) && !isLawman(w, x),
    taste: (_w, x) => (has(x, 'veteran') ? 1 : 0) + (has(x, 'hotblooded') ? 1 : 0) + (has(x, 'cruel') ? 1 : 0) - (has(x, 'merciful') ? 2 : 0),
    scene: (c, _me, x) => c.rng.pick([
      `Third row. In the second preliminary a boy from the Rookery lost a tooth, and it landed on ${first(x)}'s programme.`,
      `You talked with your mouths close to each other's ears, like people in church. Up in the lights a heavy man was hitting a slower one.`,
    ]),
    room: () => ['The bell went. Everybody stood up but you two.', 'A left hook, and then the whole house breathing in.', 'The referee was counting. The man on the floor was counting too, a little behind.'],
  },
  {
    key: 'cabaret', hours: 4, turns: 6, guard: -18, temper: 0, cost: (w) => sum(w, 34),
    label: (w) => (yr(w) < 1934 ? "A night at a speakeasy with a floor show" : yr(w) < 1960 ? 'A night at the Club Ondine' : yr(w) < 1980 ? 'A night at the Velvet Room' : 'A night at a club uptown'),
    hint: () => 'It will cost you, and it will be late. People say things at two in the morning.',
    at: (w) => (yr(w) < 1934 ? 'behind a florist\'s' : yr(w) < 1960 ? 'the Club Ondine' : yr(w) < 1980 ? 'the Velvet Room' : 'a club uptown'),
    fits: (w, me, x) => loose(w, me, x) && wouldCome(w, me, x) && !under(me, x) && x.houseId !== me.houseId && age(w, x) >= 19 && age(w, x) < 66 && (has(x, 'philanderer') || has(x, 'spendthrift') || has(x, 'handsome') || has(x, 'proud') || age(w, x) < 32) && !has(x, 'devout') && !isLawman(w, x),
    taste: (_w, x) => (has(x, 'philanderer') ? 2 : 0) + (has(x, 'spendthrift') ? 1 : 0) + (has(x, 'handsome') ? 1 : 0) - (has(x, 'familyman') ? 2 : 0),
    scene: (c, _me, x) => c.rng.pick([
      `A table by the stage, champagne nobody had ordered, and a girl on a swing. ${first(x)} waved to the drummer, and the drummer waved back.`,
      `You could not hear the first ten minutes. After that the band went for a smoke, and ${first(x)} leaned in.`,
    ]),
    room: () => ['A girl in feathers sat down, was introduced, and got up again when nobody bought anything.', 'The comic picked on the bald man at the next table. The bald man laughed, and wrote something down.', 'The second show began. It was the first show, with fewer clothes.'],
  },
  {
    key: 'sunday', hours: 4, turns: 7, guard: -18, temper: -14, cost: (w) => sum(w, 7),
    label: () => 'Sunday at your table',
    hint: () => 'The family round it, and children under it. Nobody can be hard on anybody.',
    at: () => 'your own table, on a Sunday',
    fits: (w, me, x) => loose(w, me, x) && x.houseId !== me.houseId && !isLawman(w, x) && houseMembers(w, me.houseId).length >= 2 && !under(me, x) && (isFriend(w, me.id, x.id) || (w.idx?.rm.get(x.id)?.get(me.id)?.f.affection ?? 0) >= 22 || !!kinLabel(w, me, x)),
    taste: (_w, x) => (has(x, 'familyman') ? 2 : 0) + (has(x, 'oldschool') ? 1 : 0) + (has(x, 'orphan') ? 1 : 0) - (has(x, 'lonewolf') ? 1 : 0),
    scene: (c, me, x) => {
      const k = cookWord(c.w, me);
      return c.rng.pick([
        `${first(x)} came with a box of pastry on a string, and was relieved of it, and ${his(x)} coat, and ${his(x)} opinions about the weather.`,
        `Eleven at a table for eight. ${k ? `${k} put ${first(x)} next to you, and then put a dish between you, so that you would have to talk round it.` : `You had cooked. ${first(x)} was kind about it.`}`,
      ]);
    },
    room: (_w, _me, x) => [`A child came up from under the table with one of ${his(x)} shoes.`, 'Somebody asked somebody when they were going to get married. The whole table stopped to hear.', 'There was an argument about garlic. It had been going since before you were born.'],
  },
  {
    key: 'office', hours: 1, turns: 4, private: true, guard: 8,
    label: (_w, _me, x) => `Send for ${x.sex === 'm' ? 'him' : 'her'}`,
    hint: (_w, _me, x) => `${He(x)} comes to you, and stands until ${he(x)} is told to sit. Quick, and it reminds ${him(x)}.`,
    at: () => 'your own back room',
    fits: (w, me, x) => loose(w, me, x) && over(me, x),
    taste: (_w, x) => -(has(x, 'proud') ? 1 : 0) + (has(x, 'oldschool') ? 1 : 0),
    scene: (c, _me, x) => c.rng.pick([
      `${first(x)} was shown in. ${x.sex === 'm' ? 'He' : 'She'} looked at the chair and waited to be told about it.`,
      `You let ${first(x)} wait nine minutes. It is the usual number.`,
      `${first(x)} came up the back stairs, with ${his(x)} hat already in ${his(x)} hand.`,
    ]),
    room: () => ['Somebody knocked, was told not now, and could be heard standing there.', 'The radiator started to knock. It has never been sent for either.', 'You signed something. It was a laundry ticket, but it looked well.'],
  },
  {
    key: 'wait', hours: 2, turns: 4, private: true, guard: 0,
    label: (_w, _me, x) => `Ask for a little of ${his(x)} time`,
    hint: (_w, _me, x) => `You wait your turn with the others. ${x.sex === 'm' ? 'He' : 'She'} sees people when ${he(x)} sees them.`,
    at: (w, _me, x) => (outfitFor(w, x) ? 'the room upstairs' : `${first(x)}'s office`),
    fits: (w, me, x) => loose(w, me, x) && under(me, x) && x.houseId !== me.houseId,
    taste: () => 0,
    scene: (c, _me, x) => c.rng.pick([
      `You sat on a bench with a baker, a widow and a man holding a hen. After an hour you were waved up. ${first(x)} was eating an orange.`,
      `The room upstairs. ${first(x)} went on reading for the length of a page, and then turned it, and read that one.`,
      `Two men looked you over at the foot of the stairs and one of them walked up behind you. ${first(x)} was at the window, with ${his(x)} back to it.`,
    ]),
    room: (_w, _me, x) => ['A man put his head in, saw you, and took it out again.', `${He(x)} took a telephone call. ${He(x)} said yes four times and no once, and hung up.`, 'Down in the street somebody was calling a price for melons.'],
  },
  {
    key: 'drive', hours: 2, turns: 5, private: true, guard: -2,
    label: () => 'A drive, out past the last houses',
    hint: (_w, _me, x) => `Windows up. The best place there is to talk, unless ${he(x)} is afraid of you.`,
    at: () => 'your car, with the windows up',
    fits: (w, me, x) => loose(w, me, x) && wouldCome(w, me, x) && !under(me, x) && x.houseId !== me.houseId && (yr(w) >= 1946 || !!w.player.spend?.car || rankValue(me.rank) >= 2) && age(w, x) >= 17 && x.sex === me.sex && !isLawman(w, x),
    taste: (_w, x) => (has(x, 'paranoid') ? 1 : 0) + (has(x, 'lonewolf') ? 1 : 0) - (has(x, 'familyman') ? 1 : 0),
    scene: (c, _me, x) => c.rng.pick([
      `You drove out until the lamps stopped. ${first(x)} asked where you were going. You said nowhere. ${x.sex === 'm' ? 'He' : 'She'} thought about that for a mile.`,
      `${first(x)} got in the front, looked in the back, and settled down.`,
    ]),
    room: () => ['A set of lights sat behind you for a mile and then turned off for the ferry.', 'You stopped at the crossing for a freight, sixty cars long, and counted them, both of you, without saying so.', 'It came on to rain. The one wiper did what it could.'],
  },
  {
    key: 'counter', hours: 1, turns: 4, guard: -4,
    label: (w, _me, x) => { const v = shopsOf(w, x.id)[0]; return v ? `Across the counter at ${v.name}` : `On ${his(x)} own step`; },
    hint: (w, _me, x) => (shopsOf(w, x.id)[0] ? `On ${his(x)} own ground, in an apron, with the shop to see to.` : `On ${his(x)} own ground, with the street looking on.`),
    at: (w, _me, x) => { const v = shopsOf(w, x.id)[0]; return v ? `${v.name}, ${v.street}` : 'the front step'; },
    fits: (w, me, x) => loose(w, me, x) && x.outfitId === null && x.houseId !== me.houseId && !isLawman(w, x),
    taste: () => 1,
    scene: (c, _me, x) => {
      const v = shopsOf(c.w, x.id)[0];
      return v ? `${first(x)} turned the sign on the door round to CLOSED, and then went on serving, from habit, with nobody there.`
        : c.rng.pick([`${first(x)} moved a bucket so that you could sit down.`, `You sat on the step. ${first(x)} stood, and went on with the sweeping, and swept the same yard of pavement for as long as you were there.`]);
    },
    room: () => ['A child came for its mother\'s order, and had it, and stayed to look at you.', 'Across the street four curtains moved, one after the other, like a thing being passed along.', 'Somebody\'s cat came and sat between the two of you, as if to hear both sides.'].map((s) => s.replace(', as if to hear both sides', ' and looked at whoever was talking')),
  },
  {
    key: 'neutral', hours: 2, turns: 4, private: true, guard: 12, temper: 4,
    label: () => 'Somewhere neither of you is known',
    hint: (_w, _me, x) => `Word is sent, and a place is agreed. Two men wait outside, one of yours and one of ${theirs(x)}.`,
    at: () => 'a lunch counter by the ferry',
    fits: (w, me, x) => loose(w, me, x) && x.houseId !== me.houseId && !wouldCome(w, me, x) && !under(me, x) && !(isLawman(w, x) && x.outfitId === null),
    block: (w, me, x) => (hatred(w, x.id, me.id) >= 70 ? `${first(x)} would not sit in a room with you.` : undefined),
    taste: () => 0,
    scene: (c, me, x) => (atOdds(c.w, me, x) ? `A lunch counter by the ferry that neither outfit has ever had any use for. ${first(x)}'s man stood on one side of the door and yours on the other, and they shared a match.`
      : c.rng.pick([`A lunch counter by the ferry. You had both come early, to be first, and met on the pavement.`, `${first(x)} picked the stool. You picked the one that could see the door. It was the same as an argument, and it was over quickly.`])),
    room: () => ['The ferry blew for the crossing. The two men at the door both put a hand in a pocket, and took it out again.', 'The girl asked if you were together. You both said no.', 'The counterman turned the wireless up. He had a good idea of when to do it.'],
  },
  {
    key: 'visit', hours: 3, turns: 4, guard: 4,
    label: () => 'Go up on visiting day',
    hint: () => 'A long ride each way, a table, and a guard who reads lips. It counts for more than you would think.',
    at: (_w, _me, x) => `the visiting room at ${jail(x)}`,
    fits: (w, me, x) => isJailed(w, x) && !isJailed(w, me),
    taste: () => 2,
    scene: (c, _me, x) => c.rng.pick([
      `A bus, a gate, a book to sign, and a table bolted to the floor. ${first(x)} came in walking slower than ${he(x)} used to.`,
      `They had cut ${his(x)} hair. ${first(x)} kept putting a hand up to where it had been.`,
    ]),
    room: () => ['The guard walked round the table once, the long way.', 'At the next table a woman was holding a baby up to be looked at.', 'A bell went somewhere, and a hundred men stopped talking and started again.'],
  },
  {
    key: 'yard', hours: 1, turns: 4, private: true, guard: 0,
    label: () => 'Walk the yard together',
    hint: () => 'Round and round, with the towers looking. Everybody sees it. Nobody hears.',
    at: (_w, _me, x) => `the yard at ${jail(x)}`,
    fits: (w, me, x) => isJailed(w, x) && isJailed(w, me) && x.inside?.prison === me.inside?.prison,
    taste: (_w, x) => (has(x, 'raisedinside') || has(x, 'hardened') ? 1 : 0),
    scene: (c, _me, x) => c.rng.pick([`You fell in beside ${first(x)} at the handball wall, and did the first two laps without a word, which is manners in there.`, `Eleven laps to the hour. ${first(x)} has it down to a science.`]),
    room: () => ['Somebody in the tower shifted his rifle to the other arm, and the whole yard walked a shade slower.', 'A ball came over. You both let it go by.', 'Two men who had been behind you dropped back. Then two others came up.'],
  },
  {
    key: 'called', hours: 1, turns: 4, guard: 0,
    label: (_w, _me, x) => `Send word for ${x.sex === 'm' ? 'him' : 'her'} to come up on visiting day`,
    hint: () => 'It is a long ride, and some people make it.',
    at: (_w, me) => `the visiting room at ${jail(me)}`,
    fits: (w, me, x) => isJailed(w, me) && !isJailed(w, x) && !isLawman(w, x) && (x.houseId === me.houseId || isFriend(w, me.id, x.id) || x.outfitId === me.outfitId && (w.idx?.rm.get(x.id)?.get(me.id)?.f.affection ?? 0) >= 10),
    taste: () => 0,
    scene: (c, _me, x) => c.rng.pick([
      `${first(x)} had come up on the early bus, in good shoes, and was looking at the table and not touching it.`,
      `They let ${first(x)} in with a parcel, and took the parcel to bits in front of you both.`,
    ]),
    room: () => ['The guard looked at the clock for you.', 'Somebody\'s child ran the length of the room and was brought back by a man in uniform, by the hand.', 'You could smell the outside on the coat.'],
  },
];
registerPlaces(LIST);
