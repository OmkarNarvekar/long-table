// The nights out: a drink with the other side, a daughter's wedding, and a wake.
import { Close, RING } from '../../directors/close';
import { Later, NotePart } from '../../directors/parts';
import { crew, inLife, isAlive, pickFrom } from '../../scenekit';
import { P, remember } from '../../world';
import { MateOf } from '../family/kin';
import { EVENT, Kindness, Offer } from '../formula';
import { Mates, Over, Rival } from '../people';
import { Bond, Esteem, Name, Owes, Shame, Slight, Standing } from '../results';
import { costs, scenes } from '../scene';
import type { Stage } from '../stage';
import { Departed } from './kit';

const scene = scenes({ stamp: 'THE TABLE', art: 'table' });

// ---------------------------------------------------------------- a drink from the other side

const rivalDrink = scene('rival_drink', {
  mood: 'tense', size: 0.65,
  formula: new Offer('rival'),
  needs: ['a boss over him'],
  stamp: 'A QUIET WORD', art: 'bar', every: 48, weight: (s) => (inLife(s.you) ? 1.4 : 0),
  cast: { rival: new Rival({ also: (q) => q.rank === 'soldier' || q.rank === 'capo' }), boss: new Over('boss'), cost: costs(2000) },
  title: 'A drink with {rival.name}',
  words: `{rival.name} of {rival.outfit} sat down at your table at a bar that belongs to nobody, bought a round, and talked about the fights for ten minutes like you were cousins. Then, to {rival.his} glass: {rival.his} people have been watching you. They think you're not appreciated where you are. A {you.man} like you, with them, would be a capo in a year. There'd be {cost} on the table the day you walked in. {rival.He}'s not asking for an answer tonight. {rival.He} finishes {rival.his} drink and tips the barman too much.`,
  answers: {
    listen: {
      is: 'take', say: `"Go on. I'm listening."`, hint: 'Nothing is agreed. But you heard {rival.him} out, and that will be known to somebody.',
      does: [new Bond('rival', 'did_business', 6)],
      goes: [
        { odds: 0.3, does: [new Slight('boss', 'seen_with_rivals', 10)], ends: `You listened, and said nothing, and paid for the next round. A week later your boss asked you, very casual, at the club, with a toothpick, whether you'd been drinking anywhere interesting lately. Somebody saw. Somebody always saw.` },
        { ends: `You listened. {rival.He} laid it out: the money, the rank, the borough. You said you'd think about it, and you're thinking about it, which is exactly what {rival.he} wanted.` },
      ],
    },
    report: {
      is: 'refuse', say: `"I'm going to tell {boss} about this conversation. All of it."`, hint: 'Loyal. {boss.He} may wonder why they thought to ask you.',
      does: [new Standing(3), new Esteem('boss', 'warned_boss', 10)],
      ends: `{boss} listened, and thanked you, and asked who else was at the bar, and what they were drinking. A month later {rival.name}'s people lost a card game they'd been running for years. Nobody told you how. You didn't ask.`,
    },
    drink: {
      is: 'refuse', say: '(Throw the drink in {rival.his} face.)', hint: 'Everybody in the bar will see it. So will {rival.his} people.',
      does: [(s) => remember(s.w, s.n('rival'), s.you.id, { kind: 'humiliation', act: 'slapped_public', w: 16, witnesses: 9 }), new Name('menace', 2), new Standing(2)],
      ends: `The whole bar went quiet. A man at the end dropped a glass. {rival} wiped {rival.his} face with {rival.his} handkerchief, folded it, and put it back in {rival.his} pocket, and said, pleasant as a priest, "That was a mistake," and left. Your boss heard about it before you got back to the club, and laughed so hard {boss.he} had to sit down.`,
    },
    laugh: {
      is: 'refuse', say: `"Thanks for the drink. My mother raised me to say thanks."`, hint: 'Polite. Nothing said.',
      ends: `{rival} nodded and said the offer would stand. Offers like that don't stand. You both knew it. You finished your drink and {rival.he} finished {rival.his}, and the piano man played something from the old days, badly.`,
    },
  },
});

// ---------------------------------------------------------------- the wedding table

const weddingTable = scene('wedding_table', {
  mood: 'light', size: 0.2,
  formula: EVENT,
  stamp: 'A WEDDING', art: 'table', every: 36, weight: (s) => (inLife(s.you) ? 1.5 : 0),
  cast: {
    man: new Mates({ also: (q, { w }) => q.rank !== 'associate' && q.standing >= w.people[w.player.charId].standing }),
    girl: new Close([RING.children], { to: 'man', sex: 'f', age: [18, 40], never: [], also: (q, { w }) => !isAlive(P(w, q.spouse)) && q.id !== w.player.charId }),
    n: new NotePart(({ rng }) => rng.int(17, 24)),
    /** Who is at the table with him: his wife or her husband, or a sister. */
    date: new Close([RING.mate, RING.siblings], { optional: true, never: [], also: (q, { w }) => q.sex === 'f' || q.id === w.people[w.player.charId].spouse }),
  },
  title: `At {man.name}'s daughter's wedding`,
  words: `{man.name}'s daughter {girl} was married this afternoon, and the reception is in a hall with chandeliers and two bands that hate each other. [date?You and your {date.kin} {date} have|You have] been put at table {n}, beside the kitchen door, with a dentist and a cousin from Baltimore. Every man from the outfit can see where you're sitting. They're looking now. Somebody has pointed.`,
  answers: {
    grace: {
      say: '"Beautiful table. You can see the band from here, you can hear the plates."', hint: 'Grace. Nobody will mention it, but they will notice that you did not.',
      does: [new Name('honour', 2), new Esteem('man', 'humble', 6)],
      ends: `You danced with the dentist's wife, and with the bride, and with the cousin from Baltimore, who turned out to know everything about horses and nothing else. At the end of the night {man} came over to your table {man.self} and said there'd been a mix-up with the cards. There hadn't. It was a lovely table. Every man there knows what it cost {man.him}.`,
    },
    leave: {
      say: '(Kiss the bride, leave the envelope, and go home early.)', hint: 'A message, delivered politely.',
      does: [new Slight('man', 'left_early', 8)],
      ends: `You kissed the bride, left the envelope, shook {man}'s hand, and were in the car before the cake. It was noticed. The next wedding in the outfit, your card will be at a better table, and whoever seated you here will be sitting at table {n}, by the kitchen.`,
    },
    word: {
      say: `"I'm going to have a word with {man}."`, hint: `At {man.his} daughter's wedding. {man.He} will apologise. {man.He} will not forget.`,
      does: [new Shame('man', 'made_demands', 12), new Standing(1), new Name('menace', 1)],
      ends: `You took {man} aside by the coat check and said four sentences, quiet, with a hand on {man.his} lapel. By the soup a waiter had moved your place cards to table three, beside the priest. {man} smiled at you all night. {man.He}'ll smile at you for years. It's a very good smile. It never reaches {man.his} ears.`,
    },
  },
});

// ---------------------------------------------------------------- the wake

/** The one over the others who has a story to tell, if there is one. */
const talker = (s: Stage) => {
  if (s.x.cap === undefined) { const q = pickFrom(s.c, crew(s.w, s.you, (p) => ['capo', 'underboss', 'consigliere'].includes(p.rank))); if (q) s.x.cap = q.id; }
  return s.x.cap !== undefined;
};

const wake = scene('wake', {
  mood: 'dark', size: 0.6,
  formula: new Kindness('widow'),
  stamp: 'THE WAKE', art: 'church', every: 24, weight: (s) => (inLife(s.you) ? 1.6 : 0),
  cast: {
    dead: new Departed(),
    widow: new MateOf('dead'),
    relict: new NotePart(({ w }, x) => (w.people[Number(x.dead)].sex === 'm' ? 'widow' : 'widower')),
    killed: new NotePart(({ w }, x) => (w.people[Number(x.dead)].killer !== undefined ? 1 : 0)),
    parlour: new NotePart((_c, x) => ['the avenue', 'Mulberry', 'the Concourse', 'Ditmars Road'][Number(x.dead) % 4]),
    talk: new NotePart((_c, x) => ['Giants', 'fights', 'weather'][Number(x.dead) % 3]),
    cost: costs(500),
    cap: new Later(),
  },
  title: 'The wake for {dead.name}',
  words: `{dead.name} is laid out at the funeral parlour on {parlour}[killed:1?, with the lid closed, which tells everybody how {dead.he} died|, in {dead.his} good suit, looking better than {dead.he} ever did alive]. The place smells of lilies and cigars. The men of {outfit} are standing in the back in twos and threes, talking about the {talk}, and somebody's already told the one about the priest. [widow?{widow}, {dead.his} {relict}, is in the front row in black, and keeps turning round to see who came, and who didn't, and writing it down in {widow.his} head.|There is nobody in the front row except a cousin from New Jersey, who keeps asking where the coffee is.]`,
  answers: {
    widow: {
      is: 'give', if: 'widow', say: `"{widow} won't want for anything. I'll see to it myself."`, hint: '{cost}, and a promise. Promises at wakes are kept or remembered.', cost: 'cost',
      does: [new Owes('widow', 'paid_widow', 20), new Name('generosity', 3), new Standing(2)],
      ends: `{widow} held both your hands and didn't say anything, and then said something in the old language that you won't repeat. Every month an envelope goes to {widow.his} apartment, third floor, with a pastry. The men know. That's the sort of thing that gets known.`,
    },
    envelope: {
      is: 'pass', say: '"An envelope, and a few words in the front row. Sorry for your loss."', hint: 'What is done. Correct.',
      ends: `You put an envelope in [widow?{widow}'s|the cousin's] hand and said {dead} was a good {dead.man}, which was mostly true, and knelt at the coffin for the right amount of time, no more, and went to stand with the men and eat a cookie.`,
    },
    listen: {
      is: 'pass', say: '(Stand in the back with the men and listen.)', hint: 'Wakes are where the outfit says what it thinks, when it has had a drink.',
      goes: [
        { when: talker, odds: 0.6, does: [(s) => { const q = s.p('cap')!; remember(s.w, s.you.id, q.id, { kind: 'slight', act: 'suspect', w: 4 }); }], ends: `By the second bottle the men in the back were talking more than they should. {cap.name}, you learned, was the last {cap.man} to see {dead} alive, and {cap.he}'s been telling it different ways to different people. You haven't said anything to anyone. You're counting the ways.` },
        { ends: `The men in the back talked about the {game} game, and the fights, and whether the new kid was any good, and once, for about a minute, about {dead}, before somebody changed the subject to the Giants. That's about as much as a wake ever says.` },
      ],
    },
  },
});
export const OCCASION_CARDS = [rivalDrink, weddingTable, wake];
