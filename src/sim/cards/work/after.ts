// What a job leaves behind when it is over: whoever saw it, whoever paid for it, and whoever is still wearing it.
import { Close, RING } from '../../directors/close';
import { SumPart } from '../../directors/parts';
import { Neighbour } from '../people';
import { EVENT, Kindness, Offer, Plea } from '../formula';
import { Bond, Dread, Esteem, Gain, Heat, Name, OutfitHeat, Owes, Pay, Slight, Standing } from '../results';
import { askedFor, costs, scenes } from '../scene';
import { again, cameWith, CrewOf, Did, harmed, inTheDark, OnBoard, shut, shutPlace, stranger, TellerOf, took, VictimOf } from './kit';

const scene = scenes({ stamp: 'THE WORK', art: 'street', needs: ['at liberty'], gone: 'It had blown over by then.' });

const coat = scene('work_coat', {
  mood: 'light', size: 0.2, every: 60, weight: 2.4, formula: new Plea('who', undefined, 6),
  cast: { job: new Did({ like: inTheDark }), who: new CrewOf(), cost: costs(26) },
  title: 'The other sleeve is fine',
  words: `{who.name} has come about {who.his} coat. It was a good coat. It went over a fence with {who.him}, on the way home, the night that you did {job}, and most of one sleeve is still on the fence. {who.He} has brought you the rest of it in a paper bag, with the receipt. {who.He} would like you to know that the other sleeve is fine.`,
  answers: {
    pay: {
      is: 'help', say: `"Buy yourself another one."`, hint: `Costs {cost}.`, cost: 'cost',
      ends: `{who} bought one that cost twice that, and has told everybody that it was a present from you. It's mustard. You can see {who.him} from the bridge.`,
    },
    half: {
      is: 'half', say: `"I'll pay for the sleeve."`, hint: `Costs {cost/2}.`, if: (s) => s.you.wealth >= s.n('cost') / 2, does: [new Pay('cost', 2)],
      ends: `A tailor put in a new one. It's nearly the same colour. {who} walks about now with that side to the wall.`,
    },
    fence: {
      is: 'refuse', say: `"So go and get the sleeve."`, hint: `Free. {who} will remember the sleeve.`,
      ends: `{who} went. Somebody had painted the fence since, and had painted the sleeve along with it.`,
    },
  },
  auto: 'half',
});

const hat = scene('work_hat', {
  mood: 'light', size: 0.3, every: 72, weight: 2.4, formula: EVENT,
  cast: { job: new Did({ came: true, like: shut }), who: new CrewOf() },
  title: 'Reward if found',
  words: `{who.name} took a hat. It was on a peg, when you did {job}, and it fitted, and {who.he} didn't think that it counted. {who.He} has worn it ever since, to weddings, and to the bank, and past the police station. You turned it over this morning while {who.he} was washing {who.his} hands. There's a name in it, in ink, and an address. Underneath that it says "Reward if found".`,
  answers: {
    stove: {
      say: `Put it in the stove.`, hint: `Free, and safe. {who} won't thank you.`, does: [new Slight('who', 'ruled_against', 4)],
      ends: `It burned slowly, and smelled of hair oil. {who} stood and watched until it was finished, and then asked what {who.he} was supposed to go home in.`,
    },
    post: {
      say: `Post it back.`, hint: `It's the honest thing. The police may wonder where it has been.`, does: [new Name('honour', 1)],
      goes: [
        { odds: 0.7, ends: `You gave the tobacconist's address as your own. The reward came by return, and it was two dollars and a picture of a dog. The tobacconist is keeping the dog. {who} says that the two dollars are {who.theirs}.` },
        { does: [new Heat(5)], ends: `You gave the tobacconist's address as your own. A detective brought the reward round himself, and stayed to ask who had been wearing it. The tobacconist said that it was somebody very tall. {who} heard about that, and was pleased for a week.` },
      ],
    },
    wear: {
      say: `"It suits you. Cut the name out."`, hint: `Free. {who} will be glad, and whoever owns the hat may be about.`,
      goes: [
        { odds: 0.8, does: [new Bond('who', 'was_there', 4)], ends: `{who} did it with a razor blade, and went through the lining. When it rains now, it runs down the back of {who.his} neck. {who.He} says that it's still a very good hat.` },
        { does: [new Heat(5, 'who'), new Heat(3)], ends: `The man whose name had been in it got into the same lift, and stood opposite. They both looked at the hat as far as the ninth floor. Then he took it off {who}'s head, and put it on his own, and got out. The police have been asking who was in the lift.` },
      ],
    },
  },
  auto: 'stove',
});

const loaf = scene('work_loaf', {
  mood: 'plain', size: 0.3, every: 48, weight: 3, formula: new Kindness('who', 6),
  cast: { job: new Did({ came: true, like: harmed, days: 500 }), who: new VictimOf() },
  title: 'One left, with seeds on',
  words: `There are two of you in the queue at the baker's, and you're the second. The first is {who.name}. You haven't seen {who.him} since the evening when you called on {who.him}, {job.when}, and you had thought that {who.he} was taller. {who.He} has just seen you in the glass of the counter. {who.He} says that {who.he} isn't in the queue, really. {who.He} was only looking. There's one loaf left, with seeds on.`,
  answers: {
    after: {
      is: 'give', say: `"You were first."`, hint: `Free. You go home without a loaf.`,
      ends: `{who} bought it, and dropped the change, and you both bent down for it and knocked heads. {who.He} said sorry four times. Then {who.he} tore the loaf in two in the doorway, and gave you the bigger half, and went off up the street without the change.`,
    },
    rye: {
      is: 'pass', say: `Nod, and buy the rye.`, hint: `Free.`,
      ends: `{who} took the seeded one, and stood outside with it until you'd gone, in case it was a trick. The rye was yesterday's.`,
    },
    loaf: {
      is: 'hurt', say: `Take the loaf.`, hint: `{who} will be more afraid of you, and so will the baker.`, does: [new Dread('who', 'threatened', 5), new Name('menace', 1)],
      ends: `{who} told the baker that {who.he} had never cared for seeds. The baker gave you the wrong change, a good deal of it, and wouldn't be argued with.`,
    },
  },
  auto: 'after',
});

const cake = scene('work_cake', {
  mood: 'tense', size: 0.45, every: 60, weight: 3, formula: new Plea('kin', undefined, 8),
  cast: {
    job: new Did({ came: true, like: harmed }), victim: new VictimOf(), kin: new Close([RING.mate, RING.children, RING.siblings, RING.parents, RING.cousins], { to: 'victim', life: false, age: [18, 90], never: [], also: (p, { w }) => stranger(w, p) }), cost: askedFor(60),
  },
  title: '{kin} wants somebody found',
  words: `{kin.name} is {victim.name}'s {kin.kin}, and has come to you because you know people. Somebody frightened {victim}, {job.when}, and frightened {victim.him} badly, and {victim.he} won't say who. {victim.He} has pushed the wardrobe in front of the door. {kin} thinks that it was a man from across the river, with a limp, or else the landlord. {kin.He} has made you a cake. If {kin.he} gets you a name, {kin.he} says, could you go and have a word with him, the way that you do?`,
  answers: {
    ask: {
      is: 'help', say: `"I'll ask around."`, hint: `Free, and a lie. {kin} will think well of you until somebody tells {kin.him}.`,
      ends: `{kin} comes by on Fridays to hear how it's going. You've ruled out the landlord. There was a different cake every time until the one with the walnuts. You said that you liked that one, and it has been walnuts ever since.`,
    },
    money: {
      is: 'half', say: `Send {victim} something, and don't sign it.`, hint: `Costs {cost}.`, cost: 'cost', does: [new Owes('kin', 'favour', 3)],
      ends: `{victim} spent it on a bigger bolt. {kin} is certain now that it was the landlord. Who else, {kin.he} says, would feel as bad about it as that?`,
    },
    me: {
      is: 'refuse', say: `"It was me."`, hint: `Free, and true. {kin} will be frightened of you too.`, does: [new Dread('kin', 'threatened', 8), new Name('honour', 2), new Name('menace', 1)],
      ends: `{kin} laughed, and then {kin.he} stopped. {kin.He} asked if {kin.he} could have the plate back. The wardrobe has been moved to where it used to be. {victim} says that there's no sense in it now that the whole family has been round to see you.`,
    },
  },
  auto: 'ask',
});

const cow = scene('work_cow', {
  mood: 'light', size: 0.3, every: 60, weight: 2.6, formula: EVENT,
  cast: { job: new Did({ how: 'messy', like: took }), who: new CrewOf('job', { age: [24, 90] }), cost: costs(9) },
  title: 'Page eleven, under a cow',
  words: `It's in the paper. It's on page eleven, under a photograph of a cow, and it says that the business with {job} was the work of clumsy amateurs, very likely children. {who.name} has read it out to everybody twice. Children! {who.He} is {who.age}. {who.He} has written to the editor about it, three pages, in pencil, and would like you to look at the spelling.`,
  answers: {
    send: {
      say: `"Take out the bit about how we did it, and send it."`, hint: `If they print it, you'll all look better. The police read the paper too.`,
      goes: [
        { odds: 0.6, does: [new Standing(2), new Heat(4), new Bond('who', 'was_there', 4)], ends: `They printed it on page two, and it's signed "A Professional". {who} has bought eleven copies. The police bought one, and have cut it out.` },
        { ends: `They didn't print it. They printed a letter about drains. {who} has stopped taking the paper, and reads yours.` },
      ],
    },
    drink: {
      say: `Buy {who} a drink, and read it out again, with voices.`, hint: `Costs {cost}.`, cost: 'cost', does: [new Bond('who', 'was_there', 5)],
      ends: `You did the editor as a duck. By the end of it {who} had to hold on to the bar, and a man whom neither of you knew was wiping his eyes. The cow, it turned out, had won something.`,
    },
    pencil: {
      say: `"Give me the pencil."`, hint: `Free. Nobody will hear any more about it, except from {who}.`, does: [new Slight('who', 'ruled_against', 3)],
      ends: `{who} handed it over. {who.He} has recited the whole letter to the barber since, from memory. The barber says that the second page is the best.`,
    },
  },
  auto: 'drink',
});

const torch = scene('work_wrong_man', {
  mood: 'tense', size: 0.55, every: 72, weight: 2.8, formula: new Plea('kin', undefined, 10),
  cast: {
    job: new Did({ came: true, like: (d, j) => took(d, j) && inTheDark(d, j), days: 200 }), man: new Neighbour({ sex: 'm', age: [20, 62] }), kin: new Close([RING.mate, RING.parents, RING.siblings, RING.children], { to: 'man', life: false, age: [18, 90], never: [], also: (p, { w }) => stranger(w, p) }), cost: askedFor(240),
  },
  title: `They've got somebody for it`,
  words: `The police have somebody for that night {job.when}, when you did {job}. It's {man.name}, who was in bed with a cold. He owns a torch, and that's as far as they've got. {kin.name} is his {kin.kin}, and wants a lawyer for him, and has come to you because people say that you know one. {kin.He} has brought a photograph of {man} with a pony, to show what sort of man he is. Whoever really did it must be a dog, {kin} says, to let somebody else sit there.`,
  answers: {
    lawyer: {
      is: 'help', say: `Send the lawyer, and pay him.`, hint: `Costs {cost}.`, cost: 'cost',
      ends: `The lawyer asked them if it was against the law to own a torch. {man} was home by Thursday, and he still has the cold. {kin} prays for you by name now, {kin.he} says, straight after the bit about the dog.`,
    },
    cards: {
      is: 'half', say: `Find three men who were playing cards with him.`, hint: `Free. It goes by how well you talk people into things, and your name may come up.`,
      goes: [
        { odds: (s) => 0.4 + s.you.skills.presence * 0.025, does: [new Owes('kin', 'favour', 8)], ends: `Three men swore to it, and so did a fourth, whom nobody had asked. The police let {man} go. He has heard that he lost nine dollars that night, and he wants to know who to.` },
        { does: [new Heat(8), new Owes('kin', 'favour', 3)], ends: `They all swore to a different game, and one of them swore to chess. The police let {man} go in the end, because of the cold, and kept the three names. They have a fourth name written underneath, and it's yours.` },
      ],
    },
    wait: {
      is: 'refuse', say: `"These things take time."`, hint: `Free. While they've got {man}, they aren't looking for anybody else.`, does: [new Heat(-10)],
      ends: `It took five weeks. {man} came home thin, and he sleeps with the light on. They kept the torch. {kin} has put the photograph of the pony in the front window, facing the street.`,
    },
  },
  auto: 'wait',
});

const drawing = scene('work_drawing', {
  mood: 'light', size: 0.35, every: 72, weight: 2.4, formula: EVENT,
  cast: { job: new Did({ came: true, like: inTheDark, also: (j, { w }) => j.hood === w.people[w.player.charId].hood }), kid: new Neighbour({ age: [6, 11], anywhere: true }), cost: costs(7) },
  title: 'A very good likeness',
  words: `{kid.name} is {kid.age}, and doesn't sleep. {kid.He} was at the window, the night that you did {job}, and in the morning {kid.he} drew it, and now {kid.he} has brought it to show you. There's a moon with a face on it. There's somebody with very big hands, and it's you, because of the hat. Your name is underneath with an arrow. {kid.His} teacher wants to put it up on the wall.`,
  answers: {
    buy: {
      say: `"How much for the picture?"`, hint: `Costs {cost}.`, cost: 'cost', does: [new Bond('kid', 'listened', 6)],
      ends: `{kid} wanted {cost}, and wouldn't come down. It's in your drawer, under the shirts. {kid.He} is doing you another one, with horses.`,
    },
    hat: {
      say: `"It's good. But my hat's darker than that."`, hint: `Free. It goes by how well you talk people into things.`,
      goes: [
        { odds: (s) => 0.4 + s.you.skills.presence * 0.03, ends: `{kid} looked at you, and at the hat, for some time, and then rubbed out the name. It's up on the wall at the school now. The arrow says that it's the man who reads the meters.` },
        { does: [new Heat(6)], ends: `{kid} got out a crayon and made the hat darker. It's up on the wall at the school, next to the fire drill. A policeman comes in on Tuesdays to talk to them about crossing the road.` },
      ],
    },
    scare: {
      say: `"You know what happens to children who don't sleep?"`, hint: `Free. You'll have the picture, and {kid} will be afraid of you.`, does: [new Dread('kid', 'threatened', 6), new Name('menace', 1)],
      ends: `{kid} gave you the picture, and the pencil as well. {kid.He} sleeps now, with {kid.his} head under the pillow. The teacher has had to put up a map.`,
    },
  },
  auto: 'buy',
});

const fish = scene('work_fish', {
  mood: 'light', size: 0.3, every: 60, weight: 2.6, formula: EVENT,
  cast: { job: new Did({ how: 'clean', like: (d, j) => shut(d, j) && inTheDark(d, j) }), man: new Neighbour({ age: [30, 78] }) },
  title: '{man} did it, says {man}',
  words: `Everybody knows who was behind {job}. It was {man.name}. {man.He} won't say so, but {man.he} won't say so in a very particular way, and {man.he} has started leaving tips. At the fish counter yesterday {man.he} told the whole queue how it would have been done, by somebody, if somebody had done it. {man.He} had the wrong door, and the wrong night, and there was a part with a rope. There wasn't any rope. The queue loved the rope.`,
  answers: {
    let: {
      say: `Let {man.him} have it.`, hint: `Free. The police buy fish as well, and it's {man} they'll look at. You get none of the credit.`, does: [new Heat(-10), new Standing(-1)],
      ends: `Two detectives took {man} out to lunch. {man.He} came back a bad colour, and has told the fish counter that there's been a misunderstanding. The fish counter has never believed anything so much.`,
    },
    rope: {
      say: `Get into the queue behind {man.him}, and ask about the rope.`, hint: `Free. {man} won't say it again.`, does: [new Dread('man', 'threatened', 5), new Standing(1)],
      ends: `{man} had started to explain it before {man.he} turned round. {man.He} said that it might not have been a rope. {man.He} said that it might not have been {man.him}. You bought two mackerel.`,
    },
    right: {
      say: `Tell {man.him} how it was really done.`, hint: `It's a better story, and it has you in it, and the police buy fish as well.`, does: [new Standing(3), new Heat(8), new Bond('man', 'listened', 6)],
      ends: `You had only meant to put the door right. It took an hour, and {man} asked very good questions. {man.He} tells it properly now, and does you with a cigar, and people come from three streets away for their fish.`,
    },
  },
  auto: 'let',
});

const roof = scene('work_again', {
  mood: 'light', size: 0.4, every: 72, weight: 3.2, formula: new Offer('who', 5),
  cast: { job: new Did({ came: true, like: shutPlace, days: 400, also: again }), who: new Neighbour({ age: [28, 70] }), sum: askedFor(140) },
  title: 'They would like it done again',
  words: `{who.name} keeps the books at {job.place}, and wants to thank you. {who.He} isn't saying that it was you. {who.He} is saying that whoever it was who came {job.when}, the insurance paid for everything that went, and for a good deal that had never been there, and for a new roof. It was the best month that they've ever had. It's been very slow since. {who.He} seems to have left a key on your table, with a label on it. The policy runs out at the end of the year.`,
  answers: {
    yes: {
      is: 'take', say: `"Tell them to leave the good stuff by the door."`, hint: `The job goes on your board again. It should be easier, and there'll be less to carry.`,
      does: [new OnBoard('job', { key: 'roof', label: 'Rob {job.place} again, as a favour', blurb: `{job.place} would like to be robbed again, please, before the policy runs out. {who.name}, who keeps the books, has left you a key, and a list of what was taken, with the prices filled in.`, after: `The insurance paid for all of it, and for a piano that was on {who}'s list.`, odds: 0.18, pay: 0.8, heat: -2 })],
      ends: `{who} shook your hand. {who.He} said that a Thursday would suit them, and that they'd be obliged if somebody would break the small window at the back this time, because it sticks.`,
    },
    share: {
      is: 'take', say: `"I'd like half of the roof."`, hint: `You get {sum} now, and no job.`, does: [new Gain('sum'), new Slight('who', 'greedy', 3)],
      ends: `{who} said that {who.he} didn't know what you meant, and went away. {who.He} came back with {sum}, in an envelope marked "gutters".`,
    },
    no: {
      is: 'refuse', say: `"Once was enough."`, hint: `Free.`,
      ends: `{who} took the key back. They found some other people for it. {who} says that it wasn't the same, and that they left mud on everything.`,
    },
  },
  auto: 'no',
});

const watchman = scene('work_watchman', {
  mood: 'light', size: 0.35, every: 72, weight: 3.2, formula: new Offer('who', 6),
  cast: { job: new Did({ how: 'failed', like: (d, j) => shutPlace(d, j) && inTheDark(d, j), days: 400, also: again }), who: new Neighbour({ sex: 'm', age: [44, 74] }), cost: askedFor(90) },
  title: 'The first ones who ever came',
  words: `{who.name} has the nights at {job.place}. He was there on the night when you came, {job.when}, and he has found out where you live. He isn't angry. He has been a watchman for nineteen years, and nobody had ever come before. He ran after you for two blocks, and he'd have gone on, but for his hip. Since then he has been thinking about where you went wrong, and he has made a list. He would want {cost} for the list, and for being at the other end of the building.`,
  answers: {
    buy: {
      is: 'take', say: `"Let's see the list."`, hint: `Costs {cost}. The job goes on your board again, and it should be easier.`, cost: 'cost',
      does: [new OnBoard('job', { key: 'list', label: 'Try {job.place} again', blurb: `{job.place}, again. {who.name}, who has the nights there, has sold you a list of everything that you did wrong the first time. He'll be at the other end of the building.`, after: `{who} listened to all of it from the other end of the building, and says that it was a great improvement.`, odds: 0.15 })],
      ends: `There are eleven things on the list. The fourth is your shoes.`,
    },
    no: {
      is: 'refuse', say: `"Go home, {who}. Put your feet up."`, hint: `Free.`,
      ends: `He was sorry about it. He said that you knew where he was. He's there from ten until six, and there's a stove, and he brings enough soup for two.`,
    },
    hip: {
      is: 'insult', say: `"Two blocks? With that hip?"`, hint: `Free. He'll take it badly, and so will his dog.`, does: [new Heat(3)],
      ends: `He said that it was two and a half. He has bought a dog since, out of his own money, and he has let it smell the place where you dropped your glove.`,
    },
  },
  auto: 'no',
});

const blanket = scene('work_blanket', {
  mood: 'light', size: 0.35, every: 60, weight: 2.8, formula: new Offer('who', 4),
  cast: { job: new Did({ came: true, like: (d) => d.cat === 'theft' && !!d.cargo && !/^an? /.test(d.cargo) }), who: new Neighbour({ age: [18, 50] }), cost: askedFor(160), haul: new SumPart((_c, so) => Math.round(Number(so.cost ?? 100) * 1.8)) },
  title: 'You look like you know quality',
  words: `{who.name} has stopped you in the street, because you look like somebody who knows quality. {who.He} has a load of {job.cargo}, round the corner, under a blanket. It fell off something, and {who.he} can't tell you what. You could tell {who.him} what. You took it yourself, {job.when}, and it's still tied up with your string. {who} wants {cost} for it, and {who.he} says that the blanket is extra.`,
  answers: {
    buy: {
      is: 'take', say: `Buy it.`, hint: `Costs {cost}. You might sell it a second time for {haul}. It goes by your head for business.`, cost: 'cost',
      goes: [
        { odds: (s) => 0.35 + s.you.skills.acumen * 0.025, does: [new Gain('haul')], ends: `You sold it to the same man as the last time. He said that he'd had some very like it, and what a pity that he had let it go. He gave you {haul}.` },
        { ends: `Nobody would touch it. It turns out that everybody in the city has had it once already. It's in your cellar, and so is the blanket.` },
      ],
    },
    mark: {
      is: 'refuse', say: `Undo the knot for {who.him}, with one hand.`, hint: `Free. {who} will know who you are.`, does: [new Dread('who', 'threatened', 5), new Standing(1)],
      ends: `{who} looked at the string, and then at you, and then at the string. {who.He} gave you the blanket.`,
    },
    where: {
      is: 'refuse', say: `"Where did you get it?"`, hint: `Free.`, does: [new Esteem('who', 'listened', 2)],
      ends: `{who} had it from a man in a green hat, who'd had it from his sister, who'd had it from a policeman. You had sold it to a dentist. You thought about the dentist all the way home.`,
    },
  },
  auto: 'where',
});

const four = scene('work_four', {
  mood: 'light', size: 0.3, every: 120, weight: 9, formula: EVENT,
  cast: { job: new Did({ came: true, like: cameWith('clock'), days: 500 }), who: new TellerOf(), cost: costs(14) },
  title: 'It strikes four',
  words: `{who.name} has the clock from {job.place} up on the kitchen wall. You can hear it from the street. It strikes four, whatever time it is, and it always did. They used to have their lunch by it. The whole building has been up to complain. Yesterday somebody from {job.place} was walking by underneath, at twenty to eleven in the morning, and it struck four, and they stopped on the pavement and looked up.`,
  answers: {
    mend: {
      say: `Have it mended, so that it strikes like anybody's.`, hint: `Costs {cost}.`, cost: 'cost', does: [new Bond('who', 'was_there', 4)],
      ends: `It strikes the right time now, and nobody would ever know it. {who} says that it's like having a stranger in the kitchen.`,
    },
    stop: {
      say: `"Stop the clock, {who}."`, hint: `Free.`,
      ends: `{who} held on to the pendulum until it gave up. {who.He} still winds it every morning. It has said ten to three for a fortnight, and {who.he} says good morning to it.`,
    },
    leave: {
      say: `"It's a clock. Leave it."`, hint: `Free. Somebody might come up and ask.`,
      goes: [
        { odds: 0.55, does: [new Bond('who', 'listened', 5)], ends: `They walked on. {who} gave the clock a polish. On Sunday the woman downstairs had her lunch by it, at six in the evening, and said that it had been very nice for a change.` },
        { does: [new Heat(8), new OutfitHeat(2)], ends: `They sent a policeman. He sat in the kitchen from two until three with his notebook open, and at twenty-five to three it struck four. {who} told him that it was a present. {who.He} hasn't said who from, so far.` },
      ],
    },
  },
  auto: 'mend',
});

export const AFTER_CARDS = [coat, hat, loaf, cake, cow, torch, drawing, fish, roof, watchman, blanket, four];
