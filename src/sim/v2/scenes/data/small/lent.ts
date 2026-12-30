// The borrowed car. The player lent it to somebody close for the evening, and it has come back washed, which it has never done before, with
// something in the boot. What he said that he wanted it for was true, every time: he'd to run somebody home (a judge, out of the back of a
// card game), a friend was moving a few things (a bride, and her dress), he'd to see about a job (a counting room), he'd promised to take an
// old friend home (dead, since eleven o'clock, in the wrong armchair), or he'd to fetch something for Sunday (a goat). The car was seen.
import { dateOf } from '../../../../calendar';
import { Block, Bond, Dread, Esteem, Gain, Health, Heat, Learns, Marker, Name, Pay, Secret, Slight, Standing } from '../../../../cards/results';
import '../../../../cards/family/card';
import { addWords } from '../../../../cards/say';
import type { Stage } from '../../../../cards/stage';
import type { Cast } from '../../../../director';
import { atOdds, Close, outranks, RING } from '../../../../directors/close';
import { OutfitPart, PersonPart, ReasonPart, SumPart } from '../../../../directors/parts';
import { wedding } from '../../../../life';
import { askedOf } from '../../../../scenekit';
import { seatsOf } from '../../../../seats';
import { numberWord } from '../../../../text';
import type { Person, World } from '../../../../types';
import { age, ensureIndex, kinWord, P as at, remember } from '../../../../world';
import { era, free, isAlive, me, mine, yearOf, type Ctx } from '../../../kit';
import { by, single, stranger, sum } from '../../cast';
import { Deed, Marks, runOf, Story, Then } from '../../kit';
import { Dies, Jailed } from '../../results';

// ---------------------------------------------------------------- what could be in the boot, and whose it is

/** Two people with one name in one story is one too many. */
const apart = (w: World, p: Person, so: Cast, ...keys: string[]) => [me(w), ...keys.map((k) => at(w, Number(so[k] ?? -1)))].every((q) => q?.first !== p.first);
const everybody = (w: World) => [...ensureIndex(w).alive].map((id) => w.people[id]);
const nobodyOfMine = (w: World, p: Person) => free(w, p) && stranger(w, p) && !kinWord(w, me(w), p);
const sits = (w: World, p: Person) => p.sex === 'm' && nobodyOfMine(w, p) && seatsOf(w).some((s) => s.kind === 'judge' && s.holder === p.id);
const could = (w: World, p: Person, sex: 'm' | 'f', from: number, to: number) => p.sex === sex && nobodyOfMine(w, p) && single(w, p) && p.outfitId === null && age(w, p) >= from && age(w, p) < to;
const strolls = (w: World, p: Person) => p.sex === 'm' && age(w, p) >= 66 && nobodyOfMine(w, p) && p.rank === 'none' && free(w, at(w, p.spouse));
/** A child who could get up in the night at his house: his own, or else one of the family's. */
const small = (w: World, p: Person | undefined) => p && [RING.children, RING.grandchildren, RING.siblings, RING.nephews].flatMap((ring) => ring(w, p)).find((k): k is Person => free(w, k) && age(w, k) >= 3 && age(w, k) < 13 && k.first !== p.first && k.first !== me(w).first);
const palOf = (w: World, so: Cast) => at(w, Number(so.pal ?? -1));
/** Who could have had the loan of it, the nearest first, and what each of them could have got into. */
const NEAR = [RING.friends, RING.siblings, RING.siblingsMates, RING.cousins, RING.matesSiblings, RING.nephews, RING.mates];
const lends = (w: World, p: Person | undefined): p is Person => free(w, p) && p.sex === 'm' && age(w, p) >= 21 && age(w, p) < 65 && p.first !== me(w).first;
const INTO: Record<string, (w: World, p: Person) => boolean> = { dress: (w, p) => single(w, p) && age(w, p) < 45, goat: (w, p) => !!small(w, p), money: (_w, p) => p.outfitId !== null };
const canFor = (boot: string) => (c: Ctx) => NEAR.some((ring) => ring(c.w, me(c.w)).some((p) => lends(c.w, p) && INTO[boot](c.w, p) && !outranks(p, c, {}, me(c.w)) && !atOdds(p, c, {}, me(c.w))));
/** Everybody who is in the story so far has another first name. */
const other = (w: World, p: Person, so: Cast) => apart(w, p, so, 'pal', 'judge', 'bride', 'groom', 'asker', 'old', 'wife', 'lady', 'child');

const WHY: Record<string, string> = { judge: 'He had to run somebody home, he said.', dress: 'Somebody was moving a few things, he said.', money: 'He had to see about a job, he said.', body: 'He\'d promised to take an old friend home, he said.', goat: 'He had to fetch something for Sunday, he said.' };
const SIGN: Record<string, string> = {
  judge: 'There\'s somebody in the boot. You can hear them snoring.', dress: 'There\'s a bit of white lace caught in the lid of the boot.', money: 'It\'s sitting very low at the back.',
  body: 'The boot\'s tied down with clean string. There\'s a man\'s shoe sticking out of it, a good one, polished, and the lace has been done up in a double bow.', goat: 'Something in the boot kicks it, twice.',
};
const LEAD: Record<string, (pal: string) => string> = {
  open: (pal) => `You've got the lid up when ${pal} comes round the corner, for his gloves. He sees you, and slows down.`,
  coffee: (pal) => `${pal} drinks two cups of coffee before he'll say anything. Then he takes you outside, and lifts the lid himself.`,
  drive: (pal) => `${pal} is on his step in his shirtsleeves when you pull up. He looks at you, and up and down the street. Then he comes and lifts the lid.`,
  '': (pal) => `${pal} has come for his gloves. He looks at you, and at the car. Then he goes round to the back, and lifts the lid.`,
};
addWords({
  /** What he said that he wanted it for, and what there is to see from outside. */
  le_why: (s) => WHY[String(s.x.boot)], le_sign: (s) => SIGN[String(s.x.boot)],
  /** How the lid came to be up. */
  le_lead: (s) => (LEAD[String(s.x.how ?? '')] ?? LEAD[''])(s.p('pal')!.first),
  le_kin: (s) => { const p = s.p('pal'), k = s.p('child'); return (p && k && kinWord(s.w, p, k)) || 'youngest'; },
  le_age: (s) => { const p = s.p('child'); return p ? numberWord(age(s.w, p)) : 'six'; },
});

// ---------------------------------------------------------------- the days

const how = (as: string) => new Marks('how', as), did = (as: string) => new Marks('did', as), ended = (as: string) => new Marks('ended', as);
const saturday = (w: World) => { let d = w.day + 2; while (dateOf(d).wd !== 6) d++; return d; };
const Saturday = (s: Stage) => { const r = runOf(s.w, s.x.run); if (r) { r.next = 'soup'; r.day = saturday(s.w); } };
const Married = (s: Stage) => { runOf(s.w, s.x.run)?.due.push({ deed: 'married', day: saturday(s.w) }); };
/** They marry, if they're both still there to do it. */
const marry = (a: string, b: string) => (s: Stage) => { const p = s.p(a), q = s.p(b); if (free(s.w, p) && free(s.w, q) && single(s.w, p) && single(s.w, q)) wedding(s.c, p, q); };
/** How far a lie would go. It goes less far if half the city has seen the car go by. */
const nice = (s: Stage) => Math.max(0.12, by('cunning', 0.35)(s) - (s.x.how === 'drive' ? 0.2 : 0));

export const LENT = new Story('v2_s_lent', {
  name: 'The borrowed car', about: 'You lent it for the evening. It has come back washed, with something in the boot.', small: true,
  years: [1928, 2019], rests: 50, first: 'washed',
  cast: {
    boot: new ReasonPart({
      judge: ({ w }: Ctx) => (seatsOf(w).some((s) => { const p = at(w, s.holder); return !!p && sits(w, p); }) ? 2 : 0),
      dress: (c: Ctx) => (canFor('dress')(c) && everybody(c.w).some((q) => could(c.w, q, 'f', 19, 34)) ? 3 : 0),
      money: (c: Ctx) => (canFor('money')(c) && Object.values(c.w.outfits).some((o) => !o.dissolved && o.id !== mine(c.w)?.id) ? 2 : 0),
      body: ({ w }: Ctx) => (everybody(w).some((p) => strolls(w, p)) ? 1.5 : 0),
      goat: (c: Ctx) => (canFor('goat')(c) ? 2.5 : 0),
    }),
    pal: new Close(NEAR, { sex: 'm', age: [21, 64], never: [outranks, atOdds], also: (p, { w }, so) => lends(w, p) && (INTO[String(so.boot)]?.(w, p) ?? true) }),
    judge: new PersonPart({ optional: true, sex: 'm', age: [30, 95], also: (p, { w }, so) => so.boot === 'judge' && sits(w, p) && other(w, p, so) }),
    bride: new PersonPart({ optional: true, sex: 'f', age: [19, 33], also: (p, { w }, so) => so.boot === 'dress' && could(w, p, 'f', 19, 34) && !kinWord(w, palOf(w, so)!, p) && other(w, p, so) }),
    groom: new PersonPart({ optional: true, sex: 'm', age: [21, 44], also: (p, { w }, so) => so.boot === 'dress' && could(w, p, 'm', 21, 45) && !!at(w, Number(so.bride ?? -1)) && !kinWord(w, at(w, Number(so.bride))!, p) && !kinWord(w, palOf(w, so)!, p) && other(w, p, so) }),
    them: new OutfitPart({ optional: true, also: (o, { w }, so) => so.boot === 'money' && o.id !== mine(w)?.id && o.id !== palOf(w, so)?.outfitId && everybody(w).some((p) => p.outfitId === o.id && p.sex === 'm' && p.rank !== 'boss' && nobodyOfMine(w, p) && age(w, p) >= 24 && other(w, p, so)) }),
    asker: new PersonPart({ optional: true, sex: 'm', age: [24, 70], also: (p, { w }, so) => so.boot === 'money' && so.them !== undefined && p.outfitId === Number(so.them) && p.rank !== 'boss' && nobodyOfMine(w, p) && other(w, p, so) }),
    old: new PersonPart({ optional: true, sex: 'm', age: [66, 99], also: (p, { w }, so) => so.boot === 'body' && strolls(w, p) && !kinWord(w, palOf(w, so)!, p) && other(w, p, so) && at(w, p.spouse)?.first !== palOf(w, so)?.first }),
    wife: new PersonPart({ optional: true, sex: 'f', age: [40, 99], also: (p, { w }, so) => so.boot === 'body' && at(w, Number(so.old ?? -1))?.spouse === p.id }),
    lady: new PersonPart({ optional: true, sex: 'f', age: [48, 76], also: (p, { w }, so) => { const o = at(w, Number(so.old ?? -1)); return so.boot === 'body' && !!o && nobodyOfMine(w, p) && single(w, p) && p.houseId !== o.houseId && !kinWord(w, o, p) && other(w, p, so); } }),
    child: new PersonPart({ optional: true, age: [3, 12], also: (p, { w }, so) => so.boot === 'goat' && small(w, palOf(w, so))?.id === p.id }),
    // nobody is told half of it: without all of them there's nothing in the boot
    whole: new ReasonPart({ yes: (_c: Ctx, so: Cast) => ({ judge: ['judge'], dress: ['bride', 'groom'], money: ['them', 'asker'], body: ['old', 'wife', 'lady'], goat: ['child'] } as Record<string, string[]>)[String(so.boot)].every((k) => so[k] !== undefined) }),
  },
  later: { haul: new SumPart(({ w }) => Math.max(askedOf(w, me(w), 700), era(w, 180 + 12 * Math.max(0, yearOf(w.day) - 1945)))), big: sum(260), small: sum(30) },
  doors: { boot: (s) => ({ judge: 'robe', dress: 'lace', money: 'sacks', body: 'chair', goat: 'sunday' } as Record<string, string>)[String(s.x.boot)] ?? 'gloves' },
  deeds: {
    married: marry('groom', 'bride'), love: marry('pal', 'bride'),
    heard: (s) => { const p = s.p('groom'), q = s.p('pal'); if (isAlive(p)) { remember(s.w, p.id, s.you.id, { kind: 'slight', act: 'v2_lent_feet', w: 14 }); if (isAlive(q)) remember(s.w, p.id, q.id, { kind: 'slight', act: 'v2_lent_kitchen', w: 20 }); } },
  },
  chapters: {
    washed: {
      stamp: 'SEVEN IN THE MORNING', art: 'car', mood: 'plain', size: 0.4, with: ['pal'], broken: 'gloves', title: ['It\'s never been so clean', 'His gloves are on the seat'],
      words: [
        `You lent {pal.name}, your {pal.kin}, the car last night. {le_why} This morning it's outside your door, and it has been washed.\n\nIt's been waxed as well, and the tank's full. He has borrowed it before. It has come back with mud on it, and with fish scales, and once without a wheel, and he's never so much as emptied the ashtray. His gloves are on the driver's seat, so he'll be back for them.\n\nYou walk all the way round it. {le_sign}`,
        `Your car's back. {pal.name}, your {pal.kin}, had the loan of it last night. {le_why} He's put the keys through the door, and he hasn't knocked.\n\nYou can see the whole of the street in it. He's washed it, and waxed it, and filled the tank, and he's never done any of that before, in all the times that he's borrowed it. The last time, there was a week's washing in it, and it wasn't his. He was in a hurry at the end, because he's left his gloves on the seat.\n\nYou walk all the way round it. {le_sign}`,
      ],
      answers: {
        open: { say: `Open the boot.`, hint: `It's your car. You'd have it open before {pal} had got a story ready.`, does: [how('open'), new Learns('you', 'cunning', 0.4), new Then('boot', [0, 0])], ends: [['boot:body', `It's only string.`], `It isn't even locked.`] },
        coffee: { say: `Put some coffee on, and wait for {pal}.`, hint: `He'll want his gloves. He'd tell you himself, if he was let, and he'd think the better of you.`, does: [how('coffee'), new Bond('pal', 'v2_lent_coffee', 10), new Then('boot', [0, 0])], ends: `He comes at eight. He looks at the car, and at the gloves, and then he sees that there are two cups out.` },
        drive: { say: `Drive it round to {pal}'s, just as it is.`, hint: `He could explain it on his own step. A good many people would see you go by.`, does: [how('drive'), new Then('boot', [0, 0])], ends: [
          ['boot:judge', `The snoring stops at every corner, and starts again. A patrolman holds up the traffic for you, and says that your car's a credit to you.`],
          ['boot:body', `You take the corners slowly. A patrolman holds up the traffic for you. He looks at the shoe, and he looks at the rest of it, and says that your car's a credit to you.`],
          `It goes from one side to the other at every corner, whatever it is. A patrolman holds up the traffic for you, and says that your car's a credit to you.`,
        ] },
      },
    },

    // -------------------------------------------------------------- he'd to run somebody home
    robe: {
      stamp: 'THE BOOT', art: 'car', mood: 'light', size: 0.4, with: ['pal', 'judge'], broken: 'gloves', title: 'He sits at ten',
      words: `{le_lead}\n\nThere's a man asleep in there, in evening dress, on your good rug, with his shoes off. It's {judge.name}. He's a judge. The police had come in at the front of a card game, {pal} says, and the judge had gone out at the back. He asked {pal} for a lift, and he asked for the boot. Then he looked in it, and said that he wasn't getting in there until somebody had washed it. He sat on the kerb, and pointed out the bits that had been missed.\n\nAfter that he went to sleep, and he hadn't said where he lived. {pal} hasn't liked to wake him. "He sits at ten," says {pal}. "He told me that twice."`,
      answers: {
        ten: { say: `Get him washed, and shaved, and into court by ten.`, hint: `He'd remember who had done it. A judge doesn't like to owe anybody.`, does: [did('ten'), new Esteem('judge', 'v2_lent_ten', 14), new Then('bench', [25, 50])], ends: `He shaves in your kitchen, and drinks a pint of water, and puts on your other suit. At one minute to ten you're at the back of the court. Everybody stands up, and he comes in. He doesn't look at you.` },
        picture: { say: `Take his picture. Then wake him.`, hint: `He'd be no trouble to you after that, for as long as you kept it. He'd hate you for it.`, does: [did('picture'), new Secret('judge', { kind: 'vice', severity: 2 }), new Slight('judge', 'v2_lent_picture', 14), new Dread('judge', 'v2_lent_picture', 14), new Name('honour', -4), new Then('bench', [25, 50])], ends: `It's the click that wakes him. He looks at the two of you, and at the camera. "What time is it?" he says.` },
        late: { say: `Shut the lid, quietly, and let him sleep.`, hint: `There'd be nobody to sit. Whoever was up in front of him this morning would all be sent home.`, does: [new Heat(-12), new Slight('judge', 'v2_lent_late', 5), new Name('cunning', 3), ended('late')], ends: `At ten o'clock they all stand up for him, and nobody comes in. By eleven everybody has been sent home, and two of them are yours. He knocks on your door at noon, with your rug round him, and asks if there has been any trouble. You tell him that there hasn't been any at all.` },
      },
    },
    bench: {
      stamp: 'THE CITY COURT', art: 'court', mood: 'plain', size: 0.5, with: ['pal', 'judge'], broken: '', title: 'A very clean car',
      words: `{pal.name} has been stopped at a red light, in your car. He hasn't got a licence. He's never had one, and he's never thought to mention it. So he's up in court this morning, and you've gone along, and it's {judge.name} who's sitting.\n\n"And whose car was it?" asks the judge. {pal} tells him. "And what did you want it for?" "To run somebody home," says {pal}. The judge stops writing. He asks if it was a clean car. {pal} says that it was a very clean car, and the judge says, "Yes."[how:drive?  A patrolman by the door gives you a nod. He's the one who held up the traffic, and he has been telling people about the snoring.|][how:coffee?  {pal} had asked you to come. He said that anybody who'd put out a second cup would turn up.|]\n\nIt ought to be thirty days. He looks along the rows until he finds you. [did:picture? He has gone a bad colour. He's waiting for you to show him what you want.|If you nodded, he'd let {pal} go, and he'd have paid you back for that morning.]`,
      answers: {
        nod: { say: `Nod.`, hint: [['did:picture', `{pal} would go home with you. The judge would know what the picture was for.`], `{pal} would go home with you. The judge would think that he was quits with you, and he would be.`], does: [new Bond('pal', 'v2_lent_nod', 14), ended('nod')], ends: `"I don't find that proved," says the judge, and asks for the next one. {pal} wants to know if you'd like him to drive you home.` },
        shoes: { say: `Look at your shoes.`, hint: `{pal} would get the thirty days. You'd have kept the judge for something worse.`, does: [new Jailed('pal', 0.085, 'driving without a licence'), new Marker('judge', 'large', 'let him do his job, and never said a word about the boot'), new Slight('pal', 'v2_lent_shoes', 10), ended('shoes')], ends: `"Thirty days," says the judge. {pal} looks round for you. When he comes out you're there at the gate with the car, and he says that he'd sooner walk.` },
        stand: { say: `Stand up, and say that you'd lent it to him.`, cost: 'small', booked: 'a fine', hint: `You'd be fined for it, with everybody listening. Then the judge wouldn't have to do anybody a favour.`, does: [new Bond('pal', 'v2_lent_stood', 16), new Marker('judge', 'small', 'stood up in court, so that he didn\'t have to choose'), new Name('honour', 4), new Heat(2), ended('stood')], ends: `He fines you. Then he talks for ten minutes about who people give their keys to, and he means it. On the steps {pal} says that he'd felt sorry for you.` },
      },
    },

    // -------------------------------------------------------------- a friend was moving a few things
    lace: {
      stamp: 'THE BOOT', art: 'car', mood: 'light', size: 0.5, with: ['pal', 'bride', 'groom'], broken: 'gloves', title: 'They can\'t very well make her',
      words: `{le_lead}\n\nThere's a wedding dress in there, on a clean sheet. It belongs to {bride.name}. She's marrying a man called {groom.name} on Saturday, in front of two hundred people. At two o'clock this morning she passed it out of a window to {pal}, and shut the window. "She says that they can't very well make her get married without it," says {pal}.\n\nHe'd washed the car first, inside and out. He's known her for five weeks. You ask {pal} what he is to her, and he has to think about it. "I'm the one with the loan of a car," he says.\n\nThey'll have noticed by now, at her house.`,
      answers: {
        back: { say: `Put it back, before anybody's up.`, hint: `She'd be married in it on Saturday. Nobody would ever know, except for her and {pal}.`, does: [new Slight('pal', 'v2_lent_back', 9), Married, ended('married')], ends: `The window's open. There's a hand waiting to take it in, and it isn't {bride}'s. On Saturday you go along, and stand at the back. She comes down the steps on {groom}'s arm, and looks at your car for a long time before she gets into the other one.` },
        ask: { say: `Go round, and ask {bride} what she wants.`, hint: `Nobody seems to have. They'd all be in the room while you did it. It goes by your presence.`, goes: [
          { odds: by('presence', 0.38), does: [did('asked'), Saturday], ends: `She sits in the car with you for an hour, with her coat over her nightdress. Then she goes in, and tells them that there isn't going to be a wedding. She doesn't tell them about {pal}. She says to you that he can do that himself.` },
          { does: [new Slight('pal', 'v2_lent_back', 5), Married, ended('married')], ends: `They all come to the door with her. "I'm very happy, thank you," {bride} says, to the middle button of your coat. Somebody asks what you've got in the car. On Saturday she's married in it.` },
        ] },
        keep: { say: `Keep it here until Sunday.`, hint: `There'd be no wedding. There'd be two hundred people all the same, and somebody would come round asking.`, does: [did('kept'), Saturday], ends: `You hang it up in your own wardrobe. {pal} comes every evening to see how it is.` },
        tell: { say: `Go and tell {groom} where it is.`, hint: `He's the one she's doing it to. He might sooner hear it now than on Saturday.`, goes: [
          { odds: 0.5, does: [new Bond('groom', 'v2_lent_told', 14), new Slight('pal', 'v2_lent_told_him', 8), Married, ended('wore')], ends: `He comes round, and looks at it. Then he takes it back to her himself. He tells her that she can wear it or not, and that he'll be there at eleven either way. On Saturday she wears it.` },
          { does: [new Bond('groom', 'v2_lent_told', 14), new Deed('love', 150), ended('his')], ends: `He comes round, and looks at it. "I thought that she was only tired," he says. He spends the rest of the week going to everybody who was asked, and telling them that he's changed his mind. He won't have it said that it was her.` },
        ] },
      },
    },
    soup: {
      stamp: 'SATURDAY', art: 'door', mood: 'tense', size: 0.6, with: ['pal', 'groom'], broken: '', title: 'He\'d just like to be told',
      words: `{groom.name} is on your step, in a hired suit, with a flower in it. There are two hundred people in the hall round the corner, he says, and they've started on the soup. [did:asked? {bride} told him herself that she wasn't coming, and that she was sorry, and she wouldn't say why.|{bride} isn't coming. She says that somebody has stolen her dress, and she hasn't shed a tear about it.]\n\nHe's been up and down her street, asking. Somebody had seen a car under her window, at two in the morning, and it was a very clean one. "I'm not going to do anything," he says. "I've never hit anybody. I'd just like to be told."\n\n[how:drive? Somebody else saw it at eight, he says, going round to another house with lace hanging out of the back.\n\n|]In the kitchen behind you, {pal} has stopped stirring his coffee.[how:coffee?  He's been in most mornings since you put out that second cup.|]`,
      answers: {
        call: { say: `"{pal}. Come out here."`, hint: `He'd have to say it himself. After that it'd be up to the two of them.`, does: [new Bond('groom', 'v2_lent_step', 6), new Deed('love', 120), ended('flower')], ends: `{pal} comes out, and says that it was for him that she put the dress out of the window. "Are you going to marry her?" asks {groom}. {pal} says that he hasn't liked to bring it up. {groom} takes the flower out of his coat, and doesn't know what to do with it, and gives it to him.` },
        feet: { say: `"She's got cold feet. It happens."`, hint: `He'd go away without knowing. In a year or so somebody else would tell him.`, does: [new Marker('pal', 'small', 'never said who was in the kitchen'), new Deed('love', 120), new Deed('heard', 210), ended('feet')], ends: `He thanks you. He stands there for some time. Then he says that there's a lot of soup, if you haven't eaten.` },
        mine: { say: `"It was my car."`, hint: `It's true. He's got to hit somebody.`, does: [new Health('you', -4), new Bond('pal', 'v2_lent_hit', 20), new Bond('groom', 'v2_lent_ice', 8), new Deed('love', 120), ended('hit')], ends: `He hits you once, and hurts his hand. You get him some ice for it. He sits at your table with {pal}, who passes him the sugar and can't look at him. After a time he says that he'd better go and tell them all to go home.` },
      },
    },

    // -------------------------------------------------------------- he'd to see about a job
    sacks: {
      stamp: 'THE BOOT', art: 'car', mood: 'tense', size: 0.5, with: ['pal', 'asker'], broken: 'gloves', title: 'He\'d thought of everything',
      words: `{le_lead}\n\nThere are five sacks of coin in there, with tickets on them. They're out of the counting room of {them}. {pal} went in by the coal hole at four o'clock this morning, with your car outside, and the engine running. He makes it {haul}.\n\n"I thought of everything," he says. "Somebody's bound to have seen a car. They'll all be out looking for a dirty one."\n\nYou ask him if he'd thought about the number plate.\n\nHe sits down on the kerb. It's some time before he says anything. "I did that as well," he says. "I did it with a toothbrush."`,
      answers: {
        all: { say: `Take it back. All of it, now, by the front door.`, hint: `They'd know whose car it was, because you'd be sitting in it. It goes by your presence.`, goes: [
          { odds: by('presence', 0.36), does: [new Gain('haul', 4), new Standing(1), new Name('honour', 5), ended('back')], ends: `They count it in front of you, twice. It comes to a good deal more than they'd told their boss was gone. Nobody in the room says anything. Then they say that you ought to have the difference, for your trouble, and that you ought to have it now.` },
          { does: [new Health('pal', -14), new Name('honour', 2), new Slight('pal', 'v2_lent_door', 8), ended('hand')], ends: `They count it, and they thank you. Then they ask if {pal} could stay behind for a minute. You wait for him in the car. When he comes out he's holding one hand in the other. He doesn't want to talk about it.` },
        ] },
        half: { say: `Have half of it. You never saw the rest.`, hint: `That's {haul/2} for you. Somebody will have seen that car.`, does: [new Gain('haul', 2), did('half'), new Then('clean', [4, 9])], ends: `You count it out on the kitchen table, with the blinds down. {pal} asks if he can borrow the car on Friday.` },
        out: { say: `"Get it out of there. You never had my car."`, hint: `You'd have had nothing to do with it. The number plate would say something else.`, does: [did('out'), new Slight('pal', 'v2_lent_out', 4), new Then('clean', [4, 9])], ends: `He takes it away on his back. He has to come back four times.` },
      },
    },
    clean: {
      stamp: 'YOUR STREET', art: 'car', mood: 'tense', size: 0.6, with: ['pal', 'asker'], broken: '', title: 'Somebody has come to look at it',
      words: `{asker.name} is standing in your street, looking at your car. He's with {them}. He walks all the way round it, and then he bends down, and looks at himself in the door.\n\n"It's a very clean car," he says.\n\nSomebody went into their counting room the other night, and went off with {haul}. You know who had to see about a job. There's a watchman, but he's an old man, and he'd only seen a car. He couldn't tell them the number. He could only tell them that it was the cleanest one he'd ever seen in his life. So {asker} has been walking about the city ever since, looking at cars. "You'd be surprised," he says, "how few people take the trouble." [how:drive? A patrolman was telling him about yours.|][how:coffee? {pal} is at your kitchen window, behind the curtain, with one of your cups.|]`,
      answers: {
        nice: { say: `"I like to keep it nice."`, hint: `He'd have to believe it, or else do something about it. It goes by your cunning.`, goes: [
          { odds: nice, does: [new Name('cunning', 5), new Learns('you', 'cunning', 0.6), ended('nice')], ends: `He looks at it again, and then at you. He asks what you use. You tell him vinegar, and he writes it down. Nobody else comes, but you've had to polish it every Sunday since, where people can see.` },
          { does: [new Pay('haul'), ended('filthy')], ends: `He asks what you use on it. You don't know. He waits to see if it'll come to you. By the evening you've had to find them {haul}, and they'd like the car as well. They send it back in a month, and it's filthy.` },
        ] },
        pay: { say: `Pay him what was taken.`, cost: 'haul', booked: 'what had been in the boot', hint: `He wouldn't ask you who'd had it. You'd have bought {pal} out of it.`, does: [new Bond('pal', 'v2_lent_paid', 22), new Esteem('asker', 'v2_lent_paid_him', 8), ended('bought')], ends: `He counts it on the bonnet. "I won't ask who had it," says {asker}. Then he tells you who it was. They've known for days, he says. They'd wanted to see what you would do.` },
        name: { say: `Tell him who'd borrowed it.`, hint: `They'd go and see {pal}, and not you. It was {pal}.`, does: [new Health('pal', -28), new Slight('pal', 'v2_lent_named', 32), new Name('honour', -6), ended('named')], ends: `He thanks you. {pal} is in the hospital until the end of the month. He tells everybody there that it was the stairs, and he tells you the same.` },
      },
    },

    // -------------------------------------------------------------- he'd promised to take an old friend home
    chair: {
      stamp: 'THE BOOT', art: 'car', mood: 'plain', size: 0.5, with: ['pal', 'old', 'wife', 'lady'], broken: 'gloves', title: 'It hadn\'t seemed right',
      words: `{le_lead}\n\nIt's {old.name}, in his good coat, with his hands folded. He's dead. It was his heart, {pal} says, at eleven o'clock last night, in the middle of a sentence, in {lady.name}'s armchair. He's been going there every Thursday for nineteen years. His wife, {wife}, thinks that he plays dominoes.\n\n{lady} had sent for {pal}, because he's strong, and doesn't talk. He was to take the old man home, and sit him in his own chair, and then it got light. He'd washed the car first. It hadn't seemed right, the way it was. He's brushed the coat as well, and done up the shoes. "I couldn't have him in the front," says {pal}. "People wave."`,
      answers: {
        home: { say: `Put him in his own chair, while {wife} is at the shops.`, hint: `He'd have died at home, in his sleep. It goes by your nerve, and by how long the queue is.`, goes: [
          { odds: by('nerve', 0.42), does: [did('home'), new Dies('old', 'a bad heart', undefined, { place: 'at home, in his chair' }), new Then('laces', [2, 3])], ends: `You're on your way down the stairs when she comes in at the back. You can hear her telling him what they're asking for fish.` },
          { does: [new Dies('old', 'a bad heart', undefined, { place: 'at home' }), new Slight('wife', 'v2_lent_stairs', 6), ended('stairs')], ends: `She's come back for her purse. You're on the stairs, with one end of him each. {wife} looks at the three of you for a long time. "Mind the wallpaper," she says.` },
        ] },
        dominoes: { say: `Take him to the dominoes, and deal him in.`, hint: `It's where he's supposed to have been. There'd be people to say that they'd seen him.`, does: [did('dominoes'), new Dies('old', 'a bad heart', undefined, { place: 'at the dominoes' }), new Then('laces', [2, 3])], ends: `You sit him by the window, with his hat on, and a good hand in front of him. By noon there are eleven people who'd seen him win.` },
        tell: { say: `Go and tell {wife}, and take your hat off.`, hint: `She'd know where he'd been. She might sooner have it from you than from the street.`, does: [new Dies('old', 'a bad heart', undefined, { place: 'in an armchair' }), new Esteem('wife', 'v2_lent_hat', 12), new Name('honour', 3), ended('green')], ends: `You say where he was. {wife} goes on peeling a potato. "Which chair?" she says. "The green one?" You have to tell her that you don't know. "That was mine," says {wife}. "He told me that he'd sold it."` },
      },
    },
    laces: {
      stamp: 'THE WAKE', art: 'church', mood: 'plain', size: 0.6, with: ['pal', 'wife'], broken: '', title: 'A double bow',
      words: `{old.name} is laid out in the front room, and his wife, {wife}, has got you by yourself in the kitchen. [did:dominoes? Eleven people have told her that he was winning.|She'd talked to him for ten minutes, she says, before she noticed. She'd been quite sharp with him.]\n\nShe shuts the door. "I've tied that man's shoes for him for six years," she says, "since his back went. I do him a single knot. He can't manage a double one." When she went to take his shoes off, there was a double bow in each of them.[how:drive?  She has also heard, from three people, that you drove him round to {pal}'s with a shoe hanging out.|]\n\nShe isn't cross. "So he'd had them off," says {wife}, "and somebody else had done them up. Where was he, on Thursdays?"\n\n{pal}'s in the next room, by the coffin, with a plate of ham, having got an old friend home. He does his own up like that.`,
      answers: {
        lady: { say: `Tell her. He was at {lady.name}'s.`, hint: `She'd know. She'd have to meet {lady} in the street for the rest of her life.`, does: [new Esteem('wife', 'v2_lent_lady', 10), ended('thursdays')], ends: `She sits down. "I used to look forward to Thursdays," says {wife}, after a time. "I had the house to myself." Then she cuts some ham, and puts a cloth over it, and asks if you'd mind taking it round to {lady}.` },
        cards: { say: `"He was at the dominoes."`, hint: `She'd know that it was a lie. She'd know that you'd looked her in the face to tell it.`, does: [new Learns('you', 'discretion', 0.8), new Bond('wife', 'v2_lent_looked', 8), ended('dominoes')], ends: `"Nineteen years," says {wife}, "and he never got any better at it." She opens the door, and goes back in to the others.` },
        pal: { say: `Call {pal} in here.`, hint: `He'd have to tell her himself. He's the one who carried him.`, does: [new Bond('wife', 'v2_lent_eyes', 16, 'pal'), new Bond('pal', 'v2_lent_kitchen_door', 5), ended('eyes')], ends: `He looks at you, and at his shoes. Then he tells her all of it. {wife} doesn't ask about {lady}. She wants to know if somebody had closed his eyes. {pal} says that he'd done it himself, and she takes hold of his hand, and keeps hold of it.` },
      },
    },

    // -------------------------------------------------------------- he'd to fetch something for Sunday
    sunday: {
      stamp: 'THE BOOT', art: 'car', mood: 'light', size: 0.3, with: ['pal', 'child'], broken: 'gloves', title: 'Something for Sunday',
      words: `{le_lead}\n\nThere's a goat in there. It has eaten the rug. {pal} drove out to a farm for it last night, to kill it for Sunday dinner. It was sick all the way home, and that's why he had to wash the car.\n\nThen {child}, his {le_kin}, who's {le_age}, got up in the night and saw it. {child.He} has given it a name. {child.He} has called it {you.first}.\n\nSo now {pal} can't kill it, and he can't take it home either, and the farmer won't have it back. "There are fourteen people coming on Sunday," he says. "I've told them goat." He looks at the goat, and then he looks at you. "I can see what {child.he} means," he says.`,
      answers: {
        dinner: { say: `"It's Sunday dinner. Get it out of my car."`, hint: `Fourteen people would be fed. {child} would have to be told something.`, does: [new Slight('child', 'v2_lent_dinner', 10), new Bond('pal', 'v2_lent_settled', 4), ended('dinner')], ends: `{pal} does it himself, a long way from the house. On Sunday you're asked as well, because it was your car. It's very good. {child} has the potatoes, and doesn't look at anybody.` },
        yard: { say: `It can live in the yard, behind the club.`, cost: 'small', booked: 'hay', hint: `It'd have to be fed. It'd want to know what everybody was doing in there.`, does: [new Bond('child', 'v2_lent_goat', 16), new Bond('pal', 'v2_lent_settled', 6), new Then('raid', [30, 80])], ends: `{child} comes on Saturdays, to see that you're both well.` },
        home: { say: `"It's {child}'s goat. Take it home."`, hint: `They live three floors up. {pal} would never hear the end of it.`, does: [new Bond('child', 'v2_lent_home', 20), new Slight('pal', 'v2_lent_upstairs', 3), ended('escape')], ends: `It lives on the fire escape for two years, and comes in when it rains. On a quiet night you can hear them from the corner, shouting your name, and telling it to get off the bed.` },
      },
    },
    raid: {
      stamp: 'THE CLUB', art: 'bar', mood: 'tense', size: 0.4, with: ['pal'], broken: '', title: 'It had got in from the yard',
      words: `The police came for the club this morning, in at the front and in at the back. They wanted the betting slips, which were in a box under the counter. It would have been two years for somebody. They couldn't find any. The goat that you took in had got loose from the yard, in the night. It had eaten the slips, and most of the box.[how:drive?  The patrolman who held up the traffic for you was one of them, and he asked after it.|] All that {pal} went out for, the night that he had your car, was something for Sunday.\n\nSo nobody's going to prison. But Saturday's winners hadn't been paid, and now there's nothing to say who they are. [how:coffee? {pal}, who's been round for coffee most mornings since, thinks that there were nine.|{pal} thinks that there were nine.] There are sixty-one people in the street outside. Every one of them had the winner, and they all say what a terrible thing it is about the goat.`,
      answers: {
        all: { say: `Pay all sixty-one of them.`, cost: 'big', booked: 'what a goat ate', hint: `Fifty-two of them would be lying. They'd never bet with anybody else.`, does: [new Block(9), new Standing(1), new Name('generosity', 7), ended('sixty')], ends: `It takes until the evening, and some of them come round twice. After that there isn't another book in the quarter that can get a bet.` },
        none: { say: `"It was the goat that had your money."`, hint: `It's true, and it'd cost you nothing. Nine of them would have something to say about it.`, does: [new Block(-7), new Name('generosity', -5), ended('none')], ends: `Somebody throws a cabbage, and the goat eats that as well. Then they go home. There aren't so many of them the next Saturday, or the one after.` },
        priest: { say: `They can have it, if they'll say so to {clergy.named}.`, cost: 'small', booked: 'nine winners', hint: `One at a time, out loud, with the door shut. It might bring the number down.`, does: [new Block(4), new Name('cunning', 4), ended('nine')], ends: `{clergy.named} does it at the card table, with his sleeves rolled up. By six o'clock there are nine of them. Another four have stayed behind, to see him about something else.` },
      },
    },
    gloves: {
      stamp: 'YOUR CAR', art: 'car', mood: 'plain', size: 0.2, title: 'Nobody has come for the gloves',
      words: `It's been a week now, and nobody has come for those gloves. There's nothing in the boot any more. Somebody has been in the night, and seen to that, and shut the lid again. There's a smell of soap. When you ask after {pal.name}, people say that they haven't seen him, and that he'd meant to call on you.`,
      answers: {
        keep: { say: `Keep them for him.`, hint: `He'd come for them when he was ready.`, does: [ended('kept')], ends: `They're still in the car. They're too small for you.` },
        ask: { say: `Take them round, and ask his people what was in it.`, hint: `They might not know. They might think that you do.`, does: [new Slight('pal', 'v2_lent_gloves', 4), ended('asked')], ends: `They hadn't known that he'd had the car. They thank you for the gloves, and nobody asks you to sit down.` },
      },
    },
  },
  memories: {
    v2_lent_coffee: '{who} had two cups out in {yr}, and waited to be told.',
    v2_lent_ten: '{who} found {you} a razor in {yr}, and a suit, and had it all done by ten.',
    v2_lent_picture: '{who} took a picture in {yr} of somebody asleep in the boot of a car.',
    v2_lent_late: '{who} let {you} sleep until noon in {yr}, and said that there hadn\'t been any trouble.',
    v2_lent_nod: '{who} nodded to a judge in {yr}, and that was thirty days less.',
    v2_lent_shoes: '{who} sat at the back of the court in {yr}, and looked at the floor, and let {you} have the thirty days.',
    v2_lent_stood: '{who} stood up in court in {yr}, and was fined for lending {you} the car.',
    v2_lent_back: '{who} took a wedding dress back in {yr}, after {you} had washed a car for it.',
    v2_lent_told: '{who} came round in {yr}, before the wedding, and told {you} where the dress was.',
    v2_lent_told_him: '{who} went and told somebody in {yr} where the dress was, and it was the wrong somebody.',
    v2_lent_step: '{who} called somebody out on to the step in {yr}, so that {you} could be told.',
    v2_lent_feet: '{who} said on the step in {yr} that it was only cold feet, and knew better.',
    v2_lent_kitchen: '{who} was in the kitchen in {yr}, the whole time, stirring some coffee.',
    v2_lent_hit: '{who} was hit on the step in {yr}, once, on somebody else\'s account.',
    v2_lent_ice: '{who} went and got some ice in {yr}, for the hand that had done the hitting.',
    v2_lent_door: '{who} took it all back in {yr}, by the front door, and took {you} along.',
    v2_lent_out: '{who} had never lent anybody a car, in {yr}, and said so four times.',
    v2_lent_paid: '{who} paid for what was in the boot in {yr}, and never told {you}.',
    v2_lent_paid_him: '{who} paid up in {yr}, on the bonnet of a car, and wasn\'t asked who for.',
    v2_lent_named: '{who} told them in {yr} who had borrowed the car.',
    v2_lent_stairs: '{who} was on the stairs in {yr}, with one end of somebody.',
    v2_lent_hat: '{who} came in {yr} to say where he had died, with a hat in both hands.',
    v2_lent_lady: '{who} was asked at a wake in {yr} about Thursdays, and told {you}.',
    v2_lent_looked: '{who} looked {you} in the face in {yr}, and said that it was the dominoes.',
    v2_lent_eyes: '{who} had closed his eyes for him, in {yr}, and brushed his coat.',
    v2_lent_kitchen_door: '{who} called {you} into a kitchen in {yr}, and stayed while it was said.',
    v2_lent_dinner: '{who} had the goat for Sunday dinner in {yr}.',
    v2_lent_settled: '{who} knew what to do about a goat in {yr}.',
    v2_lent_goat: '{who} found a goat somewhere to live in {yr}. It had the same name.',
    v2_lent_home: '{who} said in {yr} that the goat could come home.',
    v2_lent_upstairs: '{who} said in {yr} that the goat could live on the third floor, with {you}.',
    v2_lent_gloves: '{who} came round in {yr} with a pair of gloves, and asked the family what had been in the car.',
  },
  after: (s) => ({
    late: 'A judge once slept until noon in the boot of {you}\'s car, and the whole court was sent home.', nod: 'A judge once came to court by way of the boot of {you}\'s car.', shoes: 'A judge once came to court by way of the boot of {you}\'s car, and never forgot it.', stood: '{you} was once fined for lending somebody a car. The judge had been in the boot of it.',
    married: 'There was once a wedding dress in the boot of {you}\'s car, and it went back.', wore: 'There was once a wedding dress in the boot of {you}\'s car, and the groom came and got it.', his: 'There was once a wedding dress in the boot of {you}\'s car, and the groom told two hundred people that he had changed his mind.',
    flower: 'There was once a wedding dress in the boot of {you}\'s car, and the wrong one of them wore the flower.', feet: 'There was once a wedding dress in the boot of {you}\'s car, and two hundred people had soup.', hit: '{you} was once hit by a bridegroom, and got him some ice for it.',
    back: '{you} once took back what had been stolen from a counting room, and there was more of it than there should have been.', nice: '{you} was once very nearly caught for having a clean car.', filthy: '{you} was once caught for having a clean car.', bought: '{you} was once caught for having a clean car, and paid.',
    green: 'An old man once died in the wrong armchair, and {you} went to tell his wife.', thursdays: 'An old man once died in the wrong armchair, and his wife sent some ham round.', dominoes: 'An old man once died in the wrong armchair, and {you} told his wife that it was the dominoes.', eyes: 'An old man once died in the wrong armchair, and was taken home in the boot of {you}\'s car.',
    dinner: 'There was once a goat with the same name as {you}, for a few days.', escape: 'There was once a goat with the same name as {you}, and it lived on a fire escape.', sixty: 'A goat once ate the club\'s betting slips, and {you} paid everybody who said that they had won.', nine: 'A goat once ate the club\'s betting slips, and {clergy.named} was sent for.', none: 'A goat once ate the club\'s betting slips, and {you} blamed the goat.',
  } as Record<string, string>)[String(s.x.ended)],
});
