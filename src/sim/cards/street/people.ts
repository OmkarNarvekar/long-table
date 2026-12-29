// The people of the block: a fighter, a hard winter, a friend from the old days, and a man on a box.
import { Close, RING } from '../../directors/close';
import { costs, scenes } from '../scene';
import { NotePart, ReasonPart } from '../../directors/parts';
import { dateOf } from '../../calendar';
import { inLife, year } from '../../scenekit';
import { nm, numberWord } from '../../text';
import { isAlive } from '../../world';
import { EVENT, Plea } from '../formula';
import { Neighbour, Office } from '../people';
import { Block, Bond, Dread, Esteem, Gain, Heat, HoodHeat, Name, Owes, Pay, Works, Written, Wound } from '../results';

const scene = scenes({ stamp: 'THE STREET', art: 'street' });

// ---------------------------------------------------------------- the boxer

const boxer = scene('boxer', {
  mood: 'tense', size: 0.45,
  formula: EVENT,
  stamp: 'THE FIGHT', art: 'ring', every: 60, weight: (s) => (inLife(s.you) && year(s.w) < 1990 ? 1.3 : 0), needs: ['people of his own'],
  cast: { boy: new Neighbour({ sex: 'm', age: [18, 26] }), cost: costs(2000) },
  title: `{boy} can fight`,
  words: `{boy.name}, from the block, has won eleven fights at the athletic club on {street}, nine before the third round, and he eats raw eggs and talks to his hands. A manager from downtown wants him for a card at the Garden, against a man who is supposed to win. The people who decide who is supposed to win have asked your people, through a friend, whether {boy} could be talked into going down in the sixth. There'll be {stx3.cost} on the other man, and some of it could be yours.`,
  answers: {
    fix: {
      say: `"Tell him to go down in the sixth. He'll be looked after. Tell him that."`, hint: `Money: about {cost}. The boy will do what he is told. He will know.`,
      does: [new Gain('cost'), new Wound('boy', 'shamed', 14), new Block(-2, 1)],
      ends: `{boy} went down in the sixth, from a punch a man in the third row said wouldn't have knocked over his grandmother. The crowd booed him out of the building and somebody threw a shoe. He took the envelope. He hasn't fought since. He drives a truck now, and when he sees you on the street he crosses it, and looks at the pavement.`,
    },
    clean: {
      say: `"He fights to win. And we put our money on him."`, hint: `He might win. He might not. Either way, the block will love you for it.`,
      goes: [
        { odds: 0.35, does: [new Gain('cost'), new Block(6, 0), new Esteem('boy', 'stood_up', 14), new Written(`{boy.full} of {hood} knocked out the favourite at the Garden.`, 'boy', { weight: 2, public: true })], ends: `{boy} knocked him out in the fourth. The people who decide who is supposed to win were not pleased, and said so, through a friend, who was sweating. You had money on the boy at eight to one. The block carried him down {street} on their shoulders at two in the morning, and the bars stayed open until it got light.` },
        { does: [new Esteem('boy', 'stood_up', 8), new Pay('cost', 4)], ends: `He lost on points, on his feet, with his face cut open, after ten rounds nobody who saw them will forget. You lost your money. The people who decide who is supposed to win sent word that they were disappointed in your answer. The boy came by the club afterwards, holding a steak to his eye, to thank you for letting him fight.` },
      ],
    },
    buy: {
      say: `"Buy his contract. He fights for us now, and we decide."`, cost: 'cost', hint: `{cost}. A fighter of your own: a business, a pleasure, a responsibility.`,
      does: [new Owes('boy', 'gave_work', 12)],
      goes: [
        { odds: 0.5, does: [new Gain('cost', 0.5), new Block(5, 0), new Written(`{boy.full}, a fighter out of {hood} managed by {you.full}, won at the Garden.`, 'boy', { weight: 2, public: true })], ends: `He won at the Garden in the eighth, and then twice more. The whole block came to the fights in a bus you hired, with sandwiches. You've made back the contract twice over, and the boy calls you "boss" in a way that has nothing to do with business.` },
        { ends: `He lost at the Garden, honest, to a better man, and you lost the money you had on him. He fights the small cards now, and wins more than he loses, and the block still comes. It costs you. You mind less than you figured you would.` },
      ],
    },
  },
});

// ---------------------------------------------------------------- the blizzard

const blizzard = scene('blizzard', {
  mood: 'warm', size: 0.5,
  formula: EVENT,
  stamp: 'THE WEATHER', art: 'street', every: 72, weight: (s) => { const m = dateOf(s.w.day).m; return m === 11 || m <= 1 ? 3 : 0; }, needs: ['people of his own'],
  cast: { cost: costs(400) },
  title: `The snow`,
  words: `It has snowed for two days and the city has stopped. The trucks can't get up {street}, the {stfuel} man won't come, and on the top floors the old people are burning chairs. Somebody's grandfather is burning his own wedding bed. Your people have trucks with chains, and a warehouse.`,
  answers: {
    coal: {
      say: `"Send the trucks. Every building on the block, free."`, cost: 'cost', hint: `{cost}. The whole block warm, and knowing why.`,
      does: [new Block(7, 0), new Name('generosity', 3)],
      ends: `Your trucks went up the block with chains on their wheels and men on the back with shovels, and every cellar on {street} got its {stfuel}. An old woman on the top floor of number nine sent down a jar of something she'd been saving since the old country. Nobody has opened it. It's still on the shelf at the club, and the boys won't touch it.`,
    },
    sell: {
      say: `"Sell it. At a price the weather deserves."`, hint: `Money. People pay what they must in a blizzard, and remember what they paid.`,
      does: [new Gain('cost', 1 / 1.5), new Block(-6, 2), new Name('generosity', -3)],
      ends: `People paid. They paid in cash and in rings and in promises, at three times the usual price, and they were warm. When the snow melted they remembered what they'd paid. They'll remember it at your funeral.`,
    },
    none: {
      say: `"Everybody looks after their own."`, hint: `Nothing. A cold week.`,
      does: [new Block(-1, 0)],
      ends: `The snow stopped on the third day. Two old men on the top floors of the next block didn't make it through. The church bell rang for them on Sunday, and the whole block looked at the men standing in front of the club, in their good coats, smoking.`,
    },
  },
});

// ---------------------------------------------------------------- the old friend

const oldFriend = scene('old_friend', {
  mood: 'warm', size: 0.4,
  formula: new Plea('friend', undefined, 10),
  stamp: 'AN OLD FRIEND', art: 'bar', every: 48, weight: 1.4,
  cast: {
    friend: new Neighbour({ also: (q, c) => { const p = c.w.people[c.w.player.charId]; return q.sex === p.sex && Math.abs(q.born - p.born) <= 3 * 365.25 && q.wealth < 300; } }),
    cost: costs(300),
    boy: new Close([RING.children], { to: 'friend', sex: 'm', age: [12, 25], optional: true }),
    brood: new ReasonPart(Object.fromEntries([2, 3, 4, 5, 6].map((n) => [numberWord(n), ({ w }, x) => w.people[Number(x.friend)].children.filter((k) => isAlive(w.people[k]) && w.day - w.people[k].born < 18 * 365).length === n])), true),
  },
  title: `{friend} from the old block`,
  words: [
    `{friend.name} grew up two doors down from you. You stole apples together, and got beaten for it together, same afternoon, same belt. {friend.He} came into the club today in a coat that was good ten years ago and stood at the bar, not ordering, until you noticed {friend.him}. {friend.He} lost {friend.his} job at the plant in the spring. [brood? {friend.He} has {brood} kids.|] {friend.He} isn't asking for money. {friend.He} is asking if you know anybody. Everybody knows what that means.`,
    `{friend.name}, who once took a beating that was meant for you and never said a word, has been drinking. You can see it in {friend.his} hands. {friend.He} wants to borrow money and won't say what for, and is too proud to lie about it, which makes it worse.`,
    ['boy', `{friend.name} is {friend.role} now, and has stayed honest, which is more than either of you figured. {friend.His} {boy.kin} {boy} got picked up for something stupid. {friend.He} hates coming to you. {friend.He} came anyway, in {friend.his} Sunday suit.`],
  ],
  answers: {
    work: {
      is: 'help', say: `"Come see me Monday. I got something for you."`,
      hint: [['in the life', `A job at one of your places. A friend in your debt; also a friend in your business.`], ['!in the life', `A job through somebody you know.`]],
      does: [new Owes('friend', 'gave_work', 16), (s) => { if (inLife(s.you)) new Works('friend', 'clerk').run(s); }, new Bond('friend', 'grew_up_together', 8)],
      ends: `{friend} started on Monday at a place you have an interest in, in a job that's mostly honest. {friend.He} is good at it. On {friend.his} first payday {friend.he} brought a bottle of {drink} to the club and the two of you drank it in the back, and talked about the apples, and the belt, and whose father had the worse arm.`,
    },
    money: {
      is: 'help', say: `"Here. And don't insult me by paying it back."`, cost: 'cost', hint: `{cost}.`,
      does: [new Owes('friend', 'favour', 12)],
      ends: `{friend} put the money in {friend.his} inside pocket and held your hand a second longer than a handshake needs. {friend.He} paid it back anyway, eight months later, every cent, in an envelope with a note that said only "Apples."`,
    },
    no: {
      is: 'refuse', say: `"I wish I could. Times are tough, you know how it is."`, hint: `A lie, and you both know it.`,
      does: [new Wound('friend', 'turned_away', 12)],
      ends: `{friend} said {friend.he} understood, and finished {friend.his} beer, and left. Later you heard {friend.he} went to somebody else, somebody worse. You didn't ask who. You knew.`,
    },
  },
});

// ---------------------------------------------------------------- a reformer on a box

/** Father Somebody, or somebody who teaches. */
class Preacher extends Office { constructor() { super(['priest', 'teacher'], { age: [24, 75], life: false, also: (q) => q.role !== 'priest' || q.sex === 'm' }); } }

const reformer = scene('reformer', {
  mood: 'plain', size: 0.4,
  formula: EVENT,
  stamp: 'THE STREET', art: 'paper', every: 60, weight: (s) => (inLife(s.you) ? 1.2 : 0),
  cast: {
    who: new Preacher(), cost: costs(400),
    name: new NotePart(({ w }, x) => { const q = w.people[Number(x.who)]; return q.role === 'priest' ? `Father ${nm(q)}` : `${nm(q)}, who teaches at the school,`; }),
    short: new NotePart(({ w }, x) => { const q = w.people[Number(x.who)]; return q.role === 'priest' ? `Father ${q.last}` : nm(q); }),
  },
  title: `{short}`,
  words: [
    `{name} has been standing on a box at the corner of {street} every evening this month, shouting about the gambling and the shylocks and the men in good coats who own the neighbourhood. At first people laughed. This week forty of them stood and listened, and a fellow from the {stpaper} was taking notes, and the box is a better box now, with a flag.`,
    `{name} has printed a pamphlet with a map of the neighbourhood on it and little black crosses: the card rooms, the bookmakers, the club. Children are handing it out at the subway for a penny. One of the crosses is sitting right on your front door, and it's a nice cross, neatly done.`,
  ],
  answers: {
    fund: {
      say: `"Give to the cause. Generously. Anonymous, but not too anonymous."`, cost: 'cost', hint: `{cost}. Hard to denounce a man who paid for your soup kitchen.`,
      does: [new Name('generosity', 2), new Owes('who', 'favour', 6)],
      goes: [
        { odds: 0.7, ends: `The soup kitchen at the settlement house has a new stove and a new roof. {short} preaches against the price of coal now, and the landlords, and doesn't come to your corner any more. Your corner is grateful. The soup is much improved.` },
        { does: [new Heat(3)], ends: `{short} took the money, thanked you from the box, by name, to a crowd, and went right on preaching. The black cross on the map is now a bigger cross, with your name beside it. You paid for the ink.` },
      ],
    },
    scare: {
      say: `"Somebody ought to explain to this person how dangerous the streets are at night."`, hint: `It usually works. When it does not, it is in the newspapers.`,
      does: [new Dread('who', 'threatened', 14)],
      goes: [
        { odds: 0.55, does: [new Block(-2, 4)], ends: `Two men in good coats stood on either side of the box for an evening, not saying anything, eating peanuts. The next evening there was no box. {short} keeps to the parish hall now, and speaks about the weather.` },
        { does: [new Heat(8), new HoodHeat(6), new Block(-5, 2)], ends: `The newspapers had it by Thursday: threats against a reformer on {street}. There was a photograph of the box, and a bigger crowd, and two detectives from downtown standing at the back of it with their hats on, looking at the club.` },
      ],
    },
    wait: {
      say: `"Let them talk. Nobody ever shut down a card room with a speech."`, hint: `True, mostly. The talk goes on.`,
      does: [new HoodHeat(2)],
      ends: `The talking went on all summer. In the autumn it rained, and the crowds got smaller, and then it was cold, and there was only {short} and the box and three old women, and one of them was asleep. Come spring, there'll be talking again. There's always talking.`,
    },
  },
});

export const PEOPLE_CARDS = [boxer, blizzard, oldFriend, reformer];
