// The orders that cost money: a little more this month, the lawyers, and the christening.
import { Close, RING } from '../../directors/close';
import { ReasonPart, SumPart } from '../../directors/parts';
import { price } from '../../scenekit';
import { Order } from '../formula';
import { Block, Esteem, HoodHeat, Name, Pay, Slight, Standing } from '../results';
import { addWords } from '../say';
import { askedAt } from '../scene';
import { asker, demand, direct, notMine, order, routed } from './kit';

// ---------------------------------------------------------------- a little more this month

const WHY = [
  'the lawyers have sent another bill, and the lawyers do not take cannoli',
  'the roof of the club leaks on the card table and has to be done before the winter',
  '{ordboss} is burying somebody important, and it will be done properly, with horses',
  'there are widows to be seen to before the holiday, and widows remember',
  'a man at City Hall has put his price up, and there is only the one man',
  'there was a truck, and it was insured, and the fellow who insured it was one of ours',
  '{ordboss} has promised a church a bell, and they have gone and poured the bell',
];
addWords({ ordwhy: (s) => WHY[s.n('need') % WHY.length].replace('{ordboss}', s.p('boss')?.sex === 'f' ? 'the old lady' : 'the old man') });

const kickUp = order('kick_up', {
  mood: 'tense', size: 0.35,
  formula: new Order('capo'),
  every: 15, weight: demand(3.2),
  cast: {
    ...asker(),
    amount: new SumPart(({ w }) => price(w, 120 + Math.round(w.people[w.player.charId].standing * 3))),
    more: new SumPart((_c, x) => Math.round((Number(x.amount) * 1.5) / 10) * 10),
    half: new SumPart((_c, x) => Math.round(Number(x.amount) / 20) * 10),
    need: new ReasonPart(['0', '1', '2', '3', '4', '5', '6']),
  },
  title: ['A little more this month', 'What it comes to', 'Everybody is giving', 'The figure {capo.he} had in mind', 'The family is short', 'It has been a dear year'],
  words: [
    ['routed:1', `{capo.name} found you at the club, took you by the elbow and walked you to the far end of the bar, past the man asleep over the racing form. "This is from {boss.name}, not from me. Don't look at me like that. I'm the mailman." The family is short this month: {ordwhy}. Everybody is giving a little more, and {capo} has a figure in mind for you. {amount}. {capo.He} doesn't say what happens to [a man? a man|anybody] who gives less. {capo.He} orders you a drink instead.`],
    ['!routed:1', `{capo.name} found you at the club, took you by the elbow and walked you to the far end of the bar, past the man asleep over the racing form. "I wouldn't ask if I had a choice. I got no choice." The family is short this month: {ordwhy}. Everybody is giving a little more, and {capo} has a figure in mind for you. {amount}. {capo.He} doesn't say what happens to [a man? a man|anybody] who gives less. {capo.He} orders you a drink instead.`],
    `{capo.name} came to see you at home, which {capo.he} never does, and admired the curtains. {capo.He} had a cup of coffee, and asked for the sugar twice, and then it came out. The family is short: {ordwhy}. It's {amount} from you. "[routed:1?{boss} sets the numbers. I carry them up the stairs|I did the numbers myself. I was up all night]," {capo.he} said. On the way out {capo.he} took another look at the curtains.`,
    `There's a list going round the club, and when it got to you {capo.name} kept hold of the other end of it. The family is short: {ordwhy}. It says {amount} against your name, and it has been written over something smaller that was rubbed out. "[routed:1?{boss} took another look at it|I took another look at it]," said {capo}. "You should be flattered."`,
    [(s) => s.you.wealth > s.n('amount') * 3, `You've been doing well, and you'd thought that nobody had noticed. "God bless you," says {capo.name}. "I mean it. Some of them are starving." The family is short: {ordwhy}. It'll be {amount} from you. [routed:1?{boss} wanted to know who was doing well, {capo.he} says, and {capo.he} had to say somebody.|{capo.He} was lying awake thinking of who was doing well, {capo.he} says, and there you were.]`],
    `"Don't get up," said {capo.name}, and sat down, and moved your cup so that {capo.he} could put {capo.his} elbows on the table. The family is short: {ordwhy}. It's {amount}[routed:1? , and it all goes up to {boss}|]. {capo} had been to nine people before you and heard about nine sick relatives, and {capo.he} told you which ones, so that you wouldn't use the same.`,
  ],
  answers: {
    pay: {
      is: 'do', say: `"Of course. Whatever you need. Don't even say it."`, hint: `{amount}. It is noticed that you did not ask why.`, cost: 'amount',
      does: [new Esteem('capo', 'kicked_up', 5), new Standing(1)],
      ends: [
        `{capo} didn't count it. {capo.He} will count it later, in the car, with the dome light on.`,
        `{capo} put it in an inside pocket with some others, and you could tell from the pocket what kind of week it had been. "You didn't ask," {capo.he} said. "I'm gonna remember who didn't ask."`,
        `It went into a cigar box with a rubber band round it, and {capo} made a tick on the lid. {capo.He} asked if you wanted a receipt. You both enjoyed that.`,
        `{capo} shook your hand with the money in between, and when you got your hand back it was empty. {capo.He} has done this before. {capo.He} was at the next table before you'd sat down.`,
      ],
    },
    more: {
      is: 'more', say: `"Take {more}. And say it's from me, so they spell it right."`, hint: `{more}. {Ordboss} hears the name of the {you.man} who gave more.`, cost: 'more',
      does: [new Esteem('capo', 'kicked_up_more', 8), new Esteem('boss', 'kicked_up_more', 6), new Standing(2), new Name('generosity', 2)],
      ends: [
        `It was in {ordboss}'s hands by Sunday, and your name was said out loud once, at the table, by a {boss.man} who studied the tablecloth the whole time {boss.he} said it. Your name has not been said at that table in a good way before.`,
        [routed, `"More?" said {capo}, and had to sit down and add up the whole list again. {Ordboss} has been told. It came back to you by way of three different people that {boss.he} had said "That one," and nodded.`],
        [direct, `{capo} looked at the money, and then at you, and asked who'd been telling you things. Then {capo.he} put an arm round your neck and walked you the length of the club like that.`],
      ],
    },
    half: {
      is: 'dodge', say: `"I'm short this month. Half now, half in the spring. On my mother."`, hint: `{half} now. Understood by most, remembered by some.`, cost: 'half',
      does: [new Slight('capo', 'came_up_short', 5)],
      ends: [
        `{capo} nodded and wrote nothing down. A {capo.man} like that doesn't write things down. {capo.He} has a head like a ledger and it's got your name in it, in pencil.`,
        `{capo} counted the half out loud, so that the next table could hear where it stopped. "In the spring," {capo.he} said. "That's nice. I'll look out for the birds."`,
        ['a mother living', `{capo} took the half, and left you the bill for the drinks. {capo.He} didn't say a word about the other half. {capo.He} asked how your mother was, since you'd brought her into it.`],
      ],
    },
    squeeze: {
      is: 'do', say: `"Leave it with me. I'll raise it on the street."`, hint: `It comes out of the shops on your street, not out of your pocket. The street will notice, and so will the precinct.`,
      does: [new Block(-3, 3), new HoodHeat(3), new Esteem('capo', 'kicked_up', 4)],
      ends: [
        `Nobody was hurt. A baker who has paid for years was reminded that he does, and a barber learned what a long conversation costs. A man who sells fish cried, which was embarrassing for everybody. {capo} did not ask where it came from. The shops will.`,
        `You went down one side of the street and up the other. The florist paid, and gave you a flower for your coat, and it was a lily. {capo} had the money by Friday. By Saturday the precinct had three letters about you, and one of them was signed.`,
        `It was eleven shops, and you only had to raise your voice in two. The shoemaker put the money on the counter and went on hammering, and he was looking at you and not at the shoe. {capo} said that nobody had ever brought it in so fast.`,
      ],
    },
  },
});

// ---------------------------------------------------------------- the lawyers

const legalFund = order('legal_fund', {
  mood: 'plain', size: 0.25,
  formula: new Order('capo'),
  art: 'court', every: 26, weight: demand(2.4),
  cast: {
    ...asker(),
    amount: new SumPart(({ w }) => price(w, 90 + Math.round(w.people[w.player.charId].standing * 2))),
    twice: new SumPart((_c, x) => Number(x.amount) * 2),
    half: new SumPart((_c, x) => Math.round(Number(x.amount) / 20) * 10),
  },
  title: ['The lawyers', 'A bill from downtown', 'Three hundred words, at a dollar a word', 'The man with the briefcase', 'Somebody has to pay the man'],
  words: [
    `The lawyers have sent the bill for the season. These are the same lawyers who stand up for every one of the men when a case comes round, and who also bill for the pencil. {capo.name} has the list. [routed:1? It is {boss}'s list, copied out by hand.] [a man? Each man's share|Each share] is {amount}. "It ain't a tax," {capo} says. "It's what you pay so that, the day they got you in a courtroom, there's somebody standing next to you in a nice suit."`,
    `"You know what a lawyer had for lunch?" says {capo.name}, and shows you, because it's on the bill. It was lobster, and it was eaten while waiting for a jury. The bill goes round and everybody pays a piece of it. Your piece is {amount}. [routed:1?{boss} has checked the sums, and so has {capo}.|{capo} has checked the sums, twice, on {capo.his} fingers.] "One day it's you on that bench," {capo.he} says. "You'll want that lawyer fed."`,
    `Somebody across town got two years this season when it could have been seven, and this is the bill for the other five. {capo.name} is taking it round the tables. [a man? Each man's share|Each share] is {amount}. [routed:1? The list is {boss}'s, and it has a column for anybody who's late.|The list has a column at the end for anybody who's late.] "You think about which five," {capo.he} says. "You ask me, they'd have been the good ones."`,
  ],
  answers: {
    chip: {
      is: 'do', say: `"Put me down for my share. Spell it right."`, hint: `{amount}. Everybody is giving it. Nobody remembers who gave it.`, cost: 'amount',
      does: [new Esteem('capo', 'lawyers_fund', 4)],
      ends: [
        `{capo} ticked your name without looking up. That small scratch of the pencil is the sound of a {you.man} being counted, and counted in.`,
        `{capo} made a mark against your name and read out the next one. Somebody behind you wanted to know if it came any cheaper for the guilty.`,
        `"That's the first one today that didn't tell me about a leaking roof," said {capo}, and blew on the ink. {capo.He} looked at your name for a moment longer than the others.`,
      ],
    },
    double: {
      is: 'more', say: `"Double. Put me down for double. In ink."`, hint: `{twice}. The men who are in trouble one day will remember who was generous.`, cost: 'twice',
      does: [new Esteem('capo', 'lawyers_fund', 7), new Esteem('boss', 'lawyers_fund', 5), new Name('generosity', 2), new Standing(1)],
      ends: [
        [routed, `"{Ordboss}'s gonna hear about this," {capo} said, and made sure of it, at the right table, in front of the right people, with {capo.his} mouth full.`],
        [direct, `"I'm gonna remember this," {capo} said, and said it again at the right table, in front of the right people, with {capo.his} mouth full.`],
        `{capo} wrote it down, and went over it again so that it showed. Inside the week one of the lawyers had sent you his card. You had never felt paper so thick. It has a number on it for the middle of the night.`,
      ],
    },
    plead: {
      is: 'dodge', say: `"I'm short. Half now, the rest after the holidays."`, hint: `Understood. Not forgotten.`,
      does: [new Pay('half'), new Slight('capo', 'came_up_short', 4)],
      ends: [
        `{capo} wrote your name in a different place on the list. Down at the bottom, where [a man? the men|the ones] who pay later are kept, next to the man who owes for a funeral.`,
        `"After the holidays," said {capo}, and licked the pencil. "Which?" You said Easter. {capo.He} wrote it down under four other Easters.`,
      ],
    },
    refuse: {
      is: 'refuse', say: `"Me? I never needed a lawyer in my life."`, hint: `You will. Everybody does. {capo.He} will remember you said that.`,
      does: [new Slight('capo', 'refused_favour', 12), new Name('honour', -1)],
      ends: [
        `{capo} put away the list without a word. A {you.man} in the outfit who says {you.he} never needed a lawyer has just told the room what {you.he} thinks the rest of them need one for. Somebody coughed. Somebody else crossed himself.`,
        `{capo} put {capo.his} pencil behind {capo.his} ear and looked at you, and people found something to do with their cards. "Good for you," {capo.he} said. "Touch wood." {capo.He} waited until you'd touched the table.`,
      ],
    },
  },
});

// ---------------------------------------------------------------- a christening on Sunday

const christening = order('christening', {
  mood: 'plain', size: 0.3,
  formula: new Order('boss'),
  stamp: 'THE TABLE', art: 'church', every: 40, weight: demand(1.6),
  cast: {
    ...asker(true),
    kid: new Close([RING.grandchildren, RING.children, RING.nephews], { to: 'boss', age: [0, 1], never: [notMine] }),
    modest: askedAt(60), fine: askedAt(200), lavish: askedAt(600),
  },
  title: [`A christening on Sunday`, `Nobody should bring anything`],
  words: [
    `{boss.name}'s {kid.kin} {kid} is being christened at {parish} on Sunday. {capo} passed it down at the club. Everybody will be there, in the good suit, with an envelope. {Ordboss} will notice who isn't. {boss.He} will notice who gave what. {boss.He} will not say a word about either, and by Tuesday every wife in the parish will have the numbers.`,
    `There's a card up at the club with a ribbon on it. {boss.name}'s {kid.kin} {kid} is being christened on Sunday, at {parish}. {capo} stood next to you while you read it. "Eleven o'clock," {capo.he} said. "That don't mean five past." There'll be a table in the hall for the presents, with the cards turned so that they can be read. {Ordboss} has let it be known that nobody should bring anything, and everybody knows what that means.`,
  ],
  answers: {
    modest: {
      is: 'do', say: `"A small envelope. Nothing that embarrasses anybody."`, hint: `{modest}. Correct, and forgotten by Monday.`, cost: 'modest',
      does: [new Esteem('boss', 'christening_gift', 3)],
      ends: `The envelope went into a bowl with thirty others, between a lace handkerchief and a tin of anchovies. Nobody could tell which was yours. That was the idea. That was also the trouble.`,
    },
    fine: {
      is: 'do', say: `"A proper gift. A silver cup, with the date, engraved."`, hint: `{fine}. The kind of gift that is put on the sideboard where visitors see it.`, cost: 'fine',
      does: [new Esteem('boss', 'christening_gift', 6), new Standing(1)],
      ends: `The cup went on the sideboard, between the Madonna and the photograph of the old country, where every visitor will see it for the next forty years, and some will pick it up to look at the price on the bottom.`,
    },
    lavish: {
      is: 'more', say: `"Something they'll talk about at the wake."`, hint: `{lavish}. It will be remembered, and by the men who gave less.`, cost: 'lavish',
      does: [new Esteem('boss', 'christening_gift', 10), new Standing(3), new Name('generosity', 2)],
      goes: [
        { when: routed, odds: 0.35, does: [new Slight('capo', 'outshone', 5)], ends: `{boss} held the baby up to the light and said the name of the family, and then looked down the church until {boss.he} found you. {capo}, two pews ahead, never turned around. {capo.His} neck went red above the collar. {capo.He} hasn't mentioned it. It will be a long winter, and a cold one.` },
        { ends: `The baby was baptised in front of the biggest cup in the church, and the priest had to move the candles. {boss} put {boss.his} hand on your shoulder on the steps and kept it there a second longer than {boss.he} needed to, and every man within thirty feet saw the second.` },
      ],
    },
    skip: {
      is: 'refuse', say: `"I can't be there. Something came up."`, hint: `{Ordboss} does not say a word. That is the worst part.`,
      does: [new Slight('boss', 'skipped_christening', 8), new Slight('capo', 'skipped_christening', 6)],
      ends: `The church was full. Your empty place was noticed by a {boss.man} who does not look like {boss.he} notices things. Nobody mentioned it at the table on Sunday, and you were not asked to pass the bread. You were not asked to pass anything.`,
    },
  },
});

export const MONEY_ORDERS = [kickUp, legalFund, christening];
