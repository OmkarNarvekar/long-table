// The Dry Years, the first half: the still, the boat, the man on the beat, and the one who sells it cheaper.
import { Neighbour, Office, Over, Rival } from '../people';
import { Offer, EVENT } from '../formula';
import { Block, Bond, Dread, Esteem, Heat, HoodHeat, Name, Slight, Standing, Wound } from '../results';
import { askedFor } from '../scene';
import { chapter, cook, how, made } from './kit';

const still = chapter('still', {
  from: 1920, to: 1927, keeps: ['cook'], ends: ['pass'],
  mood: 'light', size: 0.45, formula: new Offer('cook'),
  cast: { cook: new Neighbour({ age: [24, 60], life: false }), cost: askedFor(400), over: new Over('above', { optional: true }) },
  title: 'The wash-house',
  words: `You smell it before you see it. {cook.full} takes in washing, and at the bottom of the yard, behind the copper that boils the sheets, {cook.he} has another copper that doesn't. It makes two gallons a night and it tastes of pennies. The block has drunk all of it by Thursday. "I could make twenty," {cook.he} says, "with a proper coil, and sugar by the sack, and somebody nobody wants to argue with." {cook.He} looks at your shoes, and then at you. The coil is {cost}.`,
  answers: {
    half: {
      is: 'take', cost: 'cost', say: `"Half each. I'll find the sugar."`, hint: `{cost} now. A partner, and a share every month for as long as it lasts.`,
      does: [new Bond('cook', 'did_business', 12)],
      ends: `{cook} counted your money with wet hands and pegged it on the line to dry, between a pillowcase and the priest's Sunday shirt. By the end of the week there was a coil in there as long as a tram. The whole street smelled of bread, and nobody on it was baking.`,
    },
    lean: {
      is: 'insult', say: `"It's my wash-house now. You can go on working in it."`, hint: `Nothing to pay, and most of the money. {cook.He} knows where everything is, and who to tell.`,
      does: [new Dread('cook', 'threatened', 14), new Wound('cook', 'threatened', 8), new Name('menace', 3)],
      ends: `{cook} went on folding a sheet until it was the size of an envelope. "There's my rent," {cook.he} said. You said you'd think about it. The coil came on Friday, on a cart, and {cook.he} held the gate open for it and didn't look at the driver.`,
    },
    up: {
      is: 'take', if: 'over', say: `"I know somebody who should hear about this."`, hint: `Nothing to pay. {over} gets a still, you get the credit and a small cut.`,
      does: [new Esteem('over', 'did_business', 10), new Standing(4)],
      ends: `{over} came round in {over.his} good coat, and stood well back from the steam. "Who found this?" said {over}. {cook} pointed at you with a wooden spoon. You were bought a steak for it. The coil came the next morning, and so did two men you didn't know, who sat on the step.`,
    },
    pass: {
      is: 'refuse', say: `"Stick to the sheets."`, hint: `No still, no trouble, and none of the story that goes with it.`,
      ends: `{cook} shrugged and threw a shovel of coal under the wrong copper. Two streets away somebody else said yes, and by Christmas {cook.he} had a gold tooth.`,
    },
  },
  page: {
    half: `You went halves with {cook.name} on a still at the back of a wash-house.`,
    lean: `You took over {cook.name}'s still, and left {cook.him} the work.`,
    up: `You found a still in a wash-house, and gave it to {over.name}.`,
    pass: `{cook.name} offered you half of a still, and you left it alone.`,
  },
  auto: 'pass',
});

const theBoat = chapter('boat', {
  from: 1921, to: 1930, after: ['still'], who: ['cook'], keeps: ['captain'], drops: { stay: ['captain'] },
  mood: 'plain', size: 0.5, formula: new Offer('captain'),
  cast: { captain: new Neighbour({ sex: 'm', age: [26, 62], life: false }), cook: cook(true), how: how(), made: made(), cost: askedFor(900) },
  title: 'Twelve miles out',
  words: [
    ['how:half,lean', `The wash-house has brought you {made} since the last time anybody counted. Then {captain.full} sits down across from you, uninvited, smelling of rope. He has forty foot of boat with two aeroplane engines in it, and he can't swim. Twelve miles out, he says, there is a schooner with four thousand cases of the real stuff aboard and a cook who sings. "What you make in that tub is for people who can't taste," he says. "This is for dentists." For {cost} you'd own half of the boat.`],
    ['how:up', `Your cut of the wash-house has come to {made} since the last time anybody counted. Then {captain.full} sits down across from you, uninvited, smelling of rope. He has forty foot of boat with two aeroplane engines in it, and he can't swim. Twelve miles out, he says, there is a schooner with four thousand cases of the real stuff aboard and a cook who sings. "The wash-house belongs to other people," he says. "This could belong to you." Half of the boat is {cost}.`],
  ],
  answers: {
    buy: {
      is: 'take', cost: 'cost', say: `"Half the boat. And learn to swim."`, hint: `{cost} now, and much more every month. A boat can be stopped.`,
      does: [new Bond('captain', 'did_business', 12), new Heat(3)],
      goes: [
        { odds: 0.8, ends: `The first night there was no moon. You stood on the pier with cold feet, and at ten to four you heard two aeroplane engines coming in low over the water. Eighty cases, with the seals on. A dentist from the avenue sent a car for six of them and asked for a receipt.` },
        { does: [new Heat(3)], ends: `The first night a cutter saw him before he saw the cutter. He put sixty cases over the side in nine minutes, and came home light and very fast, and was sick on the pier. The second night went better. There's still a stretch of the bay where the crabs walk sideways and forwards.` },
      ],
    },
    load: {
      is: 'take', say: `"I'll take what you bring in. A load at a time."`, hint: `Nothing to pay, nothing to lose, and a smaller share.`,
      does: [new Esteem('captain', 'did_business', 6)],
      ends: `He brought in thirty cases on the Wednesday and you had sold them by the Friday. He got the best of it, and he told you so, picking his teeth with a splinter of the crate.`,
    },
    stay: {
      is: 'refuse', say: `"I don't get wet for a living."`, hint: `What you have is enough, and it stays on dry land.`,
      does: [new Esteem('cook', 'stood_up', 5)],
      ends: `He finished your drink for you, made a face, and went to find somebody with ambition. [cook? {cook} heard about it from the barber, who hears everything, and sent you round a clean shirt.|The schooner sailed on the Sunday, and somebody else's dentist was happy.]`,
    },
  },
  page: {
    buy: `You bought half of {captain.name}'s boat, and began to bring in the real stuff.`,
    load: `You took {captain.name}'s whisky off the pier, a load at a time.`,
    stay: `{captain.name} offered you half of a boat, and you stayed on dry land.`,
  },
  auto: 'stay',
});

const badge = chapter('badge', {
  from: 1922, to: 1931, after: ['still'], keeps: ['badge'], who: ['cook'],
  mood: 'light', size: 0.35, formula: new Offer('badge'), art: 'street',
  cast: { badge: new Office(['patrolman']), cook: cook(true), made: made(), cost: askedFor(150) },
  title: 'The law has a cold',
  words: `It has been {made} from the wash-house since last time, and now somebody else has noticed. {badge.full} of the police brought {badge.his} shirts in on Monday, and on Tuesday, and again on Wednesday. {badge.He} says {badge.he} has a cold on the chest that won't shift, and the doctor told {badge.him} spirits. [cook? {cook} says that nobody has that many shirts.|Nobody has that many shirts.]`,
  answers: {
    pay: {
      is: 'take', cost: 'cost', say: `Put an envelope in with the shirts.`, hint: `{cost}, and something off the top every month. When the federal men come, somebody will ring first.`,
      does: [new Esteem('badge', 'did_business', 9), new HoodHeat(-4)],
      ends: `{badge} found the envelope pinned to a collar, read the amount, and said {badge.he} could feel the cold lifting. {badge.He} goes past the wash-house twice a night now, whistling, so that everybody knows when {badge.he} isn't there.`,
    },
    case: {
      is: 'take', say: `"A bottle a week. For the chest."`, hint: `Cheap. A thirsty friend is a friend until somebody offers {badge.him} two bottles.`,
      does: [new Esteem('badge', 'did_business', 4)],
      ends: `{badge} takes it home inside {badge.his} hat. By the spring the cold had spread to a sergeant and two clerks, and it was four bottles.`,
    },
    no: {
      is: 'refuse', say: `"Tell the doctor to buy you a scarf."`, hint: `Free, and it will be remembered.`,
      does: [new Slight('badge', 'turned_away', 9), new HoodHeat(4), new Heat(3), new Name('honour', 1)],
      ends: `{badge} put {badge.his} hat on slowly. {badge.He} left three shirts behind, and hasn't been back for them. They're still on the shelf with a ticket on, and nobody likes to touch them.`,
    },
  },
  page: {
    pay: `{badge.name} of the police was looked after, every month, with {badge.his} shirts.`,
    case: `{badge.name} of the police got a bottle a week for {badge.his} chest.`,
    no: `{badge.name} of the police came for an envelope, and went away without one.`,
  },
  auto: 'case',
});

const priceWar = chapter('price', {
  from: 1924, to: 1931, after: ['still'], keeps: ['rival'],
  mood: 'tense', size: 0.55, formula: EVENT, art: 'alley',
  cast: { rival: new Rival({ better: (q, { w }) => (w.hoods[q.hood].borough === w.hoods[w.people[w.player.charId].hood].borough ? 40 : 1) }), made: made(), cost: askedFor(500) },
  title: 'A nickel cheaper',
  words: `You made {made} since the last count, and it should have been twice that. Every door you go to has been gone to already. {rival.full}, from {rival.outfit}, is selling a nickel under you all along {street}, and giving away a glass with every bottle. They're good glasses. A man who runs a bar in his own cellar shows you one, holds it up to the light, and says it's nothing personal.`,
  answers: {
    split: {
      say: `Go and see {rival}, and draw a line down the avenue.`, hint: `Your side and {rival.his} side. Less money, and nobody follows your truck.`,
      does: [new Esteem('rival', 'did_business', 10), new Standing(1)],
      ends: `You drew it on a tablecloth, in gravy. {rival} got the fish market and the undertaker. You got both sides of the church. {rival.He} folded the tablecloth up and kept it, and it has been taken out twice since, to settle arguments.`,
    },
    sugar: {
      cost: 'cost', say: `Buy up the sugar. All of it.`, hint: `{cost}. You can't make drink without it, and there are only so many grocers.`,
      goes: [
        { odds: 0.6, does: [new Slight('rival', 'cornered_sugar', 6), new Name('cunning', 4)], ends: `For three weeks there wasn't a sack of sugar for sale between the river and the park. Children cried. {rival} sent a man as far as the next state, and he came back with treacle. By the end of the month there were no more glasses, and the price went up by a dime.` },
        { does: [new Slight('rival', 'cornered_sugar', 5)], ends: `You had eleven hundred pounds of sugar in a stable when it rained through the roof. {rival} sent a spoon round, with a ribbon on it. You sold what was left to a man who makes boiled sweets.` },
      ],
    },
    warn: {
      say: `Have a word with {rival} about whose street it is.`, hint: `It costs nothing. It may cost something later.`,
      goes: [
        { odds: (s) => 0.35 + (s.you.skills.presence + s.you.skills.nerve) / 60, does: [new Dread('rival', 'threatened', 9), new Name('menace', 4), new Block(0, 3)], ends: `You waited for {rival} outside the barber's, and said good morning, and said the name of the street, slowly, twice. {rival.He} still had soap behind one ear. On Monday the bars were yours again. {rival.He} kept the glasses.` },
        { does: [new Slight('rival', 'threatened', 10), new Heat(2)], ends: `{rival} listened to all of it with {rival.his} hands in {rival.his} pockets. Then {rival.he} said that {rival.he} knew where you kept your truck, and told you, down to the number on the gate. You moved the truck. The price stayed where it was.` },
      ],
    },
  },
  page: {
    split: `You and {rival.name}, of {rival.outfit}, divided the bars between you on a tablecloth.`,
    sugar: `{rival.name}, of {rival.outfit}, was selling a nickel under you, so you bought all the sugar.`,
    warn: `{rival.name}, of {rival.outfit}, was selling a nickel under you, and you told {rival.him} whose street it was.`,
  },
  auto: 'split',
});

export const EARLY = [still, theBoat, badge, priceWar];
