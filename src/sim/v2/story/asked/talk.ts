// Will he talk? The police have a face and want a name for it, and the face is somebody the player knows.
import { Bond, Dread, Esteem, Heat, Name, OutfitHeat, Slight, Standing, Wound } from '../../../cards/results';
import { Close, RING } from '../../../directors/close';
import { PersonPart } from '../../../directors/parts';
import { leaveLife } from '../../../scenekit';
import { by, sum } from '../../scenes/cast';
import { Then } from '../../scenes/kit';
import { Dies, Jailed, Noise, Talk } from '../../scenes/results';
import { did, about, from, question, somebody, stands } from '../kit';

const next = new Then('turn', [40, 80]);
export const TALK = question('talk', {
  name: 'Will he talk?', about: 'The police have a photograph with somebody you know in it, and want a name.',
  ask: 'Will {who} talk?', tip: 'The police have taken an interest in somebody who knows things about you. It goes by what you have done for them lately, and what you have done to them, in any letter. It can end with a friend for life, or with your name on a statement.',
  rests: 7, first: 'photo', near: { photo: 1, desk: 2, corner: 2, offer: 3, shut: 4, brown: 4, gone: 4 },
  suits: (_c, x) => 0.5 + about(x, 'law') * 3 + about(x, 'work') * 0.7 + (x.who.outfitId !== null ? 0.5 : 0),
  cast: { who: somebody(), from: from() },
  later: { near: new Close([RING.mate, RING.siblings, RING.parents, RING.children, RING.friends], { to: 'who', age: [17, 90], optional: true }), cop: new PersonPart({ roles: ['detective', 'sergeant'], sex: 'm', optional: true }), fee: sum(90) },
  doors: { turn: (s) => (did(s, 'photo:name') && !did(s, 'desk') ? 'desk' : stands(s) >= 16 ? 'shut' : stands(s) <= -5 ? 'brown' : did(s, 'offer') ? 'shut' : 'offer') },
  chapters: {
    photo: {
      stamp: 'A PHOTOGRAPH', art: 'street', mood: 'tense', size: 0.5, with: ['who'], meets: ['cop'], title: ['Who\'s that with you?', 'Third from the left'],
      words: [
        `[from:law? It's the same business as before, and it has got as far as photographs.|A man in a brown hat has sat down at your table and put a photograph next to your eggs.] It's you, on the steps of a building, and somebody is holding the door. You can see the whole face. It's {who.name}.\n\n[cop? "I know you," says {cop.name}. "Who's that?"|"I know you," he says. "Who's that?"]`,
        `[cop? {cop.name} has been round the barbers with a photograph, and now {cop.he} has brought it to you.|The police have been round the barbers with a photograph, and now they've brought it to you.] There are nine people in it, outside a christening. You're second from the left. Somebody has drawn a ring in pencil round the one next to you, which is {who.name}.\n\nThey'd only like to know what {who.he}'s called.`,
      ],
      answers: {
        name: { say: `"That's {who.name}."`, hint: `They'd leave you alone for a while. {who.He} might work out where they got it.`, does: [new Heat(-10), new Noise('jobs', -6), new Then('turn', [15, 35])], ends: `He writes it on the back, in pencil, and asks you how it's spelt. You tell him. He pays for the eggs.` },
        warn: { say: `"Never seen {who.him}." Then go and warn {who.him}.`, hint: `They'd know that it was a lie. {who.He}'d know whom to thank.`, does: [new Heat(5), new Bond('who', 'v2_q_warned', 15), next], ends: `{who} was having {who.his} tea. {who.He} puts the lid back on the jam, and asks you which building. It's the only thing that {who.he} asks.` },
        deny: { say: `"I never forget a face. I've forgotten that one."`, hint: `It costs you nothing today, and {who} would hear about it from somebody else.`, does: [new Heat(3), new Slight('who', 'v2_q_unwarned', 5), next], ends: `"It'll come to you," he says. He leaves the photograph. It's quite a good one of you.` },
        pay: { say: `Ask what the photograph costs. {fee}.`, cost: 'fee', booked: 'a photograph', hint: `It'd be the only print. So he'd tell you.`, does: [new Noise('jobs', -3), new Then('turn', [70, 120])], ends: `It was the only print. You burn it in a saucer, and the café opens a window. He had the negative in his other pocket, and he takes it home with him.` },
      },
    },
    desk: {
      stamp: 'YOUR DOOR', art: 'door', mood: 'dark', size: 0.5, meets: ['near', 'fee'], title: 'They had the name written down',
      opens: [new Jailed('who', 0.6, 'something in a photograph')],
      words: `They came for {who.name} at six in the morning. They had {who.his} name on a piece of paper, and it was spelt right, which it never is.\n\n[near? {near.name} is at your door with no coat on. {near.He}'d like to know who in this city can spell.|The whole street is asking who in this city can spell.]`,
      answers: {
        lawyer: { say: `Send a lawyer, and say nothing about why. {fee}.`, cost: 'fee', booked: 'a lawyer for somebody in a photograph', hint: `It might be taken for kindness. It nearly is.`, does: [new Bond('who', 'v2_q_lawyer', 20), new Then('turn', [230, 300])], ends: `The lawyer gets it down to some months. {who} sends you a letter to say that you're the only one who did anything. You keep it in a drawer that you don't use.` },
        own: { say: `Say that it was you.`, if: 'near', hint: `{near} would tell {who.him} the next time that they let anybody in.`, does: [new Wound('who', 'v2_q_named', 26), new Wound('near', 'v2_q_named_mine', 18), new Name('honour', 6), new Then('turn', [230, 300])], ends: `{near} looks at you for some time. "He could have said no, you know," {near.he} says at last, about the policeman. Then {near.he} goes home, still without a coat.` },
        blame: { say: `"Somebody at the precinct can read."`, hint: `It goes by your cunning.`, does: [new Then('turn', [230, 300])], goes: [
          { odds: by('cunning', 0.35), ends: `It's all over the street by noon that there's a clerk at the precinct with a dictionary. He has to move.` },
          { does: [new Wound('who', 'v2_q_named', 24), new Name('honour', -5)], ends: `Nobody says anything. It's very quiet, and then somebody remembers that you had eggs with a man in a brown hat.` },
        ] },
      },
    },
    corner: {
      stamp: 'THE CORNER', art: 'bar', mood: 'tense', size: 0.4, title: 'Two coffees', with: ['who'],
      words: `{who.name} has been seen at a lunch counter with a policeman. There were two coffees and one bill.`,
      answers: { ask: { say: `Ask {who.him} who paid.`, hint: `{who.He}'d have to say something.`, does: [next], ends: `"He did," says {who}. "I had the pie."` }, wait: { say: `Let it go.`, hint: `{who.He} may come to you.`, does: [next], ends: `You have your coffee somewhere else for a while.` } },
    },
    offer: {
      stamp: 'LATE', art: 'door', mood: 'tense', size: 0.55, title: ['A house with a porch', 'They\'ve made an offer'], with: ['who'], meets: ['fee'],
      words: `{who.name} is on your stairs at midnight, holding {who.his} hat. They've offered {who.him} a house in another state, with a porch. There'd be a new name to go with it. All {who.he}'d have to do is tell them about you.\n\n"I said that I'd think about it," says {who}. "I've thought about it all the way here."`,
      answers: {
        ask: { say: `"What do you need, so that you don't have to?"`, hint: `You'd be asked for {fee}, and to mean it.`, cost: 'fee', booked: 'not a porch', does: [new Bond('who', 'v2_q_porch', 20), new Then('turn', [50, 100])], ends: `It's the rent, and a tooth, and somebody to sit with {who.his} mother on Thursdays. You write all three down. {who.He} laughs at the list, and has to hold on to the rail.` },
        trust: { say: `"You came here first. That'll do me."`, hint: `It'd cost nothing, and {who.he}'d have to live up to it. It goes by your presence.`, goes: [
          { odds: by('presence', 0.35), does: [new Bond('who', 'v2_q_trusted', 17), new Then('turn', [50, 100])], ends: `{who.He} puts {who.his} hat on. "I never liked porches," {who.he} says. "You have to talk to people."` },
          { does: [new Slight('who', 'v2_q_shrugged', 9), new Then('brown', [50, 90])], ends: `{who.He} waits to see if there's any more. "Right," {who.he} says, and goes down the stairs slowly, in case there is.` },
        ] },
        fear: { say: `Tell {who.him} what happened to the last one with a porch.`, hint: `{who.He}'d be too frightened to talk, for as long as it lasted.`, does: [new Dread('who', 'v2_q_porch_story', 24), new Wound('who', 'v2_q_porch_story', 9), new Then('turn', [50, 100])], ends: `You tell it quietly, with the name of the town in it. {who} says that {who.he}'d only come to let you know. {who.He} has left {who.his} hat behind, and doesn't come back for it.` },
      },
    },
    shut: {
      stamp: 'THE PRECINCT', art: 'bars', mood: 'warm', size: 0.7, title: ['The price of fish', 'Nineteen hours'], with: ['who'], meets: ['fee'],
      words: `They had {who.name} in a room for nineteen hours. They asked about you two hundred times, and {who.he} told them the price of fish. Cod, and then mackerel, and what it had been before the war. A lawyer who was there on other business says that it was the finest thing he ever heard.\n\nThey're going to give {who.him} a year for it.`,
      answers: {
        keep: { say: `Look after everything until {who.he}'s home. {fee}.`, cost: 'fee', booked: 'a year of somebody else\'s rent', hint: `Everybody would know what it's worth to keep quiet about you.`, does: [new Jailed('who', 1, 'contempt, and the price of fish'), new Bond('who', 'v2_q_fish', 38), new Name('generosity', 6), new Talk(2, 6)], ends: `The rent is paid on the first, every month. When {who.he} comes out there's a dinner, and somebody has thought it would be funny to serve fish. {who} eats all of it.` },
        instead: { say: `Walk in, and say that it was all yours.`, hint: `They'd have to let {who.him} go. They'd have a great deal of time for you.`, does: [new Heat(30), new OutfitHeat(10), new Bond('who', 'v2_q_walked_in', 45), new Name('honour', 14), new Standing(6)], ends: `They let {who} out by the side door while you're going in by the front. You see each other through the glass. {who} says something, and you can't hear it, but it's short, and it isn't a price.` },
        nothing: { say: `"{who.He} knew what it was."`, hint: `{who.He}'d do the year. {who.He}'d do it thinking.`, does: [new Jailed('who', 1, 'contempt, and the price of fish'), new Wound('who', 'v2_q_fish_forgot', 24), new Talk(0, -6)], ends: `{who} does the year. On the day that {who.he} comes out {who.he} buys a whole cod and has it sent to your house, with the bill.` },
      },
    },
    brown: {
      stamp: 'A STATEMENT', art: 'paper', mood: 'dark', size: 0.8, title: ['Eleven pages', 'Signed on every page'], with: ['who'], meets: ['fee'],
      words: `{who.name} has talked. It's eleven pages, and somebody who types for the prosecutor has let you read the first two. It starts with you, and with what you did to {who.him}, and when.\n\n{who.He} signs it in the morning. Tonight {who.he}'s in a hotel by the station, with one policeman, who likes his supper at nine.`,
      answers: {
        go: { say: `Go and see {who.him} at nine, by yourself.`, hint: `You'd have half an hour, and would have to be sorry. It goes by your presence.`, goes: [
          { odds: by('presence', 0.25), does: [new Bond('who', 'v2_q_sorry', 24), new Slight('who', 'v2_q_late', 6), new Heat(4)], ends: `You don't bring anything and you don't say what you'd do. You say that page one is true. {who} is quiet for a long time. In the morning {who.he} tells them that it's a story, and that {who.he} has always wanted to write.` },
          { does: [new Heat(26), new OutfitHeat(18), new Wound('who', 'v2_q_late', 22)], ends: `{who} hears you out. "You should've come in the spring," {who.he} says. {who.He} signs all eleven pages, and has asked for a twelfth.` },
        ] },
        train: { say: `Two tickets, and {fee}, and no questions.`, cost: 'fee', booked: 'two tickets', hint: `{who.He}'d never come back. You'd never be sure.`, does: [(s) => { const p = s.p('who'); if (p && p.outfitId !== null && p.rank === 'associate') leaveLife(s.c, p); if (p) p.away = { since: s.w.day, until: s.w.day + 2600, why: 'a fresh start', where: 'a town with one street' }; }, new Heat(6), new Slight('who', 'v2_q_ticket', 12)], ends: `The policeman comes back from his supper to an open window. There's a postcard, two years later, of a street. Somebody has put a cross over one of the houses. It's got a porch.` },
        end: { say: `Send somebody at nine.`, hint: `There'd be no page one. Everybody {who.he} ever knew would know why.`, does: [new Dies('who', 'shot', 'you', { place: 'in a hotel by the station', reason: 'eleven pages' }), new Name('menace', 12), new Heat(10), new Talk(4, -4)], ends: `The policeman has the veal. When he goes back up the light's still on, and the pages are on the bed in the right order, with nothing at the bottom of any of them.` },
        stand: { say: `Let {who.him} sign it.`, hint: `You'd earned the first two pages. The police would have all eleven.`, does: [new Heat(32), new OutfitHeat(20), new Esteem('who', 'v2_q_let_sign', 14), new Name('honour', 6)], ends: `They read it out to you that Friday. It's fair, on the whole. {who} has even put in the time that you lent {who.him} an umbrella.` },
      },
    },
    gone: {
      stamp: 'NO ANSWER', art: 'paper', mood: 'plain', size: 0.3, title: 'Nobody to ask', words: `The police have stopped asking about the photograph. [who? {who.name} isn't where anybody can ask {who.him} anything, and it may be years.|{who.name} is dead, and has taken whatever {who.he} would have said with {who.him}.]`,
      answers: { ok: { say: `Burn your copy.`, hint: `There isn't anything else to do.`, does: [new Heat(-4)], ends: `It takes two matches. It was quite a good one of you both.` }, keep: { say: `Keep it.`, hint: `Somebody ought to.`, does: [new Name('honour', 1)], ends: `You put it in the back of the clock. It slows the clock down.` } },
    },
  },
  memories: {
    v2_q_warned: '{who} came in {yr} to tell {you} about a photograph, and got a worse name with the police for it.', v2_q_unwarned: 'The police had {your} picture in {yr}, and {who} knew, and {you} heard it at the barber\'s.',
    v2_q_lawyer: '{who} sent {you} a lawyer in {yr}, when nobody else did anything.', v2_q_named: '{who} gave {your} name to the police in {yr}, and spelt it for them.', v2_q_named_mine: '{who} gave the police a name in {yr}, and it was one of {your} own.',
    v2_q_porch: '{who} asked what {you} needed in {yr}, and wrote it down, and did all three.', v2_q_trusted: '{you} went to {who} with a secret in {yr}, and {who} said that it would do.', v2_q_shrugged: '{you} told {who} the truth in {yr}, and got very little for it.',
    v2_q_porch_story: '{who} told {you} a story about a porch in {yr}.', v2_q_fish: '{who} paid the rent for a year, from {yr}, because {you} had talked about fish.', v2_q_walked_in: '{who} walked into a precinct in {yr} so that {you} could walk out.',
    v2_q_fish_forgot: '{you} went away for {who} in {yr}, and {who} said that {you} had known what it was.', v2_q_sorry: '{who} came to a hotel in {yr} to say sorry, and brought nothing.', v2_q_late: '{who} should have come in the spring of {yr}, and came in the autumn.',
    v2_q_ticket: '{who} bought {you} a ticket in {yr}, one way.', v2_q_let_sign: '{you} signed eleven pages about {who} in {yr}, and {who} let it be read out.',
  },
  after: (s, e) => ({ keep: '{who.name} talked about fish for nineteen hours, and {you} paid the rent for a year.', instead: '{you} walked into a precinct so that {who.name} could walk out.', nothing: '{who.name} did a year for {you}, and sent a cod.', go: 'There were eleven pages about {you} once, and {you.he} went to see about them alone.', train: '{who.name} got on a train, with a statement that nobody had signed.', end: '{who.name} was to sign something in the morning, and was dead at nine.', stand: '{who.name} signed eleven pages about {you}, and they were fair.' } as Record<string, string>)[e] ?? (s.there('who') ? undefined : 'Nobody ever found out whether {who.name} would have talked.'),
});
