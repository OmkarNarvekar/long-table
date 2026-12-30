// Quiet water. In the war a naval officer asks for peace on the piers. Then a ship burns at her berth, and it was no spy. It was one of the
// player's own, stealing cigarettes with a lamp. If the piers are really his, he knows by breakfast and the officer doesn't. If they aren't,
// the Navy has the lamp and whoever was holding it, and there's no more talk of anybody's word.
import { Block, Bond, Dread, Esteem, Heat, Learns, Name, Owes, Slight, Written } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage, When } from '../../../cards/stage';
import type { Cast } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { Later, NotePart, PersonPart } from '../../../directors/parts';
import { draft } from '../../../eras';
import { die } from '../../../life';
import { chron, isAlive, skill } from '../../../world';
import { jail } from '../../../prison';
import { nm } from '../../../text';
import { mine, venuesOf } from '../../kit';
import { arrival, by, kinFeel, notIn, stranger, sum } from '../cast';
import { Deed, Marks, runOf, said, Says, Story, Then } from '../kit';
import { Noise, Talk } from '../results';

/** The piers are his if somebody of his is on them at night: because he said so, or because they always have been. */
const his = (s: Stage) => { const o = mine(s.w); return s.holds(said('ask:watch')) || skill(s.you, 'cunning') >= 14 || (!!o && venuesOf(s.w, o).some((v) => v.kind === 'pier' || v.kind === 'union_hall')); };
function hang(s: Stage) {
  const p = s.p('boy'); if (!isAlive(p)) return; p.inside = undefined; p.prisonUntil = undefined;
  die(s.c, p, 'hanged'); chron(s.w, { kind: 'death', head: 'The lamp', text: `${nm(p)} was hanged at Coldwater for the fire on the Elisabeth Cray. It took a jury fifty minutes, and they were given lunch.`, people: [p.id], houses: [p.houseId], weight: 3, public: true });
}
/** To sea, on the convoys, until it's over. Most of them come back. */
const toSea = (s: Stage) => { const p = s.p('boy'); if (!isAlive(p)) return; p.inside = undefined; p.prisonUntil = undefined; draft(s.c, p); if (p.away) p.away.where = 'the Atlantic, with the convoys'; };

/** How it's told, years later. The first of them that's so. */
const TOLD: readonly (readonly [When, string])[] = [
  [[said('breakfast:spy'), said('dates:yes')], '{you} gave the Navy a real spy for a fire that he hadn\'t lit, and when they came back to ask if {you.he}\'d known it, {you.he} said yes.'],
  [[said('breakfast:spy'), said('dates:he')], '{you} gave the Navy a real spy for a fire that he hadn\'t lit, and when they came back to ask, {you.he} asked if they\'d sooner not have.'],
  [said('breakfast:spy'), 'In the war {you} gave the Navy a spy, who counted ships from a bench, and they shook {you.his} hand for it.'],
  [[said('breakfast:truth'), said('cable')], '{boy.name} burned a ship in the war, with a lamp, and {you} told the Navy the truth and asked for {boy.his} life, and {boy.he} was lost with the convoys, going back down for a man.'],
  [[said('breakfast:truth'), said('cook')], '{boy.name} burned a ship in the war, with a lamp, and {you} told the Navy the truth and asked for {boy.his} life, and {boy.he} came home from the convoys with a copper pan.'],
  [said('breakfast:truth'), '{boy.name} burned a ship in the war, with a lamp, and {you} told the Navy the truth and asked for {boy.his} life, and they gave {boy.him} a tanker to cook on.'],
  [said('breakfast:give'), '{boy.name} burned a ship in the war, with a lamp, and {you} gave {boy.him} to the Navy, and stood there while they put {boy.him} in the car.'],
  [[said('breakfast:hide'), 'hid:yes'], '{boy.name} had no eyebrows, the week that a ship burned at Pier Nine, and {you} put {boy.him} on a truck and said that it was a terrible thing.'],
  [said('breakfast:hide'), '{boy.name} burned a ship in the war, with a lamp, and {you} told the Navy that {you.he} had no idea, and there were sailors on the piers from then on.'],
  [[said('late:swap'), said('cable')], '{you} swapped {boy.name}, who\'d burned a ship in the war, for a man on a bench who wrote to Lisbon, and {boy.he} was lost with the convoys, going back down for somebody.'],
  [[said('late:swap'), said('cook')], '{you} swapped {boy.name}, who\'d burned a ship in the war, for a man on a bench who wrote to Lisbon, and {boy.he} came home from the convoys fat.'],
  [said('late:swap'), '{you} swapped {boy.name}, who\'d burned a ship in the war, for a man on a bench who wrote to Lisbon.'],
  [[said('late:lawyer'), (s) => isAlive(s.p('boy'))], '{you} got {boy.name} the best lawyer that there was, for burning a ship in the war, and fifteen years was thought to be a triumph.'],
  [said('late:lawyer'), '{you} got {boy.name} the best lawyer that there was, for burning a ship in the war, and the jury was out for fifty minutes.'],
  [said('late:leave'), '{boy.name} burned a ship in the war, with a lamp, and the Navy asked {you} about it, and was told that {boy.he}\'d known what {boy.he} was doing.'],
  [said('nobody'), 'The week that a ship burned at Pier Nine, {you} went round the piers asking who was missing eyebrows.'],
];

export const WATER = new Story('v2_water', {
  name: 'Quiet water', about: 'The Navy would like some peace on the piers. Then a ship burns, and the lamp was one of yours.',
  years: [1942, 1944], rests: 60, first: 'ask', needs: ['in the life'],
  cast: {
    boy: new Close([RING.men, RING.nephews, RING.children, RING.cousins, RING.siblings, RING.friends], { age: [17, 34], also: (p) => p.role !== 'priest' && p.role !== 'policeman' }),
    watch: new PersonPart({ sex: 'm', life: false, age: [54, 80], also: (p, c, so) => stranger(c.w, p) && notIn('boy')(p, c, so) }),
  },
  later: {
    officer: new Later(),
    spy: new PersonPart({ sex: 'm', life: false, age: [28, 62], roles: ['clerk', 'shopkeeper', 'dockworker', 'baker', 'landlord', 'idle'], also: (p, c, so) => stranger(c.w, p) && notIn('boy', 'watch')(p, c, so) }),
    small: sum(140), price: sum(900), vow: new NotePart((c, so) => (runOf(c.w, so.run)?.said.includes('ask:no') ? 'You told me that there\'s always something' : 'You gave me your word')),
  },
  doors: {
    fire: (s) => (his(s) ? 'breakfast' : 'late'),
    after: (s) => (isAlive(s.p('boy')) ? 'cook' : 'cable'),
  },
  deeds: {
    burnt: (s) => { const p = s.p('watch'); if (isAlive(p)) die(s.c, p, 'fire'); chron(s.w, { kind: 'war', head: 'Fire on the Cray', text: `The Elisabeth Cray burned to the waterline at Pier Nine with four hundred trucks in her${p ? `. ${nm(p)}, who was the night watchman, was found by the ladder` : ''}.`, people: p ? [p.id] : [], houses: [], weight: 3, public: true }); },
    hang,
    spied: (s) => { const p = s.p('spy'); if (isAlive(p)) { p.away = undefined; die(s.c, p, 'electrocuted'); } },
  },
  chapters: {
    ask: {
      stamp: 'THE PIERS', art: 'piers', mood: 'plain', size: 0.4, meets: ['small'],
      brings: (c, x): Cast => (x.officer !== undefined ? {} : { officer: arrival(c, { role: 'official', ages: [33, 46], sex: 'm' }) }),
      title: 'He won\'t take his coat off',
      words: `He's a lieutenant commander, and he has put an overcoat on over the uniform, in June. {officer.name} has never been in a room like yours before, and he's reading the calendar from the undertaker's so as not to look at anybody.\n\nHe wants the piers quiet. There's a ship a day going out from Pier Nine, and he can't put a sailor behind every crate. He says that he's been told that you're the person to ask. He says "serious" twice. He can't offer you anything, and he thought that he should say so before the coffee came.`,
      answers: {
        watch: { say: `"I'll have somebody on every pier, all night, until it's over."`, hint: `It costs you something every week, and you'd hear about things first.`, cost: 'small', does: [new Esteem('officer', 'v2_water_word', 8), new Talk(3, 3), new Deed('burnt', 38), new Then('fire', [39, 40])], ends: `He wrote nothing down. He shook hands with everybody, including the cook. {boy} has the Thursday nights, and complained about it.` },
        word: { say: `"You've got my word."`, hint: `It costs nothing today.`, does: [new Esteem('officer', 'v2_water_word', 6), new Deed('burnt', 38), new Then('fire', [39, 40])], ends: `"I was told that it was good," he said, and drank the coffee standing up. You mentioned it to a few people. Everybody agreed that the piers ought to be quiet.` },
        no: { say: `"They're piers. There's always something."`, hint: `Nobody can say that you promised.`, does: [new Slight('officer', 'v2_water_no', 4), new Deed('burnt', 38), new Then('fire', [39, 40])], ends: `He nodded, and buttoned the coat up to the neck. He left his card under the saucer, where you'd find it when somebody washed up.` },
      },
    },

    breakfast: {
      stamp: 'PIER NINE', art: 'fire', with: ['boy', 'officer', 'spy'], broken: 'nobody', meets: ['spy'], mood: 'dark', size: 0.8,
      title: 'She burned to the waterline',
      words: `The Elisabeth Cray went up at two in the morning, with four hundred trucks in her. They found the watchman by the ladder. His name was {watch.name}. The papers have already got a spy with a scar.\n\nYou had it by breakfast, from your own man on the pier. It was {boy.name}, your {boy.kin}, in hold three, with a lamp and eleven cartons of cigarettes. {boy.He} is in your kitchen now. {boy.He} has no eyebrows, and {boy.he} keeps saying that it was only a small lamp.\n\n{officer} is coming at noon. He doesn't know, and he'll ask you, as one serious person to another. There's one thing more. Your people have been watching a man called {spy.name} for a month. He counts ships from a bench and writes postcards to Lisbon. He's the real thing, and he hasn't burned anything yet.`,
      answers: {
        spy: { say: `Give him {spy.name}.`, hint: `He is a spy. He just isn't this one. They'd electrocute him for it.`, does: [new Esteem('officer', 'v2_water_spy', 20), new Dread('boy', 'v2_water_spared', 8), new Bond('boy', 'v2_water_spared', 14), new Heat(-10), new Talk(8, 3), new Name('cunning', 5), new Deed('spied', 90), new Then('dates', [150, 210])], ends: `They took him off his bench with a postcard in his hand. {officer} shook yours for a long time. {boy} has started going to church, and sits at the back, and comes out whenever there's candles.` },
        truth: { say: `Tell him the truth, and ask for {boy.his} life.`, hint: `You'd be putting it in his hands. He might be a better man than he's allowed to be.`, does: [new Esteem('officer', 'v2_water_truth', 26), new Owes('boy', 'v2_water_asked', 40), new Name('honour', 6), new Learns('you', 'presence', 1), toSea, new Says('noticed', () => ({ how: 'asked', sure: 'yes' })), new Then('after', [700, 900])], ends: `He didn't say anything until his coffee had a skin on it. Then he asked you if {boy.he} could cook. There's a tanker on Friday that has lost its cook. {officer} said that it wasn't his to give, and that somebody over him would have to be told, and that you'd owe them, and that they never forget it. You said that you never did either.` },
        give: { say: `Give him {boy}.`, hint: `A man is dead, and four hundred trucks. {boy.He}'d hang.`, does: [new Esteem('officer', 'v2_water_gave', 18), new Name('honour', 3), new Heat(-12), new Talk(4, 8), (s) => { const p = s.p('boy'); if (isAlive(p)) { jail(s.c, p, 30, 'the fire on the Cray'); kinFeel(s.w, p, s.you, 'wound', 'v2_water_gave_kin', 34); } }, new Deed('hang', 70), new Then('pier', [80, 95])], ends: `{boy.He} thought that you were taking {boy.him} home. You stood there while they put {boy.him} in the car. {boy.He} asked if somebody would tell {boy.his} mother, and then {boy.he} said not to tell her about the cigarettes.` },
        hide: {
          say: `Put {boy.him} on a truck, and tell him that you've no idea.`, hint: `He'll know, or he won't. It goes by your nerve.`,
          does: [(s) => { const p = s.p('boy'); if (p) p.away = { since: s.w.day, until: s.w.day + 700, why: 'a fire', where: 'an uncle\'s farm' }; }],
          goes: [
            { odds: by('nerve', 0.12, 0.8), does: [new Marks('hid', 'yes'), new Bond('boy', 'v2_water_spared', 18), new Name('cunning', 4)], ends: `"A lamp," he said. "They think that it began with a lamp." You said that it was a terrible thing. He looked at the three plates on your draining board. He looked at them for a while, and then he wished you a good afternoon.` },
            { does: [new Bond('boy', 'v2_water_spared', 18), new Slight('officer', 'v2_water_lied', 18), new Heat(22), new Noise('rackets', 14), new Talk(0, -8)], ends: `He told you what kind of lamp it was. He told you whose it was as well, and how many cartons, and then he put his hat on. "I only wanted to see if you'd say it," he said. There have been sailors on your piers ever since, and none of them drinks coffee.` },
          ],
        },
      },
    },
    late: {
      stamp: 'THE CUSTOMS HOUSE', art: 'door', with: ['boy', 'officer'], broken: 'nobody', meets: ['price', 'spy', 'vow'], mood: 'dark', size: 0.8,
      title: 'They\'ve got the lamp',
      words: `The Elisabeth Cray burned to the waterline on Thursday, with four hundred trucks in her and the watchman, {watch.name}, at the bottom of the ladder. You read about it in the paper like everybody else.\n\nToday {officer} sent a car for you. He doesn't call you serious any more. {boy.name} is in a room at the Customs House with no window in it. {boy.He} went aboard for cigarettes and dropped a lamp. The Navy had it out of {boy.him} in an hour. "{vow}," {officer} says. "I'd like you to know what it was worth." They hang people for less, this year.`,
      answers: {
        swap: {
          if: (s) => isAlive(s.p('spy')), shut: (s) => (skill(s.you, 'cunning') >= 10 ? undefined : 'You\'d have to have been watching the piers.'),
          say: `"There's a man on a bench who writes to Lisbon. I'll trade you."`, hint: `Your people have wondered about {spy.name} since the spring. He's a real one.`,
          does: [new Esteem('officer', 'v2_water_spy', 10), new Owes('boy', 'v2_water_asked', 34), toSea, (s) => { const p = s.p('spy'); if (isAlive(p)) p.away = { since: s.w.day, until: s.w.day + 9e4, why: 'the Navy', where: 'a place with no address' }; }, new Name('cunning', 5), new Says('noticed', () => ({ how: 'asked' })), new Then('after', [700, 900])],
          ends: `He went away and used a telephone for twenty minutes. {boy} goes to sea on Friday, as a cook, on a tanker, and nobody has asked {boy.him} if {boy.he} can cook. "You could've told me in June," {officer} said. You could have.`,
        },
        lawyer: {
          say: `Get {boy.him} the best lawyer that there is.`, hint: `It's a war, and there's a dead man. Fifteen years would be a triumph.`, cost: 'price',
          goes: [
            { odds: 0.6, does: [new Owes('boy', 'v2_water_lawyer', 26), (s) => { const p = s.p('boy'); if (isAlive(p)) jail(s.c, p, 15, 'the fire on the Cray'); }, new Then('pier', [80, 95])], ends: `He talked about eyebrows for two days. He made them pass the lamp round, so that everybody could see how small it was. It was fifteen years, and {boy.his} mother kissed the lawyer's hand.` },
            { does: [(s) => { const p = s.p('boy'); if (isAlive(p)) jail(s.c, p, 30, 'the fire on the Cray'); }, new Deed('hang', 70), new Then('pier', [80, 95])], ends: `He was very good. The jury was out for fifty minutes, and one of them had a son on the convoys.` },
          ],
        },
        leave: { say: `"{boy.He} knew what {boy.he} was doing."`, hint: `{boy.He}'d hang. So would the last thing that anybody said about you.`, does: [(s) => { const p = s.p('boy'); if (isAlive(p)) { jail(s.c, p, 30, 'the fire on the Cray'); kinFeel(s.w, p, s.you, 'betrayal', 'v2_water_left_kin', 24); } }, new Name('menace', 3), new Heat(-6), new Deed('hang', 70), new Then('pier', [80, 95])], ends: `"{boy.He} was stealing cigarettes," {officer} said. You said that you'd see yourself out.` },
      },
    },

    dates: {
      stamp: 'THE PIERS', art: 'piers', with: ['officer', 'boy'], broken: 'pier', meets: ['spy'], mood: 'tense', size: 0.6,
      title: 'He was in the hospital that night',
      words: `{officer} has come back, and this time he takes his coat off. They found a receipt when they cleared {spy.last}'s room. He'd had his appendix out. On the night that the Cray burned he was in St. Jude's, asleep, with a nun beside him.\n\n"He was a spy," {officer} says. "He'd have done one sooner or later. I've told myself that all the way here." He looks at the calendar from the undertaker's. "I've not written it down. I only wanted to ask you if you knew."`,
      answers: {
        yes: { say: `"Yes."`, hint: `He'd have something on you. You'd have the same thing on him.`, does: [new Bond('officer', 'v2_water_yes', 22), new Name('honour', 3), new Says('noticed', () => ({ how: 'knew', sure: 'yes' }))], ends: `He nodded for quite a long time. "Thank you," he said, and it was a strange thing to be thanked for. He asked who it was, and then he asked you not to say. He took the receipt with him.` },
        no: {
          say: `"No. How could I?"`, hint: `It goes by your presence.`,
          goes: [
            { odds: by('presence', 0.25), does: [new Name('cunning', 4)], ends: `He believed you, because he wanted to very badly. He burned the receipt in your ashtray, and watched it, and you saw him think about lamps.` },
            { does: [new Slight('officer', 'v2_water_lied', 16), new Heat(12), new Says('noticed', () => ({ how: 'caught' }))], ends: `"No," he said. "How could you." {boy} had come in for a clean plate, and stood in the door with those new eyebrows. {officer} looked from one of you to the other. He put his coat on again.` },
          ],
        },
        he: { say: `"Would you sooner that you hadn't asked?"`, hint: `He'd have to answer that at home.`, does: [new Esteem('officer', 'v2_water_yes', 10), new Dread('officer', 'v2_water_yes', 6)], ends: `"Every day since Tuesday," he said. He finished his coffee sitting down. You don't expect to see him again. He sent a card at Christmas, with a ship on it, and no name.` },
      },
    },
    cook: {
      stamp: 'DOWN THE GANGWAY', art: 'piers', with: ['boy'], mood: 'warm', size: 0.4,
      title: '{boy} has come home fat',
      words: `{boy.name} went across eleven times. They were hit twice. {boy.He} came down the gangway with a kitbag and a copper pan, two stone heavier, and the first thing that {boy.he} did was to look in your cupboards and shake {boy.his} head.\n\n{boy.He} has made onion soup for nine people, out of what was there. {boy.He} says that nobody ever told {boy.him} it was you who asked. {boy.He} worked it out somewhere off Iceland, with {boy.his} hands in a sink.`,
      opens: [(s) => { const p = s.p('boy'); if (p?.away) { p.away = undefined; } }],
      answers: {
        soup: { say: `"It wants salt."`, hint: `It doesn't.`, does: [new Bond('boy', 'v2_water_soup', 14), new Written('{boy} came home from the convoys with a copper pan.')], ends: `{boy.He} laughed until {boy.he} had to put the pan down. There's a lamp in your kitchen, a small one. You saw {boy.him} go round the table the long way, so as not to pass it.` },
        watchman: { say: `"There was a watchman. He had a wife."`, hint: `{boy.He}'ll have thought about it. You'd be saying it out loud.`, does: [new Esteem('boy', 'v2_water_widow', 16), new Name('honour', 4), new Learns('boy', 'discretion', 1)], ends: `"I know," {boy.he} said. "I've been sending her my pay. She writes back. She thinks that I was a friend of his." {boy.He} stirred it for a while. "I'd like to go on being one."` },
      },
    },
    cable: { stamp: 'A TELEGRAM', art: 'paper', mood: 'dark', size: 0.5, title: 'They sent it to you', words: `{boy} had put you down as the one to be told. The convoy was four days out, and it was at night. The Navy regrets it. Somebody has added by hand that the cook went back down for a man, and got him to the ladder.\n\nIt was a ladder that they'd found the watchman by. You don't know if anybody else would think of that.`, answers: { ok: { say: `Take it to {boy.his} people yourself.`, does: [new Written('{boy} was lost with the convoys, going back down for somebody.'), new Block(5)], ends: `You told them about the ladder, and what {boy.he} did. You told them that it was cigarettes that {boy.he}'d gone to sea for, and that part was nearly true.` } } },
    pier: {
      stamp: 'PIER NINE', art: 'piers', mood: 'plain', size: 0.3,
      title: 'Nobody smokes on Pier Nine', words: `They've pulled the Cray off the bottom, and there's a new ship where she was. The men who load it have a rule now, and nobody wrote it. You'd see forty of them walk off that pier for a cigarette, in the rain, and walk back.\n\nThere's a jam jar with flowers in it by the ladder. Nobody has seen who changes the water.`,
      answers: { ok: { say: `Leave it alone.`, does: [new Block(3)], ends: `You had your people paint the ladder. They painted round the jar.` }, widow: { say: `Send something to the watchman's house.`, cost: 'small', hint: `With no name on it.`, does: [new Name('generosity', 4), (s) => kinFeel(s.w, s.p('watch'), s.you, 'debt', 'v2_water_jar', 10)], ends: `It came back the first month, with "too much" written on it. You sent half. She kept that.` } },
    },
    nobody: { stamp: 'PIER NINE', art: 'fire', title: 'A ship burned', mood: 'plain', size: 0.3, words: `The Elisabeth Cray burned to the waterline at Pier Nine with the watchman still aboard. The papers say that it was a spy. Nobody on the piers says anything, and they aren't saying it in rather a careful way.`, answers: { ok: { say: `Ask who's missing eyebrows.`, does: [new Learns('you', 'cunning', 1)], ends: `Nobody was. Somebody had left town on the Friday, though, and hadn't said goodbye to his mother.` } } },
  },
  after: (s) => TOLD.find(([when]) => s.holds(when))?.[1],
});

