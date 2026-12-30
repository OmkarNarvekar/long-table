// Where it goes. At the top there's dinner, with people who decide things, and they've begun to ask what he thinks. And one day there's a funeral,
// with people at the back whom nobody in the family knows, and one of them has something to give to whoever comes after him.
import '../../../cards/family/card';
import { Bond, Block, Esteem, HoodHeat, Marker, Name, Slight, Written } from '../../../cards/results';
import { addWords } from '../../../cards/say';
import type { Stage } from '../../../cards/stage';
import { Close, RING } from '../../../directors/close';
import { Later, NotePart, sayPerson } from '../../../directors/parts';
import { holderOf, seatsOf } from '../../../seats';
import type { SeatKind } from '../../../types';
import { age, kinWord } from '../../../world';
import { era, free, isAlive, lim, me, mine, orgOf, P, yearOf, type Person, type World } from '../../kit';
import { begin, Marks, Story, Then } from '../../scenes/kit';
import { arrival } from '../../scenes/cast';
import { Noise } from '../../scenes/results';
import { acquainted } from '../meet';
import { annexOf, longOf, written } from '../state';
import { bookOf, secondTrunk } from './book';
import { Kept, long, pitch, stands, terms, writes, type Idea } from './kit';

const contact = () => new Kept((w) => annexOf(w)?.contact);
const holder = (...kinds: SeatKind[]) => new Kept((w) => kinds.map((k) => seatsOf(w).filter((s) => s.kind === k).map((s) => holderOf(w, s)).find((p) => p && free(w, p) && p.houseId !== me(w).houseId)).find(Boolean)?.id);
/** Somebody of his whom nobody is afraid of. */
const clean = new Close([RING.children, RING.grandchildren, RING.nephews, RING.siblings, RING.cousins], { life: false, age: [30, 64], also: (p, { w }) => p.id !== annexOf(w)?.long?.inside?.who && !p.traits.includes('didtime'), never: [] });

export const DINNER = new Story('v2_al_dinner', {
  name: 'The Annex: dinner', about: 'People who decide things have begun to ask what you think.',
  rests: 60, first: 'soup', cast: { contact: contact(), host: holder('governor'), judge: holder('judge', 'da'), editor: holder('editor', 'columnist'), heir: clean },
  later: { other: new Later(), married: new NotePart(({ w }, x) => { const p = P(w, Number(x.heir)), m = p && P(w, p.spouse ?? undefined); return p && m && p.last !== me(w).last && p.last === m.last ? 'yes' : 'no'; }) },
  arranges: (c) => { acquainted(c); const a = annexOf(c.w)!; a.stands = 'even'; a.did = Math.max(4, a.did); const p = me(c.w); const kin = [RING.siblings, RING.cousins, RING.nephews, RING.children, RING.grandchildren].flatMap((r) => r(c.w, p)).filter((q): q is Person => !!q && isAlive(q) && q.outfitId === null && free(c.w, q) && !q.traits.includes('didtime')); if (!kin.some((q) => age(c.w, q) >= 30 && age(c.w, q) < 64)) { const q = kin.find((k) => age(c.w, k) < 30); if (q) q.born -= Math.round((32 - age(c.w, q)) * 365.25); } },
  chapters: {
    soup: {
      stamp: 'A TALL HOUSE', art: 'table', mood: 'light', size: 0.7, with: ['contact', 'host', 'judge', 'editor'],
      title: 'The soup is meant to be cold',
      words: `There are eight of you, and nobody has said what they do. {contact} told you to wear the dark one, and looked at your shoes. You know {host} from the papers. {judge} sends people away for a living, and has passed you the salt. The soup had gone cold, and you'd very nearly mentioned it before you saw that everybody's had.\n\nOver the fish {host} turns to you. "You'd know about this," {host.he} says. "What would you do about the piers?" Everybody stops eating, very politely, to hear what you'd do about the piers.`,
      answers: {
        sixty: { say: `"Sixty per cent of what goes missing is taken by people who work in offices."`, hint: `You've just made that up.`, does: [new Marks('said', 'sixty'), new Then('paper', [6, 9])], ends: `Nobody laughed. {editor}, who has a newspaper, got a very small pencil out of a pocket, and wrote something on the back of the card that said where to sit.` },
        carry: { say: `"Have you asked anybody who carries the boxes?"`, hint: `It isn't what they're used to.`, does: [new Marks('said', 'carry'), new Then('paper', [6, 9])], ends: `There was a pause, all the way round. "Does one know any?" said {judge}, and {judge.he} really wanted to be told.` },
        alone: { say: `"I'd leave them alone. They've been paid for."`, hint: `It's true. They might like it.`, does: [new Marks('said', 'alone'), new Then('paper', [6, 9])], ends: `{host} laughed first, and then everybody else could. {host.He} said it again, to the person on {host.his} other side, and by the pudding it was {host.his}.` },
        who: { say: `"I'd want to know who's asking."`, hint: `Nobody's told you what they do.`, does: [new Marks('said', 'who'), new Esteem('contact', 'v2_al_dined', 10), new Then('paper', [6, 9])], ends: `They all looked at {judge}. {judge} looked at the salt. After that they told you, one after another, going round to the left, and it took until the cheese.` },
      },
    },
    paper: {
      stamp: 'THE CLARION', art: 'paper', mood: 'light', size: 0.5, with: ['contact', 'host'],
      title: 'It\'s in the paper, and it isn\'t your name on it',
      words: [
        ['said:sixty', `It's on the front page of the Clarion. "Sixty per cent of all that is lost on our piers," {host.name} told a room full of people last night, "is stolen in offices." There's going to be a commission. It'll sit for two years, and somebody will have to find out what the forty is.\n\nYou'd made it up, over a piece of fish. {contact} rings at noon. "They liked you," {contact.he} says. "They'd like you to come again. There's a chair, and they haven't got anybody to put in it."`],
        `It's on the front page of the Clarion, under {host.name}'s name, and it's what you said over the fish, word for word. [said:alone? "They have been paid for," it says, and underneath it there's a drawing of a crane.|][said:carry? "Has anybody asked the people who carry the boxes?" it says. Somebody's going to be sent to find one.|][said:who? "The people of this city would want to know who is asking," it says. You hadn't meant it as a principle.|]\n\n{contact} rings at noon. "They liked you," {contact.he} says. "They'd like you to come again. There's a chair, and they haven't got anybody to put in it."`,
      ],
      answers: {
        go: { say: `"Whose chair?"`, hint: `You'd have to go back, to be told.`, does: [(s) => { const { w } = s; if (s.x.said === 'sixty') new HoodHeat(-14).run(s); if (s.x.said === 'alone') new Noise('rackets', -12).run(s); if (s.x.said === 'carry') new Block(6).run(s); if (mine(w)) new Name('cunning', 4).run(s); }, new Then('chair', [14, 30])], ends: `"I couldn't say, on the telephone," {contact.he} said. "It's very comfortable. It's got arms."` },
        price: { say: `"What would it cost me?"`, hint: `{contact} would tell you. {contact.He} always has.`, does: [new Marks('told', 'yes'), new Esteem('contact', 'v2_al_dined', 8), new Then('chair', [14, 30])], ends: `{contact.He} took {contact.his} time. "You'd have to not be in the photograph," {contact.he} said.` },
        cold: { say: `"Tell them that I've got a cold."`, hint: `They wouldn't ask twice. They'd go on using what you said.`, does: [writes('Dined once. Was quoted. Would not come again.'), long((l, s) => { l.dined = s.w.day; })], ends: `They sent you a jar of the soup.` },
      },
    },
    chair: {
      stamp: 'OVER THE COFFEE', art: 'table', mood: 'tense', size: 0.8, with: ['contact', 'host', 'heir'],
      title: 'A chair with nobody in it',
      words: `The old senator isn't going to get any better, and until there's a vote it's in {host}'s gift. They've been through the list twice. Everybody who's on it wants it, and that's what's wrong with them. What they'd like is somebody whom nobody minds.\n\n"I believe that there's somebody in your family," {host.he} says. It's been typed already, on a card, and somebody has spelt it right: {heir.name}, your {heir.kin}[married:yes? , under {heir.his} married name|]. No record, and nobody has a word to say against {heir.him}. {contact} looks at the sugar. "There couldn't be any photographs," {contact.he} says. "Of the two of you. There couldn't be any Sundays, either. {heir.He}'d have met you once."`,
      answers: {
        yes: { say: `"{heir.He}'ll be good at it."`, hint: `There'd be a senator in the family. You'd have met {heir.him} once.`, does: [(s) => { const p = s.p('heir')!; p.role = 'politician'; p.legit = true; p.nick = 'the Senator'; p.wealth += era(s.w, 6000); const l = longOf(s.w); l.seat = { who: p.id, d: s.w.day }; l.dined = s.w.day; }, writes('Has given us a senator. We have given {him} the coffee.'), new Written('{heir.name} is going to the Senate. Nobody at the swearing-in could say who had thought of it.', 'heir', { weight: 5, public: true }), new Slight('heir', 'v2_al_senate', 5), new Then('oath', [40, 70])], ends: `{host} wrote something down, and somebody took it out of the room. It was over sooner than the fish. {heir} rang you that night, and you let it ring, and you counted, and {heir.he} let it go to nineteen.` },
        ask: {
          say: `"You'd have to ask {heir.him}. It's {heir.his} face."`, hint: `{heir.He} might say no.`,
          goes: [
            { odds: 0.55, does: [(s) => { const p = s.p('heir')!; p.role = 'politician'; p.legit = true; p.nick = 'the Senator'; const l = longOf(s.w); l.seat = { who: p.id, d: s.w.day }; l.dined = s.w.day; }, new Bond('heir', 'v2_al_asked_first', 20), new Written('{heir.name} is going to the Senate. {heir.He} says that {heir.he} was asked, and that nobody was more surprised.', 'heir', { weight: 5, public: true }), new Then('oath', [40, 70])], ends: `{heir} came round on the Sunday, with the letter. "Is this you?" {heir.he} said. You said that it was mostly the fish. {heir.He} read it again, standing up. "It says that I won't know you," {heir.he} said. Then {heir.he} sat down, and stayed until midnight, and ate as if there weren't going to be another.` },
            { does: [new Bond('heir', 'v2_al_asked_first', 26), long((l, s) => { l.dined = s.w.day; }), writes('Offered {his} family a chair. The family said no. I have never seen {host} surprised.'.replace('{host}', 'the governor'))], ends: `"What would I do about Sundays?" {heir} said. They gave it to somebody who wanted it. He's been very good, they say, on fisheries.` },
          ],
        },
        want: { say: `"Give it to somebody who's any good."`, hint: `They might, if they can find out who that is. You'd be owed for it.`, does: [(s) => { const id = arrival(s.c, { role: 'politician', ages: [38, 52] }); s.x.other = id; new Marker('other', 'large', 'a chair, over the coffee').run(s); }, new Name('honour', 6), new Esteem('contact', 'v2_al_dined', 12), long((l, s) => { l.dined = s.w.day; }), writes('Was offered a chair for the family, and asked if we knew anybody who was any good.')], ends: `{host} looked at you as if you'd said something in church. It turned out that nobody at the table knew anybody. {judge} had once taught somebody, {judge.he} said, who read things before signing them. {other.name} has the chair now, and has no idea why, and has been told only that there's a person who'd like {other.him} to go on reading.` },
        me: { say: `"Put me in it."`, hint: `Somebody has to say it.`, does: [new Name('menace', 2), long((l, s) => { l.dined = s.w.day; }), writes('Asked for the Senate. We enjoyed that very much. {He} may not have been joking.')], ends: `It was {contact} who laughed first. Then everybody did, and somebody had to be given some water. When it was over {host} was still looking at you, with {host.his} spoon halfway, and {host.he} hadn't laughed at all.` },
      },
    },
    oath: {
      stamp: 'THE STATE HOUSE', art: 'stage', mood: 'warm', size: 0.8, with: ['heir'],
      title: 'At the back',
      words: `{heir} is up there in front, with a hand on a book. You weren't asked. You've come in at the side, and you're standing at the back between a pillar and a man with a cough. All round you there are people who know each other.\n\nThey teach them to look at every face in the room, slowly, from left to right. {heir} has got as far as the windows. A lady with a list asks you whom you're with.`,
      answers: {
        nobody: { say: `"Nobody. I came in to get warm."`, hint: `It's what you agreed to.`, does: [new Esteem('heir', 'v2_al_senate', 16), writes('Stood at the back. Did not appear in any of the photographs. I looked.')], ends: `{heir} came to your face, and went on to the next one, at exactly the same speed. {heir.He}'s very good at it. The lady with the list thought so too.` },
        line: { say: `Get into the line, and shake {heir.his} hand.`, hint: `{heir.He}'d have to say something. There's a photographer.`, does: [new Bond('heir', 'v2_al_senate', 24), new Name('honour', 2)], ends: `"Thank you so much for coming," {heir} said, and held your hand for exactly as long as {heir.he}'d held the last one. When {heir.he} let go there was a bit of paper in it. You read it in the tram. "Back door," it said. "Sundays. After dark."` },
        leave: { say: `Leave before {heir.he} gets to you.`, hint: `Then {heir.he} won't have to do it.`, does: [new Bond('heir', 'v2_al_senate', 10)], ends: `You were on the steps when they began to clap. Somebody had left an umbrella against the rail, a good one, with a cane handle. You stood next to it until the rain stopped, and you didn't take it.` },
      },
    },
  },
  memories: { v2_al_dined: '{who} came to dinner in {yr}, and noticed about the soup.', v2_al_senate: '{who} stood at the back in {yr}, and {you} had met {who} once.', v2_al_asked_first: '{who} was offered something for {you}, in {yr}, and said that they\'d have to ask {you}.' },
});

// ---------------------------------------------------------------- the people at the back

const dad = (w: World) => { const l = annexOf(w)?.long, id = l?.of[l.of.length - (l.of[l.of.length - 1] === me(w).id ? 2 : 1)]; return P(w, id); };
/** What they wrote about him, the first of it, some of the middle, and the last. */
const pages = (s: Stage) => { const f = [...(annexOf(s.w)?.file ?? [])].sort((a, b) => a.d - b.d), from = dad(s.w), theirs = f.filter((x) => !from?.died || x.d <= from.died), all = theirs.length ? theirs : f, mid = all.slice(1, -1), step = Math.max(1, Math.ceil(mid.length / 6)); return [all[0], ...mid.filter((_, i) => i % step === 0), all.length > 1 ? all[all.length - 1] : undefined].filter((x) => !!x).map((x) => `${yearOf(x!.d)}. ${x!.t}`).join('\n'); };
/** The last thing in it goes by which doors he ever asked them for. */
const last = (s: Stage) => { const l = longOf(s.w), a = annexOf(s.w)!, p = dad(s.w), He_ = p?.sex === 'f' ? 'She' : 'He', d = l.doors; return d.length && d.every((x) => x.key === 'gate') ? `Asked us for ${d.length === 1 ? 'one door' : `${d.length} doors`}. ${d.length === 1 ? 'It was' : 'They were all'} for somebody else.` : !d.length && a.owed ? `We owe ${a.owed === 1 ? 'a door' : `${a.owed} doors`}. ${He_} never came for ${a.owed === 1 ? 'it' : 'them'}.` : d.filter((x) => x.key === 'contract').length > 1 ? 'Took the coal money. Sent some of the coal back.' : `${He_} was never once late.`; };
addWords({ pages, lastpage: last, dadis: (s, form) => { const p = dad(s.w); return !p ? 'somebody' : form === 'kin' ? kinWord(s.w, s.you, p) ?? 'friend' : sayPerson(s.c, p, form); } });
const he_ = (s: Stage) => dad(s.w)?.sex !== 'f';
const cool = new NotePart(({ w }, x) => String(x.was ?? 'working') === 'cool' ? 'yes' : 'no');
export const AT_THE_BACK = new Story('v2_al_back', {
  name: 'The Annex: people at the back', about: 'At the funeral there are people whom nobody in the family knows. One of them has something for you.',
  rests: 1, first: 'back', cast: { contact: contact() }, later: { kid: new Kept((w) => { const x = annexOf(w)?.long?.inside; return x && x.step >= 2 && x.who !== annexOf(w)?.contact ? x.who : undefined; }, true), cool, trunk: new NotePart(({ w }) => (secondTrunk(w) ? 'yes' : 'no')), all: new NotePart(({ w }) => (annexOf(w)?.long?.umbrellas ? 'yes' : 'no')) },
  doors: { back: (s) => ((s.x.was ?? annexOf(s.w)?.stands) === 'cool' ? 'hat' : 'back') },
  arranges: (c) => { acquainted(c); const { w } = c, l = longOf(w), a = annexOf(w)!, d = Object.values(w.people).filter((p) => p.died !== undefined && p.houseId === me(w).houseId).sort((a, b) => b.died! - a.died!)[0] ?? RING.parents(w, me(w))[0] ?? RING.uncles(w, me(w))[0]; l.of = [d?.id ?? me(w).id, me(w).id]; if (a.file.length < 5) for (const [i, t] of ['Kept a trunk until Thursday, and put a blanket over it.', 'Asked for a door, and got it.', 'There is said to be a second trunk.', 'Was made to wait for twenty minutes. Read my newspaper, and told me how it ended.'].entries()) a.file.push({ d: w.day - 4000 + i * 900, t }); if (c.rng.chance(0.4)) l.book ??= { since: w.day - 900, lines: [], at: 'home', lie: w.day - 700 }; if (c.rng.chance(0.3)) a.stands = 'cool'; },
  chapters: {
    back: {
      stamp: 'THE CEMETERY', art: 'church', mood: 'dark', size: 0.9, with: ['contact'], meets: ['kid', 'trunk', 'all'],
      title: 'People at the back',
      words: `There were a great many people at {dadis}'s funeral, and between you the family knew nearly all of them. At the back there were eleven whom nobody knew. They'd come one at a time. [trunk:yes?One of your own once wrote about a second trunk, in a notebook, where it'd be read. There never was one, and there are people who've been looking for it ever since. |]It was a dry day, and they'd all brought umbrellas[all:yes? , and so had the family, and they were the same umbrellas|]. [kid? {kid}, your {kid.kin}, was standing with them, and not with you.]\n\nWhen it was over one of them came across the grass. It was {contact.name}. {contact.He} said that {contact.he}'d known your {dadis.kin} for a good many years, in the way of business, and that {dadis.he} had never once been late. Then {contact.he} gave you an envelope, with tape across the flap. "There isn't a copy," {contact.he} said.`,
      answers: {
        open: { say: `Open it, in the car.`, hint: `It's thick. It has {dadis}'s name on it, typed.`, does: [new Then('file')], ends: `The tape had been put on by somebody who'd done it before. It took you as far as the bridge.` },
        burn: { say: `Burn it, without reading it.`, hint: `Whatever's in it, {dadis.he} didn't tell you.`, does: [stands('cool'), long((l, s) => { l.slow = { since: s.w.day, over: 'heir' }; }), new Name('honour', 6), new Esteem('contact', 'v2_al_back', 16), writes('Burnt it without reading it. There is a copy, of course. I wish that I hadn\'t said that there wasn\'t.')], ends: `You did it in the yard, in the bucket for the ashes. A corner of it wouldn't catch, and you turned it over with a stick, and it said, "a clean kitchen." On the Sunday somebody had left a cup on the step. It had been washed.` },
        keep: { say: `"Put it back in the drawer. You'll want to add to it."`, hint: `You'd be on terms with them. You'd have what {dadis.he} was owed.`, does: [stands('working'), new Bond('contact', 'v2_al_back', 14), writes('{He} gave it back to me. It was like being handed a hat.')], ends: `{contact.He} looked at the envelope, and at you, and put it inside {contact.his} coat. "{dadis.He} said that you'd be the one to talk to," {contact.he} said. {contact.He} had begun to walk away before you wondered when that had been.` },
        trunk: { say: `"If it's about the second trunk, it's in the usual place."`, hint: `There isn't one. It doesn't look as though they know that.`, if: 'trunk:yes', does: [stands('even'), new Name('cunning', 8), new Esteem('contact', 'v2_al_back', 12), writes('The heir says that it\'s in the usual place.')], ends: `{contact.He} stood quite still. Behind {contact.him} ten people had stopped putting their umbrellas up. "Thank you," {contact.he} said, at last. "We'd wondered." {contact.He} went back across the grass, faster than {contact.he}'d come.` },
      },
    },
    hat: {
      stamp: 'THE CEMETERY', art: 'church', mood: 'warm', size: 0.7, with: ['contact'],
      title: 'Somebody with a hat',
      words: `There was one person at the back of {dadis}'s funeral whom nobody knew. {contact.He} had a grey hat, and {contact.he} held it in front of {contact.him} with both hands the whole time, and sang the hymns very quietly, a little behind everybody else.\n\nAfterwards {contact.he} was still there. {contact.name}. "{dadis.He} never did anything for us," {contact.he} said. "We asked, and {dadis.he} told us where the door was. I've told people about it since. I wanted to come and see what that looked like."`,
      answers: {
        what: { say: `"What did it look like?"`, does: [new Bond('contact', 'v2_al_back', 14), stands('cool'), long((l, s) => { l.slow = { since: s.w.day, over: 'heir' }; }), writes('Went to the funeral. Four hundred people, and I was the only one there who\'d ever been refused.')], ends: `{contact.He} looked at all the people by the gate, putting each other into cars. "Crowded," {contact.he} said. {contact.He} put on the hat, and took it off again until {contact.he} was past the wall.` },
        card: { say: `Ask {contact.him} for a card.`, hint: `You aren't {dadis.him}. You might want to hear what they've got to say.`, does: [stands('working'), long((l, s) => { l.slow = { since: s.w.day, over: 'heir' }; }), writes('The heir asked me for a card. I gave {him} the last one. We shall have to have some printed.')], ends: `There's a telephone number on it, and no name. It's gone yellow along one side. "I've been carrying that one since the first time," {contact.he} said.` },
      },
    },
    file: {
      stamp: 'AN ENVELOPE', art: 'paper', mood: 'warm', size: 0.9, with: ['contact'],
      title: 'What {dadis.he} was, typed',
      words: `Most of it's typed, on four different machines.\n\n{pages}\n\nThe last page has one line on it, in ink. "{lastpage}" Under that there's a lot of white.`,
      answers: {
        kin: { say: `Write under it: "{dadis.He} was my {dadis.kin}."`, hint: `Then send it back.`, does: [stands('working'), new Bond('contact', 'v2_al_back', 18), (s) => written(s.w, `"${he_(s) ? 'He' : 'She'} was my ${kinWord(s.w, s.you, dad(s.w)!) ?? 'friend'}." In ink. I haven't had it typed.`)], ends: `You posted it, to a shop that sells umbrellas. A week later there was a teaspoon in the letter box, in an envelope with nothing else in it. You've no idea why. You've kept it.` },
        never: { say: `Write under it: "{dadis.He} never said a word about any of you."`, hint: `They'd like to know that. Or they wouldn't.`, does: [stands('even'), new Esteem('contact', 'v2_al_back', 16), writes('Never said a word about any of us, not even at home. We had wondered.')], ends: `You went back over it twice, looking for a day when {dadis.he}'d seemed different. There was one, in the middle, when {dadis.he} came home with half a ham and couldn't stop laughing. {dadis.He}'d said that it was about the price.` },
        true: { say: `Write under it: "It's all true, except about the trunk."`, hint: `You know what they don't. There never was one.`, if: 'trunk:yes', does: [stands('even'), new Name('cunning', 4), new Esteem('contact', 'v2_al_back', 14), writes('The heir says that there was never a second trunk. My chief says that this is what we should expect {him} to say.')], ends: `They wrote back, by return. It was one line, on good paper. "That's what {dadis.he} said."` },
        stove: { say: `Put it in the stove.`, hint: `You've read it now. Nobody else has to.`, does: [stands('cool'), long((l, s) => { l.slow = { since: s.w.day, over: 'heir' }; }), writes('Read it, and burnt it. I\'d have liked it back.')], ends: `It burnt from the end to the beginning. The last thing to go was the first page, and you had time to read it again.` },
      },
    },
  },
  memories: { v2_al_back: '{you} went to a funeral in {yr}, and stood at the back, and spoke to {who} on the grass.' },
});

export const endIdea: Idea = {
  key: 'end', stories: [DINNER, AT_THE_BACK],
  pitches: ({ w }, a, l) => (l.dined === undefined && a.did >= 3 && (a.stands === 'even' || l.doors.length >= 3) && ['boss', 'underboss', 'consigliere', 'capo'].includes(me(w).rank) && age(w, me(w)) >= 36 ? [pitch(DINNER, 2)] : []),
  // somebody at the table remembers who he is, and the police are reminded of other priorities
  year: ({ w }, _a, l) => { const p = l.seat && P(w, l.seat.who), o = mine(w); if (!p || !isAlive(p)) return; me(w).heat = (me(w).heat ?? 0) * 0.5; if (o) { const g = orgOf(w, o); g.noise.jobs = lim(g.noise.jobs * 0.65); g.noise.rackets = lim(g.noise.rackets * 0.65); } },
  heir: (c, a, _l, was) => {
    const { w, rng } = c, had = a.stands; a.stands = 'new'; if (bookOf(w)?.at === 'home') bookOf(w)!.moved = undefined;
    if (isAlive(was)) { a.stands = had; written(w, 'The name on the drawer has been changed. Somebody did it with a ruler.'); return; }
    if (!isAlive(P(w, a.contact)) || !begin(c, AT_THE_BACK, { contact: a.contact, was: had }, rng.int(5, 11))) a.stands = had;
  },
  keep: (l) => [l.seat?.who, ...l.of.slice(-3)],
};
void terms;
