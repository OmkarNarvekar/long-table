// What comes up at a place that is in hand: the small matters that land on whoever is running it, and the day it has been good for so long
// that people have started calling it something. The monthly code that picks the matter is in houseletters.ts.
import { NAMES, type NameKind } from '../../data/houses';
import { giveName, payFrom } from '../../house';
import { cond, era, lim, minder, place, reg, short } from '../../houseletters';
import { addHeat, moveSentiment } from '../../street';
import { dollars, Later, ReasonPart } from '../../directors/parts';
import { skill, type Ctx } from '../../world';
import type { Venue } from '../../types';
import type { Answer, Outcome } from '../card';
import { EVENT } from '../formula';
import type { Does } from '../results';
import { addWords, type Say } from '../say';
import type { Stage, When } from '../stage';
import { CrewCard, not, note, spot } from './kit';

const at = (s: Stage): Venue | undefined => place(s.c, s.x);
const v = (s: Stage) => at(s)!;
/** {crewera.90} is that much of 1945 in this year's money, to the nearest ten; {crewtier.130} is that for each floor the place has. */
const sum = (s: Stage, n: number) => era(s.c, n);
const tier = (s: Stage, n: number) => era(s.c, n * v(s).tier);
addWords({
  crewwed: (s) => (s.w.people[s.you.spouse!]?.sex === 'm' ? 'husband' : 'wife'),
  crewera: (s, form) => dollars(sum(s, Number(form))),
  crewtier: (s, form) => dollars(tier(s, Number(form))),
});

// ---------------------------------------------------------------- what an answer does to the place

const till = (n: (s: Stage) => number): Does => (s) => { v(s).book!.till += n(s); };
const pays = (n: (s: Stage) => number, line: (name: string) => string): Does => (s) => { payFrom(s.c, v(s), n(s), line(v(s).name)); };
const custom = (n: number): Does => (s) => reg(v(s), n);
const repair = (n: number): Does => (s) => cond(v(s), n);
const heat = (n: number): Does => (s) => { v(s).heat = lim(v(s).heat + n); };
const cool = (by: number): Does => (s) => { v(s).heat *= by; };
const feel = (respect: number, fear: number): Does => (s) => { const q = v(s); if (q.owner !== undefined) moveSentiment(s.w, q.hood, q.owner, respect, fear); };
/** It goes by a skill: this often, and otherwise the other. */
const by = (base: number, per: number, what: 'nerve' | 'presence' | 'acumen', well: Outcome, ill: Outcome): Outcome[] => [{ ...well, odds: (s) => base + skill(s.you, what) * per }, ill];

// ---------------------------------------------------------------- the matters

interface Matter { title: string; auto: string; text: string; answers: Record<string, Answer>; /** What an answer costs, out of the till first. It is closed when neither can bear it. */ costs?: Record<string, (s: Stage) => number> }

const MATTERS: Record<string, Matter> = {
  ceiling: {
    title: 'The ceiling', auto: 'patch',
    text: `About a third of the ceiling at {venue} is on the floor. It came down at ten past four, with nobody under it except a coat. [minder? {minder} says it's the pipe.] The plumber says it's the plaster, and the plasterer says it's the plumber.`,
    costs: { mend: (s) => tier(s, 130) },
    answers: {
      mend: { say: 'Do it properly ({crewtier.130})', hint: 'Condition up 10. The till pays first.', does: [pays((s) => tier(s, 130), (n) => `a ceiling at ${n}`), repair(10)], ends: 'Four men and a week of dust. It\'s a better ceiling than the one in your own house[somebody at home? , and your {crewwed} has been told about it].' },
      patch: { say: 'Nail a board over it', hint: 'Condition down 8.', does: [repair(-8)], ends: 'The board is up. Somebody has hung a picture of a horse on it.' },
      up: {
        say: 'Send the bill to the landlord', hint: 'It goes by your nerve. He pays and condition goes up 6, or he goes to the precinct about you.',
        goes: by(0.3, 0.035, 'nerve', { does: [repair(6)], ends: 'The landlord read the bill twice, looked at who had brought it, and paid. He sent a ham as well.' }, { does: [repair(-4), (s) => addHeat(s.w, v(s).hood, 4)], ends: 'The landlord went round to the precinct with the bill in an envelope. They kept the bill.' }),
      },
    },
  },
  sharp: {
    title: 'A man who keeps winning', auto: 'out',
    text: `There's a man at {venue} in a brown suit who has won eleven nights out of twelve. He tips the kid who brings the coffee. The regulars have noticed, and two of them have stopped sitting down when he does.`,
    answers: {
      out: { say: 'Walk him to the corner', hint: 'Regulars up 6. A little heat on the place.', does: [custom(6), heat(4)], ends: 'He went quietly as far as the door. The two regulars held it open for him, and one of them kept his hat.' },
      house: { say: 'Let him play for the house', hint: 'Trade is up for two months. Regulars down 10, once they work it out.', does: [(s) => { const q = v(s); q.boostUntil = Math.max(q.boostUntil ?? 0, s.w.day + 60); }, custom(-10)], ends: 'He plays for you now, four nights a week, in a different suit. He still tips the kid.' },
      leave: { say: 'Maybe he is lucky', hint: 'Regulars down 5.', does: [custom(-5)], ends: 'He was lucky again on Thursday, and on Friday, and then he was lucky in some other part of town.' },
    },
  },
  tab: {
    title: 'The butcher\'s tab', auto: 'half',
    text: `The butcher owes {venue} {crewera.240}. He's been coming in since the week it opened, and now he crosses the street so he won't have to walk past the window. His wife has been in. She brought chops.`,
    answers: {
      all: { say: 'All of it, by Friday', hint: '{crewera.240} for the till. Regulars down 7.', does: [till((s) => sum(s, 240)), custom(-7)], ends: 'He paid on the Friday, in small bills that smelled of the shop. He buys his papers somewhere else now, and so do his brothers.' },
      half: { say: 'Half, and he comes back in', hint: '{crewera.120} for the till. Regulars up 2.', does: [till((s) => sum(s, 120)), custom(2)], ends: 'He paid half and sat down in his old chair, and lost nine dollars before ten o\'clock.' },
      tear: { say: 'Tear it up in front of people', hint: 'Regulars up 9, and the street hears about it.', does: [custom(9), feel(3, 0)], ends: 'You tore it in four and put it in the ashtray. He cried, which nobody had asked for. There was a queue on Saturday.' },
    },
  },
  column: {
    title: 'A man from the newspaper', auto: 'feed',
    text: `A columnist has found {venue}. He's had the corner table twice this week, and he writes on his cuff. He says he'd like to do half a page on it: the characters, the smoke, the old man with the parrot. There isn't an old man with a parrot. He says there will be.`,
    costs: { feed: (s) => sum(s, 60) },
    answers: {
      print: { say: 'Let him print it', hint: 'Regulars up 14. The place draws a lot of heat.', does: [custom(14), heat(16)], ends: 'Half a page, with a drawing. There were taxis outside on Saturday, and across the street there was a grey Ford with two men in it, eating sandwiches.' },
      feed: { say: 'Feed him, and ask him not to ({crewera.60})', hint: 'Regulars up 3, and nothing in the paper.', does: [pays((s) => sum(s, 60), (n) => `dinners for a newspaperman at ${n}`), custom(3)], ends: 'He had the steak, and then the other steak. He\'s writing about a restaurant uptown instead, and he brings his friends to you.' },
      bar: { say: 'He\'s barred', hint: 'Nothing gained. Heat on the place goes down a little.', does: [heat(-5)], ends: 'He said it was a free country. He was shown which part of it.' },
    },
  },
  captain: {
    title: 'The captain\'s birthday', auto: 'whisky',
    text: `The captain has a birthday on Thursday. You know this because the sergeant came into {venue} and said so, and then said it again, slower. [minder? {minder} thinks he had one in the spring as well.|He had one in the spring as well.]`,
    costs: { whisky: (s) => sum(s, 90) },
    answers: {
      whisky: { say: 'A case of the good stuff ({crewera.90})', hint: 'Takes nearly half the heat off the place.', does: [pays((s) => sum(s, 90), () => 'whisky for a captain'), cool(0.55)], ends: 'The sergeant carried the case out himself, and came back for the receipt, and tore it up. Everybody is very happy for the captain.' },
      card: { say: 'A card, signed by everybody', hint: 'The place gets hotter.', does: [heat(9)], ends: 'It had a boat on it. On Friday a patrolman stood outside the door from six till midnight, and wished everybody a good evening by name.' },
      party: { say: 'Have the party here', hint: 'Half the heat goes. Regulars down 9: nobody plays cards next to forty policemen.', does: [cool(0.5), custom(-9)], ends: 'They sang till two. A lieutenant was sick in the coal cellar. The captain said it was the best birthday he\'d had since the last one.' },
    },
  },
  lot: {
    title: '{crewhe} wants the lot', auto: 'some',
    text: `A man came to {venue} on Tuesday with a cousin, a truck, and an envelope with {crewtier.320} in it. He'll take everything that comes in this month, no counting and no questions. The people who usually buy from you would get nothing.`,
    answers: {
      sell: { say: 'Sell him the lot', hint: '{crewtier.320} into the till. Steady buyers down 14.', does: [till((s) => tier(s, 320)), custom(-14)], ends: 'It took them four trips. Your usual people came on the Thursday, looked at an empty floor, and asked each other where else there was.' },
      some: { say: 'He can have a third', hint: '{crewtier.100} into the till. Steady buyers down 3.', does: [till((s) => tier(s, 100)), custom(-3)], ends: 'He took his third and complained about it. The cousin complained too, and he isn\'t even in the business.' },
      no: { say: 'It\'s spoken for', hint: 'Steady buyers up 7.', does: [custom(7)], ends: 'The usual people heard about it by the weekend. One of them has paid in advance, which he has never done for anybody, including the doctor.' },
    },
  },
  cousin: {
    title: 'Somebody\'s nephew', auto: 'desk',
    text: `The man who signs the contracts for {venue} has a nephew. The nephew is twenty-six and has been asked to leave two colleges. He wants an office with his name on the door, and he doesn't say what he would do in it.`,
    costs: { desk: (s) => sum(s, 180) },
    answers: {
      desk: { say: 'Give him a desk ({crewera.180})', hint: 'Standing contracts up 9.', does: [pays((s) => sum(s, 180), (n) => `a nephew at ${n}`), custom(9)], ends: 'He has a desk, a lamp and a blotter. He comes in at eleven. The uncle signed three things on Monday without reading any of them.' },
      shovel: {
        say: 'Give him a shovel', hint: 'It goes by your presence. The uncle laughs and contracts go up 6, or he doesn\'t and they go down 8.',
        goes: by(0.25, 0.04, 'presence', { does: [custom(6)], ends: 'The uncle laughed until he had to sit down. The nephew lasted nine days, and they\'ve both told the story since.' }, { does: [custom(-8)], ends: 'The nephew showed his mother the blisters. The mother telephoned the uncle.' }),
      },
      no: { say: 'No nephews', hint: 'Standing contracts down 5.', does: [custom(-5)], ends: 'The uncle said he understood. He has started reading things before he signs them.' },
    },
  },
  poach: {
    title: 'An offer for your man', auto: 'raise',
    text: `Somebody across town has seen how {venue} is run, and has offered {minder.full} a place of {minder.his} own at twice the money. {minder.He} told you about it {minder.self}, looking at the floor. {minder.He} says {minder.he} isn't asking for anything. {minder.He} has said it four times.`,
    costs: { raise: (s) => sum(s, 220) },
    answers: {
      raise: {
        say: 'Put {crewera.220} in {minder.his} hand', hint: 'Condition up 5. {minder.He} stays, and works like it.',
        does: [pays((s) => sum(s, 220), (n) => `a present for the man who runs ${n}`), (s) => { const m = s.p('minder'); if (m) m.wealth += sum(s, 220); }, repair(5)],
        ends: '[minder? {minder}|He] put it away without counting it. The brass on the door was polished by noon.',
      },
      talk: { say: 'Talk about loyalty', hint: 'Condition down 6. You both hear how it sounds.', does: [repair(-6)], ends: 'You talked for twenty minutes. [minder? {minder}|He] nodded at all of it, and has taken every Sunday off since.' },
      joke: { say: 'Ask who made the offer, and where he lives', hint: 'Nobody makes another. The neighbourhood fears you a little more, and the place gets hotter.', does: [heat(6), feel(0, 4)], ends: 'It turned out to be a misunderstanding. The man across town sent a letter to say so, and then a cake.' },
    },
  },
  inspector: {
    title: 'The building inspector', auto: 'pay',
    text: `An inspector with a cold has been all over {venue} with a tape measure. He's found a wall that isn't on the plans, and a door that isn't on them either. He says a place with this much in it ought to have a certificate, and that a certificate is {crewtier.150}, or it's a hearing.`,
    costs: { pay: (s) => tier(s, 150) },
    answers: {
      pay: { say: 'Buy the certificate ({crewtier.150})', hint: 'Heat on the place down 8. The till pays first.', does: [pays((s) => tier(s, 150), (n) => `a certificate for ${n}`), heat(-8)], ends: 'It has a gold seal on it, and it\'s for a bakery in another borough. It hangs by the door.' },
      hearing: {
        say: 'See him at the hearing', hint: 'It goes by your head for money. He drops it, or condition goes down 8 and the place gets hotter.',
        goes: by(0.25, 0.04, 'acumen', { ends: 'You asked him to show the board his tape measure. It was missing the first four inches.' }, { does: [repair(-8), heat(8)], ends: 'They made you take the door out and put the wall back, and then a different man came and asked where the door was.' }),
      },
      soup: { say: 'Give him something for the cold', hint: 'Custom down 3. He stays all week.', does: [custom(-3)], ends: 'He had the soup, and the brandy, and the good chair until Friday. He coughed on everybody. His report says the place is very comfortable.' },
    },
  },
  pianist: {
    title: 'The piano player', auto: 'raise',
    text: `The man who plays the piano at {venue} has been offered a hotel. It has a white piano and a view of the park. He'd rather stay, he says, and then he plays you something slow, and looks at you all the way through it.`,
    costs: { raise: (s) => sum(s, 110) },
    answers: {
      raise: { say: 'Match the hotel ({crewera.110})', hint: 'Custom up 6.', does: [pays((s) => sum(s, 110), (n) => `a piano player at ${n}`), custom(6)], ends: 'He bought a jacket with it. He still won\'t play the one everybody asks for.' },
      sing: {
        say: 'Let him sing as well', hint: 'It goes by luck. Custom goes up 9 or down 7.',
        goes: [{ odds: 0.5, does: [custom(9)], ends: 'It turned out he could. A woman at the back put her glass down and cried, and then ordered for the table.' }, { does: [custom(-7)], ends: 'He has been waiting eleven years to sing for people, and it all came out on one night.' }],
      },
      go: { say: 'Tell him to enjoy the view', hint: 'Custom down 8.', does: [custom(-8)], ends: 'The new man knows two songs, and one of them is a hymn.' },
    },
  },
  pigeons: {
    title: 'The boy on the roof', auto: 'shoes',
    text: `The boy on the roof of {venue} let the pigeons up at nine on Thursday. The place was empty in a minute and a half, by three different doors. It was a cat. He's been crying since, and he wants to know if he's fired.`,
    costs: { shoes: (s) => sum(s, 20) },
    answers: {
      shoes: { say: 'Buy him a pair of shoes ({crewera.20})', hint: 'Heat on the place down 7. The street likes it.', does: [pays((s) => sum(s, 20), () => 'shoes for a boy'), heat(-7), feel(2, 0)], ends: 'He wears them on the roof and takes them off to walk home, so they\'ll last. He hasn\'t missed a patrol car since.' },
      cat: { say: 'Give him the cat', hint: 'Custom up 3. It makes a good story.', does: [custom(3)], ends: 'The cat\'s name is Captain. Men ask after it on the way in, and somebody has bought it a dish.' },
      fire: { say: 'Send him home', hint: 'The place gets hotter while the next one learns.', does: [heat(9)], ends: 'The next boy was afraid of heights, and nobody thought to ask him.' },
    },
  },
  corner: {
    title: 'The man at the corner table', auto: 'rent',
    text: `The lender at the corner table in {venue} has lent {crewera.190} to a man who sells brushes, and the man who sells brushes has gone to live with his sister. The lender would like to know if you'd have a word with the sister. He's asked for more milk.`,
    answers: {
      rent: { say: 'He pays for the table either way', hint: '{crewera.60} for the till.', does: [till((s) => sum(s, 60))], ends: 'He paid in ones, wetting his thumb for each of them.' },
      word: {
        say: 'Go and see the sister', hint: 'It goes by your nerve. {crewera.190} for the till, or custom down 6.',
        goes: by(0.3, 0.035, 'nerve', { does: [till((s) => sum(s, 190))], ends: 'The sister had the money on the table before you\'d sat down. She wants you to take the brother too.' }, { does: [custom(-6)], ends: 'The sister hit you with a brush. It was a good brush, and the whole landing came out to see it.' }),
      },
      out: { say: 'Find another table', hint: 'He goes, and custom goes up 7.', does: [(s) => { const b = v(s).book!; b.sides = b.sides?.filter((x) => x !== 'lender'); }, custom(7)], ends: 'He took his glass with him. Three men have come back who used to go the long way round.' },
    },
  },
  toomuch: {
    title: 'Which door is it', auto: 'signs',
    text: `There's so much going on at {venue} now that a man who came in to pay what he owed went home with a coat and a tip on a horse. He hasn't paid. The coat doesn't fit, and the horse came fourth.`,
    costs: { signs: (s) => sum(s, 80) },
    answers: {
      signs: { say: 'Put a man by the door to point ({crewera.80})', hint: 'Custom up 6.', does: [pays((s) => sum(s, 80), (n) => `a man to point at ${n}`), custom(6)], ends: 'He used to direct traffic. He has kept the gloves.' },
      leave: { say: 'He got a coat, didn\'t he', hint: 'Custom down 4.', does: [custom(-4)], ends: 'He comes in wearing the coat, to make a point about the sleeves.' },
      cut: { say: 'Drop the last thing you started', hint: 'It stops, and condition and custom go up 5.', does: [(s) => { v(s).book!.sides?.pop(); }, repair(5), custom(5)], ends: 'You can see the floor again. Somebody had left a bicycle under all of it.' },
    },
  },
  architect: {
    title: 'A man with drawings', auto: 'no',
    text: `An architect has asked to see {venue}. {crewhe} has heard about it from a dentist. {crewhe} walked round with {crewhis} hat off, touching things, and now {crewhe}'d like to put it in a magazine. {crewhe}'d leave out where it is, and {crewhe}'d pay {crewera.150}.`,
    answers: {
      yes: { say: 'Let him draw it', hint: '{crewera.150} for the till and custom up 8. The place gets a good deal hotter.', does: [till((s) => sum(s, 150)), custom(8), heat(14)], ends: 'Six pages, with arrows. One of the arrows says "to street", and there is a very good drawing of the way out.' },
      no: { say: 'No drawings', hint: 'Heat on the place down 3.', does: [heat(-3)], ends: 'He understood. He asked if he could just stand in it for a minute.' },
      hire: { say: 'Ask him what he would change', hint: 'Condition up 9. He doesn\'t charge, and he doesn\'t leave.', does: [repair(9)], ends: 'He moved one door eleven inches, and nobody has walked into it since. He comes on Sundays to look at it.' },
    },
  },
};

const KEYS = Object.keys(MATTERS);
/** The matter that is before the player, if the place is still his to run (and, for an offer to whoever runs it, somebody still does). */
const matter = (s: Stage): Matter | undefined => (at(s) && (s.x.m !== 'poach' || minder(s.c, v(s))) ? MATTERS[String(s.x.m)] : undefined);
const open: When = (s) => !!matter(s);
const SORTED = 'It sorted itself out before you got there.';
const houseMatter = new CrewCard('house_matter', {
  formula: EVENT, stamp: 'IN HAND', art: 'bar', waits: 40, domain: 'street', gone: 'You went home.',
  cast: { venue: spot(), m: new ReasonPart(KEYS), minder: new Later() },
  title: [...KEYS.map((k) => [`m:${k}`, MATTERS[k].title] as const), [`!m:${KEYS.join(',')}`, 'A matter at the place']],
  words: [...KEYS.map((k) => [[open, `m:${k}`], MATTERS[k].text] as const), [not((s) => !!matter(s)), SORTED]],
  answers: { ok: { say: 'Go home', ends: 'You went home.' } },
  auto: (s) => MATTERS[String(s.x.m)]?.auto ?? 'ok',
}, {
  derive: (c: Ctx, x) => { const q = place(c, x); return { minder: (q && minder(c, q)?.id) ?? '' }; },
  answers: (s) => matter(s)?.answers ?? houseMatter.def.answers,
  shut: (s, key) => { const n = matter(s)?.costs?.[key]; return n && short(s.c, v(s), n(s)) ? { off: true, req: 'Neither the till nor your pocket has it.' } : undefined; },
});

// ---------------------------------------------------------------- what they say about it

const standing: When = (s) => !!at(s);
const NEVER = 'You told the driver you had never heard of it.';
const CALLED: Record<NameKind, string> = {
  straight: '{venue}: they pay what they owe there, and they pay it the same night. A priest has been heard to say it.',
  money: '{venue}: that\'s where the real money goes. Men who have never been in it say they were there on the night.',
  blind: '{venue}: ask anybody who was there, and there was nobody there.',
};
const known = (k: NameKind): Answer => ({
  if: standing, say: `Known ${NAMES[k].label.charAt(0).toLowerCase()}${NAMES[k].label.slice(1)}`, hint: `${NAMES[k].hint} It lasts as long as you keep the place in hand.`,
  goes: [{ when: standing, does: [(s) => giveName(v(s), k)], ends: CALLED[k] }, { ends: NEVER }],
});
const NOTHING: Say = [[standing, 'Let them say nothing'], [not((s) => !!at(s)), 'Go home']];
const houseName = new CrewCard('house_name', {
  formula: EVENT, stamp: 'IN HAND', art: 'bar', waits: 60, domain: 'street',
  cast: { venue: spot() },
  title: 'What they say about it',
  words: [
    [standing, 'A cab driver told you about {venue} on Tuesday, and he told it to you as news. He doesn\'t know whose it is. It has been good for a year now, every night of it, and a place that is good for a year gets talked about. What gets said is still up to you.'],
    [not((s) => !!at(s)), 'Nobody is saying anything about it any more.'],
  ],
  answers: {
    straight: known('straight'), money: known('money'), blind: known('blind'),
    none: { say: NOTHING, hint: [[standing, 'You will be asked again in a year.']], ends: NEVER },
  },
  auto: 'straight',
});

export const HOUSE_MATTER_CARDS = [houseMatter, houseName];
