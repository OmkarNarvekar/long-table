// No. He showed them the door, and they respect it. Then for a year or so small things are slow: a licence, a telephone. It's never explained,
// and it's never quite an accident. After that somebody comes to say that they were sorry about the telephone.
import '../../../cards/family/card';
import { Bond, Esteem, Name, Slight } from '../../../cards/results';
import { NotePart, PersonPart } from '../../../directors/parts';
import { acts, mine, P, venuesOf, free, isAlive } from '../../kit';
import { begin, Marks, Story, Then } from '../../scenes/kit';
import { stranger, sum } from '../../scenes/cast';
import { Forgotten } from '../../scenes/results';
import { acquainted } from '../meet';
import { annexOf, longOf, written } from '../state';
import { by, has, Kept, long, owes, stands, terms, writes, type Idea } from './kit';

export const SLOW = new Story('v2_al_slow', {
  name: 'The Annex: things are slow', about: 'You showed them the door. Your licence is taking a very long time to come.',
  rests: 25, first: 'counter', cast: { contact: new Kept((w) => annexOf(w)?.contact) },
  later: { clerk: new PersonPart({ roles: ['clerk'], life: false, also: (p, { w }) => stranger(w, p) }), baker: new PersonPart({ roles: ['baker', 'shopkeeper'], life: false, age: [21, 80], also: (p, { w }) => stranger(w, p), better: (p) => (p.role === 'baker' ? 20 : 1) }), note: sum(25), shop: new NotePart(({ w }) => { const o = mine(w), v = o && venuesOf(w, o).find((x) => x.front); return v ? v.name : ''; }) },
  arranges: (c) => { acquainted(c); annexOf(c.w)!.stands = 'cool'; longOf(c.w).slow = { since: c.w.day }; },
  chapters: {
    counter: {
      stamp: 'CITY HALL', art: 'paper', mood: 'light', size: 0.4, with: ['clerk'], meets: ['clerk'],
      title: 'Counter four',
      words: `Your licence to drive ran out two months ago, and the new one hasn't come. {clerk}, at counter four, remembers it very well. {clerk.He} had it on Monday. {clerk.He} has looked in the tray, and under the tray, and {clerk.he} has held the blotter up to the window.\n\n"It's only waiting for a signature," {clerk.he} says. "It's gone up." {clerk.He} doesn't know where up is. There are nine people behind you in the line. All nine of them have come about the same thing, and all nine of them get it.`,
      answers: {
        wait: { say: `"I'll come back on Thursday."`, hint: `You've got the patience, and it's a nice building.`, does: [new Bond('clerk', 'v2_al_counter', 8), new Then('baker', [90, 160])], ends: `You came back on the Thursday, and on the Thursday after that. {clerk.He} was always pleased to see you. By the sixth week {clerk.he} was keeping you a chair, and {clerk.he} had begun to ask your advice about a landlord.` },
        pay: { say: `Put a folded note under the blotter.`, hint: `It's how things come down again.`, cost: 'note', does: [(s) => { s.you.wealth += s.n('note'); }, new Then('baker', [90, 160])], ends: `{clerk} looked at it. Then {clerk.he} came after you, down all the steps, without a coat on, and gave it back. "Not for this one," {clerk.he} said. In your whole life, nobody in that building has ever given it back.` },
        read: {
          say: `Read it upside down, while {clerk.he} looks for a pen.`, hint: `It goes by your cunning.`,
          goes: [
            { odds: by('cunning', 0.3), does: [new Marks('slip', 'yes'), has('A slip of paper that says "No hurry", with initials on it.'), new Then('baker', [90, 160])], ends: `There was a slip of paper pinned to the corner, no bigger than a tram ticket. "No hurry," it said, in pencil, and there were initials. You know somebody with those initials. You've got the slip, and {clerk} has got the pin.` },
            { does: [new Then('baker', [90, 160])], ends: `{clerk} turned it over. "I shouldn't," {clerk.he} said, and for the first time that day {clerk.he} wasn't smiling. "I did, once. I used to be on the second floor."` },
          ],
        },
      },
    },
    baker: {
      stamp: 'THE BAKERY', art: 'telephone', mood: 'light', size: 0.5, with: ['baker'], meets: ['baker'],
      title: 'Eleven calls for you',
      words: `Your telephone has been dead since Tuesday. A man came, took it off the wall, blew into it, and hung it up again. There's nothing wrong with it, he said. He'd never seen one in better condition.\n\nThis morning {baker} has come round, with flour up to {baker.his} elbows and a paper bag with writing on it. All your calls are ringing at the bakery. {baker.He}'s taken them down between the loaves. [an outfit? The third one says that the truck will be at the pier at four, and to bring the boys.|The third one says that somebody can get it for you, and not to use the front door.] {baker} has put them down for six rolls.`,
      answers: {
        keep: { say: `"Would you mind keeping the list?"`, hint: `You'd get your calls. {baker.He}'d know a great deal about you.`, does: [new Bond('baker', 'v2_al_calls', 16), new Then('sorry', [140, 220])], ends: `{baker} did it for seven months. {baker.He} answered "Bakery", very loudly, so that they'd know. {baker.He} never missed one, and {baker.he} never once asked you what any of it meant. {baker.He} did want to know if the pier would like seeds on them.` },
        line: { say: `Give everybody {baker}'s number, and put somebody in there to answer it.`, hint: `Who'd listen to a bakery?`, does: [new Forgotten(0.4), new Name('cunning', 4), new Esteem('baker', 'v2_al_calls', 10), new Then('sorry', [140, 220])], ends: `It's the best line that you ever had. Nobody listens to a bakery. For seven months half of what went on in the neighbourhood was ordered by the dozen, and {baker} says that {baker.his} takings have never been so high, and {baker.he} doesn't know why.` },
        lose: { say: `"Tell them that I've gone away."`, hint: `They'd stop ringing. So would everybody.`, does: [new Slight('baker', 'v2_al_calls', 3), new Then('sorry', [140, 220])], ends: `You missed a christening, and a horse, and somebody who'd come a long way. {baker.He} told all of them that you'd gone to the seaside, because {baker.he} thought that it sounded nice. People still ask you how it was.` },
      },
    },
    sorry: {
      stamp: 'YOUR FRONT DOOR', art: 'door', mood: 'light', size: 0.6, with: ['contact'],
      title: 'Somebody has rung the bell',
      words: `It's {contact.name}, on the step, with a hat in {contact.his} hand. {contact.He} has never used the bell before. {contact.He} says that it's a very nice one.\n\n"I was sorry to hear about the telephone," {contact.he} says. "And there was something about a licence, I understand." {contact.He} isn't saying that it had anything to do with anybody. {contact.He} was sorry when {contact.he} heard, and {contact.he} was passing. {contact.He} looks over your shoulder, at the kitchen, and at the hook with the cup on it.`,
      answers: {
        what: { say: `"What telephone?"`, hint: `You've managed. {contact.He}'d have to go back and tell them so.`, does: [long((l, s) => { l.slow = { since: l.slow?.since ?? s.w.day, over: 'proud' }; }), new Esteem('contact', 'v2_al_what', 18), new Name('honour', 5), writes('Asked me what telephone.')], ends: `{contact.He} looked at you for some time, and then {contact.he} put {contact.his} gloves on. {contact.He} had got as far as the gate when it rang. It was the first time in ten months. You let {contact.him} hear it ring, and you went and answered it. It was somebody who wanted two dozen rolls.` },
        slip: { say: `Put "No hurry" on the hall table, the right way up for {contact.him}.`, hint: `{contact.He}'d know the writing.`, if: 'slip:yes', does: [long((l, s) => { l.slow = { since: l.slow?.since ?? s.w.day, over: 'even' }; }), stands('even'), owes(1), new Esteem('contact', 'v2_al_what', 14), writes('Has a slip of paper of mine. I have been spoken to about initials.')], ends: `"Ah," {contact.he} said. {contact.He} asked if {contact.he} could have it back. You asked if {contact.he} happened to have your licence on {contact.him}. It was in {contact.his} other pocket. You both stood there, and neither of you wanted to go first.` },
        in: { say: `"You'd better come in."`, hint: `You'd be on terms with them again. They'd ask you for something, one day.`, does: [long((l, s) => { l.slow = { since: l.slow?.since ?? s.w.day, over: 'in' }; }), stands('working'), new Bond('contact', 'v2_al_what', 10), writes('Let me in. {He} made the coffee.')], ends: `{contact.He} washed up afterwards, and dried the cup, and hung it on the wrong hook. You both looked at it. The licence came on the Saturday, with an apology. It was signed by somebody who's been dead for two years.` },
        shut: { say: `Shut the door.`, hint: `They'd respect that as well.`, does: [long((l, s) => { l.slow = { since: l.slow?.since ?? s.w.day, over: 'shut' }; }), new Slight('contact', 'v2_al_what', 6), writes('Shut the door. {He} has very good hinges.')], ends: `You heard {contact.him} stand there. After a while {contact.he} rang again, just once, and went away. It is a nice bell. You'd never listened to it from the inside.` },
      },
    },
  },
  memories: { v2_al_counter: '{who} came to counter four every Thursday in {yr}, and never once shouted.', v2_al_calls: '{who} had calls that rang at the bakery, for most of {yr}, and {you} wrote them down.', v2_al_what: '{you} went to say sorry to {who} about a telephone, in {yr}.' },
});
acts('an', {
  ring: { label: 'Ring the number on the card', hint: 'There\'s no name on it. Somebody would answer.', hours: 1, tip: 'You showed them the door. If you ring, you\'re on terms again: they\'ll ask you for things, and each one is worth a door.', can: ({ w }) => (annexOf(w)?.stands !== 'cool' ? '' : !isAlive(P(w, annexOf(w)!.contact)) ? 'There\'s nobody at that number.' : undefined), run: ({ w }) => { annexOf(w)!.stands = 'working'; const l = longOf(w); if (l.slow) l.slow.over ??= 'rang'; written(w, 'Rang. I let it ring twice more, so as not to seem keen.'); return 'It rang three times. Nobody said hello. You said your name, and you could hear somebody writing it down. "Thank you," they said, and that was the whole of the call.'; } },
  out: { label: 'Tell them that you\'ve finished with them', hint: 'They\'d respect it. After that, things may be slow.', hours: 1, hard: true, tip: 'They won\'t ask you for anything again, and they won\'t open any doors, not even the ones that they owe you. They never threaten. Your licence may take a very long time to come.', can: ({ w }) => (!terms(w) ? '' : undefined), run: ({ w }) => { const a = annexOf(w)!; a.stands = 'cool'; a.owed = 0; longOf(w).slow = undefined; written(w, 'Says that {he}\'s finished with us. They all say it once.'); return 'You went down to the bench, and said it to the harbour. There was a pause. "Of course," somebody said, and gave you the last of the bread. You were halfway home before you thought that it was a very short pause.'; } },
});
export const slowIdea: Idea = {
  key: 'slow', stories: [SLOW], shows: ['an.ring', 'an.out'],
  month: (c, a, l) => { const { w, rng } = c; if (a.stands !== 'cool' || l.slow || w.player.auto || !free(w, P(w, a.contact))) return; if (begin(c, SLOW, { contact: a.contact }, rng.int(40, 90))) l.slow = { since: w.day }; },
};
