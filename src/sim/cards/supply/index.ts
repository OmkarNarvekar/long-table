// What goes wrong between one place and the next, and now and then what goes right.
import { NAMED_CARDS } from './named';
import { EVENT, Offer, Plea } from '../formula';
import { Bond, Dread, Esteem, Gain, Heat, Name, Owes, Slight } from '../results';
import { askedFor, scenes } from '../scene';
import { all, Cut, Dropped, Goes, has, long, Mood, Near, nobody, OfTheirs, Receives, Sends, sends, Sore, Takes, TakesIt, Wears, What, Would } from './kit';

const scene = scenes({ stamp: 'THE LINE', art: 'truck', needs: ['a supply line'] });

const short = scene('supply_short', {
  mood: 'tense', size: 0.4, every: 40, weight: 2.4, formula: EVENT,
  cast: { from: new Sends(all(sends('goods'), has)), to: new Receives(), who: new Takes(), what: new What(), some: askedFor(140) },
  title: 'It was all there when it left',
  words: `It was all there when it left {from}. It wasn't all there when it got to {to}. It has been the same amount short for four weeks, to the ounce, so it isn't the road. The road isn't that tidy. {who.full} takes it across, and {who.he} has a new hat.`,
  answers: {
    hat: {
      say: `"That's a nice hat. What did it cost me?"`, hint: `It goes by how much people fear you. {who} will put it back, or {who.he} will be hurt that you asked.`,
      goes: [
        { odds: (s) => 0.4 + s.you.rep.menace * 0.006, does: [new Gain('some'), new Dread('who', 'threatened', 5), new Wears(2)], ends: `{who} looked at the hat as if somebody else had put it there. There was {some} in an envelope under your door in the morning, and everything has weighed what it should since. {who.He} goes bareheaded, in all weathers.` },
        { does: [new Slight('who', 'turned_away', 6), new Mood(-0.08, 90, 'There are bad feelings on the road')], ends: `{who} said that it was {who.his} father's hat. {who.He} said it very quietly. It's still short, and now it's late as well, and you can't ask about it twice.` },
      ],
    },
    wage: {
      say: `Say nothing, and put {who.his} money up.`, cost: 'some', hint: `{some}. A thief who has been promoted sometimes stops.`,
      does: [new Bond('who', 'was_there', 8), new Wears(3)],
      ends: `{who} counted it, and then {who.he} counted it again, and then {who.he} went red to the ears. Nothing has been short since. Once there was one too many, and {who.he} brought it back.`,
    },
    other: {
      say: `Give it to somebody else to carry.`, hint: `Nobody carries it until you name somebody.`,
      does: [new Dropped(), new Slight('who', 'turned_away', 4)],
      ends: `{who} handed over the keys, and a map that {who.he} had drawn {who.self}, with the potholes on it. It's a very good map. There's a cross on it beside a pawnshop.`,
    },
  },
  auto: 'wage',
});

const swallowed = scene('supply_swallowed', {
  mood: 'light', size: 0.35, every: 44, weight: 2.4, formula: EVENT, art: 'street',
  cast: { from: new Sends(all(sends('word'), has)), to: new Receives(), who: new Takes(), cost: askedFor(80) },
  title: '{who} has eaten it',
  words: `A policeman stopped {who.full} between {from} and {to} on Tuesday, to ask the time. {who} had the week's paper in {who.his} hand, with everything on it, in ink. {who.He} ate it. It was two pages. The policeman watched {who.him} do it, and then he said thank you, and that it must be later than he'd thought. {who} is lying down. Nobody at {to} knows what this week was supposed to be.`,
  answers: {
    rice: {
      say: `Have it written on something softer.`, cost: 'cost', hint: `{cost}, for a stationer who doesn't ask. It would be easier next time.`,
      does: [new Esteem('who', 'listened', 5), new Mood(0.08, 180, 'It is all on rice paper now')],
      ends: `It's rice paper now. {who} has tried a corner of it, and says that it tastes of nothing at all. {who.He} has asked if there's one with salt.`,
    },
    head: {
      say: `"From now on you carry it in your head."`, hint: `It goes by {who.his} cunning. {who} can do it, or {who.he} can nearly do it.`,
      goes: [
        { odds: (s) => 0.25 + (s.p('who')?.skills.cunning ?? 8) * 0.04, does: [new Wears(4), new Bond('who', 'was_there', 4)], ends: `{who} walks over with {who.his} lips moving. It has been right every week. {who.He} can still do the first one, all of it, and does, at weddings.` },
        { does: [new Mood(-0.1, 60, 'Somebody remembered it wrong')], ends: `It was nearly right. A florist who had nothing to do with anything was visited twice, and paid both times.` },
      ],
    },
    doctor: {
      say: `Send a doctor round, and a cake.`, hint: `Free, nearly. This week is lost.`,
      does: [new Bond('who', 'was_there', 8), new Wears(-2)],
      ends: `The doctor said that it would come out all right in the end. {who} had two slices. {who.He} has told everybody that {who.he} would do the same again, and that next time {who.he}'d want it on one side of the paper.`,
    },
  },
  auto: 'doctor',
});

const wrongway = scene('supply_wrongway', {
  mood: 'plain', size: 0.35, every: 44, weight: 2.2, formula: EVENT, art: 'street',
  cast: { from: new Sends(all(sends('people'), has)), to: new Receives(), who: new Takes(), what: new What(), some: askedFor(110) },
  title: 'It takes nine minutes to walk',
  words: `It takes nine minutes to walk from {from} to {to}. With {who.full} it takes an hour and a quarter, because there's a bar on the way, and the bar gives {who.him} a dollar a head to stop there. By the time that {who.he} gets them to {to} they've spent it, or they've gone home, or they're singing. {who} thinks that you know. {who.He} thinks that everybody does it.`,
  answers: {
    half: {
      say: `Go and see the bar, and take the dollar yourself.`, hint: `{some} a year's worth, today. They'll still arrive singing.`,
      does: [new Gain('some'), new Mood(-0.05, 120, 'They stop for a drink on the way'), new Name('cunning', 2)],
      ends: `The bar paid you {some} and thanked you for coming in. {who} still gets a free sandwich. They arrive at {to} singing, but in key, because they've had the practice.`,
    },
    walk: {
      say: `Walk it with {who.him} once, and time it.`, hint: `Costs nothing but the evening. {who.He} will understand.`,
      does: [new Wears(3), new Esteem('who', 'listened', 4)],
      ends: `You didn't say a word the whole way. It took nine minutes. {who} opened the door of {to} for you, and looked at the clock over the bar, and said that it must be fast. It takes nine minutes every night now.`,
    },
    off: {
      say: `"You walk home. Somebody else can walk them."`, hint: `Nobody takes them over until you name somebody.`,
      does: [new Dropped(), new Slight('who', 'turned_away', 5)],
      ends: `{who} went. {who.He} stopped at the bar on the way, and it took {who.him} an hour and a quarter.`,
    },
  },
  auto: 'walk',
});

const toll = scene('supply_toll', {
  mood: 'tense', size: 0.5, every: 36, weight: 2.2, formula: EVENT, art: 'alley',
  cast: { from: new Sends(), to: new Receives(), them: new Near(), man: new OfTheirs(), cost: askedFor(260), some: askedFor(260) },
  title: 'A chair in the road',
  words: `Between {from} and {to} there's a corner that belongs to {them}, if you ask {them}. There's a kitchen chair in the road there this morning, and {man.name} is sitting on it. {man.He} has nothing against you. {man.He} has counted what goes by, that's all, and {man.he} thinks that {cost} would be fair, for the wear on the road. {man.He} has brought a cushion.`,
  answers: {
    pay: {
      say: `Pay for the wear on the road.`, cost: 'cost', hint: `{cost}. Nothing is stopped, and {them} will think a little better of you.`,
      does: [new Sore(-6), new Esteem('man', 'did_business', 6)],
      ends: `{man} moved the chair {man.self}, and waved the first one through, like a policeman. {man.He} has started saying good morning.`,
    },
    round: {
      say: `Go round by another street.`, hint: `Free. It's longer, and it'll be late for a few months.`,
      does: [new Mood(-0.1, 120, 'It goes the long way round')],
      ends: `It goes round by the gasworks now. {man} sat there until Thursday. The chair is still in the road, and people have begun to put things on it.`,
    },
    chair: {
      say: `Buy {man.him} breakfast, and ask whose road it is.`, hint: `It goes by your presence. {them} won't like being laughed at.`,
      goes: [
        { odds: (s) => 0.25 + s.you.skills.presence * 0.035, does: [new Wears(2), new Name('honour', 2), new Esteem('man', 'did_business', 5)], ends: `{man} had eggs. {man.He} talked about {man.his} knees. At the end of it {man.he} agreed that a road was a thing that belonged to everybody, really, and {man.he} carried the chair home on {man.his} head.` },
        { does: [new Sore(8), new Mood(-0.12, 90, 'There is a chair in the road')], ends: `{man} had eggs, and steak, and said that it was {them}'s road. There are three chairs in it now.` },
      ],
    },
  },
  auto: 'round',
});

const buyer = scene('supply_buyer', {
  mood: 'plain', size: 0.4, every: 60, weight: 2, formula: new Offer('man', 6), art: 'table',
  cast: { from: new Sends((w, at) => long(w, at) && (at.l.way ?? 'keep') === 'keep'), to: new Receives(), them: new Near(), man: new OfTheirs() },
  title: '{them} would like some too',
  words: `{man.full} is with {them}, and {man.he} has asked for ten minutes and taken five. They've seen what goes from {from} to {to}, and where it goes after that. They haven't come to complain. They'd like some. "You've got a pipe there," {man} says. "All I'm asking for is a tap." {man.He} would pay on the day, and {man.he} says that it's hard to be angry with whoever you buy from.`,
  answers: {
    yes: {
      is: 'take', say: `"You can have a tap."`, hint: `You sell to the others as well: a quarter more from the whole line, and half as much heat again. You can stop it on the Corner.`,
      does: [new Goes('sell'), new Sore(-10)],
      ends: `{man} shook your hand twice, once for {them} and once for {man.self}. By the end of the week there were two more people asking, and one of them had brought a bucket.`,
    },
    no: {
      is: 'refuse', say: `"It's only a pipe because it doesn't leak."`, hint: `Nothing changes. {man} won't take it badly.`,
      does: [new Name('cunning', 2)],
      ends: `{man} thought about it, and said that this was probably right. {man.He} finished {man.his} coffee, and looked under the cup, from habit.`,
    },
    laugh: {
      is: 'insult', say: `"Tell them I'll be selling it across the road from them, cheaper."`, hint: `You undercut them: less for you, and less for them, and they'll know whose doing it is.`,
      does: [new Goes('under'), new Sore(8)],
      ends: `{man} buttoned {man.his} coat, right up to the neck, though it wasn't cold. {them} have put their prices down by a nickel. You've put yours down by a dime.`,
    },
  },
  auto: 'no',
});

const glut = scene('supply_glut', {
  mood: 'light', size: 0.3, every: 44, weight: 2.1, formula: EVENT, art: 'door',
  cast: { from: new Sends(sends('goods')), to: new Receives(), what: new What(), some: askedFor(170) },
  title: 'Up to the ceiling',
  words: `{from} has had a very good month, and it has all gone to {to}. It's up to the ceiling. It's on the stairs. They've put a cloth over some of it and are using it as a table. The people at {to} would like to say that they're grateful, and they'd like it to stop, and they'd like to know if you've had a look at the fire escape.`,
  answers: {
    street: {
      say: `Sell it off the back step, at any price.`, hint: `About {some}. The street will be pleased, and so will anybody who's counting.`,
      does: [new Gain('some'), new Heat(5)],
      ends: `It was gone by four. You made {some}. A nun had three. For a week afterwards everybody in the neighbourhood was very cheerful, and nobody could tell the police why.`,
    },
    store: {
      say: `Rent the cellar next door, and keep it for a bad month.`, cost: 'some', hint: `{some}. The line does better for half a year.`,
      does: [new Mood(0.12, 180, 'There is a cellar full of it')],
      ends: `It took all night to move it. There's a lamp down there, and a man with a list. When {from} has a thin week now, nobody at {to} knows it.`,
    },
    slow: {
      say: `Tell {from} to go slower.`, hint: `Free. They'll be slow to start again as well.`,
      does: [new Wears(-3)],
      ends: `{from} went slower. They liked it. It took a month to get them out of their chairs.`,
    },
  },
  auto: 'street',
});

const eager = scene('supply_eager', {
  mood: 'warm', size: 0.35, every: 30, weight: 2.4, formula: new Plea('who', undefined, 7), art: 'door',
  cast: { from: new Sends(nobody), to: new Receives(), who: new Would(), what: new What() },
  title: '{who} has walked it nine times',
  words: `Nobody in particular takes it from {from} to {to}. It gets there, the way that a letter does. {who.full} is {who.age}, and has walked it nine times by {who.self}, at different hours, with nothing in {who.his} hands, to see what it would be like. {who.He} knows which dog barks. {who.He} would like it to be {who.his} job, please, and {who.he} has brought a list of reasons, and the dog is on it.`,
  answers: {
    yes: {
      is: 'help', say: `"Then it's yours. What's the dog called?"`, hint: `{who} takes it across from now on, for 2% of what {to} takes.`,
      does: [new TakesIt(), new Owes('who', 'favour', 4)],
      ends: `It's called Duke. {who} goes over with it every day now, and has never been stopped, and has never been late. {who.He} buys the bone out of {who.his} own money.`,
    },
    half: {
      is: 'half', say: `"Walk behind it for a month. Then we'll see."`, hint: `Free. Nobody carries it yet, but it will be better worn in.`,
      does: [new Wears(2)],
      ends: `{who} walked behind it for a month, so well that somebody at {to} asked if it was being followed.`,
    },
    no: {
      is: 'refuse', say: `"It gets there. Leave it alone."`, hint: `Free.`,
      ends: `{who} folded up the list. {who.He} still walks it on Sundays, for the dog.`,
    },
  },
  auto: 'half',
});

const wedding = scene('supply_match', {
  mood: 'warm', size: 0.3, every: 72, weight: 1.6, formula: EVENT, art: 'church',
  cast: { from: new Sends((_w, { l, i }) => l.j[i].run >= 6), to: new Receives(), cost: askedFor(120) },
  title: 'Two people who have never met',
  words: `Somebody at {from} has been putting notes in with what goes to {to}. They started as numbers. Then it was the numbers and the weather. Last week it was four lines about a river, and what came back from {to} was a pressed flower and the numbers. Neither of them has signed anything. Everything has been arriving a day early for a month. The others want to know whether to stop it, or to have a sweepstake.`,
  answers: {
    let: {
      say: `Let it go on, and tell nobody.`, hint: `The line does better while it lasts.`,
      does: [new Mood(0.1, 240, 'Two people are writing to each other')],
      ends: `It's still going on. It's up to two pages. Whoever takes it across has begun to walk faster on Fridays, and swears to have read nothing, and thinks that the river was a bit much.`,
    },
    meet: {
      say: `Have them both sent the same way at the same time.`, cost: 'cost', hint: `{cost}, for a table with a cloth on it. It could go either way.`,
      goes: [
        { odds: 0.6, does: [new Wears(8), new Name('honour', 2)], ends: `They sat for an hour and said nothing at all, and then they both said it. {from} and {to} have been one family since, and send each other soup.` },
        { does: [new Mood(-0.06, 60, 'Nobody writes to anybody')], ends: `He'd thought that she'd be taller. She'd thought that he'd be somebody else at {from}, the one with the hands. It's only the numbers now. There's a very cold feeling about the sevens.` },
      ],
    },
    stop: {
      say: `"Numbers. Only the numbers."`, hint: `Nothing is written down that needn't be. It will be less worn in.`,
      does: [new Wears(-3), new Name('cunning', 2)],
      ends: `It's only the numbers now. They're beautifully written.`,
    },
  },
  auto: 'let',
});

const followed = scene('supply_followed', {
  mood: 'dark', size: 0.5, every: 48, weight: 1.9, formula: EVENT, art: 'car',
  cast: { from: new Sends(long), to: new Receives(), cost: askedFor(320) },
  title: 'The same grey car',
  words: `There's a grey car that stands outside {from} until something leaves, and then it stands outside {to} until something leaves there. It has done it three days running. There are two men in it, and one of them is drawing. A boy went by with a hoop and had a look. It isn't a good drawing, he says, but there's an arrow in it.`,
  answers: {
    cut: {
      say: `Cut it there, today.`, hint: `The two places are taken apart. The arrow will point at nothing.`,
      does: [new Cut()],
      ends: `Nothing left {from} on Thursday, and nothing came to {to}. The grey car stood there until dark. The one with the pencil rubbed something out.`,
    },
    pay: {
      say: `Find out whose drawing it is, and buy it.`, cost: 'cost', hint: `{cost}. It'll be the only copy, they'll say.`,
      does: [new Heat(-4)],
      ends: `You have it at home. They'd given {from} a chimney that it hasn't got. The car stands outside a bakery now, and the baker is beside himself.`,
    },
    send: {
      say: `Send them on a tour.`, hint: `It goes by how cunning you are. If they see through it, they'll draw faster.`,
      goes: [
        { odds: (s) => 0.25 + s.you.skills.cunning * 0.035, does: [new Name('cunning', 4), new Wears(2)], ends: `A van left {from} with the doors tied, driving like a guilty man, and they followed it for eleven hours. It was full of hymn books. It delivered them.` },
        { does: [new Heat(12), new Mood(-0.1, 90, 'Two men in a grey car are drawing it')], ends: `The van full of hymn books went north. The grey car didn't move. The one with the pencil waved to it.` },
      ],
    },
  },
  auto: 'cut',
});

export const SUPPLY_CARDS = [short, swallowed, wrongway, toll, buyer, glut, eager, wedding, followed, ...NAMED_CARDS];
