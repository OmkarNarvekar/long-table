// The dead man's dog. Every morning it sits outside the door of the hardest person that he works with, and looks. The street thinks that it's
// accusing somebody. There are three things that it could mean, and which it is was settled when the story was cast: they did it, or they've
// been feeding it for years, or they were the only one who went up there. Where there's no killing in it, it's the last: a line-up is for a
// killing, and what the dog gives away instead is five years of Sundays that the family never heard of. Each of them calls the dog by the wrong name, or by the right one,
// on the first page, and buys something different from the butcher. The player can ask, and may be better off if he doesn't.
import { Block, Bond, Dread, Esteem, Heat, Learns, Name, Slight, Wound } from '../../../../cards/results';
import '../../../../cards/family/card';
import type { Stage } from '../../../../cards/stage';
import type { Cast } from '../../../../director';
import { Close, RING } from '../../../../directors/close';
import { NotePart, PersonPart, ReasonPart } from '../../../../directors/parts';
import { addHeat } from '../../../../law';
import { secretPhrase } from '../../../../player';
import { nm, numberWord } from '../../../../text';
import { befell, makeThing } from '../../../../things';
import { closeKin, isAlive, P, type Ctx } from '../../../../world';
import { free, me, type Person, type World } from '../../../kit';
import { family, say as says } from '../../../own/state';
import { by, DeadPart, kinFeel, notIn, stranger, sum } from '../../cast';
import { Marks, said, Story, Then } from '../../kit';
import { Jailed, Noise, Talk } from '../../results';

const CAUSES = ['age', 'illness', 'accident', 'murder'];
const hard = (w: World, p: Person | undefined): p is Person => free(w, p) && p.id !== me(w).id && p.outfitId !== null && p.outfitId === me(w).outfitId && ['associate', 'soldier', 'capo'].includes(p.rank) && stranger(w, p);
/** The one who really did it, if it's somebody whom he works with. Then it's their door. */
const killer = (w: World, dead: Person | undefined) => { const k = dead && P(w, dead.killer); return hard(w, k) ? k : undefined; };
const deadOf = (w: World, so: Cast) => w.people[Number(so.dead)];
/** Nobody in it has the same name as somebody else in it. */
const own = (w: World, so: Cast, p: Person) => p.first !== me(w).first && !Object.values(so).some((k) => typeof k === 'number' && w.people[k]?.first === p.first && k !== p.id);
/** Somebody has a dog now. It's still the same one in twenty years' time, and it has had a past. */
const goesTo = (who: string, text: string) => (s: Stage) => {
  const p = s.p(who), t = s.w.things?.find((x) => x.kind === 'dog' && x.gone === undefined && x.id === s.n('dog')); if (!p) return;
  if (t) befell(s.w, t, text, p); else new Marks('dog', () => makeThing(s.w, 'dog', 'A brown dog called Major', { owner: p, text }).id).run(s);
};
const atHome = (s: Stage) => { const p = family(s.w)[0]; if (p) says(s.w, p.id, 'It has eaten part of the hall, and nobody\'s to say anything.', true); };
/** It has sat down on his feet in front of everybody, and they've all made up their minds. */
const chosen = (s: Stage) => {
  const p = s.p('man'); if (!p) return; const did = s.x.truth === 'did';
  kinFeel(s.w, s.p('dead'), p, 'wound', 'v2_dog_sat', did ? 16 : 11, true); p.rep.menace = Math.min(100, p.rep.menace + 10); addHeat(p, did ? 14 : 7);
};
const knew = (s: Stage) => s.x.know === 'yes';
/** On to the police, or to the family. */
const onward = (after: readonly [number, number]) => (s: Stage) => new Then(s.x.row === 'yes' ? 'line' : 'house', after).run(s);
/** It comes out that they're soft. */
const softened = (s: Stage) => { const p = s.p('man'); if (p) { p.rep.menace *= 0.3; p.rep.generosity = Math.min(100, p.rep.generosity + 15); p.standing = Math.max(0, p.standing - 5); } };
const hidden = (s: Stage) => s.p('guest')?.secrets.find((q) => !q.knownBy.includes(s.you.id));

export const DOG = new Story('v2_s_dog', {
  name: 'The dead man\'s dog', about: 'It won\'t leave one of yours alone, and the street has started to wonder why.', small: true,
  years: [1920, 2019], rests: 50, first: 'street', needs: ['people of his own'],
  cast: {
    dead: new DeadPart((p, { w }) => { const d = w.day - (p.died ?? 0), k = P(w, p.killer); return d >= 14 && d < 130 && CAUSES.includes(p.cause ?? '') && w.day - p.born > 27 * 365 && stranger(w, p) && p.rank !== 'boss' && p.killer !== me(w).id && (!isAlive(k) || free(w, k)); },
      { better: (p, { w }) => (killer(w, p) ? 20 : p.cause === 'accident' && p.killer === undefined ? 12 : 1) * (p.hood === me(w).hood ? 3 : 1) }),
    man: new Close([RING.men, RING.mates], { age: [22, 68], never: [], also: (p, { w }, so) => { const d = deadOf(w, so), k = killer(w, d); return hard(w, p) && !closeKin(w, d).includes(p) && (k ? k.id === p.id : own(w, so, p)); }, better: (p, { w }, so) => (1 + p.kills * 2 + p.skills.nerve / 4) * (p.hood === deadOf(w, so).hood ? 6 : 1) }),
    truth: new ReasonPart({
      did: ({ w }, so) => { const d = deadOf(w, so); return d.killer === Number(so.man) ? 10 : d.cause === 'accident' && d.killer === undefined ? 3 : 0; },
      fed: ({ w }, so) => (deadOf(w, so).cause === 'murder' && deadOf(w, so).killer !== Number(so.man) ? 1 : 0),
      kind: ({ w }, so) => { const d = deadOf(w, so); return d.killer === Number(so.man) || (d.cause === 'murder' && isAlive(P(w, d.spouse))) ? 0 : 1; },
    }),
    // whether there's a killing to have a line-up for. Where there isn't, what the dog gives away is where somebody has been going
    row: new NotePart(({ w }, so) => (so.truth === 'did' || deadOf(w, so).cause === 'murder' ? 'yes' : 'no')),
    wed: new NotePart(({ w }, so) => (isAlive(P(w, deadOf(w, so).spouse)) ? 'yes' : 'no')),
    shop: new PersonPart({ life: false, age: [24, 78], roles: ['shopkeeper'], also: (p, c, so) => stranger(c.w, p) && own(c.w, so, p) && !closeKin(c.w, deadOf(c.w, so)).includes(p) }),
    law: new PersonPart({ life: false, age: [24, 66], roles: ['sergeant', 'detective'], also: (p, c, so) => own(c.w, so, p) && !closeKin(c.w, deadOf(c.w, so)).includes(p) }),
    kin: new Close([(w, p) => [P(w, p.spouse)], RING.children, RING.siblings, RING.parents, RING.nephews], { to: 'dead', age: [18, 95], never: [], optional: true, also: (p, c, so) => p.id !== me(c.w).id && own(c.w, so, p) && notIn('man', 'shop', 'law')(p, c, so) }),
  },
  later: {
    cap: new PersonPart({ life: false, roles: ['captain'], optional: true, also: notIn('kin') }),
    guest: new Close([RING.men, RING.mates], { age: [20, 80], never: [], optional: true, also: (p, c, so) => stranger(c.w, p) && own(c.w, so, p) && notIn('man', 'kin')(p, c, so), better: (p, { w }) => (p.secrets.some((q) => !q.knownBy.includes(me(w).id)) ? 40 : 1) }),
    weeks: new NotePart(({ w }, so) => numberWord(Math.min(20, Math.max(2, Math.floor((w.day - (deadOf(w, so).died ?? w.day)) / 7))))), cause: new NotePart(({ w }, so) => String(deadOf(w, so).cause)),
    calls: new NotePart(({ w }: Ctx, so) => (free(w, P(w, Number(so.man))) ? 'yes' : 'no')), small: sum(20),
  },
  chapters: {
    street: {
      stamp: 'THE STREET', art: 'street', mood: 'light', size: 0.4, title: ['Six in the morning', 'Nobody can do anything with it'], with: ['man'],
      words: [
        `{dead.name} has been buried for {weeks} weeks, and nobody can do anything with the dog. [kin? It won't stay with {dead.his} {kin.kin}, {kin.first}, and it|It] won't eat for strangers. Every morning at six it's outside {man.name}'s door, and when {man.he} comes out it looks at {man.him}. [truth:did? There's a brass tag on its collar that says Major. "Go home," {man.he} tells it, "whatever you're called." {man.He} has never bent down to look.|][truth:fed? There's a brass tag on its collar that says Major. "Go home, Biscuit," {man.he} tells it, and Biscuit isn't what it says on the tag.|][truth:kind? There was a name on its collar once, and it has worn off. "Go home, Major," {man.he} tells it.|]\n\n{man.first} is one of your own people, and the hardest of them. [cause:age? {dead.first} was {dead.age}, and it was {dead.his} heart, and a doctor signed for it.|][cause:illness? It was {dead.his} chest that {dead.first} died of, and there'd been a doctor every day for a month.|][cause:accident? {dead.first}'s death went down as an accident, and nobody had thought any more about it.|][cause:murder? {dead.first} was killed, and nobody has ever been arrested for it.|] [row:yes? But {shop.name}, the butcher, says that a dog doesn't sit like that for nothing. It was there, {shop.he} says. It saw something, and it's waiting to be asked.|But {shop.name}, the butcher, says that a dog doesn't sit like that for a stranger. It knows {man.him}, {shop.he} says. So what has {man.first} been to it, that nobody's heard of?]`,
        `[row:yes? "It saw something,"|"It knows somebody,"] says {shop.name}, the butcher, to everybody who comes in for chops. {shop.He} means {dead.name}'s dog. [cause:age? {dead.first} was {dead.age}, and it was {dead.his} heart, and a doctor signed for it.|][cause:illness? It was {dead.his} chest that {dead.first} died of, and there'd been a doctor every day for a month.|][cause:accident? {dead.first}'s death went down as an accident, and nobody had thought any more about it.|][cause:murder? {dead.first} was killed, and nobody has ever been arrested for it.|] That's {weeks} weeks ago. And every morning since the funeral, at six, the dog has been outside the same door, and it's {man.name}'s.\n\n{man.first} is one of your own people, and the hardest of them. When {man.he} comes out it looks at {man.him}. [truth:did? There's a brass tag on its collar that says Major. "Go home," {man.he} tells it, "whatever you're called." {man.He} has never bent down to look.|][truth:fed? There's a brass tag on its collar that says Major. "Go home, Biscuit," {man.he} tells it, and Biscuit isn't what it says on the tag.|][truth:kind? There was a name on its collar once, and it has worn off. "Go home, Major," {man.he} tells it.|] Nobody has said anything to {man.him}. They've begun to cross the road.`,
      ],
      answers: {
        shop: { say: `Ask {shop.first} what {man.first} buys.`, hint: `A butcher would know. {man.first} would hear that you'd been asking.`, does: [new Marks('asked', 'yes'), new Learns('you', 'cunning', 0.3), new Then('night', [1, 3])], ends: [
          ['truth:did', `"Steak," says {shop.first}. "A pound of the best, every day, and I'm to cut it up small. It used to be two sausages on a Friday." You ask when that changed, and {shop.he} has to think. "The day of the funeral," {shop.he} says. "{man.He} came in here straight from it."`],
          ['truth:fed', `"Bones," says {shop.first}, "and a bit of liver on a Friday. It's been four years. I thought {man.he}'d got a dog." {shop.He} stops wiping the block. "I never sold {dead.first} so much as a bone for it," {shop.he} says. "Now that you ask."`],
          `"Two chops, on a Saturday," says {shop.first}. "It's been years. I thought that {man.he}'d got somebody." {shop.He} counts something on {shop.his} fingers, and then {shop.he} counts it again. "{man.He}'s still having the two," {shop.he} says.`,
        ] },
        ask: { say: `Go round and ask {man.him}.`, hint: `{man.He} might tell you. You couldn't give it back.`, does: [new Then('night', [0, 1])], ends: `You leave it until it's late. All along the street there are people with a chair in the window, and they've got to go to bed sometime.` },
        away: { say: `Have the dog taken a long way off.`, hint: `There'd be nothing for them to look at. It hasn't done any harm.`, does: [new Marks('sent', 'yes'), onward([9, 16])], ends: `It goes in the back of a truck to a farm thirty miles off. On the Thursday, at six in the morning, it's back, with a yard of somebody's rope round its neck. It's a good deal thinner. It sits down where it sat before, and looks at the door. By now there's nobody who doesn't agree with {shop.first}.` },
        leave: { say: `Leave it. It's a dog.`, hint: `It might get tired of sitting there. They might get tired of watching.`, does: [new Then('night', [8, 14])], ends: `Nobody gets tired of it. By the end of the week they're bringing the children round that way to school, and somebody has put down a bowl of water, out of respect. On the Saturday {man.first} sends to ask if you're doing anything late.` },
      },
    },
    night: {
      stamp: 'ELEVEN AT NIGHT', art: 'door', mood: 'plain', size: 0.5, title: 'Then you\'d know it', with: ['man'],
      words: `{man.first} is sitting on {man.his} own step in the dark, and so is the dog. There's a plate between them, the best that {man.he} has, and it has been licked clean. [asked:yes? "You've been to see {shop.first}," {man.he} says.|"You'll have heard what they say," {man.he} says.] {man.He} doesn't look at the dog. The dog looks at {man.him}.\n\n"I'd tell you," {man.he} says. "If you asked me. I wouldn't tell anybody else. [row:yes? But the police have been round, and they'll get to you, and they'll want to know what you know.|But {dead.first}'s people have begun to ask questions, and they'll get to you, and they'll want to know what you know.] If I haven't said, then you don't know anything. If I have, you do." {man.He} moves the plate an inch. "So it's up to you."`,
      answers: {
        ask: { say: `"What does the dog know?"`, hint: `It'd be yours as well, then. You'd have to lie about it, or not.`, does: [new Marks('know', 'yes'), onward([6, 12])], ends: [
          [['truth:did', 'cause:murder'], `"That it was me," {man.he} says. "Nobody had told me there was a dog. It was sitting there the whole time. It never made a sound. And then I went down the stairs, and it came down after me." {man.He} still hasn't looked at it. "I thought that if I fed it, it'd go away."`],
          ['truth:did', `"That it was me," {man.he} says. "{dead.first} used to take a strap to it, on the landing. I'd told {dead.him} about that. I'd told {dead.him} twice. So I gave {dead.him} a push. That's all it was, it was one push, and there were the stairs." The dog has put its chin on {man.his} boot. "I keep waiting for it to bite me," {man.he} says.`],
          ['truth:fed', `"That I've been feeding it," {man.he} says. "It's been four years. {dead.first} never did. {dead.He} used to put it out at night, whatever the weather was doing, and it'd come round here." {man.He} drops {man.his} voice. "It has liver on a Friday. It's got a blanket." Then {man.he} takes hold of your arm, quite hard. "If anybody hears about that blanket," {man.he} says.`],
          [['truth:kind', 'wed:yes'], `"Sundays," {man.he} says, after a while. "{dead.first} had the place to {dead.self} of a Sunday afternoon, and I used to go up. I took a couple of chops, and we'd have a game of draughts, and I'd lose. {dead.He} was terrible at it. You've no idea how hard that was. {dead.He} never said at home, and I never said anywhere. People would've talked." The dog used to lie on {man.his} feet, under the table. "I think it thinks that it's still going to be Sunday," {man.he} says.`],
          `"Sundays," {man.he} says, after a while. "I used to go up to {dead.first}'s on a Sunday. Nobody else did. I took a couple of chops, and we'd have a game of draughts, and I'd lose. {dead.He} was terrible at it. You've no idea how hard that was." The dog used to lie on {man.his} feet, under the table. "I think it thinks that it's still going to be Sunday," {man.he} says.`,
        ] },
        dont: { say: `"Don't tell me."`, hint: `You could swear to anybody that you didn't know, and it'd be true.`, does: [new Marks('know', 'no'), new Bond('man', 'v2_dog_didnt_ask', 9), onward([6, 12])], ends: `"No," {man.he} says. "I'd have said the same." You sit down on the step all the same, on the other side of the dog, and {man.he} tells you about some trouble that {man.he}'s been having with a lock. The dog looks at whichever of you is talking.` },
        have: { say: `"Never mind what it knows. Have it in."`, hint: `There'd be nothing on the step to look at. {man.He}'d have to live with it.`, does: [new Marks('know', 'no'), new Marks('in', 'yes'), goesTo('man', 'Was let in, after some weeks on the step.'), onward([10, 16])], ends: `{man.He} thinks about that for a long time. Then {man.he} gets up and holds the door, and the dog goes in past {man.him} and up the stairs. A light goes on. It's still on at four in the morning.` },
      },
    },
    line: {
      stamp: 'THE PRECINCT', art: 'bars', mood: 'tense', size: 0.6, title: 'Eleven people and a dog', with: ['man', 'law'], meets: ['cap'],
      words: [
        [['know:yes', 'truth:did'], `{law.name} is {law.role}, and has come to tell you something before you hear it from anybody else. There have been nine letters about that dog[kin? , and one was from {dead.first}'s {kin.kin}, {kin.first}|]. [cause:accident? The captain has stopped calling it an accident.|] So on Tuesday {law.he}'s going to stand eleven people against a wall. {man.first} will be one of them, and they'll walk the dog along the line. "I know," says {law.first}. "It's [cap? Captain {cap.last}'s|the captain's] idea."\n\nNo judge would listen to a dog. But the whole street's going to be at the windows, and whoever it sits down in front of will have done it, as far as this city's concerned, for good. You know who that'll be. You also know that it'd be right.`],
        ['know:yes', `{law.name} is {law.role}, and has come to tell you something before you hear it from anybody else. There have been nine letters about that dog[kin? , and one was from {dead.first}'s {kin.kin}, {kin.first}|]. [cause:accident? The captain has stopped calling it an accident.|] So on Tuesday {law.he}'s going to stand eleven people against a wall. {man.first} will be one of them, and they'll walk the dog along the line. "I know," says {law.first}. "It's [cap? Captain {cap.last}'s|the captain's] idea." Whoever it sits down in front of will have done it, as far as this city's concerned, for good.\n\n{man.first} never did {dead.first} any harm, and you could clear it up in a minute. You've told {man.him} so. "Don't you dare," {man.he} said. "People pay me because they're frightened of me. I'd sooner they thought I did it."`],
        `{law.name} is {law.role}, and has come to tell you something before you hear it from anybody else. There have been nine letters about that dog[kin? , and one was from {dead.first}'s {kin.kin}, {kin.first}|]. [in:yes? Having it in the house hasn't helped {man.first} at all.|] [cause:accident? The captain has stopped calling it an accident.|] So on Tuesday {law.he}'s going to stand eleven people against a wall. {man.first} will be one of them, and they'll walk the dog along the line. "I know," says {law.first}. "It's [cap? Captain {cap.last}'s|the captain's] idea."\n\nNo judge would listen to a dog. But the whole street's going to be at the windows, and whoever it sits down in front of will have done it, as far as this city's concerned, for good. Everybody knows who that'll be. [know:no? You told {man.first} not to tell you why it sits there.|You've never asked {man.first} why it sits there.]`,
      ],
      answers: {
        let: { say: `Keep out of it. Let the dog choose.`, hint: `It'd choose {man.him}, and {man.he}'d be the one who did it. {law.first} would want a word with you afterwards.`, does: [chosen, (s) => { if (knew(s)) addHeat(s.you, 8); }], ends: [
          [['know:yes', 'truth:did'], `It goes past ten of them without looking up. It sits down on {man.first}'s feet, and leans. Nobody at the windows says a word[kin? , and then {kin.first} does|]. They can't hold {man.first} for it, and they don't. "And you'd no idea, I suppose," {law.first} says to you. You say no, and {law.he} writes that down as well. {man.first} walks home down the middle of the road with the dog behind {man.him}. All the next week there's somebody in a hat across from your door, writing down who calls.`],
          ['know:yes', `It goes past ten of them without looking up. It sits down on {man.first}'s feet, and leans. They can't hold {man.him} for it, and they don't, and it doesn't matter. By the end of the week everybody who owed {man.him} anything has paid, and [kin? {kin.first} has put a brick through {man.his} window|somebody has put a brick through {man.his} window]. "You see?" {man.first} says to you. {man.He}'s picking glass out of the dog's plate.`],
          `It goes past ten of them without looking up. It sits down on {man.first}'s feet, and leans. Nobody at the windows says a word[kin? , and then {kin.first} does|]. They can't hold {man.first} for it, and they don't. {law.first} asks what you know about it. "Nothing," you say. {law.He} has been doing this for a long time, and {law.he} shuts the notebook. "No," {law.he} says. "I can see that." By Friday there's a word chalked on {man.first}'s door, and whenever it's washed off [kin? {kin.first} puts it back|it comes back].`,
        ] },
        sausage: { say: `Get a piece of sausage into every pocket but {man.theirs}.`, cost: 'small', booked: 'sausage, for the police', hint: `It'd take a butcher, and it'd go by how sly you are. [asked:yes? {shop.first} feels bad about the talk, and would help.|{shop.first} started all this, and might not help much.]`, goes: [
          { odds: (s) => Math.min(0.92, by('cunning', 0.22)(s) + (s.x.asked === 'yes' ? 0.25 : 0)), does: [new Name('cunning', 6), new Talk(3, 0), new Noise('jobs', -3), new Slight('cap', 'v2_dog_captain', 7), new Bond('man', 'v2_dog_sausage', 14), new Esteem('law', 'v2_dog_sausage_law', 6)], ends: `It has to be pulled away from the first of them. It loves the second. It's twenty minutes getting along the line, and when it gets to the end it doesn't stop. It goes straight on to [cap? Captain {cap.last}|the captain], who wasn't in the line, and whose pocket has been seen to as well. It sits down, and puts a paw on [cap? {cap.his}|his] knee. You can hear them laughing at the windows from two streets away. Nobody writes any more letters.` },
          { does: [chosen, new Name('cunning', 1), new Heat(3)], ends: `It eats ten pieces of sausage, one after another, and doesn't look up to see whose they were. Then it goes and lies down on {man.first}'s feet, and shuts its eyes. "Well," says {law.first}, and looks for a long time at the grease on your cuffs. On the Friday {law.he}'s round at your door about it. [kin? {kin.first} has already been to {man.first}'s, and broken a window.|Somebody has already broken {man.first}'s window.]` },
        ] },
        tell: { say: `[truth:fed? Tell them who's been feeding it.|Tell them where {man.he} went on Sundays.]`, if: ['know:yes', 'truth:fed,kind'], hint: `They'd believe it. Nobody would be frightened of {man.him} again, and that's how {man.he} makes {man.his} living.`, does: [softened, new Slight('man', 'v2_dog_told', 13), new Bond('kin', 'v2_dog_kindness', 18, 'man'), new Esteem('kin', 'v2_dog_told_kin', 8), new Block(3, -2)], ends: [
          ['truth:fed', `{law.first} hears you out, and has to turn round and look at the wall. By the Saturday there's a child on {man.first}'s step with a cat that won't eat. When {man.he} goes to see somebody about money now, they ask {man.him} in. "They gave me cake," {man.he} tells you. It's the first thing that {man.he} has said to you for a month.`],
          `{law.first} hears you out, and goes home early. There isn't any Tuesday. [kin? {kin.first} goes round to {man.first}'s that night, and stands at the door, and can't think how to begin.|Somebody goes up to {dead.first}'s rooms that night, and brings the draughts board down, and leaves it on {man.first}'s step.] When {man.first} goes to see people about money now, they ask {man.him} if {man.he}'d like a game. {man.He} doesn't speak to you for a month.`,
        ] },
        own: { say: `Tell {man.him} to go in and say it {man.self}.`, if: ['know:yes', 'truth:did'], hint: `It'd be the truth, and it'd be years. {man.He}'d be doing it because you said so. {man.He} might not.`, goes: [
          { odds: by('presence', 0.3), does: [(s) => new Jailed('man', s.x.cause === 'murder' ? 15 : 3, s.x.cause === 'murder' ? 'murder' : 'manslaughter').run(s), new Name('honour', 6), new Talk(0, -3), new Slight('man', 'v2_dog_say_it', 10), new Bond('kin', 'v2_dog_owned', 18), goesTo('you', 'Came with you from the precinct, when somebody else couldn\'t.'), atHome, new Then('year', [300, 400])], ends: `{man.He} puts on a clean shirt first. You walk round there with {man.him}, and so does the dog, and it lies down under the desk while they look for somebody who can type. It's [cause:murder? fifteen|three] years. When they take {man.him} down to the cells the dog gets up to go too, and it takes two of them to hold it. "You'd better have it," {man.first} says to you.` },
          { does: [(s) => { const p = s.p('man'); if (p) p.away = { since: s.w.day, until: s.w.day + 700, why: 'his health', where: 'a cousin\'s place, a long way off' }; }, new Slight('man', 'v2_dog_say_it', 14), new Heat(3), goesTo('you', 'Was left on a step, with a blanket.'), atHome, new Then('year', [300, 400])], ends: `{man.He} looks at you for some time, to see if you mean it. In the morning the door's open and there's nothing in the wardrobe. People say that {man.he} got as far as the corner, and came back, and put the blanket off {man.his} bed down on the step. On the Tuesday there are ten people against the wall. You've got the dog.` },
        ] },
        mine: { say: `Go and get the dog, and take it home with you.`, hint: `No dog, no Tuesday. You'd have a dog, and people would say why you'd wanted it.`, does: [new Marks('took', 'yes'), new Bond('man', 'v2_dog_took', 14), new Slight('kin', 'v2_dog_took_kin', 11), new Talk(0, -3), new Heat(3), goesTo('you', 'Was taken home by you, two days before a Tuesday.'), atHome, new Then('year', [300, 400])], ends: `[in:yes? {man.first} gives you the string, and says that it likes its ears done, and shuts the door.|It won't come for you. In the end {man.first} has to bring it round {man.self}, at four in the morning, when there's nobody to see {man.him} doing it.] "That's my dog," you say to {law.first}, on the Tuesday. {law.He} asks you since when. "Sunday," you say. By the end of the week it's all round that you took it in to shut its mouth. [kin? {kin.first} crosses the road when {kin.he} sees you coming.|There are people who cross the road when they see you coming.]` },
      },
    },
    house: {
      stamp: 'SUNDAYS', art: 'table', mood: 'plain', size: 0.6, title: 'The exercise book', with: ['man'],
      words: [
        ['kin', `{dead.first}'s {kin.kin}, {kin.first}, has come to see you with a school exercise book. It was at the back of the drawer with the spoons. It's in {dead.first}'s writing, and it goes back five years. Every Sunday there's a date and two figures, one under {dead.first}'s name and one under {man.first}'s. {dead.first} is nearly always ahead. Nothing says what was being counted.\n\n"Nobody knew that {man.first} had so much as been up the stairs," says {kin.first}. "Every week. What did {man.he} want?" {kin.He} has been adding up {dead.first}'s column, and thinks that it might be dollars. [sent:yes? The dog came back to {man.first}'s step for a reason, {kin.he} says, and you tried to have it carted off.|{man.first} works with you, {kin.he} says, so you'd know.]`],
        `{shop.first}, the butcher, buys old paper by the pound to wrap chops in, and has come to see you with a school exercise book out of {dead.first}'s things. It's in {dead.first}'s writing, and it goes back five years. Every Sunday there's a date and two figures, one under {dead.first}'s name and one under {man.first}'s. {dead.first} is nearly always ahead. Nothing says what was being counted.\n\n"Every week," says {shop.first}, "and not one person knew {man.he}'d so much as been up the stairs. What did {man.he} want?" {shop.He} thinks that it might be dollars, and {shop.he} has a shop full of people who'll ask.`,
      ],
      answers: {
        tell: { say: `Say that it was draughts.`, if: 'know:yes', hint: `It's the truth. Nobody would be frightened of {man.him} again, and that's how {man.he} makes {man.his} living.`, does: [softened, new Slight('man', 'v2_dog_told', 13), new Bond('kin', 'v2_dog_kindness', 18, 'man'), new Esteem('kin', 'v2_dog_told_kin', 8), new Block(3, -2)], ends: [
          ['kin', `"Draughts," says {kin.first}, and reads down the columns again. "Then {man.first} was letting {dead.him} win." That night {kin.he} goes round to {man.first}'s with the board under {kin.his} arm. When {man.first} goes to see people about money now, they ask {man.him} if {man.he}'d like a game. {man.He} doesn't speak to you for a month.`],
          `"Draughts," says {shop.first}, and by dinner time so does everybody who's been in for chops. When {man.first} goes to see people about money now, they ask {man.him} if {man.he}'d like a game. {man.He} doesn't speak to you for a month.`,
        ] },
        money: { say: `Say that it was money, and {dead.first} owed it.`, hint: `{man.He} would stay somebody to be frightened of. {dead.first} can't argue, but it's a hard thing to leave on a family.`, does: [new Slight('kin', 'v2_dog_debt', 15, 'man'), new Bond('man', 'v2_dog_name_kept', 10), new Name('cunning', 2), new Talk(1, -1)], ends: [
          ['kin', `{kin.first} shuts the book. On the Sunday {kin.he}'s on {man.first}'s step with an envelope, because nobody is going to say that the family didn't pay. {kin.He}'s there the next Sunday too. {man.first} takes it, since {man.he} can't think how not to. "{small}," {man.he} says to you, and shows you. "Every week. {kin.He} spits after."`],
          `{shop.first} has it round the shop by dinner time. There are people who owe {man.first} money who pay it that afternoon. {man.first} hears what was said, and by whom. "{dead.first} never owed me a cent," {man.he} tells you. Then {man.he} thinks about it. "Leave it," {man.he} says.`,
        ] },
        send: { say: `Take the book round to {man.first}, and let {man.him} answer it.`, hint: `It's {man.his} five years. {man.He} mightn't care to have the thing put in front of {man.him}, and it'd go by how you put it.`, goes: [
          { odds: by('presence', 0.35), does: [new Bond('kin', 'v2_dog_board', 15, 'man'), new Bond('man', 'v2_dog_sent_round', 9)], ends: `{man.He} reads it on the step, every page. {man.He} doesn't explain anything. {man.He} goes in and comes out with a draughts board, sets it down, sits behind the black ones and waits. [kin? {kin.first} stands there a long time. Then {kin.he} sits down.|{shop.first} has a shop to mind, and sits down all the same.] The dog gets under the board.` },
          { does: [new Slight('man', 'v2_dog_told', 9), new Slight('kin', 'v2_dog_shut', 12, 'man'), new Talk(1, -1)], ends: `{man.He} looks at the book, and then at you, and shuts the door with all of you outside it, the dog as well. [kin? {kin.first} takes that for an answer.|{shop.first} takes that for an answer, and passes it on with the chops.]` },
        ] },
        mine: { say: `Take the dog home, and say that you'll look into the book.`, hint: `The dog would be off {man.his} step, and the book in your drawer. Somebody would still want an answer.`, does: [new Marks('took', 'yes'), new Bond('man', 'v2_dog_took_book', 14), new Slight('kin', 'v2_dog_book', 12), new Talk(0, -2), goesTo('you', 'Was taken home by you, with an exercise book.'), atHome, new Then('year', [300, 400])], ends: `[in:yes? {man.first} gives you the string, and says that it likes its ears done, and shuts the door.|It won't come for you. In the end {man.first} has to bring it round {man.self}, at four in the morning, when there's nobody to see {man.him} doing it.] You put the book in the drawer. [kin? {kin.first} has asked for it twice since, and the second time not politely.|{shop.first} asks after it whenever you go in, in front of whoever's there.]` },
      },
    },
    year: {
      stamp: 'A YEAR LATER', art: 'table', mood: 'light', size: 0.4, title: 'It looks at them', meets: ['guest'],
      words: `The dog has got fat, and sleeps on whatever you've just taken off. But people haven't forgotten that it knows things, and it has a way of sitting down in front of somebody who's come to see you, and looking up. They start to explain. One of them has told you about a crate of lamps that you'd never missed. [took:yes? There are still people who won't come at all, because of why they say you took it in.|]\n\n[guest? {guest.name}, who works with you, is coming to supper tonight, and has sent to ask if the dog will be there.|There's somebody coming to supper tonight who has sent to ask if the dog will be there.] [calls:yes? {man.first}, whose step it used to sit on, has been round as well, for the fourth Thursday running. {man.He} says that it's about work. There isn't any work. {man.He} sits there for an hour, and asks how it's sleeping.|]`,
      answers: {
        sit: { say: `Give {guest.him} the chair next to it.`, if: 'guest', hint: `{guest.He}'d think that it knew something. There might be something to know.`, goes: [
          { when: (s) => !!hidden(s), does: [new Dread('guest', 'v2_dog_looked', 14), new Name('cunning', 3)], tells: (s) => { const g = s.p('guest')!, q = hidden(s)!; q.knownBy.push(s.you.id); return `There's veal on ${g.sex === 'm' ? 'his' : 'her'} cuff, and the dog looks at ${g.sex === 'm' ? 'him' : 'her'} right through the soup. ${g.first} lasts until the fruit, and then it all comes out, to the dog more than to you. ${secretPhrase(s.w, g, q.kind, q.about).replace(nm(s.you), 'you')}. You hadn't asked.`; } },
          { does: [new Dread('guest', 'v2_dog_looked', 10), new Slight('man', 'v2_dog_letter', 12, 'guest'), new Learns('you', 'cunning', 0.4)], ends: `There's veal on {guest.his} cuff, and the dog looks at {guest.him} right through the soup. {guest.He} lasts until the fruit. Then {guest.he} says that {guest.he} [row:yes? wrote two of those nine letters to the police, about {man.first},|once wrote to the police about {man.first}, twice,] and that {guest.he}'d had a reason at the time. You hadn't asked.` },
        ] },
        yard: { say: `Shut it in the yard, and let people eat.`, hint: `They'd be easier. You'd never hear what they'd have told you.`, does: [new Bond('guest', 'v2_dog_yard', 9), new Name('generosity', 3), new Talk(1, 1)], ends: `It howls until the coffee, and everybody's very kind about it. [guest? {guest.first} stays until one in the morning, and sings.|They stay until one in the morning, and somebody sings.] When you let it in again it goes round all the chairs, one at a time.` },
        back: { say: `Tell {man.first} that {man.he} can have it.`, if: 'calls:yes', hint: `{man.He}'d say no first. People would talk, for a week or so.`, does: [new Bond('man', 'v2_dog_gave', 22), goesTo('man', 'Went home with somebody, after a year of Thursdays.')], ends: [
          ['truth:did', `"I couldn't," {man.he} says. {man.He} looks at it then, for the first time that you've ever seen, and it looks at {man.him}. It's {man.him} who looks away. They go down your steps together. Nobody crosses the road.`],
          `"I couldn't," {man.he} says. {man.He}'s got the string round {man.his} hand already. At six the next morning they go past your window, on the same side of the road.`,
        ] },
      },
    },
  },
  memories: {
    v2_dog_didnt_ask: '{who} sat on {your} step in {yr}, next to a dog, and didn\'t ask.',
    v2_dog_sat: '{who} was the one out of eleven that a dog sat down in front of, in {yr}.',
    v2_dog_captain: '{who} had been to a butcher in {yr}, on the day that a dog put its paw on {your} knee in front of a whole street.',
    v2_dog_sausage: '{who} saw to it in {yr} that a dog liked everybody.',
    v2_dog_sausage_law: '{who} saw to it in {yr} that a dog made a fool of the captain, and not of {you}.',
    v2_dog_told: '{who} told the whole street in {yr} about a dog. {You} had asked for that not to be said.',
    v2_dog_kindness: '{who} was good to somebody in {your} family for years, and nobody knew until {yr}.',
    v2_dog_told_kin: '{who} said out loud in {yr} what everybody ought to have asked.',
    v2_dog_say_it: '{who} told {you} in {yr} to go in and say it.',
    v2_dog_owned: '{who} saw to it in {yr} that somebody went in and said what had happened.',
    v2_dog_took: '{who} took a dog home in {yr}, two days before {you} and ten other people were to be stood against a wall.',
    v2_dog_looked: '{who} gave {you} the chair next to the dog, in {yr}.',
    v2_dog_letter: '{who} wrote to the police about {you} in {yr}, twice, and told a dog.',
    v2_dog_yard: '{who} shut the dog in the yard in {yr}, so that people could eat.',
    v2_dog_took_kin: '{who} took a dog home in {yr}, before it could be asked about somebody in {your} family.',
    v2_dog_debt: '{who} took money off somebody in {your} family every week for years, or so {you} were told in {yr}.',
    v2_dog_name_kept: '{who} told a lie for {you} in {yr}, and left {you} {your} name.',
    v2_dog_board: '{who} put a draughts board on the step in {yr}, and {you} found out who had kept somebody company.',
    v2_dog_sent_round: '{who} brought {you} a book to answer in {yr}, when it could have been answered behind {your} back.',
    v2_dog_shut: '{who} shut the door on {you} in {yr}, when {you} came to ask about somebody {you} had lost.',
    v2_dog_took_book: '{who} took a dog off {your} step in {yr}, and put an exercise book away.',
    v2_dog_book: '{who} has had a book belonging to {your} family in a drawer since {yr}.',
    v2_dog_gave: '{who} let {you} have the dog in {yr}, after a good many Thursdays.',
  },
  after: (s, ending) => {
    const is = (q: string) => s.holds(said(q));
    return ending === 'back' ? 'There was a dog that knew something about somebody, and {you} gave it to them.'
      : is('house:tell') ? 'There was somebody whom the whole street was afraid of, until {you} told them about a game of draughts.' : is('house:money') ? '{you} said once that it was money, when it was draughts.' : is('house:send') ? '{you} once took an exercise book round to a door, and let whoever opened it answer.' : is('line:mine') || is('line:own') || is('house:mine') ? '{you} had a dog once that people used to confess to.' : ending === 'sausage' ? 'The police once stood eleven people against a wall to see which of them a dog would choose, and {you} had been to the butcher first.'
      : ending === 'tell' ? 'There was somebody whom the whole street was afraid of, until {you} told them about a dog.' : ending === 'let' ? 'A dog once sat down in front of one person out of eleven, and {you} had known that it would.' : undefined;
  },
});
