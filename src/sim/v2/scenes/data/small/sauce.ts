// The Sunday sauce. One wife gave another a recipe, and something had been left out. On Monday one of their husbands goes down a building on a
// rope, and the other one's holding it, and they aren't speaking. Whoever tastes both pots knows what nobody at the table does: they're the
// same. Neither of the two is lying. It's the old woman, who's eating bread. What the player does on the Sunday decides what's wrong on the
// roof: they won't say a word to each other, or they won't stop.
import { Block, Bond, Esteem, Health, Heat, Learns, Name, Pay, Shame, Slight, Standing } from '../../../../cards/results';
import type { Does } from '../../../../cards/results';
import '../../../../cards/family/card';
import type { Stage } from '../../../../cards/stage';
import type { Cast } from '../../../../director';
import { Close, RING } from '../../../../directors/close';
import { NotePart, PersonPart, SumPart } from '../../../../directors/parts';
import type { Heritage } from '../../../../types';
import { age, closeKin, P, skill, type Ctx } from '../../../../world';
import { era, free, me, yearOf, type Person, type World } from '../../../kit';
import { by, notIn, stranger } from '../../cast';
import { Marks, said, Story, Then } from '../../kit';
import { Earns, marks, Noise, Talk } from '../../results';

const wifeOf = (w: World, p: Person) => { const q = P(w, p.spouse); return free(w, q) && q.sex === 'f' && age(w, q) >= 18 ? q : undefined; };
const OLD = [RING.parents, RING.grandparents, RING.matesParents];
const old = (w: World, p: Person | undefined) => free(w, p) && p.sex === 'f' && age(w, p) >= 60;
/** Five people at one table can't have the same name between two of them. */
const own = (w: World, so: Cast, p: Person) => !Object.values(so).some((k) => typeof k === 'number' && w.people[k]?.first === p.first && k !== p.id);
/** A married man who works with the player, and doesn't tell him what to do. */
const husband = (also: (p: Person, wife: Person, c: Ctx, so: Cast) => boolean) => new Close([RING.men, RING.mates], { sex: 'm', age: [22, 60], never: [], also: (p, c, so) => { const q = wifeOf(c.w, p); return !!q && ['associate', 'soldier', 'capo'].includes(p.rank) && stranger(c.w, p) && p.first !== me(c.w).first && own(c.w, so, p) && own(c.w, so, q) && p.first !== q.first && also(p, q, c, so); } });
/** What it is, when an old woman from there makes it with a tin of tomatoes. */
const DISH: Partial<Record<Heritage, string>> = { italian: 'sauce', jewish: 'brisket', black: 'gumbo', russian: 'borscht' };
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty'];
const inWords = (n: number) => `${TENS[Math.floor(n / 10)] ?? 'ninety'}${n % 10 ? `-${['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n % 10]}` : ''}`;
/** The two of them, about each other. */
const each = (a: string, b: string, how: typeof Bond | typeof Slight, act: string, n: number): Does[] => [new how(a, act, n, b), new how(b, act, n, a)];
const friends = [...each('giver', 'taker', Bond, 'v2_sauce_friends', 14), ...each('one', 'two', Bond, 'v2_sauce_talking', 10)];
const secret = (s: Stage) => s.x.kept === 'yes';
/** Whoever has the old woman's secret hears of it again. */
const after = (s: Stage) => { if (secret(s)) new Then('year', [300, 420]).run(s); };
const roof = (key: string) => new Then(key, [1, 1]);

export const SAUCE = new Story('v2_s_sauce', {
  name: 'The Sunday sauce', about: 'Two wives have fallen out over a recipe, and their husbands have a rope between them on Monday.', small: true,
  years: [1920, 2019], rests: 50, first: 'table', needs: ['people of his own'],
  cast: {
    one: husband((p, q, { w }) => OLD.some((ring) => ring(w, q).some((x) => old(w, x) && x!.first !== q.first && x!.first !== p.first))),
    giver: new Close([RING.mate], { to: 'one', sex: 'f', age: [18, 90], never: [] }),
    nan: new Close(OLD, { to: 'giver', sex: 'f', age: [60, 99], never: [], also: (p, c, so) => stranger(c.w, p) && own(c.w, so, p) }),
    two: husband((p, q, { w }, so) => ![so.one, so.nan].map(Number).some((k) => k === p.id || closeKin(w, p).some((x) => x.id === k) || closeKin(w, q).some((x) => x.id === k)) && !closeKin(w, q).some((x) => x.id === Number(so.giver))),
    taker: new Close([RING.mate], { to: 'two', sex: 'f', age: [18, 90], never: [] }),
    dish: new NotePart(({ w }, so) => DISH[w.people[Number(so.nan)].heritage] ?? 'stew'),
  },
  later: {
    lady: new PersonPart({ life: false, sex: 'f', age: [63, 90], roles: ['homemaker', 'retired', 'seamstress'], also: (p, c, so) => stranger(c.w, p) && notIn('nan', 'giver', 'taker')(p, c, so) && own(c.w, so, p) }),
    take: new SumPart(({ w }) => era(w, 90)),
    wed: new NotePart(({ w }, so) => { const p = w.people[Number(so.nan)], n = p.wedOn === undefined ? Math.floor(age(w, p)) - 21 : yearOf(w.day) - yearOf(p.wedOn); return inWords(Math.max(24, Math.min(79, n))); }),
  },
  chapters: {
    table: {
      stamp: 'SUNDAY', art: 'table', mood: 'light', size: 0.4, title: ['Two pots', 'Everybody\'s watching your face'], with: ['one', 'two', 'giver', 'taker', 'nan'],
      words: [
        `On Monday night {two.name} goes down the back of a building on a rope, and in at a window that isn't his, and {one.name} holds the other end. You've got a share in it. It's Sunday, and {one.first} and {two.first} aren't speaking.\n\n{one.first}'s wife, {giver.first}, gave {two.first}'s wife, {taker.first}, the recipe for her {dish}. {taker.first} made it for thirty people, and they left it on their plates. She says that something was kept back. {giver.first} says that some people can't cook. So today they've each made a pot of it, and you've been asked to dinner, to say whose is better. {giver.first}'s {nan.kin}, {nan.first}, whose recipe it was to begin with, isn't having any. She's eating bread.\n\nYou try one. You try the other. They're exactly the same. They're both a bit sharp, and they aren't very nice.`,
        `"You'll be honest," says {giver.first}, and puts down a plate in front of you. "Somebody ought to be," says {taker.first}, and puts down another. It's the same {dish}. {giver.first} gave {taker.first} the recipe, and {taker.first} made it for thirty people, who left it on their plates. She says that something was kept back.\n\nTheir husbands are looking at the cloth. On Monday night {taker.first}'s husband, {two.first}, goes down the back of a building on a rope, and in at a window that isn't his, and {giver.first}'s husband, {one.first}, holds the other end. You've got a share in it. The two of them aren't speaking, on account of the {dish}. {giver.first}'s {nan.kin}, {nan.first}, whose recipe it was to begin with, isn't having any. She's eating bread.\n\nYou try one plate. You try the other. They're exactly the same. They're both a bit sharp, and they aren't very nice.`,
      ],
      answers: {
        giver: { say: `Say that {giver.first}'s is better.`, hint: `It's her table, and it'd please {one.first}, who's holding the rope. {two.first} is the one who'll be on it.`, does: [new Marks('how', 'giver'), new Esteem('giver', 'v2_sauce_hers', 10), new Slight('taker', 'v2_sauce_not_hers', 10), new Slight('two', 'v2_sauce_not_hers', 6), roof('quiet')], ends: `{giver.first} doesn't say anything. She only gives you more of it. {taker.first} gets up and takes her own pot off the table, and carries it out to the stairs with the lid on, and {two.first} goes after her with the coats. "Till tomorrow, then," you say to him. He looks at {one.first} when he answers. "I expect so," he says.` },
        taker: { say: `Say that {taker.first}'s is better.`, hint: `It'd be kind. You'd be telling {one.first} so in his own house, and it's {one.first} who's holding the rope.`, does: [new Marks('how', 'taker'), new Esteem('taker', 'v2_sauce_hers', 10), new Slight('giver', 'v2_sauce_not_hers', 10), new Slight('one', 'v2_sauce_not_hers', 6), roof('quiet')], ends: `{taker.first} goes red, and says that it's only a {dish}. {giver.first} picks up your plate with the food still on it. "You'll want your coat," she says. {one.first} finds it for you. He holds it out at the full length of his arm, and lets go of it before you've got hold of it.` },
        same: { say: `Say that they're the same, and neither of them's any good.`, hint: `It's the truth. They'd both turn on you, and it'd be the first thing that they'd done together for a week.`, does: [new Marks('how', 'same'), new Slight('giver', 'v2_sauce_same', 9), new Slight('taker', 'v2_sauce_same', 9), new Name('honour', 3), ...friends, roof('loud')], ends: `Nobody says a word, and then they both do. {giver.first} says that you've no more taste than a drain. {taker.first} says that she was just going to say so. They clear away your plate between them, and one of them gets your hat. {one.first} and {two.first} see you down to the street, one on each side. "You'd better not come next Sunday," says {two.first}. "No," says {one.first}. "I should leave it for a bit."` },
        wash: { say: `Say that you'll just go and wash your hands.`, hint: `{nan.first} has put her bread down, and is looking at the kitchen door.`, does: [roof('tin')], ends: `"{you.He}'s thinking about it," says {giver.first}. "{you.He} doesn't like to say," says {taker.first}. {nan.first} is out of her chair before you are.` },
      },
    },
    tin: {
      stamp: 'THE KITCHEN', art: 'table', mood: 'warm', size: 0.5, title: 'The last line', with: ['nan', 'giver', 'taker'],
      words: `There's a plant on the kitchen window sill, in a tin. It had tomatoes in it once, and the label has gone brown. You turn it round, for something to do. There's a recipe printed on the back, for {dish}. They've each read theirs out to you since you sat down, and it's the same, word for word, only theirs stops at the salt. There's one more line on the tin. "Lastly, a spoonful of sugar."\n\n{nan.first} has shut the door behind her. "My mother couldn't cook," she says. "We had cabbage. Then I got married, and they all wanted to know what my mother used to make. So I said that." She turns the label back to the wall. "That's {wed} years ago. They think it's older than the church. I gave it to {giver.first}, all but the sugar. I thought that I'd just keep that."\n\nShe has never told anybody. In the other room it's very quiet.`,
      answers: {
        sugar: { say: `Put a spoonful in each pot, and say nothing.`, hint: `They'd both come right, and each of them would think that it was the other. Somebody might see the spoon.`, goes: [
          { odds: by('discretion', 0.3), does: [new Marks('kept', 'yes'), new Bond('nan', 'v2_sauce_spoon', 18), ...friends, new Name('cunning', 3), roof('loud')], ends: `{nan.first} does the second one herself. She's got a very steady hand. "Try each other's," you say, when they've been carried back in. {giver.first} has some of {taker.first}'s, and {taker.first} has some of hers. They look at each other for some time. "Well, there you are," says {giver.first}. "That's all I ever said," says {taker.first}. {one.first} passes {two.first} the bread. {nan.first} says that she might manage a little after all, and has two plates.` },
          { does: [new Shame('nan', 'v2_sauce_found', 12, 'taker'), ...friends, roof('loud')], ends: `{taker.first} comes in for the salt. {nan.first} has the spoon in her hand, and the sugar's out, and the tin's the wrong way round. It takes {taker.first} about as long as it took you. "{giver.first}," she calls. "{giver.first}, come here and look at this." They read it together, with their heads touching. {nan.first} goes to lie down. Nobody hears her come out again that night.` },
        ] },
        tell: { say: `Take the tin in, and put it on the table.`, hint: `It'd be over in a minute. It'd be {wed} years of hers.`, does: [new Shame('nan', 'v2_sauce_tin', 18), ...friends, new Name('honour', 2), roof('loud')], ends: `You put it down between the two pots, with its back to them, and they read it. "Sugar," says {taker.first}. "Off a tin," says {giver.first}, and has to sit down, and then they've got hold of each other, and are laughing so much that {two.first} looks frightened. {one.first} pours him a glass. Nobody has looked at {nan.first}. She doesn't come to the table on the next Sunday, or on the one after that.` },
        keep: { say: `"Tell them there's one more thing. They'll get it when they've made it up."`, hint: `She could have the pair of them behaving for years. She'd have to stand up in front of them and say it.`, goes: [
          { odds: by('presence', 0.35), does: [new Marks('kept', 'yes'), new Marks('waits', 'yes'), new Bond('nan', 'v2_sauce_ally', 20), ...friends, new Name('cunning', 4), roof('loud')], ends: `{nan.first} stands in the doorway until they've noticed. "There's one more thing that goes in it," she says. "I've been waiting to see which of you ought to have it." They both start to talk, and she puts up a finger. "When you've been nice to each other for a year," she says. {taker.first} asks {giver.first} if she'd care for some bread. You can see what it costs her.` },
          { does: [new Slight('nan', 'v2_sauce_asked', 5), roof('quiet')], ends: `{nan.first} stands in the doorway until they've noticed. They all look at her. She opens her mouth, and looks at {giver.first}, and shuts it. "Who's for coffee?" she says. {two.first} says that they ought to be going. {one.first} doesn't get up.` },
        ] },
      },
    },
    quiet: {
      stamp: 'MONDAY, MIDNIGHT', art: 'street', mood: 'tense', size: 0.6, title: 'A yard short', with: ['one', 'two'],
      words: [
        ['how:taker', `They still aren't speaking. {two.first} has gone over the edge of the roof on the end of the rope. {one.first} has got it round his back, and is letting it out a foot at a time, and looking at the stars. You've come up as well, because you know the pair of them.\n\n{two.first} stops, four floors above the alley, and a yard short of the window. "More," he says, quietly. {one.first} looks at you. "Did somebody say something?" he says. "More," says {two.first}. "Only I thought it was somebody who didn't like my wife's {dish}," says {one.first}, and doesn't move. His arms have begun to shake.`],
        `They still aren't speaking. {two.first} has gone over the edge of the roof on the end of the rope. {one.first} has got it round his back, and is letting it out a foot at a time. You've come up as well, because you know the pair of them.\n\n{two.first} stops, four floors above the alley, and a yard short of the window. He ought to say so. You can see his face from here, and he isn't going to ask {one.first} for anything, not after yesterday. "Is he there yet?" {one.first} says to you. "He'd say, wouldn't he? If he wanted something?" His arms have begun to shake.`,
      ],
      answers: {
        rope: { say: `Take the rope yourself.`, hint: `You'd have him on your own two arms. It'd go by your nerve.`, goes: [
          { odds: by('nerve', 0.35), does: [new Earns('take', 1, 'your share of a window'), new Name('menace', 2), new Learns('you', 'nerve', 0.3), new Slight('one', 'v2_sauce_rope', 5), new Bond('two', 'v2_sauce_held', 14), new Noise('jobs', 2)], ends: `It takes the skin off both your hands. {two.first} gets his yard, and then he's in at the window, and eleven minutes later there are three pulls on the rope, and you bring him up. {one.first} has stood there the whole time with his arms hanging down. He asks if he can help you with the bag. You say no. Your share is {take}.` },
          { does: [new Health('two', -35), (s) => marks(s, s.p('two'), 'limp', `came off a rope, ${yearOf(s.w.day)}`), new Bond('two', 'v2_sauce_carried_him', 14, 'one'), ...each('giver', 'taker', Bond, 'v2_sauce_ward', 16), new Shame('one', 'v2_sauce_let_go', 8), new Heat(4)], ends: `For a second, between the two of you, nobody has got it. {two.first} goes down two floors and through somebody's washing, and it's the washing that saves him. His leg's broken, and nobody goes in at any window. {one.first} carries him nine streets, and won't let you take a turn. On the Thursday {giver.first} goes up to the hospital with a pot, and {taker.first} finds her a chair.` },
        ] },
        carry: { say: `Lie down on the edge, and carry the messages.`, hint: `"He says more." "Then he can say please." It'd be slow, and there are windows across the way.`, goes: [
          { odds: by('presence', 0.35), does: [new Earns('take', 1, 'your share of a window'), ...each('one', 'two', Bond, 'v2_sauce_please', 12), new Bond('one', 'v2_sauce_messages', 8), new Bond('two', 'v2_sauce_messages', 8), new Noise('jobs', 2)], ends: `"He says more," you tell {one.first}. "He can say please," says {one.first}. You tell {two.first} that. It's quiet for some time, four floors up. "Please," says {two.first}. {one.first} lets out a yard of rope. "Tell him it was my fault," he says, after a bit. You tell him that. There's a pull on the rope, just one, and it isn't any of the signals. The window's open inside a quarter of an hour, and you get {take} of what comes out of it.` },
          { does: [new Heat(7), new Noise('jobs', 5), new Health('two', -6)], ends: `"He says more." "Then he can say please." "He says that you can say sorry." You're all three talking quite loudly by then. There's a light on across the way, and then there are two, and somebody's leaning out in a vest. You get {two.first} up faster than he likes, and you go home over nine roofs without the money.` },
        ] },
        haul: { say: `Have him pulled up, and go home.`, hint: `Nobody'd be hurt. There'd be no money in it, and you'd have to tell people why.`, does: [new Standing(-3), new Talk(0, -2), new Name('honour', 2), ...each('one', 'two', Slight, 'v2_sauce_roof', 6)], ends: `It takes both of you. {two.first} comes over the edge, and unties himself, and goes off down the stairs without a word to anybody. There are people who want to know on Tuesday why it was called off. You say that it was the weather. It's been all round the city by then that it was the {dish}.` },
      },
    },
    loud: {
      stamp: 'MONDAY, MIDNIGHT', art: 'street', mood: 'light', size: 0.5, title: 'They won\'t stop talking', with: ['one', 'two'], meets: ['lady'],
      words: [
        ['how:same', `{two.first} is going down the back of a building on a rope, and telling {one.first} what his wife says about you. {one.first} is hanging over the edge of the roof with the rope in his hands, telling {two.first} what his says. They've been at it since eight o'clock. They're the best of friends. You've come up to ask them to be quiet.\n\nA window opens on the third floor, right beside {two.first}'s knee. {lady.name} is in it. She's {lady.age}, and has a net on her hair, and she isn't at all frightened. She has been listening for some time. "What does {you.he} say is wrong with it?" she says. "It's sharp," says {two.first}. She thinks about that. "You want to put a carrot in it," she says. What {two.first} has come for is one floor down.`],
        `They've made it up. {two.first} is going down the back of a building on a rope, and telling {one.first} how {taker.first} does the onions. {one.first} is hanging over the edge of the roof with the rope in his hands, telling {two.first} that {giver.first} does them slower than that. They've been at it since eight o'clock. You've come up to ask them to be quiet.\n\nA window opens on the third floor, right beside {two.first}'s knee. {lady.name} is in it. She's {lady.age}, and has a net on her hair, and she isn't at all frightened. She has been listening for some time. "You want to put a carrot in it," she says. What {two.first} has come for is one floor down.`,
      ],
      answers: {
        talk: { say: `Leave it to {two.first}.`, hint: `He's hanging outside an old woman's bedroom at midnight. It'd go by his manners.`, goes: [
          { odds: (s) => { const p = s.p('two'); return Math.min(0.85, 0.35 + (p ? skill(p, 'presence') : 8) * 0.035); }, does: [new Earns('take', 1, 'your share of a window'), new Esteem('lady', 'v2_sauce_carrot', 12, 'two'), new Noise('jobs', 1), after], ends: `He asks her how big a carrot. They go into it, and whether you leave it whole, and whether you take it out again. She tells him that the people on the floor below never lock the left-hand side. He's in and out in eleven minutes, and your share is {take}. On the way back up he stops at her window again, and he's there so long that {one.first} has to give the rope a pull.` },
          { does: [new Heat(7), new Noise('jobs', 5), after], ends: `[dish:brisket? "Everybody puts a carrot in it," says {two.first}. "That's why nobody can eat it."|"In a {dish}?" says {two.first}. "A carrot's for a horse."] She shuts the window. You all hear her pick up the telephone. By the time that he's back on the roof every light in the building's on, and she's standing on the front step in her coat, telling a policeman exactly what she'd said and what he'd said. Nobody's taken. There's nothing in the bag, either.` },
        ] },
        bell: { say: `Go down and ring her bell.`, hint: `You'd have to keep her busy at the front, while he was busy at the back. It'd go by how well you talk.`, goes: [
          { odds: by('presence', 0.35), does: [new Earns('take', 1, 'your share of a window'), new Pay('take', 4), new Esteem('lady', 'v2_sauce_bell', 10), new Noise('jobs', 1), new Block(1, 0), after], ends: `You say that you've come about a man outside her window. "There's always something," says {lady.first}, and puts the kettle on. You have two cups, and you hear about her husband, and she writes the carrot down for you on the back of an envelope. It's nearly one o'clock when somebody whistles in the street. "That'll be your friend with the bag," says {lady.first}. "I'll have a quarter." She gets a quarter of your {take}, and asks you to come again.` },
          { does: [new Earns('take', 2, 'your share of a window, and it was half of one'), new Heat(6), after], ends: `You say that you've come from the landlord. "He's dead," says {lady.first}. She takes a good long look at you under the light on the landing, and at your shoes. {two.first} hears the door go, and comes up with half of what he went down for. She'd know you again anywhere.` },
        ] },
        up: { say: `Get him up, and call it a night.`, hint: `Nobody'd be caught. There'd be no money in it.`, does: [new Standing(-1), new Name('honour', 1), new Bond('one', 'v2_sauce_carried', 6), new Bond('two', 'v2_sauce_carried', 6), after], ends: `They bring him up between them, still talking. {two.first} says good night to {lady.first}. You go home without a cent, and the two of them go back to {one.first}'s, and wake everybody up, and put a carrot in it. You're sent some on the Tuesday. She was right.` },
      },
    },
    year: {
      stamp: 'A YEAR LATER', art: 'envelope', mood: 'warm', size: 0.4, title: 'It can\'t be family', with: ['giver', 'taker'],
      words: [
        ['nan', `{giver.first}'s {nan.kin}, {nan.first}, has sent for you. She's {nan.age}, and she's in bed in the middle of the day, and wants it understood that she's only tired. She gives you the tin off the window sill, with the plant still in it, and the recipe on the back. "Somebody's got to have it," she says, "and it can't be family."\n\n[waits:yes? {giver.first} and {taker.first} have been nice to each other for the whole year, because she'd told them to be, and it's stopped hurting them. They'd still like to know what else goes in the {dish}.|{giver.first} and {taker.first} have had dinner together every Sunday for a year. Each of them still thinks that the other one gave in, and has never said so.] They're both on the landing, and they want to know what she's given you.`],
        `{giver.first}'s {nan.kin}, {nan.first}, has died, in her sleep, with her hair done. There's a parcel for you, tied up with kitchen string. It's the tin off the window sill, with the plant still in it, and the recipe on the back. She has written on the paper, "Somebody's got to have it, and it can't be family."\n\n[waits:yes? {giver.first} and {taker.first} were nice to each other for a whole year, because she'd told them to be, and it's stopped hurting them. They'd still like to know what else goes in the {dish}.|{giver.first} and {taker.first} have had dinner together every Sunday for a year. Each of them still thinks that the other one gave in, and has never said so.] They've both seen the parcel, and they want to know what's in it.`,
      ],
      answers: {
        sugar: { say: `Tell them that it's sugar, and not where it came from.`, hint: `They'd have it at last. They mightn't have so much to meet about.`, does: [new Bond('giver', 'v2_sauce_told', 12), new Bond('taker', 'v2_sauce_told', 12), new Bond('nan', 'v2_sauce_spoon', 8), new Name('honour', 3)], ends: `"Sugar," says {giver.first}. "A spoonful," you say. "At the end." They go down to the kitchen without another word, the two of them, and you can hear the drawer. You've still got the tin. You've put it where you can see the label and nobody else can.` },
        lie: { say: `Tell each of them something different.`, hint: `They'd find out in the end. They'd have to talk to each other to do it.`, does: [new Name('cunning', 4), new Esteem('giver', 'v2_sauce_cinnamon', 8), new Esteem('taker', 'v2_sauce_cinnamon', 8)], ends: `You tell {giver.first} that it's cinnamon, and you tell {taker.first} that it's the water from the beans. You say that you oughtn't to be telling them. By the winter there are two quite different kinds of {dish} in this city, and people will cross a bridge for either of them.` },
        keep: { say: `Say that it's only a plant.`, hint: `It'd be safe with you. They'd go on wondering, and they'd go on having dinner.`, does: [new Bond('nan', 'v2_sauce_kept', 14), new Learns('you', 'discretion', 0.4), new Slight('giver', 'v2_sauce_plant', 3)], ends: `"What does she want to give {you.him} a plant for?" says {giver.first}. "It isn't even a nice one," says {taker.first}. They look at it, and at you. You've got to water it, now, on top of everything else. There's a place laid for you on Sundays.` },
      },
    },
  },
  memories: {
    v2_sauce_friends: '{who} fell out with {you} in {yr} over a recipe, and it was made up over the same one.',
    v2_sauce_talking: '{who} talked to {you} for a whole night in {yr}, from the other end of a rope.',
    v2_sauce_hers: '{who} said in {yr}, in front of everybody, that {your} cooking was the better of the two.',
    v2_sauce_not_hers: '{who} was asked to choose between two plates in {yr}, and chose the other one.',
    v2_sauce_same: '{who} was asked to dinner in {yr}, and said that neither of them was any good.',
    v2_sauce_spoon: '{who} stood next to {you} with a spoon in {yr}, and has never said a word about it.',
    v2_sauce_found: '{who} came in for the salt in {yr}, and read the back of {your} tin.',
    v2_sauce_tin: '{who} put {your} tin on the table in {yr}, with its back to everybody.',
    v2_sauce_ally: '{who} told {you} in {yr} to make them wait for it.',
    v2_sauce_rope: '{who} took a rope away from {you} in {yr}, on a roof.',
    v2_sauce_held: '{who} had {you} on the end of a rope in {yr}, and brought {you} up again.',
    v2_sauce_carried_him: '{who} carried {you} nine streets in {yr}, and wouldn\'t let anybody take a turn.',
    v2_sauce_asked: '{who} asked {you} in {yr} to stand up in front of the family and say something.',
    v2_sauce_ward: '{who} sat on the other side of a hospital bed from {you} in {yr}.',
    v2_sauce_let_go: '{who} took the rope from {you} in {yr}, and somebody fell.',
    v2_sauce_please: '{who} said please to {you} in {yr}, or it may have been sorry.',
    v2_sauce_messages: '{who} lay on the edge of a roof in {yr}, saying please to one of us for the other.',
    v2_sauce_roof: '{who} wouldn\'t say a word to {you} on a roof in {yr}, and it cost everybody the night.',
    v2_sauce_carrot: '{who} stopped outside {your} window at midnight in {yr}, on a rope, and took advice.',
    v2_sauce_bell: '{who} came to {your} door at midnight in {yr}, about a man, and stayed for two cups.',
    v2_sauce_carried: '{who} called it a night in {yr}, and got everybody home.',
    v2_sauce_told: '{who} told {you} in {yr} what the last thing was.',
    v2_sauce_cinnamon: '{who} told {you} a secret in {yr}, about a recipe.',
    v2_sauce_kept: '{who} was given a plant in {yr}, and has never told anybody what it was in.',
    v2_sauce_plant: '{who} was given something by the old woman in {yr}, and says that it\'s only a plant.',
  },
  after: (s, ending) => {
    const is = (q: string) => s.holds(said(q));
    return is('year:sugar') ? '{you} settled a quarrel once with a spoonful of sugar, and never said where it had come from.' : is('year') ? 'There were two women who had dinner together every Sunday for years, over something that {you} knew.' : is('tin:tell') ? '{you} once ended a quarrel by putting a tin on a table.' : is('table:same') ? '{you} was asked to dinner by two women who weren\'t speaking, and they threw {you.him} out together.'
      : is('quiet:haul') ? 'There was a good job called off once, on a roof, because of what somebody had said to {you} about a recipe.' : is('quiet') && ending === 'carry' ? '{you} lay on the edge of a roof once and said please for somebody.' : undefined;
  },
});
