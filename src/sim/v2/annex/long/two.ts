// Two offices. Each of them would rather lose him than let the other have him, so he lets each of them know that the other is interested. For
// some months they get in each other's way, and nobody's looking at the back door. Then they have lunch.
import { Dread, Esteem, Name, Slight } from '../../../cards/results';
import { PlacePart } from '../../../directors/parts';
import { He, nm } from '../../../text';
import { acts, era, free, lim, me, mine, orgOf, P, type Person, type World } from '../../kit';
import { begin, lived, Story, Then } from '../../scenes/kit';
import { holderOf, seatsOf } from '../../../seats';
import { sum } from '../../scenes/cast';
import { Forgotten, Noise } from '../../scenes/results';
import { acquainted } from '../meet';
import { annexOf, longOf } from '../state';
import { by, has, Kept, long, owes, stands, terms, writes, type Idea } from './kit';

/** The police who have a reason to care: whoever has his cases, and whoever has his precinct. */
const police = (w: World): Person[] => { const p = me(w), seat = seatsOf(w).find((s) => s.kind === 'captain' && s.hoods.includes(p.hood)); return [P(w, w.v2?.work?.tec), ...(w.v2?.work?.cases ?? []).map((k) => P(w, k.man)), seat && holderOf(w, seat)].filter((q, i, all): q is Person => !!q && free(w, q) && q.outfitId === null && all.indexOf(q) === i); };
const tec = () => new Kept((w) => annexOf(w)?.long?.two?.tec);
export const TWO = new Story('v2_al_two', {
  name: 'The Annex: two offices', about: 'The police and the Annex have each heard that the other wants you.',
  rests: 14, first: 'cars', cast: { contact: new Kept((w) => annexOf(w)?.contact), tec: tec() },
  later: { place: new PlacePart({ also: (v) => v.kind === 'restaurant', better: (v, { w }) => (v.hood === me(w).hood ? 5 : 1) }), bill: sum(60) },
  arranges: (c) => { acquainted(c); const p = police(c.w)[0]; if (p) longOf(c.w).two = { tec: p.id, until: c.w.day + 240, last: c.w.day }; },
  chapters: {
    cars: {
      stamp: 'ACROSS THE STREET', art: 'car', mood: 'light', size: 0.5, with: ['contact', 'tec'],
      title: 'There are two of them now',
      words: `There's been a car across the street since Monday, with {tec.name}, from the precinct, in it. Since Wednesday there's been a second one, four doors down, with a grey hat on the shelf behind the seats and nobody in it who'll look at you. The first one watches your door. The second one watches the first.\n\nThis morning {tec} got out, walked over, and asked the second car for its licence. There was some talk. Then they both sat down again, and now neither of them can go home before the other one does.\n\nIt's four o'clock, and nobody out there has eaten.`,
      answers: {
        soup: { say: `Send out soup. One pot, and two spoons.`, hint: `They'd have to get out, and stand next to each other.`, does: [new Esteem('tec', 'v2_al_soup', 9), new Esteem('contact', 'v2_al_soup', 9), new Forgotten(0.7), new Then('bids', [40, 70])], ends: `{tec} held the pot. {contact} turned out to have brought a teaspoon. They stood on the pavement with their backs to each other and ate out of the same pot, and when it was empty they both looked at your window, and both of them wrote something down.` },
        stir: { say: `Tell each of them what the other one's been saying.`, hint: `They'd get in each other's way for longer. They'd both remember who told them.`, does: [new Slight('tec', 'v2_al_stirred', 7), new Slight('contact', 'v2_al_stirred', 5), long((l) => { if (l.two) l.two.until += 150; }), new Forgotten(0.6), new Then('bids', [60, 100])], ends: `You did it with a very straight face, and a tray. By the Friday somebody had let the air out of all four of {tec}'s tyres, and somebody had reported a grey hat to the vice squad.` },
        back: { say: `Go out by the back, and get on with things.`, hint: `Nobody's looking at the back.`, does: [new Forgotten(0.45), new Name('cunning', 3), new Then('bids', [40, 80])], ends: `You had the best six weeks that you've had in years. There's a fence, and a yard with a dog in it, and the dog has got to like you.` },
      },
    },
    bids: {
      stamp: 'TWO VISITORS', art: 'envelope', mood: 'light', size: 0.6, with: ['contact', 'tec'],
      title: 'What am I bid?',
      words: `{tec} came to the side door at six. It's a small thing, {tec.he} said. There's a statement, by somebody who saw you somewhere. It's got wet. It could stay wet. All that {tec.he}'d want is for whoever's in the other car not to hear a word from you.\n\nAt eight there was a card under the door, with a bench on it. {contact} had chestnuts, and something in an envelope that was going to have been typed on Monday. "We don't share," {contact.he} said. "It isn't a rule. We've just never had anything that anybody else wanted."`,
      answers: {
        police: { say: `Let the statement stay wet.`, hint: `The police would forget most of it. The Annex would mind.`, does: [new Forgotten(0.25), new Slight('contact', 'v2_al_stirred', 8), new Then('lunch', [60, 100])], ends: `{tec} had it in {tec.his} pocket, as it turned out, and {tec.he} dropped it in your sink. It was from somebody who'd seen you in two places at once.` },
        annex: { say: `Take the envelope, and the chestnuts.`, hint: `They'd owe you another door. {tec} would mind.`, does: [owes(1), new Slight('tec', 'v2_al_stirred', 8), writes('Was offered to us and to the police in one evening. Chose us. I had chestnuts.'), new Then('lunch', [60, 100])], ends: `It was {tec}'s own notebook, for March. It said that you'd gone to a barber's, and it had the wrong barber. {contact} told you to keep the bag.` },
        both: {
          say: `Say yes to both of them, an hour apart.`, hint: `It goes by your cunning. They only live across the street from each other.`,
          goes: [
            { odds: by('cunning', 0.2), does: [new Forgotten(0.2), owes(1), new Name('cunning', 6), new Then('lunch', [70, 110])], ends: `The statement went down the sink at nine, and the envelope went into the stove at ten. For the rest of that month you had the police outside to see that nobody bothered you, and the Annex outside to see that the police didn't.` },
            { does: [new Slight('tec', 'v2_al_stirred', 10), new Slight('contact', 'v2_al_stirred', 7), new Noise('jobs', 6), new Then('lunch', [12, 25])], ends: `{contact} was early, and {tec} had come back for {tec.his} gloves. They met on your step. There was a silence, and then they both began to say that they'd got the wrong house, and then they looked at each other, and {tec} laughed first.` },
          ],
        },
        neither: { say: `Tell each of them that you couldn't possibly.`, hint: `They'd each think that you'd said yes to the other.`, does: [new Forgotten(0.5), new Esteem('tec', 'v2_al_soup', 8), new Esteem('contact', 'v2_al_soup', 8), new Name('honour', 3), new Then('lunch', [60, 100])], ends: `By the Friday both things had been done, and you hadn't asked for either. Neither of them could be sure what you'd told the other one. {tec} sent a fruit cake.` },
      },
    },
    lunch: {
      stamp: 'ONE O\'CLOCK', art: 'table', mood: 'light', size: 0.6, with: ['contact', 'tec'], meets: ['place'],
      title: 'One menu',
      words: `[place?They're at the table in the window of {place}|They're at the table in the window], {tec} and {contact}, and they've got one menu between them. {tec} is laughing. You've known {tec.him} all this time, and you didn't know that {tec.he} had a tooth missing on that side.\n\nYou'd come to think of it as weather, those two cars. You hadn't thought of them as people who'd get hungry at the same time. {contact} sees you through the glass. {contact.He} doesn't wave. {contact.He} puts out a foot, and pushes the third chair away from the table.`,
      opens: [long((l) => { if (l.two) l.two.until = 0; })],
      answers: {
        sit: { say: `Sit down.`, hint: `There's a chair. You'd hear what's been decided.`, does: [new Esteem('tec', 'v2_al_lunch', 8), new Esteem('contact', 'v2_al_lunch', 8), new Noise('jobs', 5), writes('We have come to an arrangement with the police. {He} was at the table.')], ends: `They'd worked it out on the back of the menu. The police have you from Monday to Thursday, and the Annex has you at weekends. "We thought that you'd want your Fridays," {contact} said. The soup was good. {tec} ate yours.` },
        menu: { say: `Pay for their lunch, and ask the waiter for that menu.`, hint: `It has both their names on the back of it, and all the days of the week.`, cost: 'bill', booked: 'lunch, for the police and the government', does: [stands('even'), has('A menu. They\'ve divided up your week on the back of it, and both of them have signed.'), new Dread('tec', 'v2_al_menu', 12), new Dread('contact', 'v2_al_menu', 10), new Name('cunning', 5)], ends: `The waiter brought it to you folded up in a napkin. Monday to Thursday, it says, police. Weekends, Annex. Fridays, a question mark, and two signatures. By the time that they'd looked round for it you'd gone, and there were two coffees coming that they hadn't ordered.` },
        by_: { say: `Walk on.`, hint: `They'd go on with it, and you wouldn't know what it was.`, does: [new Noise('jobs', 9), new Noise('rackets', 5), writes('Saw us at lunch, and walked on. I kept the chair out until the coffee.')], ends: `On the Monday there was one car, with {tec} in it. On the Saturday there was one car, with a grey hat. On the Friday there was nobody at all, and you couldn't sleep.` },
      },
    },
  },
  memories: { v2_al_soup: '{who} sent soup out to two cars in {yr}, one pot and two spoons.', v2_al_stirred: '{who} was telling two offices two things in {yr}, and {you} were one of the offices.'.replace('{you} were', '{you} worked in'), v2_al_lunch: '{who} sat down at lunch with {you} in {yr}, and there was one menu.', v2_al_menu: '{who} has a menu with {your} name on the back of it, from {yr}.' },
});
acts('an', {
  two: {
    label: 'Set the police against them', hint: 'Each of them would rather lose you than let the other one have you.', hours: 2, tip: 'You let somebody at the precinct know that the Annex is interested, and you let the Annex know that the police are. For some months they get in each other\'s way, and what the police have heard about you is mislaid. It can\'t last. People who sit in cars for a living get talking.',
    can: ({ w }) => { const l = annexOf(w)?.long; return !terms(w) ? '' : !police(w).length ? 'There\'s no policeman who\'s interested enough.' : l?.two && l.two.until > w.day ? 'They\'re at it already.' : l?.two && w.day - l.two.last < 14 * 365 ? 'It only works on people who\'ve never met.' : !free(w, P(w, annexOf(w)!.contact)) ? 'There\'s nobody at that number.' : undefined; },
    subs: ({ w }) => police(w).slice(0, 3).map((p) => ({ key: String(p.id), label: `${nm(p)}, ${p.role === 'captain' ? 'the captain of your precinct' : 'who has your cases'}`, hint: `${He(p)}'d hear it from somebody who wasn't supposed to have said it.` })),
    run: ({ c, w, rng }, _t, a) => { const p = P(w, Number(a)); if (!p) return ''; longOf(w).two = { tec: p.id, until: w.day + 240, last: w.day }; longOf(w).last = w.day; begin(c, TWO, { tec: p.id, contact: annexOf(w)!.contact }, rng.int(9, 16)); return `You left a word with a barber who cuts ${nm(p)}'s hair, and another with a man who sells umbrellas. Then you went home, and drew the curtains, and left a gap.`; },
  },
});
void era; void lived;
export const twoIdea: Idea = {
  key: 'two', stories: [TWO], shows: ['an.two'],
  // while they're at it, nobody writes anything down
  month: ({ w }, _a, l) => { if (!l.two || l.two.until < w.day) return; const o = mine(w), p = me(w); p.heat = (p.heat ?? 0) * 0.8; if (o) { const g = orgOf(w, o); g.noise.jobs = lim(g.noise.jobs * 0.85); g.noise.rackets = lim(g.noise.rackets * 0.85); } },
  keep: (l) => [l.two?.tec],
};
