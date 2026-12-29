// The Dry Years, the second half: the load, which goes one way with a partner and another with somebody who was leaned on, the raid, the last
// year, and the night that it is legal again.
import { dayOf } from '../../calendar';
import { SumPart } from '../../directors/parts';
import { asked } from '../../scenekit';
import { Caught, EVENT, Kindness } from '../formula';
import { Block, Bond, Esteem, Gain, Heat, Health, HoodHeat, Name, Pay, Standing, Written } from '../results';
import { askedFor } from '../scene';
import type { Ctx } from '../../world';
import { Before } from '../../directors/saga';
import { beat, boat, captain, chapter, cook, DRY, how, LEGAL, made, plan, total } from './kit';

/** What something fetches, by a man's place. */
const worth = (n: number) => new SumPart(({ w }) => asked(w, w.people[w.player.charId], n));

const warned = chapter('warned', {
  from: 1926, to: 1932, after: ['still:half', 'price'], who: ['cook'],
  mood: 'tense', size: 0.65, formula: EVENT, art: 'alley',
  cast: { cook: cook(), made: made(), lost: worth(300), prize: worth(500) },
  title: 'A truck across the road',
  words: `{cook} never comes to your door, so you know it's something. {cook.He} is in {cook.his} apron with {cook.his} sleeves still wet. There is {made} in the tin for you, and {cook.he} gives you that first, because {cook.he} is like that. Then {cook.he} says that a woman who does the sheets for a garage heard them through the wall. On Friday there'll be a truck across the road by the gasworks, broken down, with the hood up, and five men behind it. They know which night you move the load. "Half of it's mine," {cook.he} says. "I'd like to keep it."`,
  answers: {
    ride: {
      say: `Ride in the truck yourself, and take the gasworks road.`, hint: `Your nerve against theirs. If it works, nobody will try it again.`,
      goes: [
        { odds: (s) => 0.35 + s.you.skills.nerve / 28, does: [new Gain('prize'), new Name('menace', 6), new Standing(3), new Heat(3)], ends: `You got down, walked round their truck, and asked if they'd tried putting gas in it. Behind you eleven men stood up out of the laundry baskets. Nobody fired. They drove off in a hurry, in a truck that had nothing wrong with it, and left another behind them, full. {cook} wanted to know who was going to pay for the baskets.` },
        { does: [new Bond('cook', 'stood_with', 8), new Heat(4), new Health('you', -18), new Pay('lost')], ends: `They had seven men, and one of them had a pickaxe handle. You lost the load, which was {lost} of it yours, and the use of your left hand until the spring. {cook} washed the blood out of your shirt with salt, and wouldn't take anything for it.` },
      ],
    },
    decoy: {
      say: `Send a truck full of dirty sheets down the gasworks road, and the load by the river.`, hint: `Clever, if they fall for it.`,
      goes: [
        { odds: (s) => 0.45 + s.you.skills.cunning / 30, does: [new Name('cunning', 5), new Esteem('cook', 'did_business', 8)], ends: `Five men with guns stole two hundredweight of hospital sheets. By Monday the whole avenue had it that they'd opened every bundle. The load went in by the river, behind a hearse, and the driver took his cap off to it.` },
        { does: [new Pay('lost')], ends: `They let the sheets go by. Somebody had thought of the river too. It cost you {lost}, and a driver who has gone to live with his sister and won't say where she is.` },
      ],
    },
    wait: {
      say: `"Then nothing moves on Friday."`, hint: `Safe. Late drink is paid for late.`,
      does: [new Esteem('cook', 'listened', 7)],
      ends: `The truck stood there with its hood up from nine until four in the morning. A policeman stopped to help them with it. You moved the load on the Tuesday. {cook} went back to {cook.his} sheets, and has a new lock on the gate.`,
    },
  },
  page: {
    ride: `{cook.name} heard that they were waiting for your load, and you went to meet them.`,
    decoy: `{cook.name} heard that they were waiting for your load, and you sent them the washing.`,
    wait: `{cook.name} heard that they were waiting for your load, and nothing moved that Friday.`,
  },
  auto: 'wait',
});

const sold = chapter('sold', {
  from: 1926, to: 1932, after: ['still:lean', 'price'], who: ['cook'], drops: { out: ['cook'] },
  mood: 'dark', size: 0.65, formula: new Caught('cook', 14), art: 'alley',
  cast: { cook: cook(), made: made() },
  title: 'They knew the night',
  words: `{made} came out of the wash-house, and it should have been more, because on Friday there was a truck across the road by the gasworks with its hood up, and five men behind it. They took the load, and the driver's boots. They knew the night and they knew the road. Only four people did, and three of them were in the truck. {cook} is ironing when you come in. {cook.He} doesn't stop. "You said you'd think about my rent," {cook.he} says. "They thought about it quicker."`,
  answers: {
    halves: {
      is: 'spare', say: `"Half. From today. And you tell me who they are."`, hint: `You lose some of the money, and you gain a partner who has already shown you what the other kind costs.`,
      does: [new Bond('cook', 'made_it_right', 14), new Name('honour', 3)],
      ends: `{cook} put the iron down on its heel and thought about it for the length of a collar. Then {cook.he} gave you a name and an address, and the change from {cook.his} apron pocket, which was what was left of it. The next Friday the load went another way, and {cook.he} rode with it.`,
    },
    fear: {
      is: 'use', say: `"Now you owe me a load. You'll work until I say it's paid."`, hint: `Nothing changes but the hours. {cook.He} has told once.`,
      does: [new Name('menace', 3)],
      ends: `{cook} works nights now as well. There's a light on in the wash-house at four in the morning, and the sheets come back with scorch marks shaped like an iron, one on each, always in the same corner.`,
    },
    out: {
      is: 'punish', say: `Put {cook.him} out in the street, copper and all.`, hint: `Everybody will hear of it. You'll need somebody who knows how to keep a still from blowing up.`,
      does: [new Name('menace', 5), new Block(-4, 4)],
      ends: `The mangle went first, and then the tubs. The neighbours watched from the steps, and somebody's grandmother went and picked up the pegs. You put a cousin of your driver's on the still. It blew up on the second Sunday and took the priest's shirt with it. The next man was better.`,
    },
  },
  page: {
    halves: `{cook.name} sold your load to somebody else, and you made {cook.him} a partner for it.`,
    fear: `{cook.name} sold your load to somebody else, and has been working it off ever since.`,
    out: `{cook.name} sold your load to somebody else, and you put {cook.him} out in the street.`,
  },
  auto: 'halves',
});

const raid = chapter('raid', {
  from: 1928, to: 1932, after: ['badge'], who: ['cook'], drops: { wait: ['cook'] },
  mood: 'tense', size: 0.6, formula: new Kindness('cook', 12), art: 'bars',
  cast: { cook: cook(), beat: beat(), made: made(), cost: askedFor(450) },
  title: 'Four men in the same hat',
  words: [
    ['beat:paid', `The telephone rang at the barber's at ten to six, and a voice with a cold said to get the washing in. Twenty minutes later there were four federal men in the yard, all in the same hat. They found a warm copper and no drink. {cook} told them it was for blankets. They took {cook.him} away all the same, because they'd come a long way. {made} is safe under a neighbour's stairs, and {cook} is in a cell at the Federal Building, asking if anybody has turned the mangle off.`],
    ['!beat:paid', `Nobody rang. At six in the morning there were four federal men in the yard, all in the same hat, with axes. They let two hundred gallons go down the street, and the cats got to it before anybody could stop them. You had {made} out of there the day before, by luck. {cook} was standing at the copper with {cook.his} sleeves rolled up, and is in a cell at the Federal Building now, asking if anybody has turned the mangle off.`],
  ],
  answers: {
    lawyer: {
      is: 'give', cost: 'cost', say: `Send the best lawyer you can get, and send a hot dinner with him.`, hint: `{cost}. {cook} hasn't said your name. This is how it stays like that.`,
      does: [new Name('honour', 3)],
      ends: `The lawyer asked the four men which of them had seen anybody drink a blanket. {cook} was home by Thursday. {cook.He} had kept the dinner plate, because it was a good one, and it's on the shelf in the wash-house now with a coil behind it.`,
    },
    mine: {
      is: 'give', say: `Walk in, and say that the copper is yours.`, hint: `It costs a fine and a page in a file with your name on it. Nobody who works for you will forget it.`,
      does: [new Bond('cook', 'took_the_fall', 22), new Heat(12), new Name('honour', 8), new Block(4)],
      ends: `The four men looked at each other. Nobody had ever walked in before, and they had to send out for the form. It was a fine, and a judge who asked you what it tasted like. {cook} was on the steps when you came out, and couldn't say anything, and did up the top button of your coat.`,
    },
    wait: {
      is: 'hurt', say: `Leave {cook.him} there. It's thirty days.`, hint: `Free, and nobody can say you were ever in a wash-house.`,
      does: [new HoodHeat(-2)],
      ends: `It was thirty days. {cook} did all of them, and didn't say your name, and hasn't said it since. When you go in with your collars {cook.he} takes them, writes out the ticket, and charges you.`,
    },
  },
  page: {
    lawyer: `Federal men raided the wash-house, and your lawyer had {cook.name} home by Thursday.`,
    mine: `Federal men raided the wash-house, and you walked in and said the still was yours.`,
    wait: `Federal men raided the wash-house, and {cook.name} did thirty days for it.`,
  },
  auto: 'lawyer',
});

/** The day that it is legal again, and before it. */
const legal = dayOf(LEGAL, 11, 1);
const last = chapter('last', {
  from: LEGAL - 1, to: LEGAL, after: ['still'], when: (c: Ctx) => c.w.day < legal - 40, who: ['captain'], pull: 3,
  mood: 'plain', size: 0.5, formula: EVENT, art: 'table',
  cast: { captain: captain(true), how: how(), boat: boat(), made: made(), cost: askedFor(600), offer: worth(700) },
  title: 'Everybody can see it coming',
  words: [
    ['boat:share', `{made} this time, and it gets smaller every time you count it. They're going to make it legal. Everybody can see it coming. The barber has a bet on the month. [captain? {captain} has painted the boat white and calls it a pleasure cruiser.|The boat has been painted white, and there's an awning on it.] A man who owns three ballrooms wants to buy you out, [how:up?your cut, the boat and the customers|the copper, the boat and the customers], for {offer}, and he keeps looking at his watch. You've been at this for {dryyears}.`],
    ['!boat:share', `{made} this time, and it gets smaller every time you count it. They're going to make it legal. Everybody can see it coming. The barber has a bet on the month. A man who owns three ballrooms wants to buy you out, [how:up?your cut and the names of your customers|the copper and the coil and the names of your customers], for {offer}, and he keeps looking at his watch. You've been at this for {dryyears}.`],
  ],
  answers: {
    sell: {
      say: `"It's yours. Mind the third step."`, hint: `{offer}, today, for something that will soon be worth nothing.`,
      does: [new Gain('offer'), new Name('cunning', 4)],
      ends: `He paid in new notes and shook your hand for too long. [how:up?Nobody has told him whose copper it is, and he hasn't asked.|He had the copper polished, and stood it in the window of a ballroom, where a waiter tells people that it's French.]`,
    },
    licence: {
      cost: 'cost', say: `Get the papers for a real bar, before there's a line.`, hint: `{cost} now, in the right offices. On the first legal night you'd have a door that opens on to the street.`,
      does: [new Standing(2)],
      ends: `It took eleven signatures. The man at the last desk asked if you had any experience of the trade. You said you'd read about it. He had been buying it off you since the winter before last, and he stamped it, and blew on the ink.`,
    },
    stock: {
      say: `Fill every cellar you know. People will always want it without the tax.`, hint: `Nothing to pay today. It might be worth a great deal, or nobody might want it.`,
      does: [new Heat(3)],
      ends: `There are nineteen hundred cases under a dance school. The pupils have been told that the floor is sprung.`,
    },
  },
  page: {
    sell: `You sold the copper and the customers while somebody still wanted them.`,
    licence: `You got the papers for a real bar, with eleven signatures on them.`,
    stock: `You filled every cellar you knew, for the ones who'd want it without the tax.`,
  },
  auto: 'sell',
});

const night = chapter('night', {
  from: LEGAL, to: LEGAL + 1, after: ['still'], when: (c: Ctx) => c.w.day >= legal && c.w.day < legal + 150, dated: true, who: ['cook', 'captain'],
  ends: ['party', 'door', 'cellar', 'two'], pull: 9,
  mood: 'warm', size: 0.75, formula: EVENT, art: 'table', stamp: 'REPEAL',
  cast: { cook: cook(true), captain: captain(true), how: how(), first: new Before(DRY, { halves: 'still:half' }, 'later'), plan: plan(), made: made(), all: total(), till: worth(1400), hoard: worth(900), scraps: worth(300) },
  title: 'The first legal drink',
  words: [
    ['plan:licence', `It's legal. The telegram came from Utah in the first week of December, and by the evening there were lines outside places that nobody used to be able to find. Yours has a door on the street and a sign with your name spelt right. The last of the old money was {made}, and that makes {all} in {dryyears}. [captain? {captain} is at the end of the bar in a tie, explaining the sea to a dentist.] [cook? {cook} is looking at the price of a glass, and laughing so hard that somebody has brought {cook.him} a chair.]`],
    ['plan:stock', `It's legal. The telegram came from Utah in the first week of December, and by the evening there were lines outside places that nobody used to be able to find. You have nineteen hundred cases under a dance school. The last of the old money was {made}, and that makes {all} in {dryyears}. [captain? {captain} wants to know what a boat is for now.] [cook? {cook} has let the fire go out under the copper, for the first time since you've known {cook.him}, and doesn't know what to do with {cook.his} hands.]`],
    ['plan:sold', `It's legal. The telegram came from Utah in the first week of December, and by the evening there were lines outside places that nobody used to be able to find. You sold up while there was still somebody to buy, and it comes to {all} in {dryyears}. The man with the ballrooms has stopped looking at his watch. [captain? {captain} has sent you a postcard of a boat, with no stamp on it.] [cook? {cook} is back to nothing but sheets, and says that it's quieter.] You kept one crate.`],
    ['plan:none', `It's legal. The telegram came from Utah in the first week of December, and by the evening there were lines outside places that nobody used to be able to find. The last of the old money was {made}, and that makes {all} in {dryyears}. [captain? {captain} has sent you a postcard of a boat, with no stamp on it.] [cook? {cook} has let the fire go out under the copper, for the first time since you've known {cook.him}, and doesn't know what to do with {cook.his} hands.] There's one crate left.`],
  ],
  answers: {
    door: {
      if: 'plan:licence', say: `Open the door, and stand in it.`, hint: `{till} in the first month, and nobody can arrest you for it.`,
      does: [new Gain('till'), new Standing(4), new Block(3), new Written('On the first legal night {you} opened a bar with a door on the street, after {dryyears} of the other kind.', undefined, { weight: 3, public: true })],
      ends: `They came in taking their hats off, like people in church. An old man asked for the password out of habit, and you gave him one. At midnight the policeman from the corner put money on the counter for a beer, looked at the change, and said it used to be cheaper.`,
    },
    cellar: {
      if: 'plan:stock', say: `Sell it out of the cellar, a dollar under the shops.`, hint: `It might bring in {hoard}. The tax men are new, and keen.`,
      goes: [
        { odds: 0.55, does: [new Gain('hoard'), new Heat(5), new Written('{you} sold off the last of the Dry Years from a cellar under a dance school, a dollar cheaper than the shops.', undefined, { weight: 2 })], ends: `The legal stuff was green and it cost three dollars. Yours was old and it cost two. By Easter there was nothing under the dance school but straw, and the pupils said that the floor had gone dead.` },
        { does: [new Gain('scraps'), new Heat(8), new Written('{you} lost the last of the Dry Years to the tax men, under a dance school, in the middle of a waltz.', undefined, { weight: 2, public: true })], ends: `The tax men came on a Saturday, in the middle of a waltz. They were very young, and one of them had brought his own axe. You'd sold {scraps} of it. The rest went down a drain on {street}, and for a week the horses walked past it slowly.` },
      ],
    },
    party: {
      say: `Give what's left to the street. All of it, tonight.`, hint: `No money in it. They'll date things from it.`,
      does: [new Block(8), new Name('generosity', 6), new Written('On the first legal night {you} gave away the last of the drink, and {street} was in no state to go to work until the Thursday.', undefined, { weight: 3, public: true })],
      ends: `You put it on a table in the road, with cups. Somebody brought an accordion out and somebody else brought out a goat. {gran} had two glasses and told everybody what she thought of the mayor. In the morning there was one shoe on the wash-house roof, a lady's, and nobody has ever come for it.`,
    },
    two: {
      if: ['cook', 'how:half'], say: `Take two cups to the wash-house, and sit down with {cook}.`, hint: `One drink, and nobody else there.`,
      does: [new Bond('cook', 'was_there', 16), new Name('honour', 2), new Written('{you} and {cook.full} drank the last of the wash-house gin on the first night that it was legal.', 'cook', { weight: 2 })],
      ends: [
        ['!plan:sold', `{cook} rinsed the cups first. It still tasted of pennies. "It was never any good," {cook.he} said. "I didn't like to tell you." You sat there until the copper was cold enough to lean on. [first:halves? Then {cook.he} pegged the last of the notes up on the line, the way {cook.he} did with your first ones, so you could see what it had looked like.|Then {cook.he} asked if you'd ever thought any more about the rent, and one of you started to laugh.]`],
        ['plan:sold', `{cook} rinsed the cups first. It still tasted of pennies. "It was never any good," {cook.he} said. "I didn't like to tell you." You sat there until it was light, with the sheets hanging all round you. [first:halves? Then {cook.he} pegged the last of the notes up on the line, the way {cook.he} did with your first ones, so you could see what it had looked like.|Then {cook.he} asked if you'd ever thought any more about the rent, and one of you started to laugh.]`],
      ],
    },
  },
  page: {
    door: `It was legal again, and you opened a door on the street.`,
    cellar: `It was legal again, and you sold what you had from under a dance school.`,
    party: `It was legal again, and you gave the last of it to the street.`,
    two: `It was legal again, and you and {cook.name} drank the last of the wash-house gin.`,
  },
  auto: 'party',
});

export const LATE = [warned, sold, raid, last, night];
