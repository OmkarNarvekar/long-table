// The pastor at the house. He wants something, and it isn't what he wanted the last time: the one that he has gone the longest without asking for
// comes first, and he hasn't forgotten what he got (`church:<what>:<how>` in the player's marks). Now and then he only wants the soul.
import { NotePart, ReasonPart } from '../../directors/parts';
import { dateOf } from '../../calendar';
import type { Cast } from '../../director';
import { rankValue } from '../../outfits';
import { has, mark } from '../../scenekit';
import { moveSentiment } from '../../street';
import { he, nm } from '../../text';
import type { World } from '../../types';
import { age, chron, houseMembers, isAlive, P, remember, type Ctx } from '../../world';
import { Plea } from '../formula';
import { allOf, together, type Pieces } from '../pieces';
import { Dread, Name } from '../results';
import { askedAt } from '../scene';
import { linesOf, type Line, type Say } from '../say';
import type { Stage, When } from '../stage';
import { EraCard, Given } from './kit';

const month = (w: World) => dateOf(w.day).m;
const between = (a: number, b: number) => (s: Stage) => dateOf(s.w.day).y >= a && dateOf(s.w.day).y <= b;
/** Can he be asked for all of it, or only for as much as a man on the block can do? */
const big: When = (s) => rankValue(s.you.rank) >= rankValue('capo');
const small: When = (s) => rankValue(s.you.rank) < rankValue('capo');

interface Want {
  /** Whether it could be this month. Always, unless it says. */
  on?: (w: World) => boolean;
  ask: Say;
  /** What a capo says who sees to all of it, and what a man on the block says; and what each is told that he gets for it. */
  all: readonly [say: string, hint: string]; some: Say; someHint: string;
  pin: string; pinHint: string;
  /** For somebody without the money. */
  hands: Say; handsHint: Say;
  ends: { all: Say; some: Say; pin: Say; hands: Say; no: Say };
  /** How he brings it up, the next time that he comes. */
  back: { pay: string; pin: string; carry: string; no: string };
  /** What the paper says of a man who saw to all of it: `{who} {news}.` */
  news: (w: World, he: string) => string;
}
const WANTS: Record<string, Want> = {
  feast: {
    on: (w) => month(w) >= 6 && month(w) <= 8,
    ask: [
      `The feast is next month. The band, the lights over the street, the sausage stands, the statue carried through the neighbourhood with money pinned to her robes: somebody has to pay for it, and somebody has to be seen to, and there is a long list of men who would like to be the second one.`,
      `The feast is four weeks off, and the band wants its money before it will blow a note, on account of last year. The lights are in somebody's cellar, and the somebody has moved. He'd like one person to see to all of it, he said, and he looked round the room for anybody else it might be.`,
      `He's had Our Lady down off her shelf for the feast, and she wants a new hand. That's the cheap part. After that there's the band, and there are forty poles to be rented from a man who knows what month it is.`,
      `He had a list in his breviary, in pencil, for the feast: band, bulbs, fireworks, doctor. The doctor is for the fireworks. It's next month, and so far he has the doctor.`,
    ],
    all: [`"The band, the lights, all of it. And I carry the statue."`, `{all}. The whole neighbourhood will see you under the Madonna.`],
    some: `"The lights over our block. I will see to those."`, someHint: `{all}. Forty bulbs to a string, and a card on the pole with your name on it.`,
    pin: `"I will pin something to the Madonna's robe."`, pinHint: `{pinned}.`,
    hands: [['a man', `"I have no money, Father. I have a back."`], `"I have no money, Father. I have two hands."`],
    handsHint: [['a man', `It costs nothing. The Madonna weighs half a ton, and they carry the statue nine blocks.`], `It costs nothing. There are four hundred peppers to be fried.`],
    ends: {
      all: [
        `You carried the front of the statue up the avenue with the band behind you and the whole neighbourhood on the fire escapes. Old women touched your sleeve as you passed.`,
        `They switched on at nine, and it took half of {borough} off with it. In the dark you stood under Our Lady with eleven other people, and nobody put her down. When the lights came on again there was cheering, and some of it was for you.`,
        `The band had the one march, and played it eleven times, all the way up the avenue. You had the front pole. At the church door somebody's grandmother pinned a dollar on the Madonna, and then, since you were next to her, one on you.`,
      ],
      some: [
        `The lights went up on the Tuesday, forty bulbs to a string, from the fire escape over the bakery to the one across the road, with a card on the pole at the corner. The rain got at the card. Everybody on the block had read it by then, and two of them had asked how you came to have the money.`,
        `Your bulbs went up on the Wednesday, and one of them blew every night at about ten, with a noise like a cork. The children sat up for it. By the third night they'd worked out that it was always the one over your own door.`,
        `The lights stayed up a week after the feast, because the man with the ladder had been paid to put them up and nobody had said anything about down. People sat out under them in their undershirts until one in the morning. There's been a petition to keep them.`,
      ],
      pin: [
        `You pinned {pinned} to the Madonna's robe on the way past. People noticed the size of it. A man behind you said it was too much, and a man behind him said it was too little.`,
        `You pinned {pinned} low down, by the hem, where there was still room. By the time that Our Lady got to the corner the wind had had it, and three boys had gone after the wind.`,
        `You did the pinning yourself, {pinned}, and stuck your thumb, and bled on the hem. An old woman told you that it was the best luck there was. It had been wonderful for her brother, she said, while he lived.`,
      ],
      hands: [
        [['a man', 'a mother living'], `You went under the front pole on the left, between a plumber and a boy of sixteen. She came up off the trestles and leaned, and everybody on the pavement breathed in. Nine blocks. Your mother kissed her own fingers and put them to the robe as it went by, and then to your face. You could not lift your arm until the Thursday.`],
        [['a man', '!a mother living'], `You went under the front pole on the left, between a plumber and a boy of sixteen. She came up off the trestles and leaned, and everybody on the pavement breathed in. Nine blocks. An old woman you did not know kissed her own fingers and put them to the robe as it went by, and then to your face. You could not lift your arm until the Thursday.`],
        ['a man', `Eleven men and you, and the one behind you sang, all of it, in your ear. You went under Our Lady at the church door and came out from under her at the church door, and what there was in between was mostly hats. They've put you down for the same place on the pole next time. It's been worn to fit.`],
        ['!a man', `You fried peppers and sausage on the pavement outside the church from four in the afternoon until the last of the band had gone home. You smelt of it until the Wednesday. All that week people you had never met said good morning to you by name.`],
        ['!a man', `They gave you the stand on the corner, with the oil. You took two hundred and eleven dollars in dimes, and burned your wrist, and a man with a cornet proposed to you twice, the second time with his hat off.`],
      ],
      no: [
        `A man who owns two laundries paid for the band this year, and carried the statue, and was seen to, and won't let anybody forget it. He wept at the corner, where there was a photographer.`,
        `They had half the lights this year, all of them down the other side of the street. Your side sat in the dark. You could see very well from there.`,
        `The undertaker did it. He had his name along the front of the bandstand, and people said that it was in poor taste, and then they took a card.`,
        `They managed with an accordion and a boy with a drum. People danced to it. {fr} stopped you afterwards to tell you how well it had all gone without a band, and he told you again on the Sunday, from the pulpit, not by name.`,
      ],
    },
    back: {
      pay: `He's still talking about the lights at the feast. So is the parish across the avenue, and he likes that best.`,
      pin: `He remembers what you pinned to the Madonna, to the dollar, and he brought it up the way another man would the weather.`,
      carry: `He wanted to know whether you'd got over the feast. You said nearly.`,
      no: `The feast had gone very well, he told you, considering. He didn't say considering what.`,
    },
    news: (w, h) => `carried the Madonna through the neighbourhood at the feast, under lights ${h} had paid for`,
  },
  bell: {
    ask: [
      `The bell has a crack in it. For a year now it's sounded like somebody dropping a bucket down the stairs, and people in the front pews have stopped crossing themselves and started laughing. The foundry will cast another, he said, if it sees some money.`,
      `He wanted to talk about the bell. It was cast by a man who'd drunk the deposit, and last Sunday, at the holiest part, it said “clunk”. He does the noise very well.`,
    ],
    all: [`"Cast a new one, Father. Put the family's name inside."`, `{all}. They'll hear it every hour, in six streets.`],
    some: `"I'll pay for the hanging of it."`, someHint: `{all}. Four men, a pulley, and the street shut for a day.`,
    pin: `"Something towards the rope, Father."`, pinHint: `{pinned}.`,
    hands: `"I have no money, Father. I can pull."`, handsHint: `It costs nothing. It takes nine to lift it, and he has eight.`,
    ends: {
      all: `It came on a truck, in straw, and they rang it the first time on a Thursday, for nobody, to see. It's a deep note, and it goes on longer than you'd think. The family's name is on the inside, where you'd have to be a pigeon to read it.`,
      some: `They had it up by four in the afternoon, with the street shut and forty people telling the four men how. When it rang you were in the middle of a sentence. Most hours you still are. You've learned to wait.`,
      pin: `Your {pinned} went on forty feet of good rope. The boy who rings it went up with it on the first Sunday, about a yard, and had to be talked down.`,
      hands: `Nine of you, on the one rope, backing across the street into the traffic. It went up past the second floor, and the third, turning, with a sparrow on it. When it was in they rang it, and none of you could hear for an hour, and you all shouted at one another how fine it was.`,
      no: `They've wrapped the clapper in a piece of carpet. It tells the hour now like somebody coughing in the next room.`,
    },
    back: {
      pay: `The bell struck while he was still on the step. He put up one finger until it had finished, and then he pointed the finger at you.`,
      pin: `The bell rope is holding, he said. It's good rope. He said it again when he'd sat down.`,
      carry: `The bell hangs a finger out of true, he told you, and nobody is to blame for it, and he looked at your hands.`,
      no: `The old bell struck the hour while he was on the step, all of it, and he made you listen to the end.`,
    },
    news: () => `gave the parish a new bell`,
  },
  boiler: {
    on: (w) => [10, 11, 0, 1, 2].includes(month(w)),
    ask: [
      `The boiler under the church gave out on Tuesday. It's older than he is. At the early Mass, he said, you could see the Gospel coming out of his mouth, and one of the ushers has chilblains.`,
      `They're hearing confessions in mittens. The man has been to look at the boiler, and took his cap off to it, and says that there's nothing to be done for it but money.`,
    ],
    all: [`"A new boiler. Have them start on Monday."`, `{all}. Four hundred warm people, every Sunday, who'll know the reason.`],
    some: [[between(1920, 1955), `"I'll keep it in coal until Easter."`], `"I'll keep it in oil until Easter."`], someHint: `{all}. He'll read it out with the banns.`,
    pin: `"Something towards the heating, Father."`, pinHint: `{pinned}.`,
    hands: `"I have no money. I'll come at five and nurse it."`, handsHint: `It costs nothing. It wants somebody beside it before the early Mass.`,
    ends: {
      all: `They had to take out a wall to get it in. It was lit on the Saturday, and by the sermon on the Sunday there were coats coming off in every pew, and two people were asleep. {fr} looked at them for some time before he went on, and he went on louder.`,
      some: `The truck came every second Thursday, and the man always asked where to send the bill so that the whole step could hear. It was warm right up to the altar rail. Beyond the altar rail it was between {fr} and God.`,
      pin: `It bought three weeks. In the fourth they all sat closer together, and {fr} says that there's been an engagement out of it.`,
      hands: `You were there at five every morning for a week, with a wrench and a candle end. It has a way of stopping when you turn your back. On the Sunday it held, and made a noise all through the Creed like an old man getting out of a chair.`,
      no: `The holy water froze in the stoup, and the altar boys broke it with a heel. By March he'd buried two of the regular ones. He said over both of them that they'd been ill for years, and he said it slowly.`,
    },
    back: {
      pay: `It's so warm in the church now, he said, that he's had to cut the sermon to keep them awake.`,
      pin: `What you gave for the heating had lasted until the second week of Lent. He'd counted.`,
      carry: `The boiler asks after you, he said. It hasn't been the same with the new man.`,
      no: `He'd brought a cough with him. It had been a cold winter in the church, and he sat in the chair by the stove and had the cough, at some length.`,
    },
    news: () => `paid for a new boiler under the parish church`,
  },
  boys: {
    ask: [
      `There are forty boys on the corner with nothing to hit but one another, and there's a basement under the church with nothing in it but hymn books. He'd like a ring down there, he said, and gloves, and somebody to say when to stop.`,
      `Three boys from the parish were brought home by a patrolman this week, one of them twice. He wants a room with a ring in it. If they're going to be hit, he said, he'd like there to be a bell.`,
    ],
    all: [`"A ring, gloves, lockers. And I'll find them a trainer."`, `{all}. Forty boys will know whose gloves they are.`],
    some: `"Six pairs of gloves, Father."`, someHint: `{all}. The good ones, with horsehair in them.`,
    pin: `"Buy them a bag."`, pinHint: `{pinned}.`,
    hands: `"I have no money. I'll come on Tuesdays and keep the time."`, handsHint: `It costs nothing. There's a stool, a bell, and a great many nosebleeds.`,
    ends: {
      all: `The ring went up between the boiler and the hymn books. On the first night the altar boys fought the choir, and the choir won. You've had your eye on one of them since, and so has {fr}, and it isn't for the same reason.`,
      some: `Six pairs, and forty boys, so they go in shifts. Somebody's father came down on the second night to complain about it. He stayed until ten, and asked on the way out if there was a pair in his size.`,
      pin: `They hung the bag from a pipe. It lasted until the Friday, and so did the pipe.`,
      hands: `On Tuesdays you sit on a stool by the ring with a bell and a watch. A boy of nine told you to your face that it had been two minutes and fifty seconds. You looked at the watch. He was right.`,
      no: `They've gone back to the corner. One of them has a hat now, and gets into a car on Fridays. You asked whose car. It isn't anybody's that you know.`,
    },
    back: {
      pay: `One of the boys from the basement had won something, in a hall across the river, and {fr} did you the last round of it with the cake fork.`,
      pin: `The bag has been mended four times, he said. He takes that as a compliment to the boys.`,
      carry: `The boys ask for you on Tuesdays, he said. The man who does it now will let a round go to four minutes.`,
      no: `He had two names to tell you, two of the boys from the corner, and where they were being held. He only thought that you'd like to know.`,
    },
    news: () => `put a boxing ring under the parish church, for the boys`,
  },
  organ: {
    ask: [
      `Mice have had the organ. There's nothing left above middle C, so at the last wedding the bride came up the aisle to something a good deal lower. Her mother has written to the bishop.`,
      `The organist has given notice. He can play round four dead notes, he says, and he can't play round nineteen, and last Sunday, in the quiet part, something ran over his foot.`,
    ],
    all: [`"New pipes, new bellows, the whole instrument."`, `{all}. Every bride in the parish will come up the aisle to it.`],
    some: `"I'll pay for the top half, Father."`, someHint: `{all}. From middle C to wherever it stops.`,
    pin: `"Here. Get a cat."`, pinHint: `{pinned}.`,
    hands: `"I have no money. I'll come and set the traps."`, handsHint: `It costs nothing. There are nineteen notes to get back.`,
    ends: {
      all: `It took the men three weeks, and they found a wedding ring, a sandwich and a hymn book from 1894 inside it. On the first Sunday the organist went on for ten minutes after everybody could have gone home, and nobody went.`,
      some: `You can hear where your money starts. Below middle C it's an old man clearing his throat, and above it, it's Easter.`,
      pin: `They've called the cat Monsignor. It sleeps in the bass pipes and hasn't caught a thing. On the low notes it comes out and looks at people.`,
      hands: `You put down thirty traps on the Friday, with good cheese. On the Sunday they went off one after another, all through the collection. {fr} says that it was the only music there was that morning, and that it was in time.`,
      no: `They sing without it. {fr} starts them off, too high, and they come down to him as they can.`,
    },
    back: {
      pay: `People come in off the street now just for the organ, he said, and some of them have sat down before they notice where they are.`,
      pin: `The church cat had had kittens in the organ, name or no name. He'd brought one along in his hat, in case.`,
      carry: `There hasn't been a mouse in the organ since you, he said. There's a smell, though, somewhere around D.`,
      no: `He hummed you the Ave Maria as the organ does it now. It didn't take him long.`,
    },
    news: () => `gave the parish church a new organ`,
  },
  outing: {
    on: (w) => month(w) >= 3 && month(w) <= 7,
    ask: [
      `The Sisters have sixty children at the home who have never seen a cow. One of them was asked to draw it, and gave it wheels. He wants to take them to a farm for the day, and for that he needs two buses and a great many sandwiches.`,
      `The Sisters have sixty children on the top floor of the home, in this, with two windows that open. He'd like to get them out into a field for a day. He'd like to get the Sisters out too, he said, but one thing at a time.`,
    ],
    all: [`"Buses, lunch, ice cream. And a pony."`, `{all}. Sixty children, who'll all be told whose pony it was.`],
    some: `"I'll stand them the ice cream."`, someHint: `{all}. Sixty children, twice round.`,
    pin: `"Something for the sandwiches, Father."`, pinHint: `{pinned}.`,
    hands: `"I have no money. I'll go along and count them."`, handsHint: `It costs nothing. Sixty out, sixty back.`,
    ends: {
      all: `The pony bit a nun. Everybody agrees that it was the best day that the home has ever had. There are sixty drawings of it in a box in your front hall, and most of them are of the pony, and the rest are of the nun.`,
      some: `Sixty twice is a hundred and twenty. The man with the cart hadn't believed you, and had to send out for more. They came home quiet, and were sick in order of size.`,
      pin: `It was a lot of ham. The Sisters cut it to go round, and what was left over went to the driver, who has asked to be sent for next year.`,
      hands: `You counted sixty on to the buses. At five o'clock you counted sixty-one off. It took until the Thursday to find out whose boy he was.`,
      no: `They were walked round the reservoir instead. One of the girls asked if that was the cow. It was a policeman's horse.`,
    },
    back: {
      pay: `The pony is still asked after at the home, he told you, and is prayed for by name.`,
      pin: `He gave you a card that the children at the home had made. It had a ham on it, in crayon.`,
      carry: `They've kept the extra boy at the home, he said. He serves at the ten o'clock now, and counts things.`,
      no: `He'd brought one of the drawings from the home to show you. The cow still had wheels.`,
    },
    news: () => `sent the sixty children at the Sisters' home to the country for a day`,
  },
  soup: {
    on: (w) => dateOf(w.day).y >= 1930 && dateOf(w.day).y <= 1939 && (month(w) >= 9 || month(w) <= 3),
    ask: [
      `The line for the soup goes round the corner now, as far as the bank, which is shut. He's making it out of bones that he's already made it out of. There are men in that line, he said, who used to be ushers.`,
      `On Monday they fed two hundred in the church basement, and on Friday three hundred and forty. He did the sum for you on the back of his hand. It's mostly water by now, he said. He's blessed it, in case that does anything.`,
    ],
    all: [`"Beef in it, every day, until Easter."`, `{all}. Three hundred people, and most of them can still vote.`],
    some: `"Bread, Father. A month of it."`, someHint: `{all}. From the baker on the corner, who won't ask.`,
    pin: `"Buy some onions."`, pinHint: `{pinned}.`,
    hands: `"I have no money either. I'll hold the ladle."`, handsHint: `It costs nothing. It's four hours on your feet.`,
    ends: {
      all: `There was beef in it by the Wednesday. The line is longer than it ever was, because word gets about, and when you go past it the hats come off all the way down, one after another.`,
      some: `The bread came at six every morning, still hot, so for a month the line began at five. A man who'd once had a shop on the avenue took his with his gloves on. He didn't look at you, and you found something to look at across the road.`,
      pin: `It's surprising how many onions that is. For a week the whole street wept.`,
      hands: `You learned to go down to the bottom of the pot for the ones who had a child with them. So did they. By six o'clock you'd seen the same baby three times.`,
      no: `That Friday it ran out at a quarter to six, with ninety people still outside. Nobody broke anything. They stood there for a while, in case, and then the line went home from the back.`,
    },
    back: {
      pay: `He'd brought you some of the soup in a jar, with a piece of beef in it, to show you.`,
      pin: `The onions for the soup had lasted until the Thursday, he told you, and the smell until the Thursday after.`,
      carry: `They ask for you in the soup line, he said. The boy he has on the ladle now serves off the top.`,
      no: `The soup line goes past your corner these days. You'd seen it. He asked you whether you'd seen it.`,
    },
    news: () => `put beef in the parish soup until Easter`,
  },
  window: {
    ask: [
      `A boy with a good arm has put a ball through Saint Joseph, in the big window, at about the height of the belt. The wind comes in at the hole, and puts out the candles on the one side.`,
      `There was hail, and it's had Saint Joseph, in the big window on the north side. He had a piece in his pocket, in a handkerchief, and he unwrapped it on your table. It was most of an eye.`,
    ],
    all: [`"Do the whole window again. With the family's name at the bottom."`, `{all}. In red, where the sun comes through.`],
    some: `"I'll pay for Saint Joseph."`, someHint: `{all}. As much of him as is gone.`,
    pin: `"Something for the glass, Father."`, pinHint: `{pinned}.`,
    hands: `"I have no money. I'll come and board it up."`, handsHint: `It costs nothing. It's a long ladder.`,
    ends: {
      all: `It was done by an old German with a bad chest, who wouldn't be hurried. When the sun is on it your name lies across the third pew, in red, backwards. People fight over who sits in it.`,
      some: `The new glass doesn't match the old. From the back he looks like a man who's borrowed somebody else's trousers.`,
      pin: `It bought plain glass, so there's a saint up there with a hole in him that you can see the gasworks through. The children like it.`,
      hands: `You went up the long ladder with a board under your arm and the nails in your mouth. {fr} held the bottom of it and prayed, out loud, which didn't help. You wrote the date on the back of the board, for God and the next carpenter.`,
      no: `They've put a tea tray in the hole. It has a steamship on it. From the back pew you'd think that it had always been there, Saint Joseph and the steamship.`,
    },
    back: {
      pay: `At about half past nine the sun puts your name on the third pew, he said, and there'd been words over the seat again.`,
      pin: `He's got used to the plain glass in Saint Joseph, he told you. He can see from the altar whether it's raining.`,
      carry: `Your board is still up in the window. He says that it's the only dry part of the wall.`,
      no: `The tea tray is still in the window, he told you. He'd put the steamship in a sermon.`,
    },
    news: () => `gave the parish church a new window`,
  },
  burial: {
    ask: [
      `An old man has died in a furnished room off {street}, with nobody. The city buries those on a Thursday, in a row, with a number on a stick. {fr} would sooner that it was done properly, and he'd come to see how properly.`,
      `He'd come about the woman who used to sell newspapers outside the church. She'd sat there for thirty years, and on Monday she hadn't. There's no family. There were eleven dollars and a cat, and the cat has been seen to.`,
    ],
    all: [`"A proper Mass, four cars, and a stone."`, `{all}. The street will see who walked behind.`],
    some: `"I'll buy the plot, Father."`, someHint: `{all}. A real one, with a wall on one side.`,
    pin: `"Flowers. Say that they're from a friend."`, pinHint: `{pinned}.`,
    hands: `"I have no money. I'll carry."`, handsHint: `It costs nothing. It's three flights down, and he's short of two.`,
    ends: {
      all: `Four cars, a choir, and a stone with a name on it that had only ever been on a rent book. Sixty people came, because of the cars. By the time that they got to the grave most of them had remembered something nice.`,
      some: `It's over by the wall, out of the wind, next to a judge. {fr} thought that they'd have got along.`,
      pin: `The flowers were bigger than the coffin. There was nobody to read the card but {fr} and the man with the shovel, and they both read it.`,
      hands: `Three flights, with a turn on every landing, and the landlady going down ahead of you and talking about the paint. There were four of you, and {fr}. You've been to funerals with forty cars that were worse attended.`,
      no: `It was the Thursday, then, with the others. {fr} went anyway. He told you the number.`,
    },
    back: {
      pay: `He goes by that stone now and then, he said, the one that you paid for. Somebody has been leaving a cigarette on it. He'd wondered if it was you.`,
      pin: `One of your flowers from the funeral was pressed in his breviary, at the prayers for the dead. He let you see it and shut the book.`,
      carry: `He asked after your shoulder, and whether the landlady's paint had come out of your sleeve.`,
      no: `He mentioned a number, over the coffee. It took you a minute to place it.`,
    },
    news: () => `buried a stranger from the parish, with four cars and a stone`,
  },
  coats: {
    on: (w) => month(w) >= 10 || month(w) === 0,
    ask: [
      `There's a family off {street} with four children and one coat, and they go to school in turns. He'd come about coats. He had a list, with sizes, and it went over the page.`,
      `A girl fainted at the early Mass, and when they undid her jacket it was newspaper inside, back to October. The Sisters have been round the whole school since, feeling collars. They make it thirty-one coats.`,
    ],
    all: [`"Coats for the lot of them. Good ones."`, `{all}. All the one blue, so that you'll know them.`],
    some: `"Put me down for ten."`, someHint: `{all}. With room in the sleeves.`,
    pin: `"One coat, Father. A warm one."`, pinHint: `{pinned}.`,
    hands: `"I have no money. I'll go round and ask for them. People give when I ask."`, handsHint: `It costs nothing. You may want a handcart.`,
    ends: {
      all: `They came in a truck, all the one dark blue, with brass buttons. At half past eight in the morning it looks like a very small navy going by.`,
      some: `Ten coats went out on the Friday, with a hand's breadth to spare in every sleeve. One family sent theirs back, and said that they managed. {fr} left it on their stairs. It's been seen since, on the second girl.`,
      pin: `It was bottle green, for a boy with four brothers. You've seen it since on three of them.`,
      hands: `You went up one side of {street} with a handcart and down the other. You only asked. By four o'clock you had thirty-four coats, a fur and a pair of curtains, and somebody had thrown in the shoes.`,
      no: `They still go to school in turns. You saw the coat go by at half past eight, and at noon you saw it go by the other way with somebody else in it.`,
    },
    back: {
      pay: `Your coats go by at half past eight, and he'd come early to see them from your window. He waved his cup at them.`,
      pin: `The green coat is on the fourth brother now, he told you. It's been let down twice.`,
      carry: `He wanted to know about that fur. A lady had been asking.`,
      no: `The coat went past while he was still on the step. He didn't say anything. He turned round to watch it go.`,
    },
    news: () => `put coats on the children of the parish school`,
  },
  crib: {
    on: (w) => month(w) === 10 || month(w) === 11,
    ask: [
      `The Christmas crib has come up out of the cellar with Saint Joseph's head off. One of the kings hasn't been seen since before the war, and something has eaten the ox. He'd like to do it properly this year.`,
      `He wanted to talk about the Christmas crib. Last year they had a doll for the child, and one of the shepherds was Saint Francis with a tea towel on, and a good many people had noticed.`,
    ],
    all: [`"New ones, Father. Life size. Send to Italy."`, `{all}. They'll come from three parishes to look.`],
    some: `"I'll buy you a Saint Joseph."`, someHint: `{all}. With a head.`,
    pin: `"For the glue, Father."`, pinHint: `{pinned}.`,
    hands: `"I have no money. I'll stand in it myself."`, handsHint: `It costs nothing. Four nights, in a blanket, with a real donkey.`,
    ends: {
      all: `They came on Christmas Eve, in straw, from Genoa, all but the ox. The ox came in February. People filed past from three parishes, and it was generally thought that Saint Joseph had a look of somebody. {fr} has had two letters about it.`,
      some: `He's a foot taller than Our Lady, and looks out over her head at the door, like a man who has left something on the stove. But he has a head, and your name is on the bottom of his foot.`,
      pin: `The glue held until the Epiphany. Then, in the middle of a christening, the head came down. It had been a quiet christening up to then.`,
      hands: `Four nights, in a blanket, with a staff, beside a donkey. On the last of them a child came up close, looked at you for some time, and asked if you were real. You said that you were off at nine.`,
      no: `They did it with a doll. Somebody had given it a hat, against the cold, and it looked like a bookmaker.`,
    },
    back: {
      pay: `He'd had another letter about Saint Joseph in the crib. This one had a photograph of you with it.`,
      pin: `He had an ear in his pocket, Saint Joseph's, in plaster. He put it on your table while he looked for his matches.`,
      carry: `The donkey from the crib had died, he told you. He thought that you'd want to know.`,
      no: `A child had asked him what Our Lord's hat was for, he told you, and he hadn't had an answer.`,
    },
    news: () => `sent to Italy for a new Christmas crib for the parish`,
  },
};
type How = keyof Want['back'];

/** What he came for the last time, and what he got. */
function last(w: World): { want: string; how: How } | undefined {
  const all = Object.entries(w.player.marks ?? {}).filter(([k]) => k.startsWith('church:')).sort((a, b) => b[1] - a[1])[0];
  if (!all) return undefined;
  const [, want, how] = all[0].split(':'); return { want, how: how as How };
}
const since = (w: World, want: string) => w.day - Math.max(-1e6, ...Object.entries(w.player.marks ?? {}).filter(([k]) => k.startsWith(`church:${want}:`)).map(([, d]) => d));
/** The feast comes round every summer. The rest wait until he has been through nearly all the others. */
const now = (k: string) => ({ w }: Ctx): number => {
  if (WANTS[k].on && !WANTS[k].on!(w)) return 0;
  const waited = since(w, k); if (k === 'feast') return waited > 300 ? 8 : 0;
  const longest = Math.max(...Object.keys(WANTS).filter((o) => o !== 'feast' && (!WANTS[o].on || WANTS[o].on!(w))).map((o) => since(w, o)));
  return waited >= Math.min(longest, 3000) ? 1 : 0;
};

const paid = (s: Stage, standing: number, generosity: number, sentiment: number) => {
  const p = s.you; p.standing = Math.min(100, p.standing + standing); p.rep.generosity = Math.min(100, p.rep.generosity + generosity); block(s, sentiment);
};
const block = (s: Stage, n: number) => { if (s.you.outfitId !== null) moveSentiment(s.w, s.you.hood, s.you.outfitId, n, 1); };
const got = (how: How) => (s: Stage) => mark(s.w, `church:${s.x.want}:${how}`);

/** One line of the table, for each thing that he could want. `also`: what else has to be so. */
const each = (of: (q: Want) => Say, also: readonly When[] = []): Line[] => Object.entries(WANTS).flatMap(([k, q]) => linesOf(of(q)).map((l): Line => (typeof l === 'string' ? [[`want:${k}`, ...also], l] : [[`want:${k}`, ...also, l[0]], l[1]])));
const wants: When = 'kind:feast', soul: When = 'kind:confession';
const PIECES: Pieces = {
  come: [
    `{fr} from {parish} came to the house after the eleven o'clock, took his coffee black with three sugars, and admired the [young? children and then the furniture, in that order|furniture, a chair at a time].`,
    `{fr} was on the step at ten past eight, before anybody could think of an excuse, with his hat already off.`,
    `{fr} doesn't come to the house without a reason, and he doesn't come to the reason without cake. There was cake.`,
    `{fr} had met you on {street} by accident twice that week. The third time he came to the house.`,
    `The housekeeper from {parish} telephoned to ask whether you'd be in. Then {fr} came round to see whether it was true.`,
    `{fr} sat down in the good chair with his hat on his knee, and asked after everybody in the house by name, and got two of them wrong.`,
    `It was raining, so nobody could very well leave {fr} on the step. He'd seen that when he picked the day.`,
    `{fr} came at supper time, and said that he wouldn't stay, and had seconds.`,
  ],
  before: Object.entries(WANTS).flatMap(([k, q]) => (Object.keys(q.back) as How[]).map((how): Line => [[wants, (s) => { const l = last(s.w); return l?.want === k && l.how === how; }], q.back[how]])),
  ask: [
    ...each((q) => q.ask, [wants]),
    [soul, `Then he put down his cup and said that he hears things, in his work, and that lately he has heard a few of them about you, and he is not a man who is easily shocked. He asked you, as a friend of the family, to think about your soul while there is time. He asked it twice, and he looked at the ham while he did.`],
    [soul, `A man had died that week with {fr} holding his hand, and had used up most of his breath on you. {fr} wasn't going to say who it was, or what was said. He only thought that you might like to know how it had sounded.`],
    [soul, `The last time that he'd had you on the other side of the screen, he said, it had taken four minutes, and he'd thought even then that it was short. He's there on Saturdays from four until six. He has a cushion.`],
    [[soul, (s) => s.you.kills > 0], `There's a woman who lights a candle at half past six every morning for somebody who isn't coming home. He wouldn't tell you her name. He told you what she spends in a week on candles.`],
    [soul, `He was getting on, he said, and there were three things that he'd like to see to before he went: the drains, the bishop, and you. He'd start with whichever was at home.`],
  ],
};

class Pastor extends EraCard {
  text(c: Ctx, x: Cast) { return `${this.date(c)}${together(this.stage(c, x), 'priest', PIECES, ' ')}`; }
}
export const priest = new Pastor('priest_visit', {
  stamp: 'THE PARISH', art: 'church', formula: new Plea('who', undefined, 6), waits: 60,
  cast: {
    who: new Given({ sex: 'm' }), kind: new ReasonPart(['feast', 'confession']), want: new ReasonPart(Object.fromEntries(Object.keys(WANTS).map((k) => [k, now(k)]))),
    fr: new NotePart(({ w }, x) => { const p = P(w, Number(x.who)); return p ? `Father ${p.last}` : 'The priest'; }),
    young: new ReasonPart({ yes: ({ w }) => w.people[w.player.charId].children.some((id) => { const q = w.people[id]; return isAlive(q) && age(w, q) < 14; }) }, true),
    all: askedAt(600), pinned: askedAt(100), poor: askedAt(300),
  },
  title: [`{fr} comes to the house`, `A visit from the parish`, `{fr} stays for coffee`, [wants, `What the parish needs`], [soul, `A word from {fr}`]],
  words: allOf(PIECES),
  answers: {
    pay: {
      is: 'help', if: wants, cost: 'all',
      say: [...each((q) => q.all[0], [big]), ...each((q) => q.some, [small])], hint: [...each((q) => q.all[1], [big]), ...each((q) => q.someHint, [small])], does: [got('pay')],
      goes: [
        {
          when: big,
          does: [(s) => { paid(s, 3, 3, 6); const p = s.you; chron(s.w, { kind: 'action', text: `${nm(p)} ${WANTS[String(s.x.want)].news(s.w, he(p))}.`, people: [p.id], houses: [p.houseId], weight: 1, public: true }); }],
          ends: each((q) => q.ends.all),
        },
        { does: [(s) => paid(s, 1.5, 2, 3)], ends: each((q) => q.ends.some) },
      ],
    },
    pin: { is: 'half', if: wants, cost: 'pinned', say: each((q) => q.pin), hint: each((q) => q.pinHint), does: [got('pin')], ends: each((q) => q.ends.pin) },
    carry: { is: 'help', if: [wants, small], say: each((q) => q.hands), hint: each((q) => q.handsHint), does: [new Name('honour', 2), (s) => block(s, 3), got('carry')], ends: each((q) => q.ends.hands) },
    no: {
      is: 'refuse', if: wants, say: [['want:feast', `"Let somebody else do it this year."`], `"Ask somebody else, Father."`],
      hint: [['want:feast', `Somebody else will, and be seen to.`], `Somebody else may.`], does: [got('no')], ends: each((q) => q.ends.no),
    },
    promise: {
      is: 'help', if: soul, say: `"I will think about it, Father."`, hint: `Honour, and a priest who will speak well of you.`, does: [new Name('honour', 2)],
      ends: [
        `{fr} blessed you at the door, with two fingers, like a man testing a stove. You have thought about it since, now and then, late at night, and then you have turned the light on.`,
        `Saturday was a good day for it, he said, and there was hardly ever a queue. You've been past twice on a Saturday. There was a light on, and nobody going in.`,
        `He wrote something on a card and gave it to you. It was the prayer that you'd learned when you were seven. You'd have said that you knew it. You didn't know the middle.`,
        `“That's what they all say,” said {fr}, and patted your arm, and took a slice of cake for the road. Most of them had meant it, he said.`,
      ],
    },
    envelope: {
      is: 'half', if: soul, cost: 'poor', say: `"For the poor box."`, hint: `{poor}. He will take it. He may not forget what he heard.`,
      ends: [
        `He took the envelope for the poor box. He looked at you a good while before he put it away, then asked if you would stay for dinner. You did not.`,
        `He weighed it in his hand and didn't open it. “The poor will be very pleased,” he said. “Now, about the other thing.” He was there for another forty minutes.`,
        `He took it, and thanked you for it. It would do a great deal of good, he said, and none of it to you.`,
        `It bought shoes for a family of six. {fr} wrote to tell you so. At the bottom he'd put the hours for confession, and underlined them.`,
      ],
    },
    warn: {
      is: 'refuse', if: soul, say: `"Be careful what you hear, Father."`, hint: `A threat to a priest. Some men in your own house will never forgive it.`,
      does: [new Name('menace', 2), new Name('honour', -8), new Dread('who', 'threatened', 12), (s) => { for (const m of houseMembers(s.w, s.you.houseId)) if (has(m, 'devout') && m.id !== s.you.id) remember(s.w, m.id, s.you.id, { kind: 'wound', act: 'threatened', w: 14 }); }],
      ends: [
        `{fr} put on his hat and left without finishing his coffee. By the evening Mass [a mother living? your mother knew, and|] the Altar Society knew, and a woman you had never met crossed the street to avoid you.`,
        `“I was never any good at that,” said {fr}, and finished his cake. On the Sunday there was a sermon about Herod. He didn't look at you once. Everybody else did.`,
        `He put the cup down very gently, for a man whose hand was shaking, and let himself out. Your name has gone from the list for the altar flowers, and nobody will say who took it off.`,
      ],
    },
  },
  auto: (s) => (s.x.kind === 'confession' ? 'promise' : 'no'),
});
