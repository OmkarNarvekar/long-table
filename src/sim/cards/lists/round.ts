// The shopkeepers on a round, and what goes on between them and whoever comes for the envelope.
import { SumPart } from '../../directors/parts';
import { isAlive, P } from '../../world';
import { Close, RING } from '../../directors/close';
import { payer } from '../../lists';
import { EVENT, Offer, Plea } from '../formula';
import { Rival } from '../people';
import { Bond, Dread, Esteem, HoodHeat, Name, Slight } from '../results';
import { askedFor, scenes } from '../scene';
import { AskedFor, CaughtUp, LetOff, Off, Pays, ShopOf, Talked, Trade, Warms } from './kit';

const scene = scenes({ stamp: 'THE ROUND', art: 'street', needs: ['shopkeepers who pay him'] });

const brick = scene('round_brick', {
  mood: 'tense', size: 0.4, every: 42, weight: 3.1, formula: EVENT,
  cast: { who: new Pays('round'), shop: new ShopOf(), cost: askedFor(55) },
  title: '"So what am I paying for?"',
  words: `Somebody put a brick through the window of {shop} on Saturday night. {who.name} has brought you the brick. {who.He} has carried it nine blocks in a paper bag, and {who.he} puts it on your table, next to your coffee, and takes the bag off it so that you can see. "Every month I pay so this doesn't happen," {who.he} says. "Every month! So you tell me. What is this?" It is a brick. {who.He} would like to know what {who.he} has been paying for.`,
  answers: {
    glass: {
      say: `"The glass is on me. It goes in today."`, cost: 'cost', hint: `{cost}. It's what they pay for, and nobody ever gets it.`,
      does: [new Warms(22), new Talked(6), new Name('honour', 1)],
      ends: `The glazier came at two and did it in an hour, and wouldn't take anything from {who}, who tried. By the evening half the street had been in to look at the window. One of them has asked, in a general way, what you do about roofs.`,
    },
    find: {
      say: `Find out whose brick it is.`, hint: `It goes by your nerve and your cunning. The whole street is waiting to see.`,
      goes: [
        { odds: (s) => 0.3 + (s.you.skills.nerve + s.you.skills.cunning) * 0.018, does: [new Warms(16, 8), new Talked(4, 9), new Name('menace', 2)], ends: `It was a boy called Augie, who is sixteen, and had been told by {who} in front of a girl to pull his trousers up. He paid for the glass out of his own wages, a little at a time, and he has to go in every Friday and say good evening while he does it. The trousers are up.` },
        { does: [new Warms(-8), new Talked(-3, -5)], ends: `You asked eleven people. Nine of them hadn't seen anything, and two had seen each other. {who} put a board up, and wrote OPEN on it, and spelled it right the second time.` },
      ],
    },
    shrug: {
      say: `"It could have been two bricks."`, hint: `Free. They'll be more afraid of you, and they'll like you less.`,
      does: [new Warms(-18, 14), new Slight('who', 'turned_away', 6), new Name('menace', 1)],
      ends: `{who} picked the brick up again, and looked at it, and at you. {who.He} took it home. It holds the back door open now, and the men who come for the envelope have to step over it.`,
    },
  },
  auto: 'glass',
});

const second = scene('round_second', {
  mood: 'tense', size: 0.55, every: 60, weight: 2.4, formula: EVENT,
  cast: { who: new Pays('round', (x) => x.ask > 0), other: new Rival({ sex: 'm', age: [20, 60] }), shop: new ShopOf() },
  title: 'A second envelope',
  words: `{other.name}, who is with {other.outfit}, went into {shop} on Tuesday and bought nothing. He told {who.name} that there was a new arrangement on the street, and that it was the same as the old one, except that it was his. {who} explained that there was somebody already. {other} said that he knew, and that it must be very expensive for {who.him}.\n\n{who} has told you all this with the till between the two of you. "I can pay one of you," {who.he} says. "I don't care which! Toss a coin! But I can't pay two."`,
  answers: {
    see: {
      say: `Go and see {other}.`, hint: `It goes by your presence and your nerve. If he laughs, the whole street will hear about it.`,
      goes: [
        { odds: (s) => 0.25 + (s.you.skills.presence + s.you.skills.nerve) * 0.02, does: [new Warms(14, 6), new Talked(5, 6), new Esteem('other', 'stood_up', 5), new Name('menace', 2)], ends: `He was having his shoes shined, so he couldn't get up. You stood there and talked to him until both of them were done, and the boy with the brush had never worked so slowly. It had been a misunderstanding about which street it was. They look alike from a car.` },
        { does: [new Warms(-10, -8), new Trade(0.7), new Talked(-3, -6), new Slight('other', 'came_up_short', 5)], ends: `He let you finish. Then he asked the other men at the table if any of them had heard anything, and one of them said that he thought there was a draught. {who} pays you what is left after {other}, and it comes in coins.` },
      ],
    },
    less: {
      say: `"Then give me half."`, hint: `Free. They pay you less from now on, and they won't forget it.`,
      does: [new AskedFor(0), new Warms(12)],
      ends: `{who} hadn't expected that, and gave you a jar of something to take with you. {other} came back on the Friday, and was told that there wasn't enough left to share. He bought a newspaper so as not to leave with nothing.`,
    },
    let: {
      say: `"Pay him. It's one shop."`, hint: `Free. You lose the shop, and the street will notice.`,
      does: [new Slight('who', 'turned_away', 5), new Talked(0, -9), new Off()],
      ends: `{who} nodded for a time. "One shop," {who.he} said. On the Sunday, outside the church, three of the others stopped talking when you came by, and it wasn't out of respect.`,
    },
  },
  auto: 'less',
});

const month = scene('round_month', {
  mood: 'plain', size: 0.3, every: 24, weight: 3.4, formula: new Plea('who', undefined, 7),
  cast: { who: new Pays('round', (x) => x.late >= 1), shop: new ShopOf() },
  title: '{who} has a list',
  words: `{who.name} hasn't paid, and has written down why. It's a long list, in pencil, on the back of a calendar. There's a gas bill on it. There's a delivery that came on a hot day and had to be buried. There's a tooth. The last thing on it is you, and somebody has gone over that one twice. {who.He} stands there while you read it, with {who.his} hand against {who.his} jaw.`,
  answers: {
    off: {
      is: 'help', say: `"Go and see to that tooth. I'll come back in the spring."`, hint: `Nothing from {shop} for two months, and it clears what {who.he} is behind with.`,
      does: [new LetOff(), new Warms(8)],
      ends: `{who} had it out on the Thursday, and came to show you, wrapped in a handkerchief. You weren't sure what to say about it. You said that it was a big one.`,
    },
    less: {
      is: 'half', if: (s) => (payer(s.w, s.x.who)?.x.ask ?? 0) > 0, say: `"Then give me half, and we'll say half from now on."`, hint: `They pay less every month, and they're more likely to find it.`,
      does: [new AskedFor(0), new CaughtUp(), new Warms(5)],
      ends: `{who} had it on {who.him}. It had been in the other pocket the whole time, in an envelope with half written on it. {who.He} went red to the ears.`,
    },
    now: {
      is: 'refuse', say: `Cross out the last line, and write it at the top.`, hint: `Free. {who.He}'ll find it somewhere, and {who.he}'ll be more afraid of you.`,
      does: [new CaughtUp(), new Warms(-14, 14), new Dread('who', 'threatened', 6)],
      ends: `It came on the Friday, to the cent. {who} still has the tooth. You can hear it when {who.he} talks to customers, who think that {who.he} is angry with them.`,
    },
  },
  auto: 'off',
});

const hall = scene('round_hall', {
  mood: 'tense', size: 0.55, every: 84, weight: 2.2, formula: EVENT,
  cast: { who: new Pays('round', (_x, l) => l.xs.length >= 4), shop: new ShopOf(), cost: askedFor(70) },
  title: 'A meeting about the Christmas lights',
  words: `The shopkeepers have taken the church hall for Thursday, to talk about the Christmas lights. It's a long time until Christmas. {who.name} from {shop} is going to be in the chair, and somebody has carried in forty folding ones for the rest of them. What they mean to talk about is you. They've worked out that there are a good many of them, and that you only have so many men.`,
  answers: {
    sit: {
      say: `Go, and sit at the back.`, hint: `It goes by your presence. If they aren't afraid of you in there, they never will be again.`,
      goes: [
        { odds: (s) => 0.3 + s.you.skills.presence * 0.034, does: [new Warms(-4, 14), new Talked(-3, 13), new Name('menace', 3)], ends: `You took a folding chair and unfolded it, and it made the noise that they make. {who} read out the minutes. Then {who.he} looked at the paper for a while, and asked if anybody had any views about the lights, and it turned out that everybody did. They're going to be blue.` },
        { does: [new Warms(6, -16), new Talked(4, -14)], ends: `An old man who mends clocks turned round and asked if you had a shop. You said that you hadn't. "It's only for people with shops," he said, and waited, and all forty of them waited with him. You folded the chair up again yourself.` },
      ],
    },
    lights: {
      say: `Pay for the lights.`, cost: 'cost', hint: `{cost}. They'll have nothing left on the paper to talk about.`,
      does: [new Warms(12), new Talked(10, -2), new Name('honour', 1)],
      ends: `A man delivered them on the Wednesday, eleven crates, with your compliments. The meeting was very short. They're the best lights in the city, and {who} has been put in charge of the ladder, and complains about it to everybody.`,
    },
    chair: {
      say: `Have a word with whoever is in the chair.`, hint: `Free. The others will hear about it, and {who} won't forgive it.`,
      does: [new Warms(-24, 22), new Talked(-6, 10), new Dread('who', 'threatened', 10), new HoodHeat(2)],
      ends: `{who} had a cold on the Thursday, and couldn't come. So did the priest. The forty chairs went back on the Friday, and one of them had a coat on it that nobody has asked for.`,
    },
  },
  auto: 'lights',
});

const son = scene('round_kid', {
  mood: 'warm', size: 0.4, every: 72, weight: 2.2, formula: EVENT,
  cast: { who: new Pays('round', undefined, { age: [34, 90] }), kid: new Close([RING.children, RING.nephews, RING.grandchildren], { to: 'who', age: [15, 24], life: false, never: [] }), shop: new ShopOf() },
  title: `{kid} would like a word`,
  words: `{kid.name} is {kid.age}, and is {who.name}'s {kid.kin}, and stands behind the counter at {shop} on Saturdays. {kid.He} followed you out into the street with your change. It wasn't your change. {kid.He} says that {kid.he} has watched you come in every month since {kid.he} could see over the counter, and {kid.he} has watched {who} count it out, and {kid.he} has decided which side of the counter {kid.he} would like to be on. {kid.He} has bought a tie.`,
  answers: {
    home: {
      say: `"Go back in there and learn what things cost."`, hint: `Free. {who} will hear about it.`,
      does: [new Warms(20), new Bond('who', 'listened', 9), new Slight('kid', 'turned_away', 3)],
      ends: `{kid} went back in, and slammed the door, and the bell fell off it. {who} had seen the whole thing through the window. There was an envelope on the Friday as usual, and something in a dish, with a cloth over it, still warm.`,
    },
    errand: {
      say: `"Can you carry a parcel and not ask what's in it?"`, hint: `You'd have a friend in the shop. {who} would never forgive you.`,
      does: [new Warms(-26, 6), new Bond('kid', 'took_side', 14), new Slight('who', 'took_side', 9)],
      ends: `{kid} didn't ask what was in it. {kid.He} told you afterwards, very proudly, that {kid.he} hadn't asked, and that it had smelled of ham. {who} still pays you. {who.He} puts it on the counter now, and doesn't hold it out.`,
    },
    tie: {
      say: `"Take off the tie first. You look like an undertaker."`, hint: `Free. It might pass off.`,
      does: [new Warms(6), new Esteem('kid', 'listened', 4)],
      ends: `{kid} took it off, and didn't know where to put it, and you put it in your own pocket. You've still got it. {kid} nods to you on Saturdays, and has begun to walk with one shoulder lower than the other, which will wear off.`,
    },
  },
  auto: 'home',
});

const next = scene('round_next', {
  mood: 'warm', size: 0.35, every: 60, weight: 2.2, formula: new Offer('who', 6),
  cast: { who: new Pays('round', (x) => x.like > 50 && x.can < 1.6), shop: new ShopOf(), cost: askedFor(240), back: new SumPart((_c, so) => Math.round(Number(so.cost) * 0.4)) },
  title: 'The wall between two shops',
  words: `The place next door to {shop} has been empty since the man in it went to live with his sister. {who.name} wants to knock the wall through. {who.He} has paced it out, in the street, in front of people, and has drawn it for you on a bag: here is the counter, and here are the shelves, and this is a cat. {who.He} hasn't gone to the bank. {who.He} says that you've had your hand in the till for so long that you might as well see what's at the bottom of it.`,
  answers: {
    pay: {
      is: 'take', say: `"Knock it through."`, cost: 'cost', hint: `{cost}. A bigger shop pays you more every month.`,
      does: [new Trade(1.45), new Warms(16)],
      ends: `The wall came down on a Sunday, and there was another wall behind it, with a fireplace in it that nobody had known about. {who} has put the cat there. {shop} is half as big again as it was, and so is the envelope.`,
    },
    part: {
      is: 'take', say: `"I'll pay for the hammer. You find the rest."`, cost: 'back', hint: `{back}. It grows by less, and it takes them longer.`,
      does: [new Trade(1.18), new Warms(6)],
      ends: `There's an arch now, big enough for one person going sideways. {who} says that it's all right, because people on their way through have to stop and look at the shelves.`,
    },
    no: {
      is: 'refuse', say: `"I like it the size that it is."`, hint: `Free.`, does: [new Warms(-5)],
      ends: `{who} folded up the bag. A woman who sells hats has taken the place next door, and she and {who} have already had words about a drainpipe.`,
    },
  },
  auto: 'no',
});

const joke = scene('round_wrong', {
  mood: 'light', size: 0.2, every: 72, weight: 2.0, formula: EVENT,
  cast: { who: new Pays('round', undefined, { sex: 'm', also: (p, { w }) => !isAlive(P(w, p.spouse)) }), shop: new ShopOf(), cost: askedFor(40) },
  title: 'The wrong envelope',
  words: `The envelope from {shop} was thin this month, and when you opened it there was a letter inside. It's to somebody called Dolores. It goes on for six pages, and it compares her to a boat, and to a loaf, and to the sea at night, and it's signed by {who.name}. So somewhere in the city there's a Dolores who has been sent {cost} in used notes and no explanation.`,
  answers: {
    back: {
      say: `Give it back, and say that you never opened it.`, hint: `Free. {who.He}'ll know, and {who.he}'ll be grateful.`,
      does: [new Warms(14), new Esteem('who', 'kept_secret', 7)],
      ends: `{who} looked at the flap, which was torn, and then at you, and then {who.he} thanked you. Dolores has sent back a card. It says thank you, and that it was much better than the last letter.`,
    },
    read: {
      say: `Read out the part about the loaf.`, hint: `Free. In front of customers.`,
      does: [new Warms(-16, 6), new Slight('who', 'sold_out', 7), new Name('menace', 1)],
      ends: `You got as far as the crust. A woman with a string bag had to go and stand outside. {who} has found the money for this month, and for the next, and has asked you never to say the word loaf in there again.`,
    },
    advice: {
      say: `"You want to lose the boat. Keep the sea."`, hint: `It goes by what sort of company you are.`,
      goes: [
        { odds: (s) => 0.35 + s.you.skills.presence * 0.04, does: [new Warms(22), new Bond('who', 'was_there', 8)], ends: `The two of you sat in the back of {shop} with a pencil until ten at night. Page four is yours. By the spring there was a woman behind the counter on Sundays, eating an apple. She asked {who} to say the part about the sea again, in front of you, and he looked at you for help.` },
        { does: [new Warms(-4)], ends: `{who} said that {who.he} hadn't asked. The boat stayed in. Dolores has gone to live in another city, and she took the {cost} with her.` },
      ],
    },
  },
  auto: 'back',
});
export const ROUND_CARDS = [brick, second, month, hall, son, next, joke];
