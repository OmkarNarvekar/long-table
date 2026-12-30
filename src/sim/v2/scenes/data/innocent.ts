// The innocent man. The player has killed somebody, and the police have arrested somebody else for it. It begins there, and it ends when
// he comes out, years later. Every Christmas he writes to say that he forgives whoever it was. If the player has been sending money to his
// house with no name on it, he's coming to say thank you. He has worked out who sent it, and not yet why.
import { Bond, Esteem, Heat, Learns, Name, Owes, Slight, Wound, Written } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage, When } from '../../../cards/stage';
import { Close, RING } from '../../../directors/close';
import { NotePart, PersonPart } from '../../../directors/parts';
import { jail, releaseFromPrison } from '../../../prison';
import type { Person, World } from '../../../types';
import { chron, closeKin, isAlive, kinWord, skill } from '../../../world';
import { nm } from '../../../text';
import { me } from '../../kit';
import { by, christian, DeadPart, notIn, stranger, sum } from '../cast';
import { Marks, said, Story, Then } from '../kit';

/** What he did, that nobody has been charged with. */
const mineDone = (w: World, p: Person) => (w.killings ?? []).some((k) => k.victim === p.id && k.killer === me(w).id && w.day - k.day > 20 && w.day - k.day < 900);
const sent = (s: Stage) => s.x.sent === 'yes';
const away = (years: number) => (s: Stage) => { const p = s.p('man'); if (isAlive(p)) { p.inside = undefined; jail(s.c, p, years, 'a murder'); } };
const out = (how: 'served' | 'parole' | 'acquitted') => (s: Stage) => { const p = s.p('man'); if (isAlive(p) && p.inside) releaseFromPrison(s.c, p, how); };
/** Whether he meant it, all those Christmases. */
const meant = (s: Stage) => 0.35 + (sent(s) ? 0.2 : 0) + (s.p('man')?.traits.includes('forgiving') ? 0.35 : 0) - (s.p('man')?.traits.includes('vindictive') ? 0.3 : 0);

/** How it's told, years later. The first of them that's so. */
const TOLD: readonly (readonly [When, string])[] = [
  [said('charged:walk'), '{you} walked into a precinct and told them who\'d really killed {dead.name}, and they kept {you.him}, and let {man.name} go home.'],
  [[said('charged:note'), 'off:yes'], '{man.name} would have got fourteen years for {dead.name}, and {you} wrote a letter with no name on it, and {man.he} walked home.'],
  [[said('charged:lawyer'), 'off:yes'], '{you} paid the lawyer who got {man.name} off, and had never met {man.him}, and never said why.'],
  [[said('biscuits:now'), 'knew:yes'], 'It took {you} a year to tell {man.name} who\'d really killed {dead.name}, and {man.he} had known the whole time.'],
  [said('biscuits:now'), '{you} was standing on a chair when {you.he} told {man.name} who\'d really killed {dead.name}, and it was {man.name} who was holding it.'],
  ['told:yes', '{man.name} had been put away for something that {man.he} hadn\'t done, and {you} told {man.him} who had, and they ate a tin of biscuits.'],
  [said('thanks:say'), '{man.name} came out of Coldwater and brought {you} a tin of biscuits, and was told who\'d really killed {dead.name}, and left it on the step.'],
  [said('thanks:kind'), '{man.name} came out of Coldwater and said that there ought to be more people like {you}, and was told that there were plenty.'],
  [said('thanks:work'), '{man.name} came out of Coldwater with a tin of biscuits, and {you} found {man.him} a job with a window, and had a clean shirt from {man.him} every Friday.'],
  [said('gate:say'), '{man.name} came out of Coldwater and asked {you} who\'d really killed {dead.name}, and was told.'],
  [[said('gate:dead'), 'grave:yes'], '{man.name} came out of Coldwater and asked {you} for a name, and took flowers to it on Sundays.'],
  [said('gate:dead'), '{man.name} came out of Coldwater and asked {you} for a name, and knew that it was the wrong one.'],
  [said('gate:money'), '{man.name} came out of Coldwater with one question, and {you} gave {man.him} the money for a suit, and got change.'],
  [said('letter:take'), '{you} had a box of Christmas cards from {man.name}, who\'d died in Coldwater, and opened one a year.'],
  [said('letter:no'), '{man.name} died in Coldwater and left a box of Christmas cards, and {you} was asked who ought to have them, and couldn\'t think of anybody.'],
  [said('washing:send'), '{you} sent {home.name} money every month in a plain envelope, for as long as {man.name} was in Coldwater, and would never say what for.'],
];

export const INNOCENT = new Story('v2_innocent', {
  name: 'The innocent man', about: 'You\'ve killed somebody, and they\'ve arrested somebody else for it. It takes years.',
  rests: 40, first: 'charged', weight: 1.6,
  arranges: ({ w }) => { if (Object.values(w.people).some((p) => p.died !== undefined && mineDone(w, p))) return; const k = [...(w.killings ?? [])].reverse().find((q) => w.people[q.victim] && w.day - q.day < 3000 && stranger(w, w.people[q.victim])); if (k) { k.killer = k.said = me(w).id; k.day = w.day - 60; w.people[k.victim].killer = me(w).id; } },
  cast: {
    dead: new DeadPart((p, { w }) => mineDone(w, p), { better: (p) => p.died ?? 1 }),
    man: new PersonPart({ life: false, age: [22, 52], also: (p, { w }, so) => { const d = w.people[Number(so.dead)]; return stranger(w, p) && !kinWord(w, me(w), p) && !!d && !kinWord(w, d, p) && p.role !== 'priest' && p.role !== 'policeman' && christian(p) && closeKin(w, p).some((q) => isAlive(q) && !q.inside); }, better: (p, { w }, so) => (p.hood === w.people[Number(so.dead)]?.hood ? 8 : 1) }),
    home: new Close([RING.mate, RING.parents, RING.children, RING.siblings], { to: 'man', age: [16, 90], never: [] }),
  },
  later: {
    small: sum(110), price: sum(850),
    why: new NotePart(({ w, rng }, so) => { const m = w.people[Number(so.man)], he = m?.sex === 'm' ? 'He' : 'She'; return rng.pick([`${he} had the watch. It had been left as a deposit on a suit.`, `${he} had been heard to say that somebody ought to, in a butcher's, in front of nine women.`, `${he} owed money there, and now ${he.toLowerCase()} doesn't.`]); }),
    years: new NotePart(({ w }, so) => String(so.years ?? w.day)),
  },
  doors: { tuesday: (s) => (!isAlive(s.p('man')) ? 'letter' : sent(s) ? 'thanks' : 'gate') },
  chapters: {
    charged: {
      stamp: 'THE EVENING PAPER', art: 'paper', with: ['man', 'home'], mood: 'dark', size: 0.7,
      title: 'They\'ve got somebody for {dead}',
      words: `They've arrested {man.name} for killing {dead.name}. {man.He}'s {man.role} from {man.hood}. {why} The detective had his picture taken with one hand on {man.his} shoulder. There'll be a trial before the month is out, and it won't take long.\n\nYou've never met {man}. You're the only person in the city who knows for certain that {man.he} didn't do it.`,
      answers: {
        read: { say: `Turn the page.`, hint: `You'd be safe for good. It'd be closed.`, does: [away(14), new Heat(-14), new Then('washing', [28, 45])], ends: `{man.He} got fourteen years. {man.He} said "But I was at home," and the judge said that people generally were.` },
        note: {
          say: `Send the detective a letter with no name on it.`, hint: `You'd have to put something in it that only one person knows. It goes by your cunning.`,
          goes: [
            { odds: by('cunning', 0.1, 0.75), does: [out('acquitted'), new Marks('off', 'yes'), new Heat(10), new Name('honour', 3), new Learns('you', 'cunning', 1)], ends: `You told him which pocket. It took him a week to go and look, and then he had to let {man} go, and he hated it. {man} walked home and slept for two days. The file's open again, and there's a letter in it.` },
            { does: [away(14), new Heat(6), new Then('washing', [28, 45])], ends: `He gets forty letters a week. Six of them were from people who'd done it themselves. {man} got fourteen years.` },
          ],
        },
        lawyer: {
          say: `See that {man.he} gets a proper lawyer, and that nobody hears who's paying.`, hint: `He'd be good. He'd wonder, too.`, cost: 'price',
          goes: [
            { odds: 0.45, does: [out('acquitted'), new Marks('off', 'yes'), new Name('generosity', 3), new Owes('home', 'v2_inn_lawyer', 16)], ends: `He asked the nine women, one after another, what they'd bought. It took a day and a half and the jury got hungry. {man} went home. {home.name} wants to know who to thank, and has started with the saints.` },
            { does: [away(8), new Marks('sent', 'yes'), new Then('washing', [28, 45])], ends: `He got it down from fourteen years to eight. He sent the bill to a man who sent it to you. At the bottom he'd written, in pencil, "Not guilty, this one, you know."` },
          ],
        },
        walk: { say: `Walk into the precinct and say that it was you.`, hint: `They'd believe you. It'd be you instead, for a long time.`, does: [out('acquitted'), new Name('honour', 25), new Owes('man', 'v2_inn_walked', 60), new Bond('home', 'v2_inn_walked', 40), (s) => { chron(s.w, { kind: 'law', head: 'Somebody walked in', text: `${nm(s.you)} walked into a precinct and told the desk sergeant who had killed ${nm(s.p('dead')!)}. The sergeant asked for it to be spelled.`, people: [s.you.id], houses: [s.you.houseId], weight: 4, public: true }); jail(s.c, s.you, 9, 'a murder'); }], ends: `The desk sergeant went on eating. He asked you to spell it. Then he looked at who you were, and put the sandwich down very carefully on somebody's file.` },
      },
    },
    washing: {
      stamp: 'THE NEXT WARD', art: 'street', with: ['home', 'man'], broken: 'letter', mood: 'dark', size: 0.5,
      title: '{home} is taking in washing',
      words: `You hadn't meant to walk down that street. It's {home.name}, {man}'s {home.kin}. There's a line right across the yard with other people's sheets on it, and a card in the window that says "Mending". The milkman goes past that door without stopping now.\n\nSomebody has written a word on the wall, and somebody else has scrubbed at it.`,
      answers: {
        send: { say: `Send money, every month, with no name on it.`, hint: `For as long as {man.he}'s in there. You'd never be able to tell anybody why.`, cost: 'price', does: [new Marks('sent', 'yes'), new Name('generosity', 4), new Owes('home', 'v2_inn_sent', 20), new Then('christmas', [560, 760])], ends: `It goes in a plain envelope, on the first, by a different boy each time. The card has gone from the window. You're told that there's a new one, and that all it says is "Thank you", and that it faces the street.` },
        once: { say: `Have the wall painted.`, cost: 'small', does: [new Then('christmas', [560, 760])], ends: `Two men did it in a morning. {home} came out and asked who'd sent them, and they said the city.` },
        on: { say: `Walk on.`, does: [new Then('christmas', [560, 760])], ends: `You go round by the bakery now. It's longer, but there's the bread.` },
      },
    },
    christmas: {
      stamp: 'COLDWATER, DECEMBER', art: 'bars', with: ['man'], broken: 'letter', mood: 'dark', size: 0.6,
      title: 'It isn\'t addressed to anybody',
      words: `{man.name} has written a Christmas card. {man.He} didn't know where to send it, so {man.he} sent it to {clergy.man}, and asked him to pin it up in the porch where people go by. You went by.\n\nIt says that {man.he}'s well, and that {man.he} works in the laundry. It says that {man.he} has thought about it, and that whoever it was must have had a reason, or have been frightened, and {man.he} wishes them a happy Christmas and forgives them. {man.He} does one every year, {clergy.man} says. The writing's very good. {man.He} never used to be able to write.`,
      answers: {
        parole: { say: `Get {man.him} out early.`, hint: `There's a man on the board with a boat that he can't afford.`, cost: 'price', does: [new Name('generosity', 3), new Then('tuesday', [150, 300])], ends: `The man on the board said that he'd never read such a good file. He has a new engine. {man} will be out in the autumn, and thinks that it was the laundry.` },
        take: { say: `Take it down, and keep it.`, hint: `Somebody ought to have it.`, does: [new Marks('kept', 'yes'), new Learns('you', 'discretion', 1), new Then('tuesday', [1500, 2300])], ends: `It's in the drawer with your cufflinks. There was another the next year, and you didn't take that one. You only read it.` },
        pass: { say: `Go in and sit down with everybody else.`, does: [new Then('tuesday', [1500, 2300])], ends: `It was a long sermon. You sat behind a pillar.` },
      },
    },

    // -------------------------------------------------------------- he comes out
    thanks: {
      stamp: 'TUESDAY', art: 'door', with: ['man'], opens: [out('served')], mood: 'dark', size: 0.9,
      title: '{man} has come to thank you',
      words: `{man.He}'s smaller than in the newspaper. {man.name} stands on your step in a suit that the prison gave {man.him}, with a tin of biscuits. They let {man.him} out this morning, and {man.he} went home first, and then {man.he} came here.\n\n{man.He} had a lot of time, {man.he} says. {man.He} got the boys to tell {man.him} who gave them the envelopes, one boy at a time, by letter, and it took four years, and it was you. {man.He} has never understood it. You weren't family. You'd never met. {man.He} looks up at you, and {man.he}'s smiling, and you watch {man.him} begin to wonder.`,
      answers: {
        say: {
          say: `"It was me. {dead}. It was me."`, hint: `{man.He} has forgiven you every Christmas. {man.He} never had to do it to your face.`,
          does: [new Learns('you', 'nerve', 1), new Name('honour', 10)],
          goes: [
            { odds: meant, does: [new Bond('man', 'v2_inn_told', 26), new Esteem('man', 'v2_inn_told', 20), new Marks('told', 'yes'), new Then('biscuits', [300, 380])], ends: `{man.He} didn't say anything. {man.He} went down the steps and as far as the corner. {man.He} stood there until it got dark, and then {man.he} came back up and rang the bell again. "I said that I did," {man.he} said. "So I'd better." You ate the biscuits in the kitchen. They were awful, and neither of you left any.` },
            { does: [new Wound('man', 'v2_inn_told', 40), new Wound('home', 'v2_inn_did', 34), new Heat(16)], ends: `"No," {man.he} said. {man.He} said it several times. {man.He} put the tin down on the step, and squared it up with the edge. "I meant it," {man.he} said. "I want you to know that I meant it every year. I didn't know that it was going to have a face."` },
          ],
        },
        kind: { say: `"I read about you in the paper. It didn't seem right."`, hint: `{man.He}'d believe it. {man.He}'d tell people about it for the rest of {man.his} life.`, does: [new Owes('man', 'v2_inn_kind', 40), new Name('generosity', 6), new Marks('lied', 'yes'), new Then('biscuits', [300, 380])], ends: `{man.He} cried, and shook your hand with both of {man.his} own. {man.He} said that there ought to be more people like you. You said that there were plenty.` },
        work: { say: `"Come in out of the cold. What are you going to do now?"`, hint: `{man.He}'d be near you, every day. {man.He}'d go on wondering.`, does: [new Owes('man', 'v2_inn_kind', 26), new Marks('near', 'yes'), new Then('biscuits', [300, 380])], ends: `{man.He} can do laundry, {man.he} said, and write letters. You found {man.him} somewhere with a window. {man.He} sends you up a clean shirt on Fridays, and there's always a pin left in it.` },
      },
    },
    gate: {
      stamp: 'TUESDAY', art: 'door', with: ['man'], opens: [out('served')], mood: 'dark', size: 0.7,
      title: '{man} would like to ask you something',
      words: `They let {man.name} out this morning. {man.He} did all of it, and it's made {man.him} small and very neat. {man.He} has come to you because everybody says that you know everybody.\n\n{man.He} isn't after anything. {man.He} would only like to know who killed {dead.name}. {man.He} has forgiven them, in writing. {man.He}'d like to see if {man.he} can do it standing up.`,
      answers: {
        say: {
          say: `"It was me."`, hint: `Nobody else is ever going to tell {man.him}.`, does: [new Learns('you', 'nerve', 1), new Name('honour', 8)],
          goes: [
            { odds: meant, does: [new Esteem('man', 'v2_inn_told', 20), new Written('{you} answered a question that nobody else could have.', 'man')], ends: `{man.He} stood up very straight. {man.He} looked at you for about as long as it takes to say a prayer. "All right," {man.he} said. "That's done, then." {man.He} asked you the way to the ferry.` },
            { does: [new Wound('man', 'v2_inn_told', 44), new Wound('home', 'v2_inn_did', 34), new Heat(16)], ends: `{man.He} found that {man.he} couldn't. It surprised {man.him}. {man.He} sat down on your stairs, and got up, and sat down again.` },
          ],
        },
        dead: { say: `Give {man.him} the name of somebody who's in the cemetery.`, hint: `{man.He}'d have somewhere to go and stand.`, goes: [{ odds: by('presence', 0.35), does: [new Marks('grave', 'yes'), new Name('cunning', 3), new Bond('man', 'v2_inn_kind', 10)], ends: `{man.He} wrote it down. {man.He} goes on Sundays, with flowers, and talks to a man who never hurt anybody except his wife.` }, { does: [new Slight('man', 'v2_inn_lied', 12), new Heat(5)], ends: `"He was in the laundry with me that year," {man.he} said. "Next to me. He folded." {man.He} closed the notebook. "I'll go on asking," {man.he} said, and looked at you for a bit too long.` }] },
        money: { say: `"I couldn't tell you. Here, get yourself a proper suit."`, cost: 'small', does: [new Slight('man', 'v2_inn_lied', 4), new Learns('you', 'discretion', 1)], ends: `{man.He} looked at the money. {man.He} had folded sheets for {man.his} whole life in there for less than that. {man.He} gave you change.` },
      },
    },
    biscuits: {
      stamp: 'DECEMBER', art: 'church', with: ['man'], broken: 'letter', mood: 'warm', size: 0.4,
      title: 'There\'s a card in the porch',
      words: `{man.name} still does one every year. {man.He} says that it's a habit. [told:yes? This year it has your first name on it, and nothing else, and it's pinned up a bit lower than usual, where you'd see it from behind the pillar.|This year it's the same as the others. {man.He} forgives whoever it was, and wishes them a happy Christmas. {man.He} has asked you to pin it up for {man.him}, because {man.he} can't reach.]`,
      answers: {
        up: { say: `[told:yes? Take it home.|Pin it up.]`, does: [new Learns('you', 'discretion', 1), new Bond('man', 'v2_inn_kind', 6)], ends: `[told:yes? You've got a drawer for it.|Your hands weren't very steady, and {man.he} held the chair for you.]` },
        now: { if: 'lied:yes', say: `"{man}. It was me."`, hint: `{man.He} has just asked you to hold the pin.`, does: [new Name('honour', 6), new Learns('you', 'nerve', 1)], goes: [{ odds: (s) => meant(s) - 0.15, does: [new Marks('knew', 'yes'), new Bond('man', 'v2_inn_told', 14)], ends: `"I know," {man.he} said. "I've known since the biscuits." {man.He} was still holding the chair. "I was waiting to see how long you'd last. Two years, they said at home. I gave you one."` }, { does: [new Wound('man', 'v2_inn_lied', 40), new Wound('home', 'v2_inn_did', 30), new Heat(14)], ends: `{man.He} let go of the chair. It isn't a very high one.` }] },
      },
    },
    letter: {
      stamp: 'COLDWATER', art: 'bars', mood: 'dark', size: 0.4, title: 'There won\'t be a card any more', words: `{man.name} won't be home. It was in the paper, in very small print, beside the tides. {Clergy.man} has a box with {man.his} things, and there are fourteen Christmas cards in it that {man.he} had made ahead, in case {man.he} was ever ill.\n\nHe has asked if you know of anybody that they ought to go to.`,
      answers: { take: { say: `"I'll see to it."`, does: [new Learns('you', 'discretion', 1), new Written('{you} took a box of Christmas cards home from {clergy.man}.')], ends: `They're all the same. They're in the drawer with your cufflinks. You open one a year.` }, no: { say: `"No. Nobody."`, does: [new Name('menace', 1)], ends: `He pins them up himself, one a year. There are thirteen to go.` } },
    },
  },
  after: (s) => TOLD.find(([when]) => s.holds(when))?.[1],
});
