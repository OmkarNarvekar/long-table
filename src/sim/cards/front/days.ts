// What happens in a place that is two places: the trouble, and the comedy, of a curtain with a shop on one side of it.
import { ReasonPart } from '../../directors/parts';
import { keptAt } from '../../places/kept';
import { EVENT, Kindness, Plea } from '../formula';
import { Neighbour, Office } from '../people';
import { Bond, Esteem, Heat, Name, Slight, Wound } from '../results';
import { askedFor, scenes } from '../scene';
import { backed, Crossed, FrontPart, Hurts, KeeperOf, Marks, Rests } from './kit';

const scene = scenes({ stamp: 'THE FRONT', art: 'door', needs: ['a front and a back'] });

const curtain = scene('front_curtain', {
  mood: 'light', size: 0.25, every: 60, weight: 1.6, formula: EVENT,
  cast: { place: new FrontPart(backed('tables')), who: new KeeperOf(), gran: new Neighbour({ sex: 'f', age: [58, 90], life: false }), won: askedFor(60) },
  title: 'She was looking for somewhere to wash her hands',
  words: `{gran.full} went through the curtain at {place} on Thursday, to wash her hands. She was in there for two hours. {who} thought that she'd been taken ill, and then {who.he} thought that she'd seen something and fainted, and then she came out with {won} in her glove. She wants to know if it's every Thursday. She has two friends.`,
  answers: {
    chair: {
      say: `"Give her a chair with a cushion."`, hint: `Three old women at the table. Nobody will ever believe a word against the place.`,
      does: [new Bond('gran', 'was_there', 8), new Hurts(-0.08, -8)],
      ends: `They come at two, in hats, and they buy something first, because it would be rude not to. The men at the table have stopped swearing. {gran} cheats, but only against people who can afford it.`,
    },
    pay: {
      say: `"Let her keep it. And hang a sign on the other door."`, hint: `She'll tell everybody that she had a lovely time, and nobody where.`,
      does: [new Esteem('gran', 'listened', 5)],
      ends: `The sign says WASHROOM, with an arrow. {gran} followed the arrow on the next Thursday, and stood in there for a time, and came out again and said to {who} that it wasn't the same.`,
    },
    bar: {
      say: `"Tell her there's nothing back there."`, hint: `She'll know that it's a lie. She has the glove.`,
      does: [new Slight('gran', 'turned_away', 6), new Hurts(0, 4)],
      ends: `{who} told her that it was only sacks. {gran} said that she'd beaten a sack with a pair of nines. She buys her things on the next street now, and she's told her friends about the sacks.`,
    },
  },
  auto: 'pay',
});

const hats = scene('front_hats', {
  mood: 'tense', size: 0.4, every: 54, weight: 1.4, formula: EVENT,
  cast: { place: new FrontPart((k) => k.left > 1), who: new KeeperOf(), man: new Office(['clerk', 'official', 'patrolman'], { age: [24, 66], life: false }), cost: askedFor(90) },
  title: 'Eleven hats',
  words: `{man.name} has been to look at the drains at {place}, for the city. The drains are very good. On the way out {man.he} stopped by the hooks and counted the hats, and there were eleven, and in the shop there was one customer, and she was wearing hers. {man.He} has written something down. {who} saw that it was a number.`,
  answers: {
    pay: {
      say: `Send something round for {man.his} trouble with the drains.`, cost: 'cost', hint: `{cost}. {man.He} may come to look at the drains quite often.`,
      does: [new Crossed('Gave an inspector something for not counting hats.', 'man'), new Esteem('man', 'did_business', 6)],
      ends: `{man} was surprised at how much a drain could be worth. The report says that they're the best on the street. {who} has moved the hooks.`,
    },
    talk: {
      say: `"They're for sale."`, hint: `It goes by how cunning you are, and by how straight you can keep your face.`,
      goes: [
        { odds: (s) => 0.3 + s.you.skills.cunning * 0.03, does: [new Name('cunning', 3)], ends: `You sold {man.him} one. It was somebody's best grey felt, and it suited {man.him}. The somebody walked home bareheaded in the rain, and has forgiven you, more or less.` },
        { does: [new Marks(), new Hurts(0, 5)], ends: `{man} turned one over and read out the name inside it, and then the next one. {man.He} knew two of them. There's a mark on the licence, and it says "hats".` },
      ],
    },
    rest: {
      say: `Keep the back dark until {man.he} has forgotten.`, hint: `Two months with nothing in the back.`,
      does: [new Rests(60)],
      ends: `{man} came again on the Tuesday, and on the Friday, and there wasn't a hat in the place. By the third time {man.he} was a customer.`,
    },
  },
  auto: 'rest',
});

const sums = scene('front_sums', {
  mood: 'plain', size: 0.35, every: 72, weight: 1.2, formula: new Plea('who', undefined, 9),
  cast: { place: new FrontPart((k) => !k.own && k.full > 0.35), who: new KeeperOf(), cost: askedFor(180) },
  title: '{who} has done the sums twice',
  words: `{who.full} waits until {place} has shut, and then {who.he} puts a book in front of you. It's the shop's. {who.He} has ruled the lines {who.self}. "I know what it's for," {who.he} says. "I'm not a child. But it's making money. People come here for what I sell them." {who.He} wants a second pair of hands, and a proper sign, and for the men in the back to use the yard.`,
  answers: {
    yes: {
      is: 'help', say: `"All right. All three."`, cost: 'cost', hint: `{cost}. More people will come, and they'll see fewer of the others.`,
      does: [new Hurts(-0.2, -10)],
      ends: `The sign went up on a Saturday. {who} stood across the street to see if it was straight, and went on standing there after it was. The men use the yard. One of them holds the gate for the women with baskets.`,
    },
    yard: {
      is: 'half', say: `"They can use the yard. The rest will have to wait."`, hint: `Free. It's the thing that {who.he} wanted least.`,
      does: [new Hurts(-0.04, -4)],
      ends: `"The yard, then," said {who}, and wrote it down as if it had been a sum of money.`,
    },
    no: {
      is: 'refuse', say: `"It's a curtain with a shop in front of it. Don't forget which."`, hint: `Free, today.`,
      does: [new Hurts(0.06, 5)],
      ends: `{who} closed the book. {who.He} still says good morning to people, but {who.he} has stopped asking after their mothers, and it turns out that it was that they came for.`,
    },
  },
  auto: 'yard',
});

const nose = scene('front_nose', {
  mood: 'dark', size: 0.45, every: 60, weight: 1.5, formula: EVENT,
  cast: { place: new FrontPart((k) => !!k.racket && !backed('drink')(k)), who: new KeeperOf(), man: new Neighbour({ sex: 'm', age: [24, 62], life: false }), cost: askedFor(110) },
  title: 'He came out through the shop',
  words: `There was a disagreement in the back of {place}, and {man.name} lost it. He should have gone out by the yard. He came out through the curtain, with a handkerchief to his face, at half past eleven in the morning, and there were six women in the shop. Nobody spoke. He leaned on the counter to get his breath, and then he said good morning, and left. {who} has been washing the same piece of counter ever since.`,
  answers: {
    doctor: {
      say: `Send a doctor to him, and a word of apology to all six.`, cost: 'cost', hint: `{cost}. Six women who were told that it was an accident, by somebody with flowers.`,
      does: [new Bond('man', 'was_there', 9), new Hurts(0, -3)],
      ends: `It was the shelf, everybody says. That shelf has been loose for years. {man}'s nose has set a little to the left, and he says that it's an improvement.`,
    },
    rule: {
      say: `"Nobody lays a hand on anybody back there again."`, hint: `Free. Some of the men will think that you've gone soft.`,
      does: [new Esteem('who', 'stood_up', 8), new Name('menace', -2), new Hurts(0.05, 3)],
      ends: `You said it to all of them, in the back, with the door shut, and quietly. {who} heard it through the curtain. {who.He} has stopped washing the counter.`,
    },
    nothing: {
      say: `"They've all seen a nose before."`, hint: `Free. They have, and they've got husbands to tell.`,
      does: [new Wound('man', 'not_there', 8), new Hurts(0.18, 9), new Heat(3), new Name('menace', 2)],
      ends: `Four of the six buy their things somewhere else now. The other two come in more than they did, and look at the curtain.`,
    },
  },
  auto: 'rule',
});

const table = scene('front_table', {
  mood: 'warm', size: 0.3, every: 66, weight: 1.2, formula: new Kindness('who', 9),
  cast: { place: new FrontPart(), who: new KeeperOf(), cost: askedFor(70), hot: new ReasonPart({ yes: ({ w }, x) => (keptAt(w, x.place)?.marks ?? 0) > 0 }, true) },
  title: 'It\'s the only big table on the street',
  words: `{who.full} has something to ask you, and {who.he} has asked it to the till first, for practice. It's {who.his} name day on Sunday week. There'll be forty people, and {who.he} has nowhere to put them, and there's a very big table in the back of {place}. [hot? The last forty people to come through that curtain had a warrant.|Nobody has ever eaten off it.] {who.He}'d want it for the whole day.`,
  answers: {
    come: {
      is: 'give', say: `"Take the table. I'll bring the wine."`, cost: 'cost', hint: `{cost}, and a Sunday with nothing in the back.`,
      does: [new Rests(12), new Hurts(-0.12, -10)],
      ends: `There were sixty, and a violin. Half the street has eaten in there now, and seen for itself that it's only a room with a table in it. {who} made a speech about you that had very little in it that was true, and people clapped.`,
    },
    lend: {
      is: 'give', say: `"It's yours until midnight."`, hint: `A Sunday with nothing in the back.`,
      does: [new Rests(12), new Hurts(-0.06, -6)],
      ends: `By midnight they'd put it back as it was, with the chairs in the right places and the ashtray in the middle. Somebody had left a piece of cake in the drawer where the cards go.`,
    },
    no: {
      is: 'hurt', say: `"Not that table."`, hint: `It has a lot of money coming to it on a Sunday.`,
      ends: `They had it in the street, in two sittings, and it rained on the second. {who} sent you a plate. There was a wet napkin over it, folded very neatly.`,
    },
  },
  auto: 'lend',
});

const bun = scene('front_beat', {
  mood: 'light', size: 0.3, every: 60, weight: 1.3, formula: EVENT,
  cast: { place: new FrontPart(), who: new KeeperOf(), cop: new Office(['patrolman'], { age: [20, 58] }), cost: askedFor(80) },
  title: 'Every day at ten past eleven',
  words: `{cop.name} walks past {place} every day, and for three weeks now {cop.he} has come in. {cop.He} buys one small thing, and pays for it, and eats it or puts it in {cop.his} pocket, and looks at the curtain. {who} thinks that {cop.he} knows. {who.He} also thinks that {cop.he} might only be shy.`,
  answers: {
    ask: {
      say: `Have {who} ask {cop.him} straight out what {cop.he} wants.`, hint: `It could be either.`,
      goes: [
        { odds: 0.6, does: [new Bond('cop', 'was_there', 6), new Hurts(-0.04, -5)], ends: `{cop.He} went as red as a lamp. It was {who} that {cop.he} had been looking at. The curtain is just behind {who.him}. {cop.He} still comes in at ten past eleven, and {who} has begun to keep something back.` },
        { does: [new Marks(), new Heat(3)], ends: `{cop.He} said that {cop.he} wanted to see what was behind the curtain, since {who.he} was asking. There's a mark on the licence. {who} says that at least now {who.he} knows.` },
      ],
    },
    envelope: {
      say: `Put something in the bag with it.`, cost: 'cost', hint: `{cost}. If {cop.he} knew, {cop.he}'ll keep it. If {cop.he} didn't, {cop.he} does now.`,
      does: [new Crossed('Put money in a policeman\'s bag, under the paper.', 'cop')],
      ends: `{cop.He} came back in ten minutes with the bag, and looked at {who}, and looked at the curtain, and went out again with the bag. {cop.He} comes in at ten past eleven on the first of the month.`,
    },
    leave: {
      say: `"Sell it to {cop.him}. It's a shop."`, hint: `Free. A policeman who buys things is good for a shop.`,
      does: [new Hurts(-0.03, -3)],
      ends: `{who} sells {cop.him} one a day, and doesn't look at the curtain, and gets a stiff neck from it. By the winter {cop.he} has put on nine pounds.`,
    },
  },
  auto: 'leave',
});

export const DAY_CARDS = [curtain, hats, sums, nose, table, bun];
