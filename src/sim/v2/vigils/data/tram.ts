// The last tram home. He gets on after midnight, looks along forty empty seats, sits down opposite, and has your name on an envelope. Somebody
// has paid him to find you, or somebody who can't come himself has sent him to you, and it's really one or the other: `truth` is settled by
// who in this city hates the player, and who of his is inside or dead. Everything that can be seen of the man is true either way, if it's
// looked at quickly. He doesn't know a face that he has only got on a photograph, and `sure` is how near he is to it.
import '../../../cards/family/card';
import { Bond, Esteem, Health, Heat, Name, Owes, Wound } from '../../../cards/results';
import { atOdds, Close, RING } from '../../../directors/close';
import { Later, PersonPart, ReasonPart, SumPart } from '../../../directors/parts';
import { jail } from '../../../prison';
import { closeKin, feel, hatred, remember } from '../../../world';
import { era, free, isInside, me, yearOf, type World } from '../../kit';
import { arrival, by, DeadPart } from '../../scenes/cast';
import { Dies } from '../../scenes/results';
import { unlike } from './woods';
import { Ends, Keeps, Logs, Moves, Passes, Tally, To, Vigil, type Play } from '../kit';

/** The way home: six neighbourhoods, and his own at the end of it. */
const way = (w: World) => { const h = w.hoods[me(w).hood], far = (q: typeof h) => Math.hypot(q.x - h.x, q.y - h.y); return [...w.hoods.filter((q) => q.id !== h.id).sort((a, b) => far(a) - far(b)).slice(0, 6).reverse().map((q) => q.name), h.name]; };
/** He looks. He sees half as much of somebody with the sports page up. */
const looks = (n: number) => new Moves('sure', (s) => (s.x.up === 'yes' ? n / 2 : n));
const gun = 'truth:gun', knows = (s: Play) => s.x.truth === 'gun';

export const TRAM = new Vigil('tram', {
  name: 'The last tram', about: 'The only other passenger has your name on an envelope, and doesn\'t know your face yet.',
  cast: {
    enemy: new PersonPart({ optional: true, life: true, age: [22, 90], also: (p, { w }) => p.houseId !== me(w).houseId && hatred(w, p.id, me(w).id) > 14, better: (p, { w }) => hatred(w, p.id, me(w).id) }),
    inside: new PersonPart({ optional: true, anywhere: true, age: [20, 80], also: (p, { w }) => isInside(w, p) && (feel(w, p.id, me(w).id).affection > 8 || closeKin(w, me(w)).includes(p)) }),
    lost: new DeadPart((p, { w }) => p.died! < w.day - 20 && p.died! > w.day - 4000 && p.cause !== 'murder' && w.day - p.born > 20 * 365 && (feel(w, me(w).id, p.id).affection > 12 || closeKin(w, me(w)).includes(p)), { optional: true }),
    truth: new ReasonPart({ gun: (_c, so) => (so.enemy === undefined ? 0 : 3), letter: (_c, so) => (so.inside === undefined && so.lost === undefined ? 0 : 2) }),
    conductor: new PersonPart({ optional: true, sex: 'm', life: false, age: [34, 66], roles: ['dockworker', 'clerk', 'idle', 'shopkeeper'], also: (p, { w }) => p.houseId !== me(w).houseId }),
    friend: new Close([RING.friends, RING.men, RING.siblings, RING.cousins, RING.mates], { optional: true, age: [18, 80], never: [atOdds] }),
    fee: new SumPart(({ w }) => era(w, 200)), fare: new SumPart(({ w }) => era(w, 5)),
  },
  later: { him: new Later(), sender: new Later() },
  title: `The last tram`, where: `{now}, and it's raining`,
  clock: (s) => way(s.w), clockTip: 'The stops between here and your own door. Nearly everything that you do takes you one stop further.',
  gauges: { sure: { label: 'How sure he is', tip: 'He has a photograph of you, and it\'s an old one. This is how near he is to working it out. Anybody who says your name aloud will settle it.', start: 12, words: [[24, 'he hasn\'t looked'], [49, 'he\'s looked twice'], [74, 'he\'s nearly got it'], [99, 'any moment now'], [100, 'he knows']], red: ['above', 64] } },
  things: {
    paper: { label: 'The evening paper', tip: 'With this up he can\'t learn much of your face, and you can\'t see much of him.' },
    smokes: { label: 'Two cigarettes', tip: 'A man has to use one of his hands to take one.' },
    gun: { label: 'Your own gun', tip: 'It\'s under your arm, where it always is. There\'s no such thing as a quiet one on a tram.' },
  },
  sets: (s) => {
    const from = knows(s) ? s.p('enemy') : s.p('inside') ?? s.p('lost'), { w } = s;
    s.x.sender = from!.id; s.x.him ??= unlike(s.c, arrival(s.c, { role: 'idle', heritage: from!.heritage, ages: [19, 27], sex: 'm' }), s.x);
    s.x.conductor ??= unlike(s.c, arrival(s.c, { role: 'clerk', ages: [44, 60], sex: 'm' }), s.x);
    s.gets('paper'); s.gets('smokes'); if (s.holds('in the life') && yearOf(w.day) < 1990) s.gets('gun');
    s.comes(s.n('him'));
  },
  first: 'start', hub: (s) => (s.left ? 'ride' : 'last'),
  beats: {
    start: {
      words: `Twenty past twelve. It's you, {conductor.name} with the fare box, and forty empty seats. At {now} a man gets on in a wet hat, looks along all forty of them, and sits down opposite you.\n\nHe has an envelope with some writing on the back, and he holds it out so that you can read it in the light. It says {you.name}, and under that it says {you.hood}.`,
      says: { who: 'him', t: `Am I on the right tram for this fella?` }, who: 'him', mood: 'calm',
      answers: {
        who: { say: `"Who wants him?"`, hint: `He might tell you. He'd look at you while he did it.`, does: [looks(10), new Passes()], ends: [[gun, `"An old friend," he says. He has to look for the word "friend", and then he smiles at having found it.`], `"An old friend," he says, and then he looks at the floor, in case there's any more to say about that.`] },
        dead: { say: `"Him? He died at Easter."`, hint: `Never mind if he believes it. You'd see what his face does.`, why: 'How good a liar you are, which is mostly cunning.', goes: [
          { odds: by('cunning', 0.3), does: [new Passes(), new To('dead')] },
          { does: [new Moves('sure', 30), new Passes()], ends: `"I was told he'd say that," says the man, slowly, and he has another look at the envelope. Then he has one at you.` },
        ] },
        never: { say: `"Never heard of him."`, hint: `{conductor.first} has. {conductor.first} says good night to you by name.`, does: [looks(4), new Passes()], ends: `"Everybody says that," he says. "I've asked nine people."` },
      },
    },
    ride: {
      words: [
        [(s) => s.x.up === 'yes', `{now}. You're holding up the sports page. Under it there's a pair of shoes, pointing at you.`],
        [(s) => s.x.up !== 'yes' && (s as Play).g('sure') >= 65, `{now}. He has stopped looking out of the window. He's looking at your hands, and then at your chin, and then at your hands.`],
        [(s) => s.x.up !== 'yes' && (s as Play).g('sure') < 65, `{now}. The doors open on the rain and shut again. He has read everything that there is on the walls. Now he's only got you.`],
        [(s) => s.x.up !== 'yes' && (s as Play).g('sure') < 65, `{now}. Nobody gets on. The lamps go across his face one at a time. He turns the envelope over, and turns it back.`],
      ],
      who: (s) => (s.x.up === 'yes' ? undefined : s.p('him')?.id), mood: (s) => (s.g('sure') >= 65 ? 'wary' : 'calm'),
      answers: (s) => ({
        ...(s.x.up === 'yes' ? { down: { say: `Put the paper down.`, hint: `You can't watch him through the racing results.`, does: [new Keeps('up', 'no')] } } : {
          coat: { say: `Look at his coat.`, hint: `It's hanging badly on one side.`, once: true, spot: 'coat', noise: 'heart', does: [looks(6), new Passes(), (q) => (q as Play).note(knows(q as Play) ? `There's something heavy in his right-hand pocket, and his right hand is in there with it. He paid his fare with the left.` : `There's something heavy in his right-hand pocket. Now and then he pats it, to see that it's still there.`)] },
          photo: { say: `"What does he look like, this fella?"`, hint: `He'll have something to go by. You'd be sitting opposite it.`, once: true, spot: 'envelope', does: [looks(28), new Passes(), new Keeps('photo', 'yes'), (q) => (q as Play).note(knows(q as Play) ? `It's you, at a wedding, some years ago. Whoever had an arm round you has been cut off with scissors, but the hand's still there, and you know the ring. It's {one.name}'s.` : `It's you and {one.name}, some years ago, squinting at the sun. It has been folded in four, and carried in a shoe.`, q.p('sender')?.id)], ends: `He holds it up beside your head to get the light on it. That's not a good place for it.` },
          smoke: { say: `Offer him a cigarette.`, hint: `He'd have to take it with something.`, needs: 'smokes', spot: 'hands', noise: 'match', does: [looks(-14), new Passes(), (q) => { (q as Play).uses('smokes'); (q as Play).note(knows(q as Play) ? `He took the cigarette with his left hand, and let you light it, sooner than bring out the other one.` : `He took it with both hands, and smoked it down to his fingers, inside his fist, the way that they do in the yard.`); }], ends: `It goes better after that, with something to look at that isn't you.` },
          up: { say: `Put the paper up.`, hint: `He can't learn a face off the racing results. You'd only see his shoes.`, needs: 'paper', does: [new Keeps('up', 'yes'), new Moves('sure', -8), new Passes()] },
        }),
        shoes: { say: `Look at his shoes.`, hint: `A man will think of everything, and then forget his feet.`, once: true, spot: 'shoes', does: [looks(3), new Passes(), (q) => (q as Play).note(knows(q as Play) ? `His shoes are new. They've got rubber soles, and there's still a price on one of them.` : `His shoes are black, and stiff, and a size too big. It's the pair that the State gives you on the day that it lets you go.`)] },
        off: { say: `"This is {you.hood}. Watch how you go."`, hint: `It's {now}. He'd get off in the rain, in the wrong place, and thank you for it.`, once: true, why: 'Your cunning. It\'s harder the longer he has been looking at you, and it helps if {conductor} is fond of you.', goes: [
          { odds: (q) => Math.max(0.08, by('cunning', 0.22)(q) - (q as Play).g('sure') * 0.003 + (q.p('conductor') && feel(q.w, q.n('conductor'), q.you.id).affection > 10 ? 0.15 : 0)), does: [new Ends('off')] },
          { does: [looks(24), new Passes()], ends: `He gets up, and looks out at the sign, and sits down again. "It says something else," he says. He can read. He's beginning to look pleased with himself.` },
        ] },
        own: { say: `"You've found him."`, hint: `You'd be the one who chose when.`, does: [new Keeps('own', 'yes'), new Moves('sure', 100), new To('known')] },
        wait: { say: `Look out of the window.`, hint: `One more stop.`, spot: 'window', does: [looks(9), new Passes()] },
      }),
    },
    fares: {
      at: [1, 3], words: `{conductor.first} comes down the car for the fares, hand over hand along the straps. {conductor.He} has said "Good night, {you.last}" to you on this tram for years, and {conductor.he} has just breathed in.`,
      who: 'conductor', mood: 'easy', noise: 'bell',
      answers: {
        eye: { say: `Catch {conductor.his} eye.`, hint: `{conductor.He} has brought three children up on what people don't say.`, why: 'Your presence, and whether {conductor} likes you.', goes: [
          { odds: (s) => Math.min(0.92, by('presence', 0.3)(s) + (feel(s.w, s.n('conductor'), s.you.id).affection > 5 ? 0.2 : 0)), does: [new Esteem('conductor', 'v2_tram_eye', 6), new Passes(), new Logs(`{conductor.first} said nothing, at {now}.`)], ends: `{conductor.He} breathes out again. "Fares," {conductor.he} says, to the pair of you. {conductor.He} gives you the wrong change, which {conductor.he} has never done before, and goes back up the car as fast as a man can who isn't hurrying.` },
          { does: [new Moves('sure', 100)], ends: `"Good night, {you.last}," says {conductor.first}.` },
        ] },
        coin: { say: `Hold out {fare}, before {conductor.he} can say it.`, hint: `The fare's a nickel. Two people would look at the money.`, cost: 'fare', booked: 'a tram conductor, to say nothing', does: [looks(14), new Passes()], ends: `{conductor.first} looks at it, and shuts {conductor.his} mouth. "Fares," {conductor.he} says, a bit late. The man opposite is looking at it too. He has been wondering all night what sort of person lives in {you.hood}.` },
        cough: { say: `Have a coughing fit.`, hint: `It'd have to be a good one.`, why: 'Your cunning. Some people can cough and some can\'t.', goes: [
          { odds: by('cunning', 0.34), does: [looks(4), new Passes()], ends: `You go on until {conductor.first} has forgotten what {conductor.he} came for. The man opposite moves his knees out of the way.` },
          { does: [new Moves('sure', 100)], ends: `{conductor.first} waits politely until you've done. "Good night, {you.last}," {conductor.he} says. "You want to see somebody about that."` },
        ] },
      },
    },
    cake: {
      at: [3, 5], if: 'friend', weight: 2, words: `At {now} {friend.name} gets on, out of the rain, carrying a cake box by the string. {friend.He}'s your {friend.kin}. {friend.He} has seen you, and {friend.he} has got {friend.his} mouth open.`,
      who: 'friend', mood: 'warm', noise: 'ask',
      answers: {
        shake: { say: `Shake your head. Only a little.`, hint: `It depends how quick {friend.he} is.`, why: 'How sharp {friend} is. You\'d know better than anybody.', goes: [
          { odds: (s) => Math.min(0.9, 0.3 + (s.p('friend')?.skills.cunning ?? 5) * 0.04), does: [new Esteem('friend', 'v2_tram_head', 8), new Passes()], ends: `{friend.first} shuts it again. {friend.He} sits down by the door with the cake on {friend.his} knees, and studies it all the way to {next}.` },
          { does: [new Moves('sure', 100)], ends: `"What?" says {friend.first}. "What is it? {you.first}, what are you doing with your head?"` },
        ] },
        father: { say: `"Evening, Father."`, if: (s) => s.p('friend')?.sex === 'm', hint: `He'd have to work it out before he spoke.`, why: 'How sharp he is, and how much he likes a joke.', goes: [
          { odds: (s) => Math.min(0.92, 0.42 + (s.p('friend')?.skills.cunning ?? 5) * 0.035), does: [looks(-20), new Bond('friend', 'v2_tram_father', 10), new Passes()], ends: `{friend.first} thinks about it. "Bless you, my son," he says, and he makes a cross over the pair of you with the hand that hasn't got the cake in it. Then he goes and sits a long way off, with his shoulders shaking.` },
          { does: [new Moves('sure', 100)], ends: `"Father?" says {friend.first}. "{you.first}, have you been drinking?"` },
        ] },
        sister: { say: `"Evening, Sister."`, if: (s) => s.p('friend')?.sex === 'f', hint: `She'd have to work it out before she spoke. She isn't dressed for it.`, why: 'How sharp she is, and how much she likes a joke.', goes: [
          { odds: (s) => Math.min(0.92, 0.42 + (s.p('friend')?.skills.cunning ?? 5) * 0.035), does: [looks(-20), new Bond('friend', 'v2_tram_father', 10), new Passes()], ends: `{friend.first} thinks about it. "Say your prayers," she says to you, and "you too," to him, and goes and sits a long way off with her cake.` },
          { does: [new Moves('sure', 100)], ends: `"Whose sister?" says {friend.first}. "{you.first}, it's me."` },
        ] },
      },
    },
    dead: {
      words: [[gun, `He takes his hat off, and then he puts it on again. He does some arithmetic with his lips.`], `He takes his hat off. He looks at the envelope, on both sides, for the whole length of two streets.`],
      says: { who: 'him', t: `[truth:gun? So do I still get the other half?|Then who do I give it to?]` }, who: 'him', mood: (s) => (knows(s) ? 'uneasy' : 'grief'),
      answers: {
        half: { say: `"I'd ask for it tonight. Before they hear."`, if: gun, hint: `He'd go back to whoever sent him, and tell them that you're dead.`, does: [new Ends('dead')] },
        home: { say: `"Go home. It's late."`, if: '!truth:gun', hint: `He'd take it back to whoever gave it to him, and tell them that you're dead.`, does: [new Ends('dead')] },
        take: { say: `"I'll see that the family gets it."`, if: '!truth:gun', hint: `He'd have done what he promised. He'd never know how well.`, does: [new Ends('took')] },
        well: { say: `"That's what I tell people. Sit down."`, hint: `He'd know you then. You know something about him already.`, does: [new Keeps('own', 'yes'), new Moves('sure', 100), new To('known')] },
      },
    },
    known: {
      at: [0, 99], now: true, if: (s) => (s as Play).g('sure') >= 100, noise: 'heart',
      words: [[(s) => s.x.own === 'yes', `He looks at the envelope, and at you, and at the envelope. He says your name, to try it. Then he puts his hand inside his coat.`], `He says your name back to himself. It fits. He looks at the photograph, and at you, and then he puts his hand inside his coat.`],
      who: 'him', mood: 'wary',
      answers: {
        still: { say: `Put your hands on your knees, and look at him.`, hint: `A man who has done it before won't mind being looked at.`, blind: true, goes: [
          { when: '!truth:gun', does: [new To('given')] },
          { odds: by('nerve', 0.36), does: [new To('held')], ends: `It comes out as far as the hammer. You go on looking at him, and it doesn't come any further.` },
          { does: [new Ends('shot')] },
        ] },
        wrist: { say: `Get hold of his wrist.`, hint: `Quickly, and with both hands.`, blind: true, noise: 'shut', goes: [
          { when: '!truth:gun', does: [new Moves('sure', 0), new Keeps('rough', 'yes'), new To('given')], ends: `You've got his wrist, and he has gone the colour of the ceiling. What's in his hand is an envelope.` },
          { odds: by('nerve', 0.42), does: [new To('held')], ends: `You've got his wrist against the seat before he has it clear of the lining. He isn't strong. He says "sorry," out of habit.` },
          { does: [new Ends('shot')] },
        ] },
        cord: { say: `Pull the cord.`, if: (s) => (s as Play).left > 0, hint: `Everybody who isn't ready for it will be on the floor.`, blind: true, spot: 'cord', noise: 'slam', goes: [
          { when: '!truth:gun', does: [new Keeps('rough', 'yes'), new To('given')], ends: `The tram stops in its own length, and he goes past you on his back. A letter goes one way and something heavy goes the other. He's after the letter.` },
          { odds: 0.72, does: [new To('held')], ends: `The tram stops in its own length, and he goes past you on his back. The gun goes the whole length of the car by itself, and {conductor.first} puts a boot on it.` },
          { does: [new Ends('shot')] },
        ] },
        first: { say: `Shoot first, through the paper.`, needs: 'gun', hint: `You wouldn't have to be quick. You'd have to be right.`, hard: true, sure: 'Through the sports page?', noise: 'shot', does: [new Ends((s) => (knows(s) ? 'first' : 'wrong'))] },
      },
    },
    held: {
      words: `It's a small gun, and he holds it the way that people hold somebody else's baby. He's {him.age}. He got {fee/2} on Monday, which he has spent, and he gets {fee/2} on Friday, which he has promised to somebody.\n\n"{sender.name}," he says. You hadn't asked.`,
      who: 'him', mood: 'afraid',
      answers: {
        hire: { say: `Pay him what {sender} would have, twice over.`, hint: `He'd be yours. He isn't much good at this, but he's cheap, and he'd remember who didn't shoot him.`, cost: ['fee', 0.5], booked: 'a young man on a tram', does: [new Ends('hired')] },
        fare: { say: `Take the gun, and give him the fare home.`, hint: `You'd know, and {sender} wouldn't know that you did.`, cost: 'fare', booked: 'somebody\'s fare home', does: [new Ends('sent')] },
        river: { say: `Get off with him at {next}.`, if: (s) => (s as Play).left > 0, hint: `There's nobody about, and it's raining.`, hard: true, sure: 'He won\'t be getting back on. Say it?', does: [new Ends('first')] },
      },
    },
    given: {
      words: [
        ['inside', `It's {sender.first}'s writing, and it's no better than it was.\n\n"This is {him.first}. He had the bunk under mine for four years and never touched my things. He's got nobody out there. That's my watch he's got in his pocket, sell it if you have to, and find him something. I'd come myself. {sender.first}."`],
        `He was a porter in the hospital, and he sat with {sender.first} on the last night, because nobody else was there. {sender.first} gave him an address, and a watch, and made him say it back.\n\n"It took me a while to get the time off," he says.`,
      ],
      who: 'him', mood: (s) => (s.x.rough === 'yes' ? 'afraid' : 'respect'),
      answers: {
        soup: { say: `"Have you eaten?"`, hint: `You'd be taking him home with you. There's some of yesterday's soup.`, does: [new Ends('soup')] },
        monday: { say: `Give him {fare} and an address, for Monday.`, hint: `It's what was asked for. It isn't more than that.`, cost: 'fare', booked: 'a young man with a letter', does: [new Ends('monday')] },
        watch: { say: `Take the watch, and say good night.`, hint: `You've got what was sent to you.`, does: [new Ends('watch')] },
      },
    },
    last: {
      words: `{now}, and the end of the line. {conductor.first} is turning the seats over for the morning. You get down, and he gets down, and the tram goes back up the hill with nobody in it.`,
      says: { who: 'him', t: `Which one's his?` }, who: 'him', mood: (s) => (s.g('sure') >= 50 ? 'wary' : 'calm'),
      answers: {
        lamp: { say: `"The one with the blue lamp. Ask at the desk."`, hint: `It's the precinct.`, why: 'Your cunning, and how sure he is by now.', noise: 'shut', goes: [
          { odds: (s) => Math.max(0.12, by('cunning', 0.45)(s) - (s as Play).g('sure') * 0.003), does: [new Ends('lamp')] },
          { does: [new Moves('sure', 100)], ends: `He looks at the lamp, and then for the first time he laughs. "That's good," he says. "He said you were funny."` },
        ] },
        mine: { say: `"This one. Wipe your feet."`, hint: `It's a long way to have come, whichever it is.`, does: [new Keeps('own', 'yes'), new Moves('sure', 100), new To('known')] },
        yard: { say: `Send him to the far end of the street, and go in by the yard.`, hint: `He'd be there until it got light. He might come back.`, does: [new Ends('off')] },
      },
    },
  },
  ends: {
    soup: { word: 'Three bowls', good: true, home: 'Turn the light out', words: `He eats three bowls of it with his arm round the plate, and says that it was very nice every time. In the morning he has washed the floor. Nobody had asked him to.`,
      does: [new Bond('him', 'v2_tram_soup', 22), new Esteem('sender', 'v2_tram_found', 14), new Name('honour', 3), new Tally(`{him.name} thinks that you're the best person in New Harrow. He's new here.`), new Tally(`[inside? {sender.first} will hear that he got there.|You've got {sender.first}'s watch. It's four minutes slow.]`)] },
    monday: { word: 'Monday', good: true, words: `He reads the address twice, and folds it up, and puts it in his shoe. "Monday," he says. "I'll be early."`,
      does: [new Bond('him', 'v2_tram_monday', 12), new Esteem('sender', 'v2_tram_found', 10), new Tally(`{him.name} has got somewhere to be on Monday.`)] },
    watch: { word: 'A watch', words: `He'd have liked to say something else, but it was only the one sentence that he'd learned. You look back from the door. He's reading the timetable, and there's nothing on it until ten to five.`,
      does: [new Wound('him', 'v2_tram_door', 6), new Tally(`You've got {sender.first}'s watch. It's four minutes slow.`)] },
    took: { word: 'Delivered', good: true, words: `He puts it in your hand and closes your fingers over it. "Tell them I'm sorry," he says, "I'd have come sooner." Then he gets off at the next stop, with his hat still in his hand, and stands in the rain until you've gone.`,
      does: [new Esteem('sender', 'v2_tram_found', 8), new Tally(`It was from {sender.name}, and there's a watch with it. It's four minutes slow.`), new Tally(`There's a young man in this city who thinks that you're dead, and is sorry about it.`)] },
    hired: { word: 'Hired', good: true, words: `He counts it, and then he gives you the gun, by the wrong end. [photo:yes? He leaves you the photograph.|He leaves you a photograph. It's you at a wedding, and whoever had an arm round you has been cut off with scissors, all but the hand, and you know the ring.] He wants to know what time he should start.`,
      does: [new Owes('him', 'v2_tram_hired', 26), new Keeps('knows', 'yes'), new Name('cunning', 4), new Tally(`{him.name} works for you.`), new Tally(`It was {sender.name} who sent him, and {sender.first} is expecting to hear from him on Friday.`)] },
    sent: { word: 'The fare home', good: true, words: `He thanks you, which takes him some time, and gets down at the next stop on the wrong side. Then he comes round to the right side and thanks you again. [photo:yes? He leaves you the photograph.|He leaves you a photograph. It's you at a wedding, and whoever had an arm round you has been cut off with scissors, all but the hand, and you know the ring.]`,
      does: [new Owes('him', 'v2_tram_fare', 16), new Name('honour', 4), new Keeps('knows', 'yes'), new Tally(`You've got a gun with a price on it, and a name: {sender.name}.`)] },
    dead: { word: 'Dead at Easter', words: `He gets down in the rain, and goes over to the other side to wait for something going back. You're a long way from home and you've been dead since Easter. It feels much the same.`,
      does: [new Tally(`{sender.name} is going to be told that you're dead.`)] },
    off: { word: 'Wrong stop', words: [[(s) => (s as Play).seen('last:yard'), `The last that you see of him, he's under a lamp with the envelope up to his face, looking for the right door. He has all night, and so has whoever sent him.`], `The last that you see of him, he's under a lamp with the envelope up to his face, looking for a street that's three miles away. He has all night, and so has whoever sent him.`],
      does: [new Tally(`You never did find out what he wanted.`)] },
    lamp: { word: 'The blue lamp', good: true, words: `You watch him go up the steps, and take his hat off, and hold the door for a sergeant who's coming out. You can see him through the glass, asking for you by name.`,
      does: [new Heat(3), (s) => (s as Play).mark(knows(s as Play) ? `He walked into a police station at one in the morning with a gun in his pocket.` : `The police have a letter with your name on it, and they'd like to know who writes to you.`)] },
    first: { word: 'Him, or you', words: `He had eleven dollars, half of a return ticket, and your photograph. {conductor.first} has remembered that there was nobody on the last tram tonight, not even you.`,
      does: [new Dies('him', 'murder', 'you', { place: 'on the last tram', scene: 'defence' }), new Name('menace', 4), new Heat(6), new Tally(`{him.name} was {him.age}.`)] },
    wrong: { word: 'It was a letter', good: false, words: `It has gone through the letter as well. You can read most of it.\n\n"This is {him.first}," it says. "He's got nobody out there. Find him something." And under that it's signed {sender.first}.`,
      does: [new Dies('him', 'murder', 'you', { place: 'on the last tram' }), new Wound('sender', 'v2_tram_wrong', 40), new Name('menace', 3), new Name('honour', -10), new Heat(14), new Tally(`He came to bring you a letter from {sender.name}.`)] },
    shot: { word: 'Hit', good: false, words: `It isn't loud, with all the windows shut. He looks more surprised than you do. Then he's gone, by the back step[photo:yes? , leaving the photograph on the seat|], and {conductor.first} is holding a strap in one hand and your collar in the other, and shouting at the driver not to stop for anything.`,
      does: [new Health('you', -34), new Heat(4), new Keeps('knows', (s) => (s.x.photo === 'yes' ? 'yes' : 'no')), new Tally(`The doctor on {you.hood} got it out with the light held over you by {conductor.name}.`), (s) => { if (s.x.photo === 'yes') (s as Play).mark(`You know whose ring that was in the photograph.`); }] },
  },
  drawn: (s) => ({ up: s.x.up === 'yes', stop: s.clock[s.at], him: { id: s.n('him') }, friend: s.seen('cake') && s.v.beat !== 'cake' && s.g('sure') < 100 ? { id: s.n('friend') } : undefined }),
  sense: (s, open) => {
    const bad = s.v.notes.some((n) => /right hand is in there|rubber soles|left hand|cut off/.test(n.t)), take = (...ks: string[]) => ks.find((k) => open.includes(k)) ?? open[open.length - 1];
    if (s.v.beat === 'ride') return take('smoke', 'shoes', 'coat', 'wait');
    if (s.v.beat === 'known') return bad && s.left > 0 ? 'cord' : 'still';
    if (s.v.beat === 'last') return bad ? 'lamp' : 'mine';
    return take('who', 'eye', 'father', 'sister', 'fare', 'soup', 'half', 'take');
  },
  leave: 'Somebody sensible plays the rest of it: a look at his shoes and his coat, a cigarette, and then whichever is safest for what you\'ve seen.',
  arranges: (c) => {
    const { w, rng } = c, you = me(w), some = Object.values(w.people).filter((p) => free(w, p) && p.outfitId !== null && p.houseId !== you.houseId && w.day - p.born > 25 * 365), p = rng.pick(some.filter((q) => q.outfitId !== you.outfitId)), q = rng.pick(some.filter((k) => k !== p));
    if (rng.chance(0.55)) remember(w, p.id, you.id, { kind: 'humiliation', act: 'insulted', w: 32 }); else { remember(w, q.id, you.id, { kind: 'bond', act: 'friends', w: 30 }); jail(c, q, 4, 'a truck that wasn\'t his'); }
  },
  tune: 'rails', gives: ['him', 'sender', 'knows'],
  memories: {
    v2_tram_eye: '{who} looked at {you} on the last tram in {yr}, and {you} knew what not to say.',
    v2_tram_head: '{who} didn\'t know {you} on a tram in {yr}, on purpose. {you} had a cake.',
    v2_tram_father: '{who} called {you} Father on the last tram in {yr}, and {you} blessed the pair of them.',
    v2_tram_soup: '{who} gave {you} three bowls of soup at one in the morning, in {yr}, and never asked what {you} had been in for.',
    v2_tram_found: '{you} sent a boy to {who} in {yr}, with a watch. He got there.',
    v2_tram_monday: '{who} gave {you} an address in {yr}, for the Monday.',
    v2_tram_door: '{who} took the watch from {you} in {yr}, and said good night.',
    v2_tram_hired: '{you} got on a tram in {yr} to shoot {who}, and got off it with a job.',
    v2_tram_fare: '{you} got on a tram in {yr} to shoot {who}, and {who} paid {your} fare home.',
    v2_tram_wrong: '{you} sent a boy to {who} in {yr}, with a letter. {who} shot him.',
  },
});
