// The choir. The hardest man in the player's crew can sing, and the church has found out. He'd like to do it, on Good Friday or on Christmas
// Eve, by himself, at the front, and there's a job on for the same night that nobody else is strong enough for. In the first row is the widow
// of somebody he really killed, if the city has one. When he opens his mouth she stands up, to say so, and everybody behind her thinks that
// it's time to stand. A month later somebody does an impression of him in a bar.
import { Block, Bond, Dread, Esteem, Gain, Health, Heat, Learns, Name, Owes, Slight, Standing } from '../../../../cards/results';
import '../../../../cards/family/card';
import { dayOf } from '../../../../calendar';
import { addWords } from '../../../../cards/say';
import type { Stage } from '../../../../cards/stage';
import { NotePart, PersonPart, SumPart } from '../../../../directors/parts';
import { askedOf } from '../../../../scenekit';
import { numberWord } from '../../../../text';
import { scuffle } from '../../../../threads/rivalry';
import { age, isAlive, P } from '../../../../world';
import { free, me, mine, yearOf, type Ctx, type Person, type World } from '../../../kit';
import { by, christian, DeadPart, notIn, Only, stranger, sum } from '../../cast';
import { Marks, runOf, said, Story, Then } from '../../kit';
import { Jailed } from '../../results';

// ---------------------------------------------------------------- the night

/** Easter Sunday, by the usual sum. */
const easter = (y: number) => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return dayOf(y, Math.floor(n / 31) - 1, (n % 31) + 1);
};
/** Good Friday, or Christmas Eve: whichever is next. */
const nights = (y: number): [string, number][] => [['easter', easter(y) - 2], ['christmas', dayOf(y, 11, 24)], ['easter', easter(y + 1) - 2]];
const next = (w: World) => nights(yearOf(w.day)).find(([, d]) => d >= w.day + 14)!;
const CATHOLIC = ['italian', 'irish', 'puertorican', 'dominican', 'colombian'];
const oneFaith = (a: Person, b: Person) => christian(a) && christian(b) && CATHOLIC.includes(a.heritage) === CATHOLIC.includes(b.heritage);

// ---------------------------------------------------------------- the people

const ours = (w: World, p: Person) => p.outfitId !== null && p.outfitId === mine(w)?.id && stranger(w, p);
const killed = (w: World, by: Person, one: Person | undefined) => !!one && one.died !== undefined && one.killer === by.id;
const mourns = (w: World, by: Person, p: Person) => [P(w, p.spouse), ...(p.exSpouses ?? []).map((id) => P(w, id))].find((q) => killed(w, by, q));
const hers = (w: World, p: Person, hard: Person) => p.sex === 'f' && p.outfitId === null && p.houseId !== hard.houseId && p.id !== hard.spouse && stranger(w, p) && oneFaith(p, hard);
const widows = (w: World, hard: Person) => Object.values(w.people).filter((p) => free(w, p) && age(w, p) >= 20 && hers(w, p, hard) && mourns(w, hard, p));
const many = (s: Stage) => numberWord(Math.min(12, s.p('hard')?.kills ?? 2));
const feast = (s: Stage, a: string, b: string) => (s.x.night === 'easter' ? a : b);
addWords({
  ch_day: (s) => feast(s, 'Good Friday', 'Christmas Eve'), ch_many: many,
  ch_when: (s) => { const y = yearOf(s.w.day) - yearOf(s.p('lost')?.died ?? s.w.day); return y < 1 ? 'this year' : y < 2 ? 'last year' : `in ${yearOf(s.w.day) - y}`; },
  ch_soon: (s) => { const n = Math.round((Number(s.x.on ?? s.w.day) - s.w.day) / 7); return n < 2 ? 'less than two weeks' : `${numberWord(n)} weeks`; },
});

// ---------------------------------------------------------------- what comes next

const before = (chapter: string, days: number) => (s: Stage) => { const r = runOf(s.w, s.x.run); if (r) { r.next = chapter; r.day = Math.max(s.w.day + 1, Number(s.x.on ?? s.w.day) - days); } };
const job = (as: string) => new Marks('job', as), sang = (as: string) => new Marks('sang', as);
const laughs = new Then('laugh', [18, 40]);
/** What people call him now, though not to him. */
const called = (s: Stage) => { const p = s.p('hard'); if (isAlive(p) && !p.nick) { p.nick = 'the Choirboy'; p.nickWhy = `${yearOf(s.w.day)}: he sang by himself, in front of everybody`; } };
const caught = new Jailed('boy', 2, 'breaking into a warehouse');

const PRIEST = '"I came in by the side door on Monday, at six in the morning," says {priest}, "and there was somebody singing. I thought that I\'d died. Then I saw who it was, and I was sure of it."';
const JOB = 'The two of you have a job on that night. There\'s a warehouse by the river with one night watchman, and on {ch_day} it hasn\'t got one. The shutter weighs what a horse weighs, and {hard} can lift it by himself.';

export const CHOIR = new Story('v2_s_choir', {
  name: 'The choir', about: 'The hardest man in your crew has a beautiful voice, and the church has found out.', small: true,
  years: [1920, 2019], rests: 50, first: 'asks', needs: ['an outfit'],
  cast: {
    night: new NotePart(({ w }) => next(w)[0]), on: new NotePart(({ w }) => next(w)[1]),
    soon: new Only(({ w }) => next(w)[1] - w.day <= 75),
    hard: new PersonPart({ sex: 'm', life: true, age: [26, 74], also: (p, { w }) => ours(w, p) && p.rank !== 'boss' && christian(p) && p.first !== me(w).first && p.kills > 0, better: (p, { w }) => (1 + p.kills * p.kills) * (widows(w, p).length ? 12 : 1) * (1 + p.rep.menace / 25) }),
    priest: new PersonPart({ life: false, age: [30, 88], roles: ['priest'], also: (p, { w }, so) => oneFaith(p, P(w, Number(so.hard))!) && p.first !== P(w, Number(so.hard))!.first, better: (p, { w }, so) => (p.heritage === P(w, Number(so.hard))!.heritage ? 8 : 1) * (p.last === P(w, Number(so.hard))!.last ? 0.05 : 1) }),
    widow: new PersonPart({ sex: 'f', life: false, age: [20, 95], also: (p, { w }, so) => { const h = P(w, Number(so.hard))!; return hers(w, p, h) && (age(w, p) >= 45 || !!mourns(w, h, p)); }, better: (p, { w }, so) => (mourns(w, P(w, Number(so.hard))!, p) ? 1e5 : 1) }),
    lost: new DeadPart((p, { w }, so) => { const h = P(w, Number(so.hard)), v = P(w, Number(so.widow)); return !!h && !!v && mourns(w, h, v)?.id === p.id; }, { optional: true }),
    boy: new PersonPart({ sex: 'm', life: true, age: [18, 60], also: (p, { w }, so) => ours(w, p) && p.rank !== 'boss' && notIn('hard')(p, { w } as Ctx, so) && p.first !== P(w, Number(so.hard))!.first, better: (p, { w }) => (age(w, p) < 32 ? 12 : 1) }),
    joker: new PersonPart({ life: true, age: [18, 80], also: (p, { w }, so) => ours(w, p) && p.rank !== 'boss' && notIn('hard', 'boy')(p, { w } as Ctx, so) && ![so.hard, so.boy].some((k) => P(w, Number(k))!.first === p.first), better: (p) => (p.traits.includes('joker') ? 20 : 1) }),
  },
  later: {
    made: new NotePart((_c, so) => (so.lost !== undefined && so.lost !== '' ? 'yes' : 'no')), some: new NotePart(({ w }, so) => ((P(w, Number(so.hard))?.kills ?? 0) > 1 ? 'yes' : 'no')),
    bed: new NotePart(({ w }, so) => (P(w, Number(so.lost))?.sex === 'f' ? 'wife' : 'husband')),
    loot: new SumPart(({ w }) => askedOf(w, me(w), 420)), small: sum(30),
  },
  // what he has said yes to decides what the night is
  doors: { night: (s) => (s.x.job === 'boy' ? 'song' : s.x.job === 'none' ? 'row' : 'truck') },
  chapters: {
    asks: {
      stamp: 'THE CLUB', art: 'table', mood: 'tense', size: 0.5, with: ['hard', 'priest', 'boy'], meets: ['joker'], title: ['Six in the morning', 'He\'d told him to ask you'],
      words: [
        `You're having lunch at the club with {hard.name}, and he's cutting up a chop. [some:yes? People say that he's killed {ch_many}, and the ones who put it higher say so in another street.|People say that he has killed somebody, and they say it in another street.] {priest.name}, who's {clergy.hard}, comes in, and walks straight up to the table.\n\n${PRIEST} He'd like {hard} to sing on {ch_day}, at eight o'clock, by himself, from the front. It's {ch_soon} away.\n\nThe knife has stopped. At the next table {joker.name} makes a noise, and {hard} turns his head and looks. "Crumb," says {joker}, and holds it up.\n\n"I told him to ask you," says {hard}. His ears are red. ${JOB}`,
        `"He says that I've got to ask you," says {priest.name}. He's {clergy.hard}, and he has walked into the club in the middle of lunch. He means {hard.name}, who's sitting beside you with his mouth full. [some:yes? People say that {hard}'s killed {ch_many}. They look to see where he's sitting first.|People say that {hard} has killed somebody. They look to see where he's sitting first.]\n\n${PRIEST} He wants him on {ch_day}, at eight o'clock, by himself, from the front. It's {ch_soon} away.\n\nNobody in the room is chewing. {joker.name}, at the next table, has got something in {joker.his} throat, and {hard} waits until {joker.he} has swallowed it. "I don't mind," he tells his plate.\n\n${JOB}`,
      ],
      answers: {
        sing: { say: `"He'll be there. Somebody else can do the shutter."`, hint: `{boy.name} could do it with a jack. He's never had to do it with a jack.`, does: [job('boy'), new Bond('hard', 'v2_choir_let', 18), before('widow', 6)], ends: `"All right," says {hard}. He goes back to the chop. He gets as far as putting some in his mouth, and then he puts his fork down and asks {priest} what people wear.` },
        off: { say: `"He'll be there. The warehouse can wait a year."`, hint: `There's {loot} in it for you, and something for everybody else, and you'd have to tell them why there isn't.`, does: [job('none'), new Bond('hard', 'v2_choir_let', 20), new Slight('boy', 'v2_choir_off', 7), new Slight('joker', 'v2_choir_off', 5), new Standing(-4), before('widow', 6)], ends: `You tell them that afternoon. {boy.name} has already spent his. "For a hymn?" he says, and then he sees who's in the doorway, and says that he likes a hymn.` },
        work: { say: `"He's working that night."`, hint: `It'd go like clockwork, with him. He won't argue with you, and he won't ask again.`, does: [job('hard'), new Slight('hard', 'v2_choir_no', 7), before('night', 0)], ends: `"That's right," says {hard}. "I'm working." {priest} says that he's sorry to hear it, and looks at you, and not at him.\n\nHe finishes the chop. He finishes the fat as well, and he always leaves that.` },
        now: { say: `"Let's hear it, then. Now."`, hint: `Everybody would know by supper, and the worst of it would be over. Or he'd get up and go. It goes by your presence.`, goes: [
          { odds: by('presence', 0.34), does: [job('boy'), new Bond('hard', 'v2_choir_let', 22), new Block(3), new Learns('you', 'presence', 0.5), before('widow', 6)], ends: `He looks at the ceiling, and he does two lines. The cook comes out with a pan in his hand. Somebody at the bar, who has owed you for a month, comes over and pays.\n\n"It goes up, after that," says {hard}. He picks up his knife. {boy.name} will have to do the shutter, with a jack.` },
          { does: [job('hard'), new Slight('hard', 'v2_choir_now', 12), before('night', 0)], ends: `He wipes his mouth. He folds the napkin in four, and puts it beside the plate, and goes out, and he doesn't slam the door.\n\n"I'm working that night," he tells {priest} on the pavement. It takes the rest of you some time to start talking.` },
        ] },
      },
    },

    // -------------------------------------------------------------- the first row
    widow: {
      stamp: 'YOUR FRONT DOOR', art: 'door', mood: 'tense', size: 0.5, with: ['widow', 'hard'], broken: 'laugh', title: 'The end of the first row',
      words: [
        ['made:yes', `{widow.name} would like to know if it's true about {ch_day}. She won't come in. She's {widow.age}, and {hard} killed her {bed}, {lost.name}, {ch_when}. She says it to you on the doorstep, the way that you'd tell somebody the time.\n\n"I've had the end of the first row since the funeral," she says. "I'm not moving for him. It's as near to him as you are to me."\n\nShe doesn't know what she'll do when he opens his mouth. She might get up. She might say it, in front of all of them, with the doors shut. She thought that she'd tell somebody beforehand, she says, in case she had an accident.`],
        `{widow.name} would like to know if it's true about {ch_day}. She won't come in. She's {widow.age}, and years ago she was at her window one night when {hard} came up the street. She saw him stop at the tap in the yard, and wash his shoes. In the morning everybody was talking about somebody who was dead. She's never told anyone.\n\n"I sit at the end of the first row," she says. "It's as near to him as you are to me."\n\nShe doesn't know what she'll do when he opens his mouth. She might get up. She might say it, in front of all of them, with the doors shut. She thought that she'd tell somebody beforehand, she says, in case she had an accident.`,
      ],
      answers: {
        safe: { say: `"Do what you like. Nobody will touch you."`, hint: `You'd be giving his word for him, and he hasn't been asked. She'd hold you to it.`, does: [new Marks('word', 'safe'), new Bond('widow', 'v2_choir_safe', 14), new Name('honour', 4), before('night', 0)], ends: `She looks at you to see if you mean it, and she takes her time. "And afterwards?" she says. You tell her that you mean afterwards.\n\n"Well," says {widow}. "Then I'd better think of what to say."` },
        home: { say: `Ask her to stay at home that night.`, hint: `He'd have an easier time of it. It's her church, and she's asked for less than anybody.`, does: [new Marks('word', 'home'), new Slight('widow', 'v2_choir_home', 9), before('night', 0)], ends: `"I see," says {widow}. She does up her gloves. "He comes in, and I stay out."\n\nShe doesn't say that she won't. At the corner she stops to talk to somebody, and they both look round at your door.` },
        tell: { say: `Tell {hard} that she'll be there.`, hint: `He'd go up there knowing it, or he wouldn't go up. She hasn't asked you to keep it quiet.`, does: [new Marks('word', 'told'), new Dread('widow', 'v2_choir_told', 7), before('night', 0)], ends: `He's shining his shoes when you tell him. He does the left one again.\n\n"Which end?" says {hard}. You tell him the left, from where he'll be standing. "I know who she is," he says. He asks you if she's been keeping well.` },
      },
    },

    // -------------------------------------------------------------- he sings, and somebody else is doing the shutter
    song: {
      stamp: 'TWO MINUTES TO EIGHT', art: 'church', mood: 'dark', size: 0.7, with: ['hard', 'widow', 'boy', 'priest'], broken: 'laugh', meets: ['joker'], title: 'Everybody has left a space',
      words: `The church is full, and people are standing at the back. {hard.name} is at the front by himself, in a collar that's too small. He'll have no organ. Everybody here knows what he is, and nobody has sat within two places of anybody who works with him. [word:home? The end of the first row's empty, and he keeps looking at it.|{widow.name} is at the end of the first row, in black, with her bag on her knees.]\n\nSomebody gets into the pew beside you, out of breath. It's {joker.name}. The jack has slipped. The shutter's down, and {boy.name} is on the wrong side of it, and there's a car that goes by at a quarter past. It wants somebody who can lift it. It wants {hard}.\n\n{priest} nods to him. {hard} opens his mouth.`,
      answers: {
        fetch: { say: `Get up, and fetch {hard} out.`, hint: `He'd come if you told him to. {boy} would be out by ten past, and so would the goods. Nobody would ever ask {hard} to sing again.`, does: [sang('no'), new Gain('loot'), new Slight('hard', 'v2_choir_fetched', 18), new Owes('boy', 'v2_choir_shutter', 16), new Standing(3), laughs], ends: `You go up the middle, and it's a long way. He sees you coming, and shuts his mouth, and follows you out in the collar.\n\nHe lifts the shutter with one hand. {boy} comes out from under it on his stomach. "How did it go?" says {boy}.` },
        wait: { say: `Let him finish.`, hint: `It's four minutes, and then you'd have to get there. {boy} would be sitting in the dark, listening for that car.`, does: [new Bond('hard', 'v2_choir_heard', 14), called, sang('yes')], goes: [
          { when: 'word:home', does: [new Marks('stood', 'no'), (s) => { if (s.rng.chance(0.5)) { caught.run(s); new Marks('fate', 'caught').run(s); } else { new Gain('loot', 0.3).run(s); new Marks('fate', 'out').run(s); } }, laughs], ends: `He sings it to the empty place. Nobody coughs. Behind you somebody has got hold of the sleeve of a person that they haven't spoken to since a wedding. When it's over people don't know what to do, and then they all look at the place as well.\n\nYou're at the warehouse by twenty past eight. [fate:caught? So is the car, and they've got {boy} in the back of it. He looks the other way when he sees you, so that they won't.|{boy} has got out by the skylight, with one crate, and he has left most of his trousers up there.]` },
          { does: [new Marks('stood', 'yes'), (s) => { if (s.rng.chance(0.55)) { caught.run(s); new Marks('fate', 'caught').run(s); } else { new Gain('loot', 0.3).run(s); new Marks('fate', 'out').run(s); } }, new Block(4), laughs], ends: `{widow} gets up. She stands there with her back to everybody, and her mouth open. The people behind her think that it's time to stand, so they do, and then the whole church does, all the way to the doors.\n\nHe doesn't see why. He only sees them get up. He goes on to the end of it.\n\nYou're at the warehouse by twenty past eight. [fate:caught? So is the car, and they've got {boy} in the back of it. He looks the other way when he sees you, so that they won't.|{boy} has got out by the skylight, with one crate, and he has left most of his trousers up there.]` },
        ] },
        go: { say: `Let him sing, and go yourself.`, hint: `You're not {hard}. There'd be you, and {joker}, and a jack that slips. It goes by your nerve, and you'd never know what it had sounded like.`, does: [sang('yes'), new Marks('missed', 'yes'), called], goes: [
          { odds: by('nerve', 0.36), does: [new Owes('boy', 'v2_choir_shutter', 24), new Gain('loot', 0.5), new Marks('fate', 'out'), new Marks('stood', 'yes'), laughs], ends: `You get it up as far as your knee, and {boy} comes out from under it sideways. Something in your back goes, and you hear it.\n\n"They all stood up," {hard} tells you, afterwards. "In the middle. {widow.name} [word:home? came in late, and stood up, and then they all did.|started it.]" He's told you twice more before you've sat down. "Where were you?" he says.` },
          { does: [caught, new Health('you', -14), new Heat(10), new Marks('fate', 'caught'), new Marks('stood', 'yes'), new Slight('hard', 'v2_choir_missed', 6), laughs], ends: `You get it up as far as your ankle, twice. {boy} puts his hand out, and you get hold of it, and then there are lights along the wall. {joker} pulls you off.\n\n"They all stood up," {hard} tells you, afterwards. "I looked for you."` },
        ] },
      },
    },

    // -------------------------------------------------------------- he sings, and nobody is anywhere else
    row: {
      stamp: 'EIGHT O\'CLOCK', art: 'church', mood: 'dark', size: 0.7, with: ['hard', 'widow', 'priest'], broken: 'laugh', title: [['word:home', 'Somebody comes in late'], 'Somebody gets up'],
      words: [
        ['word:home', `The church is full, and people are standing at the back. {hard.name} is at the front by himself, in a collar that's too small. He'll have no organ. Everybody here knows what he is. The end of the first row's empty, and people have been careful not to sit in it.\n\n{priest} nods to him. He opens his mouth, and the big door bangs.\n\nIt's {widow.name}, whom you asked to stay at home. She comes all the way up the middle, in black, and you can hear every step. She gets to the first row. She doesn't sit down in it. She turns round, so that she's got her back to him, and she looks at all of you.\n\nYou're on the end of the second row. You could touch her.`],
        `The church is full, and people are standing at the back. {hard.name} is at the front by himself, in a collar that's too small. He'll have no organ. Everybody here knows what he is, and nobody has sat within two places of anybody who works with him.\n\n{priest} nods to him. He opens his mouth, and at the end of the first row {widow.name} gets up.\n\nShe puts her bag down on the seat. [word:safe? She finds you, to see if you still mean it.|{hard} is looking at her. He's known for days that she'd be there.] Then she turns round, so that she's got her back to him, and she looks at all of you.\n\nYou're on the end of the second row. You could touch her.`,
      ],
      answers: {
        stand: { say: `Stand up, too.`, hint: `People would think that they'd missed something, and get up as well. She'd be one of four hundred, and she hasn't said it yet.`, does: [sang('yes'), new Marks('stood', 'yes'), called, new Bond('hard', 'v2_choir_stood', 16), new Slight('widow', 'v2_choir_drowned', 13), new Name('cunning', 3), new Block(3), laughs], ends: `You get up, and the row behind you gets up, and then they're all on their feet, to the doors. {widow} has got her mouth open. {hard} thinks that it's for him, and he begins.\n\nShe doesn't sit down until the end. By then somebody's crying, and she looks to see who it is, and it's {joker.name}.` },
        let: { say: `Let her say it.`, hint: `She'd say what he did, in front of everybody who knows it. He'd be standing there. He might not sing, after that, and he might not stop at that.`, goes: [
          { when: 'word:told', does: [sang('yes'), new Marks('stood', 'no'), called, new Bond('widow', 'v2_choir_said', 18), new Name('honour', 4), new Bond('hard', 'v2_choir_let_her', 6), laughs], ends: [['made:yes', `"{lost.name}," says {widow}. She says how old {lost.he} was, and what {lost.he} did for a living, and she picks up her bag and sits down.\n\n{hard} waits until she's comfortable. Then he sings it, to her end of the row. He gets two of the words wrong. She tells him so at the door.`], `"He washed his shoes," says {widow}. Nobody asks her what she means. She picks up her bag and sits down.\n\n{hard} waits until she's comfortable. Then he sings it, to her end of the row. He gets two of the words wrong. She tells him so at the door.`] },
          { does: [sang('no'), new Bond('widow', 'v2_choir_said', 22), new Name('honour', 5), new Slight('hard', 'v2_choir_let_her', 14), new Block(2, -3), laughs], ends: [['made:yes', `"{lost.name}," says {widow}. She says how old {lost.he} was, and what {lost.he} did for a living, and she picks up her bag and sits down.\n\nThere isn't a sound. {hard} stands there with his mouth open for as long as the hymn would have taken. Then he goes and sits down as well, and {priest} reads something.`], `"He washed his shoes," says {widow}. Nobody asks her what she means. She picks up her bag and sits down.\n\nThere isn't a sound. {hard} stands there with his mouth open for as long as the hymn would have taken. Then he goes and sits down as well, and {priest} reads something.`] },
        ] },
        arm: { say: `Take her arm, and walk her out.`, hint: `He'd be able to sing. She'd go, if you did it kindly, and everybody would see who'd done it.`, does: [sang('yes'), new Marks('stood', 'no'), called, new Bond('hard', 'v2_choir_heard', 10), new Slight('widow', 'v2_choir_arm', 20), new Block(-4, 4), laughs], goes: [
          { when: 'word:safe', does: [new Name('honour', -9)], ends: `"You said that nobody would," says {widow}. She doesn't say it loudly. She lets you take her out.\n\nYou can hear him from the steps, with the door shut, and so can she. After the second verse she asks you if you'd mind going back in, so that she can listen to it by herself.` },
          { does: [new Name('honour', -3)], ends: `She comes. She's got a very thin arm. You can hear him from the steps, with the door shut, and so can she.\n\nAfter the second verse she asks you if you'd mind going back in, so that she can listen to it by herself.` },
        ] },
      },
    },

    // -------------------------------------------------------------- he's working
    truck: {
      stamp: 'TEN PAST EIGHT', art: 'car', mood: 'dark', size: 0.6, with: ['hard', 'priest'], broken: 'laugh', meets: ['joker'], title: 'It\'s flat',
      words: `He had the shutter up by five to eight, and he held it with his shoulder until the last crate was out. Nobody said a word, and nobody saw you. There's {loot} in it for you, in the back of the truck, and {hard.name} is driving.\n\nIt's {ch_day}, and there isn't a soul about. He doesn't go the way that you told him to. He stops across the street from the church, and turns the engine off, and opens the window.\n\nThey're all in there. {priest.name} is singing it himself. "He's flat," says {hard}. He listens to some more of it. "He's going to have trouble," he says, "when it goes up."\n\nThe truck's got somebody else's name on the side. There's a policeman on the corner, with his back to you.`,
      answers: {
        drive: { say: `"Drive, {hard}."`, hint: `You'd get it all home. He'd hear about how it went, from people who were there.`, does: [sang('asked'), new Gain('loot'), new Standing(4), new Slight('hard', 'v2_choir_drive', 9), laughs], ends: `He shuts the window, and he drives. He goes exactly the way that you told him to, and he stops at every light.\n\nWhen it's all been counted you hold out his share. He puts it in his pocket. The envelope goes into the box at the church on Sunday, and {priest} asks you if you know anything about it.` },
        inn: { say: `"Go on, then. I'll mind the truck."`, hint: `He'd have to walk in late, in his working clothes. You'd be sitting outside for a quarter of an hour with a truckful of somebody else's crates.`, does: [sang('yes'), new Marks('stood', 'no'), called, new Bond('hard', 'v2_choir_truck', 26)], goes: [
          { odds: by('discretion', 0.42), does: [new Gain('loot'), laughs], ends: `He stands just inside the door, and he joins in. {priest} hears it, and stops. You can see them through the doorway, all turning round, one row after another.\n\nThe policeman has turned round too. He crosses over to the truck. "Who's that?" he says. You say that you don't know. He takes his cap off, and stands there beside you until it's finished.` },
          { does: [new Heat(16), laughs], ends: `He stands just inside the door, and he joins in. {priest} hears it, and stops. You can see them through the doorway, all turning round, one row after another.\n\nThe policeman turns round as well. He reads the name on the truck. He knows the people it belongs to, he tells you, and he didn't know that they worked on {ch_day}. You have to leave him the truck.` },
        ] },
        here: { say: `"Sing it here. I'm listening."`, hint: `Nobody would know but you. It's very quiet in the street.`, does: [sang('here'), new Bond('hard', 'v2_choir_truck', 16)], goes: [
          { odds: 0.62, does: [new Gain('loot'), laughs], ends: `He looks straight ahead, through the windscreen, with both hands on the wheel. By the second line there's a light on across the street, and then there are four.\n\nThe policeman doesn't look round. He's stopped swinging his stick. You get it all home, and neither of you says anything about it, and at your door {hard} says, "You don't have to tell people."` },
          { does: [new Gain('loot', 0.4), new Heat(9), laughs], ends: `By the second line there's a light on across the street, and then there are four, and somebody leans out and shouts for more. The policeman comes over to see what it is.\n\n{hard} hits the kerb, getting away, and some of it goes over the tailboard. You can hear it going, all down the hill. "I hadn't finished," says {hard}.` },
        ] },
      },
    },

    // -------------------------------------------------------------- the difficulty
    laugh: {
      stamp: 'THE BAR', art: 'bars', mood: 'tense', size: 0.6, with: ['hard', 'joker'], meets: ['boy'], title: 'Somebody does him',
      words: `{joker.name} is standing on a chair, doing {hard.name}. [sang:yes? {joker.He}'s got the collar, and the chin, and a beer bottle for the high part.|][sang:no? {joker.He}'s got his mouth open, and nothing's coming out of it.|][sang:asked? {joker.He}'s doing the lunch. "I told him to ask you," {joker.he} says, to a chop.|][sang:here? {joker.He}'s got a steering wheel, made out of a tray. Somebody on that street must have talked.|] People are holding on to one another. Then the ones who are facing the door stop.\n\n{hard} is in the doorway. You don't know how much he's seen. [stood:yes? He's told everybody about it, how they all got up for him.|] [swept:yes? Ever since {widow.name} said it, somebody has been sweeping her front step before she's up, and she has asked you to tell him to stop.|] [job:none? It cost the rest of them a warehouse, that hymn.|] [fate:caught? {boy.name} got two years that night, while it was going on, and there are people here who think that that isn't funny either.|] {joker} hasn't seen him. {joker.He} takes a bow.\n\nIt's gone quiet. {joker} turns round, and nearly falls off the chair. {hard} isn't looking at {joker.him}. He's looking at you.`,
      opens: [new Marks('sang', (s) => (s.x.sang === undefined ? (s.x.job === 'hard' ? 'asked' : 'yes') : String(s.x.sang))), new Marks('swept', (s) => (s.holds(said('row:let')) && isAlive(s.p('widow')) ? 'yes' : 'no'))],
      answers: {
        does: { say: `"{joker} does it again. In church, by {joker.self}."`, hint: `It'd be fair, and people would remember it. {joker} can't sing at all.`, does: [new Slight('joker', 'v2_choir_solo', 11), new Bond('hard', 'v2_choir_even', 8), new Block(3)], ends: `They fill the place on the Sunday. They're sitting on the stairs. {joker} gets through one verse, and it's terrible, and {joker.he}'s holding on to the rail.\n\nNobody laughs. {hard}'s in the first row, at the end, and he's looking along it to see. When it goes up he has to help {joker.him}.` },
        hit: { say: `Look at the wall.`, hint: `He'd settle it himself. Nobody would ever do it again, and somebody would have to clean up.`, goes: [
          { odds: 0.6, does: [(s) => { const a = s.p('hard'), b = s.p('joker'); if (isAlive(a) && isAlive(b)) { scuffle(s.c, a, b, true); scuffle(s.c, a, b, true); } }, new Block(0, 5), new Slight('joker', 'v2_choir_wall', 12)], ends: `He lifts {joker} down first, quite gently, and puts the chair back where it goes. It's a good wall. There's a calendar on it.\n\n{joker} talks out of one side of {joker.his} mouth now. It would make a very good impression of somebody, and nobody has ever done it.` },
          { does: [new Dread('joker', 'v2_choir_wall', 14), new Slight('hard', 'v2_choir_nothing', 5)], ends: `Nothing happens. After a time you have to look round. {hard} has got hold of the bottle. He's showing {joker} where the breath goes.\n\n"You were flat," he says. {joker} is nodding, and nodding. {joker.He} hasn't been able to eat since.` },
        ] },
        away: { say: `"{joker}, go and see how the river is. Until next month."`, hint: `It'd be out of his sight, and it'd cool. You'd have shown everybody that you were afraid of what he'd do.`, does: [new Owes('joker', 'v2_choir_river', 14), new Block(-2), new Standing(-2)], ends: `{joker} goes out by the kitchen, in somebody else's coat. {hard} sits down in {joker.his} place, and finishes {joker.his} beer.\n\n"I wouldn't have done anything," he says. There's nobody at that end of the bar any more. "Would I?" says {hard}.` },
        laugh: { say: `Laugh.`, hint: `It was funny. Everybody would do what you did, and then it'd be up to him. It goes by your presence.`, goes: [
          { odds: by('presence', 0.42), does: [new Bond('hard', 'v2_choir_laughed', 14), new Bond('joker', 'v2_choir_laughed', 14), new Learns('you', 'presence', 0.6), new Block(4)], ends: `You laugh, and it's very loud, by itself. Then somebody else does. {hard} comes across the room, and people move their glasses.\n\n"The chin's wrong," he tells {joker}. He gets up on the chair, and shows {joker.him} the chin. It holds him, but you can hear it thinking about it.` },
          { does: [new Slight('hard', 'v2_choir_laughed_at', 24), new Slight('joker', 'v2_choir_wall', 4), new Block(-3)], ends: `You laugh, and you're the only one who does. {hard} nods, two or three times. He says goodnight to the barman, by name.\n\n[sang:yes? {priest.name} asks you on Sunday where he is.|{priest.name} asks you on Sunday if he's ill.] It's a month before {hard} says anything to you that isn't about work.` },
        ] },
      },
    },
  },
  memories: {
    v2_choir_let: '{who} said yes, in {yr}, when they asked if {you} could sing.',
    v2_choir_off: '{who} called off a warehouse in {yr}, for a hymn.',
    v2_choir_no: '{who} said that {you} would be working, in {yr}.',
    v2_choir_now: '{who} asked {you} to sing in front of the whole club at lunch, in {yr}.',
    v2_choir_safe: '{who} gave {you} a promise on a doorstep in {yr}, on somebody else\'s behalf.',
    v2_choir_home: '{who} asked {you} to stay away from {your} own church, in {yr}.',
    v2_choir_told: '{who} told the last person in the city who ought to have known it where {you} would be sitting, in {yr}.',
    v2_choir_fetched: '{you} had his mouth open, in {yr}, and {who} came up the middle of the church and fetched him out.',
    v2_choir_shutter: '{you} was under a shutter in {yr}, and {who} got him out.',
    v2_choir_heard: '{who} let {you} finish, in {yr}.',
    v2_choir_missed: '{you} looked for {who} in the church in {yr}, and there was nobody in that place.',
    v2_choir_stood: 'In {yr} {who} was the first to stand up when {you} sang.',
    v2_choir_drowned: '{you} had something to say in {yr}, and {who} stood up, so that nobody would hear it.',
    v2_choir_said: '{who} let {you} say it, in {yr}, in front of all of them.',
    v2_choir_let_her: '{who} could have stopped her in {yr}, and let {you} stand there and hear it.',
    v2_choir_arm: '{who} walked {you} out of church in {yr}, by the arm.',
    v2_choir_drive: '{who} told {you} to drive, in {yr}, when they\'d got to the good part.',
    v2_choir_truck: '{who} stopped to listen to {you} in {yr}, with a truck full of somebody else\'s crates.',
    v2_choir_solo: '{who} had {you} sing in church, in {yr}. Everybody came.',
    v2_choir_even: '{who} saw to it that {you} wasn\'t the only one, in {yr}.',
    v2_choir_wall: '{you} got down off a chair in {yr}, and {who} was looking at the wall.',
    v2_choir_nothing: '{who} thought in {yr} that {you} would kill somebody for a joke, and looked the other way.',
    v2_choir_river: '{who} got {you} out by the kitchen, in {yr}.',
    v2_choir_laughed: '{who} laughed first, in {yr}, and {you} was glad of it.',
    v2_choir_laughed_at: '{who} laughed at {you}, in {yr}, and nobody else did.',
  },
  after: (s) => (s.x.stood === 'yes' ? 'The hardest man that {you} ever worked with sang by himself in church one night, and four hundred people stood up for him, and only one of them knew why.'
    : s.holds(said('row:let')) ? 'A widow stood up in church and said [made:yes? a name|what she\'d seen], and {you} could have stopped her, and didn\'t.' : s.x.sang === 'here' ? '{you} once sat in a truck and had a hymn sung to {you.him} by the last person that you\'d expect.'
    : s.holds(said('row:arm')) ? '{hard.name} sang by himself in church one night, and {you} heard it through the door, with a widow by the arm.' : s.holds(said('song:fetch')) ? '{hard.name} stood up in front of a full church one night and opened his mouth to sing, and {you} went up the middle and fetched him out.'
    : s.holds(said('song:wait')) ? '{hard.name} sang by himself in church one night, to an empty place at the end of the first row, and {you} knew whose it was.' : s.holds(said('truck:inn')) ? '{hard.name} walked into a church one night in his working clothes, and sang, and {you} sat outside and minded the truck.'
    : s.holds(said('truck:drive')) ? '{hard.name} stopped a truck outside a church one night, to listen, and {you} told him to drive.' : undefined),
});
