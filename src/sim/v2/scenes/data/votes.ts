// Four hundred votes. A young politician who can't sit down is four hundred short at ten at night, and writes the number on the back of a
// leaflet so that nobody has to say it. The player finds them, or doesn't. Then the new Senator has to go after somebody, and he's asking
// the player who. What's in plain sight from the first page: the folding chairs, the bad back, and whoever sat by the lake before him.
import { Block, Bond, Dread, Esteem, Health, Heat, Learns, Marker, Name, OutfitHeat, Owes, Rises, Shame, Slight, Standing, Result, Wound, Written, type Does } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage } from '../../../cards/stage';
import { dayOf } from '../../../calendar';
import type { Cast, Ref } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { NotePart, PersonPart } from '../../../directors/parts';
import { newHouseFor } from '../../../family';
import { makePerson } from '../../../gen';
import { openCase } from '../../../law';
import { die } from '../../../life';
import { jail, releaseFromPrison } from '../../../prison';
import { befell, destroy, makeThing, thing } from '../../../things';
import type { Person } from '../../../types';
import { age, hatred, isAlive, kinWord, P } from '../../../world';
import { me, mine, yearOf, type Ctx, type World } from '../../kit';
import { by, Contact, DeadPart, kinFeel, notIn, stranger, sum } from '../cast';
import { Deed, Marks, metIn, pastOf, runOf, said, Says, Story, Then } from '../kit';
import { Earns, Noise, Talk } from '../results';

// ---------------------------------------------------------------- who is in it

const PEOPLE = ['maker', 'young', 'helper', 'dead', 'priest', 'union', 'guard', 'rival', 'boss', 'other', 'old', 'girl', 'reporter'];
/** Not one of the others, whoever they are. */
const nobodyElse = (key: string) => notIn(...PEOPLE.filter((k) => k !== key));
/** The chairs and the back: somebody who has made a great many of the one, and the child who got the other. New to the city, and staying. */
function newMoney(c: Ctx): Cast {
  const { w, rng } = c, rich = w.hoods.filter((h) => h.wealth >= 4), hood = (rich.length ? rng.pick(rich) : w.hoods[me(w).hood]).id;
  const house = newHouseFor(c, 'anglo', hood), old = makePerson(c, { age: rng.int(64, 69), heritage: 'anglo', houseId: house.id, last: house.name, hood, tier: 'full', role: 'retired' });
  house.head = old.id; old.wealth = 60000;
  const p = makePerson(c, { age: rng.int(36, 42), heritage: 'anglo', houseId: house.id, last: house.name, hood, tier: 'full', role: 'politician', ...(old.sex === 'm' ? { father: old.id } : { mother: old.id }) });
  p.wealth = 20000; p.standing = Math.max(p.standing, 45); p.skills.presence = Math.max(p.skills.presence, 16);
  return { maker: old.id, young: p.id };
}
/** Whoever had that part in another story, if they're still alive. Only mentioned. */
class Known extends PersonPart {
  constructor(private readonly story: string, private readonly part: string) { super({ optional: true, anywhere: true }); }
  fits({ w }: Ctx): [Ref, number][] { const p = P(w, metIn(w, this.story, this.part)); return isAlive(p) ? [[p.id, 1]] : []; }
  holds(c: Ctx, who: Ref) { return isAlive(P(c.w, Number(who))); }
}
const grown = (w: World, p: Person) => p.died !== undefined && w.day - p.died < 30 * 365 && p.died - p.born > 25 * 365;
const whose = (w: World, p: Person | undefined) => { const y = me(w); return !p ? 'none' : p.id === y.father || p.id === y.mother ? 'own' : kinWord(w, y, p) ? 'kin' : 'other'; };

// ---------------------------------------------------------------- the leaflet

const leaflet = (s: Stage) => s.w.things?.find((t) => t.kind === 'v2_votes_paper' && t.gone === undefined && t.id === Number(s.x.leaflet ?? -1)) ?? thing(s.w, s.x.leaflet);
/** He has it. */
const kept = (s: Stage) => {
  const t = makeThing(s.w, 'v2_votes_paper', 'a leaflet with a politician on it', { owner: s.you, text: `It says 400, by midnight, on the back, in the handwriting of ${s.p('young')?.first ?? 'somebody'} ${s.p('young')?.last ?? ''}.` });
  new Marks('leaflet', () => t.id).run(s); new Marks('paper', 'kept').run(s);
};
const goes = (how: 'given' | 'burnt' | 'sold', line: string): Does => (s) => {
  const t = leaflet(s), y = s.p('young'); if (t) { if (how === 'burnt') destroy(s.w, t, line); else befell(s.w, t, line, how === 'given' && isAlive(y) ? y : undefined); if (how === 'sold') t.owner = undefined; }
  new Marks('paper', how).run(s);
};

// ---------------------------------------------------------------- what happens by itself

const inside = (key: string, years: number) => (s: Stage) => { const p = s.p(key); if (isAlive(p) && !p.inside) { jail(s.c, p, years, 'the taxes of nine years'); new Marks('jailed', key).run(s); } };
const locked = (s: Stage) => { const k = String(s.x.named), p = ['rival', 'boss'].includes(k) ? s.p(k) : undefined; return isAlive(p) && !!p.inside; };
/** He goes away on the Monday, unless somebody has stopped it. */
const monday = (key: 'rival' | 'boss') => new Deed(key, 4);
const falls: Does = (s) => { const p = s.p('young'); if (isAlive(p)) { p.standing = 10; p.role = 'shopkeeper'; } new Marks('fell', 'yes').run(s); };
const warm = (s: Stage) => s.x.terms !== 'cool';
/** The next chapter, in that month of the year (0 is January), whenever it next comes round. */
class In extends Result {
  constructor(readonly chapter: string, readonly month: number) { super(); }
  run(s: Stage) { const r = runOf(s.w, s.x.run), y = yearOf(s.w.day), d = s.rng.int(3, 26), day = dayOf(y, this.month, d); if (r) { r.next = this.chapter; r.day = day > s.w.day + 25 ? day : dayOf(y + 1, this.month, d); } }
}
const spring = new In('turn', 3), autumn = new In('summer', 8), july = new In('summer', 6);
/** If he lost, it takes him a year or two to get in by himself. */
const career: Does = (s) => new Then('basket', s.x.how === 'no' ? [420, 640] : [60, 110]).run(s);
const names = (who: string): Does => new Marks('named', who);
const sets = (how: string): Does => new Marks('how', how);
const feds: Does = (s) => { const o = mine(s.w); if (o) openCase(s.c, 'federal', o, 'a Senator had asked about it on television'); };

export const VOTES = new Story('v2_votes', {
  name: 'Four hundred votes', about: 'You won an election for a young senator, who now has to go after somebody.',
  years: [1958, 1966], rests: 60, first: 'count', needs: ['an outfit'],
  cast: {
    helper: new Close([RING.men, RING.friends, RING.siblings, RING.siblingsMates, RING.children, RING.nephews, RING.cousins, RING.mates], { age: [18, 70] }),
  },
  later: {
    maker: new PersonPart({ anywhere: true, optional: true, also: () => false }), young: new PersonPart({ anywhere: true, optional: true, also: () => false }),
    dead: new DeadPart((p, { w }) => grown(w, p), { better: (p, { w }) => ({ own: 400, kin: 60, other: p.hood === me(w).hood ? 1 : 0.01, none: 0 })[whose(w, p)] ?? 0 }),
    whose: new NotePart(({ w }, so) => whose(w, w.people[Number(so.dead)])), died: new NotePart(({ w }, so) => { const d = w.people[Number(so.dead)]?.died; return String(d === undefined ? '' : yearOf(d)); }),
    priest: new PersonPart({ roles: ['priest'], age: [28, 88], optional: true, also: nobodyElse('priest') }),
    union: new PersonPart({ roles: ['unionman'], age: [25, 80], optional: true, also: nobodyElse('union') }),
    guard: new PersonPart({ roles: ['clerk', 'teacher', 'patrolman'], life: false, age: [22, 75], optional: true, also: (p, c, so) => stranger(c.w, p) && nobodyElse('guard')(p, c, so) }),
    rival: new PersonPart({ life: true, age: [25, 88], optional: true, anywhere: true, also: (p, c, so) => { const o = p.outfitId === null ? undefined : c.w.outfits[p.outfitId]; return !!o && !o.small && o.boss === p.id && o.id !== mine(c.w)?.id && !p.inside && !kinWord(c.w, me(c.w), p) && nobodyElse('rival')(p, c, so); } }),
    boss: new PersonPart({ life: true, optional: true, anywhere: true, also: (p, c, so) => mine(c.w)?.boss === p.id && !p.inside && nobodyElse('boss')(p, c, so) }),
    other: new PersonPart({ life: true, age: [22, 80], optional: true, also: (p, c, so) => p.outfitId === mine(c.w)?.id && ['underboss', 'consigliere', 'capo', 'soldier'].includes(p.rank) && p.houseId !== me(c.w).houseId && p.houseId !== c.w.people[Number(so.boss)]?.houseId && nobodyElse('other')(p, c, so), better: (p) => ({ underboss: 9, consigliere: 9, capo: 5 } as Record<string, number>)[p.rank] ?? 1 }),
    old: new PersonPart({ age: [74, 92], optional: true, also: (p, c, so) => (p.outfitId !== null || p.role === 'retired' || p.role === 'idle') && !['boss', 'underboss', 'consigliere', 'capo'].includes(p.rank) && !kinWord(c.w, me(c.w), p) && nobodyElse('old')(p, c, so), better: (p, { w }) => (p.outfitId !== null ? 20 : 1) * (p.children.some((k) => isAlive(w.people[k])) ? 4 : 1) }),
    girl: new Close([RING.children, RING.grandchildren, RING.nephews], { to: 'old', age: [18, 70], optional: true, never: [], also: nobodyElse('girl') }),
    reporter: new PersonPart({ roles: ['reporter', 'editor'], age: [21, 75], optional: true, also: (p, c, so) => stranger(c.w, p) && nobodyElse('reporter')(p, c, so) }),
    agent: new Contact(), clean: new Known('v2_cleanman', 'young'),
    seen: new NotePart(({ w }) => (pastOf(w, 'v2_cameras') ? 'yes' : 'no')),
    /** What the other one said by the lake on the Tuesday. */
    theirs: new NotePart(({ w }, so) => { const r = w.people[Number(so.rival)]; return r && (hatred(w, r.id, me(w).id) > 8 || (r.rep.honour ?? 0) < 5) ? 'you' : 'nobody'; }),
    roof: sum(420), small: sum(90), lawyer: sum(300), price: sum(900), chairs: sum(260),
  },
  deeds: {
    rival: inside('rival', 6), boss: inside('boss', 8),
    other: (s) => { const p = s.p('other'); if (isAlive(p)) die(s.c, p, 'shot', undefined, { reason: 'somebody had said that it was him who talked' }); },
    old: (s) => { const p = s.p('old'); if (isAlive(p)) die(s.c, p, 'a bad heart'); },
  },
  doors: {
    turn: (s) => (s.x.paper === 'none' && s.x.how !== 'no' ? 'case' : 'lake'),
    summer: (s) => ({ rival: 'corridor', boss: 'car', you: 'hearing', old: 'oilcloth', chairs: 'chair', nobody: 'milk' } as Record<string, string>)[String(s.x.named)] ?? 'milk',
    later: (s) => (s.x.fell === 'yes' ? 'showroom' : 'room'),
  },
  chapters: {
    count: {
      stamp: 'TEN PAST TEN', art: 'table', mood: 'tense', size: 0.5, title: 'Four hundred', brings: newMoney, meets: ['priest', 'union', 'guard', 'dead'],
      words: `They're counting tonight, for one seat in the Senate, because the last man died in it. {young.name} is standing in your back room at ten past ten with a coat round {young.his} shoulders. {helper} has offered {young.him} a folding chair, and {young.he} has looked at it and said no, thank you. It's {young.his} back. It's also {young.his} money. {maker.name} makes folding chairs, and {young} is {maker.his} {young.son}: turn one over and it says {maker.last}.\n\n"I'm four hundred short," {young.he} says, "and the river wards aren't in." The other side has found three hundred in an asylum. {young.He} has a leaflet with {young.his} own face on it, and {young.he} writes on the back, so that nobody has to say it: 400, by midnight. {young.He} puts {young.his} initials. {young.He} has very good teeth. "I'm told that you know everybody down there."`,
      answers: {
        graves: { say: `"Everybody. Some of them haven't been out in years."`, if: 'dead', hint: `The whole of the cemetery is still on the register. So are some of your own.`, does: [sets('graves'), new Then('graves', [0, 0])], ends: `{young} thinks about that, and puts the cap on {young.his} pen. "Would they mind?" {young.he} says.` },
        hall: { say: `"There are sixty men in the union hall, and they've all got coats."`, if: ['union', 'guard'], hint: `The same sixty, all night. It goes by who's looking at their faces.`, does: [sets('hall'), new Then('hall', [0, 0])], ends: `"Sixty," says {young}, and does the sum, and then looks at {young.his} own coat. {young.He} takes it off and gives it to {helper}. "That's sixty-one."` },
        sisters: { say: `"What do you know about roofs?"`, if: 'priest', hint: `The sisters' home on the hill lets in the rain. There are three hundred and eighty old people in it with votes, and nobody's ever asked them.`, does: [sets('sisters'), new Then('sisters', [0, 0])], ends: `"They're expensive," says {young}. {young.He} hasn't sat down, but {young.he} has stopped looking at the clock.` },
        no: { say: `"Then you've lost. Go and tell them before the others do."`, hint: `Somebody else would find them for {young.him}. Nobody else is going to say that.`, does: [sets('no'), new Esteem('young', 'v2_votes_truth', 24), new Name('honour', 5), new Then('midnight', [0, 0])], ends: `{young.He} looks at you for a while with {young.his} mouth open, and it isn't such a good mouth when it's surprised. "Everybody else has gone to the washroom," {young.he} says. Then {young.he} does up {young.his} coat.` },
      },
    },

    // -------------------------------------------------------------- where they come from
    graves: {
      stamp: 'ELEVEN O\'CLOCK', art: 'table', mood: 'light', size: 0.4, title: '{dead} has a free evening', with: ['helper'], broken: 'midnight',
      words: [
        ['whose:own', `{helper} has the plan of the cemetery, which is better than the register, because they're in rows. {helper.He} does the writing, and four others do the walking. There are two rules. Nobody votes who was under twenty-one, and nobody votes twice, because it wouldn't be respectful.\n\n{helper.He} has done the first three rows. Now {helper.he} has stopped, with {helper.his} finger on the next one, and hasn't said anything. It's your {dead.father}. {dead.name} never voted in {dead.his} life. {dead.He} said that they were all thieves, and that the ones {dead.he} knew at least brought something when they came to the house.`],
        `{helper} has the plan of the cemetery, which is better than the register, because they're in rows. {helper.He} does the writing, and four others do the walking. There are two rules. Nobody votes who was under twenty-one, and nobody votes twice, because it wouldn't be respectful.\n\n{helper.He} has done the first three rows. Now {helper.he} has stopped, with {helper.his} finger on the next one. It's {dead.name}, who has been dead since {died}[whose:kin? , and was your {dead.kin}|, and who once lived in {dead.hood}]. "Never voted," says {helper}. "I asked. Said that they were all thieves." {helper.He} turns the pencil round. "What do you think {dead.he}'d have wanted?"`,
      ],
      answers: {
        vote: { say: `"Put {dead.him} down."`, hint: `It'd be the first time. Anybody who can read a gravestone could find it.`, does: [new Marks('voted', 'yes'), new Learns('helper', 'cunning', 0.5), (s) => { kinFeel(s.w, s.p('dead'), s.you, 'bond', 'v2_votes_dead', 5); }, new Then('midnight', [0, 0])], ends: `{helper} signs for {dead.him}, with {helper.his} tongue out. It's a better hand than {dead} ever had. At a quarter past eleven {dead.name} votes for the first time in {dead.his} life, and the woman at the table says that {dead.he}'s looking well.` },
        against: { say: `"Put {dead.him} down for the other side."`, hint: `There ought to be a few. It looks better, and it's how {dead.he}'d have done it.`, does: [new Marks('voted', 'yes'), new Name('cunning', 4), (s) => { kinFeel(s.w, s.p('dead'), s.you, 'esteem', 'v2_votes_dead', 6); }, new Then('midnight', [0, 0])], ends: `"Out of spite," says {helper}, writing it down. "That's nice. That's just like life." {helper.He} does a dozen more like it, and by the end {helper.he}'s giving them reasons.` },
        skip: { say: `"Leave {dead.him} where {dead.he} is."`, hint: `Then it has to be somebody else's.`, does: [new Marks('voted', 'no'), new Name('honour', 3), new Bond('helper', 'v2_votes_left', 8), new Then('midnight', [0, 0])], ends: `{helper} draws a line under {dead.him}, with a ruler, and goes on to the next one along. That's a plumber. He votes twice after all, to make it up.` },
      },
    },
    hall: {
      stamp: 'ELEVEN O\'CLOCK', art: 'table', mood: 'light', size: 0.4, title: 'The one with the ear', with: ['union', 'guard', 'helper'], broken: 'midnight',
      words: `{union.name} has them going round like a children's party. They go in at the front with a name on a piece of paper, and vote, and come out by the coal steps. They change coats with whoever's behind, and get another piece of paper. It's their fifth time. One of them has begun to argue with himself about the harbour tax.\n\nThe trouble's at the table. {guard.name}, who's {guard.role}, has been put there by the city to look at faces. {guard.He} has just said good evening to a man with one ear, for the third time tonight, and has written something down.`,
      answers: {
        sit: { say: `Go and sit next to {guard}.`, hint: `{guard.He} can't look at you and at them. It goes by your presence.`, goes: [
          { odds: by('presence', 0.25), does: [new Esteem('guard', 'v2_votes_sat', 8), new Then('midnight', [0, 0])], ends: `You ask {guard.him} what {guard.he} does the rest of the year. Nobody ever has. By the time that {guard.he} has got as far as {guard.his} knees, two hundred and ten people have gone past behind your shoulder, and one of them has said good evening to you twice.` },
          { does: [new Marks('talks', 'yes'), new Heat(4), new Slight('guard', 'v2_votes_fooled', 10), new Then('midnight', [0, 0])], ends: `"I'll tell you what I do," {guard.he} says. "I teach people to count." {guard.He} moves {guard.his} chair so that {guard.he} can see round you. But {guard.he} doesn't get up. It's raining, and there's only {guard.him}, and there are sixty of them.` },
        ] },
        hat: { say: `Put a hat on him, and keep going.`, hint: `{guard.He}'d know. {guard.He} might not say so until it was worth something.`, does: [new Marks('talks', 'yes'), new Slight('guard', 'v2_votes_fooled', 8), new Name('cunning', 3), new Then('midnight', [0, 0])], ends: `It's a large hat. "Good evening, Mr Appleby," says {guard}, to the hat. "And how's the other ear?"` },
        send: { say: `Send them all home, and tell {guard} why.`, hint: `You're a hundred and sixty short, and {guard.he} looks like somebody with opinions.`, goes: [
          { odds: by('presence', 0.2), does: [new Bond('guard', 'v2_votes_asked', 14), new Name('honour', 3), new Then('midnight', [0, 0])], ends: `{guard.He} listens to all of it with the pencil in {guard.his} mouth. "They've got an asylum," {guard.he} says. "I know. I had an aunt in it." {guard.He} turns the book round so that it faces you, and goes out to see if it's still raining. It takes {guard.him} forty minutes to be sure.` },
          { does: [new Marks('talks', 'yes'), new Heat(3), new Then('midnight', [0, 0])], ends: `"I see," says {guard}, and writes that down as well. {union} finds the last hundred and sixty at a bowling club, where it turns out that they were never asked for a name at all.` },
        ] },
      },
    },
    sisters: {
      stamp: 'ELEVEN O\'CLOCK', art: 'church', mood: 'warm', size: 0.4, title: 'A bucket on every landing', with: ['priest'], broken: 'midnight',
      words: `{priest.name} has the key to the home on the hill, and a torch. There are thirty-one sisters in it, three hundred and eighty old people, and a bucket on every landing. Nobody has asked any of them what they think since they went up there, and they're all awake.\n\n"The sisters would never sell a vote," says {priest}, going up in front of you. "I'll tell you that now. They'd lend one." There's a drop hanging over the seventh stair, and {priest.he} steps round it without looking. "It's the west side that's the worst."`,
      answers: {
        pay: { say: `Pay for the whole roof.`, cost: 'roof', booked: 'a roof, for the sisters', hint: `Anybody who ever asks why the sisters voted could look up and see.`, does: [new Marks('roof', 'paid'), new Bond('priest', 'v2_votes_roof', 20), new Name('generosity', 8), new Talk(2, 4), new Then('midnight', [0, 0])], ends: `All four hundred and eleven of them go down in the coal trucks with rugs round their knees. One old man votes, and comes back to the truck, and gets down again to go and see if it's still there.` },
        promise: { say: `"The Senator will see to it."`, hint: `You'd be promising with somebody else's hat.`, does: [new Marks('roof', 'promised'), new Slight('priest', 'v2_votes_promised', 6), new Slight('young', 'v2_votes_word', 5), new Name('cunning', 3), new Then('midnight', [0, 0])], ends: `"Will {young.he}?" says {priest}. {priest.He} goes and tells them. You can hear the thirty-one sisters thinking about it, all the way down the stairs. They come, in the coal trucks. They bring the buckets with them, to show {young.him}.` },
        ask: { say: `Ask them who they'd like.`, hint: `They might tell you.`, does: [new Marks('roof', 'none'), new Name('honour', 5), new Esteem('priest', 'v2_votes_asked_them', 14), new Noise('jobs', -2), new Then('midnight', [0, 0])], ends: `It's {young}, by about nine to one. The other one came once, with a photographer, and patted somebody who'd been a judge. It's gone one before the coal trucks have brought the last of them home, because they'd all like to go by the harbour.` },
      },
    },

    // -------------------------------------------------------------- the leaflet is on the table
    midnight: {
      stamp: 'TWO IN THE MORNING', art: 'table', mood: 'warm', size: 0.5, title: ['Eleven', ['how:no', 'Four hundred and two']], with: ['young'], broken: 'gone',
      words: [
        ['how:no', `{young.name} lost by four hundred and two. {young.He} said so to a hall full of people, in four sentences, and it's the best speech that {young.he} has made. Then everybody went home to be rung by the other side, and {young.he} came back here, to lie on your floor. It's the only thing that does {young.his} back any good.\n\n"You might have been wrong," {young.he} says to the ceiling. "What would you have done then?" You tell {young.him} that there are people in this city who were never elected to anything, and have never lost a vote. {young.He} laughs so much that it hurts {young.him}, and {young.he} tells you about a horse. The leaflet's still on the table, with 400 on it, face down among the glasses. {young.He} hasn't looked at it once.`],
        `{young.name} has won it by eleven votes. They've sung to {young.him}, and carried {young.him} round the room, which was a mistake, and now they've gone, and {young.he}'s lying on your floor. It's the only thing that does {young.his} back any good. "Eleven," {young.he} says to the ceiling. "You'd think that people would be more careful."\n\n{young.He} wants to know who runs this place, really, and who used to. You tell {young.him} that there are people in this city who were never elected to anything, and have never lost a vote. {young.He} laughs so much that it hurts {young.him}, and {young.he} tells you about a horse. The leaflet's still on the table, with 400 on it, face down among the glasses. {young.He} hasn't looked at it once.`,
      ],
      answers: {
        tell: { say: `Pick it up. "I'll look after this."`, hint: `It'd finish {young.him}, in {young.his} own handwriting. {young.He}'d know where it was.`, does: [kept, new Marks('told', 'yes'), new Dread('young', 'v2_votes_kept', 10), career], ends: `"I thought that you might," says {young}. {young.He} still doesn't look round. "Not in a bank," {young.he} says after a bit. "I know who sits on the banks."` },
        pocket: { say: `Put it in your pocket, and say nothing.`, hint: `{young.He}'s looking at the ceiling.`, does: [kept, new Name('cunning', 4), career], ends: `You put the glasses in the sink while you're there. {young.He} has got to where the horse is in the swimming pool. {young.He} stops for a moment, and then the horse goes on.` },
        burn: { say: `Burn it in the saucer, where {young.he} can see.`, hint: `{young.He}'d owe you, and you'd have nothing but that to show for it.`, does: [new Marks('paper', 'burnt'), new Bond('young', 'v2_votes_burnt', 26), new Name('honour', 6), career], ends: `{young.His} face goes last. {young.He} has got up on one elbow, which costs {young.him} something, and {young.he} watches until it's out. "That was the good photograph," {young.he} says.` },
        give: { say: `"You've left something on the table."`, hint: `{young.He} could go home and sleep.`, does: [new Marks('paper', 'given'), new Bond('young', 'v2_votes_gave', 18), new Name('honour', 4), career], ends: `You have to put it into {young.his} hand, because {young.he} can't get up. {young.He} looks at the back, and then at {young.his} own face on the front. "I wondered how long you'd be," {young.he} says.` },
        leave: { say: `Get {young.him} a pillow, and go to bed.`, hint: `It's late. Somebody will do the table in the morning.`, does: [new Marks('paper', 'none'), new Esteem('young', 'v2_votes_pillow', 8), career], ends: `In the morning there's a dent in the pillow, and the table has been done. {helper} says that it wasn't {helper.him}.` },
      },
    },

    // -------------------------------------------------------------- a career has begun
    basket: {
      stamp: 'TUESDAY AND WEDNESDAY', art: 'paper', mood: 'light', size: 0.4, title: 'Fruit', with: ['young'], broken: 'gone', meets: ['rival', 'boss', 'clean'],
      words: [
        ['how:no', `{young.name} has got in after all. There was another seat, and {young.he} won it by nine thousand, and nobody can find anything wrong with it. They've given {young.him} a committee, with seven telephones. On Tuesday {young.he} makes a speech. "There are people in this city who were never elected to anything," {young.he} says, "and have never lost a vote." It's in all four papers. It's yours. You said it to {young.him} when {young.he} was on your floor.\n\nOn Wednesday there's a basket of fruit at your door, as big as a dog, with a pineapple in the middle. The card says that {young.he} hopes you're well, and that {young.he} still thinks about that night, and that it was the best line in the speech.`],
        `They've given {young.name} a committee, with seven telephones, and on Tuesday {young.he} makes a speech. "There are people in this city who were never elected to anything," {young.he} says, "and have never lost a vote." It's in all four papers. It's yours. You said it to {young.him} when {young.he} was on your floor.\n\nOn Wednesday there's a basket of fruit at your door, as big as a dog. There are nine oranges, and a pineapple standing up in the middle. [seen:yes? The card says that {young.he} saw you in front of that other committee, and that you were wasted on them.|The card says that it was the best line in it, and that {young.he} hopes you're not cross.]`,
      ],
      answers: {
        write: { say: `Eat it, and write to thank {young.him}.`, hint: `{young.He}'d like that. Everybody else will be writing about the speech.`, does: [new Esteem('young', 'v2_votes_thanks', 6), new Marks('terms', 'warm'), spring], ends: `You put that [how:no? it was a very good line|the oranges were very good, and that you'd counted them]. It takes three of you to get into the pineapple, and {helper} has to have a stitch.` },
        front: { say: `Go to the next speech, and sit in the front row.`, hint: `On one of the chairs. {young.He}'d have to say it to your face.`, does: [new Marks('front', 'yes'), new Standing(2), new Heat(3), new Learns('young', 'nerve', 1), spring], ends: `{young.He} sees you at "never elected". {young.He} goes straight on, and doesn't change a word. But at the end {young.he} looks down at you with {young.his} eyebrows up, like somebody who has just played you a piece on the piano.` },
        ready: { say: `Have a lawyer go through the books, from the beginning.`, cost: 'lawyer', booked: 'a lawyer, to read', hint: `The fruit's from somebody who has begun to want things.`, does: [new Marks('ready', 'yes'), new Noise('rackets', -6), new Learns('you', 'acumen', 0.5), spring], ends: `He's there for nine days. He finds a horse that's still being fed, and a cupboard full of somebody else's stamps. When he goes, you've got a set of books that you could read out in church.` },
        send: { say: `Send the pineapple on to {rival.name}, with the Senator's card.`, if: 'rival', hint: `{rival.He} runs {rival.outfit}, and {rival.he}'d wonder what {rival.he} had done to be so liked. So would {young.name}.`, does: [new Marks('pine', 'yes'), new Slight('young', 'v2_votes_pine', 8), new Name('cunning', 5), new Learns('you', 'cunning', 0.5), spring], ends: `{helper} leaves it on the step and rings the bell. By Friday it's all over the city that {rival.name} has got a Senator, and {rival.he} hasn't said that {rival.he} hasn't.` },
      },
    },
    case: {
      stamp: 'THE FEDERAL BUILDING', art: 'paper', mood: 'tense', size: 0.6, title: 'They want the calendar as well', with: ['young'], broken: 'gone',
      words: `Four of them come at breakfast, with a trolley. They take the books, and the other books, and a butcher's calendar with some sums on it. {young.name} tells the Courier that there's one name at the top of {young.his} list, and that {young.he}'s sorry to see it there. {young.He} hasn't rung you.\n\n{helper} thinks that {helper.he} knows why. In the week after the count, somebody went through all your dustbins. They were very polite about it, and wanted to know if anybody had seen a leaflet. So {young.he} hasn't got it, and {young.he} thinks that you have, and that you aren't saying.`,
      answers: {
        go: { say: `Go and tell {young.him} that you never had it.`, hint: `{young.He}'d have to believe you. You'd have nothing in your hand.`, does: [new Marks('honest', 'yes'), new Esteem('young', 'v2_votes_said_so', 14), new Then('lake', [6, 14])], ends: `You get as far as {young.his} secretary. "It went out with the glasses," you say. "Tell {young.him} that." The next morning the trolley comes back, with the calendar on the top, and there's a map in it, with a cross by a lake.` },
        bluff: { say: `"Tell {young.him} it's quite safe."`, hint: `It isn't anywhere. It goes by your cunning.`, goes: [
          { odds: by('cunning', 0.3), does: [new Marks('bluff', 'yes'), new Dread('young', 'v2_votes_kept', 12), new Name('cunning', 5), new Then('lake', [6, 14])], ends: `It's back by the afternoon, all of it, and somebody has mended the trolley. There's a map in the calendar with a cross on it, by a lake. It says to come alone, and that there'll be something to eat.` },
          { does: [new Marks('terms', 'cool'), names('you'), new Marks('staged', 'no'), new Heat(8), autumn], ends: `"Then {young.he}'d like you to read out what it says," says the lawyer. You can remember the number. You can't remember which corner the initials were in, and that's what they've asked you.` },
        ] },
        stand: { say: `Let them read it.`, hint: ['It would be the whole summer, with your name on it.', ['ready:yes', `There's nothing in there now that you couldn't read out in church.`]], goes: [
          { when: 'ready:yes', does: [names('nobody'), new Heat(-8), new Noise('rackets', -6), new Name('cunning', 4), autumn], ends: `They read it for seven weeks. On the last page your lawyer has written "Thank you for your interest." {young} has nobody now, and it's nearly summer.` },
          { does: [names('you'), new Marks('staged', 'no'), new Heat(10), new OutfitHeat(12), feds, autumn], ends: `It takes them five weeks to get to the calendar. "What's this?" they say. It's the Thursday that nobody can explain, and it's in your handwriting. The committee would like to see you, with the lights on.` },
        ] },
      },
    },

    // -------------------------------------------------------------- an hour north
    lake: {
      stamp: 'AN HOUR NORTH', art: 'piers', mood: 'dark', size: 0.7, title: 'One of them is egg', with: ['young'], broken: 'gone', meets: ['rival', 'boss', 'other', 'old', 'clean'], opens: [new Marks('lake', 'yes')],
      words: `The last mile hasn't got any lamps. {helper} stays with the car. {young.name} is standing down by the water, with a parcel, and there are two folding chairs, open, side by side. [rival? There's a cigar end by the leg of yours. {young} doesn't smoke.|]\n\n{young.He} has made the sandwiches {young.self}, and you can tell. [pine:yes? But first {young.he} tells you that {rival.name} has been showing people the card off the pineapple. |]"I have to go after somebody," {young.he} says, when you've both looked at the lake for a bit. "They gave me until the summer. Everybody will be watching who. If it's somebody small I'm a joke, and if it's nobody I'm finished. It could be you. You'd be very good. I don't want it to be you, I've been awake about it." {young.He} holds out both hands. "One of them's egg," {young.he} says. "I'd have the egg."`,
      answers: {
        cigar: { say: `"Who had this chair before me?"`, hint: `Somebody has been sitting in it long enough to get to the end of a cigar.`, if: 'rival', does: [new Marks('asked', 'cigar'), new Learns('you', 'cunning', 1), new Says('noticed', () => ({ how: 'knew' })), new Then('who', [0, 0])], ends: `{young.He} sees it, and says a short word. "{rival.name}. On Tuesday." {young.He} pushes it into the grass with {young.his} shoe. "[pine:yes? {rival.He} thanked me for the pineapple. |]I asked {rival.him} what I'm going to ask you. [theirs:you? {rival.He} said your name before I'd got the paper off the sandwich.|{rival.He} ate the sandwich, and told me that {rival.he} didn't know any names. {rival.He} must be the only person in New Harrow who doesn't.]"` },
        back: { say: `"Sit down. What did you do to your back?"`, hint: `{young.He} has carried two chairs all this way, and hasn't once looked at them.`, does: [new Marks('asked', 'back'), new Bond('young', 'v2_votes_back', 14), new Then('who', [0, 0])], ends: `"I tested them," says {young}. "Up and down, four hundred times, for every new one. I was six. {maker} had a watch." {young.He} says it to the lake. "They paid for this coat. The army bought every one of them twice, and only got them once, and I'm supposed to be finding out who's dishonest." {young.He} doesn't sit down.` },
        paper: { say: `"You haven't asked me about the leaflet."`, hint: `{young.He} hasn't, and you've been here for ten minutes.`, does: [new Marks('asked', 'paper'), new Learns('you', 'presence', 0.6), new Then('who', [0, 0])], ends: [
          ['paper:kept', `"I know where it is. I left it there for you," says {young}. "I lay on that floor for a quarter of an hour, waiting for you to pick it up. Everybody where I work belongs to somebody by the end of the first year. I thought that I'd sooner choose." {young.He} looks as pleased as {young.he} did [how:no? when {young.he} got to the end of the horse|with eleven]. "If it gets out, I'm selling chairs. So I sleep very well. You should try it."`],
          ['paper:burnt', `"You're the only one who's ever had me in one hand," says {young}, "and a match in the other. I've never told anybody. They'd think that one of us was a fool." {young.He} looks at the lake. "I go round and round it. I can't work out which."`],
          ['paper:given', `"It's in my shoe," says {young}. {young.He} means it. {young.He} puts {young.his} foot up on the chair, to show you. "When they tell me that I'm the coming thing, I walk about on it."`],
          ['bluff:yes', `"No," says {young}. "I thought that if you'd got it you'd have brought it up in the car park." {young.He} waits, and {young.he}'s smiling. "It went out with the glasses, didn't it? You nearly had me. I'd ordered a new trolley."`],
          [['how:no', '!honest:yes'], `"I went home without it," says {young}. "I was so tired. Somewhere in this city there's a dustman who could finish me in an afternoon." {young.He} has thought about it. "I wave to all of them. It has been worth about two thousand votes."`],
          `"You said that it went out with the glasses," says {young}. "I decided to believe it. I was awake all night deciding." {young.He} looks at {young.his} sandwich. "I'd left it there for you, you know. I'd sooner that it was you than somebody I hadn't had a drink with."`,
        ] },
        eat: { say: `Take one, and let {young.him} talk.`, hint: `{young.He} can't bear a silence. Most of them can't.`, does: [new Marks('asked', 'eat'), new Learns('you', 'presence', 1), new Marks('easy', 'yes'), new Then('who', [0, 0])], ends: `You take the egg. There's some shell in it. {young.He} lasts as long as your first half. "The others on the committee have a list of their own," {young.he} says. "[boss? {boss.name}'s on it, and so are you|You're on it], and they don't bring sandwiches. If I've got somebody, they'll put it away. That's all I'm for." {young.He} hasn't touched {young.his} own sandwich. "I practised this in the car. It was much better."` },
      },
    },
    who: {
      stamp: 'BY THE LAKE', art: 'piers', mood: 'tense', size: 0.8, title: '{young.He} folds up the paper', with: ['young'], broken: 'gone',
      words: `{young.He} has finished, and folds the paper into a square, and puts it away in {young.his} pocket. {young.He}'s going to be somebody who never dropped any. Out in the dark a bird gets up off the water and thinks better of it.\n\n"I'd be fair," says {young}. "I'd have to be good at it, too. I'm sorry about that. I am quite good." {young.He} asks how your people are, and gets their names right. [clean? {young.He} tells you that it was {clean.name} who first said that you were somebody to ask.|{young.He} finishes the one about the horse.] It has been a nice evening, and that's what's the matter with it. Then {young.he} puts {young.his} hands in {young.his} pockets. "I'll go after whoever you say," {young.he} says. "I won't ask you why. I'll start in the morning."`,
      answers: {
        rival: { say: `"{rival.name}."`, if: 'rival', hint: ['{rival.He} runs {rival.outfit}. There\'d be room in the city afterwards. {rival.He}\'d wonder who.', [['asked:cigar', 'theirs:nobody'], '{rival.He} runs {rival.outfit}. {rival.He} sat here on Tuesday, and didn\'t know any names.'], [['asked:cigar', 'theirs:you'], '{rival.He} runs {rival.outfit}. {rival.He} said yours with {rival.his} mouth full.']], does: [names('rival'), autumn], ends: `"{rival.last}," says {young}, trying it. {young.He} nods. {young.He} shakes your hand for a long time, and then folds up one of the chairs and leaves the other. {helper} doesn't ask you anything until you can see the lights of the bridge, and then {helper.he} only asks what was in the sandwich.` },
        boss: { say: `"{boss.name}."`, if: ['boss', 'other'], hint: `You sit at {boss.his} table. By the winter there'd be an empty chair at the head of it.`, does: [names('boss'), new Name('honour', -10), new Learns('you', 'cunning', 1), autumn], ends: `It's the first time that you've seen {young} without anything to say. "I had supper there," {young.he} says. "{boss} speaks very well of you." But {young.he} has to start somewhere. "Flour," you say. {young.He} picks up one of the chairs, and it takes {young.him} three tries to get it shut.` },
        you: { say: `"Me. And you'd lose."`, hint: `{young.He}'d get a summer out of it, and you'd be the one who walked down the steps. If {young.he} kept to it.`, does: [names('you'), new Marks('staged', 'yes'), new Bond('young', 'v2_votes_took_it', 22), autumn], ends: `"Could I lose well?" says {young}. You go through it, up and down by the water, until one in the morning. {young.He} wants to be allowed to hit the table. You want to be asked about your mother, and to look at the ceiling. "We'd be marvellous," {young.he} says.` },
        old: { say: `"{old.name}."`, if: 'old', hint: `{old.He}'s {old.age}. The telephone hasn't rung since they put it in. You'd have to ask {old.him} first.`, does: [names('old'), new Name('cunning', 4), new Then('summer', [10, 20])], ends: `"Who?" says {young}. You tell {young.him}. {young.He} listens to all of it, and at the stairs {young.he} starts to laugh, and has to hold on to the chair. "Is {old.he} dangerous?" "{old.He} was," you say. "To pigeons." "Ask {old.him}," {young.he} says. "Oh, please ask {old.him}."` },
        chairs: { say: `"Look under your chair."`, if: ['maker', (s) => s.x.asked === 'back' || s.you.skills.acumen >= 14], hint: `There's a name stamped on it. Everybody would be watching who, and nobody would believe their eyes.`, does: [names('chairs'), new Learns('you', 'acumen', 1), new Name('cunning', 6), new Says('noticed', () => ({ how: 'knew' })), july], ends: `{young.He} turns it over. {young.He} doesn't need to: {young.he} has known it since {young.he} could read. {young.He} stands there with it upside down against {young.his} good coat, and the lake goes on making its small noises. "Up and down," {young.he} says. "Four hundred times."` },
        paper: { say: `Put the leaflet on the grass, between the chairs.`, if: 'paper:kept', hint: `Then it isn't you, and it isn't anybody. {young.He} says that {young.he} isn't afraid of it. One of you would find out.`, does: [names('nobody'), new Marks('grass', 'yes'), new Marks('terms', 'cool'), new Dread('young', 'v2_votes_grass', 24), autumn], ends: `{young.He} looks at {young.his} own face for some time, down there in the wet. "You brought it," {young.he} says. "I'd have bet you a hundred dollars that you'd leave it at home." You put it back in your pocket. {young.He} gives you the other sandwich to take with you. {young.He} isn't hungry.` },
        nobody: { say: `"Nobody. Go home, and find something useful to do."`, if: '!paper:kept', hint: `{young.He} has asked you for a name. It goes by your presence[easy:yes? , and you've let {young.him} hear {young.self}|][pine:yes? , and there's still the matter of the pineapple|].`, goes: [
          { odds: (s) => Math.min(0.9, by('presence', 0.25)(s) + (s.x.easy === 'yes' ? 0.25 : 0) + (s.x.how === 'no' ? 0.15 : 0) - (s.x.pine === 'yes' ? 0.15 : 0)), does: [names('nobody'), new Name('honour', 6), new Esteem('young', 'v2_votes_nobody', 14), autumn], ends: `"That's what I was afraid of," says {young}. {young.He} throws the crusts in for whatever's out there. "They'll give me the milk. Do you know that? There's a committee about milk." {young.He} carries both of the chairs back up to the road, one on each side.` },
          { does: [names('you'), new Marks('staged', 'no'), autumn], ends: `"Then it's you," says {young}. {young.He} says it very kindly. "I did ask. I'll be fair, and I'll be as quick as I can." {young.He} gives you the rest of the sandwiches for the drive, and you've eaten them both before you're home.` },
        ] },
      },
    },

    // -------------------------------------------------------------- the summer of whoever it was
    corridor: {
      stamp: 'COURTROOM FOUR', art: 'court', mood: 'dark', size: 0.7, title: '"Did you get the egg?"', with: ['rival', 'young'], broken: 'empty',
      words: `It has been {rival.name} all summer. There was a photograph of {rival.his} house on the front page, with an arrow. This morning they found {rival.him} guilty, of the taxes of nine years, and on Monday they'll take {rival.him} away for six. {rival.He} has asked if {rival.he} could have five minutes with you, in the corridor. There's a row of folding chairs. {rival.He} takes the one at the end, and gets out a cigar.\n\n"Did you get the egg?" says {rival}. "I got the other one." {rival.He} isn't looking at you. "I was there on the Tuesday. [theirs:you? I said it was you, so I can't complain. {young.He} told me it was a pity. {young.He} said that you'd been so nice to {young.him} about {young.his} back.|I said that I didn't know any names. I thought, whoever {young.he} asks next, they'll say the same.]"`,
      answers: {
        mine: { say: `"I was there on the Thursday."`, hint: `{rival.He} knows. You'd be the one who said it.`, does: [new Wound('rival', 'v2_votes_named', 14), new Esteem('rival', 'v2_votes_owned', 16), new Name('honour', 8), monday('rival'), new Then('press', [220, 330])], ends: `"Thursday," says {rival}. {rival.He} lights it, at last, under the sign that says not to. "It rained, Thursday." {rival.He} smokes about an inch, and then gives you the rest of it to hold, because they've come to the door for {rival.him}.` },
        care: { say: `"Who's looking after your people?"`, cost: 'price', booked: 'six years, for somebody else\'s house', hint: `It'd be every month, and you'd have to sit in the kitchen while they counted it.`, does: [new Slight('rival', 'v2_votes_named', 9), new Owes('rival', 'v2_votes_care', 20), new Name('honour', 6), new Talk(2, 6), monday('rival'), new Then('press', [220, 330])], ends: `"Nobody, yet." {rival.He} looks at you then. {rival.He} writes down an address and a figure, on the back of the charge, and underneath {rival.he} puts who can't eat nuts.` },
        save: { say: `Give {rival.him} the leaflet.`, if: 'paper:kept', hint: `{rival.He}'d be home by Monday. {young} would never speak to you again, and {young.he}'d be right.`, does: [goes('given', 'It bought six years back, in a corridor.'), (s) => { const t = leaflet(s), r = s.p('rival'); if (t && isAlive(r)) t.owner = r.id; }, new Marker('rival', 'life', 'kept him out of prison with a piece of paper'), new Bond('rival', 'v2_votes_saved', 26), new Wound('young', 'v2_votes_used', 18), new Marks('terms', 'cool'), new Then('press', [220, 330])], ends: `{rival.He} reads both sides of it, twice. "Look at the teeth on {young.him}," {rival.he} says. On Monday the government finds that it has added something up wrong. {rival} sends you a box of cigars, and {young.name} sends you nothing, by special messenger: an envelope, with {young.his} name on the back.` },
        shrug: { say: ['"You should have said a name."', ['theirs:you', '"You said mine first. I heard it was very quick."']], hint: `It's true. Six years is a long time to think of an answer.`, does: [new Wound('rival', 'v2_votes_named', 26), new Dread('rival', 'v2_votes_cold', 14), new Name('menace', 6), monday('rival'), new Then('press', [220, 330])], ends: `{rival} nods, as though you'd told {rival.him} the time. {rival.He} gets up, and folds the chair, and looks underneath it, and shows you what's stamped there. "It's a good family," {rival.he} says. "I'd stay close to them."` },
      },
    },
    car: {
      stamp: 'MONDAY MORNING', art: 'car', mood: 'dark', size: 0.8, title: 'Three people knew about the flour', with: ['boss', 'other'], broken: 'empty',
      words: `{boss.name} has asked you to ride down with {boss.him}. It was {boss.his} name all summer, and this morning at ten they'll take {boss.his} watch and {boss.his} shoelaces off {boss.him}, and give them back in eight years. {boss.He}'s wearing {boss.his} good suit. {boss.He} has asked the driver to go by the fish market.\n\n"They had the flour," says {boss}, when you're nearly there. "I sat in that court and I listened to them have the flour. There were three of us who ever knew about it. There's me." They're putting out the ice, and {boss.he} watches them do it. "There's {other.name}. I've known {other} since {other.he} had one shirt. And there's you. I've been sitting up since Friday, hoping that it was {other}."`,
      answers: {
        me: { say: `"It wasn't {other}."`, hint: `Nobody else would ever have to pay for it.`, does: [new Wound('boss', 'v2_votes_named_boss', 34), new Esteem('boss', 'v2_votes_owned', 14), new Name('honour', 12), new Standing(-4), monday('boss'), new Then('press', [220, 330])], ends: `"No," says {boss}. {boss.He} doesn't say anything else until the steps. Then {boss.he} takes off {boss.his} watch, because they'd only scratch it, and puts it on your wrist {boss.self}, and does up the strap. It's one hole too tight. {boss.He} leaves it like that.` },
        other: { say: `"It was {other}."`, hint: `{boss.He} wants to hear it. It would be done before the end of the month.`, does: [new Wound('boss', 'v2_votes_told_flour', 45, 'other'), new Bond('boss', 'v2_votes_told_me', 14), new Name('honour', -20), new Rises('you', 3), new Deed('other', 19), monday('boss'), new Then('press', [220, 330])], ends: `{boss} shuts {boss.his} eyes. "Thank you," {boss.he} says. "I know that wasn't easy." {boss.He} holds on to your hand the whole way up the steps. On your way home the driver, who has heard nothing, has the radio on very loud.` },
        turn: { say: `"Turn the car round."`, if: 'paper:kept', hint: `The leaflet would do it, today. You'd have to say why you had it, and why you'd waited until the fish market.`, does: [goes('given', 'It turned a car round, on a Monday morning.'), new Bond('boss', 'v2_votes_saved', 24), new Slight('boss', 'v2_votes_waited', 12), new Wound('young', 'v2_votes_used', 18), new Marks('terms', 'cool'), new Then('press', [220, 330])], ends: `{boss} reads it at the kerb, with the engine running. {boss.He} looks at the date. "Since then," {boss.he} says. "You've had this since then." By the afternoon somebody downtown has lost fourteen boxes, and there's a dinner. {boss.He} puts you on {boss.his} right. {boss.He} doesn't take {boss.his} eyes off you all night.` },
        fish: { say: `Look at the fish.`, hint: `{boss.He}'d know, and you'd neither of you have said it.`, does: [new Wound('boss', 'v2_votes_named_boss', 26), new Learns('you', 'discretion', 0.6), monday('boss'), new Then('press', [220, 330])], ends: `There's a boy holding up an eel for somebody to look at. The car goes on standing there. "I'll tell them that it was the bookkeeper," says {boss}, in the end. "He's dead. He won't mind." {boss.He} knocks on the glass, and you drive on.` },
      },
    },
    hearing: {
      stamp: 'THE HEARING ROOM', art: 'court', mood: 'tense', size: 0.8, title: 'Nine microphones', with: ['young'], broken: 'gone',
      words: [
        ['staged:yes', `It has gone beautifully. {young.name} has been shouting at you since Tuesday, and {young.he} hits the table with the flat of {young.his} hand, just as you showed {young.him}. You've declined to answer in three different suits. You both come up by the back stairs in the mornings, and don't look at each other. On the second day there was a sandwich on the radiator, in wax paper, with no shell in it.\n\nThere's one question left. You settled it by the lake, because it sounds well at the end, and you know what to say. The lights are very hot. {young.He} takes off {young.his} glasses. "Have you and I," says the Senator, "ever met before today?"`],
        `{young.name} said that {young.he}'d be fair, and that {young.he}'d be good at it, and {young.he} has been both, since Tuesday. {young.He} has your butcher, and {young.he} has a Thursday. {young.He} isn't enjoying it. {young.He} stands up the whole time, with one hand in the small of {young.his} back, and the papers have been saying that {young.he} looks like a President.\n\nAt ten to four {young.he} gets to the end of a page. "Have you and I," says the Senator, "ever met before today?" You can see {young.him} hear it. It's on {young.his} list, because it's on everybody's, and {young.he} has read it out. There are nine microphones, and nobody coughs.`,
      ],
      answers: {
        no: { say: `"No, Senator."`, hint: `You're under oath, and so is the ceiling. {young.He}'d never forget it.`, does: [new Owes('young', 'v2_votes_no_senator', 26), new Marker('young', 'large', 'said "No, Senator" into nine microphones'), new Heat(-6), new Marks('terms', 'warm'), new Then('press', [220, 330])], ends: `"Thank you," says {young}. {young.He} drops {young.his} pencil, and has to be helped with it. [staged:yes? The Courier says that you were the rock on which the Senator broke. {young.He} has it framed, and nobody knows why.|There are no further questions. You can see from where you are that there were eleven more pages of them.]` },
        joke: { say: `"I'd have remembered the teeth."`, hint: `It goes by your presence. The whole country would be laughing at one of you.`, goes: [
          { odds: by('presence', 0.3), does: [new Talk(8, 4), new Standing(5), new Heat(-4), new Esteem('young', 'v2_votes_teeth', 12), new Then('press', [220, 330])], ends: `It takes them a second. Then it's the reporters, and then the clerk, and then a woman at the back who can't stop. {young.name} laughs too, with {young.his} hand over {young.his} mouth. You can't buy a drink in {helper.hood} for the rest of the year. Somebody does the teeth, in every bar, with a piece of orange peel.` },
          { does: [new Talk(4, -4), new Heat(6), new Slight('young', 'v2_votes_teeth', 8), new Then('press', [220, 330])], ends: `Nobody laughs. It goes out into the lights and it stays there. "Let the record show," says {young}, quite gently, "that I have them." That's what they laugh at.` },
        ] },
        floor: { say: `"You were on my floor."`, hint: `Into nine microphones. It'd be the end of {young.him}, and it wouldn't do you much good either.`, does: [new Wound('young', 'v2_votes_floor', 24), new Shame('young', 'v2_votes_floor', 20), falls, new Heat(10), new Talk(10, -4), new Marks('terms', 'cool'), new Written(`{you.name} told the Senate that {young.name} had been on {you.his} floor.`, () => [], { weight: 3, public: true }), new Then('later', [500, 800])], ends: `{young.He} puts {young.his} papers together, and knocks the edges straight. {young.He} could call you a liar. You can see {young.him} look at it, and decide that {young.he} won't. "Yes," says {young}. "It's a very good floor." Then they're all shouting, and {young.he} walks out through the middle of it with {young.his} hand on {young.his} back.` },
        sentence: { say: `"I decline to answer that question."`, hint: `Everybody would know what that meant. It'd be about both of you.`, does: [new Heat(4), new Dread('young', 'v2_votes_declined', 14), new Marks('terms', 'cool'), new Learns('you', 'discretion', 0.6), new Then('press', [220, 330])], ends: `It goes quiet from the front to the back. You've declined to say where you were born, and whether you own a hat, and nobody minded. "That one?" says the Senator beside {young.him}. {young} thanks you, and closes the file. {young.He} spells your name wrong in the report, on purpose, all the way through.` },
      },
    },
    oilcloth: {
      stamp: 'TWO FLIGHTS UP', art: 'table', mood: 'light', size: 0.5, title: '"What would I have done?"', with: ['old', 'young'], broken: 'milk', meets: ['girl'],
      words: `{old.name} lives up two flights in {old.hood}, and has put a collar on, because you rang first. {old.He} has got out the good cups. {old.He}'s {old.age}. {old.He} used to be somebody, for about a year and a half, and there's a photograph of it over the stove.\n\nYou explain it. {old.He}'d be the head of everything. {old.He}'d have been doing it in secret, the whole time, from this kitchen. It would be on the television, every day, until the autumn. {old} gets up and shuts the window. {old.He} sits down again and moves the sugar. "What would I have done?" {old.he} says. "Not the numbers. I was never in the numbers. It's common. What else have they got?"`,
      answers: {
        list: { say: `"What would you like?"`, hint: `{old.He}'s had ten years to think about it.`, does: [new Bond('old', 'v2_votes_asked_old', 16), new Name('cunning', 3), new In('stoop', 6)], ends: `{old.He}'d like two banks, a judge, and the big fire. {old.He}'d like to have been behind the milk. {old.He} won't have anything with a horse in it, because of {old.his} mother. You've filled both sides of the paper when {old.he} puts {old.his} hand on yours. "And that I never talked," {old.he} says. "Put that at the top."` },
        truth: { say: `"They could put you away for it."`, hint: `{old.He} ought to know. {old.He} might say no.`, does: [new Bond('old', 'v2_votes_told_old', 22), new Name('honour', 5), new In('stoop', 6)], ends: `"For how long?" says {old}. You tell {old.him} that it could be ten years. {old.He} works it out on {old.his} fingers, and starts to smile. "Ten years!" {old.he} says. "That's very good of them."` },
        girl: { say: `Ask {girl.name} first.`, if: 'girl', hint: `{girl.He}'s {old.his} {girl.kin}, and does {old.his} shopping.`, does: [new Marks('girlsaid', 'yes'), new Esteem('girl', 'v2_votes_asked_girl', 14), new Slight('old', 'v2_votes_behind', 5), new In('stoop', 6)], ends: `"{old.He} can't get up the stairs without stopping," says {girl}. "Did {old.he} tell you that? {old.He} told you that {old.he} was admiring the banister." {girl.He} thinks about it for a whole day. Then {girl.he} rings you. "{old.He} has been singing," {girl.he} says. "I don't know what to do. {old.He} has been singing since you went."` },
        no: { say: `Drink the coffee, and ask about the photograph instead.`, hint: `{old.He} hasn't said yes yet. {young} would have nobody.`, does: [names('nobody'), new Bond('old', 'v2_votes_coffee', 10), new Marks('terms', 'cool'), new In('milk', 8)], ends: `It takes an hour and a half, and there are eight people in it, and {old} is the only one who's still up two flights of anything. At the door {old.he} holds on to your sleeve. "The banks, though," {old.he} says. "I could have done the banks."` },
      },
    },
    stoop: {
      stamp: 'THE STOOP', art: 'street', mood: 'warm', size: 0.6, title: 'The most dangerous man in America', with: ['old', 'young'], broken: 'milk',
      words: `{old.name} has a cream suit. There are reporters on {old.his} stoop from seven in the morning, and they've brought their own folding chairs. {old.He} comes down at ten and denies everything. {old.He} denies it so well that two people have confessed to {old.him}. A farmer in Nebraska has sent {old.him} a ham. [girl? {girl}, who's {old.his} {girl.kin}, has stopped speaking to you: it was the photograph of the kitchen curtains.|The woman downstairs sells lemonade, and has put up a sign.]\n\nOn Friday {old.he} goes in front of {young.name} and the whole country. This morning {old.he} went grey on the stairs, and sat down on the ninth step, and said that {old.he} was thinking. The doctor would sign something. {old.He} has asked you to come up, and to shut the door.`,
      answers: {
        friday: { say: `Do up {old.his} collar for {old.him}.`, hint: `It could kill {old.him}. {old.He} knows that, and {old.he} has had the suit pressed.`, does: [new Marks('oldend', 'friday'), new Bond('old', 'v2_votes_friday', 20), new Slight('girl', 'v2_votes_collar', 14), new Written('{old.name} told the Senate that {old.he} had nothing to say, and said it for three hours.', 'old', { weight: 3, public: true }), new Deed('old', 9), new Then('press', [220, 330])], ends: `"I never talked," {old.he} tells them, for three hours. {young} asks if {old.he}'s the head of it all. "Who's asking?" says {old}. {young} says that it's the United States Senate. "Never heard of {old.him}," says {old}. They have to stop the clock. It's in every paper in the country on the Saturday, and on the Sunday week {old.he} doesn't wake up. {old.He} has got them all out on the bed.` },
        note: { say: `Send for the doctor.`, hint: `{old.He}'d live. {old.He}'d have a long time to tell you what {old.he} thought of it.`, does: [new Marks('oldend', 'note'), new Wound('old', 'v2_votes_note', 14), new Bond('girl', 'v2_votes_note', 18), new Health('old', 15), new Then('press', [220, 330])], ends: `The committee's sorry to hear it. By the Tuesday the stoop's empty, and somebody has taken the lemonade in. {old} sits at the window in the cream suit. When you come up, {old.he} asks the wall to tell you that {old.he}'s out.` },
        kitchen: { say: `Tell {young} to bring the Senate up here.`, hint: `{young.He} owes you a summer. You'd have to be seen asking for it.`, does: [new Marks('oldend', 'kitchen'), new Bond('old', 'v2_votes_kitchen', 28), new Bond('girl', 'v2_votes_kitchen', 14), new Heat(6), new Slight('young', 'v2_votes_stairs', 5), new Then('press', [220, 330])], ends: `Five Senators come up two flights with a camera, and sit in a row in the kitchen, on five folding chairs. {old} makes them coffee. {old.He} denies the banks, and shows them the photograph. {young} stands by the stove, because of {young.his} back, and at the end {old.he} asks {young.him} if {young.he} has eaten. You're in the picture, in the doorway, holding the milk.` },
      },
    },
    chair: {
      stamp: 'YOUR DOOR', art: 'door', mood: 'warm', size: 0.7, title: '{maker} has brought a chair', with: ['maker', 'young'], broken: 'empty',
      words: `Nobody had ever seen it done. {young.name} has gone after {young.his} own {maker.father}, on television, for the price of a folding chair. Every army camp in the country had paid for them twice. The papers have had to send out for larger letters. Everybody says that {young.he} can be anything now.\n\n{maker.name} has come to see you by {maker.self}. {maker.He}'s {maker.age}, and {maker.he} has a chair under {maker.his} arm. {maker.He} opens it with one hand, in your doorway, without looking, and sits down on it. "Somebody told me that it was you who said it," {maker.he} says. "I'm not cross. The army did pay me twice, that's quite true. But they're good chairs." {maker.He} bounces, to show you. "I'd like one person to say that they're good chairs."`,
      answers: {
        good: { say: `"They're very good chairs."`, hint: `You've sat on a great many of them, and not one ever shut on you.`, does: [new Bond('maker', 'v2_votes_good_chairs', 18), new Name('generosity', 3), new Marks('makerend', 'good'), new Then('press', [220, 330])], ends: `"Four hundred times," says {maker}. "Up and down. We tested every one of them." {maker.He} pats it, and gets up, and leaves it with you. {maker.He}'s out on bail, and hasn't anywhere to be until October.` },
        back: { say: `"{young.He} can't sit on one."`, if: ['asked:back'], hint: `{maker.He} might not know. Nobody else would tell {maker.him}.`, does: [new Marks('makerend', 'back'), new Name('honour', 4), new Slight('maker', 'v2_votes_back_told', 5), (s) => { const m = s.p('maker'), y = s.p('young'); if (isAlive(m) && isAlive(y)) { new Bond('maker', 'v2_votes_mended', 20, 'young').run(s); new Bond('young', 'v2_votes_mended', 20, 'maker').run(s); } }, new Then('press', [220, 330])], ends: `{maker} is still smiling, for a moment, from the bouncing. "It's from football," {maker.he} says. "{young.He} told us that it was football." {maker.He} gets off the chair. {maker.He} stands and looks at it, and then {maker.he} tries to close it, and can't find the catch.` },
        buy: { say: `"I'll take two hundred."`, cost: 'chairs', booked: 'two hundred folding chairs', hint: `There's nobody else buying. You'd have to find somewhere to put them.`, does: [new Bond('maker', 'v2_votes_bought', 16), new Name('generosity', 6), new Block(3), new Marks('makerend', 'buy'), new Then('press', [220, 330])], ends: `{maker.He} writes it down in a little book, with the date, and gives you the trade price. They come on a Thursday. There isn't a wedding or a wake in {helper.hood} for years afterwards that doesn't have {maker.last} stamped underneath it.` },
        me: { say: `"I said it. Anybody could have."`, hint: `{maker.He} came a long way to be told something else.`, does: [new Wound('maker', 'v2_votes_easy', 10), new Learns('you', 'presence', 0.5), new Marks('makerend', 'me'), new Then('press', [220, 330])], ends: `"Was it?" says {maker}. {maker.He} looks at it again, all round, like somebody who's lost a stone out of a ring. "I must have made nine million," {maker.he} says. "I never turned one over."` },
      },
    },
    milk: {
      stamp: 'ONE IN THE MORNING', art: 'telephone', mood: 'plain', size: 0.5, title: '"Do you know what\'s in it?"', with: ['young'], broken: 'gone',
      words: `They've given {young.name} the milk. {young.He} had nobody to go after by the summer, so now {young.he}'s the chairman of what a pint ought to cost, in a room without a window. {young.He} rings you at one in the morning. "Do you know what they put in it?" {young.he} says. "I do. I know all of it."\n\nThat isn't why {young.he} has rung. The others have a list of their own, and they've got as far as you. On Thursday they're going to ask {young.him}, under oath, whether {young.he} knows you. [grass:yes? {young.He} hasn't forgotten what you put on the grass.|] "I can say one thing or the other," says {young}. "I've practised them both. I thought that I'd ask you which."`,
      answers: {
        never: { say: `"That we've never met."`, hint: `{young.He}'d be lying for you, and {young.he}'s got such good teeth for it.`, does: [new Bond('young', 'v2_votes_lied', 14), new Heat(-5), new Name('honour', -3), new Marks('lied', 'yes'), new Then('press', [220, 330])], ends: `{young.He} does it very well. {helper} hears it on the radio, in the car. "Who?" says {young}, as if you were somebody's aunt. You find that you turn it off.` },
        yes: { say: `"That we have. Tell them about the [lake:yes? sandwich|floor]."`, hint: `It'd be true. They'd both of you have to stand there and be looked at.`, does: [new Esteem('young', 'v2_votes_yes', 20), new Heat(8), new Talk(4, 6), new Name('honour', 8), new Marks('terms', 'warm'), new Then('press', [220, 330])], ends: `"Yes," says {young.name}, under oath. "I like {you.him}. I've asked {you.him} for advice twice, and {you.he} was right both times." Nobody has ever said anything like that in that room, and they don't know what to write down. They ask {young.him} about the milk.` },
        dairy: { say: `"That I came to you about the milk."`, hint: `It goes by your cunning, and by how much you can learn about milk by Thursday.`, goes: [
          { odds: by('cunning', 0.35), does: [new Name('cunning', 6), new Heat(-3), new Talk(3, 2), new Learns('you', 'acumen', 0.6), new Esteem('young', 'v2_votes_dairy', 10), new Then('press', [220, 330])], ends: `They send for you, to be sure. You talk for fifty minutes about butterfat. {young} asks you two questions, and writes down the answers, and it turns out afterwards that {young.he} wanted to know. You're quoted in the report, on page ninety, as a friend of the consumer.` },
          { does: [new Heat(6), new Talk(2, -3), new Then('press', [220, 330])], ends: `"How many quarts are there in a churn?" says somebody at the end of the row, who grew up with cows. You say eleven. You always say eleven. {young} puts a hand over {young.his} eyes.` },
        ] },
      },
    },
    empty: {
      stamp: 'THE END OF THE SUMMER', art: 'paper', mood: 'plain', size: 0.4, title: 'There was only the name',
      words: `It never got as far as a court. The name that you gave {young.him} was on the front page for the whole of June, with an arrow, and then the owner of it wasn't there to be tried. The committee has thanked everybody and gone to the sea. You still have the square of wax paper in the pocket of that coat.`,
      answers: {
        keep: { say: `Leave it there.`, does: [new Learns('you', 'discretion', 0.4), new Then('press', [220, 330])], ends: `The cleaner sends it back in an envelope, pinned to the sleeve, with a note to say that they never throw anything away.` },
        ask: { say: `Ask {helper} what people are saying.`, if: 'helper', does: [new Learns('you', 'cunning', 0.4), new Then('press', [220, 330])], ends: `"About what?" says {helper}. {helper.He} looks at the road. "I've never been to any lake."` },
      },
    },

    // -------------------------------------------------------------- somebody has been counting
    press: {
      stamp: 'A VISITOR', art: 'paper', mood: 'tense', size: 0.5, title: ['Somebody has been counting', ['agent', '{agent} would like to borrow something'], [['how:graves', 'voted:yes', 'reporter'], '{dead} has had a visitor']], meets: ['reporter', 'agent'],
      words: [
        ['agent', `{agent.name} doesn't write anything down, and has never told you who {agent.he} works for. {agent.He} has admired your curtains. {agent.He} says that there's a feeling, where {agent.he} comes from, that {young.name} may be President one day. They like to know a President before he knows them.\n\n"There's a story that {young.he} tells at dinners," {agent.he} says. "It has a floor in it, and a horse. The first time, it had a leaflet in it too, with a number on the back. Now it doesn't. We wouldn't use it. We'd only like to have it." {agent.He} says what it would be worth, and it's a good deal. {agent.He} hasn't touched {agent.his} coffee. {agent.He} asks if you made it {you.self}.`],
        [['how:graves', 'voted:yes', 'reporter'], `{reporter.name} of the Courier has been to see {dead.name}. "{dead.He}'s in the fourth row," says {reporter}, "under a yew. Dead since {died}." {reporter.He} opens a notebook. "{dead.He} voted in the special election, at a quarter past eleven at night. I wondered what had brought {dead.him} out."\n\n{reporter.He} has found nineteen of them, in {reporter.his} lunch hours. You can't hang a Senator on nineteen graves. There's a story that {young.name} tells at dinners, about a floor, and a horse. {reporter} has heard it four times. The first time, there was a leaflet in it. {reporter.His} editor would pay for that as if it were a house.`],
        [['how:hall', 'reporter'], `{reporter.name} of the Courier has bought a drink for a man with one ear. "He says that he voted seven times," says {reporter}, "and that he only agreed with it twice." {reporter.He} has a notebook, with a drawing in it of a very large hat.\n\nNobody hangs a Senator on a man with one ear. There's a story that {young.name} tells at dinners, about a floor, and a horse. {reporter} has heard it four times. The first time, there was a leaflet in it. {reporter.His} editor would pay for that as if it were a house.`],
        [['how:sisters', 'reporter'], `{reporter.name} of the Courier has been up to the home on the hill, to do something about old age. "They're all mad about politics up there," {reporter.he} says. "Three hundred and eighty of them. One of them told me that he'd been down in a coal truck." {reporter.He} opens a notebook. "[roof:paid? It's a lovely roof.|They've still got the buckets.]"\n\nNobody hangs a Senator on a coal truck. There's a story that {young.name} tells at dinners, about a floor, and a horse. {reporter} has heard it four times. The first time, there was a leaflet in it. {reporter.His} editor would pay for that as if it were a house.`],
        `{young.name} tells a story at dinners. It's about the night of a count, and it has a floor in it, and a horse in a swimming pool. {young.He} does the horse very well. {young.He} never says whose floor it was.\n\n[reporter? {reporter.name} of the Courier has heard it four times, and has written it down each time, because {reporter.he} hasn't got anything else to do at dinners. "The first time, there was a leaflet in it," says {reporter}. "It had a number on the back. The second time, there wasn't." {reporter.He} has worked out the floor. {reporter.His} editor would pay for the leaflet as if it were a house.|The Courier has noticed that there used to be a leaflet in it, with a number on the back, and that now there isn't. They've worked out the floor. They'd pay for the leaflet as if it were a house.]`,
      ],
      answers: {
        sell: { say: `Sell it.`, if: 'paper:kept', hint: `A house is a house. {young} would be selling chairs by the end of the week.`, does: [goes('sold', 'It was sold, to somebody who said that they only wanted to have it.'), new Earns('price', 4, 'a leaflet'), new Wound('young', 'v2_votes_sold', 28), falls, new Name('honour', -12), new Marks('terms', 'cool'), new Then('later', [700, 1100])], ends: `They count it out on your table, among the glasses. By Thursday it's on the front page, both sides of it, and the teeth have come out very well. {young.name} is asked if it's {young.his} handwriting. {young.He} holds it up to the window. "I left it there on purpose," {young.he} says, and nobody can find out what {young.he} means.` },
        send: { say: `Say that there isn't one, and send it to {young} by hand.`, if: ['paper:kept', 'young'], hint: `{young.He} hasn't asked for it. It'd be the only thing that you've ever had on {young.him}.`, does: [goes('given', 'It was sent back to the one who wrote it, in a sandwich.'), new Bond('young', 'v2_votes_sent', 30), new Marks('terms', 'warm'), new Name('honour', 8), new Then('later', [700, 1100])], ends: `{helper} takes it, between two pieces of bread, in wax paper. {young} opens it at {young.his} desk, in front of four people who want something, and asks them all to wait outside. {helper} says that {young} ate the bread.` },
        burn: { say: `When they've gone, burn it.`, if: 'paper:kept', hint: `Nobody would know. {young.He}'d go on being careful of you, for nothing.`, does: [goes('burnt', 'It was burnt in a saucer, with nobody there.'), new Learns('you', 'discretion', 1), new Name('cunning', 2), new Then('later', [700, 1100])], ends: `The face goes last. You put the saucer under the tap. For a week or two you find that you still go to that drawer, to see that it's there.` },
        keep: { say: `"What leaflet?"`, if: 'paper:kept', hint: `They'd be back. Somebody else might come instead, at night.`, does: [new Learns('you', 'cunning', 0.6), new Heat(3), new Then('later', [700, 1100])], ends: `They thank you for the coffee. That night you take it out of the drawer and put it behind the photograph over the piano, and then you lie there and think about who has dusted that. In the morning it's in your shoe.` },
        lie: { say: `"There was never any leaflet."`, if: '!paper:kept', hint: `There isn't one in this house, anyhow. You'd have to look sorry about it.`, does: [new Marks('stood', 'yes'), new Esteem('young', 'v2_votes_stood', 14), new Name('cunning', 2), new Then('later', [700, 1100])], ends: `You look so sorry about it that you're asked if you'd like a cigarette. A week later there's a melon on your step, with no card. You need both arms to carry it in.` },
        tell: { say: `Tell it from the beginning.`, if: '!paper:kept', hint: `There's nothing to show for it. It'd be your word, about a Senator. It goes by your presence.`, goes: [
          { odds: by('presence', 0.05, 0.6), does: [new Wound('young', 'v2_votes_sold', 24), falls, new Heat(8), new Name('honour', -4), new Marks('terms', 'cool'), new Then('later', [700, 1100])], ends: `You tell it well. You remember the coat, and the glasses, and what the horse did next. It's the horse that does it. {young.name} always stops at the swimming pool. {young.He} resigns on a Friday, standing up.` },
          { does: [new Slight('young', 'v2_votes_told', 12), new Talk(3, -6), new Marks('terms', 'cool'), new Then('later', [700, 1100])], ends: `It's a wonderful story, everybody says so, and there isn't a word of it that anybody would print. "A Senator," they say, "on the floor?" But somebody must have told {young.him}. A card comes, with {young.his} name on it and nothing else.` },
        ] },
      },
    },

    // -------------------------------------------------------------- years later
    room: {
      stamp: 'THE GRAND BALLROOM', art: 'stage', mood: 'warm', size: 0.7, title: ['Table sixty', [warm, 'It\'s a very long way across a ballroom']], with: ['young'], broken: 'gone',
      words: [
        [warm, `There are nine hundred people here tonight, on nine hundred folding chairs, and you're at table sixty, by the kitchen. People say that {young.name} will be President. {young.He}'s begun to stand like one. You know what that is: it's {young.his} back.\n\n{young.He} has got as far as a bishop when {young.he} sees you. You look at your roll. There are six people round {young.him} whose whole work it is to know who you are, and one of them has a hand on {young.his} elbow. {young.He} takes the hand off, and gives it back. Then {young.he} crosses the room. It goes quiet in front of {young.him}, a table at a time, until you can hear {young.his} shoes. "They've put you by the kitchen," says {young}. "What have you done?"`],
        `There are nine hundred people here tonight, on nine hundred folding chairs, and you're at table sixty, by the kitchen. People say that {young.name} will be President. {young.He}'s begun to stand like one. You know what that is: it's {young.his} back.\n\n{young.He} has seen you. You can tell by how careful {young.he} is not to. {young.He}'s telling them about the night that {young.he} [how:no? lost|won by eleven], and they're all laughing. When {young.he} comes to whose floor it was, {young.he} looks straight over their heads at you, and there's a pause, about as long as it takes to put a cap on a pen. Then {young.he} says that it was a taxi driver's. Later on the crowd turns round, as crowds do, and there {young.he} is, a yard away, with {young.his} hand half out.`,
      ],
      answers: {
        free: { say: [`"There's somebody still in Coldwater."`, [(s) => locked(s) && s.x.named === 'boss', '"{boss.name} is still in Coldwater."'], [(s) => locked(s) && s.x.named === 'rival', '"{rival.name} is still in Coldwater."']], if: locked, hint: `You put {young.him} up to it, and {young.he} could undo it with a telephone. {young.He} might not like being asked in here.`, does: [(s) => { const p = s.p(String(s.x.named)); if (isAlive(p) && p.inside) { releaseFromPrison(s.c, p, 'pardon'); new Bond(String(s.x.named), 'v2_votes_out', 20).run(s); } }, new Slight('young', 'v2_votes_asked_out', 5), new Name('honour', 6)], ends: `{young.He} goes on smiling, because people are watching. "Is it cold up there?" says {young}. You say that it's in the name. {young.He} takes a pen out of somebody's pocket and writes on {young.his} cuff. It's done by the Thursday, and it says in the paper that it was somebody's health.` },
        give: { say: `Give {young.him} the leaflet.`, if: 'paper:kept', hint: `{young.He} doesn't need it any more. There are nine hundred people looking.`, does: [goes('given', 'It was given back, in a ballroom, on the day that he had stopped needing it.'), new Bond('young', 'v2_votes_sent', 30), new Marker('young', 'life', 'gave the leaflet back'), new Name('honour', 10), new Name('generosity', 4)], ends: `You've had it so long that it has gone soft, like cloth. {young.He} knows what it is before {young.he} has turned it over. "Would you like me to sign it?" says {young}, for the people who are watching, and {young.he} does, across {young.his} own face. Then {young.he} folds it up very small, and forgets to let go of your hand.` },
        eat: { say: `"Have you eaten?"`, hint: `{young.He} never does, at these. People will wonder what you said.`, does: [new Bond('young', 'v2_votes_supper', 14), new Talk(4, 4), new Standing(3)], ends: `{young.He} looks at your plate. {young.He} looks round at the six of them. Then {young.name} goes out through the swing doors, and you go after {young.him}, and the two of you have egg sandwiches, standing up, with the cooks. The soup's late for nine hundred people. {young.He} says that there's shell in it. {young.He} says it very fondly.` },
        ask: { say: `Ask {young.him} for something for {helper}.`, if: 'helper', hint: `[lake:yes? {helper.He} waited in a car for you once, for three hours, by a lake, and never asked.|{helper.He} has been saying for years that {helper.he} once lent a Senator a chair.]`, does: [new Marks('helped', 'yes'), new Bond('helper', 'v2_votes_harbour', 20), new Rises('helper', 6), new Heat(-12, 'helper'), new Name('generosity', 4)], ends: `"Does {helper.he} like boats?" says {young}. {helper} is an Assistant Harbour Commissioner by the spring. There's a hat. {helper.He} has nothing to do with the harbour, and wears it in the bath.` },
        bow: { say: `Look at your roll.`, hint: `{young.He} could go on past, and it would never have happened.`, does: [new Esteem('young', 'v2_votes_roll', 12), new Learns('you', 'discretion', 1), new Heat(-3)], ends: `{young.He} stops, all the same. {young.He} puts a hand on the back of your chair, and leans on it, for {young.his} back's sake, and says to the whole of table sixty that it's nice to see so many people. {young.He} leaves it there a good deal longer than that takes. When you turn your roll over, somebody has put an orange under it.` },
      },
    },
    showroom: {
      stamp: 'A SHOWROOM', art: 'door', mood: 'plain', size: 0.5, title: 'They come in green as well', with: ['young'], broken: 'gone',
      words: `You only go in because it's raining. It's a long room with a hundred folding chairs in it, all open, facing a wall. {young.name} is at the far end in a grey dust coat, showing one to a lady from a choir. {young.He} opens it with one hand, without looking. {young.He} has got rather heavier. The teeth are the same.\n\nThe lady will think about it. {young} comes down between the rows with {young.his} hand out before {young.he} has seen who it is, and then {young.he} has seen, and it's still out. "They come in green as well," {young.he} says.`,
      answers: {
        buy: { say: `"I'll have two."`, cost: 'small', booked: 'two folding chairs', hint: `[lake:yes? You know of some water that they could go beside.|You've got the room.]`, does: [new Bond('young', 'v2_votes_two', 16), new Name('generosity', 3)], ends: `{young.He} writes out the ticket, and asks where they're to go. You say [lake:yes? an hour north, and that the last mile hasn't got any lamps|the back room, and that there's always been one too few]. {young.He} gets to the end of the line before {young.he} stops writing. "I'd have to bring them myself," says {young}. "I could do Tuesday."` },
        sorry: { say: `"It was a good speech, about the vote."`, hint: `You gave {young.him} the best line in it.`, does: [new Esteem('young', 'v2_votes_line', 14), new Name('honour', 3)], ends: `"It was the best thing that I ever said," says {young}. "I've had it on a card." {young.He} has, too. It's over the till, next to one about breakages. Underneath, in small letters, {young.he} has put your initials.` },
        sit: { say: `Sit down in the front row, and wait for the rain to stop.`, hint: `{young.He} might want to say something. {young.He}'s had time to think of it.`, does: [new Slight('young', 'v2_votes_rain', 4), new Learns('you', 'presence', 0.5)], ends: `{young.He} doesn't say anything. After a while {young.he} comes and stands next to you, with {young.his} hands behind {young.him}, and the two of you look at the wall. "It would have been you, you know," says {young}. "I'd have made you Ambassador somewhere. Somewhere with a lake."` },
      },
    },
    gone: {
      stamp: 'THE EVENING PAPER', art: 'paper', mood: 'dark', size: 0.4, title: 'The good photograph',
      words: `{young.name} isn't going to be President. It's on the front page, with the good photograph, the one from the leaflets. It says that {young.he} was the coming thing, and it says who has sent flowers. Your name isn't in it anywhere. There's a picture of the lawn at the back of the house, with rows and rows of folding chairs, and somebody has gone to the trouble of putting one at the front that nobody's to sit in.`,
      answers: {
        flowers: { say: `Send fruit.`, cost: 'small', booked: 'a basket, with nine oranges', does: [new Bond('maker', 'v2_votes_fruit', 10), new Name('generosity', 2)], ends: `Nine oranges, and a pineapple. {helper} takes it round to the back. There are hundreds of wreaths, {helper.he} says, and people kept coming over to look at it.` },
        fold: { say: `Cut it out, and put it in a drawer.`, does: [new Learns('you', 'discretion', 0.4)], ends: `It's a good likeness, until you turn it over. There's half of an advertisement for milk on the back.` },
      },
    },
  },
  memories: {
    v2_votes_truth: '{who} told {you} that {you} had lost, in {yr}, when everybody else had gone to the washroom.',
    v2_votes_dead: '{who} got a dead relation of {you} out to vote in {yr}. It was the first time that anybody had managed it.',
    v2_votes_left: '{who} went through the whole cemetery with {you} in {yr}, and left one of them asleep.',
    v2_votes_sat: '{who} sat next to {you} on the night of the count in {yr}, and asked about the knees.',
    v2_votes_fooled: '{you} said good evening to the same man all night in {yr}. {who} thought that {you} hadn\'t noticed.',
    v2_votes_asked: '{who} told {you} the truth about some coats in {yr}, and {you} went to look at the rain.',
    v2_votes_roof: '{who} put a roof on the home on the hill in {yr}, and {you} threw the buckets out.',
    v2_votes_promised: '{who} promised {you} a roof in {yr}, with somebody else\'s hat on.',
    v2_votes_word: '{who} promised a roof in {you}\'s name in {yr}, and there are still thirty-one people writing about it.',
    v2_votes_asked_them: '{who} went up the hill in {yr}, and asked the old people what they thought. {you} held the torch.',
    v2_votes_kept: '{who} has something in {you}\'s handwriting from {yr}, and it isn\'t in a bank.',
    v2_votes_burnt: '{who} had {you} in one hand in {yr}, and a match in the other.',
    v2_votes_gave: '{who} gave {you} back a leaflet in {yr}. {you} would have had to get up for it.',
    v2_votes_pillow: '{who} got {you} a pillow in {yr}, on the night that everybody else sang.',
    v2_votes_pine: '{who} sent a pineapple round the city in {yr} with {you}\'s card on it.',
    v2_votes_thanks: '{who} wrote to {you} about some fruit in {yr}, when everybody else was writing about the speech.',
    v2_votes_said_so: '{who} told {you} in {yr} that it had gone out with the glasses, and it had.',
    v2_votes_back: '{who} asked {you} about the back in {yr}, by a lake, and waited for the answer.',
    v2_votes_took_it: '{who} let {you} shout for a whole summer in {yr}.',
    v2_votes_grass: '{who} put a piece of paper on the grass in front of {you} in {yr}, and picked it up again.',
    v2_votes_nobody: '{you} asked {who} for a name in {yr}, and {who} said to find something useful to do.',
    v2_votes_named: '{who} was at the lake on the Thursday, in {yr}. {you} had been there on the Tuesday.',
    v2_votes_owned: '{who} said so, to {you}\'s face, in {yr}.',
    v2_votes_care: '{who} has sat in {you}\'s kitchen every month since {yr}, and knows who can\'t eat nuts.',
    v2_votes_saved: '{who} got {you} home on a Monday in {yr}, with a leaflet.',
    v2_votes_used: '{you} trusted {who} with a leaflet in {yr}, and {who} spent it on somebody else.',
    v2_votes_cold: '{you} got six years in {yr}, and a piece of advice from {who}.',
    v2_votes_named_boss: 'Three people knew about the flour in {yr}. {you} still counts them, and always gets to {who}.',
    v2_votes_told_flour: '{you} heard in {yr} that it was {who} who had talked about the flour.',
    v2_votes_told_me: '{who} told {you} a name in {yr}, outside the fish market, when it wasn\'t easy.',
    v2_votes_waited: '{who} could have turned the car round at any time that summer, and did it in {yr} at the fish market.',
    v2_votes_no_senator: '{who} said "No, Senator" to {you} in {yr}, under oath, into nine microphones.',
    v2_votes_teeth: '{who} said something about {you}\'s teeth in {yr}, and people still do it with orange peel.',
    v2_votes_floor: '{who} told the whole country in {yr} whose floor {you} had been on.',
    v2_votes_declined: '{who} declined to say in {yr} whether {you} had ever met, and everybody looked at {you}.',
    v2_votes_asked_old: '{who} came up two flights in {yr} to ask {you} what {you} would like to have done.',
    v2_votes_told_old: '{who} told {you} in {yr} that it could be ten years. Nobody had been so polite to {you} for a long time.',
    v2_votes_asked_girl: '{who} asked {you} first, in {yr}, before there were reporters on the stoop.',
    v2_votes_behind: '{who} asked the family, in {yr}, before asking {you}.',
    v2_votes_coffee: '{who} came up two flights in {yr}, and asked {you} who everybody was in the photograph.',
    v2_votes_friday: '{who} did up {you}\'s collar on a Friday in {yr}.',
    v2_votes_collar: '{who} did up a collar in {yr} that ought to have been taken off.',
    v2_votes_note: '{who} sent for a doctor in {yr}, on the Tuesday before the Friday.',
    v2_votes_kitchen: '{who} got the Senate up two flights of stairs in {yr}, and they all had coffee.',
    v2_votes_stairs: '{who} made {you} carry five chairs up two flights in {yr}.',
    v2_votes_good_chairs: '{who} said that they were good chairs, in {yr}, when nobody else would.',
    v2_votes_back_told: '{who} told {you} something in {yr} about a back. It wasn\'t football.',
    v2_votes_mended: '{who} and {you} talked in {yr}, for the first time since the watch.',
    v2_votes_bought: '{who} bought two hundred chairs from {you} in {yr}, and paid the trade price.',
    v2_votes_easy: '{who} told {you} in {yr} that it had been easy to see.',
    v2_votes_lied: '{you} told them under oath in {yr} that {you} had never heard of {who}, and did it very well.',
    v2_votes_yes: '{who} told {you} to say yes, in {yr}, and to say it with the lights on.',
    v2_votes_dairy: '{who} talked for fifty minutes about butterfat in {yr}, and {you} took notes.',
    v2_votes_sold: '{who} sold {you} in {yr}, for about the price of a house.',
    v2_votes_sent: '{who} gave {you} back a leaflet, in {yr}, on a day when {you} hadn\'t asked.',
    v2_votes_stood: 'Somebody asked {who} about a leaflet in {yr}, and {who} was so sorry that there wasn\'t one.',
    v2_votes_told: '{who} told a story about {you} in {yr}, with a floor in it.',
    v2_votes_out: '{who} said {you}\'s name in a ballroom in {yr}, and somebody wrote it on a cuff.',
    v2_votes_asked_out: '{who} asked {you} for something in front of nine hundred people in {yr}, and {you} had to smile.',
    v2_votes_supper: '{who} asked if {you} had eaten, in {yr}, and they had it standing up, with the cooks.',
    v2_votes_harbour: '{who} said a word for {you} in {yr}, and there was a hat.',
    v2_votes_roll: '{who} looked at a bread roll in {yr}, so that {you} could walk past, and {you} didn\'t.',
    v2_votes_two: '{who} bought two chairs from {you} in {yr}, and {you} brought them round on a Tuesday.',
    v2_votes_line: '{who} gave {you} the best line that {you} ever said, and told {you} so again in {yr}.',
    v2_votes_rain: '{who} came in out of the rain in {yr}, and {you} was selling chairs.',
    v2_votes_fruit: '{who} sent nine oranges to {you}\'s house in {yr}, and a pineapple.',
  },
  after: (s) => {
    if (s.holds(said('hearing:floor'))) return '{you} told the whole of the Senate whose floor {young.name} had been on, and the Senator said that it was a very good floor.';
    if (s.x.paper === 'sold') return undefined;
    if (s.x.oldend !== undefined) return 'For one summer {old.name} was the most dangerous man in America, at nearly eighty, and {you} was the one who had gone up two flights to ask.';
    if (s.x.makerend !== undefined) return 'A Senator who wanted a name once asked {you} for one, by a lake, and {you} said to look under the chair.';
    if (s.x.named === 'you') return 'A Senator asked {you}, into nine microphones, whether the two of them had ever met.';
    if (s.x.how === 'no') return 'On the night of the count {you} told {young.name} that it was lost, when everybody else had gone to the washroom.';
    return '{young.name} lay on {you}\'s floor until two in the morning, on the night of the count, and was the best company that there had ever been in that room.';
  },
});
