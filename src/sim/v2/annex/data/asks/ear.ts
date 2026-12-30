// The Annex: a room with an ear. The 1950s, on Isla Dorada, where an old partner of his has the telephone exchange for every hotel on the front.
// They'd like to know who dines with whom. Then they'd like a name, and then the number of a room, and he knows whose room it is. Three real
// people from his own city do the listening, each good at it for the very reason that makes them dangerous, and there are three slips of paper
// that each mean two things.
//
// What a careful player can see: the brass numbers on the doors hang by one nail, and 61 upside down is 19. You only cut up somebody's meat if
// they've hurt their hand, or if they were small once and you were there. And he's the one who decides what the ears hear.
//
// Whom he puts on the stool matters all the way. The one who improves things is the best that there is at making somebody up. The one who never
// gives anything away has sold the top copies to the General's people, so a made-up slip can be laid beside a real one. The kind one can't
// leave it at that, and goes upstairs first. And whoever has handed over all three slips can't write a better one afterwards.
import '../../../../cards/family/card';
import { Bond, Dread, Esteem, Heat, Learns, Name, Owes, Secret, Slight, Wound, Written } from '../../../../cards/results';
import { addWords } from '../../../../cards/say';
import type { Stage } from '../../../../cards/stage';
import type { Cast } from '../../../../director';
import { atOdds, Close, RING } from '../../../../directors/close';
import { Later, PersonPart } from '../../../../directors/parts';
import { makeThing } from '../../../../things';
import type { Person } from '../../../../types';
import { he, numberWord } from '../../../../text';
import { age, chron, has as is, isAlive, skill, type Ctx } from '../../../../world';
import { me, P } from '../../../kit';
import { Again, arrival, by, Contact, knownFrom, notIn, Only, stranger, sum } from '../../../scenes/cast';
import { Marks, scenesNow, Story, Then } from '../../../scenes/kit';
import { Dies, Noise, Talk } from '../../../scenes/results';
import { acquainted } from '../../meet';
import { annexOf, onThem, written } from '../../state';

const writes = (t: string) => (s: Stage) => written(s.w, t);
const has = (t: string) => (s: Stage) => onThem(s.w, t);
const did = (s: Stage) => { const a = annexOf(s.w); if (a) { a.did++; a.owed++; } };

/** What makes somebody good at listening, and dangerous at it: one improves a story, one sells it twice, one is too kind to pass it on. */
const GIFT = { tale: ['proud', 'spendthrift', 'philanderer', 'drinker', 'smooth', 'hotblooded'], sold: ['greedy', 'gambler', 'cruel', 'vindictive', 'lonewolf'], soft: ['merciful', 'trusting', 'generous', 'forgiving', 'humble', 'familyman', 'devout'] } as const;
const ear = (gift: keyof typeof GIFT, ...not: string[]) => new PersonPart({ age: [19, 64], also: (p, c, so) => stranger(c.w, p) && (p.rank === 'none' || p.rank === 'associate') && p.role !== 'priest' && GIFT[gift].some((t) => is(p, t)) && notIn('contact', 'partner', ...not)(p, c, so) });
/** The partner's own child, from the mountains, of whom nobody at home has ever heard. */
function child(c: Ctx, x: Cast): Cast {
  if (x.boy !== undefined) return {};
  const { w } = c, p = P(w, Number(x.partner ?? -1)), top = Math.max(18, Math.min(30, (p ? Math.floor(age(w, p)) : 50) - 17)), id = arrival(c, { role: 'clerk', heritage: 'dominican', ages: [Math.max(18, top - 5), top] }), q = w.people[id], h = w.houses[q.houseId];
  if (h) h.head = undefined; q.away = { since: w.day, until: w.day + 36500, why: 'the island', where: 'the mountains, on Isla Dorada' };
  if (p) { if (p.sex === 'm') q.father = p.id; else q.mother = p.id; p.children.push(id); }
  return { boy: id };
}
const freed = (s: Stage) => { const p = s.p('boy'); if (isAlive(p)) p.away = undefined; };
/** Somebody else's man, in the wrong room. He's home in a week, and thinner. */
const sixDays = (s: Stage) => { const p = s.p('wrong'); if (isAlive(p)) p.health = Math.max(20, p.health - 20); };

const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const inWords = (n: number) => (n <= 20 ? numberWord(n) : `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${numberWord(n % 10)}` : ''}`);
const nameOf = (s: Stage, k: string) => s.p(k)?.first ?? 'Somebody';
addWords({
  /** In words, since somebody is saying it. */
  boyage: (s) => inWords(Math.floor(age(s.w, s.p('boy')!))),
  /** A grey hat and a sensible walk. */
  aenew: (s) => (s.p('contact')?.sex === 'f' ? 'nun' : 'priest'),
  /** What the chosen ear's gift has done to the slips. */
  earnote: (s) => ({ tale: `${nameOf(s, 'tale')} had put a violin at table nine, and you've crossed it out.`, sold: `They're carbon copies. ${nameOf(s, 'sold')} hasn't said who has got the top ones.`, soft: `${nameOf(s, 'soft')} has written on the back of the last one. "I nearly left this out. I thought that you'd want to be the one who did."` })[String(s.x.ear ?? 'soft')] ?? '',
  /** And what it's doing on the night itself, three tables away. */
  earnine: (s) => ({ tale: `At the bar ${nameOf(s, 'tale')} is telling somebody about a countess.`, sold: `There's a second palm in there tonight, with a gentleman behind it whom ${s.p('contact')!.first} doesn't know. ${nameOf(s, 'sold')} has bought a watch.`, soft: `${nameOf(s, 'soft')} came by a minute ago with the flowers, and wouldn't look at you.` })[String(s.x.ear ?? 'soft')] ?? '',
});

export const EAR = new Story('v2_a_ear', {
  name: 'The Annex: a room with an ear', about: 'The 1950s. A telephone exchange on Isla Dorada, three people who listen, and an old partner who tells you everything.',
  years: [1952, 1958], rests: 90, first: 'ask', arranges: acquainted,
  cast: {
    contact: new Contact({ optional: false }),
    quiet: new Only(({ w }) => !scenesNow(w).open.some((r) => r.story === 'v2_isle')),
    partner: new Again('v2_isle', 'partner', new Close([RING.friends, RING.uncles, RING.matesParents, RING.cousins, RING.siblings, RING.men, RING.mates], { age: [40, 78], never: [atOdds], also: (p, { w }) => p.id !== me(w).spouse })),
    knew: knownFrom('v2_isle', 'partner', 'partner'),
    tale: ear('tale'), sold: ear('sold', 'tale'), soft: ear('soft', 'tale', 'sold'),
  },
  later: {
    boy: new Later(), fare: sum(180), small: sum(120),
    wrong: new PersonPart({ optional: true, life: true, sex: 'm', age: [26, 66], also: (p: Person, c, so) => stranger(c.w, p) && p.outfitId !== me(c.w).outfitId && notIn('contact', 'partner', 'tale', 'sold', 'soft')(p, c, so) }),
  },
  fades: 'The exchange on Isla Dorada has a new manager, and you get the engaged tone.',
  chapters: {
    ask: {
      stamp: 'BY THE FERRY', art: 'piers', mood: 'light', size: 0.4, with: ['contact', 'partner'],
      title: 'Nine days, in a grey hat',
      words: `{contact.name} sits down beside you on the bench by the ferry, with a peeling nose, and puts a hotel bill on your knee. Nine days on Isla Dorada. {contact.His} chief won't sign it until there's something to show. {contact.He} went in a grey hat, to be nobody, and by the second evening the waiters were asking {contact.him} if {contact.he} was the new {aenew}.\n\n"There's a general, and there are some people in the mountains," {contact.he} says. "I'd only like to know who has dinner with whom." It wants somebody in each hotel whom nobody looks at. {partner.name}, your {partner.kin}, went out there from here, and has the telephone exchange, for the whole front, eighty lines, [knew:yes? as well as that lobby|and the best table in any lobby]. {partner.He}'s known you for years. "I'm told that {partner.he} tells you everything already," {contact} says, and gives the gull a bit of crust.`,
      answers: {
        yes: { say: `"Who has dinner with whom. That's all?"`, hint: `It's as small as they come. {partner} needn't even know.`, cost: 'fare', booked: 'a week in the sun', does: [writes('Will see to the hotels. I said that it was only dinner, and so did my chief.'), new Then('board', [12, 20])], ends: `"That's all," {contact.he} said. {contact.He} looked as if {contact.he} believed it, and {contact.he} very likely did. {partner} was so pleased that you were coming that {partner.he} rang off twice, and rang back to say what the fish was like.` },
        tell: { say: `"I'd have to tell {partner} what it's for."`, hint: `They wouldn't like that. {partner.He}'d have a right to it.`, cost: 'fare', booked: 'a week in the sun', does: [new Marks('open', 'yes'), new Name('honour', 3), new Bond('partner', 'v2_ae_asked', 10), writes('Told {his} friend what it was for. The friend asked not to be told again.'), new Then('board', [12, 20])], ends: `You told {partner.him} on the telephone, on {partner.his} own line. There was a long wait, with the sea in it. "Don't tell me," {partner} said. "Then I won't have to remember that you did." Then {partner.he} asked if you still didn't eat onions.` },
        no: { say: `"I don't put my ear to {partner}'s wall."`, hint: `They'd find somebody else, and not as good.`, does: [new Name('honour', 5), new Slight('contact', 'v2_ae_no', 4), new Noise('rackets', 4), writes('No ears, thank you. Gave a reason, and I had to write it down twice.'), new Bond('partner', 'v2_ae_no', 8)], ends: `"No," {contact.he} said. "I thought that I'd ask." {contact.He} shook the crumbs out of a paper bag. Your letters from the island take three weeks now, and used to take one, and somebody's been very careful about sticking them down again. {partner} still tells you everything.` },
      },
    },
    board: {
      stamp: 'THE EXCHANGE', art: 'telephone', mood: 'plain', size: 0.5, with: ['partner', 'contact'],
      title: 'Eighty cords, and one good pair of ears',
      words: `You've come down for the week. The exchange is a hot little room over a laundry. There's a board with eighty cords, and a stool. {partner} shows you round it the way that people do cathedrals. The plugs are fine, {partner.he} says, and it's the doors that want seeing to. There's one set of numbers for the whole front, in brass, and since the hurricane they've each hung by one nail. 61 keeps turning into 19. Somebody in there got the wrong roses on Tuesday, and kept them.\n\nThree people from home are down for the season and could use the work. {tale.name} could listen to a drain and make you want to hear the end. {sold.name} never forgets a figure, and never gave anything away in {sold.his} life. {soft.name} is somebody whom people tell things to in lifts. One of them has to have the stool. The others can have the bar, and the flowers.`,
      answers: {
        tale: { say: `Put {tale} on the board.`, hint: `You'd get all of it, and some that hadn't happened. It'd be hard to tell which was better.`, does: [new Marks('ear', 'tale'), new Then('slips', [70, 120])], ends: `{tale.He} put on a clean collar to do it, though nobody can see {tale.him}. The first slip had a countess in it. {partner} says that there's no countess, and that {partner.he} wishes that there were.` },
        sold: { say: `Put {sold} on the board.`, hint: `Every word right, and every number. {sold.He}'d know what they were worth, too, and who else might want them.`, does: [new Marks('ear', 'sold'), new Then('slips', [70, 120])], ends: `{sold.He} asked what it paid, and then what it paid if it was somebody important. The first slips are as neat as a bank's, and there's carbon paper on the shelf.` },
        soft: { say: `Put {soft} on the board.`, hint: `They'd say anything in front of {soft.him}. {soft.He} might not want to tell you what.`, does: [new Marks('ear', 'soft'), new Then('slips', [70, 120])], ends: `By the end of the week the night porter had told {soft.him} about his wife. {soft} came to ask you if {soft.he} had to write that down. You said not. You could see {soft.him} wondering what else there was.` },
        own: { say: `Take the stool yourself, for the week.`, hint: `You'd hear what it's like. After that it'd have to be somebody.`, does: [new Marks('ear', 'soft'), new Marks('sat', 'yes'), new Learns('you', 'discretion', 1), new Then('slips', [70, 120])], ends: `You heard a senator order the same sandwich four times. You heard a woman ask for a number in Ohio, and let it ring, and thank you. At nine every night somebody asked for the mountains, and nobody spoke, and you'd have sworn that one of them was having dinner. {soft} took over from you on the Sunday. You were glad to give {soft.him} the headphones, and they'd left a mark.` },
      },
    },
    slips: {
      stamp: 'THREE SLIPS OF PAPER', art: 'paper', mood: 'tense', size: 0.7, with: ['contact', 'partner'],
      title: 'Two of them, and one steak',
      words: `You're down on the island for another week. They've had who dined with whom for months, and been very grateful. Now {contact.name} has come out in person, and is in the lobby, behind a palm. Somebody in the hotels belongs to the people in the mountains, {contact.he} says. It's only the one name. You've got three slips.\n\n"Table nine. Two of them. The old one cut up the young one's steak."\n\n"The mountains, nine at night, as always. Four minutes, and nobody spoke. Then the other end said: Good."\n\n"Two breakfasts, and boots outside the door with mud on. The number came off when I knocked."\n\n{earnote} The number was pinned to the third. It's a bit of brass, a 6 and a 1. You unpinned it on the stairs, because you know that door. It's {partner}'s. You had a nightcap in there on Monday, and {partner.he} wouldn't let you sit on one of the chairs.`,
      answers: {
        love: { say: `Tell {contact} that it's a love affair.`, hint: `Two breakfasts, and somebody on the telephone who can't speak. It'd do for a day or two. It goes by your presence.`, goes: [
          { odds: by('presence', 0.25), does: [new Marks('read', 'love'), new Name('cunning', 2), writes('Two breakfasts. We\'re told that it\'s love, and I\'ve put a question mark.'), new Then('nine', [1, 2])], ends: `{contact.He} went pink where {contact.he} wasn't red already. "In that case it isn't us," {contact.he} said, and wrote it down. Then {contact.he} read the middle one again. "In love," {contact.he} said, "and only the one word?"` },
          { does: [new Marks('read', 'seen'), new Then('nine', [1, 2])], ends: `"In those boots?" {contact.he} said, very kindly. {contact.He} held the third slip up to the light, and put a finger on the two pinholes. {contact.He}'ll be behind the palm again tomorrow. {contact.He} only needs the number of the room.` },
        ] },
        kin: { say: `Keep the steak back, and think about who does that for whom.`, hint: `Somebody has a bad hand. Somebody else didn't have to be asked.`, does: [new Marks('read', 'kin'), new Learns('you', 'cunning', 1), new Marks('kept', 'yes'), new Then('nine', [1, 2])], ends: `You handed over two slips, and {contact} saw that there were two, and said that two was plenty. You sat in the bar until it closed. {partner} tells you everything. You've had {partner.his} teeth, and {partner.his} landlord, and what {partner.he} paid for the blinds. {partner.He} has never told you who it was that {partner.he} learned to cut up a steak for.` },
        all: { say: `Give {contact.him} all three.`, hint: `You'd be passing on what you were passed. Nobody could write {contact.him} a better one after that.`, does: [did, new Marks('read', 'all'), writes('Three slips. Very clear. I haven\'t said what they\'re for, and {he} hasn\'t asked.'), new Then('nine', [1, 1])], ends: `{contact.He} read them standing up. {contact.He} was a while over the second. Then {contact.he} saw the two pinholes in the third. "There are a hundred and forty doors on this front," {contact.he} said. "There was a number on this one." You said that you'd have a look on the floor. "I wish you would," {contact.he} said.` },
      },
    },
    nine: {
      stamp: 'NINE O\'CLOCK, ON THE TERRACE', art: 'bar', mood: 'tense', size: 0.85, with: ['partner', 'contact'], brings: child,
      opens: [new Secret('partner', { kind: 'second_family', severity: 2 })],
      title: '"I\'ve a {boy.boy}," {partner.he} says',
      words: `{partner} has had one drink, and is turning the glass round. You haven't asked {partner.him} anything. "I've a {boy.boy}," {partner.he} says. "{boy.first}. {boy.He}'s {boyage}. There was somebody, up in the hills." {boy.first} came down in the spring with mud to the knees and a bullet through the right hand, and has been in 61 since then, eating. At nine they ring the aunt who brought {boy.him} up. {boy.He} isn't to say a word on the telephone, so the aunt listens to {boy.him} chew.\n\n"You're the only one I've told," {partner} says. "I tell you everything. I don't know why."\n\n{earnine} {contact} can see you both from {contact.his} palm. The number's in your top pocket, and it weighs nothing.`,
      answers: {
        give: { say: `Give {contact} the number. 61.`, hint: `It's what you came for. {contact.He} says that they'd only want to talk to {boy.him}.`, goes: [
          { when: 'ear:soft', does: [did, freed, new Wound('partner', 'v2_ae_ear', 26), new Heat(-8), writes('Gave us the number of a room. Somebody had been there before us, with flowers.'), new Then('who', [24, 40])], ends: `{contact.He} copied it down, and thanked you, and used the house telephone. They came at four, through the kitchen. The bed in 61 was made, and there were fresh flowers on it, and the window was open on the side where the boats are. "Did you tell somebody?" {contact} said. You hadn't told a soul. {soft} went past with an empty vase.` },
          { does: [did, did, new Dies('boy', 'shot'), new Heat(-14), new Marks('told', 'yes'), writes('Gave us the number of a room. It was the right one.'), (s) => { chron(s.w, { kind: 'death', text: 'The General\'s people took somebody out of a hotel on Isla Dorada before it was light. The band had just stopped.', people: [], houses: [], weight: 2, public: true }); }, new Then('who', [24, 40])], ends: `{contact.He} copied it down, and thanked you, and used the house telephone. They came at four, through the kitchen, and they were very quiet in the lift. {partner} was asleep in the chair by {boy.his} bed. When they asked who the other one was, {boy.first} told them that {partner.he} was the waiter.` },
        ] },
        turn: { say: `Put it down in front of {contact.him} the other way up.`, hint: `It's the same bit of brass. Somebody's in 19, too.`, does: [did, new Name('cunning', 8), new Learns('you', 'cunning', 1), new Bond('partner', 'v2_ae_nineteen', 10), writes('Gave us the number of a room. The numbers there want seeing to.'), has('A hotel door with one nail in it, and six days that nobody can explain.'), new Then('wrongroom', [8, 12])], ends: `{contact.He} copied it down, and thanked you, and gave you back the brass. {contact.He} makes a very neat 9. They went up at four, through the kitchen, and there was a good deal of noise, for 19. By five there was a fishing boat a long way out, and {partner} was on the jetty in {partner.his} socks.` },
        hear: {
          say: `Go up to the exchange, and write {contact} a better slip than any of these.`, shut: (s) => (s.x.read === 'all' ? `Not now that ${he(s.p('contact')!)} has read the real ones.` : undefined),
          hint: `{contact.He} wants a name. It'd only have to be one that nobody has got. [ear:tale? {tale} would swear to it with tears in {tale.his} eyes.|][ear:sold? There may be other copies of the real ones about.|]`,
          goes: [
            { when: (s) => s.x.ear === 'sold' && s.x.read !== 'love' && skill(s.you, 'cunning') < 14, does: [new Marks('laid', 'yes'), new Name('cunning', -2), new Slight('contact', 'v2_ae_lemons', 8), writes('Gave us a dealer in lemons. The other slip didn\'t have any lemons in it.'), freed, new Then('who', [24, 40])], ends: `You wrote about a Mr. Ferro, who deals in lemons, and had left by the ten o'clock boat. {contact} liked him very much. Then the gentleman from the other palm came over with the top copies, and they laid them side by side on the piano. By then you'd gone up the back stairs, and said it all to {partner} in one breath. The breakfast in 61 was still warm when they got to it.` },
            { does: [did, new Name('cunning', 10), new Marks('made', 'yes'), new Bond('partner', 'v2_ae_nineteen', 10), writes('A Mr. Ferro, a dealer in lemons. He talks to the mountains every night, and he\'s the best thing that we\'ve ever had.'), has('Mr. Ferro, who deals in lemons, and has never been born.'), new Then('hamper', [150, 240])], ends: `A Mr. Ferro, who deals in lemons, had asked for the mountains at nine and left by the ten o'clock boat. {tale} had seen his ring. {sold} knew what he'd tipped. {soft} said that he'd looked unhappy. {contact} wrote it down on both sides of the paper, and {boy.first} had another breakfast.` },
          ],
        },
        burn: { say: `Tell {partner} who's behind the palm.`, hint: `You'd have to say how you know. {partner.He} tells you everything, and you haven't.`, does: [new Marks('confessed', 'yes'), new Name('honour', 9), new Slight('contact', 'v2_ae_burned', 12), (s) => { const a = annexOf(s.w)!; a.stands = 'even'; written(s.w, 'The room was empty when we got there. Somebody had made the bed.'); }, freed], goes: [
          { when: 'open:yes', does: [new Owes('partner', 'v2_ae_told', 40), new Owes('boy', 'v2_ae_boat', 30)], ends: `"I know who's behind the palm," {partner} said. "You told me on the telephone. I've been waiting to see if you'd tell me again." There was a boat ready, and it had been ready since Monday. {boy.first} came to see you in New Harrow, months later. {boy.He} shook hands with the left one, and ate everything that there was.` },
          { when: 'read:kin', does: [new Owes('partner', 'v2_ae_told', 34), new Owes('boy', 'v2_ae_boat', 30), new Learns('you', 'presence', 1)], ends: `You told {partner.him} all of it, the stool and the slips. "How many did you give {contact.him}?" {partner.he} said. You said two, and put the one about the steak on the table. {partner.He} read it, and folded it up small. There was a fishing boat at five. {boy.first} waved from it with the wrong hand, and {partner} told {boy.him} off for it, all the way down the jetty, until {boy.he} couldn't have heard.` },
          { does: [new Bond('partner', 'v2_ae_told', 20), new Wound('partner', 'v2_ae_ear', 8), new Owes('boy', 'v2_ae_boat', 30), new Then('who', [24, 40])], ends: `You told {partner.him} all of it, the stool and the slips. {partner.He} didn't say anything. {partner.He} finished the drink, and went up, and made the bed in 61 {partner.self}, with the corners. There was a fishing boat. {partner.He} walked back past you through the lobby, and stopped, and straightened your collar.` },
        ] },
      },
    },

    // -------------------------------------------------------------- what the ears did
    who: {
      stamp: 'YOUR TABLE', art: 'table', mood: 'dark', size: 0.8, with: ['partner'],
      title: [['told:yes', '"You hear things," {partner.he} says'], ['!told:yes', '{partner.He} has sold the exchange']],
      words: [
        ['told:yes', `{partner} is back from the island for good. {partner.He} sat down in {partner.his} overcoat, and you had to take the hat out of {partner.his} hands. {partner.He} has sold the exchange. {partner.He} says that {partner.he} kept hearing it ring.\n\n{boy.first} was {boyage}. {partner} rang the aunt at nine, that night, and {partner.he} didn't know what to do, so {partner.he} ate something. Somebody had given them the number of the room, {partner.he} says. The number wasn't on the door. {partner.He} has gone over it and over it, and {partner.he} has made a list, and it's on your table, in pencil, with the night porter at the top. "You hear things," {partner.he} says. "You always have. Help me find out who it was."`],
        ['!told:yes', `{partner} is back from the island for good. {partner.He} has sold the exchange, all eighty lines, to a man who wanted the building. {partner.He} says that {partner.he} got tired of wondering who was on them.\n\n{boy.first}'s well. There's been a letter, and {partner.he} hasn't shown it to you. {partner.He} has come to dinner, the way that {partner.he} always did, and eaten what there was. {partner.He} talked about the weather for an hour, and the price of a coat. It took you until the coffee to see what was wrong. {partner.He} hasn't told you one single thing.`],
      ],
      answers: {
        me: { say: `"It was me."`, hint: `[told:yes? {partner.He} came to you with it first.|{partner.He} knows that. {partner.He} might like to have heard it with the coffee.]`, goes: [
          { when: 'told:yes', does: [new Wound('partner', 'v2_ae_ear', 40), new Name('honour', 6), new Written('{partner.name} got up from {you}\'s table without {partner.his} hat, and hasn\'t been back for it.', () => [], { weight: 2 })], ends: `{partner.He} read down the list again, to the bottom, to see if you were on it. "No," {partner.he} said. "I didn't put you." {partner.He} got up, and pushed the chair in, and {partner.he} went down your stairs holding on to the wall. The hat's still on the hook.` },
          { does: [new Bond('partner', 'v2_ae_told', 22), new Name('honour', 3)], ends: `"I know that it was," {partner.he} said. "I only wanted to see if you'd be able to say it with your mouth full." {partner.He} had some more of the pie. On the stairs {partner.he} stopped, and told you what {partner.he}'d got for the building.` },
        ] },
        other: { if: 'told:yes', say: `Put your finger on the night porter.`, hint: `He's old, and he's a long way off. {partner} would believe you.`, does: [new Name('honour', -9), new Name('cunning', 2), new Bond('partner', 'v2_ae_porter', 24), has('A list in pencil, with a night porter at the top and one name that isn\'t on it.'), new Written('{partner.name} went back to Isla Dorada for two days, about a night porter.', () => [], { weight: 2 })], ends: `{partner.He} went back for two days. {partner.He} never said what happened, and there's a new night porter. {partner.He} comes to you on Fridays now, and tells you everything, and says that {partner.he} doesn't know what {partner.he}'d do without you. You've stopped having steak on Fridays.` },
        ask: { if: 'told:yes', say: `"I'll ask around."`, hint: `{partner.He}'d wait. {partner.He} has got nothing else to do.`, does: [new Bond('partner', 'v2_ae_around', 10), new Name('honour', -3), new Written('{partner.name} asks {you} every Friday if there\'s any news.', () => [], { weight: 1 })], ends: `{partner.He} thanked you, and held your hand in both of {partner.his}. {partner.He} asks every Friday, on the way in, before {partner.he}'s got {partner.his} coat off. "Anything?" You say that you're still asking. There's nobody in the city who's ever been so patient with you.` },
        coat: { if: '!told:yes', say: `Ask {partner.him} what {partner.he} paid for the coat.`, hint: `It's something to start with.`, does: [new Bond('partner', 'v2_ae_around', 8)], ends: `{partner.He} told you to the cent. {partner.He} told you the name of the tailor. You asked where the shop was, and {partner.he} told you that too, and the number of the tram. It was the most that you'd got out of {partner.him} all evening, and you walked {partner.him} home.` },
      },
    },
    wrongroom: {
      stamp: 'YOUR OWN STREET', art: 'street', mood: 'light', size: 0.5, with: ['partner'], meets: ['wrong'],
      opens: [sixDays, new Slight('wrong', 'v2_ae_wrong', 8)], title: 'He was only there for the roses',
      words: `{partner} rang up at nine, and for a while nobody said anything. Somebody was eating soup. "That's {boy.him}," {partner} said. {boy.first} is over the water with the aunt, and a dog, and has learned to use a spoon left-handed. {partner} has had the numbers done, on the whole front, two nails each. {partner.He} hasn't asked you anything. {partner.He} told you what the nails cost, and then {partner.he} told you again.\n\n[wrong? {wrong.name}, of {wrong.outfit}, is home as well. He'd had a week in 19, with a friend. He was six days in the fortress, and they asked him about the mountains until he drew them one. He's telling it all over the city. He'd been sent the wrong roses once, he says, and he thinks that it all began with that.|Whoever was in 19 has gone home, and doesn't recommend it.]`,
      answers: {
        buy: { if: 'wrong', say: `Buy {wrong} a drink, and hear it all from the beginning.`, cost: 'small', hint: `He's telling it for nothing. You'd be the only one who could enjoy it properly.`, does: [new Bond('wrong', 'v2_ae_drink', 12), new Name('cunning', 2), new Talk(3, 0)], ends: `He'd drawn them a mountain with a face on it. They'd framed it. "Six days," he said, "and I never told them a thing." You said that you didn't suppose that he had. He looked at you, and he laughed, and then he looked at you again, and you got the next one in.` },
        roses: { say: `Send a dozen roses to 61.`, cost: 'small', hint: `There's nobody in it. {partner} would see them go by.`, does: [new Bond('partner', 'v2_ae_nineteen', 26), new Written('{partner.name} has a door number on {partner.his} kitchen wall, with one nail in it.', () => [], { weight: 1 })], ends: `There was a parcel a month later, with no letter. It was a brass number off a door, and one nail. You've got the pair now. You've hung them in the kitchen, 61 and 19, and every time that something heavy goes by in the street they change places.` },
      },
    },
    hamper: {
      stamp: 'A HAMPER', art: 'envelope', mood: 'light', size: 0.6, with: ['contact'],
      title: 'Mr. Ferro has been promoted',
      words: `{contact.name} came up your stairs with a hamper: a ham, two bottles, and a tin of biscuits with a castle on it. It's for Mr. Ferro. {contact.He}'d be obliged if you'd see that he got it.\n\nMr. Ferro deals in lemons, and has never been born. You've written him a slip a week, and it's no trouble. He has a bad knee now, and doubts. He's the best source that the office has ever had on the island. He has a file that's thicker than yours, and {contact.his} chief, who has never approved of you, reads bits of him aloud. {contact} has a new hat out of it. "They'd like to meet him," {contact.he} says, "when he's next up here." {contact.He} looks at the ham. "I've told them that he's shy."`,
      answers: {
        knows: { say: `"How long have you known?"`, hint: `{contact.He} didn't put a card in it.`, does: [new Bond('contact', 'v2_ae_ferro', 26), new Name('cunning', 4), writes('Mr. Ferro continues to give every satisfaction.'), did], ends: `"Since the knee," {contact.he} said. "It was my father's knee. I'd told you about it." {contact.He} got two cups down, and there was one spoon. "Nobody's been taken out of a hotel at four in the morning because of him," {contact.he} said. "I can't say that of any of the real ones." You had the ham.` },
        kill: { say: `Have him die, quietly, of a lemon.`, hint: `He couldn't be met then. They'd want to send something to the family.`, does: [new Name('cunning', 6), writes('Mr. Ferro has died. There were eleven of us at the service, and nobody had met him.'), (s) => { makeThing(s.w, 'annex_ferro', 'A photograph of a wreath, for a Mr. Ferro', { owner: s.you, text: 'He dealt in lemons, on Isla Dorada, and was never born.' }); }, new Written('There was a service for a Mr. Ferro, who dealt in lemons, and nobody there had met him.', () => [], { weight: 2, public: true }), did], ends: `It was a pip. There was a service, in a chapel that belongs to somebody's department, and eleven people in grey hats. The chief spoke. He said that he'd never met a braver man. {contact} looked at the ceiling the whole way through. You've got the photograph of the wreath, and there's a pension, in lemons, and it comes to you.` },
        meet: { say: `Send {tale} to be him.`, if: 'tale', hint: `{tale.He}'d enjoy it. That's what would worry you.`, does: [new Bond('tale', 'v2_ae_part', 14), new Name('cunning', 5), writes('Met Mr. Ferro at last. He isn\'t at all what I\'d expected, and there\'s a countess.'), did], ends: `{tale.He} went in a white suit and limped with both legs. It lasted for four hours. The chief has asked {tale.him} back. There's a countess in the file now, with a page to herself, and somebody has been sent to the island in a grey hat to look for her.` },
      },
    },
  },
  memories: {
    v2_ae_asked: '{who} told {you} what it was for, in {yr}, before {you} could be used.', v2_ae_no: '{who} wouldn\'t put an ear to a wall, in {yr}, and it was {your} wall.', v2_ae_nineteen: '{who} held a card the other way up, in {yr}, and {your} child was on a boat by five.',
    v2_ae_wrong: '{who} was on the island in {yr}, in the week that {you} had six days in a fortress.', v2_ae_burned: '{who} left {you} with an empty room and a bed with corners, in {yr}.', v2_ae_lemons: '{who} gave {you} a dealer in lemons, in {yr}, and {you} looked a fool beside a piano.', v2_ae_told: '{who} told {you} who was behind the palm, in {yr}.', v2_ae_boat: '{who} got {you} onto a boat, off Isla Dorada, in {yr}.',
    v2_ae_ear: '{who} was the ear, in {yr}, and {you} had told {who} everything.', v2_ae_porter: '{who} found out for {you} that it was the night porter, in {yr}.', v2_ae_around: '{who} said in {yr} that there\'d be some asking around, for {you}.', v2_ae_drink: '{who} listened to all six days of it, in {yr}, and paid for the drinks.',
    v2_ae_ferro: '{who} made up a man with {your} father\'s knee, in {yr}, and {you} were promoted.', v2_ae_part: '{who} let {you} be Mr. Ferro for an afternoon, in {yr}.',
  },
  after: (_s, ending) => (ending === 'no' ? undefined : ending === 'knows' || ending === 'kill' || ending === 'meet' ? 'There was a dealer in lemons called Ferro, on Isla Dorada, and {you} knew him better than anybody.' : ending === 'roses' || ending === 'buy' ? 'On Isla Dorada they once took the wrong man out of a hotel, and {you} knew the number of the right room.' : 'For one season {you} knew who had dinner with whom, in every hotel on Isla Dorada.'),
});
