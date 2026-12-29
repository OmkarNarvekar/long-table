// Somebody has a job for him, and a reason of their own. If he says yes it is on his board, as what they said it was, and the end of it is
// the end of their story too.
import { Mates, Neighbour } from '../people';
import { Offer, Plea } from '../formula';
import { Bond, Esteem, Heat, Slight } from '../results';
import { askedFor, costs, scenes } from '../scene';
import { OnBoard, Tip } from './kit';

const scene = scenes({ stamp: 'THE WORK', art: 'street', needs: ['in the life'] });
const YES = 'The job goes on your board.';

const clock = scene('work_clock', {
  mood: 'warm', size: 0.35, every: 72, weight: 3, formula: new Offer('who', 7),
  cast: { what: new Tip((d) => d.night === 'in' && d.cat === 'theft', { place: true }), who: new Neighbour({ age: [48, 74] }), cost: costs(16) },
  title: 'Nineteen years, and a cake',
  words: `{who.name} worked at {what.place} for nineteen years. On Friday they gave {who.him} a cake with GOODBYE on it, and that was how {who.he} found out. They'd spelled {who.his} name wrong. {who.He} knows which window doesn't shut, and what's kept in there, and that there's nobody about on a Sunday. {who.He} doesn't want a share. There's a clock on the wall, by the door, and {who.he} has wound it every morning for nineteen years. {who.He} wants the clock.`,
  answers: {
    window: {
      is: 'take', say: `"Which window?"`, hint: `${YES} What {who} knows should make it easier.`,
      does: [new OnBoard('what', { key: 'clock', blurb: `{who.name} was let go from {what.place} after nineteen years, with a cake. {who.He} says that the window at the back doesn't shut, and that there's nobody there on a Sunday. {who.He} doesn't want any money. {who.He} wants the clock by the door.`, after: `The clock came away under somebody's coat, and struck four in the car. It was ten past one.`, odds: 0.12 })],
      ends: `{who} drew it for you on the lid of the cake box. {who.He} put in the window, and the stairs, and the clock. The clock is much the biggest.`,
    },
    buy: {
      is: 'refuse', say: `Buy {who.him} a clock.`, hint: `Costs {cost}. No job.`, cost: 'cost', does: [new Bond('who', 'was_there', 6)],
      ends: `{who} thanked you, and wound it, and held it to {who.his} ear. {who.He} said that it was a very nice clock. It keeps perfect time, and {who.he} can't get to sleep for it.`,
    },
    no: {
      is: 'refuse', say: `"Nineteen years is a good run."`, hint: `Free.`,
      ends: `{who} said that it was nineteen and a half. {who.He} had brought you a slice of the cake, in a napkin, and {who.he} took it away again.`,
    },
  },
  auto: 'no',
});

const braid = scene('work_braid', {
  mood: 'light', size: 0.4, every: 72, weight: 3, formula: new Plea('who', undefined, 9),
  cast: { what: new Tip((d) => d.night === 'road' && (d.cat === 'theft' || d.cat === 'smuggling')), who: new Neighbour({ age: [30, 72] }), cost: askedFor(190) },
  title: 'Forty uniforms, with braid',
  words: `{who.name} looks after the money for the firemen's band, and there isn't any. There was a horse. The new uniforms are coming on Friday, forty of them, with braid, and the man wants {cost} at the door. {who} has got nothing to put up for it, except something that {who.he} knows. It's about {what}. {who.He} knows which night, and which road, and which of the men on it will be asleep.`,
  answers: {
    pay: {
      is: 'help', say: `"Here's your {cost}. Which road?"`, hint: `Costs {cost}. ${YES} What {who} knows should make it easier.`, cost: 'cost',
      does: [new OnBoard('what', { key: 'braid', blurb: `{who.name} has told you which night, and which road, and which of the men on it will be asleep. It cost you forty uniforms, with braid.`, after: `On the Sunday the firemen's band went by under your window, out of step, in a great deal of braid.`, odds: 0.12 })],
      ends: `{who} told you the whole of it in one breath, and then ran for the uniforms.`,
    },
    later: {
      is: 'half', say: `"Tell me first. I'll pay you when it's done."`, hint: `Free. ${YES} You'll only hear half of it.`,
      does: [new OnBoard('what', { key: 'shirts', blurb: `{who.name} has told you which night, and that one of the men on it will be asleep. {who.He} wouldn't say which one. There was the matter of some uniforms.`, odds: 0.04 })],
      ends: `{who} thought about that, and told you half. The man took the uniforms away again. The band marched on Sunday in its shirts, and {who.name} carried the drum, because they made {who.him}.`,
    },
    no: {
      is: 'refuse', say: `"What was the horse called?"`, hint: `Free. No job.`,
      ends: `It was called Certain Thing. {who} is learning the cymbals now, and nobody else in the band will share a music stand with {who.him}.`,
    },
  },
  auto: 'no',
});

const market = scene('work_market', {
  mood: 'light', size: 0.3, every: 60, weight: 2.8, formula: new Offer('who', 4),
  cast: { what: new Tip((d) => (d.night === 'in' || d.night === 'road') && (d.cat === 'theft' || d.cat === 'smuggling')), who: new Neighbour({ age: [22, 74] }) },
  title: `It's a secret`,
  words: `"It's a secret," says {who.name}, at the top of {who.his} voice, in the middle of the market. It's about {what}. {who.He} had it from somebody who works there, and {who.he} hasn't told a soul but you, and the man with the onions, and {who.his} doctor. The man with the onions nods. So do two people with a van, whom you've never seen before in your life.`,
  answers: {
    now: {
      is: 'take', say: `Go before the van does.`, hint: `${YES} It should pay better than usual, and too many people know about it.`,
      does: [new OnBoard('what', { key: 'market', blurb: `The whole market knows about it, and so do two people with a van. It's still there, as far as anybody has heard, and there's more of it than usual.`, after: `On the way home you passed a van going the other way, quite fast.`, odds: -0.06, pay: 1.35, heat: 2 })],
      ends: `{who} wished you luck with it, by name, from the other side of the market.`,
    },
    leave: {
      is: 'take', say: `Let the van go first, and see what it leaves.`, hint: `${YES} It should be easier, and there'll be less of it.`,
      does: [new OnBoard('what', { key: 'van', blurb: `Two people with a van have been already, and nobody thinks that anybody would come twice. They only took what was near the door.`, odds: 0.1, pay: 0.65 })],
      ends: `They went on the Tuesday. {who} says that they couldn't get the van open afterwards, and had to carry it.`,
    },
    louder: {
      is: 'refuse', say: `"I don't know what you're talking about!"`, hint: `Free, and loud. No job.`, does: [new Heat(-3)],
      ends: `You said it louder than {who.he} had. {who} winked at you, and so did the man with the onions. The two with the van were in the paper by Friday. It was mostly a photograph of the van.`,
    },
  },
  auto: 'louder',
});

const goat = scene('work_goat', {
  mood: 'light', size: 0.35, every: 72, weight: 3, formula: new Offer('who', 5), needs: ['in the life', 'people of his own'],
  cast: { what: new Tip((d) => d.night === 'in' && d.cat === 'theft'), who: new Mates({ also: (p, { w }) => p.id !== w.outfits[w.people[w.player.charId].outfitId ?? -1]?.boss }) },
  title: `There's a goat in it`,
  words: `{who.name} has a plan. It's for {what}, and it's on a napkin, on both sides. There's a ladder in it, and two priests, and a goat. {who.He} takes you through it with a fork. The priests are so that nobody asks about the ladder. You ask about the goat. The goat, {who} says, is for later.`,
  answers: {
    goat: {
      is: 'take', say: `"Get the goat."`, hint: `${YES} It'll be harder {who}'s way, and it should pay better.`, does: [new Bond('who', 'listened', 7)],
      goes: [{ does: [new OnBoard('what', { key: 'goat', blurb: `It's {who.name}'s plan, and it's on a napkin. There are two priests in it, and a ladder, and a goat.`, after: `Nobody asked about the ladder. {who} was right about the goat, and it has been agreed that nobody will ever bring it up.`, odds: -0.07, pay: 1.35 })], ends: `{who} knew somebody with a goat. It was outside.` }],
    },
    plain: {
      is: 'take', say: `"It's good. Lose the goat."`, hint: `${YES} It should be a bit easier than usual.`, does: [new Esteem('who', 'listened', 3)],
      goes: [{ does: [new OnBoard('what', { key: 'nogoat', blurb: `It's {who.name}'s plan, with the goat taken out. There's still a ladder in it. {who.He} would like it remembered that there was a goat.`, after: `There was no goat. {who} mentioned it twice on the way home.`, odds: 0.05 })], ends: `{who} crossed it out very slowly, and then wrote it in again on the other side, smaller.` }],
    },
    lunch: {
      is: 'refuse', say: `"Eat your lunch."`, hint: `Free. No job.`, does: [new Slight('who', 'turned_away', 3)],
      ends: `{who} forgot, and wiped {who.his} mouth with the plan. {who.He} has been trying to iron it.`,
    },
  },
  auto: 'plain',
});

export const TIP_CARDS = [clock, braid, market, goat];
