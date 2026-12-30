// Nine days of rubbish. The carters are out, and nobody can say when they go back except him. The nine days are a vigil (vigils/data/
// ninedays.ts). This is how it begins, with a boot on a kitchen table, and who comes up the stairs afterwards: whoever they were for, the
// election, a hospital at night a year later, and the child who sold the pegs, ten years on, who still knows what day it is before he does.
import '../../../cards/family/card';
import { Bond, Dread, Esteem, Gain, Health, Heat, Learns, Marker, Name, Owes, Shame, Slight, Standing, Works, Wound, Written } from '../../../cards/results';
import type { Stage } from '../../../cards/stage';
import { Close, RING } from '../../../directors/close';
import { Later, NotePart, PersonPart, SumPart } from '../../../directors/parts';
import { dayOf } from '../../../calendar';
import { askedOf } from '../../../scenekit';
import { fillSeat, holderOf, seatsOf, vacate } from '../../../seats';
import { claimVenue } from '../../../street';
import { era, isAlive, me, mine, yearOf, type World } from '../../kit';
import { NINEDAYS as NIGHT } from '../../vigils/data/ninedays';
import { unlike } from '../../vigils/data/woods';
import { Opens } from '../../vigils/kit';
import { arrival, by } from '../cast';
import { Marks, On, Story, Then } from '../kit';
import { Earns, Joins, Talk } from '../results';

/** They go out when it's hot. Nobody would notice in February. */
const july = (s: Stage) => { const y = yearOf(s.w.day); new On('eve', dayOf(y, 6, 14) > s.w.day + 20 ? y : y + 1, 6, 14).run(s); };
const mayorSeat = (w: World) => seatsOf(w).find((s) => s.kind === 'mayor'), carters = (w: World) => seatsOf(w).find((s) => s.kind === 'union' && s.key === 'carters');
const race = (w: World) => (w.elections ?? []).find((e) => e.winner === -1 && e.seat === mayorSeat(w)?.id);
/** The next autumn in which they vote for a mayor. */
const autumn = (s: Stage) => { const seat = mayorSeat(s.w), y = seat?.nextElection === undefined ? yearOf(s.w.day) + 1 : yearOf(seat.nextElection); new On('voting', y, 9, 11).run(s); };
/** The city's contract is a real yard, and trade is up at it for ten years. */
const yard = (s: Stage, ours: boolean) => {
  const { w } = s, o = ours ? mine(w) : w.outfits[s.p('rival')?.outfitId ?? -1]; if (!o || o.dissolved) return;
  const own = w.venues.find((v) => v.owner === o.id && v.racket === 'carting'), v = own ?? w.venues.find((q) => q.owner === undefined && (q.kind === 'yard' || q.kind === 'garage')); if (!v) return;
  if (!own) { claimVenue(s.c, v, o); v.racket = 'carting'; } if (ours && v.manager === undefined) v.manager = s.you.id;
  v.tier = Math.min(3, v.tier + 1); v.boostUntil = w.day + 3650;
};
/** Whoever it is that they've got in the can. */
const canned = (s: Stage) => [s.p('president') ?? s.p('rival')];
const end = (s: Stage) => String(s.x.ninedays ?? ''), after = [new Opens(NIGHT), new Then('after', [9, 16])], part = NIGHT.def.cast!, more = NIGHT.def.later!;

export const RUBBISH = new Story('v2_rubbish', {
  name: 'Nine days of rubbish', about: 'The carters are out, and you can say when they go back.',
  years: [1968, 1981], rests: 60, first: 'ask', needs: ['an outfit'],
  cast: { mayor: part.mayor, boss: part.boss, steward: part.steward, child: part.child, old: part.old, rival: part.rival, baker: part.baker, president: part.president },
  later: {
    kid: more.kid, stwife: more.stwife, ours: more.ours, doctor: new Later(), man: new Later(), wife: new Later(), reporter: new Later(), elder: new Later(),
    other: new Later(), teacher: new PersonPart({ optional: true, life: false, age: [28, 74], roles: ['teacher'] }),
    hurt: new Close([RING.men, RING.siblings, RING.friends, RING.cousins, RING.mates], { optional: true, age: [18, 62] }),
    shooter: new PersonPart({ optional: true, sex: 'm', life: true, age: [18, 40], also: (p, { w }) => p.outfitId !== me(w).outfitId && ['associate', 'soldier'].includes(p.rank) }),
    tin: new SumPart(({ w }) => askedOf(w, me(w), 50)), wages: new SumPart(({ w }) => askedOf(w, me(w), 240)), beds: new SumPart(({ w }) => askedOf(w, me(w), 120)), price: new SumPart(({ w }) => era(w, 9000)),
    truth: new NotePart(() => 'hall'), through: new NotePart(() => 'no'),
  },
  arranges: NIGHT.def.arranges,
  doors: {
    after: (s) => ({ dollar: 'river', clean: 'river', fell: 'river', contract: 'yard', both: 'yard', late: 'list', back: 'list', cents: 'capital', own: 'capital', hospital: 'capital' } as Record<string, string>)[end(s)] ?? '',
    voting: (s) => (race(s.w) && s.there('steward') ? 'votes' : 'hospital'),
  },
  chapters: {
    ask: {
      stamp: 'YOUR KITCHEN', art: 'table', mood: 'plain', size: 0.5, title: 'You can read the racing through it', meets: ['kid', 'stwife'],
      words: [
        ['boss', `{steward.name} puts a boot on your kitchen table and turns it over. There's a hole in the sole that you can read the racing through. "That was new eleven weeks ago," he says. He's on the back of a garbage truck, six days, from four in the morning. There are four thousand of them. They want a dollar an hour more, and boots.\n\nIf [president? {president.name} tells|the Association tells] them to walk, half of them will go in anyway, and the other half will want to know what somebody was paid for it. If it came from you, nobody would drive. He's been to {boss.name}. "I got a coffee," he says. "I was told that you'd look after it."`],
        ['!boss', `{steward.name} puts a boot on your kitchen table and turns it over. There's a hole in the sole that you can read the racing through. "That was new eleven weeks ago," he says. He's on the back of a garbage truck, six days, from four in the morning. There are four thousand of them. They want a dollar an hour more, and boots.\n\nIf [president? {president.name} tells|the Association tells] them to walk, half of them will go in anyway, and the other half will want to know what somebody was paid for it. If it came from you, nobody would drive. They'd be out until you said that they weren't.`],
      ],
      answers: {
        yes: { say: `"Tell them they're out."`, hint: `They'd wait for July. In February nobody would notice until Easter. In July they'd notice by lunch.`, does: [new Bond('steward', 'v2_nine_yes', 10), july], ends: `He'd got a good deal more to say, and he has to stand there and not say it. "July, then," he says. He leaves you the boot. [kid? The other one's at home, he says, on {kid}.|He goes down the stairs in the other one.]` },
        floor: { say: `"What would you really take?"`, hint: `There's what people ask for, and there's what they'd go home with. You'd be the only one who knew both.`, does: [new Marks('floor', 'yes'), new Learns('you', 'cunning', 0.4), july], ends: `It takes him some time. He looks at the door. "Seventy cents," he says. "And the boots. I'd not go home without the boots." Then he says that if anybody ever asks you, it was a dollar. They'll go out in July, when it's hot. He leaves you the boot.` },
        tin: { say: `"Who feeds them while they're out?"`, cost: 'tin', booked: 'a biscuit tin, filled', hint: `Nobody ever lost one of these at the gate. They lose it in the kitchen.`, does: [new Marks('tinned', 'yes'), new Esteem('steward', 'v2_nine_tin', 12), july], ends: `There's a fund. It's a biscuit tin, and it has got a raffle ticket in it. You fill it. He puts the lid on, and has to sit on it, and he looks at you as if you'd done a card trick. They'll go out in July, when it's hot. He leaves you the boot.` },
        no: { say: `"It isn't mine to stop."`, hint: `He'd go and ask somebody who'd say yes faster.`, does: [new Slight('steward', 'v2_nine_notmine', 6), (s) => yard(s, false), new Then('without', [40, 70])], ends: `"No," he says. "I only thought that I'd ask somebody with a kitchen." He takes the boot with him. You see him from the window, stopping at the corner to put it back on.` },
      },
    },
    without: {
      stamp: 'YOUR STEP', art: 'door', mood: 'plain', size: 0.4, title: 'It lasted two days', with: ['steward', 'rival'],
      words: `They asked {rival.name}, who said yes before {steward} had finished the sentence. It lasted two days. On the second night {rival.he} shook hands with City Hall, and it's {rival.last} on the doors of the trucks now, for ten years. The men got a cap each, with the city's badge on it. {steward} is on your step with the cap in his hands. He isn't on the trucks any more. They'd asked him to give the speech to say thank you for it, and he'd given another one.`,
      answers: {
        take: { say: `"Can you drive?"`, hint: `He'd be yours. {rival.first} would hear that you'd taken him in.`, does: [new Joins('steward'), new Bond('steward', 'v2_nine_drive', 16), new Slight('rival', 'v2_nine_drive', 6)], ends: `He can drive anything, and he's never late, and he goes through your wastepaper basket as if it was the Sunday paper. "You want to be careful what you throw out," he says. It's the best advice that you're given all year.` },
        boots: { say: `Give him your boots.`, hint: `They're good ones. They'd be a size too big.`, does: [new Bond('steward', 'v2_nine_yours2', 12), new Name('generosity', 4)], ends: `He tries them on, on the step, and walks up and down. "I'd have held out for these," he says.` },
        said: { say: `"I said that it wasn't mine."`, hint: `It wasn't. He'd agree with you.`, does: [new Learns('you', 'discretion', 0.4)], ends: `"No," he says. "It turned out to be {rival.last}'s." One of the trucks goes by behind him while he's saying it, in the new paint, and he takes his cap off to it before he can stop himself.` },
      },
    },
    eve: {
      stamp: 'THE GATE', art: 'street', mood: 'tense', size: 0.6, title: 'Somebody\'s best pillowcase', with: ['steward', 'mayor'], meets: ['stwife'],
      words: `It's a hot Sunday night, the night before they walk out. The carters come past you in a line, at the gate, with their caps on, and each of them drops the key of his truck into a pillowcase. You're to keep them. There are eleven hundred. It takes until nearly ten, and nobody says much, apart from one old driver who tells his key to be good. {steward} holds it open. It's the best pillowcase. [stwife? {stwife} wants it back.|It has got to come back, he says.]\n\nNobody will drive for anybody until you give those out again. {steward.first} is asking if there's anything else.`,
      answers: {
        go: { say: `"Go home. Sleep in."`, hint: `They haven't slept past four since they were boys.`, does: after },
        bins: { say: `"Everybody except for the hospitals."`, hint: `He'd say that a strike with a hole in it isn't one. He'd do it, though.`, does: [new Marks('bins', 'yes'), ...after] },
        fill: { say: `"What's in the tin?"`, if: '!tinned:yes', cost: 'tin', booked: 'a biscuit tin, filled', hint: `It's a raffle ticket. They'd have a week in the house, some of them, and some of them two days.`, does: [new Marks('tinned', 'yes'), new Esteem('steward', 'v2_nine_tin', 10), ...after] },
        least: { say: `"Between us. What would you really take?"`, if: '!floor:yes', hint: `He'd only tell you once, and he'd have to trust you with it.`, does: [new Marks('floor', 'yes'), ...after] },
      },
    },
    river: {
      stamp: 'UNDER YOUR WINDOW', art: 'crane', mood: 'light', size: 0.6, title: 'They\'ve brought you something', with: ['steward'],
      words: [
        ['president', `{steward} is under your window at eleven at night with a truck, and three others, and they've all got their new boots on. They've brought you something. It's in a can, on the back, with the lid tied down, and it's shouting. It's {president.name}, the president of the Association. On Tuesday {president.he} said in a bar that you'd only done it for yourself, and they'd like to know what you want them to do about it.\n\nThey're very pleased. It has been like this for a week. A man who owed you money has had his piano taken down four flights.`],
        ['!president', `{steward} is under your window at eleven at night with a truck, and three others, and they've all got their new boots on. They've brought you something. It's in a can, on the back, with the lid tied down, and it's shouting. It's {rival.name}. On Tuesday {rival.he} said in a bar that you'd only done it for yourself, and they'd like to know what you want them to do about it.\n\nThey're very pleased. It has been like this for a week. A man who owed you money has had his piano taken down four flights.`],
      ],
      answers: {
        out: { say: `Take the lid off.`, hint: `Nobody could be got out of that and be grateful. And you'd have to ask four thousand people to love you a bit less.`, does: [new Shame(canned, 'v2_nine_can', 8), new Name('honour', 4), autumn], ends: `There's a cabbage leaf, and you take it off for them. You send for a cab and pay it. "Did we do it wrong?" says {steward}. You try to explain it to him. He listens, and nods, and says that next time they'll use a clean one.` },
        lid: { say: `"Put it back where you found it."`, hint: `They'd do it. They'd do anything that you said, and by Sunday everybody would know that.`, does: [new Shame(canned, 'v2_nine_can', 16), new Dread(canned, 'v2_nine_can', 22), new Name('menace', 6), new Talk(6, 0), autumn], ends: `They'd found it outside a very good restaurant, at a quarter past eight, with people going in. They put it back exactly there. They take off the string, and straighten the lid, and wish it a good evening.` },
        chair: { say: `Ask through the lid if {president.he}'s ever thought of retiring.`, if: 'president', hint: `There'd be a chair empty. {steward} has never sat in a chair with arms.`, does: [(s) => { const q = carters(s.w), p = s.p('president'), n = s.p('steward'); if (q && p && n && holderOf(s.w, q)?.id === p.id) { vacate(s.c, q, 'resigned'); fillSeat(s.c, q, 'elected', false, n); } }, new Shame('president', 'v2_nine_can', 14), new Marker('steward', 'large', 'the chair at the Carters\' Association'), new Name('cunning', 4), autumn], ends: `It goes quiet in there. Then it says that it has always wanted to see more of the country. {steward} is voted in by a show of hands. He sits on the edge of the chair for the first month, in case it's wanted.` },
      },
    },
    yard: {
      stamp: 'YOUR YARD', art: 'piers', mood: 'plain', size: 0.6, title: 'You can read the contract through it', with: ['steward'],
      opens: [(s) => { if (s.x.yarded !== 'yes') { new Marks('yarded', 'yes').run(s); yard(s, true); } }],
      words: [
        ['ninedays:both', `It's the first Friday. {steward} is in front of your desk with his cap on, like a man with a dollar more on the hour. He's brought you the sheet. There are four thousand names on it, and it comes to a good deal more than the city's going to pay you for the week. The city weighs its own tons. It turns out that a ton is heavier at your end of the scale than it is at theirs.\n\nHe's sorry to ask, he says. They're outside.`],
        ['!ninedays:both', `It's the first Friday, and it's your yard. {steward} comes in and puts a boot on your desk, and turns it over. It's the other one of the pair. There's a hole in the sole that you can read the contract through. There are four thousand of them, he says. They're up at four. They want a dollar an hour more, and boots.\n\nHe'd thought that he'd better ask whoever was paying. He says it very politely, as if you hadn't met.`],
      ],
      answers: {
        pay: { say: `Pay it. All of it, every Friday.`, cost: 'wages', booked: 'a dollar an hour, for four thousand', hint: `You'd make about what a dentist does, for ten years. They'd know whose dollar it was.`, does: [new Bond('steward', 'v2_nine_paid', 26), new Name('honour', 8), new Slight('boss', 'v2_nine_dentist', 8), autumn], ends: `He reads the figure, and then he reads it again with his finger. "You could have given us that in July," he says. He isn't angry. He's only working it out. He leaves it there, and it does very well for pencils.` },
        boots: { say: `"I can do the boots."`, hint: `He'd not have gone home without the boots. The dollar would still be there, on Fridays, not being mentioned.`, does: [new Esteem('steward', 'v2_nine_justboots', 8), new Gain('wages', 4), autumn], ends: `They come in a truck, eight thousand of them, tied in pairs. For a week you can hear your men coming from three streets away. Nobody says thank you, and nobody says anything else. On the wall by the gate somebody has done a sum in chalk, and it's right.` },
        line: { say: `"There are people who'd like the job."`, hint: `There are. He used to be one of them. He'd go, and so would the forty behind him.`, does: [new Wound('steward', 'v2_nine_line', 16), new Gain('wages', 2), new Name('menace', 5), new Works('steward', 'idle'), autumn], ends: `"There always are," says {steward}. He picks up the boot, and looks at it, and puts it under his arm. At four on the Monday you've got enough of them to fill the trucks. They keep their heads down. They look very young, and one of them's wearing his father's cap.` },
      },
    },
    list: {
      stamp: 'YOUR STAIRS', art: 'door', mood: 'tense', size: 0.6, title: 'In alphabetical order', with: ['steward'],
      opens: [(s) => { if (s.x.yarded !== 'yes') { new Marks('yarded', 'yes').run(s); yard(s, s.x.truth === 'boss'); } }],
      words: [
        [['truth:boss', 'boss', 'ninedays:late'], `They took back three thousand nine hundred and sixty. The other forty are on a list by the gate, in alphabetical order, apart from {steward.last}, who's at the top. He's on your stairs. He has worked something out, and it has taken him a week and a half, and he wishes that he hadn't. It was {boss.name}'s man who waved the trucks in.\n\n"I only want to ask you the one thing," he says. "Did you know?"`],
        [(s) => !(s.x.truth === 'boss' && s.there('boss') && end(s) === 'late'), `They took back three thousand nine hundred and sixty. The other forty are on a list by the gate, in alphabetical order, apart from {steward.last}, who's at the top. {steward} is on your stairs with his good jacket on. It's the jacket that he was going to wear for the newspapers, the day they won.\n\n"I only want to ask you the one thing," he says. "When was it that we could have had it?"`],
      ],
      answers: {
        true: { say: `Tell him.`, hint: `He'd have it to go home with. He might as well have it from you.`, does: [new Esteem('steward', 'v2_nine_told', 16), new Name('honour', 6), new Then('hospital', [330, 380])], ends: `He thinks about the day that you say, and you can see him going back to it, and walking round it, and looking at the weather. "I'd had a haircut that morning," he says.` },
        work: { say: `Find the forty of them something to do.`, cost: 'wages', booked: 'forty men who weren\'t taken back', hint: `You'd be paying for it by the week. They'd be the last forty in New Harrow who'd ever say a word against you.`, does: [new Joins('steward'), new Bond('steward', 'v2_nine_forty', 28), new Name('generosity', 6), new Then('hospital', [330, 380])], ends: `[truth:boss? He notices that you haven't answered him, and takes it.|He takes it.] There's a warehouse that wants sweeping. Nobody has ever seen a floor like it. They come at four, though you've told them eight, and stand outside in the dark until somebody lets them in.` },
        ask: { say: `"You'll have to ask {boss.name}."`, if: ['truth:boss', 'boss'], hint: `He'd go, as well. He'd put his jacket on for it.`, does: [new Slight('steward', 'v2_nine_askboss', 8), new Slight('boss', 'v2_nine_askboss', 10), new Then('hospital', [330, 380])], ends: `He goes. He waits for three hours, and he's given a coffee. {boss.first} tells him that you'd looked after it. He comes back past your house on the way home, and doesn't stop, and you see that he'd got the boot with him the whole time, in a paper bag.` },
      },
    },
    capital: {
      stamp: 'A LETTER', art: 'paper', mood: 'light', size: 0.4, title: 'Does it take a capital?', meets: ['teacher'],
      words: [
        ['teacher', `There's a letter from {teacher.name}, who teaches, and who's making a dictionary of what people say in New Harrow. {teacher.He} has got as far as your letter of the alphabet. "{you.last}," it says. "Noun. A bag of household refuse, especially one that has burst; any large thing left in the wrong place. (He put the {you.last} out.)" {teacher.He} has fourteen examples. Two of them are from a church newsletter.\n\n{teacher.He} would like to know if you'd say that it took a capital.`],
        ['!teacher', `There's a letter from somebody at the university who's making a dictionary of what people say in New Harrow, and who has got as far as your letter of the alphabet. "{you.last}," it says. "Noun. A bag of household refuse, especially one that has burst; any large thing left in the wrong place. (He put the {you.last} out.)" There are fourteen examples. Two of them are from a church newsletter.\n\nThey'd like to know if you'd say that it took a capital.`],
      ],
      answers: {
        capital: { say: `Write back that it takes a capital.`, hint: `It'd be there as long as there were dictionaries. So would the capital.`, does: [new Name('cunning', 2), new Talk(5, 2), new Written(`There's {heap} in the new dictionary of New Harrow, with a capital.`, () => [], { weight: 1, public: true }), autumn], ends: `The dictionary comes out, bound in green. You're between a word for a wet Monday and a word for a man who's always leaving. People send you copies. You have to put some of them out.` },
        story: { say: `Ask them round, and tell them how it was.`, hint: `There'd be a second meaning. There might be a third.`, does: [new Esteem('teacher', 'v2_nine_word2', 10), new Name('honour', 3), autumn], ends: `It takes until midnight, and all of the coffee. In the end there's a number two under it. "2. A person who could have stopped at any time." You read it over a good many times, and it's the "at any time" that you'd like to talk to somebody about.` },
        buy: { say: `Ask how much it'd be to leave the page out.`, cost: 'beds', booked: 'one page of a dictionary', hint: `It might be a very small price, for somebody who's never been asked.`, does: [new Slight('teacher', 'v2_nine_page', 6), new Learns('you', 'acumen', 0.3), autumn], ends: `They take the money, and thank you for your interest in learning, and the page isn't there. There's a slip in its place that says it was left out at the request of the noun.` },
      },
    },
    votes: {
      stamp: 'THE FRONT STAIRS', art: 'stage', mood: 'tense', size: 0.6, title: 'By the front, this time', with: ['steward'],
      opens: [(s) => { const seat = mayorSeat(s.w), p = seat && holderOf(s.w, seat), o = race(s.w)?.candidates.find((k) => k.id !== p?.id && isAlive(s.w.people[k.id])); if (p) new Marks('mayor', () => p.id).run(s); if (o) new Marks('other', () => o.id).run(s); }],
      words: [
        ['other', `It's three weeks to the election. {mayor.name} has come up your front stairs, with a photographer, and nothing over {mayor.his} face. {other.name} has been already, by the back, and left a card. There are four thousand carters in New Harrow, and they've all got families, and every one of them would vote for a lamp post if you told them that it was a friend of yours.\n\n{mayor.He} hopes that you both remember July. {mayor.He} says it with {mayor.his} teeth showing, for the photographer.`],
        ['!other', `They're voting in three weeks. {mayor.name} has come up your front stairs, with a photographer, and nothing over {mayor.his} face. There are four thousand carters in New Harrow, and they've all got families, and every one of them would vote for a lamp post if you told them that it was a friend of yours.\n\n{mayor.He} hopes that everybody remembers July. {mayor.He} says it with {mayor.his} teeth showing, for the photographer.`],
      ],
      answers: {
        mayor: { say: `"They remember it very well."`, hint: `You'd have a mayor who had been carried in by the garbage men. {mayor.He}'d know what it had cost you to say it.`, does: [(s) => { const e = race(s.w), p = s.p('mayor'); if (e && p && e.candidates.some((k) => k.id === p.id)) e.fixed = p.id; }, new Owes('mayor', 'v2_nine_votes', 14), new Marker('mayor', 'large', 'four thousand votes'), new Slight('steward', 'v2_nine_lamp', 6), new Then('hospital', [260, 330])], ends: `They vote for {mayor.him}, all four thousand. They hold their noses in the line at the school, with two fingers, and it's in all the papers, and nobody at City Hall can think of a thing to say about it. {mayor.last} waves from a car.` },
        other: { say: `Ring the number on the other card.`, if: 'other', hint: `{other.He} came up the back. {other.He}'d heard that that was how it was done.`, does: [(s) => { const e = race(s.w), p = s.p('other'); if (e && p) e.fixed = p.id; }, new Owes('other', 'v2_nine_votes', 16), new Marker('other', 'large', 'four thousand votes'), new Wound('mayor', 'v2_nine_other', 10), new Then('hospital', [260, 330])], ends: `{other.He} wants to know what you'd like for it, and has a pencil ready. You say that there's a man across the street with a hole in his boot. {other.He} writes down "boots". {other.He} looks at it, and writes down "why?", and underlines it.` },
        free: { say: `"They can read a ballot. Let them."`, hint: `Four thousand people would do as they liked. Nobody would owe you anything.`, does: [new Esteem('steward', 'v2_nine_read', 14), new Name('honour', 6), new Then('hospital', [260, 330])], ends: `{steward} goes round the gate to tell them. It takes him a week, because each of them wants to know what you mean by it. In the end he has to tell them that you've got a cold.` },
      },
    },
    hospital: {
      stamp: 'A QUARTER PAST TWO', art: 'door', mood: 'dark', size: 0.7, title: 'Round by the kitchens', with: ['doctor', 'hurt'], meets: ['hurt', 'shooter'],
      brings: (c, x) => ({ doctor: x.doctor ?? unlike(c, arrival(c, { role: 'clerk', ages: [44, 60], sex: 'f' }), x) }), opens: [new Health('hurt', -30)],
      words: [
        [['through:yes', 'shooter'], `{hurt.name} has been shot, once, in the side, over a parking space, and says that {hurt.he}'s only cold. They've got to ring the police about a bullet. It's the law. There's a lamp over the door by the kitchens, where the bins are, and as you turn in it goes off.\n\n{doctor.name} is standing there with a trolley. "At night," she says. "By the back, and nobody puts a light on." She's had a good while to think of when to say it.\n\nThere's somebody behind the curtain already. He came in by the same door, twenty minutes ago, with a broken hand. It's {shooter.name}. It was his parking space.`],
        [['through:yes', '!shooter'], `{hurt.name} has been shot, once, in the side, over a parking space, and says that {hurt.he}'s only cold. They've got to ring the police about a bullet. It's the law. There's a lamp over the door by the kitchens, where the bins are, and as you turn in it goes off.\n\n{doctor.name} is standing there with a trolley. "At night," she says. "By the back, and nobody puts a light on." She's had a good while to think of when to say it.`],
        ['!through:yes', `{hurt.name} has been shot, once, in the side, over a parking space, and says that {hurt.he}'s only cold. All the lights are on at the front. It's {doctor.name} at the desk. She was there for the nine days, and she knows you at once.\n\nShe gets {hurt.him} on to a table before she says a word. She's very good. Then she washes her hands and takes a form out of a drawer. "It's for the police," she says. "Every bullet. It goes at six." It's a quarter past two.`],
      ],
      answers: {
        curtain: { say: `Draw the curtain again, and say good night to him.`, if: ['through:yes', 'shooter'], hint: `It's her door. She'd let anybody in by it who came. That's how you got in.`, does: [new Health('hurt', 26), new Owes('shooter', 'v2_nine_curtain', 14), new Bond('doctor', 'v2_nine_curtain', 10), new Name('honour', 5), new Then('grown', [3000, 3200])], ends: `"Good night," says the curtain, after some time. {hurt} is home on the Thursday. In the spring somebody leaves a parking space outside your house, with two chairs in it to keep it, and it's there every night after that.` },
        sit: { say: `Go in, and sit on the end of his bed.`, if: ['through:yes', 'shooter'], hint: `You wouldn't have to say anything. She'd be standing there with a tray.`, does: [new Health('hurt', 26), new Dread('shooter', 'v2_nine_bed', 24), new Slight('doctor', 'v2_nine_bed', 6), new Then('grown', [3000, 3200])], ends: `You look at his hand, and he looks at it as well. You ask if it hurts. He says that it doesn't. "It will tomorrow," you say, "when you go to park." The doctor holds the door for you. She leaves the lamp on this time.` },
        ask: { say: `"What do I owe you?"`, if: 'through:yes', hint: `She's never been asked that by anybody who came in by the front.`, cost: 'beds', booked: 'something for a hospital', does: [new Health('hurt', 26), new Bond('doctor', 'v2_nine_owe', 14), new Name('generosity', 5), new Then('grown', [3000, 3200])], ends: `"There's a lift that sticks," she says. It's mended by the Friday. It's a very good lift. It has a brass plate in it, that says who it's from, and she has hung her coat over it.` },
        six: { say: `"What time will {hurt.he} be able to walk?"`, if: '!through:yes', hint: `It goes at six. She's told you that it goes at six.`, does: [new Health('hurt', 14), new Heat(4), new Esteem('doctor', 'v2_nine_six', 4), new Then('grown', [3000, 3200])], ends: `She looks at the form, and at the clock. "Five," she says. She fills it in with every word spelt right, and at five she goes to see about a window that's been banging, at the other end of the building. She puts it in the box at six exactly.` },
        form: { say: `"Fill it in. Put down that I brought {hurt.him}."`, if: '!through:yes', hint: `{hurt.He}'d get a bed, and a good one, and there'd be a policeman on a chair next to it.`, does: [new Health('hurt', 26), new Heat(9), new Heat(12, 'hurt'), new Esteem('doctor', 'v2_nine_form', 10), new Then('grown', [3000, 3200])], ends: `She writes it down. She writes for longer than it takes to spell. "I burned it myself, that week," she says. "In a drum. I've still got the coat." The policeman, when he comes, wants to know if it was a parking space, and shows you his own shoulder.` },
      },
    },
    grown: {
      stamp: 'TEN YEARS', art: 'envelope', mood: 'light', size: 0.7, title: 'What it says on the doors', with: ['child'],
      words: [
        ['ninedays:contract,both', `The city's contract is up on Friday, for another ten years. There have been two bids. Yours is one. The other's from a firm with twelve trucks, all of them washed, and it says NINE DAYS on the doors. {child.name} is {child.age} now. {child.He} has put a clothes peg on your desk, and sat down.\n\nThe other bid's a dollar under yours. "You wrote it out on Tuesday," {child.he} says, "and didn't like it, and wrote it out again." You ask how {child.he} could know a thing like that. "Who do you think does your wastepaper?" {child.he} says.`],
        ['!ninedays:contract,both', `The city's contract is up on Friday, for ten years. {child.name} is {child.age} now, and has twelve trucks, all of them washed. It says NINE DAYS on the doors. {child.He} has put a clothes peg on your desk, and sat down. {child.He} knows what everybody has bid. {child.He}'s in and out of all of their offices at five in the morning. "Who do you think does their wastepaper?" {child.he} says.\n\nTwelve trucks won't do it. {child.He} needs somebody whom four thousand people would get out of bed for. {child.He}'s got the money for it here, in a shoe box.`],
      ],
      answers: {
        sell: { say: `[ninedays:contract,both? Sell {child.him} the yard, the trucks, and the men.|Take the shoe box, and make the telephone call.]`, hint: `It's a good price. {child.He} always did know when to get out. {child.He} hasn't said which of you ought to.`, does: [new Earns('price', 1, 'a yard, sold on the right day'), new Bond('child', 'v2_nine_sold', 20), new Learns('child', 'acumen', 1), new Name('cunning', 4)], ends: `You ask when {child.he}'d want to know by. "Today's the last day," says {child}. They always say that. This time you get your hat.` },
        half: { say: `"Half. And you keep the name."`, hint: `[ours:yes? You'd done it so that {child.he} would never have to. {child.He}'s good at it.|{child.He}'d be the first partner that you ever had who could count.]`, does: [new Bond('child', 'v2_nine_half', 24), new Earns('price', 0.4, 'half of twelve trucks'), new Talk(6, 4), (s) => yard(s, true)], ends: `{child.He} had it typed already. It's in the shoe box, under the money: a half each, with your name spelt right. {child.He} takes the peg back off the desk before {child.he} goes. "That's a nickel," {child.he} says.` },
        hold: { say: `"Let's see what they'd give me next week."`, hint: `It goes up. You've seen it go up.`, goes: [
          { odds: by('acumen', 0.05, 0.6), does: [new Earns('price', 1.4, 'a yard, sold a week later'), new Dread('child', 'v2_nine_nextweek', 6)], ends: `It goes up. {child} pays it, and writes down the day, and the hour, and what you had on the wall behind you. {child.He} says that it's for next time.` },
          { does: [new Standing(-4), new Slight('child', 'v2_nine_nextweek', 4)], ends: `"All right," says {child}. {child.He} leaves you the peg. On the Monday there's a piece in the paper about a hole at Fresh Kills, and who's going to have to pay to fill it. It turns out to be whoever had the yard on Friday. You find that you're holding the peg.` },
        ] },
      },
    },
  },
  memories: {
    v2_nine_yes: '{who} said yes to {you} in {yr}, before {you} had finished asking.',
    v2_nine_tin: '{who} filled a biscuit tin for {you} in {yr}, and {you} had to sit on the lid.',
    v2_nine_notmine: '{you} asked {who} to stop the trucks in {yr}, and went away with the boot.',
    v2_nine_drive: '{who} took on the man who gave the wrong speech in {yr}.',
    v2_nine_yours2: '{who} took off a pair of boots in {yr}, on the step, and gave them to {you}.',
    v2_nine_can: '{who} saw {you} inside a can in {yr}, with the lid tied down.',
    v2_nine_paid: '{who} paid the dollar in {yr}, every Friday, out of the ten years.',
    v2_nine_dentist: '{who} gave it away to four thousand men in {yr}, and {you} had been counting on it.',
    v2_nine_justboots: '{who} did the boots in {yr}, and nobody mentioned the dollar.',
    v2_nine_line: '{who} told {you} in {yr} that there were people who\'d like the job.',
    v2_nine_told: '{who} told {you} in {yr} what day it had been.',
    v2_nine_forty: '{who} found forty men a floor to sweep in {yr}, and {you} came first on the list.',
    v2_nine_askboss: '{who} knew who had waved the trucks in, in {yr}, and said that somebody else would have to say so.',
    v2_nine_word2: '{who} told {you} in {yr} how a word had come about.',
    v2_nine_page: '{who} paid {you} in {yr} to leave out a page.',
    v2_nine_votes: '{who} had four thousand people vote for {you} in {yr}.',
    v2_nine_lamp: '{who} told {you} in {yr} whom to vote for, and {you} did it with two fingers on {your} nose.',
    v2_nine_other: '{who} rang the other number in {yr}.',
    v2_nine_read: '{who} told {you} in {yr} that they could all read.',
    v2_nine_curtain: '{who} drew the curtain in {yr}, and said good night.',
    v2_nine_bed: '{who} sat on the end of a hospital bed in {yr}, and asked if it hurt.',
    v2_nine_owe: '{who} asked {you} in {yr} what was owed, and mended the lift.',
    v2_nine_six: '{who} asked {you} the time in {yr}, and {you} went to see about a window.',
    v2_nine_form: '{who} told {you} in {yr} to put it all down.',
    v2_nine_sold: '{who} sold {you} the yard in {yr}, on the last day.',
    v2_nine_half: '{who} went halves with {you} in {yr}, and paid for the peg.',
    v2_nine_nextweek: '{who} thought in {yr} that {you} would pay more next week.',
  },
  after: (s) => ({
    dollar: 'For nine days in July nobody in New Harrow took anything away, because {you} had the keys, and when it was over there was a dollar called after {you.him}.',
    both: 'For nine days in July nobody in New Harrow took anything away, because {you} had the keys, and {you.he} got the men their dollar and spent ten years paying it.',
    clean: 'After a week of it {you} had the whole of New Harrow swept in one night, apart from one street.', fell: 'A mayor went up {you}\'s back stairs with a handkerchief on, and it was the handkerchief that did it.',
    contract: 'For a week in July nobody in New Harrow took anything away, and when it was over it was {you} who had the trucks.', late: 'The carters were out for as long as {you} said, and it was a day too long.', back: 'The carters were out for as long as {you} said, or until the bread ran out.',
    hospital: 'In the middle of the carters\' strike {you} gave the keys of every truck in the city to a doctor, in a pillowcase.', cents: 'There was a strike of the carters that {you} settled for less than they\'d asked, and it\'s still in the dictionary.', own: 'When the carters were out {you} asked the street for a shovel, and somebody had one.',
  } as Record<string, string>)[end(s)],
});
