// The one who comes to see him grows old, like anybody. They always hang the cup on the wrong hook. The day that it's on the right one, it's a
// goodbye, and the question is which of them is going. After that somebody else has the drawer, and has never heard of anything that he was promised.
import { Bond, Dread, Esteem, Health, Name, Slight } from '../../../cards/results';
import { NotePart } from '../../../directors/parts';
import { addWords } from '../../../cards/say';
import type { Stage } from '../../../cards/stage';
import { die } from '../../../life';
import { age, skill } from '../../../world';
import { nm } from '../../../text';
import { free, isAlive, me, P, yearOf, type Ctx, type World } from '../../kit';
import { begin, lived, Marks, pastOf, Story, Then } from '../../scenes/kit';
import { acquainted, contactFor } from '../meet';
import { annexOf, longOf, onThem, written } from '../state';
import { bookOf } from './book';
import { DRAWER, ready } from './inside';
import { has, Kept, long, owes, pitch, stands, terms, writes, type Idea } from './kit';

const contact = () => new Kept((w) => annexOf(w)?.contact);
/** Is it him they mean to be rid of? Only somebody who knows a good deal, and whom they know to have written it down or to have been counting. */
const wanted = (w: World) => { const a = annexOf(w), l = a?.long; return !!a && !l?.closed && ((bookOf(w)?.known && !bookOf(w)?.spent) || (a.on.length >= 4 && a.did >= 4)); };
const years = (s: Stage) => String(Math.max(2, yearOf(s.w.day) - yearOf(annexOf(s.w)?.since ?? s.w.day)));
addWords({ annexyears: years, firstline: (s) => annexOf(s.w)?.file[0]?.t ?? 'Nothing' });
/** The drawer goes to somebody else: his own, if they're ready, or a stranger, who only knows what's written down. */
export function handOver(c: Ctx, line = true) {
  const { w } = c, a = annexOf(w); if (!a) return; const l = longOf(w), was = P(w, a.contact), own = ready(w);
  if (was && !l.old.includes(was.id)) l.old.push(was.id); l.cup = l.cup === 'gone' ? 'gone' : undefined;
  if (own && terms(w)) { begin(c, DRAWER, { kid: own.id }, c.rng.int(20, 45)); l.last = w.day; a.contact = own.id; a.since = w.day; return; }
  const p = contactFor(c); a.contact = p.id; a.since = w.day; if (line) written(w, `${was ? nm(was) : 'Somebody'} left the drawer to ${nm(p)}.`);
  if (terms(w)) begin(c, NEW, { contact: p.id }, c.rng.int(25, 60));
}
const gone = (s: Stage) => handOver(s.c);
/** It was tried, and it didn't come off. Whoever had the idea is somewhere else now. */
const closed = (s: Stage) => { longOf(s.w).closed = s.w.day; written(s.w, 'A new man upstairs had the idea of closing some drawers. He has been moved to Weights and Measures.'); };
const wrong = long((l) => { l.cup = undefined; });
const bed = (s: Stage) => { if (s.rng.chance(0.22)) die(s.c, s.you, 'a fall on the cellar stairs'); };

export const HOOK = new Story('v2_al_hook', {
  name: 'The Annex: the right hook', about: 'Somebody has washed up the cup, and hung it where it goes. They\'ve never done that.',
  rests: 14, first: 'hook', cast: { contact: contact() },
  later: { going: new NotePart(({ w }) => (wanted(w) ? 'you' : 'them')) },
  arranges: (c) => { acquainted(c); const { w } = c, p = P(w, annexOf(w)!.contact); if (p && age(w, p) < 60) p.born -= Math.round((62 - age(w, p)) * 365.25); annexOf(w)!.since = w.day - 9000; longOf(w).cup = 'right'; if (c.rng.chance(0.5)) annexOf(w)!.owed ||= 1; if (c.rng.chance(0.5)) ((w.v2!.scenes ??= { open: [], told: {} }).past ??= []).push({ story: 'v2_annex', day: w.day - 9000, ending: '', said: ['trunk:keep'], cast: {}, you: w.player.charId }); if (c.rng.chance(0.6)) { longOf(w).closed = undefined; longOf(w).book ??= { since: w.day - 900, lines: [], at: 'home', known: c.rng.chance(0.8) }; } },
  chapters: {
    hook: {
      stamp: 'YOUR KITCHEN', art: 'door', mood: 'tense', size: 0.8, with: ['contact'], meets: ['going'],
      title: 'The right hook',
      words: `The lamp's on, the door was locked, and there's nobody at the table. Somebody has been, though. They've washed up the cup, and dried it, and hung it on the right hook.\n\nIn {annexyears} years {contact} has never done that. It's always the other one, every time, and you'd given up moving it. There isn't a note, though you've had the number by heart for years. {contact.He}'s {contact.age}. The last time that you saw {contact.him}, {contact.he} said that it couldn't go on for ever, and you thought that {contact.he} meant the weather.\n\nIt's four o'clock in the afternoon. You've got time to find out one thing.`,
      answers: {
        cup: { say: `Take the cup down, and look at it.`, hint: `{contact.He} never does anything for no reason.`, does: [new Marks('found', 'cup'), new Then('night')], ends: `[going:you? There's something folded up in the bottom of it. It's a ticket for the ferry, for nine o'clock tonight, and it only goes one way.|There's a teaspoon in it. It isn't one of yours. They've only ever had the one.]` },
        ring: { say: `Ring the number.`, hint: `Somebody would know. They'd know that you're at home, too.`, does: [new Marks('found', 'ring'), new Then('night')], ends: `[going:you? It was a voice that you didn't know. It said your name before you'd said it. Then it asked, very pleasantly, if you'd be in this evening.|It was somebody with a cold. That extension had been given up on Friday, they said. There'd been a cake.]` },
        door: { say: `Ask next door who came.`, hint: `They're always at that window. It would take an hour, with the coffee.`, does: [new Marks('found', 'door'), new Then('night')], ends: `[going:you? Two men, they said, about the gas. They were in your cellar for an hour, and they were ever so tidy. You haven't had any trouble with the gas.|Somebody with a grey hat, they said, and a box with a ribbon round it. They'd wiped their feet twice, and stood on the step for a while, looking at the house.]` },
      },
    },
    night: {
      stamp: 'BEFORE DARK', art: 'door', mood: 'tense', size: 0.8, with: ['contact'],
      title: 'One of you is going',
      words: `[found:cup? You've put what was in the cup down on the table, where you can see it.|][found:ring? The telephone hasn't rung since.|][found:door? You've thanked them for the coffee. You can feel next door watching you go.|] It's five o'clock, and the cup's still on the right hook. It's a goodbye. Anybody could see that. What it doesn't say is which of you is going.\n\nThe bench is twenty minutes away. The last ferry's at nine.`,
      answers: {
        bench: {
          say: `Walk down to the bench by the ferry.`, hint: `If somebody's retiring, that's where they'd want to say it.`,
          goes: [
            { when: 'going:them', does: [new Then('bye')], ends: `You took the cup with you, in your pocket. You couldn't have said why.` },
            { odds: (s) => 0.2 + skill(s.you, 'cunning') * 0.04, does: [closed, wrong, gone, new Name('cunning', 5)], ends: `{contact} wasn't there. There was a man on the bench with a newspaper, and he didn't turn a page the whole time that you were walking towards him. You walked straight past him and onto the ferry. When you looked back, he was folding it. You stayed on the other side for nine days, with a cousin of the ticket man, and ate a great deal of cabbage.` },
            { does: [new Health('you', -42), closed, wrong, gone], ends: `{contact} wasn't there. There was a man on the bench with a newspaper, and there was another one behind you. You remember the bollard. Somebody fished you out with a boathook, and it was February in that water whatever the month was. You've got a stick now, and a doctor who won't meet your eye.` },
          ],
        },
        out: {
          say: `Get everybody out of the house before it's dark.`, hint: `If it's only somebody who's retiring, you'll feel a fool.`,
          goes: [
            { when: 'going:you', does: [closed, wrong, gone, new Name('cunning', 4), has('The third step from my cellar. It\'s been sawn through, from underneath, very neatly.')], ends: `You all went to a hotel by the station, and you wouldn't say why. On the Sunday you came home by yourself, with a lamp. The third step on the cellar stairs had been sawn through from underneath. It was beautifully done. Somebody had swept up the sawdust.` },
            { does: [long((l) => { l.clock = true; l.cup = undefined; }), new Slight('contact', 'v2_al_missed', 6), gone], ends: `You all went to a hotel by the station, and you wouldn't say why, and it was the one with the band. In the morning there was a box on your own step, with a ribbon round it, and in the box there was a clock. It doesn't go. "I waited until noon," it said on the card.` },
          ],
        },
        step: { say: `Go down to the cellar with a lamp, and look at what they did.`, hint: `They were tidy. You'd know your own cellar.`, if: ['found:door', 'going:you'], does: [closed, wrong, stands('even'), owes(1), new Name('cunning', 8), new Dread('contact', 'v2_al_step', 12), writes('The third step came back to us in the post, in brown paper, with the right money on it.')], ends: `It was the third step. It had been sawn through from underneath, and somebody had swept up. You finished the job yourself, wrapped it in brown paper, and posted it to a shop that sells umbrellas. Nobody has ever mentioned it. When you came down on the Tuesday, there was a new step, and it's better than the others, and the cup was on the wrong hook.` },
        post: {
          say: `Ring the number, and say where your notebook goes if you're not at breakfast.`, hint: `You could only ever do it once.`, if: (s) => !!bookOf(s.w) && !bookOf(s.w)!.spent,
          goes: [
            { when: 'going:you', does: [closed, wrong, long((l) => { if (l.book) { l.book.spent = l.book.known = true; } }), stands('even'), owes(1), new Name('menace', 4), new Dread('contact', 'v2_al_step', 14)], ends: `For so long nobody said anything that you thought you'd been cut off. "How many copies are there?" somebody asked. You said that you'd never been any good at sums. Nobody came that night. You slept in the chair, in your shoes. In the morning the door was locked, and you'd both the keys, and the cup was on the wrong hook.` },
            { does: [long((l) => { if (l.book) l.book.known = true; l.cup = undefined; }), writes('On my last day {he} threatened me. I was very touched.'), new Esteem('contact', 'v2_al_missed', 8), gone], ends: `There was a silence, and then somebody blew their nose. "I'll tell them," they said. "They'll be so pleased. All that anybody else gave them was a clock."` },
          ],
        },
        bed: {
          say: `Put it back on the wrong hook, and go to bed.`, hint: `As if you hadn't seen it.`,
          goes: [
            { when: 'going:them', does: [new Then('bye', [1, 2])], ends: `In the morning it was on the right hook again. The door was locked. There's such a thing as being told.` },
            { does: [new Health('you', -48), closed, wrong, gone, writes('A fall, on the cellar stairs. I had so hoped that {he}\'d look at the cup.'), bed], ends: `At six in the morning you went down to the cellar for the coal, as you've done all your life, and the third step wasn't there. It had been sawn from underneath. You lay at the bottom and looked up at it, and you thought about the cup.` },
          ],
        },
      },
    },
    bye: {
      stamp: 'BY THE FERRY', art: 'piers', mood: 'warm', size: 0.8, with: ['contact'],
      opens: [long((l) => { l.clock = true; l.cup = undefined; })],
      title: 'A clock that doesn\'t go',
      words: `{contact} is on the bench, with a box on {contact.his} knees and a ribbon round the box. {contact.He}'s {contact.age}. There was a cake, {contact.he} says, and somebody made a speech, and got {contact.his} name wrong. In the box there's a clock. "It doesn't go," {contact.he} says. "I thought that you ought to have it."\n\nSomebody else will have the drawer on Monday. "They'll have read it," {contact.he} says. "They won't have heard of anything that isn't in it. I never wrote down what I'd promised you. One doesn't." The gull with one foot is asleep.`,
      answers: {
        cup: { say: `Give {contact.him} the cup.`, hint: `It's only a cup. You'd have nothing on either hook.`, does: [new Bond('contact', 'v2_al_cup', 30), long((l) => { l.cup = 'gone'; }), gone], ends: `{contact.He} turned it round by the handle, the way that {contact.he} used to turn {contact.his} hat. Then {contact.he} wrapped it up in the paper bag, with the crusts in, and held it on {contact.his} knees. You both sat there until the lamps came on. There's nothing on either hook now. You still look.` },
        brick: { say: `"What was in the trunk?"`, hint: `You never looked. You've never said so, either.`, if: lived('v2_annex', 'trunk:keep'), does: [new Bond('contact', 'v2_al_brick', 20), writes('Never opened the trunk. I asked everybody, and {he}\'s the only one.'), gone], ends: `"You never looked," {contact.he} said. {contact.He} was so pleased that {contact.he} had to take {contact.his} hat off. "An overcoat, and some papers, and a brick." You asked what the brick was for. "To see if you'd ask," {contact.he} said. It had only taken you {annexyears} years.` },
        owed: { say: `"Then write it down now."`, hint: `You'd still have your doors on Monday.`, if: (s) => annexOf(s.w)!.owed > 0, does: [long((l) => { l.promised = true; }), new Esteem('contact', 'v2_al_cup', 8), gone], ends: `{contact.He} wrote it on the lid of the box, and signed it, and tore it off for you. {contact.He}'s got very small writing. "They'll think that it's a joke," {contact.he} said. "Don't let them. Nobody up there can make one."` },
        line: { say: `"What did you write down, the first time?"`, hint: `It was a long time ago. {contact.He} might remember.`, if: (s) => { const a = annexOf(s.w)!; return !!a.file[0] && a.file[0].d >= a.since; }, does: [new Bond('contact', 'v2_al_cup', 14), gone], ends: `"'{firstline}'" {contact.he} said. {contact.He} didn't have to think. "And then I wrote that you kept a clean kitchen, and my chief took it out." {contact.He} caught the seven o'clock. {contact.He} sat on the side where you could see {contact.him}, and looked the other way.` },
      },
    },
  },
  memories: { v2_al_missed: '{you} waited for {who} on a bench until noon, in {yr}, with a present.', v2_al_step: '{who} was meant to have had a fall in {yr}, and posted {you} the step.'.replace('{who} was meant to have had a fall in {yr}, and posted {you} the step.', '{who} should have had a fall in {yr}, and was too careful for it.'), v2_al_cup: '{who} sat on a bench with {you} in {yr}, on {your} last day, until the lamps came on.', v2_al_brick: '{who} never looked in the trunk, and said so in {yr}, after all that time.' },
});

export const NEW = new Story('v2_al_new', {
  name: 'The Annex: the new one', about: 'Somebody else has your drawer, and has never heard of anything that you were promised.',
  rests: 5, first: 'monday', cast: { contact: contact() },
  later: { lid: new NotePart(({ w }) => (longOf(w).promised ? 'yes' : 'no')), due: new NotePart(({ w }) => ((annexOf(w)?.owed ?? 0) > 0 ? 'yes' : 'no')) },
  arranges: (c) => { acquainted(c); const a = annexOf(c.w)!; a.owed = 2; if (c.rng.chance(0.5)) longOf(c.w).book ??= { since: c.w.day - 900, lines: [], at: 'home' }; longOf(c.w).promised = c.rng.chance(0.4); },
  chapters: {
    monday: {
      stamp: 'YOUR KITCHEN', art: 'door', mood: 'light', size: 0.5, with: ['contact'],
      title: 'Somebody new has made coffee',
      words: [`There's somebody at your kitchen table whom you've never seen, with your file open in front of them, and they've used the good cups. It's {contact.name}. {contact.He}'s {contact.age}. {contact.He} has had the drawer since Monday, and {contact.he}'s read it on the tram, and {contact.he} has made a list of questions. The first one is what it is, exactly, that you do.\n\n[due:yes?You say that they owe you for some of it. {contact.He} looks. {contact.He} turns over two pages, and turns them back. "It doesn't say so here," {contact.he} says.|{contact.He} asks if they owe you anything. You say that you'd have to look.][lid:yes?  In the dresser you've got the lid off a box. On {contact.his} predecessor's last day, on the bench, what you're still owed was written on it, and signed.|]`, `There's a stranger in your chair, with your file squared up in front of them, and the coffee already made, in the good cups. This one's called {contact.name}. {contact.He}'s {contact.age}. {contact.He} got the drawer on Monday, with a key that sticks, and {contact.he}'s been through it twice, the second time with a ruler. {contact.He} would like to begin with your name, and whether that's how you spell it.\n\n[due:yes?You mention that they owe you for some of it. {contact.He} runs a finger down one page, and then down the next. "I can't find that," {contact.he} says.|{contact.He} asks whether they owe you anything. You say that it's a good question.][lid:yes?  In the dresser you've got the lid off a box. On {contact.his} predecessor's last day, on the bench, what you're still owed was written on it, and signed.|]`],
      answers: {
        lid: { say: `Give {contact.him} the signed lid.`, hint: `The last one said that they'd take it for a joke.`, if: (s) => !!longOf(s.w).promised, does: [long((l) => { l.promised = undefined; }), new Esteem('contact', 'v2_al_new', 10), writes('Is owed something, according to a lid. I have stapled in the lid.')], ends: `{contact.He} read it twice, and asked if it was a joke. You waited. {contact.He} got out a stapler, and put the lid inside the front of your file, where whoever comes next will see it first. "Then I suppose we do," {contact.he} said.` },
        page: { say: `Read {contact.him} the page about it, out of your own book.`, hint: `{contact.He}'d know that there's a book.`, if: (s) => !!bookOf(s.w), does: [long((l) => { if (l.book) l.book.known = true; }), new Dread('contact', 'v2_al_new', 8), stands('even'), writes('{He} has a book as well. It\'s better than ours. The dates agree.')], ends: `You read it standing up. {contact.He} followed it in the file with one finger, and every date was there, and after each of them there was a gap. When you'd finished {contact.he} asked if {contact.he} could borrow it. You asked if {contact.he} took sugar.` },
        cloth: { say: `Give {contact.him} the cloth.`, hint: `You'd be starting again. You'd have a better idea of who it is.`, does: [(s) => { annexOf(s.w)!.owed = 0; }, new Bond('contact', 'v2_al_new', 12), stands('working'), writes('We wash up, it seems. I had not been told.')], ends: `{contact.He} looked at it, and at you, and then {contact.he} got up and washed both the cups, and dried them. {contact.He} hung yours on the wrong hook. Nobody could have told {contact.him} to. You've thought about it since, and you'd give a good deal to know if it's in the file.` },
        out: { say: `"I knew the other one. I don't know you."`, hint: `They'd respect it. Things may be slow.`, does: [stands('cool'), (s) => { annexOf(s.w)!.owed = 0; longOf(s.w).slow = undefined; }, new Slight('contact', 'v2_al_new', 6), writes('Says {he} doesn\'t know me. I\'d like it noted that I brought biscuits.')], ends: `{contact.He} closed the file, and squared it up with the edge of the table. {contact.He} left you {contact.his} card. {contact.He} left you the washing up.` },
      },
    },
  },
  memories: { v2_al_new: '{who} was the first name on {your} list, in {yr}, and there were two cups to wash.' },
});

export const nextIdea: Idea = {
  key: 'next', stories: [HOOK, NEW],
  pitches: ({ w }, a, l) => (l.cup === 'right' && isAlive(P(w, a.contact)) ? [pitch(HOOK, 9)] : []),
  month: (c, a, l) => {
    const { w, rng } = c, p = P(w, a.contact), own = l.inside?.who === a.contact; if (!terms(w) || !p || !isAlive(p) || l.cup === 'right') return;
    // the picture on the page has the cup on the right hook some weeks before anybody says anything about it
    const old = age(w, p) >= 62 && !own, mean = wanted(w) && rng.chance(0.012);
    if ((old || mean) && free(w, p) && w.day - (l.last ?? -1e6) > 150 && (w.v2?.scenes?.told.v2_al_hook ?? -1e6) < w.day - 14 * 365) l.cup = 'right';
  },
  year: (c, a, l) => {
    const { w } = c, p = P(w, a.contact); if (!p || (isAlive(p) && age(w, p) < 70 && !(ready(w) && age(w, p) >= 58 && !l.cup))) return;
    if (!isAlive(p)) { written(w, `${nm(p)} died. Somebody has to water the plant.`); if (!bookOf(w)) a.owed = 0; } handOver(c);
  },
  keep: (l) => l.old,
};
void onThem; void pastOf; void me;
