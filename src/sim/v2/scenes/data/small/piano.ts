// The piano on the third floor. Four hard men have gone to collect a debtor's piano, and it has got as far as the second landing. Nobody has
// asked how it ever got up there. While it's stuck, the child whose piano it is would like to finish the lesson. What becomes of the debt
// is up to him, and seven or eight years later somebody can play, or can't.
import { Block, Bond, Esteem, Gain, Learns, Name, Slight, Standing, Works, Wound } from '../../../../cards/results';
import '../../../../cards/family/card';
import type { Stage } from '../../../../cards/stage';
import type { Cast } from '../../../../director';
import { Close, RING } from '../../../../directors/close';
import { NotePart, PersonPart, SumPart } from '../../../../directors/parts';
import { above } from '../../../../scenekit';
import { age, isAlive, P, parents, type Ctx } from '../../../../world';
import { era, free, list, me } from '../../../kit';
import { PLACES } from '../../../own/data/homes';
import { ownOf, place, tellBase } from '../../../own/state';
import { by, notIn, stranger, sum } from '../../cast';
import { Marks, said, Story, Then } from '../../kit';
import { Talk } from '../../results';

const FOUR = ['low', 'arm', 'eye', 'top'] as const;
/** One of the four: from the same outfit as the player, and nobody who could tell him what to do. */
const hand = (...not: string[]) => new Close([RING.men, RING.mates], { sex: 'm', age: [20, 62], never: [], also: (p, c, so) => ['associate', 'soldier'].includes(p.rank) && stranger(c.w, p) && notIn(...not)(p, c, so), better: (p) => 1 + p.skills.nerve / 5 });
const hasElder = ({ w }: Ctx, id: number) => RING.parents(w, w.people[id]).concat(RING.grandparents(w, w.people[id])).some((q) => free(w, q) && q.outfitId === null);
/** There's room for it at home. */
const room = (s: Stage) => PLACES[place(s.w)].spots.includes('front') && !ownOf(s.w).rooms.front;
const inFront = (s: Stage) => { ownOf(s.w).rooms.front = 'parlour'; tellBase(s.w); };
const each = (does: (s: Stage, p: NonNullable<ReturnType<Stage['p']>>) => void) => (s: Stage) => { for (const k of FOUR) { const p = s.p(k); if (isAlive(p)) does(s, p); } };
const sitting = ({ w }: Ctx, so: Cast) => FOUR.map((k) => P(w, Number(so[k] ?? -1))).filter((p) => free(w, p));
const later = new Then('years', [2650, 3100]);

export const PIANO = new Story('v2_s_piano', {
  name: 'The piano on the third floor', about: 'Four hard men have come for a debtor\'s piano, and it won\'t go round the corner.', small: true,
  years: [1920, 2019], rests: 60, first: 'stairs', needs: ['an outfit'],
  cast: {
    kid: new PersonPart({ life: false, age: [7, 12], also: (p, c) => stranger(c.w, p) && hasElder(c, p.id) }),
    debtor: new Close([RING.parents, RING.grandparents], { to: 'kid', life: false, age: [22, 90], never: [], also: (p, { w }) => stranger(w, p) }),
    low: hand(), arm: hand('low'), eye: hand('low', 'arm'), top: hand('low', 'arm', 'eye'),
    teacher: new PersonPart({ life: false, age: [38, 80], roles: ['teacher', 'retired', 'homemaker', 'seamstress'], also: (p, c, so) => stranger(c.w, p) && p.houseId !== P(c.w, Number(so.kid))?.houseId && notIn('debtor')(p, c, so) }),
    owed: new SumPart(({ w }) => era(w, 160)), tie: new NotePart(({ w }, so) => (parents(w, w.people[Number(so.kid)]).some((q) => q?.id === Number(so.debtor)) ? 'child' : 'grand')),
  },
  later: {
    over: new PersonPart({ life: true, optional: true, also: (p, { w }) => above(w, me(w))?.id === p.id }),
    fix: sum(50), another: sum(120), school: sum(400),
    row: new NotePart((c, so) => list(sitting(c, so).map((p) => p!.first)) || 'nobody'), sat: new NotePart((c, so) => { const n = sitting(c, so).length; return n > 1 ? 'some' : n ? 'one' : 'none'; }),
  },
  chapters: {
    stairs: {
      stamp: 'THE SECOND LANDING', art: 'door', mood: 'light', size: 0.4, title: 'It won\'t go round the corner',
      words: [
        `The piano has been on the second landing since eleven. It won't go down, because of the corner, and it won't go back up, because of the same corner. {low} and {arm} are under it. {eye} is above them, telling them to lift. {top} is on the wrong side of it, with everybody who lives on the upper floors, and somebody has given him soup. {debtor.name} owes {owed}, and borrowed it to buy a piano. Nobody can get past to go to work. {kid.first} is {kid.age}, and is {debtor.first}'s [tie:grand? grand|]{kid.son}, and would like to know, if nobody's using it, whether {kid.he} could finish the lesson. {teacher.first} {teacher.last}, who teaches {kid.him}, has kept {teacher.his} hat on. {teacher.He} charges by the hour.`,
        `{eye} rings from the corner at two o'clock, and says that there's been a development. Four of them went at eleven to take {debtor.name}'s piano off the third floor, against the {owed} that {debtor.he} had borrowed to buy it. It has got as far as the second landing. It won't go down and it won't go back. You climb up to look. {low} and {arm} are holding it. {top} is on the other side, with everybody who lives upstairs, and they've started to feed him. {debtor.first}'s [tie:grand? grand|]{kid.son} {kid.first}, who's {kid.age}, asks if {kid.he} could finish the lesson, since it's there. "It's paid for until three," says {teacher.first} {teacher.last}, who's giving it.`,
      ],
      answers: {
        lesson: { say: `Let {kid.him} finish the lesson.`, hint: `Nobody's going anywhere. Other people who owe you would hear that you'd waited.`, does: [new Marks('waited', 'yes'), new Bond('kid', 'v2_piano_lesson', 14), new Esteem('teacher', 'v2_piano_lesson_t', 8), new Name('menace', -2), new Then('six')], ends: `{kid.first} has to stand up to play, because the stool went down first. It's something slow, with a tune that goes up a step at a time. At the eleventh bar {low} sneezes, and the whole piano rings. {kid.He} stops, and says "Bless you", and goes back to the beginning.` },
        how: { say: `"How did it ever get up here?"`, hint: `It must have, once.`, does: [new Marks('window', 'yes'), new Learns('you', 'acumen', 0.3), new Esteem('debtor', 'v2_piano_asked', 6), new Then('six')], ends: `Nobody has asked that yet. {low} looks at {eye}. "It came in at the window," says {debtor.first}. "On a rope. They had to take the frame out. I thought you'd know that. I thought you had some other way." {arm} goes for a rope. {kid.first} starts again, standing up, and at the eleventh bar {low} sneezes, and {kid.he} stops, and says "Bless you", and goes back to the beginning.` },
        rail: { say: `Take the banister off, and get it down.`, cost: 'fix', booked: 'a banister, second floor', hint: `You'd owe the landlord for a banister, and have a piano to sell. It might make half.`, does: [new Marks('how', 'sold'), new Gain('owed', 2), new Block(-1, 1), new Slight('debtor', 'v2_piano_took', 8), new Then('table', [16, 30])], ends: `{kid.first} plays while they're at it, and has got as far as the eleventh bar when the banister comes away. Then it goes over the side, with four men on the end of it, and takes some of the wall. It plays by itself most of the way down. "That's a B flat," says {kid.first}. A shop gives you {owed/2}.` },
        saw: { say: `Send out for a saw.`, hint: `Everybody could go to work. It wouldn't be worth anything after that, and neither would the debt.`, does: [new Marks('how', 'sawn'), new Block(-2, 4), new Name('menace', 4), new Wound('kid', 'v2_piano_sawn', 12), new Slight('debtor', 'v2_piano_sawn_d', 14), new Then('table', [16, 30])], ends: `{kid.first} plays while they're fetching it, and has got as far as the eleventh bar. It takes {low} an hour and ten minutes. When he gets to the strings they go all at once, and somebody on the fourth floor drops a plate. {arm} carries the keys down in a bucket. People go out past you to buy bread, and say excuse me.` },
      },
    },
    six: {
      stamp: 'SIX O\'CLOCK', art: 'door', mood: 'warm', size: 0.5, title: 'The left hand',
      words: `The four of them are sitting on the stairs. {teacher.first} {teacher.last} has got as far as the left hand. The people below have sent up a pot of something, and the people above have sent down spoons. {low} has taken his hat off, and has been told twice to stop humming. {top}, who once put a man through a barber's window, is wearing somebody's slippers. [window:yes? {arm} has got the rope. It could go out by the window, the way that it came in, or back up.|{eye} has worked out that if you take the front off, and everybody pushes, it'll go. It could go up, or it could go down.] "What does it come to?" {top} asks, from behind it. "If it was four ways." {top.He} has been listening to {kid.first} all afternoon.`,
      answers: {
        week: { say: `Up. {debtor} can pay by the week.`, hint: `It'd be a very small envelope, and you'd be sending somebody up there for years.`, does: [new Marks('how', 'week'), new Gain('owed', 10), new Bond('debtor', 'v2_piano_week', 14), new Bond('kid', 'v2_piano_up', 14), new Block(3, 0), new Then('violins', [18, 34])], ends: `There are nineteen people on a piano, and only six of them are any use. It goes round the corner with a noise like a bus. {top} comes down past it at last, in the slippers. He's halfway home before he notices.` },
        four: { say: `"{owed/8} each, and you can leave it where it is."`, hint: `The four of them would buy it, for {kid.first} to go on playing. You'd have half your money by tonight, and let the other half go.`, does: [new Marks('how', 'four'), new Gain('owed', 2), each((s, p) => { p.wealth = Math.max(0, p.wealth - s.n('owed') / 8); }), new Bond('debtor', 'v2_piano_four', 12), new Bond('kid', 'v2_piano_up', 14), (s) => { const p = s.p('top'); if (p) p.skills.presence = Math.min(20, p.skills.presence + 0.5); }, new Then('violins', [18, 34])], ends: `They pay you on the stairs, in small notes. {eye} wants a receipt. Then they carry it back up for {kid.first} to have the use of, and you've never seen four men be so careful of a wall. "Thursdays," {top} says to {teacher.first}, not looking at anybody. "Would you have anything on a Thursday?"` },
        mine: { say: `Down. It's going to your house.`, if: [room, 'window:yes'], cost: 'fix', booked: 'a rope, a window and a cart, for a piano', hint: `You'd have a piano in the front room. {kid} would know where it was.`, does: [new Marks('how', 'mine'), inFront, new Slight('debtor', 'v2_piano_took', 5), new Then('violins', [18, 34])], ends: `It goes into your front room and takes up all of it. That's the debt settled, and {debtor.first}, whose piano it was, shakes your hand as though you'd bought a coat off {debtor.him}. On the Tuesday at three there's somebody on the step. It's {kid.first}, with a music case. {teacher.first} is behind {kid.him}, looking at {teacher.his} watch.` },
        down: { say: `Down, and it's sold in the morning.`, hint: `They'd do it. They'd let {kid.him} get to the end of the page first.`, does: [new Marks('how', 'sold'), new Gain('owed', 2), new Name('menace', 2), new Slight('debtor', 'v2_piano_took', 10), each((s, p) => { p.standing = Math.max(0, p.standing - 1); }), new Then('table', [16, 30])], ends: `Nobody says anything. {low} puts his hat back on. {kid.first} doesn't get to the end of the page, as it turns out. {kid.He} gets to the eleventh bar, and shuts the lid, and wipes it with {kid.his} sleeve where somebody's bowl has been. A shop gives you {owed/2} for it. It says that somebody has looked after it.` },
      },
    },
    violins: {
      stamp: 'THREE WEEKS ON', art: 'envelope', mood: 'light', size: 0.4, title: 'Everybody\'s musical', meets: ['over'],
      words: `It has got about. You had a debt, and you sent four men to it, and they carried it [how:mine? home for you and gave it lessons|back up the stairs]. By Friday three other people who owe you money have bought a child a violin. One of them has asked for until after the recital. [waited:yes? They've heard that you waited for a lesson, too.|] [over? {over.name} has heard as well, and has asked you in front of people whether you do weddings.|Somebody has asked if you do weddings.]`,
      answers: {
        listen: { say: `Send the four of them round to listen.`, hint: `Anybody with a tune gets a month. They'd be fair. They might be too fair.`, does: [new Block(2, 0), new Talk(2, 1), new Name('generosity', 4), later], ends: `The first violin has still got its price on. The second has never had strings. The third is a boy of nine, and {low} comes back from that one without the money, and says that you ought to have been there. He says that the boy's high part wants work.` },
        teach: { say: `Pay {teacher.first} {teacher.last} to teach all three.`, cost: 'fix', booked: 'violin lessons, three', hint: `An hour a day each, and no excuses. You've seen {teacher.him} work.`, does: [new Name('cunning', 5), new Esteem('teacher', 'v2_piano_pupils', 10), new Gain('owed', 2), later], ends: `{teacher.He} takes {teacher.his} own ruler. By the second Thursday two of them have paid you in full, and one of those has asked if there's anything extra that he could pay. The third stays on. It turns out that he likes it, and nobody in the building has slept.` },
        collect: { say: `Collect from all three, today.`, hint: `There's been one piano. You could see to it that there wasn't an orchestra.`, does: [new Gain('owed'), new Block(-2, 4), new Name('menace', 4), new Standing(2), later], ends: `They pay. They'd had it all along. There are three violins in the pawnshop by the evening, in a row, like something hung up in a butcher's. Nobody asks you about weddings.` },
        proud: { say: `"I do weddings, and I'm dear."`, if: 'over', hint: `It'd go by how you said it. {over} doesn't laugh at much.`, goes: [
          { odds: by('presence', 0.3), does: [new Standing(4), new Talk(3, 0), new Esteem('over', 'v2_piano_weddings', 8), later], ends: `{over.first} laughs, and so then does everybody. {over.He} tells it for a year, and in the telling it's nine floors and there are two pianos. The three with violins hear that {over.he} laughed, and don't know what that means, and pay.` },
          { does: [new Standing(-3), later], ends: `{over.first} waits for the rest of it, and there isn't any. "Collect the violins," {over.he} says.` },
        ] },
      },
    },
    table: {
      stamp: 'THE THIRD FLOOR', art: 'table', mood: 'plain', size: 0.5, title: 'Tuesday, at three', with: ['kid', 'teacher'],
      words: [
        ['how:sawn', `{debtor.first} still owes you {owed}, and pays when you come. While you're waiting for it you see the kitchen table. Somebody has drawn a piano on it, in ink, all the keys, life size. {kid.first} is playing. {teacher.first} {teacher.last} is standing behind {kid.him}, counting, and there isn't a sound in the room except the clock. "No," says {teacher.first}. "B flat." {kid.He} goes back and does it again.`],
        `{debtor.first} still owes you half, and pays when you come. While you're waiting for it you see the kitchen table. Somebody has drawn a piano on it, in ink, all the keys, life size. {kid.first} is playing. {teacher.first} {teacher.last} is standing behind {kid.him}, counting, and there isn't a sound in the room except the clock. "No," says {teacher.first}. "B flat." {kid.He} goes back and does it again. The real one is in a shop window two streets away, and hasn't been sold.`,
      ],
      answers: {
        buy: { say: `[how:sawn? Find {kid.him} a real one.|Buy the thing back.]`, cost: 'another', booked: 'one piano', hint: `You'd have paid for it twice by then, and somebody would have to get it up the stairs.`, does: [new Marks('how', 'bought'), new Bond('kid', 'v2_piano_bought', 24), new Bond('debtor', 'v2_piano_bought_d', 14), new Name('generosity', 5), new Block(3, 0), new Then('years', [2650, 3100])], ends: `It goes in at the window, on a rope, with the whole street holding on to its hats. {low} has brought it himself, and won't come up. {debtor.first} keeps the table.` },
        club: { say: `"There's one at the club. It's only used for glasses."`, hint: `After school, and out by five. {debtor.first} would hate it, and wouldn't say no.`, does: [new Marks('how', 'club'), new Bond('kid', 'v2_piano_club', 18), new Slight('debtor', 'v2_piano_club_d', 5), new Then('years', [2650, 3100])], ends: `{kid.first} takes four beer glasses and a revolver out of the back of it, puts them on the bar in a row, and starts. By the spring people have stopped swearing before five o'clock. They make up for it afterwards.` },
        debt: { say: `Tear up the rest of what they owe.`, hint: `The others who owe you would hear of it, and take their time.`, does: [new Marks('how', 'none'), new Bond('debtor', 'v2_piano_torn', 16), new Name('generosity', 3), new Name('menace', -4), new Standing(-2), new Then('lid', [2650, 3100])], ends: `{debtor.first} says thank you, three times. {kid.first} hasn't turned round. {kid.He} has got to the part where the left hand crosses over, and you can see that it's going well. By the weekend two other people who owe you have asked if you've ever heard them whistle.` },
        take: { say: `Take what they've got for you, and go.`, hint: `They borrowed it. Nobody made them.`, does: [new Marks('how', 'none'), new Gain('owed', 10), new Then('lid', [2650, 3100])], ends: `It's in an envelope that has been used before. "One, two," says {teacher.first} behind you, "and rest," and nobody plays anything, for exactly as long as they should.` },
      },
    },
    years: {
      stamp: 'YEARS LATER', art: 'stage', mood: 'warm', size: 0.5, title: 'The eleventh bar', with: ['kid'],
      words: [
        ['how:week', `Seven years and more have gone by. {kid.name} is {kid.age}, and is playing in a hall with a chandelier. There was a card for you, with a ticket in it, and in with the ticket was the last {owed/10} of what they owed. [sat:some? {row} are in the front row already. They've come in the suits that they keep for court.|You've got a seat at the front.] It's the piece from the stairs. At the eleventh bar {kid.he} stops, and waits for somebody to sneeze, and then {kid.he} goes on. Afterwards {kid.he} comes to find you. There's a school that would take {kid.him}. It's in another city, and it isn't free. There's also a hotel here that wants somebody six nights a week.`],
        [['how:four', (s) => free(s.w, s.p('top'))], `Seven years and more have gone by. It's a hall with a chandelier, and there was a card for you, with a ticket in it. The first name on the programme is {top.name}. He comes on in the suit that he keeps for court, and plays something with one finger, and then something with all of them, and gets a hand. Then it's {kid.name}, who's {kid.age}, with the piece from the stairs. At the eleventh bar {kid.he} stops, and waits for somebody to sneeze, and goes on. Afterwards {kid.he} comes to find you. There's a school that would take {kid.him}. It's in another city, and it isn't free. There's also a hotel here that wants somebody six nights a week.`],
        ['how:bought,club', `Seven years and more have gone by. {kid.name} is {kid.age}, and is playing in a hall with a chandelier. There was a card for you, with a ticket in it. [sat:some? {row} are at the back, by the door. They weren't sure if they'd been asked.|You've got a seat at the front.] It's something slow, with a tune that goes up a step at a time. At the eleventh bar {kid.he} stops, and listens, as you would for somebody on the stairs, and then {kid.he} goes on to the end. Afterwards {kid.he} comes to find you. There's a school that would take {kid.him}. It's in another city, and it isn't free. There's also a hotel here that wants somebody six nights a week.`],
        `Seven years and more have gone by. {kid.name} is {kid.age}, and is playing in a hall with a chandelier. There was a card for you, with a ticket in it. [sat:some? {row} are in the front row already. They've come in the suits that they keep for court.|You've got a seat at the front.] It's the piece from the stairs. At the eleventh bar {kid.he} stops, and waits for somebody to sneeze, and then {kid.he} goes on. Afterwards {kid.he} comes to find you. There's a school that would take {kid.him}. It's in another city, and it isn't free. There's also a hotel here that wants somebody six nights a week.`,
      ],
      answers: {
        school: { say: `The school. You'll see to it.`, cost: 'school', booked: 'a school, for somebody\'s child', hint: `You mightn't hear {kid.him} again.`, does: [new Bond('kid', 'v2_piano_school', 34), new Name('generosity', 6), new Works('kid', 'student')], ends: `{kid.He} writes, in the winter. They've told {kid.him} that there's a bad habit in the eleventh bar, and that they'll have it out of {kid.him} by the summer. {kid.He} says that they won't.` },
        hotel: { say: `The hotel. It's work, and it's here.`, hint: `{kid.He}'d be on your side of the river, and {kid.he}'d hear things. People talk in front of a piano.`, does: [new Bond('kid', 'v2_piano_hotel', 14), new Learns('kid', 'discretion', 2), new Works('kid', 'clerk'), new Name('cunning', 2)], ends: `{kid.He} plays from seven until two, and nobody looks at {kid.him}. When you come in for a drink {kid.he} goes into the one that you know, and if there's somebody in the room whom you ought to hear about, {kid.he} doesn't stop at the eleventh bar.` },
        ask: { say: `"What do you want?"`, hint: `Nobody has asked {kid.him} yet. You mightn't be able to give it to {kid.him}.`, does: [new Bond('kid', 'v2_piano_asked_kid', 22), new Name('honour', 4), new Works('kid', 'teacher')], ends: `{kid.He} thinks about it with {kid.his} head on one side. What {kid.he} wants, {kid.he} says, is {teacher.first}'s old list, with the names of the ones who gave up on it. By the spring {kid.he} has eleven of them, and one's a truck driver. There's a sign on the street door, with the hours, and it says to mind the corner.` },
      },
    },
    lid: {
      stamp: 'YEARS LATER', art: 'bar', mood: 'plain', size: 0.4, title: 'Somebody\'s wedding', with: ['kid'],
      words: `Years have gone by. It's a wedding, and you hardly know them. They've hired somebody for the piano, to play while people eat. {kid.He}'s {kid.age}. {kid.He}'s good, and nobody's listening. You've got a plate of veal in your hand when you know the tune. It goes up a step at a time, and at the eleventh bar it stops. {kid.first} {kid.last} has seen you. {kid.He} takes {kid.his} hands off the keys and shuts the lid, and wipes it with {kid.his} sleeve.`,
      answers: {
        rest: { say: `"What comes next?"`, hint: `{kid.He} might tell you.`, goes: [
          { odds: by('presence', 0.25, 0.8), does: [new Bond('kid', 'v2_piano_lid', 14), new Name('honour', 2)], ends: `"I don't know," {kid.he} says. "That's as far as we'd got." {kid.He} looks at the lid. Then {kid.he} opens it, and you both find out.` },
          { does: [new Slight('kid', 'v2_piano_lid_no', 6)], ends: `"Supper," {kid.he} says, and goes to have it, in the kitchen, with the waiters.` },
        ] },
        pay: { say: `Put something in the glass on top.`, cost: ['fix', 5], booked: 'the piano player', hint: `Everybody does.`, does: [new Slight('kid', 'v2_piano_glass', 4)], ends: `{kid.He} thanks you, as {kid.he} does everybody. When you come back past it at midnight the glass has gone, and what you put in it has been folded up small and is holding the short leg of the piano level.` },
        send: { say: `Go home, and have a piano sent.`, cost: 'another', booked: 'one piano, late', hint: `It's a good many years late. {kid.He}'d know who it was from.`, does: [new Bond('kid', 'v2_piano_late', 18), new Name('generosity', 4)], ends: `It goes in at a window, a different one. There isn't any letter. A week later somebody has pushed a page of music under your door, copied out by hand, from the eleventh bar on.` },
      },
    },
  },
  memories: {
    v2_piano_lesson: '{who} let {you} finish a lesson on a staircase in {yr}.',
    v2_piano_lesson_t: '{who} let the hour run on, on a staircase in {yr}, and everybody was very quiet.',
    v2_piano_asked: '{who} was the only one in {yr} who asked {you} how the piano had got up there.',
    v2_piano_took: '{who} had {your} piano taken away for a debt in {yr}.',
    v2_piano_sawn: '{who} had {your} piano sawn up on the stairs in {yr}. {You} watched from the stair above.',
    v2_piano_sawn_d: '{who} had a piano sawn up on the second landing in {yr}. {You} hadn\'t finished paying for it.',
    v2_piano_week: '{who} had {your} piano carried back up the stairs in {yr}, and took the debt by the week.',
    v2_piano_four: '{who} sold {your} piano to four men in {yr}, and they left it where it was.',
    v2_piano_up: '{who} had a piano carried up to the third floor again for {you}, in {yr}.',
    v2_piano_pupils: '{who} sent {you} three violins in {yr}, and paid by the hour.',
    v2_piano_weddings: '{who} told {you} in {yr} what it costs to have a piano carried up the stairs.',
    v2_piano_bought: '{who} had a piano put in at {your} window in {yr}.',
    v2_piano_bought_d: '{who} took a piano away from {you} in {yr}, and brought one back.',
    v2_piano_club: '{who} let {you} practise at a club in {yr}, after school. There was a revolver in the piano.',
    v2_piano_club_d: '{who} had a child of {your} family playing the piano in a club in {yr}.',
    v2_piano_torn: '{who} tore up what {you} owed in {yr}, at the kitchen table.',
    v2_piano_school: '{who} sent {you} to a school for the piano in {yr}.',
    v2_piano_hotel: '{who} found {you} a hotel with a piano in {yr}, and a chair near the door.',
    v2_piano_asked_kid: '{who} asked {you} in {yr} what there was to want. Nobody else had.',
    v2_piano_lid: '{who} asked {you} in {yr} how the rest of it went.',
    v2_piano_lid_no: '{who} came up to {you} at a wedding in {yr}, about a tune.',
    v2_piano_glass: '{who} put money in a glass on {your} piano in {yr}.',
    v2_piano_late: '{who} sent {you} a piano in {yr}. It was years late.',
  },
  after: (s, ending) => {
    const is = (q: string) => s.holds(said(q));
    return is('six:four') ? 'There were four men who worked with {you}, and between them they owned a piano on somebody else\'s third floor.' : is('table:buy') ? '{you} once took a piano away from a child, and paid to have a rope brought and a window taken out to give it back.'
      : is('stairs:saw') ? 'A piano was sawn up on a staircase once, for a debt to {you}, and people went past it to buy bread.' : is('six:mine') ? '{you} took a piano for a debt, and somebody else\'s child came with it, on Tuesdays.'
        : is('six') && ending !== 'down' ? 'A piano was stuck on a staircase once with half a building behind it, and {you} let a child finish the lesson.' : undefined;
  },
});
