// The cold case. Builders dig up a car with a towel on the seat and a gun in the towel. The detective was somebody's granddaughter before
// she was a detective. It was the player's own outfit that did it, or his father, or he did it himself, before there was a machine that
// could read a drop of blood. If he knows his own family's business, he has known all along, and he has put flowers there every year. She
// has found the flowers. She isn't sure yet if they mean that he did it, or that he was sorry.
import { Bond, Dread, Esteem, Heat, Learns, Name, Owes, Slight, Wound, Written } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage, When } from '../../../cards/stage';
import type { Cast, Ref } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { NotePart, PersonPart } from '../../../directors/parts';
import { jail } from '../../../prison';
import type { Killing, Person, World } from '../../../types';
import { age, isAlive, kinWord, P, skill } from '../../../world';
import { me, mine, yearOf, type Ctx } from '../../kit';
import { by, DeadPart, kinFeel, stranger, sum } from '../cast';
import { Marks, said, Story, Then } from '../kit';
import { Noise } from '../results';

const YEARS = 20 * 365;
const killing = (w: World, p: Person | undefined): Killing | undefined => (p ? (w.killings ?? []).find((k) => k.victim === p.id && k.killer !== undefined) : undefined);
/** Something that his own people did, a long time ago, to somebody who still has family. */
const ours = (w: World, p: Person) => { const k = killing(w, p), h = k && P(w, k.killer); return !!k && !!h && w.day - k.day > YEARS && stranger(w, p) && (h.id === me(w).id || h.houseId === me(w).houseId || (k.killerOutfit !== null && k.killerOutfit === mine(w)?.id)); };
const KIN = [RING.grandchildren, RING.children, RING.nephews, RING.cousins];
const looks = (p: Person, c: Ctx) => p.outfitId === null && !p.inside && !kinWord(c.w, me(c.w), p) && stranger(c.w, p) && p.role !== 'priest' && p.role !== 'child';
const kinOf = (w: World, p: Person) => KIN.some((ring) => ring(w, p).some((q) => isAlive(q) && age(w, q) >= 23 && age(w, q) < 57 && q.outfitId === null && !q.inside && !kinWord(w, me(w), q) && stranger(w, q)));
/** Whoever it was, alive or dead. */
class Hand extends PersonPart {
  constructor() { super({ anywhere: true, you: true }); }
  private one({ w }: Ctx, so: Cast) { return killing(w, w.people[Number(so.dead)])?.killer; }
  fits(c: Ctx, so: Cast): [Ref, number][] { const id = this.one(c, so); return id !== undefined && c.w.people[id] ? [[id, 1]] : []; }
  holds(c: Ctx, who: Ref, so: Cast) { return this.one(c, so) === Number(who); }
  there(c: Ctx, who: Ref | undefined) { return who !== undefined && who !== '' && !!c.w.people[Number(who)]; }
}
const hand = (s: Stage) => s.p('killer');
/** Does he know? He did it, or he's the sort who has read everything that's in the cellar. */
const knows = (s: Stage) => hand(s)?.id === s.you.id || hand(s)?.houseId === s.you.houseId || s.you.rank === 'boss' || s.you.rank === 'consigliere' || skill(s.you, 'acumen') >= 13 || skill(s.you, 'discretion') >= 13;
const arrest = (s: Stage, p: Person | undefined, years: number) => { if (isAlive(p)) { p.inside = undefined; jail(s.c, p, years, 'a murder from another time'); } };

/** How it's told, years later. The first of them that's so. */
const TOLD: readonly (readonly [When, string])[] = [
  [[said('flowers:truth'), 'how:gone'], '{you} told a detective who\'d killed {dead.name}, on a bench in the cemetery, and {det.he} went and put a flower down for {killer.name} as well.'],
  [[said('flowers:truth'), 'monday:yes'], '{you} told a detective something on a bench in the cemetery, and {det.he} said that {det.he} was off duty.'],
  [[said('flowers:truth'), 'how:you'], '{you} told a detective on a bench in the cemetery who\'d killed {dead.name}, and {det.he} drove {you.him} in very slowly, and stopped for every light.'],
  [said('flowers:truth'), '{you} told a detective on a bench in the cemetery that it was {killer.name} who\'d killed {dead.name}, and they went on the Thursday, and waited for a tie to be put on.'],
  [said('flowers:sorry'), 'A detective asked {you} what the flowers on {dead.name}\'s grave meant, and was told that somebody was sorry.'],
  [[said('flowers:blame'), 'closed:yes'], '{you} helped a detective with a very old case, and {det.he} closed it on the Friday, and there was a cake.'],
  [said('flowers:blame'), '{you} gave a detective a name for whoever had killed {dead.name}, and it was somebody who\'d been in the Army in Germany at the time.'],
  [said('cold:no'), 'A detective asked {you} who\'d killed {dead.name}, and {you.he} didn\'t know, and it sounded the same as if {you.he} had.'],
  [said('shut'), 'Builders dug up a car with a gun in it, and nobody ever found out whose it was, and {you} went on sending the flowers.'],
];

export const COLDCASE = new Story('v2_coldcase', {
  name: 'The cold case', about: 'Builders have dug up a car, and there\'s a machine that can read a drop of blood. It was your people who did it.',
  years: [1986, 2019], rests: 60, first: 'found',
  arranges: ({ w }) => {
    if (Object.values(w.people).some((p) => p.died !== undefined && ours(w, p) && kinOf(w, p))) return;
    const k = (w.killings ?? []).find((q) => { const p = w.people[q.victim]; return !!p && w.day - q.day > YEARS && stranger(w, p) && kinOf(w, p); }), o = mine(w); if (k) { k.killerOutfit = o?.id ?? null; if (!o || k.killer === undefined) k.killer = me(w).id; }
  },
  cast: {
    dead: new DeadPart((p, { w }) => ours(w, p) && kinOf(w, p), { better: (p, { w }) => { const k = killing(w, p)!; return k.killer === me(w).id ? 9 : P(w, k.killer)?.houseId === me(w).houseId ? 6 : 1; } }),
    det: new Close(KIN, { to: 'dead', age: [23, 56], life: false, never: [], also: (p, c) => looks(p, c) }),
    killer: new Hand(),
  },
  later: {
    price: sum(1300), small: sum(120), year: new NotePart(({ w }, so) => { const k = killing(w, w.people[Number(so.dead)]); return String(k ? yearOf(k.day) : yearOf(w.day) - 40); }),
    how: new NotePart(({ w }, so) => { const k = Number(so.killer), y = me(w), p = w.people[k]; return k === y.id ? 'you' : p && isAlive(p) ? (kinWord(w, y, p) ? 'kin' : 'man') : 'gone'; }),
  },
  doors: { asks: (s) => (knows(s) ? 'flowers' : 'cold') },
  chapters: {
    found: {
      stamp: 'NORTHMOOR', art: 'crane', with: ['det'], mood: 'tense', size: 0.5,
      brings: (c, x): Cast => { const p = c.w.people[Number(x.det)]; if (p) p.role = 'policeman'; return {}; },
      title: 'They\'ve dug up a car',
      words: `It's a {year} car, and it was forty feet down, where they're putting the new towers in Northmoor. The paper has a photograph. The seats have gone, and there was a towel on what was left of one, and in the towel there was a gun.\n\nThey've got a machine now that can read a drop of blood that's older than you are. The gun killed {dead.name}, in {year}. Nobody was ever charged. The detective is called {det.name}. The paper hasn't noticed yet that {det.he}'s {dead}'s {det.kin}.`,
      answers: {
        ask: { say: `Find out what's on the towel.`, hint: `Somebody at the laboratory will have a brother. It goes by your cunning.`, cost: 'small', goes: [{ odds: by('cunning', 0.3), does: [new Marks('told', 'yes'), new Learns('you', 'cunning', 1), new Then('asks', [14, 30])], ends: `Two people. One of them's {dead}. The machine doesn't know who the other one is, but it knows whose family. It's {killer}'s. {det.name} has the piece of paper in {det.his} bag, and carries it about.` }, { does: [new Then('asks', [14, 30])], ends: `The laboratory man's brother took the money, and then he told the laboratory man, who told {det.name}. {det.He} has written your name down on the back of something.` }] },
        lose: { say: `Have the towel lost.`, hint: `Drawers get flooded. {det.He}'d never be able to prove it, and {det.he}'d never stop.`, cost: 'price', does: [new Slight('det', 'v2_cold_lost', 16), new Noise('jobs', -4), new Marks('lost', 'yes'), new Then('asks', [24, 45])], ends: `There was a pipe. It got into one drawer. {det.name} stood looking at the drawer for some time, and then {det.he} went and looked at the pipe.` },
        leave: { say: `Read the rest of the paper.`, does: [new Then('asks', [20, 40])], ends: `The towers will have a gymnasium. They've sold out already.` },
      },
    },

    // -------------------------------------------------------------- he knows, and she's nearly sure
    flowers: {
      stamp: 'THE CEMETERY', art: 'church', with: ['det'], broken: 'shut', mood: 'dark', size: 0.8,
      title: '{det} has been asking the florist',
      words: `It's the day that you always go. You had the flowers in your hand when you saw that there was somebody on the bench. {det.name} moved {det.his} bag to make room for you.\n\n"White carnations," {det.he} says, "every year since {year}. My family thought that it was a woman." {det.He} doesn't look at you. "I've got a gun and a towel[lost:yes? , or I did have a towel|]. I've got a family's name off a machine. And I've got these. I've been sitting here trying to work out what they mean. Either you people did it, or you were sorry. I'd thought that it had to be one of them."\n\n[how:you? It was you. You were young, and it was raining.|][how:kin? It was {killer.name}, your own {killer.kin}, who's at home now, watching the racing.|][how:man? It was {killer.name}, who's old now, and can't find a pair of glasses that's on the end of a string.|][how:gone? It was {killer.name}, who's been dead for years, and is about sixty yards from where you're sitting.|] You were asked once to see that there were flowers, and you've always seen to it.`,
      answers: {
        truth: {
          say: `[how:gone? Point at the other stone, and tell {det.him} all of it.|Tell {det.him} all of it.]`, hint: `[how:gone? There's nobody left to arrest.|{det.He}'d be fair. {det.He}'d also be obliged to arrest somebody.]`,
          does: [new Name('honour', 6), new Learns('you', 'presence', 1)],
          goes: [
            { when: 'how:gone', does: [new Bond('det', 'v2_cold_told', 26), new Esteem('det', 'v2_cold_told', 14), new Heat(-6), new Then('two', [330, 370])], ends: `{det.He} went and looked at it. It's a very ordinary stone. {det.He} stood there with {det.his} hands in {det.his} pockets, and then {det.he} came back, and took one of your carnations out of the bunch, and went and put it down there. "I don't know why I did that," {det.he} said.` },
            { when: 'how:you', odds: by('presence', 0.15, 0.7), does: [new Bond('det', 'v2_cold_told', 16), new Dread('det', 'v2_cold_told', 6), new Marks('monday', 'yes'), new Then('two', [330, 370])], ends: `{det.He} listened to it, right up to the rain. Then {det.he} said that {det.he} was off duty, and that {det.he}'d been thinking about something else, and hadn't caught any of that. {det.He} said that if you ever said it again, {det.he}'d have to hear it. {det.He} was crying, and {det.he} was very angry about it.` },
            { when: 'how:you', does: [new Bond('det', 'v2_cold_told', 10), (s) => arrest(s, s.you, 8), new Written('{you} told a detective something on a bench in a cemetery.', 'det')], ends: `{det.He} let you put the flowers down first. "You needn't have told me," {det.he} said in the car. You said that you knew. {det.He} drove very slowly, all the way there, and stopped for every light.` },
            { does: [new Bond('det', 'v2_cold_told', 16), (s) => { const p = hand(s); if (isAlive(p)) { new Wound('killer', 'v2_cold_gave', 40).run(s); kinFeel(s.w, p, s.you, 'betrayal', 'v2_cold_gave', 18); arrest(s, p, 12); } }, new Name('honour', -8), new Heat(-10), new Then('two', [330, 370])], ends: `{det.He} wrote it down. {det.He} asked you to spell it, though {det.he} must have known how. They went on the Thursday, two cars, no lights. {killer} asked if there was time to put a tie on, and {det.name} tied it.` },
          ],
        },
        sorry: { say: `"They mean that somebody was sorry."`, hint: `It's true, as far as it goes. {det.He}'d go on looking.`, goes: [{ odds: by('presence', 0.25), does: [new Esteem('det', 'v2_cold_told', 10), new Learns('you', 'discretion', 1), new Then('two', [330, 370])], ends: `{det.He} thought about that. "All right," {det.he} said, after a time. "I can put that in the file. There's a box for remarks." {det.He} left you the bench.` }, { does: [new Slight('det', 'v2_cold_shut', 12), new Heat(14), new Then('two', [330, 370])], ends: `"That isn't an answer," {det.he} said. "That's a card." {det.He} has asked for four more people and a bigger room.` }] },
        blame: { say: `Give {det.him} somebody else who's dead.`, hint: `{det.He}'d have an answer, and {det.he}'d stop. It goes by your cunning, and by the machine.`, goes: [{ odds: (s) => by('cunning', 0.05, 0.75)(s) + (s.x.lost === 'yes' ? 0.25 : 0), does: [new Marks('closed', 'yes'), new Name('cunning', 5), new Heat(-12), new Slight('det', 'v2_cold_lied', 1)], ends: `{det.He} thanked you. {det.He} closed it on the Friday, and there was a cake. Somebody told you that {det.he} took a slice of it home in a napkin and didn't eat it. You've had to find another florist.` }, { does: [new Wound('det', 'v2_cold_lied', 16), new Heat(20), new Then('two', [330, 370])], ends: `"He was in the Army in {year}," {det.he} said. "In Germany. I looked them all up. I looked up everybody that you might say."` }] },
      },
    },

    // -------------------------------------------------------------- he doesn't, and she tells him
    cold: {
      stamp: 'YOUR FRONT DOOR', art: 'door', with: ['det'], broken: 'shut', mood: 'tense', size: 0.6,
      title: '{det} has a photograph of a towel',
      words: `{det.name} asked if {det.he} could come in, and wiped {det.his} feet. {det.He} has put a photograph on your table, beside the sugar. It's of a towel. Then {det.he} puts another one next to it, and that's {dead.name}, in {year}, at a wedding, laughing at somebody who isn't in the picture.\n\n"I'm {dead.his} {det.kin}," {det.he} says. "I only ever knew the picture." The machine has given {det.him} a family, and it was {killer.name}'s, and everybody knows whose people {killer} was with. They were yours. {det.He} asks you if you've ever heard anybody talk about it. You haven't. You'd have remembered.`,
      answers: {
        find: { say: `"Give me a week."`, hint: `There are three old people who'd know, and one of them likes you.`, does: [new Learns('you', 'acumen', 1), new Marks('asked', 'yes'), new Then('flowers', [6, 9])], ends: `The one who likes you told you to shut the door. Then you heard about the rain, and the car, and who'd asked for the flowers. There's been an account at the florist's since {year}. It comes out of your own money. You'd always thought that it was for somebody's mother.` },
        no: { say: `"I can't help you."`, hint: `It's true. It'll sound the same as if it weren't.`, does: [new Slight('det', 'v2_cold_shut', 8), new Heat(8)], ends: `{det.He} picked up the towel and left you the wedding. "Keep it," {det.he} said. "I've got the negative. Somebody ought to look at it who isn't me."` },
        ask: { say: `"What would you do, if you knew?"`, does: [new Esteem('det', 'v2_cold_told', 8), new Marks('asked', 'yes'), new Then('flowers', [10, 20])], ends: `"My job," {det.he} said, straight away. Then {det.he} looked at the wedding. "I'd want to know what the weather was like," {det.he} said. "Isn't that stupid? Nobody could ever tell us."` },
      },
    },
    two: {
      stamp: 'THE CEMETERY', art: 'church', with: ['det'], broken: 'shut', mood: 'warm', size: 0.4,
      title: 'There are two bunches',
      words: `It's the day that you always go. Somebody has been here before you, and not long before, because the paper's still dry. They've left room for yours.\n\n[monday:yes? There's a card in it, and all it says is "Still off duty".|There isn't a card. The florist's boy says that it was a policeman's money, all in ones.]`,
      answers: {
        ok: { say: `Put them down side by side.`, does: [new Learns('you', 'discretion', 1), new Written('Somebody had left room for the flowers.')], ends: `It had started to rain. You'd brought an umbrella, and you stood there and held it over all of them for a bit, like a fool.` },
        bench: { say: `See who's on the bench.`, does: [new Bond('det', 'v2_cold_told', 10)], ends: `{det.name} moved {det.his} bag. "What was it like?" {det.he} asked you. "The weather." So you told {det.him}.` },
      },
    },
    shut: { stamp: 'THE EVENING PAPER', art: 'paper', mood: 'plain', size: 0.2, title: 'They\'ve closed the file again', words: `There was a paragraph at the bottom of page nineteen. The towers in Northmoor will open in the spring. The car has gone to a museum, with a sign, and the sign says that nobody knows whose it was.`, answers: { ok: { say: `Send the flowers all the same.`, does: [new Learns('you', 'discretion', 1)], ends: `The florist said that it'd be the usual, then.` } } },
  },
  after: (s) => TOLD.find(([when]) => s.holds(when))?.[1],
});
