// The cameras. A truck of cheese breaks down outside his door, and some months later the Senate would like to hear about it, on television. The
// day itself is a vigil (vigils/data/cameras.ts). This is what comes before it: the paper, the hats, a man in a hotel. And what comes after.
//
// Who pays for it is in plain sight from the first page: there's a name on the lunch pail. The gauge that says how the country is taking it is a
// kitchen in Ohio, and she writes to him in the last chapter.
import '../../../cards/family/card';
import { Block, Bond, Dread, Esteem, Gain, Heat, HoodHeat, Learns, Marker, Name, Rises, Slight, Standing, Works, Wound, Written } from '../../../cards/results';
import type { Stage } from '../../../cards/stage';
import type { Cast } from '../../../director';
import { SumPart } from '../../../directors/parts';
import { era, type Ctx } from '../../kit';
import { comeFrom, HEARING, owed } from '../../vigils/data/cameras';
import { Opens } from '../../vigils/kit';
import { by, sum } from '../cast';
import { Marks, Story, Then } from '../kit';
import { Dies, Noise, Talk } from '../results';

const DAY = [new Opens(HEARING), new Then('after', [3, 6])] as const;
/** They leave Ohio, the pair of them, and live here from now on. */
const moveIn = (s: Stage) => { for (const k of ['driver', 'wife']) { const p = s.p(k); if (p) { p.away = undefined; p.hood = s.you.hood; } } };
/** Whoever has come from somewhere else for this, and whether the old man owes him something. A line can only ask for what has been settled. */
const settles = (c: Ctx, x: Cast): Cast => ({ ...comeFrom(c, { ...x }), owes: x.owes ?? (owed(c.w, c.w.people[Number(x.oldman)]) ? 'yes' : 'no') });
const how = (s: Stage) => String(s.x.cameras ?? '');

export const CAMERAS = new Story('v2_cameras', {
  name: 'The cameras', about: 'The Senate hearings are on television, and they\'ve sent for you. They\'d like to hear about some cheese.',
  years: [1951, 1964], rests: 60, weight: 2, needs: ['an outfit'], first: 'cheese',
  cast: HEARING.def.cast!, arranges: HEARING.def.arranges,
  later: { ...HEARING.def.later, half: new SumPart(({ w }) => era(w, 160)), fee: sum(260), tax: sum(700), set: new SumPart(({ w }) => era(w, 95)), wages: new SumPart(({ w }) => era(w, 120)), worth: sum(900) },
  doors: {
    hats: (s) => (s.there('mum') ? 'hats' : 'hotel'),
    after: (s) => (how(s) === 'missing' ? 'green' : s.x.named === 'elder' ? 'towel' : ['denied', 'named'].includes(String(s.x.six)) ? 'step' : 'towel'),
    evening: (s) => (how(s) === 'laugh' ? 'drains' : ['liked', 'told', 'her', 'cheese', 'home', 'quiet'].includes(how(s)) ? 'candle' : 'ohio'),
  },
  chapters: {
    cheese: {
      stamp: 'YOUR STREET', art: 'street', mood: 'light', size: 0.4, title: 'Sixty wheels', brings: settles, with: ['pal'],
      words: `A truck has broken down outside your door with sixty wheels of cheese in it, each of them the size of a tyre. The driver has gone to find a telephone. He's left the key, and his hat, and on the seat there's a lunch pail with {driver.first} painted on it in white.\n\n{pal.name} has been all the way round it twice. {pal.He}'s your {pal.kin}, and {pal.he} has taken {pal.his} jacket off already. "It's a shame," {pal.he} says. "It won't keep." A boy has come from {them}, to ask what you'd want for thirty.`,
      answers: {
        carry: { say: `Get it indoors before it goes off.`, hint: `Thirty for {them}, and thirty for whoever's got a knife. The driver would come back to a very light truck.`, does: [new Gain('half'), new Marks('way', 'carried'), new Noise('jobs', 4), new Then('tuesday', [50, 100])], ends: `It takes the two of you an hour and ten minutes. {them} send a hearse for theirs, because nothing else had the springs. When {driver.first} comes back from the telephone he walks round the truck, and looks in at the back, and gets out his lunch.` },
        street: { say: `Tell the street to bring a knife.`, hint: `Everybody would have some. Everybody would have seen you as well.`, does: [new Marks('way', 'street'), new Block(8), new Name('generosity', 5), new Then('tuesday', [50, 100])], ends: `By twelve there are ninety people in the road with plates. {them} take their thirty round by the back. When {driver.first} gets back somebody cuts him a piece too, and he says that it's very good, and then he looks at the truck.` },
        coffee: { say: `Take the man a coffee, and his lunch.`, hint: `He'd be facing you. He wouldn't be facing the truck.`, does: [new Gain('half'), new Marks('way', 'coffee'), new Name('cunning', 3), new Then('tuesday', [50, 100])], ends: `He's {driver.age}. He's been eleven years with the one firm, and he's never had more than a flat tyre. You give him his pail, and he gives you half of his sandwich. It goes on for an hour and ten minutes, and he never once looks behind him. {pal.first} has to lie down afterwards.` },
        leave: { say: `"Leave it alone. It isn't ours."`, hint: `{pal.first} would be very disappointed. {pal.He}'s got a key to your yard.`, does: [new Marks('way', 'left'), new Name('honour', 3), new Then('tuesday', [50, 100])], ends: `{driver.first} sleeps in the cab with his feet out of the window. In the morning he's well rested, and there isn't any cheese. There are four wheels of it on your step with a ribbon round them, and {pal.name} isn't answering the door.` },
      },
    },
    tuesday: {
      stamp: 'TUESDAY', art: 'paper', mood: 'light', size: 0.6, title: 'He had to eat first', brings: settles, with: ['marshal', 'pal'], broken: 'elsewhere', meets: ['mum', 'lawyer'],
      words: [
        ['mum', `There's a United States marshal in your kitchen, and your {mum.kin} is cutting him another piece. The whole street has come out on its steps to watch him go in. "He had a paper for you," she says. "I told him that he had to eat first."\n\n{marshal.name} wipes his hands and gives it to you. It's from the Senate, and it's signed by {senator.name}. They've taken a room downtown. There'll be cameras. [green:yes? Eleven better-known people have sent letters from their doctors, and you're {you.age}, and in excellent health.|You're the name at the top of the list, and they'd like the country to have a look at you.]\n\n"It's very good," says the marshal. "What is it?"`],
        ['!mum', `There's a United States marshal on your step, with the whole street watching him from its windows. You were in the middle of some bread and cheese, and he looks at it, and you cut him a piece. He has three.\n\n{marshal.name} wipes his hands and gives you a paper. It's from the Senate, and it's signed by {senator.name}. They've taken a room downtown. There'll be cameras. They'd like to ask you some questions, about some cheese, among other matters.\n\n"It's very good," says the marshal. "What is it?"`],
      ],
      answers: {
        lawyer: { say: `Get a lawyer who can whisper.`, cost: 'fee', booked: 'a lawyer, by the word', hint: `He'd see what the Senator's got before you did. The country doesn't care for a hand over a microphone.`, does: [new Marks('ready', 'lawyer'), new Then('hats', [4, 8])], ends: `He wants half of it before he'll sit down. "Say as little as you can," he says, "and look as if you'd like to say more."` },
        books: { say: `Pay the tax. All of it, back to the war.`, cost: 'tax', booked: 'the tax, back to the war', hint: `It'd hurt. You'd have a box of receipts, and there aren't ten people in this city who could put one on a table.`, does: [new Marks('ready', 'books'), new Noise('rackets', -6), new Then('hats', [4, 8])], ends: `The clerk at the tax office fetches another clerk, and they both look at it. One of them asks if you're feeling all right.` },
        suit: { say: `Go by yourself, in the good suit.`, hint: `There'd be nobody to whisper to. There'd be nobody to stop you asking them things, either.`, does: [new Marks('ready', 'suit'), new Then('hats', [4, 8])], ends: `You try it on. You try sitting down in it, since that's what you'll be doing. {pal.first} walks up and down in front of you, and asks you where you were on the night of the ninth.` },
        away: { say: `Be somewhere warm until it's over.`, hint: `They'd still want somebody. {pal.first} was there as well.`, does: [new Name('honour', -8), new Heat(4), new Heat(8, 'pal'), new Rises('pal', 8), new Slight('pal', 'v2_cam_away', 12)], ends: `You read about it on a balcony. They sent for {pal.name} instead. {pal.He} was on for two days, and {pal.he} was very good, and strangers have begun to stop {pal.him} in the street. When you get home {pal.he} asks if you'd like {pal.him} to sign something.` },
      },
    },
    elsewhere: {
      stamp: 'TUESDAY', art: 'paper', mood: 'plain', size: 0.3, title: 'It\'s been put off',
      words: `A paper has come from the Senate, in front of the whole street. They've taken a room downtown, and there are cameras in it. They'd wanted you to tell the country about some cheese. Then you read to the end of it, and it's been put off, and they'll write again.`,
      answers: { good: { say: `Put it behind the clock.`, hint: `They might even mean it.`, does: [new Heat(2)], ends: `It stays there until it goes yellow. Nobody ever writes. The cheese is finished by the end of the month.` } },
    },
    hats: {
      stamp: 'SUNDAY', art: 'table', mood: 'warm', size: 0.5, title: 'Two hats', with: ['mum'], broken: 'hotel',
      words: `She has got two hats on the kitchen table. "The blue one's for funerals," says your {mum.kin}, "and the brown one makes me look like a landlady." She has heard that there'll be lights. She'd like to know where she'd be sitting, and if there's somewhere to put a bag, and whether that Senator has a mother.\n\nShe hasn't asked what it's about. She has ironed your shirt, and hung it on the door, and taken it down again and ironed the back.`,
      answers: {
        come: { say: `"The blue one."`, hint: `She'd be in the third row. The Senator could see her from up there, and so could the machine.`, does: [new Marks('mumat', 'here'), new Then('hotel', [2, 5])], ends: `She puts it on to do the potatoes in, to get it used to her.` },
        home: { say: `"You'd see it better from here."`, cost: 'set', booked: 'a television set', hint: `She hasn't got a set. You'd have to buy her one. She'd be by herself with it.`, does: [new Marks('mumat', 'home'), new Bond('mum', 'v2_cam_set', 5), new Then('hotel', [2, 5])], ends: `Two men bring it up the stairs. She puts a cloth on it, and a plant on the cloth, and turns her chair round. "Can they see in?" she says.` },
        tell: { say: `"Sit down a minute. There's something you ought to know first."`, hint: `You've had years to say it. It has never come up.`, does: [new Marks('mumat', 'here'), new Marks('told', 'yes'), new Bond('mum', 'v2_cam_sunday', 14), new Name('honour', 3), new Then('hotel', [2, 5])], ends: `It takes you some time, and you look at the hats while you do it. When you've finished she gets up and turns the gas down. "Thank God," she says. "I thought you were going to tell me that you were ill." Then she picks up the blue one.` },
        stay: { say: `"I'd sooner that you didn't see it."`, hint: `She'd say "all right". She has said that before.`, does: [new Marks('mumat', 'here'), new Slight('mum', 'v2_cam_stay', 3), new Then('hotel', [2, 5])], ends: `"All right," she says, and she puts them both back in their boxes. You notice that she's left the lid off the blue one.` },
      },
    },
    hotel: {
      stamp: 'THE NIGHT BEFORE', art: 'telephone', mood: 'tense', size: 0.6, title: 'The soup\'s sent up', brings: settles, with: ['oldman'], broken: 'nobody', meets: ['kin'],
      words: [
        ['owes:yes', `They've got somebody. {pal.first} has had it from a porter. {oldman.He}'s been in a hotel by the station for nine days, with {marshal.last} on a chair outside {oldman.his} door, and {oldman.he} has the soup sent up.\n\nIt's {oldman.name}. You don't need to look {oldman.him} up, but you do. It's in your own writing, {oldyr}: {you.first} {deed}. It has never been asked for, and {oldman.he}'s never mentioned it.`],
        ['owes:no', `They've got somebody. {pal.first} has had it from a porter. There's an old {oldman.man} in a hotel by the station, with {marshal.last} on a chair outside the door, and the soup's sent up.\n\nIt's {oldman.name}, from {oldman.hood}. {oldman.He} has known who you are for years, and you've nodded to {oldman.him}. You've never once asked {oldman.him} in. They say that {oldman.he}'s very good. {oldman.He} remembers what people had on.`],
      ],
      answers: {
        parcel: { say: `Send {oldman.him} {oldman.his} page, marked "paid".`, if: 'owes:yes', hint: `No message. {oldman.He}'d be free of you. {oldman.He}'d be free to say whatever {oldman.he} liked, too.`, does: [new Marks('old', 'parcel'), new Name('honour', 5), (s) => { for (const f of s.w.favours) if (f.status === 'open' && f.creditor === s.you.id && f.debtor === s.n('oldman')) { f.status = 'paid'; f.closed = s.w.day; f.used = 'let off, the night before'; } }, ...DAY], ends: `The porter says that {oldman.he} signed for it. {oldman.He} had the lamp on until four.` },
        up: { say: `Go up and see {oldman.him}.`, hint: `There are five floors of stairs, and a marshal, and he likes cheese.`, does: [new Then('stairs')] },
        kin: { say: `Go and see {oldman.his} {kin.kin} first.`, if: 'kin', hint: `{kin.first} would know why {oldman.he}'s talking.`, does: [new Marks('old', 'sister'), new Esteem('kin', 'v2_cam_kin', 8), ...DAY], ends: `"Because somebody asked {oldman.him}," says {kin.first}. "Nobody's asked {oldman.him} anything for twenty years." {kin.He} looks at the clock, and gets {kin.his} coat. "I'll go and sit with {oldman.him}. If {oldman.he}'s going to tell it, {oldman.he} may as well tell it from the beginning."` },
        nothing: { say: `Let {oldman.him} finish {oldman.his} soup.`, hint: `{oldman.He}'ll say what {oldman.he} remembers. You'd be in the next chair while {oldman.he} did it.`, does: [new Marks('old', 'nothing'), ...DAY], ends: `You sleep quite well. It surprises you.` },
      },
    },
    nobody: {
      stamp: 'THE NIGHT BEFORE', art: 'telephone', mood: 'plain', size: 0.3, title: 'Your shoes are by the door',
      words: `They'd had somebody in a hotel by the station who was going to sit next to you and say what you were. {pal.first} has had it from a porter that the room's been given up, and nobody will say why. So it's only you tomorrow. Somebody has cleaned your shoes.`,
      answers: { go: { say: `Go to bed.`, hint: `It's at ten.`, does: [new Marks('old', 'nothing'), ...DAY], ends: `You get up twice, to see if the shirt's still on the door.` } },
    },
    stairs: {
      stamp: 'ROOM 512', art: 'door', mood: 'dark', size: 0.7, title: 'The good spoon', brings: settles, with: ['oldman'], broken: 'nobody',
      words: [
        ['owes:yes', `{marshal.last} is asleep on his chair with his hat over his face, and there's a rind on the floor beside him. {oldman.name} opens the door {oldman.self}. {oldman.He} pulls the other chair up to the tray, and gives you the good spoon.\n\n"I asked them if I could come," {oldman.he} says. "They've got you wrong. I'm going to tell them about {oldyr}." {oldman.He} has it written down, and {oldman.he} has been practising. It's the best thing that anybody ever did for {oldman.him}. There'd be some years in it for you.`],
        ['owes:no', `{marshal.last} is asleep on his chair with his hat over his face, and there's a rind on the floor beside him. {oldman.name} opens the door {oldman.self}, and looks behind you, to see who else has come.\n\n"All those stairs," {oldman.he} says. {oldman.He} pulls the other chair up to the tray. {oldman.He} has been in that room for nine days, talking, and nobody has asked {oldman.him} to stop. "You never came to see me before," {oldman.he} says. {oldman.He} isn't complaining about it. {oldman.He} gives you the good spoon.`],
      ],
      answers: {
        tell: { say: `"Tell it just like that."`, if: 'owes:yes', hint: `{oldman.He}'d be so pleased. Somebody up there would be holding a pencil.`, does: [new Marks('old', 'thanks'), new Bond('oldman', 'v2_cam_soup', 12), ...DAY], ends: `{oldman.He} reads it to you twice, with the pauses. You tell {oldman.him} that it's a little long. "That's the best bit," {oldman.he} says.` },
        forget: { say: `"I'd sooner that you'd forgotten it."`, if: 'owes:yes', hint: `{oldman.He}'d understand you. {oldman.He}'s been practising for nine days.`, does: [new Marks('old', 'parcel'), new Slight('oldman', 'v2_cam_forget', 5), ...DAY], ends: `{oldman.He} folds the paper up, and then {oldman.he} folds it again. "I'm {oldman.age}," {oldman.he} says. "I forget all sorts of things." You finish the soup between you. It's oxtail.` },
        should: { say: `"No. I should have."`, if: 'owes:no', hint: `It's true. It won't change what {oldman.he} remembers.`, does: [new Marks('old', 'fair'), new Esteem('oldman', 'v2_cam_soup', 14), ...DAY], ends: `"Well," {oldman.he} says. "You're here now." {oldman.He} tells you what {oldman.he}'s going to say, all of it, in order, and asks if {oldman.he}'s got anything wrong. {oldman.He} has got one thing wrong. It was a Thursday.` },
        what: { say: `"What have they promised you?"`, hint: `Everybody's got something that they'd like.`, does: [new Marks('old', 'nothing'), new Learns('you', 'cunning', 0.4), ...DAY], ends: `{oldman.He} has to think. "Oxtail," {oldman.he} says.` },
      },
    },
    step: {
      stamp: 'YOUR STEP', art: 'door', mood: 'tense', size: 0.6, title: 'Question six', with: ['pal'], broken: 'towel',
      words: [
        ['six:named', `{pal.name} is on your step. {pal.He} has been there since before it was light, going by the cigarettes. Two men in raincoats have been through {pal.his} rooms, and they took {pal.his} boots.\n\n"I was sitting there," {pal.he} says. "I had a drink in my hand." {pal.He} was your {pal.kin} on Monday, and {pal.he} wants to be told what {pal.he} is now.`],
        ['!six:named', `{pal.name} is on your step, in a clean collar, with {pal.his} hat in {pal.his} hand. "How do you do," {pal.he} says. {pal.He} says {pal.his} name, and spells it.\n\n{pal.He}'s your {pal.kin}, and forty people heard you say that you'd never met {pal.him}. They've been introducing {pal.him} to each other ever since. Somebody has sent {pal.him} a visiting card, with nothing on it.`],
      ],
      answers: {
        in: { say: `"You'd better come in and meet the family."`, if: '!six:named', hint: `{pal.He}'d have to be shown round.`, does: [new Bond('pal', 'v2_cam_met', 14), new Then('evening', [14, 30])], ends: `You do all of it. You take {pal.his} hat. {pal.He} says what a nice place you've got. It isn't until the coffee that {pal.he} has to put the cup down, and then neither of you can look at the other for about ten minutes.` },
        why: { say: `"It was that, or your name in the paper."`, hint: `It's a reason. {pal.He} may have had time to think of it already.`, goes: [
          { odds: by('presence', 0.42), does: [new Esteem('pal', 'v2_cam_why', 8), new Then('evening', [14, 30])], ends: `{pal.He} looks at the street for a while. "They spelt it wrong, anyway," {pal.he} says.` },
          { does: [new Slight('pal', 'v2_cam_why', 6), new Then('evening', [14, 30])], ends: `"It was in the paper," says {pal.first}. {pal.He} has got it with {pal.him}. {pal.He}'s got four copies.` },
        ] },
        pay: { say: `Pay for the lawyer, and for the boots.`, cost: 'fee', booked: 'a lawyer, and a pair of boots', hint: `It'd put right what can be put right with money.`, does: [new Heat(-9, 'pal'), new Bond('pal', 'v2_cam_boots', 9), new Then('evening', [14, 30])], ends: `{pal.He} takes it. {pal.He} counts it in front of you, and {pal.he} has never done that before.` },
        nothing: { say: `Say good morning, and go past {pal.him}.`, hint: `You've got people waiting.`, does: [new Wound('pal', 'v2_cam_past', 16), new Then('evening', [14, 30])], ends: `{pal.He} moves {pal.his} knees, to let you by. When you come home there are eleven cigarettes on the step, in a row, and nobody sitting there.` },
      },
    },
    towel: {
      stamp: 'THE BARBER\'S', art: 'street', mood: 'light', size: 0.5, title: 'It\'s on the house', meets: ['elder'],
      words: [
        [['elder', 'named:elder'], `The barber won't take your money. He won't meet your eye, either. There's somebody in the next chair, tipped right back, with a hot towel over the whole of {elder.his} face and only the nose showing.\n\n"You said my name very clearly," says the towel. It's {elder.name}. "I said so to my family. I said, there's somebody who's been taught to speak." The barber has remembered something that he has to do in the back. The razor's on the shelf between you, open.`],
        [['elder', '!named:elder'], `The barber won't take your money. He's hung your chair with crepe paper, and there's a boy at the window with his nose flat against it. There's somebody in the next chair, tipped right back, with a hot towel over the whole of {elder.his} face and only the nose showing.\n\n"You were very good," says the towel. It's {elder.name}. "Everybody at home thought so. They wanted to know if you do weddings." The nose breathes in, and out. "Don't ever be that good again."`],
        ['!elder', `The barber won't take your money. He's hung your chair with crepe paper, and there's a boy at the window with his nose flat against it. Three people have come in who don't want a haircut. They all saw it, and none of them saw the same thing. One of them says that he'd thought you'd be taller. One wants to know what you had in the glass. The third says that you looked guilty, and he means it as a compliment.`],
      ],
      answers: {
        quiet: { say: `"It was only the once."`, hint: `You'd have to stay at home for a while, and go in and out by the yard.`, does: [new Learns('you', 'discretion', 1), new Heat(-5), new Esteem('elder', 'v2_cam_once', 10), new Then('evening', [14, 30])], ends: `[elder? "That's what I told them," says the towel.|Nobody believes you.] For a month you go in and out by the yard. By the end of it only two people a day are looking at you, and one of them has got you mixed up with somebody who does the weather.` },
        face: { say: `"I've got a face. What can I do?"`, hint: `They'd give you a table anywhere. So would the police.`, does: [new Learns('you', 'presence', 1), new Talk(5, 0), new Heat(6), new Slight('elder', 'v2_cam_face', 8), new Then('evening', [14, 30])], ends: `You're sent wine by people whom you can't see. A woman in a lift asks you to say something, and you say "Which floor?" and she tells everybody at the third. [elder? {elder.first} has begun to put your chair at the far end of the table.|]` },
        pay: { say: `Pay the barber.`, hint: `He'd be hurt. He'd also tell people.`, does: [new Name('honour', 4), new Block(4), new Then('evening', [14, 30])], ends: `He holds it up to the light, and has it framed. People come in to see it, and he charges them for a shave.` },
        sorry: { say: `Get down, and stand by the other chair.`, if: ['elder', 'named:elder'], hint: `{elder.He} can't see you. {elder.He}'d hear you do it.`, goes: [
          { odds: by('presence', 0.35), does: [new Standing(-12), new Esteem('elder', 'v2_cam_stood', 16), new Then('evening', [14, 30])], ends: `You stand there until the towel's cold. "They'd have had it from somebody," {elder.he} says in the end. "Tell him to come back and finish me." You find that you've been holding the brush.` },
          { does: [new Standing(-24), new Dread('you', 'v2_cam_stood', 14, 'elder'), new Then('evening', [14, 30])], ends: `Nobody says anything. After a time you see that the towel isn't moving. You lift up a corner of it, and there's nothing under there but a folded coat. The door to the yard's open.` },
        ] },
      },
    },
    candle: {
      stamp: 'A PRIVATE ROOM', art: 'table', mood: 'warm', size: 0.7, title: 'One candle', brings: settles, with: ['senator'], broken: 'ohio',
      words: [
        ['cameras:quiet', `There's one candle, and two chairs, and no waiter that you can see. {senator.name} is in a jacket with no thread in the sleeve. {senator.He} has cut {senator.his} own bread.\n\n"You bored eleven million people," {senator.he} says, "and you did it on purpose. I've had letters." {senator.He} fills up your glass. "I had ten questions, and a room full of clever young people to write them. I've been thinking about it since. What should I have asked you?"`],
        ['!cameras:quiet', `There's one candle, and two chairs, and no waiter that you can see. {senator.name} is in a jacket with no thread in the sleeve. {senator.He} has cut {senator.his} own bread. "My mother rang," {senator.he} says. "She wants to know why I wasn't nicer to you."\n\nIt's the soup before {senator.he} gets to it. {senator.He} moves the candle, to see you. "I had ten questions," {senator.he} says, "and a room full of clever young people to write them. What should I have asked you?"`],
      ],
      answers: {
        driver: { say: `"Where {driver.name} is."`, hint: `Eleven years with the one firm. {senator.He}'d have to ask you who that was.`, does: [new Marks('driven', 'yes'), new Marks('friend', 'yes'), new Bond('senator', 'v2_cam_candle', 20), new Name('honour', 6), new Then('ohio', [14, 30])], ends: `{senator.He} asks you who that is. You tell {senator.him}. {senator.He} takes out a pencil, and it's a new one, and {senator.he} writes it on the tablecloth.` },
        drew: { say: `"Who had the other thirty."`, hint: `{senator.He} knows. {senator.He}'d know that you did too, and hadn't said.`, does: [new Marks('friend', 'yes'), new Marker('senator', 'large', 'didn\'t say on television what was missing from his chart'), new Bond('senator', 'v2_cam_candle', 14), new Name('cunning', 5), new Then('ohio', [14, 30])], ends: `The candle needs seeing to, and {senator.he} takes some time about it. "{drew.He} came to me," {senator.he} says. "{drew.He} had it in a cardboard tube." You eat your fish. "You might have said so, on the day." "I might," you say.` },
        yours: { say: `"What does yours think that you do?"`, hint: `Nobody writes that one down for {senator.him}.`, does: [new Marks('friend', 'yes'), new Bond('senator', 'v2_cam_candle', 18), new Then('ohio', [14, 30])], ends: `[asked:yes? "You asked me that," {senator.he} says. "I went and asked her." It takes {senator.him} until the cheese to tell you what she said.|{senator.He} puts {senator.his} fork down. {senator.He} tells you, and it takes until the cheese.] There's cheese. You both look at it.` },
        no: { say: `"You asked it. You didn't like the answer."`, hint: `It'd be a short dinner.`, does: [new Marks('friend', 'no'), new Slight('senator', 'v2_cam_short', 6), new Learns('you', 'nerve', 0.4), new Then('ohio', [14, 30])], ends: `"No," {senator.he} says. {senator.He} pays for the pair of you, and keeps the receipt. You see {senator.him} on television some months later, asking somebody else.` },
      },
    },
    drains: {
      stamp: 'YOUR DOOR', art: 'door', mood: 'light', size: 0.5, title: 'The sixth inspector', brings: settles, with: ['senator'], broken: 'ohio',
      words: `There's a man at your door who's come to look at the drains. Yesterday there was one for the wiring. There's been one for the scales at the corner shop, one for fire, one for rats, and one who wouldn't say. They're all very polite, and they all have a letter, and it's always the same signature: {senator.name}.\n\nThere's still a picture of {senator.him} in the window of the newsagent's, crying with laughter, with you beside {senator.him}. Somebody has drawn a cheese on it.`,
      answers: {
        lunch: { say: `Ask all six of them to lunch, on the same day.`, cost: 'half', booked: 'lunch for six inspectors', hint: `They'd have nobody to look at except each other.`, does: [new Noise('rackets', -5), new Name('cunning', 5), new Block(3), new Then('ohio', [14, 30])], ends: `The one for fire finds something wrong with the one for wiring. The one for rats has seconds. By the coffee the one who wouldn't say has said, and it's weights and measures, and they've all given each other a warning.` },
        box: { say: `Send {senator.him} five new pencils.`, hint: `Sharpened, in a box. {senator.He} might take it as an apology. It'd be a chance.`, goes: [
          { odds: by('presence', 0.4), does: [new Marks('friend', 'yes'), new Bond('senator', 'v2_cam_pencils', 16), new Then('ohio', [14, 30])], ends: `Nothing comes for a week, and no inspectors. Then there's an envelope with a broken pencil in it, and a card. "I can't look at you," says the card. "I've tried it with a photograph."` },
          { does: [new Heat(8), new Slight('senator', 'v2_cam_pencils', 8), new Then('ohio', [14, 30])], ends: `They come back the next morning in ten pieces. The one for drains has brought them. He's sorry about it, and he'd like to see the cellar.` },
        ] },
        fix: { say: `Fix the drains.`, cost: 'fee', booked: 'the drains', hint: `They've wanted doing since before you were born.`, does: [new Heat(-6), new HoodHeat(-4), new Then('ohio', [14, 30])], ends: `It turns out that they really were dangerous. The whole street's drains run now, and somebody has written to {senator.name} to say thank you.` },
      },
    },
    green: {
      stamp: 'PAST MIDNIGHT', art: 'door', mood: 'dark', size: 0.9, title: 'Green ink', with: ['drew'], broken: 'ohio',
      words: `It's gone midnight. {drew.name} has come by {drew.self}, and left the car two streets away. {drew.He} runs {them}, and {drew.he} has walked here with {drew.his} hat pulled down like somebody who owes rent. There's a green stain on the inside of {drew.his} middle finger, and it won't come off. {drew.He}'s tried bleach.\n\n"Everybody was going to be on it," {drew.he} says. "I thought, if I draw it, I needn't be." There are nine people in this city who can count, and they've all been very pleasant to {drew.him} all week.`,
      answers: {
        ours: { say: `"It was our idea. Yours and mine. We sold them a chart with a hole in it."`, hint: `They'd laugh until they cried, and {drew.he}'d live. If it ever came out that it wasn't so, you'd have lied to all of them.`, does: [new Marker('drew', 'life', 'told everybody that they\'d drawn it together'), new Name('cunning', 8), new Name('honour', -4), new Talk(6, 0), new Written('They say that {you.name} and {drew.name} cooked up that chart between them, and sold it to the Senate with a hole in it. Nobody can remember when a thing has given so much pleasure.', 'drew', { weight: 3, public: true }), new Then('ohio', [14, 30])], ends: `{drew.He} works it out with {drew.his} lips. Then {drew.he} sits down on your stairs, all at once, and gets hold of your sleeve. By the end of the week people are buying {drew.him} drinks. {drew.He} looks across the room at you every time that somebody does.` },
        said_: { say: `"I said what I said."`, hint: `{drew.He}'d go out by the front. They only want somebody to say that they needn't wait.`, does: [new Name('menace', 5), new Dies('drew', 'murder', undefined, { place: 'in a parked car, two streets from your house' }), new Then('ohio', [14, 30])], ends: `"No," {drew.he} says. "I can see that." {drew.He} shakes your hand, and leaves some of the green on it. They find {drew.him} in the car. {drew.He} had been sitting there with the lights off, and hadn't started it.` },
        sell: { say: `"What's it worth?"`, hint: `{drew.He} hasn't come here to talk about money, but {drew.he} has brought some.`, does: [new Gain('worth'), new Slight('drew', 'v2_cam_price', 12), new Then('ohio', [14, 30])], ends: `It's in a shoe box. {drew.He} watches you count it. For that you'll say that you may have been thinking of somebody else, and people can believe it if they like, and in a year or so some of them do.` },
      },
    },
    ohio: {
      stamp: 'BY THE SECOND POST', art: 'envelope', mood: 'plain', size: 0.8, title: 'I was ironing', brings: settles,
      words: [
        ['driven:yes', `It's from Ohio, in pencil, on both sides. "I was ironing when you came on," it says. "I called him in from the yard. He's been at home since they let him go, and he was mending the fence again.\n\n"And then somebody said his name, and that it wasn't his fault. He stood up in our own kitchen like you do in church, and I burnt a hole in his good shirt. I'm keeping it. The firm rang him on the Monday. He starts back next week.\n\n"I don't know what sort of person you are. I've read the papers. {wife.name}." There's a parcel with it. It's a cheese.`],
        [['!driven:yes', 'way:coffee'], `It's from Ohio, in pencil, on both sides. "I was ironing when you came on," it says. "I called him in from the yard. He's at home in the daytime now. They let him go over the truck, after eleven years, and he can't get anybody to say that he wasn't in on it.\n\n"He tells everybody that you bought him a coffee. He says that you were the only one in the whole of New Harrow who sat down with him. I haven't told him. I think he may know.\n\n"I wrote to the Senators and nobody wrote back. I laughed as well, about the cheese. I wanted to say that. {wife.name}."`],
        [['!driven:yes', '!way:coffee'], `It's from Ohio, in pencil, on both sides. "I was ironing when you came on," it says. "I called him in from the yard. He's at home in the daytime now. They let him go over the truck, after eleven years, and he can't get anybody to say that he wasn't in on it.\n\n"It was a funny day. We both laughed, and the neighbours came in, and they laughed. Then they went home, and I finished the shirts.\n\n"I wrote to the Senators and nobody wrote back. I'm not asking for anything. They never sent on his lunch pail, and it had his name on it. {wife.name}."`],
      ],
      answers: {
        send: { say: `Send the pair of them two tickets.`, if: ['!driven:yes', 'driver'], cost: 'wages', booked: 'two tickets from Ohio', hint: `There's work here. He'd be driving for you, and he'd know what was in the back.`, does: [moveIn, new Works('driver', 'dockworker'), new Bond('wife', 'v2_cam_ohio', 20), new Bond('driver', 'v2_cam_ohio', 18), new Marks('came', 'yes')], ends: `He gets off the train with his hat in his hand and looks at New Harrow, and she looks at you. He has never had so much as a flat tyre since. On Fridays your shirts are on the back of the door, and you hadn't sent them out, and nobody has said anything about it.` },
        own: { say: `Write to his firm, and say who had it.`, if: '!driven:yes', hint: `In ink, with your name at the bottom. They'd have to show it to somebody.`, does: [new Heat(9), new Name('honour', 12), new Bond('wife', 'v2_cam_ohio', 16), new Bond('driver', 'v2_cam_ohio', 14)], ends: `They gave him his truck back. It's got a new lock on it. You never hear from the firm, though a policeman reads you a copy of your own letter some months later, and asks if that's an e.` },
        pail: { say: `Find the lunch pail, and send it back.`, if: '!driven:yes', hint: `{pal.first}'s been keeping nails in it. It's all that she asked for.`, does: [new Esteem('wife', 'v2_cam_pail', 8)], ends: `You put some money in it, under the paper, and in three weeks it comes back in an envelope, all of it, with the stamp taken off to use again. She's kept the pail.` },
        cut: { say: `Cut the cheese.`, if: 'driven:yes', hint: `It's the size of a tyre.`, does: [new Block(4), new Bond('wife', 'v2_cam_ohio', 12), new Bond('driver', 'v2_cam_ohio', 14)], ends: `It's a bit salt. You give some to everybody on the stairs, and they all want to know where you got it, and you find that you've got a receipt.` },
        keep: { say: `Put it in the drawer with the others.`, hint: `There've been four hundred. Most of them want a photograph.`, does: [new Learns('you', 'discretion', 0.3)], ends: `It's the only one of them in pencil. You come across it now and then, when you're looking for something else.` },
      },
    },
  },
  memories: {
    v2_cam_away: '{who} was somewhere warm in {yr}, and {you} was in front of the Senate.', v2_cam_set: '{who} bought {you} a set in {yr}, to see {who} on.', v2_cam_sunday: '{who} sat {you} down one Sunday in {yr}. {you} had thought that it was something serious.', v2_cam_stay: '{who} said in {yr} that {who}\'d sooner {you} didn\'t come. {you} had a hat.',
    v2_cam_kin: '{who} came to see {you} in {yr}, about somebody who only wanted to be asked.', v2_cam_soup: '{who} went up five floors in {yr} to have soup with {you}.', v2_cam_forget: '{who} asked {you} in {yr} to forget the best thing that {who} ever did.',
    v2_cam_met: '{who} asked {you} in to meet the family in {yr}, as if they\'d never seen each other before.', v2_cam_why: '{who} told {you} on the step in {yr} why it had to be said.', v2_cam_boots: '{who} bought {you} a pair of boots in {yr}. It wasn\'t about the boots.', v2_cam_past: '{who} went past {you} on the step in {yr}.',
    v2_cam_once: '{who} was very good on television in {yr}, and never did it again.', v2_cam_face: '{who} was on television in {yr}, and hasn\'t got over it.', v2_cam_stood: '{who} and {you} were at the barber\'s in {yr}, until the towel was cold.',
    v2_cam_candle: '{who} and {you} had dinner in {yr}, with one candle, and talked about what ought to have been asked.', v2_cam_pencils: '{who} sent {you} five pencils in {yr}.', v2_cam_price: '{who} counted {your} money in {yr}, at one in the morning, in front of {you}.',
    v2_cam_ohio: '{who} had a truck of cheese in {yr}, and put it right.', v2_cam_pail: '{who} sent back a lunch pail in {yr}, with a name on it.',
  },
  after: (s) => ({
    liked: '{you} went in front of the Senate, on television, and said one thing that people still remember.', told: '{you} told the Senate that {you.he} had told her on Sunday, and that she\'d been relieved.', her: '{you} was asked a question by a Senator, and somebody\'s mother answered it.', cheese: '{you} told the whole country that {you.he} was in cheese.',
    forty: '{you} said the same sentence to the Senate forty times, and the last time {you.he} said all of it.', home: '{you} got up in the middle of a Senate hearing, and went home.', quiet: '{you} was in front of the Senate for a whole day, and nobody can remember a word of it.', missing: '{you} told the Senate that there was somebody missing from its chart, and there was.',
    named: '{you} said a name to the Senate, on television, at a quarter to four.', laugh: '{you} made a Senator laugh, on television, until he had to be given water.', caught: '{you} told the Senate something on television, twice, and it was wrong both times.', contempt: '{you} spent a night downtown for contempt of the Senate, and it was the Senate that had lost its temper.',
  } as Record<string, string>)[how(s)],
});
