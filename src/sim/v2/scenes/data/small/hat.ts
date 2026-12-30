// The lucky hat. The best that they've got won't work without it, and it's in a police evidence room with a number on it. Everybody can see that
// it's about the hat. It may be, and it may be about something that anybody could have seen from across the table: the coffee in the saucer,
// or whose sock that is. The hat has a past too (a raffle at a dentists' dance), and whoever listened to it can pick it out in the dark.
import { Bond, Esteem, Gain, Health, Heat, Learns, Name, Owes, Rises, Slight, Standing, Shame } from '../../../../cards/results';
import '../../../../cards/family/card';
import type { Stage } from '../../../../cards/stage';
import type { Role } from '../../../../data/jobs';
import { NotePart, PersonPart, ReasonPart, SumPart } from '../../../../directors/parts';
import { askedOf } from '../../../../scenekit';
import { befell, makeThing } from '../../../../things';
import { practise, tradeLevel, tradesOf } from '../../../../trades';
import { age, has, isAlive } from '../../../../world';
import { me, mine, P, type Person, type World } from '../../../kit';
import { by, notIn, sum } from '../../cast';
import { Marks, said, Story, Then } from '../../kit';
import { Jailed, Noise } from '../../results';

const TRADES: Role[] = ['wheelman', 'mechanic', 'gun'];
const best = (p: Person) => TRADES.reduce((a, b) => ((tradesOf(p)[b] ?? 0) > (tradesOf(p)[a] ?? 0) ? b : a));
const good = (p: Person) => tradeLevel(p, best(p));
/** The smallest of his, if it's still of an age to hold on to his leg. */
const small = (w: World, p: Person) => p.children.map((k) => P(w, k)).find((k) => isAlive(k) && age(w, k) >= 1 && age(w, k) < 5);
const ours = (p: Person, w: World) => p.outfitId === mine(w)?.id && p.rank !== 'boss' && p.id !== me(w).id;
/** The one about what it was really about can come before Friday, or after it. */
const worked = (s: Stage) => s.x.friday === 'done';
/** It goes home with somebody, and may still be about when he isn't. */
const keeps = (who: string, text: string) => (s: Stage) => { const p = s.p(who); if (p) { const t = makeThing(s.w, 'hat', 'A grey hat with a hole in the brim', { owner: p }); befell(s.w, t, text); } };
const taught = (s: Stage) => { const a = s.p('man'), b = s.p('young'); if (a && b) practise(s.c, b, best(a), 14, `${a.first} ${a.last} showed him how`); };

export const HAT = new Story('v2_s_hat', {
  name: 'The lucky hat', about: 'He won\'t work without it, and it\'s in a police evidence room.', small: true,
  rests: 45, first: 'works', needs: ['an outfit'],
  cast: {
    man: new PersonPart({ life: true, age: [24, 76], also: (p, { w }) => ours(p, w) && good(p) >= 1, better: (p, { w }) => good(p) ** 2 * (small(w, p) || age(w, p) >= 50 ? 2 : 1) }),
    truth: new ReasonPart({
      hands: ({ w }, so) => { const p = w.people[Number(so.man)]; return age(w, p) >= 52 || has(p, 'drinker') || has(p, 'badhand') || has(p, 'sickly') ? 3 : 0; },
      child: ({ w }, so) => (small(w, w.people[Number(so.man)]) ? 4 : 0), faith: () => 1.6,
    }),
  },
  later: {
    kid: new PersonPart({ age: [1, 5], optional: true, also: (p, { w }, so) => p.id === small(w, w.people[Number(so.man)])?.id }),
    trade: new NotePart(({ w }, so) => best(w.people[Number(so.man)])), own: new NotePart(({ w }, so) => { const p = w.people[Number(so.man)]; return `${p.first[0]}. ${p.last[0]}.`; }),
    clerk: new PersonPart({ life: false, roles: ['clerk'], age: [24, 68], also: notIn('man') }), det: new PersonPart({ life: false, roles: ['detective'], age: [28, 64] }),
    hatter: new PersonPart({ life: false, roles: ['shopkeeper', 'seamstress'], age: [58, 92] }),
    sold: new PersonPart({ life: true, age: [20, 60], optional: true, also: (p, { w }) => p.outfitId !== null && p.outfitId !== mine(w)?.id && ['associate', 'soldier'].includes(p.rank) }),
    young: new PersonPart({ life: true, age: [17, 33], optional: true, also: (p, c, so) => ours(p, c.w) && notIn('man')(p, c, so), better: (p, { w }) => (p.outfitId === mine(w)?.id ? 1 : 0) }),
    small: sum(40), cost: sum(110), share: new SumPart(({ w }) => askedOf(w, me(w), 260)),
  },
  doors: { saturday: (s) => (s.x.truth === 'faith' ? 'well' : 'truth') },
  chapters: {
    works: {
      stamp: 'THE BACK ROOM', art: 'table', mood: 'light', size: 0.4, with: ['man'], meets: ['kid', 'young', 'share'],
      title: ['Hat, grey, one', 'The best that there is isn\'t coming'],
      words: [
        `There's a job on Friday, and it wants {man.name} and nobody else, because there's no better [trade:wheelman? driver|][trade:mechanic? hand with a safe|][trade:gun? shot|] in the outfit. {man.He} won't do it. {man.His} hat's in a police evidence room, with a number on it, and {man.he} doesn't work without {man.his} hat.\n\nIt went when they raided the card game, with nine chairs and a cake. It's grey. {man.He} won it at a dentists' dance, in a raffle. {man.He} was wearing it when somebody missed {man.him} from across a street, and there's a hole in the brim that {man.he} likes to put a finger through.\n\n[truth:hands? There's coffee in {man}'s saucer. Nobody else has spilt any.|][truth:child? {man} blows {man.his} nose, and puts the handkerchief away quickly. It's a very small sock.|][truth:faith? While {man.he} tells you this {man.he}'s building a house out of the sugar lumps. It's on its third floor.|] Everybody at the table is looking at you.`,
        `"It's only a hat," somebody has said, and {man.name} has gone and stood on the back step.\n\nIt isn't, though. It's grey, and {man.he} won it in a raffle at a dentists' dance, and one night somebody missed {man.him} from across a street and put a hole in the brim. {man.He} hasn't worked without it since. The police took it when they raided the card game, and gave it a number. And there's a job on Friday, and nobody here can [trade:wheelman? drive|][trade:mechanic? open a safe|][trade:gun? shoot|] like {man}.\n\nYou've been sent out to talk to {man.him}. [truth:hands? {man.He} has brought {man.his} coffee with {man.him}, and most of it's in the saucer.|][truth:child? {man.He} takes out a handkerchief, and it's a very small sock, and {man.he} puts it away again.|][truth:faith? {man.He}'s standing an egg on its end on the rail. It's the third one. {man.He} doesn't look round.|]`,
      ],
      answers: {
        clerk: { say: `Buy it back from whoever has the key.`, cost: 'small', booked: 'a clerk, for a hat', hint: `Everything in that cellar is for sale except the coffee. It'd be up to you to know the hat.`, does: [new Then('room', [1, 2])], ends: `It takes one telephone call. "Which hat?" they say. You say that it's grey, and there's a long laugh.` },
        det: { say: `Find out who signed for it last.`, hint: `Things do walk out of there. Sometimes they walk out on somebody's head.`, does: [new Then('worn', [1, 3])], ends: `It's in the book. "Hat, grey, one. For examination." It has been under examination since the week that they took it.` },
        hatter: { say: `Have another one made.`, cost: 'small', booked: 'one grey hat', hint: `It'd have to fool somebody who has slept in the real one.`, does: [new Then('hatter', [1, 2])], ends: `You draw it, on the back of an envelope. You're not good at brims.` },
        look: { say: `Buy {man.him} a drink, and don't mention hats.`, hint: `You'd be listening for something else. It goes by what there is to hear.`, goes: [
          { when: 'truth:hands', does: [new Learns('you', 'presence', 0.4), new Then('truth', [0, 1])], ends: `{man.He} lets you pour, and then {man.he} leaves it there. You talk about boxing. When {man.he} does pick it up {man.he} uses both hands, like a child with a bowl, and a good deal of it goes down {man.his} cuff. Then {man.he} looks to see if you saw.` },
          { when: ['truth:child', 'kid'], does: [new Learns('you', 'presence', 0.4), new Then('truth', [0, 1])], ends: `Out comes the sock again at the second glass. It's {kid}'s. When {man} goes out in the evening {kid} sits down on {man.his} foot and holds on to the leg, and {man.he} has to walk to the door with it. {man.He} shows you the walk.` },
          { does: [new Marks('nose', 'yes'), new Then('room', [1, 2])], ends: `You don't mention hats. {man} mentions nothing else. There's a list: eleven jobs with it on, and home for breakfast every time. "And don't let them give you the wrong one," {man.he} says. "You put your face in it, and it's like having a tooth out." So you'll have to go and get it.` },
        ] },
        other: { say: `[young? "Then {young} can do Friday."|"Then we'll do Friday without."]`, hint: `[young? {young.He}'s young, and has always wanted to be asked.|It'd be possible. It wouldn't be pretty.] {man} would hear about it, and {man.he}'d hear how it went.`, does: [new Slight('man', 'v2_hat_without', 8)], goes: [
          { when: 'young', odds: 0.55, does: [(s) => { const a = s.p('man'), b = s.p('young'); if (a && b) practise(s.c, b, best(a), 8, `${a.first} ${a.last} wouldn't, so somebody had to`); }, new Bond('young', 'v2_hat_asked', 14), new Rises('young', 6), new Gain('share', 2), new Rises('man', -4)], ends: `{young.name}, who's {young.age}, does it in a borrowed cap, and only breaks one thing. The next day {man} asks what sort of cap. You say that you didn't notice. {man.He} doesn't sleep, you hear.` },
          { does: [new Standing(-2), new Heat(4)], ends: `It takes all night, and somebody falls off a wall. What you bring home would about cover the wall. {man} is very nice about it, and that's the worst part.` },
        ] },
      },
    },

    // -------------------------------------------------------------- three ways to a hat
    room: {
      stamp: 'THE EVIDENCE ROOM', art: 'bars', mood: 'light', size: 0.3, with: ['clerk'], meets: ['clerk', 'own'], title: 'There are three of them',
      words: `It's in the cellar, behind a cage, and {clerk.name} has the key, a cheese sandwich and a cold. "Hat, grey, one," {clerk.he} reads. {clerk.He} puts three on the counter. The labels came off in the flood.\n\nThey've all got a hole in them. It's been that sort of year. Inside the first, in gold, it says {own}. The second has nothing inside it, and smells of cloves. {clerk} can't smell anything, and has to take your word for it. The third has a green feather, and it's much the best hat of the three.\n\n"You can sign for one," {clerk.he} says.`,
      answers: {
        gold: { say: `The one with the gold letters.`, hint: `They're the right letters.`, does: [new Marks('got', 'gold'), new Bond('clerk', 'v2_hat_clerk', 4), new Then('saturday', [3, 5])], ends: `{clerk} is glad to have cleared something up. You're on the stairs before it comes to you that people don't have their initials put in a hat that they've won in a raffle.` },
        cloves: { say: `The one that smells of cloves.`, hint: `It isn't what most people look for in a hat.`, does: [new Marks('got', 'hat'), new Learns('you', 'acumen', 0.5), new Bond('clerk', 'v2_hat_clerk', 4), new Then('saturday', [3, 5])], ends: `You put your face in it, to be sure. It's like having a tooth out. "Somebody's going to be pleased," says {clerk}, and puts the other two back in the cage.` },
        feather: { say: `The one with the feather.`, hint: `If you were going to be shot at, you'd want to look like that.`, does: [new Marks('got', 'feather'), new Bond('clerk', 'v2_hat_clerk', 4), new Then('saturday', [3, 5])], ends: `It's a lovely hat. You try it on in a shop window on the way home. The feather bothers you. Nobody had said anything about a feather.` },
        all: { say: `"I'll take the three."`, cost: 'small', booked: 'two more hats', hint: `{man} could choose. But the other two belong to somebody's trial.`, does: [new Marks('got', 'hat'), new Heat(4), new Noise('jobs', 2), new Name('cunning', 1), new Then('saturday', [3, 5])], ends: `{man} does it with {man.his} eyes shut, by the smell, and it takes {man.him} about a second. Upstairs, a man whom you've never met walks out of his trial, because nobody can find his hat.` },
      },
    },
    worn: {
      stamp: 'THE LUNCH COUNTER', art: 'bar', mood: 'light', size: 0.4, with: ['det', 'man'], meets: ['det', 'sold'], title: 'It suits him',
      words: `{det.name} is eating pie, and examining the hat by wearing it. {det.He} borrowed it on a wet night. The next morning somebody confessed to {det.him}, without being asked. Then there was a horse, at forty to one. Last week a man with a knife fell down a flight of stairs in front of {det.him} and knocked himself out.\n\n"All those years a policeman," {det.he} says, "and before that hat nobody ever held a door for me." {det.He} knows quite well whose it is. {det.He} has a hand on the brim, and one finger through the hole. "I can't do Mondays without it," {det.he} says. "You don't know what my Mondays were like."`,
      answers: {
        share: { say: `"Could you lend it, for Fridays?"`, hint: `{man} only needs it when there's work. The two of them would have to meet, every week, and hand over a hat.`, does: [new Marks('got', 'shared'), new Bond('det', 'v2_hat_fridays', 16), new Bond('man', 'v2_hat_friend', 8, 'det'), new Bond('det', 'v2_hat_friend', 8, 'man'), new Name('cunning', 3), new Then('saturday', [3, 5])], ends: `{det.He} thinks about it for the rest of the pie. Thursdays at six, then, behind the library, in a paper bag, so that {man} has it for Friday. {det.He} wants it brushed.` },
        cut: { say: `Cut the cards for it.`, cost: 'small', booked: 'a cut of the cards', hint: `If you believe in the hat, {det.he}'s the one who's wearing it.`, goes: [
          { odds: 0.3, does: [new Marks('got', 'hat'), new Esteem('det', 'v2_hat_cut', 8), new Then('saturday', [3, 5])], ends: `You get a nine. {det.He} gets a four, and looks up at the brim, as you'd look at a dog that has bitten you. Then {det.he} takes it off, and goes out into the rain, and you hear somebody shut a door in {det.his} face.` },
          { does: [new Marks('got', 'none'), new Then('saturday', [3, 5])], ends: `You get a king. {det.He} gets an ace. "You see?" {det.he} says. {det.He} isn't even pleased. {det.He} leaves your money as the tip, and the girl behind the counter gives {det.him} a second piece of pie for nothing.` },
        ] },
        trade: { say: `Give {det.him} {sold}, and where the guns are.`, if: 'sold', hint: `{det.He}'d take that over any hat. {sold} would go to prison, and it's nobody of yours.`, does: [new Jailed('sold', 2, 'a name on a napkin'), new Marks('got', 'hat'), new Name('honour', -8), new Heat(-8), new Bond('det', 'v2_hat_name', 14), new Then('saturday', [3, 5])], ends: `You write {sold.name} on a napkin, and the address, and what's under the floor there. {det.He} reads it, and takes the hat off, and puts it on the counter between you. {det.His} hair's gone flat. "That's the best luck I've had since the hat," {det.he} says.` },
        lift: { say: `Wait until {det.he} washes {det.his} hands.`, hint: `{det.He} can't very well report it. It'd be a matter of your nerve, and of how long {det.he} washes.`, goes: [
          { odds: by('nerve', 0.35), does: [new Marks('got', 'hat'), new Slight('det', 'v2_hat_lifted', 12), new Learns('you', 'nerve', 0.5), new Then('saturday', [3, 5])], ends: `It's on the hook, and then it's under your coat. You leave {det.him} your own, so that {det.he} shouldn't get wet. {det.He} has put in a report since then, about a stolen hat, and torn it up, and put in another one.` },
          { does: [new Marks('got', 'none'), new Heat(6), new Slight('det', 'v2_hat_lifted', 6), new Then('saturday', [3, 5])], ends: `{det.He} doesn't wash {det.his} hands. {det.He} was only looking for the towel. "I told you," {det.he} says, taking it back. "Any other day of my life, you'd have been round the corner by now."` },
        ] },
      },
    },
    hatter: {
      stamp: 'THE HATTER\'S', art: 'door', mood: 'warm', size: 0.3, with: ['hatter', 'man'], meets: ['hatter'], title: 'It hasn\'t been anywhere',
      words: `{hatter.name} makes hats, and mends them, and has nobody to leave the shop to. {hatter.He} can do you this one by Wednesday. The grey's easy. {hatter.He}'ll make the hole {hatter.self}, with a hot knitting needle.\n\n"It'll do from across the road," {hatter.he} says. "But your friend will put it on, and know. By the smell. A hat's been places. This one hasn't been anywhere." {hatter.He} turns yours round in {hatter.his} hands, while you wait, and tells you what you had for lunch.`,
      answers: {
        wear: { say: `Wear it yourself until Friday.`, hint: `In bed, and in the rain, and wherever there's frying. It might do.`, goes: [
          { odds: 0.55, does: [new Marks('got', 'copy'), new Bond('hatter', 'v2_hat_made', 6), new Then('saturday', [3, 5])], ends: `You sleep in it. You sit on it at the pictures, and leave it on a horse. By Friday it smells like somebody whom you wouldn't sit next to. {man} puts it on, breathes in, and says that they haven't been looking after it.` },
          { does: [new Marks('got', 'none'), new Slight('man', 'v2_hat_copy', 6), new Then('saturday', [3, 5])], ends: `You do all of it. {man} puts {man.his} nose in it, and hands it back to you. "That's you," {man.he} says. "That's your hair, and that's onions."` },
        ] },
        cloves: { say: `Ask for a drop of oil of cloves in the lining.`, hint: `You'd have to have been listening when they told you where {man.he} won it.`, does: [new Marks('got', 'copy'), new Name('cunning', 3), new Learns('you', 'cunning', 0.5), new Esteem('hatter', 'v2_hat_made', 10), new Then('saturday', [3, 5])], ends: `"Dentists," says {hatter}, and gives you a look that you've waited all your life for a craftsman to give you. {man} puts it on, and shuts {man.his} eyes, and feels one of {man.his} back teeth with {man.his} tongue.` },
        plain: { say: `Leave out the hole. "It's to be a new hat."`, hint: `You'd tell {man.him} so. {man.He} might not go on Friday. You might find out why.`, does: [new Marks('got', 'none')], goes: [
          { when: 'truth:faith', does: [new Slight('man', 'v2_hat_copy', 4), new Bond('hatter', 'v2_hat_made', 6), new Then('saturday', [3, 5])], ends: `{man} says that it's a beautiful hat. {man.He} looks in it, and under it. Then {man.he} goes out and puts it on the statue in the square, and comes back and sits down.` },
          { does: [new Bond('hatter', 'v2_hat_made', 6), new Then('truth', [0, 1])], ends: `{man} turns it round and round by the brim. "It's new," {man.he} says. You say that it is. "So there's nothing the matter with it." You say no. {man.He} sits down on the step, and after a time {man.he} puts it on, and pulls it down.` },
        ] },
      },
    },

    // -------------------------------------------------------------- what it was about
    truth: {
      stamp: 'THE BACK STEP', art: 'car', mood: 'tense', size: 0.6, with: ['man'], meets: ['young', 'kid', 'share'], opens: [new Marks('friday', (s) => (s.x.got !== undefined && !s.holds(said('hatter:plain')) ? 'done' : 'coming'))],
      title: [['truth:hands', '"Do the key for me, would you?"'], ['truth:child', 'Whose sock it was'], 'Nothing to do with a hat'],
      words: [
        [(s) => worked(s) && s.x.truth === 'hands', `[got:none? {man} went, in the end, without it.|{man} went, with a hat on.] They're all talking about how well it came off. Nobody else has come out to the car.\n\n{man.He}'s behind the wheel, and has been for an hour. "Do the key for me, would you?" {man.he} says. {man.He} holds {man.his} hands up in front of {man.him}, and the two of you watch them. They're dealing cards to nobody. The shaking started a year ago. It took {man.him} three times as long as it ought to have, tonight, and there was a moment that {man.he} isn't going to tell you about. "I was so glad when they took that hat," {man.he} says.`],
        [(s) => worked(s) && s.holds('kid'), `[got:none? {man} went, in the end, without it.|{man} went, with a hat on.] Nobody's hurt, and everybody's drinking. You find {man.him} on the back step with a very small sock on {man.his} thumb.\n\nThere was a moment, {man.he} says. There's always been one, on every job, and {man.he} used to look forward to it. Tonight it came, and all that {man.he} could think of was {kid}, sitting on {man.his} foot. "I stood there," {man.he} says. "I don't know how long. Somebody had to shout." {man.He} bends the thumb, and the sock bows to you. "You can say it's a hat," {man.he} says. "They'll laugh at you, but they'll have it."`],
        ['truth:hands', `"All right," says {man}. {man.He} shuts the door, and holds {man.his} hands out over the ashcan, and the two of you watch them. They're dealing cards to nobody.\n\nIt began a year ago, with {man.his} shirt buttons. Then it was keys. {man.He}'s the best [trade:wheelman? driver|][trade:mechanic? hand with a safe|][trade:gun? shot|] in the city, and {man.he} has been having {man.his} meat cut up by the waiter. "When they took that hat I could've kissed them," {man.he} says. "You can say it's a hat. They'll laugh at you, but they'll have it. What do you say when it's this?"`],
        `"It isn't the hat," says {man}, and {man.he} waits to see if you're going to shout.\n\nThere's a moment, on a job. You know the one. {man.He} used to look forward to it. Last time, all that {man.he} could think of was [kid? {kid}, sitting on {man.his} foot in the hall|home], and {man.he} stood there with everything open and couldn't think what came next. "Then they went and took the hat," {man.he} says. "You can say it's a hat. They'll laugh at you, but they'll have it. What do you say when it's this?"`,
      ],
      answers: {
        teach: { say: `"There's somebody I want you to teach."`, if: 'young', hint: `{young} could do Friday, with {man} in {young.his} ear. It'd be {young} that they asked for, after that.`, does: [taught, new Owes('man', 'v2_hat_teach', 26), new Bond('young', 'v2_hat_taught', 14, 'man'), new Bond('man', 'v2_hat_taught', 10, 'young'), new Rises('young', 8), new Learns('you', 'presence', 0.6), new Gain('share', 3)], ends: `{man.He} shouts at {young} for three hours in an empty yard. You can hear it from the street. "Don't look at your hands!" {man.he}'s shouting. "Who told you to look at your hands?" At the end of the week {young} asks if {young.he} could have a hat.` },
        burnt: { say: `Tell everybody that there's no more hat.`, hint: `Then nobody would ever ask {man.him} again, or know why. You'd have lost the best that you had, and you couldn't say.`, does: [new Owes('man', 'v2_hat_burnt', 30), new Name('honour', 6), new Standing(-3), new Rises('man', -3)], goes: [{ when: ['friday:done', 'got:none'], ends: `There was a fire in the evidence room, you tell them. They take their own hats off. Somebody buys {man.him} a drink, and somebody makes a speech, and {man} stands there with {man.his} hands in {man.his} pockets and is very moved. The hat's still in its cage, with a number on it, and nobody has thought of going to look.` }, { when: 'friday:done', ends: `It blew off on the bridge, you tell them, on the way home. You saw it go. They take their own hats off. Somebody buys {man.him} a drink, and somebody makes a speech, and {man} stands there with {man.his} hands in {man.his} pockets and is very moved. There's one just like it at the back of your wardrobe.` }, { ends: `There was a fire in the evidence room, you tell them. They take their own hats off. Somebody buys {man.him} a drink, and somebody makes a speech, and {man} stands there with {man.his} hands in {man.his} pockets and is very moved. The real one comes to your door in a paper bag. You've put it at the back of the wardrobe.` } ] },
        drive: { say: `[friday:done? "You got through it. You'll get through the next one."|"You'll do Friday. Then we'll talk."]`, hint: `{man.He}'d do it, if it's you who's asking. That's what's the matter with it.`, does: [new Name('menace', 2)], goes: [
          { odds: 0.45, does: [new Gain('share'), new Standing(5), new Slight('man', 'v2_hat_drove', 14)], ends: `{man.He} gets through it. It's the best night's work of the year, and they carry you both round the table. {man.He} doesn't look at you. In the morning you find that {man.he} has been sick in your umbrella stand.` },
          { does: [new Health('man', -40), new Jailed('man', 3, 'a job that went wrong'), new Shame('man', 'v2_hat_drove', 16), new Heat(8), new Standing(-6)], ends: `It goes wrong at the moment that {man.he} told you about. The others get out. {man} has a broken collarbone and three years. You go to see {man.him}, and {man.he} asks you through the glass how the hat is.` },
        ] },
        tell: { say: `Go in and tell them the truth.`, hint: `They'd be kind to {man.him}. {man.He} might not forgive you for that.`, does: [new Shame('man', 'v2_hat_told', 14), new Standing(4), new Name('honour', 2), new Rises('man', -8)], ends: `They are kind. It's terrible. They get {man.him} a chair. They have a collection, and buy {man.him} a watch, with a very small clasp[truth:hands? , and everybody watches {man.him} trying to do it up|, and somebody says that now {man.he}'ll always know when it's bedtime].` },
      },
    },
    well: {
      stamp: 'SATURDAY MORNING', art: 'table', mood: 'warm', size: 0.4, with: ['man'], meets: ['share'],
      title: [['got:hat,shared', 'Home for breakfast'], ['got:none', 'In a bare head'], 'It fits him perfectly'],
      words: [
        ['got:shared', `Twelve jobs, and home for breakfast. {man} has put the hat on the table, next to the eggs, and nobody's allowed to pass the salt over it.\n\nIt has to be behind the library by Thursday. {man.He} brushed it on the way home, though nobody told {man.him} to. There was a note in the lining from {det.name}. It says that {det.he} hopes that it went well, and doesn't want to know what. "Lovely handwriting," says {man}.`],
        ['got:hat', `Twelve jobs, and home for breakfast. {man} has put the hat on the table, next to the eggs, and nobody's allowed to pass the salt over it.\n\nIt went like a clock. There was a dog, and it wagged its tail. There was a man at a window, and he was asleep. You were there for some of it, and you can't think of a reason for any of it. Three people have asked {man.him} already this morning if they could just touch the brim.`],
        ['got:gold,feather', `{man} was home for breakfast. That's twelve jobs running. {man.He} has put the hat on the table, next to the eggs, and nobody's allowed to pass the salt over it.\n\nIt went like a clock. {man.He} was never better in {man.his} life. [got:gold? "I've had it all this time," {man.he} says, "and I never knew it had my name in it."|"I'd forgotten that it had a feather," {man.he} says.] Then {man.he} puts {man.his} finger through the hole, as {man.he} always does, and it's on the other side.\n\nEverybody else is looking at the eggs.`],
        ['got:copy', `{man} was home for breakfast. That's twelve jobs running. {man.He} has put the hat on the table, next to the eggs, and nobody's allowed to pass the salt over it.\n\nIt went like a clock. {man.He} was never better in {man.his} life. "I could feel it," {man.he} says. "You put it on, and it knows you." It's nine days old. You can see from here where the needle went in.`],
        `They had to push {man.him} out of the door. {man} went bareheaded, and crossed the road twice to get away from a cat, and did Friday's job in half the time that it has ever taken, because {man.he} wanted so badly to be somewhere else.\n\n{man.He}'s sitting in front of {man.his} eggs now, and not touching them. "That's not right," {man.he} says. {man.He} has {man.his} hand on the top of {man.his} head. "What was it, then?" {man.he} asks you. "All those other times?"`,
      ],
      answers: {
        same: { say: `"It's the same as it ever was."`, if: 'got:gold,feather,copy', hint: `You'd be the only one who knew. {man.He}'d go on being the best that you've got.`, does: [new Gain('share'), new Name('cunning', 3), new Learns('you', 'discretion', 0.5), keeps('man', 'Worn to every job since the police gave it back.'), new Bond('man', 'v2_hat_back', 14)], ends: `"The same as it ever was," says {man}, and turns it round, and puts {man.his} finger through from the other side. {man.He} has told {man.his} people that {man.he}'s to be buried in it. You've been asked to see to that.` },
        tell: { say: `"That isn't your hat."`, if: 'got:gold,feather,copy', hint: `Either {man.he}'d never need one again, or {man.he}'d never work again.`, does: [new Gain('share', 2)], goes: [
          { odds: by('presence', 0.35), does: [(s) => { const p = s.p('man'); if (p) practise(s.c, p, best(p), 10, 'found out that it had never been the hat'); }, new Learns('man', 'nerve', 1), new Esteem('man', 'v2_hat_itwas', 18), new Name('honour', 4)], ends: `{man.He} looks at it for a good minute. "Then who was that last night?" {man.he} says. You say that it was {man.him}. {man.He} thinks that over all day. In the evening {man.he} hangs it on a nail by the door, and it's been there since, and {man.he} says good night to it.` },
          { does: [new Slight('man', 'v2_hat_copy', 12), new Rises('man', -6)], ends: `{man.He} puts down {man.his} fork. {man.He} was out there all night, {man.he} says, with nothing on {man.his} head. {man.He} has to go and lie down. {man.He} hasn't done a job since, and there's a different hat every week, and {man.he} sniffs them.` },
        ] },
        you: { say: `"It was you."`, if: 'got:none', hint: `{man.He} mightn't want to hear it. It's a good deal to have on your own head.`, does: [new Gain('share', 2), new Esteem('man', 'v2_hat_itwas', 16), new Learns('man', 'nerve', 1), (s) => { const p = s.p('man'); if (p) practise(s.c, p, best(p), 8, 'did it bareheaded'); }], ends: `"No," says {man}, "it can't have been." But {man.he} eats the eggs. On the Monday {man.he} walks down to the evidence room and asks to see the hat, and looks at it through the wire for a while, and tells them that they can keep it.` },
        lucky: { say: `"Say that it was the cat, then."`, if: 'got:none', hint: `{man.He} wants it to be something. It might as well be cheap to feed.`, does: [new Gain('share', 2), new Bond('man', 'v2_hat_cat', 14), new Name('cunning', 2)], ends: `{man.He} puts down {man.his} fork. By the evening it's on {man.his} kitchen table, with a saucer. It's one-eyed, and it hates everybody. {man.He} won't go to work now until it has looked at {man.him}.` },
        lend: { say: `Ask if you can try it on.`, if: 'got:hat,shared', hint: `{man.He} has never let anybody. It'd tell you what {man.he} thinks of you.`, does: [new Gain('share')], goes: [
          { odds: by('presence', 0.4), does: [new Bond('man', 'v2_hat_back', 16), new Learns('you', 'nerve', 1), new Standing(3)], ends: `The whole table goes quiet. {man} looks at you, and wipes {man.his} hands, and puts it on you {man.self}, with both of them, like a bishop. It's too big. It smells of the dentist's. You walk home in it, and at the corner a truck goes through a red light and misses you by the width of the brim.` },
          { does: [new Bond('man', 'v2_hat_back', 8)], ends: `"No," says {man}, quite kindly. {man.He} moves it to the other side of the eggs.` },
        ] },
        nail: { say: `"It goes on a nail, for whoever's working."`, if: 'got:hat,shared', hint: `Everybody would do better for it. It'd stop being {man.his}.`, does: [new Gain('share'), new Standing(4), new Slight('man', 'v2_hat_nail', 10), new Learns(({ w }) => Object.values(w.people).filter((p) => isAlive(p) && ours(p, w) && age(w, p) < 40).slice(0, 5), 'nerve', 1), keeps('you', 'It hangs on a nail, and nobody goes out without touching it.')], ends: `It's on a nail by the back door now, and nobody goes out without touching it. Two of them have had words over whose turn it was. {man} touches it too, in {man.his} turn, with one finger, like somebody visiting.` },
      },
    },
  },
  memories: {
    v2_hat_without: '{who} had Friday done without {you} in {yr}, and somebody told {you} what sort of cap.',
    v2_hat_asked: '{who} gave {you} a Friday to do in {yr}, in a borrowed cap.',
    v2_hat_clerk: '{who} came down to the cage in {yr}, and took {you} at {your} word about a hat.',
    v2_hat_fridays: '{who} asked {you} in {yr} what {you} did on Fridays, and they shared a hat after that.',
    v2_hat_friend: '{who} and {you} met behind the library every week from {yr}, with a paper bag.',
    v2_hat_cut: '{who} cut the cards with {you} for a hat in {yr}, and drew a nine.',
    v2_hat_name: '{who} wrote a name on a napkin for {you} in {yr}, and took a hat for it.',
    v2_hat_lifted: 'Somebody had a hat off {your} hook in {yr}, and {you} knows that it was {who}.',
    v2_hat_made: '{who} came to {you} in {yr} for a hat with a hole in it.',
    v2_hat_copy: '{who} gave {you} a hat in {yr}, and it wasn\'t the hat.',
    v2_hat_teach: '{who} saw what was the matter with {you} in {yr}, and sent {you} somebody to shout at.',
    v2_hat_taught: '{who} and {you} spent a week in an empty yard in {yr}, and one of them did the shouting.',
    v2_hat_burnt: '{who} told everybody in {yr} that {your} hat had burnt, and has never said a word about it since.',
    v2_hat_drove: '{you} told {who} in {yr} that {you} couldn\'t do it any more, and {who} sent {you} out to do it.',
    v2_hat_told: '{who} went in and told them all in {yr} what was the matter with {you}. There was a collection.',
    v2_hat_back: '{who} got {you} {your} hat back in {yr}.',
    v2_hat_itwas: '{who} told {you} in {yr} that it had never been the hat.',
    v2_hat_cat: '{who} told {you} in {yr} that it must have been the cat. {you} went and got it.',
    v2_hat_nail: '{who} hung {your} hat on a nail in {yr}, for everybody.',
  },
  after: (s) => (s.holds(said('truth:burnt')) ? undefined
    : s.holds(said('worn:share')) ? '{you} once got a detective and somebody whom that detective ought to have been arresting to share a hat, and they met behind the library every Thursday to hand it over.'
      : s.holds(said('truth:teach')) ? 'The best that they had lost {man.his} nerve over a hat, and {you} gave {man.him} somebody to shout at instead.'
        : s.holds(said('well')) ? 'There was a job once that couldn\'t be done without a hat, and the hat was in a police station, and {you} was sent to see about it.' : undefined),
});
