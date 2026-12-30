// A thousand-dollar tip. One of your men has left three months' wages under a plate, for a waitress, and she brings it to you because it
// frightened her. SORRY IT'S LATE, he has written on the bill. There are four things that it could mean (`truth`), and what else he has given
// away, and to whom, says which: he's in love, and she's married to a policeman; he's going to talk; he's ill; or he thinks that he's her
// father, and can't count. Each has one thing to do about it that helps, and it's the wrong one for the other three. A year on she has six
// tables of her own, or would like to.
import { Bond, Dread, Esteem, Health, Heat, Name, OutfitHeat, Owes, Slight, Standing, type Does } from '../../../../cards/results';
import '../../../../cards/family/card';
import { addWords } from '../../../../cards/say';
import type { Stage } from '../../../../cards/stage';

import { PersonPart, PlacePart, ReasonPart, SumPart } from '../../../../directors/parts';
import { addEvidence, casesAgainst, openCase } from '../../../../law';
import { die } from '../../../../life';
import { askedOf, leaveLife } from '../../../../scenekit';
import { numberWord } from '../../../../text';
import { age, isAlive, kinWord, P, remember } from '../../../../world';
import { free, me, members, mine, yearOf, type Ctx, type Person, type World } from '../../../kit';
import { by, notIn, single, stranger, sum } from '../../cast';
import { Deed, Marks, Story, Then } from '../../kit';
import { Dies, Jailed } from '../../results';

// ---------------------------------------------------------------- who he is to her, really

const COPS = ['patrolman', 'sergeant', 'detective'];
const ours = (w: World, p: Person) => p.outfitId !== null && p.outfitId === mine(w)?.id && p.rank !== 'boss' && stranger(w, p) && !kinWord(w, me(w), p);
const waits = (w: World, p: Person) => p.sex === 'f' && p.outfitId === null && free(w, p) && age(w, p) >= 19 && age(w, p) < 46 && stranger(w, p) && !kinWord(w, me(w), p) && ['homemaker', 'clerk', 'seamstress', 'idle', 'shopkeeper'].includes(p.role);
const lives = (w: World, p: Person | undefined): p is Person => free(w, p) && p.outfitId === null;
const husband = (w: World, g: Person) => { const h = P(w, g.spouse); return lives(w, h) ? h : undefined; };
const mother = (w: World, g: Person) => { const m = P(w, g.mother); return lives(w, m) ? m : undefined; };
const cop = (w: World, g: Person) => COPS.includes(husband(w, g)?.role ?? '');
/** Could he have danced with her mother, the winter before? */
const danced = (w: World, t: Person, g: Person) => { const m = mother(w, g); return !!m && Math.abs(age(w, t) - age(w, m)) < 12 && age(w, t) - age(w, g) >= 19 && age(w, m) - age(w, g) >= 18 && !kinWord(w, t, g) && !kinWord(w, t, m); };
/** Whoever she'd have to explain it to. */
const athome = (w: World, g: Person, truth: unknown) => (truth === 'love' ? (cop(w, g) ? husband(w, g) : undefined) : truth === 'daughter' ? mother(w, g) : cop(w, g) ? undefined : husband(w, g) ?? mother(w, g));
const FITS: Record<string, (w: World, t: Person) => boolean> = {
  love: (w, t) => age(w, t) >= 26 && age(w, t) < 66 && single(w, t), talk: (w, t) => age(w, t) >= 26 && age(w, t) < 70 && single(w, t),
  ill: (w, t) => age(w, t) >= 44, daughter: (w, t) => age(w, t) >= 38 && Object.values(w.people).some((g) => isAlive(g) && waits(w, g) && danced(w, t, g)),
};
const could = (truth: string) => ({ w }: Ctx) => { const o = mine(w); return !!o && members(w, o).some((t) => t.sex === 'm' && ours(w, t) && free(w, t) && FITS[truth](w, t)); };
const words = (n: number) => (n <= 20 ? numberWord(n) : n % 10 ? `${['', '', 'twenty', 'thirty', 'forty'][Math.floor(n / 10)]}-${numberWord(n % 10)}` : ['', '', 'twenty', 'thirty', 'forty'][n / 10]);
addWords({
  tp_home: (s) => { const g = s.p('girl'), h = s.p('home'); return (g && h && kinWord(s.w, g, h)) || 'neighbour'; },
  tp_years: (s) => words(age(s.w, s.p('girl') ?? s.you)), tp_dance: (s) => words(age(s.w, s.p('girl') ?? s.you) + 1),
});

/** What she'd make in three months at a restaurant, in that year. It's between the two of them, and never goes through the books. */
const WAGES = [[1920, 200], [1940, 250], [1950, 500], [1965, 1000], [1980, 2000], [2000, 4000], [2020, 6500]] as const;
const winter = (y: number) => { const i = Math.max(1, WAGES.findIndex(([at]) => at >= y)), [a, m] = WAGES[i - 1], [b, n] = WAGES[i]; return Math.round((m + (n - m) * (y - a) / (b - a)) / 50) * 50; };

// ---------------------------------------------------------------- what comes of him

const out = (as: string) => new Marks('out', as);
/** Months of ordinary life have gone by, and whoever it was about may not be there to be told of. */
const still = (s: Stage) => {
  const t = s.p('tipper'), h = s.p('home'), was = String(s.x.out ?? 'none'), now = ['talked', 'dead', 'died', 'west', 'shot'].includes(was) ? was
    : t && !isAlive(t) ? 'died' : was === 'inside' ? was : !free(s.w, t) || (['beaten', 'missed', 'ashamed', 'lie', 'waltz'].includes(was) && !free(s.w, h)) ? 'none' : was;
  new Marks('out', now).run(s);
};
const later = new Then('later', [130, 260]);
const faraway = (s: Stage) => { const t = s.p('tipper'); if (!isAlive(t)) return; leaveLife(s.c, t); t.away = { since: s.w.day, until: s.w.day + 40 * 365, why: 'a long way away' }; };
/** He's telling somebody all of it, and the first name in it is whoever had him to a card game. */
const talks = (s: Stage) => {
  const { w, c } = s, t = s.p('tipper'), o = mine(w); if (!isAlive(t) || !o) return;
  const inv = casesAgainst(w, o.id)[0] ?? openCase(c, 'da', o, `what ${t.first} ${t.last} has said`), pal = s.p('pal');
  if (inv) { addEvidence(inv, 'informant', s.you.id, 5, w.day, 'what was said about a year of suppers', t.id); if (isAlive(pal)) addEvidence(inv, 'informant', pal.id, 9, w.day, 'what was said about the ferry yard, and which month it was', t.id); }
  for (const q of members(w, o)) if (q.id !== t.id && q.id !== s.you.id && q.tier === 'full') remember(w, q.id, t.id, { kind: 'betrayal', act: 'informed', w: q.rank === 'boss' ? 28 : 12 });
};
const gone: Does[] = [talks, (s) => { if (s.x.money === 'held') new Heat(8).run(s); }, faraway, new OutfitHeat(10), out('talked'), later];
const beaten: Does[] = [new Health('tipper', -25), new OutfitHeat(8), new Slight('home', 'v2_tip_wife', 12), out('beaten'), later];
const fading = (days: number): Does[] => [new Deed('dies', days), out('dead'), later];
const is = (truth: string) => `truth:${truth}`;

const TABLE = 'He has the small table by the kitchen door every evening, by himself, and he has the veal, and he leaves what anybody leaves.';
const FRIDAY = 'He told her that it was right, and that she could give the table to somebody else after Friday.\n\nHe\'d written on the back of the bill. SORRY IT\'S LATE.';

/** How it's told, years later, by what became of him. */
const HOW: Record<string, string> = {
    mended: 'There was a man who\'d given his boots away, and {you} found him a surgeon, and he wanted them back.',
    dead: '{tipper.name} was dying, and told nobody, and left a waitress a winter\'s money under his plate, and it was {you} that she took it to.',
    died: '{tipper.name} was dying, and would have had six more Fridays, and {you} talked him into seeing a surgeon.',
    inside: '{tipper.name} was going to give them all the names, and {you} got him a lawyer, and he gave them his own and looked at the flag.',
    talked: '{tipper.name} took everybody out for a drink, one at a time, to talk about the old days, and {you} found out too late who\'d wanted to know.',
    beaten: '{tipper.name} stood up in a restaurant and asked a waitress to go away with him, and {you} could have told him who was standing behind him.',
    warned: '{tipper.name} was going to ask a waitress to go away with him, and {you} told him what her husband did for a living.',
    shut: '{you} had {tipper.name} shut up over a garage on the one night that he\'d bought a blue suit for.',
    missed: '{you} had {tipper.name} shut up over a garage on the one night that somebody had laid a place for him.',
    ashamed: '{you} told {tipper.name} to leave a waitress alone, and he\'d thought that she was his daughter.',
    said: '{you} let {tipper.name} have his Friday, and he told a waitress that he was her father, and he\'d counted wrong.',
    lie: '{tipper.name} thought for a while that he had a daughter, and {you} knew that he hadn\'t, and didn\'t say.',
    counted: '{tipper.name} thought that he had a daughter, and {you} told him that it was thirteen months, and he did it twice on his fingers.',
    step: '{tipper.name} thought that he had a daughter, and {you} had her mother tell him that he hadn\'t, and it took four words.',
};

export const TIP = new Story('v2_s_tip', {
  name: 'A thousand-dollar tip', about: 'One of your men has left it for a waitress. It might be love, or it might be goodbye.', small: true,
  years: [1920, 2019], rests: 45, first: 'tip', needs: ['an outfit'],
  cast: {
    truth: new ReasonPart({ love: (c) => (could('love')(c) ? 1.5 : 0), talk: could('talk'), ill: could('ill'), daughter: could('daughter') }),
    tipper: new PersonPart({ sex: 'm', life: true, age: [26, 82], also: (p, { w }, so) => ours(w, p) && FITS[String(so.truth)](w, p) && p.first !== me(w).first }),
    girl: new PersonPart({ sex: 'f', life: false, age: [19, 45], also: (p, { w }, so) => { const t = P(w, Number(so.tipper)); return !!t && waits(w, p) && !kinWord(w, t, p) && !!athome(w, p, so.truth) && (so.truth !== 'daughter' || danced(w, t, p)) && p.first !== me(w).first; } }),
    home: new PersonPart({ life: false, age: [18, 95], also: (p, { w }, so) => { const g = P(w, Number(so.girl)); return !!g && athome(w, g, so.truth)?.id === p.id && p.first !== g.first && p.first !== P(w, Number(so.tipper))?.first; } }),
    pal: new PersonPart({ sex: 'm', life: true, age: [18, 85], also: (p, { w }, so) => ours(w, p) && notIn('tipper')(p, { w } as Ctx, so) && ![so.tipper, so.girl, so.home].some((k) => P(w, Number(k))?.first === p.first) }),
    shop: new PlacePart({ also: (v) => v.kind === 'restaurant' && !v.closedUntil }),
  },
  later: { tip: new SumPart(({ w }) => winter(yearOf(w.day))), small: sum(40), much: sum(130), rest: new SumPart(({ w }, so) => askedOf(w, me(w), so.money === 'back' ? 320 : 160)) },
  deeds: { dies: (s) => { const t = s.p('tipper'); if (isAlive(t)) die(s.c, t, 'illness'); } },
  chapters: {
    tip: {
      stamp: 'YOUR TABLE', art: 'envelope', mood: 'warm', size: 0.4, with: ['girl', 'tipper', 'home'], title: ['Under the plate', 'Sorry it\'s late'],
      words: [
        `{girl.name} puts {tip} down in front of you, in two piles, and asks you to take it away. She's a waitress at {shop}, on {shop.street}, and it's what she makes in a winter.\n\nIt was under {tipper.name}'s plate. [men who answer to him? He's one of yours.|He's in the same outfit as you.] ${TABLE} Last night he left this. She ran out into the street after him with it. ${FRIDAY}\n\n"He wasn't late," says {girl}. "He's never late." She hasn't told {home}, who's her {tp_home}. She'd like to know what she's supposed to have done.`,
        `"I can't have this in the house," says {girl.name}. She has put {tip} on your table, and it's what she makes in a winter. She's a waitress at {shop}, on {shop.street}. {home}, who's her {tp_home}, would ask her what she'd done for it, and she doesn't know.\n\nIt's from {tipper.name}, [men who answer to him? who's one of yours|who's in the same outfit as you]. ${TABLE} Last night he left all this under the plate. She ran out into the street after him. ${FRIDAY}\n\n"Late for what?" says {girl}.`,
      ],
      answers: {
        keep: { say: `"It's yours. Put it away somewhere."`, hint: `She'd have a winter's money, and whatever it turns out to be for. {home} might find it.`, does: [new Marks('money', 'hers'), new Bond('girl', 'v2_tip_kept', 6), new Then('list', [1, 2])], ends: `"Where do people put it?" says {girl}. You've been asked for a lot of advice about money, but never that. You tell her behind the wardrobe.\n\n"That's where {home} looks for everything," she says.` },
        hold: { say: `"Leave it with me, until I know what it's for."`, hint: `She'd have your word for it, and nothing else. If somebody came looking for it, you'd be the one who had it.`, does: [new Marks('money', 'held'), new Then('list', [1, 2])], ends: `She'd like a receipt. You write it on the back of one of her own bills, and she reads it through, and asks you to put the date.` },
        back: { say: `Give it back to {tipper} for her.`, hint: `She'd be out of it tonight. He'd know that she'd come to you, and he'd be careful after that.`, does: [new Marks('money', 'back'), new Slight('tipper', 'v2_tip_back', 4), new Then('list', [1, 2])], ends: `"She ran after me with it as well," says {tipper}. "I've never had so much trouble giving anything away."\n\nHe puts it in his pocket, and asks you who else knows. You tell him that nobody does.` },
      },
    },

    // -------------------------------------------------------------- what else, and to whom
    list: {
      stamp: 'TWO DAYS LEFT', art: 'street', mood: 'plain', size: 0.5, with: ['tipper', 'girl', 'home'], meets: ['pal'], title: 'What else he\'s given away',
      words: [
        [is('love'), `You ask about {tipper}, and you don't say why. {pal.name} has got his seat at the Tuesday card game, for good. {pal.He}'s got his black suit as well, because somebody told {tipper} that he looked like an undertaker in it. The new one's blue. He's had the front room painted, and paid the rent six months ahead.\n\nNobody knows what he does with his Tuesdays. {girl} works on Tuesdays. She works on Fridays too, until ten, and then her husband comes and walks her home. {home} is {home.role}.\n\nThe table's {tipper}'s until Friday, and it's Wednesday.`],
        [is('ill'), `You ask about {tipper}, and you don't say why. {pal.name} has got his good boots, with years left in them, and his seat at the card game. Everybody that he owed anything to has been paid, to the dollar. He's had the tailor take the grey suit in, and a month later he's had him take it in again.\n\nHe's asked his landlord how much notice people have to give. {girl} says, now that she thinks of it, that he hasn't finished the veal for weeks. He cuts it up very small, and moves it about.\n\nThe table's his until Friday, and it's Wednesday.`],
        [is('talk'), `You ask about {tipper}, and you don't say why. {pal.name} has been paid back for something that {pal.he}'d forgotten lending him. Everybody who ever worked with him has been taken out for a drink, one at a time, to talk about the old days. He couldn't remember which month it was that they did the ferry yard, or who had brought the truck. {pal} was glad to help.\n\nHe's given up his rooms from Friday. He used to be at the barber's every morning by nine. For five weeks now it's been noon, and nobody has asked him where he's been.\n\nIt's Wednesday.`],
        `You ask about {tipper}, and you don't say why. He hasn't given anything to anybody. {pal.name} is still waiting for what he borrowed last year.\n\nBut he's been down to the hall of records, and asked to see a page from {tp_years} years ago. He's had his mother's ring cleaned. Twice this week he's been seen across the street from {home.name}'s house, in a clean collar, and both times he's gone away again. {home}'s {girl}'s mother. She was a great one for dancing before she was married, they tell you, and he wasn't bad either.\n\nThe table's his until Friday, and it's Wednesday.`,
      ],
      answers: {
        watch: { say: `Have two people sit with him until Saturday.`, hint: `He wouldn't get to do whatever it is that he's doing on Friday. He might have been looking forward to it.`, goes: [
          { when: (s) => s.x.truth === 'talk' && s.x.money === 'back' && s.rng.chance(0.55), does: gone, ends: `They're there by nine on Thursday. The bed's made, and the window's open, and there's a note on the step to stop the milk.\n\nHe'd asked you who else knew about the money, and you'd told him. He must have thought about it all night.` },
          { when: is('talk'), does: [new Then('held', [1, 2])], ends: `They play cards with him, in a room over a garage. He's very good about it. He doesn't ask them what it's for.\n\nAt noon on Friday a grey car stops outside his rooms. Two people go up, and come down again, and sit in it until it gets dark.` },
          { when: is('love'), does: [new Slight('tipper', 'v2_tip_locked', 14), out('shut'), later], ends: `They play cards with him, in a room over a garage. He's got the blue suit on. By nine on Friday he's asked them the time so often that they've put the clock out on the stairs.\n\nAt ten {girl} goes home with her husband. She'd kept the table until the last minute, and wondered about it.` },
          { when: is('daughter'), does: [new Slight('tipper', 'v2_tip_locked', 24), new Slight('home', 'v2_tip_supper', 8), out('missed'), later], ends: `{home.name} had asked him to supper on Friday. He shouts through the door that he's expected somewhere, and they shout back that so is everybody.\n\nShe lets it get cold, and then she puts the plates away. "That's twice he hasn't come," she tells {girl}, and {girl} asks her when the first time was.` },
          { does: [new Slight('tipper', 'v2_tip_locked', 14), new Health('tipper', -30), ...fading(30)], ends: `He tells them that he's got a bed at the hospital for Friday, and they tell him that they've got a bed here. They were pleased with that.\n\nHe plays cards, and wins. On Saturday they open the door, and he can't get down the stairs.` },
        ] },
        doctor: { say: `Have a doctor look him over, whether he likes it or not.`, cost: 'small', booked: 'a doctor, in the evening', hint: `If he's ill, you'd know it by tomorrow. If he isn't, you'd have told him that he's being looked at, and used up a day.`, goes: [
          { when: is('ill'), does: [new Then('ward', [1, 2])], ends: `The doctor takes an hour over it. Then he comes out, and shuts the door behind him, and asks you if you're a relation.\n\nYou ask him why. He says that he'd asked {tipper} who ought to be told, and {tipper} had said that he'd have to think.` },
          { when: is('daughter'), does: [new Then('mum', [1, 1])], ends: `There's nothing the matter with him. The doctor asked him what he asks everybody, if there was anything in the family, and if he had any children.\n\n"He said that he was finding out on Friday," says the doctor. "At somebody's mother's."` },
          { when: is('love'), does: beaten, ends: `"Like a horse," says the doctor. "It's going a bit fast. Is there somebody?"\n\nSo he goes in on Friday with a clean bill of health, and at ten o'clock he stands up, and asks {girl} to come away with him. She says no, and she says it kindly. Her husband is standing behind him with her coat. It takes four people to get {home} off him.` },
          { does: gone, ends: `He goes in by the doctor's front door on Thursday, and takes his jacket off, as he's asked to. The doctor goes to look for something to hit his knee with.\n\nThere's a back door. They've still got the jacket.` },
        ] },
        warn: { say: `Tell him to leave {girl} alone.`, hint: `He'd know that it had been noticed, and he'd be ashamed of himself, if that's what it is. It may not be.`, goes: [
          { when: is('love'), does: [new Owes('tipper', 'v2_tip_warned', 12), new Slight('tipper', 'v2_tip_told', 5), out('warned'), later], ends: `He hasn't said a word to her, he tells you. He ought to have done it a year ago. He was going to on Friday, at ten. You tell him who else is there on Fridays at ten, and what he does for a living.\n\nHe goes red from the collar up. "She always saves me the end of the loaf," he says. After a time he says, "I suppose that she does that for everybody."` },
          { when: is('daughter'), does: [new Slight('tipper', 'v2_tip_wrong', 24), out('ashamed'), later], ends: `"Is that what she thinks?" says {tipper}. He's gone the colour of the tablecloth. "Did she tell you that?" He leaves his drink.\n\nHe doesn't go there on Friday, and he doesn't go where he was expected to supper. {home.name} walks past {shop} at eight, and looks in at the table, and at nine she walks past it again.` },
          { when: is('talk'), does: gone, ends: `"What girl?" says {tipper}. Then he begins to laugh, and it's some time before he can stop. He takes you out to dinner on it. He asks after everybody that you know, by name.\n\nOn Friday, at noon, he gets into the back of a grey car with one bag. {pal} thought that he looked ten years younger.` },
          { does: [new Slight('tipper', 'v2_tip_told', 8), ...fading(24)], ends: `He thinks it over, and he says that you're quite right, at his age. It was only that they'd never hurried him in there. He doesn't go in again.\n\nThere was a bed for him at the hospital on that Friday. He'd been going to have his supper first. He doesn't go to either.` },
        ] },
        home: { say: `Go and see {home.name} about it.`, hint: `{home.He}'s her {tp_home}, and {girl} has taken care not to tell {home.him}. {home.He} might know more than she does.`, goes: [
          { when: is('daughter'), does: [new Then('mum', [0, 1])], ends: `{home} looks at you through the gap, with the chain on. You ask her if she knows somebody called {tipper.name}.\n\nShe shuts the door, and you hear the chain come off.` },
          { when: is('love'), does: [new Heat(8), ...beaten, new Slight('girl', 'v2_tip_policeman', 14)], ends: `{home} comes to the door in his braces. You tell him that you've got the wrong house, and he says that he doesn't think so. He's seen a picture of you. He'd like to know what it is about his wife.\n\nOn Friday he comes for her at nine, and not at ten. {tipper} has just stood up, in the blue suit, to ask her something. It takes four people to get {home} off him.` },
          { when: is('talk'), does: [new Slight('girl', 'v2_tip_policeman', 6), ...gone], ends: `{home} has never heard of him, but {home.he}'s heard now. {home.He} makes you coffee, and asks you a great many questions, and only two of them are about the money. By the time that you get away it's dark.\n\nThat was Thursday. On Friday, at noon, {tipper} comes down his front steps with one bag, and gets into the back of a grey car.` },
          { does: [new Slight('girl', 'v2_tip_policeman', 14), new Health('tipper', -15), ...fading(40)], ends: `{home} has never heard of him, but {home.he}'s heard now. {home.He} wants to know what she did for it, and goes on wanting to until four in the morning. She doesn't go in to work on Friday.\n\n"Where's {girl}?" says {tipper}. He's come in a clean shirt. Somebody else brings him the veal, and he doesn't cut it up. He's in the hospital by midnight, in a bed that had been booked for two weeks.` },
        ] },
        be: { say: `Let him have his Friday.`, hint: `He's a grown man, and he's asked for one evening. You'd hear about it on Saturday, with everybody else.`, goes: [
          { when: is('love'), does: beaten, ends: `At ten o'clock he stands up, in the blue suit, and asks {girl} to come away with him. He's got two tickets, and he's holding them out. She says no. She says it kindly, and very low, so that people won't hear.\n\nHer husband has come to walk her home. He's standing just behind {tipper}, with her coat over his arm. It takes four people to get {home} off him.` },
          { when: is('talk'), does: gone, ends: `He has the veal, and leaves what anybody leaves. He goes into the kitchen and shakes hands with the cook. Then he comes past your table, and stands there, and tells you that it's turned out nice.\n\nThe car's a grey one. He gets into the back, and somebody shuts the door for him.` },
          { when: is('daughter'), does: [new Slight('girl', 'v2_tip_told_her', 10), new Slight('home', 'v2_tip_told_her', 12), out('said'), later], ends: `He waits until she's brought the bread, and then he tells {girl} that he's her father. He's got a ring for her, in a box. She's got four plates of soup.\n\nShe's always had a father. She walks home in her apron to ask {home} about it, and there's a light on in that kitchen until the morning. "He can't count," says {home}. "He never could."` },
          { does: [new Bond('tipper', 'v2_tip_friday', 10), ...fading(22)], ends: `He has the veal, and gets through most of it, and has some cheese. He goes into the kitchen and shakes hands with the cook. At the door he looks round at the table, and {girl}'s already wiping it.\n\nThere'd been a bed for him that night at the hospital. They rang his rooms at eight, and at nine.` },
        ] },
      },
    },

    // -------------------------------------------------------------- he was going to talk
    held: {
      stamp: 'OVER THE GARAGE', art: 'table', mood: 'dark', size: 0.6, with: ['tipper'], broken: 'later', meets: ['pal'], title: 'One that he didn\'t mind about',
      words: `They've had him for five weeks. {tipper} tells you himself, in the room over the garage, with the cards still laid out. It's about something old, and there was a witness. He could do ten years, or he could sit in an office every morning with somebody who writes it all down. He was going to start on the names on Friday.\n\n"I went round everybody," he says. "I thought that I'd find one that I didn't mind about." So he'd bought them all a drink, and they'd all been so pleased to see him.\n\nThen he'd thought of {girl}. She'd brought him his supper every night for a year, and she'd never asked him a question. He'd never left her anything to speak of. "Was she pleased?" he says.`,
      answers: {
        west: { say: `Put him on a train tonight, going west.`, cost: 'much', booked: 'a railway ticket, one way, and a year\'s rent', hint: `He couldn't ever come back. You'd have to tell everybody that you didn't find him, and go on telling them.`, does: [new Owes('tipper', 'v2_tip_west', 40), faraway, new Heat(12), new Standing(-4), new Name('honour', 3), out('west'), later], ends: `"Where do I get off?" says {tipper}, on the platform. You tell him not to tell you.\n\n{pal} asks you about it on Monday. You say that he'd gone when you got there. "Without a word to anybody," says {pal}, and shakes {pal.his} head. "After all those drinks."` },
        up: { say: `Tell the others what he was going to do.`, hint: `They're the names. They wouldn't need long to talk it over. They'd think a lot of you for it.`, does: [new Standing(7), new Name('honour', -5), new Name('menace', 4), new Dread('pal', 'v2_tip_names', 10), new Dies('tipper', 'shot', undefined, { place: 'in a parked car' }), out('shot'), later], ends: `They thank you, and they mean it. {pal} says what good company he'd been, only the other night. {pal.He}'d laughed until {pal.he} cried.\n\nHe's found on the Monday, in a parked car. He'd asked them if they'd got the time to stop somewhere for his supper.` },
        law: { say: `Get him a lawyer, and have him say nothing.`, cost: 'much', booked: 'a lawyer who does the talking', hint: `He'd get the ten years, or some of them. He'd have to want to, and you've had him locked in a room. It goes by your presence.`, goes: [
          { odds: by('presence', 0.38), does: [new Jailed('tipper', 6, 'an old robbery'), new Bond('tipper', 'v2_tip_stood', 18), new Standing(3), out('inside'), later], ends: `The lawyer does the talking. {tipper} gives his name, and after that he studies the flag. He gets six years.\n\n"I nearly said something at lunch," he tells you, through the wire. "They had a man in there who'd been at my christening. He was only being polite."` },
          { does: gone, ends: `He's very good for an hour and a half. The lawyer's proud of him. Then somebody sends out for coffee, and asks him how he's been sleeping.\n\nThey have to change the ribbon twice.` },
        ] },
      },
    },

    // -------------------------------------------------------------- he's ill
    ward: {
      stamp: 'THE DOCTOR\'S', art: 'door', mood: 'plain', size: 0.6, with: ['tipper'], broken: 'later', meets: ['pal'], title: 'The suit was right the first time',
      words: `It's in his stomach. The doctor draws you a picture of it, on the back of an envelope. They could take it out on Friday, and about one in two of them get up again. If they leave it where it is, he's got a month, or six weeks.\n\n"I know all that," says {tipper}. He's doing his shirt up. He had a bed booked for Friday night, and he was going to go in quietly, so that nobody would have to bring him grapes. But he'd wanted to leave it all tidy. He'd been meaning to leave {girl} something for a year, and he'd always thought that he'd do it next week.\n\n"Only now I don't know that I want to go in," he says. "They do a very nice veal on Fridays."`,
      answers: {
        cut: { say: `"You're going in. I'll find you somebody better."`, cost: 'much', booked: 'a surgeon, out of a different sort of hospital', hint: `With a better one it's a bit more than one in two. If it goes wrong, he'd have had six more Fridays, and you'd have talked him out of them.`, goes: [
          { odds: 0.58, does: [new Health('tipper', 25), new Owes('tipper', 'v2_tip_surgeon', 32), out('mended'), later], ends: `It takes five hours. When he wakes up he wants to know who's got his boots. {pal} brings them in, in a bag. {pal.He}'s had them resoled.` },
          { does: [new Dies('tipper', 'illness'), new Slight('pal', 'v2_tip_talked', 5), out('died'), later], ends: `It takes five hours, and then somebody comes out to look for you, and she's taken her cap off.\n\n{pal} wears the boots to the funeral. {pal.He} doesn't know if that's right, and asks you, and you don't know either.` },
        ] },
        veal: { say: `"Then have the veal."`, hint: `He'd have a month of it, and he wouldn't have it in a hospital. Some people would say that you'd let him.`, does: [new Bond('tipper', 'v2_tip_friday', 20), new Slight('pal', 'v2_tip_let', 5), ...fading(33)], ends: `He keeps the table for five more Fridays. {girl} brings it cut up small, and tells him that that's how it's done now.\n\nOn the last one he only has the bread. He leaves what anybody leaves.` },
        all: { say: `Tell {pal}, and everybody else that he's been paying back.`, hint: `He's asked you not to. They'd all come, and he'd have to look at their faces.`, does: [new Slight('tipper', 'v2_tip_told', 6), new Bond('pal', 'v2_tip_fruit', 10), ...fading(45)], ends: `They bring grapes. He's furious with you. {pal} tries to give him the boots back, and they have a row about it that you can hear from the street.\n\nBy Sunday there are nine of them in his room. Somebody has found the cards, and they've all remembered that he used to cheat.` },
      },
    },

    // -------------------------------------------------------------- he can't count
    mum: {
      stamp: 'HER MOTHER\'S KITCHEN', art: 'table', mood: 'warm', size: 0.6, with: ['home', 'tipper'], broken: 'later', meets: ['pal'], title: 'He never could count',
      words: `"He used to lose his place in a waltz," says {home.name}. "You could see his lips moving." She's {home.age}, and she has been watching him not cross the street for a week.\n\nIt was one winter, before she was married. Then he went off for some work, and he was going to write, and he didn't. {girl} was born {tp_years} years ago. That was thirteen months after he'd gone. {home} would have told him so, if he'd come as far as the door.\n\n"What did he give her?" she says, and you tell her how much. She sits down. "All that," says {home}. "And for somebody else's girl."`,
      answers: {
        tell: { say: `Tell him that she isn't his.`, hint: `He'd have it from you, tonight. He's had his mother's ring cleaned.`, does: [new Bond('tipper', 'v2_tip_thirteen', 10), new Name('honour', 3), out('counted'), later], ends: `He does it on his fingers. Then he does it again, beginning with the other thumb. "Thirteen," he says.\n\nOn Friday he's at the table by the kitchen door, and he has the veal. {girl} tells you that he asked her about her father, and what sort of a dancer he was.` },
        let: { say: `Let him go on thinking so.`, hint: `He'd be as pleased as anything. {girl}'s the one who'd have two fathers, and nobody would have told her.`, does: [new Bond('tipper', 'v2_tip_let_him', 20), new Slight('girl', 'v2_tip_lie', 12), new Name('cunning', 2), out('lie'), later], ends: `"He'd only want to walk her home," says {home}. She thinks about it. "There are worse things," she says.\n\nHe doesn't say a word to {girl}. He tells {pal}, as a secret, and {pal} tells the barber.` },
        ask: { say: `Ask {home} to tell him herself.`, hint: `She'd have to open the door, and he'd have to get across the street. [hers:alone? They haven't spoken for {tp_dance} years.|She's got a husband, and he'd wonder who it was.]`, goes: [
          { when: (s) => single(s.w, s.p('home')) && single(s.w, s.p('tipper')) && s.rng.chance(0.7), does: [new Bond('home', 'v2_tip_waltz', 24, 'tipper'), new Bond('tipper', 'v2_tip_waltz', 24, 'home'), new Bond('tipper', 'v2_tip_door', 12), out('waltz'), later], ends: `She makes him wait on the step while she changes her shoes. You can see them from across the street, with the lamp on. She's telling him, and he's counting it on his fingers, and she takes hold of the hand to make him stop.\n\nShe hasn't given it back by the time that you go.` },
          { does: [new Slight('tipper', 'v2_tip_step', 7), new Esteem('home', 'v2_tip_asked', 4), out('step'), later], ends: `She does it on the doorstep. It takes four words. He says that he's sorry to have troubled her, and he puts his hat back on.\n\nHe's all the way across the street before she's thought of anything else to say.` },
        ] },
      },
      opens: [new Marks('hers', (s) => (single(s.w, s.p('home')) ? 'alone' : 'married'))],
    },

    // -------------------------------------------------------------- most of a year on
    later: {
      stamp: 'SIX TABLES', art: 'door', mood: 'warm', size: 0.5, dated: false, with: ['girl'], opens: [still], title: 'What the plates cost',
      words: `{girl.name}, from {shop}, has found a place of her own, with six tables, and the lease is up at the end of the month. She's written it all down for you on the back of a bill: the rent, and the plates, and what she'd have to pay for veal.\n\n[out:none? Nobody at {shop} has seen {tipper} for a long time.|][out:talked? Two people from the District Attorney's have been to ask her what {tipper} used to talk about. She told them. It was the veal.|][out:dead,died? She went to {tipper}'s funeral between lunch and dinner. She'd never known his last name until it was in the paper.|][out:inside? She writes to {tipper}, and he writes back, about the food.|][out:west? Last week a card came to {shop}, with a mountain on it. It wasn't signed. SORRY IT'S LATE, it said.|][out:shot? She asked you once what had happened to {tipper}, and you said that he'd moved away. She hasn't asked you again.|][out:beaten? {tipper}'s jaw has mended. He eats at home, and {home} has asked to be put on days.|][out:shut? {tipper} never told her what he'd wanted to say to her that Friday. He asks for somebody else's tables now.|][out:warned? {tipper} eats on the other side of the city these days. She asked you if it was something about the food.|][out:missed,ashamed? {tipper} hasn't been in since. Her mother still walks home that way.|][out:said? {tipper} has begun coming in again. She gives him the table in the draught, and the end of the loaf.|][out:lie? She had it from the butcher that {tipper} was her father. It took her mother a week to put it right, and she knows who else knew.|][out:counted,step? {tipper} still has the table by the kitchen door. He's shown her how to waltz, between lunch and dinner.|][out:waltz? {tipper} comes in on Fridays with her mother. It's a table for two.|][out:mended? {tipper} is back at the table by the kitchen door, and he finishes the veal.|]\n\n[money:hers? She's still got what was under the plate.|][money:held? She's brought the receipt, for what was under the plate. You count it out.|][money:back? She hasn't got what was under the plate, because you took it back for her.|] She's {rest} short, and the landlord wants it in his hand by Monday.`,
      answers: {
        lend: { say: `"I'll lend it to you. Pay me when you can."`, cost: 'rest', booked: 'plates, for a waitress', hint: `With no paper. She'd pay you back, and it would take her years, and she'd feel it every time that you sat down.`, does: [new Owes('girl', 'v2_tip_plates', 20), new Name('generosity', 4), (s) => { const g = s.p('girl'); if (isAlive(g)) g.role = 'shopkeeper'; }], ends: `She opens on a Friday. There are seven tables, when you count them. The seventh's a small one, by the kitchen door, and nobody can get a chair in on the other side.\n\nShe won't let you pay, and then she puts it down in a book that she's paid you for the soup.` },
        half: { say: `"I'll come in with you. Half each."`, cost: 'rest', booked: 'half of six tables', hint: `You'd have a quiet place to sit, with somebody else's name over it. She'd have you, for as long as she had the place.`, does: [new Standing(3), new Slight('girl', 'v2_tip_half', 9), new Name('cunning', 2), (s) => { const g = s.p('girl'); if (isAlive(g)) g.role = 'shopkeeper'; }], ends: `People hear whose place it is, and some of them come for that, and some of them stop. By the second month there are always two of them in the corner who aren't eating.\n\nShe's learned to knock before she goes into her own back room.` },
        no: { say: `"Don't take it from me. Go to a bank."`, hint: `They'd most likely turn her down. She'd have a harder time of it, and nobody to thank.`, goes: [
          { odds: 0.45, does: [new Marks('bank', 'yes'), new Esteem('girl', 'v2_tip_bank', 10), (s) => { const g = s.p('girl'); if (isAlive(g)) g.role = 'shopkeeper'; }], ends: `She goes to four. The fourth one has his lunch at {shop}, and he's never once had to ask her for the salt.\n\nShe opens with chairs that don't match. You have to wait for a table, like anybody.` },
          { does: [new Slight('girl', 'v2_tip_bank_no', 6)], ends: `She goes to four. The fourth one asks her who else there is at home, and what they think about it. The six tables go to somebody who sells lampshades.\n\nShe brings you your bread the next time that you're in. It's the middle of the loaf.` },
        ] },
      },
    },
  },
  memories: {
    v2_tip_kept: 'In {yr}, when {you} was frightened of some money, {who} told her that it was hers.',
    v2_tip_back: '{who} brought {you} his own money back, in {yr}.',
    v2_tip_wife: '{you} came to walk his wife home in {yr}, and found somebody whom {who} knew all about proposing to her.',
    v2_tip_locked: '{who} had {you} shut up over a garage on the one night that he was expected somewhere, in {yr}.',
    v2_tip_supper: '{you} laid a table for somebody in {yr}, and {who} had him locked in a room.',
    v2_tip_warned: '{who} told {you} who else would be there at ten o\'clock, in {yr}.',
    v2_tip_told: '{who} knew something about {you} in {yr} that he\'d have liked to keep to himself.',
    v2_tip_wrong: '{who} thought something of {you} in {yr} that he\'d never have thought of himself.',
    v2_tip_policeman: '{you} asked {who} for help in {yr}, and the first thing that {who} did was to go to her house and tell them.',
    v2_tip_told_her: 'In {yr} {who} heard that somebody was going to turn up with the wrong story about {your} family, and let him.',
    v2_tip_friday: '{who} let {you} have his supper, in {yr}.',
    v2_tip_west: '{you} would have had to give them the names in {yr}, and {who} put him on a train.',
    v2_tip_names: '{you} saw how quickly {who} told everybody, in {yr}.',
    v2_tip_stood: '{who} got {you} a lawyer in {yr}, when there were cheaper things to do.',
    v2_tip_surgeon: '{who} found {you} a better surgeon, in {yr}.',
    v2_tip_talked: '{who} talked somebody into an operation in {yr}, and {you} thinks about it.',
    v2_tip_let: '{who} let somebody go home and die in {yr}, and {you} would have stopped him.',
    v2_tip_fruit: '{who} told {you} in time for {you} to go and say so, in {yr}.',
    v2_tip_thirteen: '{who} did a sum for {you} in {yr}, and was decent about it.',
    v2_tip_let_him: 'For part of {yr} {you} had a daughter, because {who} hadn\'t said that it wasn\'t so.',
    v2_tip_lie: '{who} knew in {yr} what they were saying about {you} and her mother, and let them say it.',
    v2_tip_waltz: '{you} and {who} found out in {yr} that they still knew the steps.',
    v2_tip_door: '{who} got {you} across a street, in {yr}.',
    v2_tip_step: 'It was {who} who had {you} told on a doorstep, in {yr}.',
    v2_tip_asked: '{who} came to {your} kitchen in {yr}, and asked before doing anything.',
    v2_tip_plates: '{who} lent {you} the money for the plates, in {yr}, with no paper.',
    v2_tip_half: '{who} has half of {your} six tables, and has had since {yr}.',
    v2_tip_bank: '{who} told {you} to go to a bank in {yr}, and she\'s glad.',
    v2_tip_bank_no: '{who} told {you} to go to a bank, in {yr}.',
  },
  after: (s, ending) => (s.x.out === 'waltz' ? 'Two people who hadn\'t spoken since they were young went dancing again, because {you} asked one of them to open a door.'
    : ending === 'lend' ? '{you} lent a waitress the money for six tables, and there were seven when she opened.'
    : ending === 'half' ? '{you} had half of a place with six tables, and the waitress who had the other half used to knock before she went into her own back room.' : HOW[String(s.x.out)]
    // the train and the parked car are what he'd have kept to himself
    ?? (ending !== 'no' ? undefined : s.x.bank === 'yes' ? 'A waitress asked {you} for the money for six tables, and was told to go to a bank, and {you.he} had to wait for a table there like anybody.' : 'A waitress asked {you} for the money for six tables, and was told to go to a bank, and somebody sells lampshades there now.')),
});
