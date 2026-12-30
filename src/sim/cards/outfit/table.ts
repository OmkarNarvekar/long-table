// The rest of the outfit's business: the men who want things changed, the sit-down, the Commission, the campaigns, and the news.
import { yearOf } from '../../calendar';
import * as commission from '../../commission';
import * as family from '../../family';
import * as ops from '../../ops';
import * as seats from '../../seats';
import { dollars, Later, NotePart, sayPerson } from '../../directors/parts';
import { him, nm, numberWord } from '../../text';
import type { Hold, SeatKind } from '../../types';
import { age, has, kinLabel, P, remember } from '../../world';
import { addWords } from '../say';
import { SceneCard } from '../scene';
import type { Stage, When } from '../stage';
import type { Answer } from '../card';
import { Desk, held, inPerson, inWords, letter, men, usual, Whoever, years } from './kit';

const outfit = (s: Stage) => (s.you.outfitId === null ? undefined : s.w.outfits[s.you.outfitId]);
/** Four boys on a step have no table, and a box for a drawer. */
const step: When = (s) => !!outfit(s)?.small, table: When = (s) => !outfit(s)?.small;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

// ---------------------------------------------------------------- the factions

const faction = (s: Stage) => s.w.factions.find((y) => y.id === s.n('faction'));
const live: When = (s) => !!faction(s) && !faction(s)!.ended;
const leader = new Whoever(({ w }, x) => w.factions.find((y) => y.id === Number(x.faction))?.leader);
/** How many came with him, and whether that's enough of them for the line. */
const behind = (s: Stage) => (faction(s)?.members.length ?? 1) - 1;
const crowd = (n: number): When => (s) => behind(s) >= n;
const asking = (...what: string[]): When => (s) => what.includes(faction(s)?.demand ?? '');
const crew: When = (s) => ['capo', 'underboss'].includes(s.p('leader')?.rank ?? '');

addWords({
  ofwant: (s) => { const f = faction(s); return f ? family.demandText(f, s.w) : 'change'; },
  ofcount: (s) => inWords(behind(s) + 1),
  ofnum: (s) => inWords(behind(s)),
  ofbehind: (s) => { const n = behind(s), l = s.p('leader')!; return n < 1 ? 'alone' : `with ${n === 1 ? 'one man' : `${numberWord(n)} men`} behind ${him(l)}`; },
  ofhats: (s) => { const n = behind(s), l = s.p('leader')!; return n < 1 ? '' : n === 1 ? ` The man behind ${him(l)} keeps his on.` : ` The men behind ${him(l)} keep theirs on.`; },
  ofothers: (s) => (behind(s) === 1 ? 'one of the others has' : `${inWords(behind(s))} of the others have`),
  /** What the one with the demand is to the player: son, nephew. */
  ofkin: (s) => kinLabel(s.w, s.you, s.p('leader')!) ?? 'friend',
});

const BLOWN = `It has already blown over.`;
const invite = letter('faction_invite', 'A QUIET WORD', 'alley', {
  domain: 'factions',
  cast: { faction: new NotePart(() => -1), leader, boss: new Whoever(({ w }, x) => w.outfits[w.factions.find((y) => y.id === Number(x.faction))?.outfit ?? -1]?.boss) },
  title: [`A drink after the wake`, `A game of cards`, `The long way home`].map((t, i): [When, string] => [(s) => (s.n('faction') + i) % 3 === 0, t]),
  words: [
    [(s) => s.n('faction') % 3 === 0, `[leader? {leader.full}|A man you know] buys you a drink after the wake, then another, and talks for an hour about how the family is run, and who is eating, and who is only being fed. It comes to this: the boss ought to {ofwant}. There are {ofcount} of them already.`],
    [(s) => s.n('faction') % 3 === 2, `There's a card game at [leader? {leader.full}'s|the club], and you've been asked for the first time. Nobody looks at the cards. They think that the boss ought to {ofwant}. There are {ofcount} of them, and somebody has dealt you in.`],
    [(s) => s.n('faction') % 3 === 1, `[leader? {leader.full}|A man you know] offers you a lift, and goes home by way of the gasworks, twice. By the second time it's out: somebody has to get the boss to {ofwant}, and {ofcount} of them think so. The car stops one street short of yours, with the engine running.`],
  ],
  answers: {
    join: {
      say: `"Count me in."`, hint: `You stand with them. When they move, you move.`,
      goes: [
        {
          when: live,
          does: [(s) => { const f = faction(s)!; s.you.faction = f.id; f.members.push(s.you.id); remember(s.w, f.leader, s.you.id, { kind: 'bond', act: 'friends', w: 10 }); }],
          ends: [
            `You are one of them now. You shook on it in the cloakroom, the only room in the hall without ears.`,
            `There was no oath and nobody wrote anything down. Somebody bought you a sandwich, and that was the ceremony.`,
            ['leader', `{leader} said that {leader.he} had known you would. {leader.He} had had a bet on it with one of the others.`],
          ],
        },
        { ends: BLOWN },
      ],
    },
    decline: {
      say: `"I didn't hear any of this."`, hint: `Nothing gained. They will wonder about you.`,
      goes: [
        { when: live, ends: [`They went on to baseball, all of them at once.`, ['leader', `{leader} said that you were quite right, and that there had been nothing to hear.`], `You were home by eleven. Nobody waved.`] },
        { ends: BLOWN },
      ],
    },
    report: {
      say: `[leader? "Tell the boss what {leader} said."|"Tell the boss what he said."]`, hint: `The boss will owe you. If they find out, they will want you dead.`,
      goes: [
        {
          when: ['boss', live],
          does: [(s) => {
            const boss = s.p('boss')!;
            remember(s.w, boss.id, s.you.id, { kind: 'debt', act: 'warned', w: 22 });
            if (s.rng.chance(0.35)) remember(s.w, faction(s)!.leader, s.you.id, { kind: 'betrayal', act: 'gave_up_plot', w: 40 });
          }],
          ends: [
            `{boss} listened without interrupting and thanked you without smiling.`,
            `{boss} asked for the names, and then asked for them again in a different order.`,
            `“How many?” said {boss}. You told {boss.him}. {boss.He} went on peeling an orange until there was nothing left of it to peel.`,
          ],
        },
        { when: live, ends: `There was nobody to tell. The chair was empty that week.` },
        { ends: BLOWN },
      ],
    },
  },
  auto: 'decline',
  choice: () => 'decline',
});

const steps: When = [asking('step_aside'), (s) => s.there('leader')], stays: When = (s) => !(faction(s)?.demand === 'step_aside' && s.there('leader'));
/** The boss answers, and what came of it: the chair given up, the thing granted, a no, a crew taken away, or only his face. */
const answer = (key: string) => (s: Stage) => {
  const f = faction(s), o = f && s.w.outfits[f.outfit], had = s.holds(crew);
  if (!f || !o || f.ended || !s.p('leader')) { s.x.went = ''; return; }
  family.answerDemand(s.c, o, f, key);
  s.x.went = key === 'concede' ? (f.demand === 'step_aside' ? 'stepped' : 'given') : key === 'refuse' ? 'no' : had ? 'broken' : 'shamed';
};
const yours = inPerson('factions');
const demand = letter('faction_demand', 'A QUIET WORD', 'alley', {
  domain: 'factions',
  cast: { faction: new NotePart(() => -1), leader, went: new NotePart(() => '', true) },
  title: [
    `[leader? {leader.full} wants|They want] a word`, `Five minutes of your time`, [['leader', crowd(1)], `{leader} isn't alone`],
    [asking('books'), `What the young ones earn`], [[table, asking('step_aside')], `The chair that you sit in`], [asking('narcotics'), `What a suitcase makes`],
    [asking('no_narcotics'), `The old ones have come together`], [asking('fronts'), `An honest business`], [asking('name_heir'), `The name that you said`],
  ],
  words: held('leader',
    // there's a table, and he comes to it
    ...held(table,
      [[men('leader'), years(1920, 1966)], `{leader.full} comes to the table {ofbehind}. {leader.He} is respectful, and takes off {leader.his} hat to say it.{ofhats} {leader.He} wants you to {ofwant}. Nobody says what happens if you will not.`],
      `{leader.full} comes to the table {ofbehind}, and won't have a chair. {leader.He} wants you to {ofwant}. {leader.He} says that it was hard to say, and then says it again.`,
      [crowd(4), `{leader.full} asked for five minutes, alone. {Ofnum} men are waiting in the passage while {leader.he} has them, and it's a narrow passage. {leader.He} wants you to {ofwant}. When {leader.he} has said it there are three minutes left, and nobody uses them.`],
      [crowd(2), `It's written down. {leader.full} reads it out from the back of a betting slip, and then gives you the slip. You're to {ofwant}. There are {ofcount} names under it, all in one handwriting, and two of them are spelt wrong.`],
      [crowd(2), `The waiter says that it's been paid. {leader.full} has paid for the whole table, on your night. Over the coffee {leader.he} tells you what {ofnum} of them have been talking about. They'd like you to {ofwant}.`],
      [crowd(2), `{leader.full} practised it on the stairs, and you could hear {leader.him}. {Ofnum} men have come along to hear it done properly. You're to {ofwant}. The word please is in there four times, and it gets heavier.`],
      [[men('you'), crowd(2)], `You're at the barber's with a hot towel on when {leader.full} sits down in the next chair. {leader.He} isn't having anything done. {Ofnum} men from the club are by the window, sharing a newspaper. {leader.He} wants you to {ofwant}. “With respect,” {leader.he} says, to the towel.`],
      [asking('books'), `{leader.full} puts two piles of money on the tablecloth. The tall one went up to you last month. The other is what {leader.he} took home, and you can see the pattern through it. {leader.He} has come {ofbehind}, and wants you to {ofwant}.`],
      [[asking('books'), crowd(2)], `The far end of the table has ordered nothing but water. That's the young ones, {ofnum} of them, and {leader.full} does the talking. {leader.He} wants you to {ofwant}. They aren't ill, {leader.he} says. It's what they can afford.`],
      [asking('narcotics'), `{leader.full} does sums on the tablecloth with your pen: what one suitcase makes, and beside it what a month of everything else makes. The suitcase wins. {leader.He} has come {ofbehind}, and wants you to {ofwant}. {leader.He} keeps the pen.`],
      [[asking('narcotics'), crowd(2)], `There's a new car outside, and it isn't one of the family's. {leader.full} would like you to come to the window and look at it. It belongs to somebody of twenty-four who has never lifted anything heavier than a powder box. {Ofnum} men have looked at it already. They want you to {ofwant}.`],
      [asking('no_narcotics'), `{leader.full} won't sit, and won't eat. {leader.He} was at a funeral on Thursday, for a boy of nineteen, and two men could carry the box. {leader.He} has come {ofbehind}, all with their coats buttoned. {leader.He} wants you to {ofwant}.`],
      [[asking('no_narcotics'), crowd(2)], `{leader.full} has brought the old ones. There are {ofcount} of them with {leader.him}, and it takes a while to get everybody a chair. {leader.He} says that they've buried people for this family and been buried by it, and that it was never over a powder. They want you to {ofwant}.`],
      [asking('step_aside'), `{leader.full} asks how you're sleeping. {leader.He} has heard of a house by the sea, with a lemon tree. {leader.He} has come {ofbehind}, and nobody has ever been so interested in your health. It takes until the coffee to get there: you're to {ofwant}.`],
      [[asking('step_aside'), crowd(2)], `{leader.full} is sitting in your chair when you come in. {leader.He} says that {leader.he} didn't notice. {Ofnum} men did, and nobody has coughed. {leader.He} gets up, and dusts it, and wants you to {ofwant}.`],
      [asking('fronts'), `{leader.full} has brought a brochure. It's from a firm that hires out clean tablecloths, and there's a picture of a napkin on the front. {leader.He} has come {ofbehind}, and wants you to {ofwant}. Everybody looks at the napkin.`],
      [[asking('fronts'), crowd(2)], `{leader.full} has a cousin's tax return, and passes it round. The cousin sells lamps. He makes less than you do, and sleeps through the night. {Ofnum} men have read it to the end. They want you to {ofwant}.`],
      [[asking('name_heir'), (s) => !!kinLabel(s.w, s.you, s.p('leader')!)], `{leader.full} is your {ofkin}, and asked for an appointment. {leader.He} waited in the passage like anybody else, and knocked, and has come in {ofbehind}. {leader.He} wants you to {ofwant}.`],
    ),
    // there isn't, and he sits at the other end of the step
    ...held(step,
      `{leader.full} has gone to sit at the bottom of the step, and {ofothers} gone too. There's a gap in the middle that nobody is using. {leader.He} wants you to {ofwant}.`,
      `Nobody came on Tuesday. On Wednesday {leader.full} comes {ofbehind}, and does the talking. {leader.He} wants you to {ofwant}. {leader.He} says it mostly to the lamp-post.`,
      `Somebody has got to the box before you, and it's open on the step with everything in it. {leader.full} wanted you to see that nothing was gone. {leader.He} has come {ofbehind}, and wants you to {ofwant}.`,
    ),
  ),
  answers: {
    concede: {
      say: [[[steps, table], `"Then come round here and sit in it."`], [steps, `"Then you do it."`], [stays, `"Fine. You will have it."`]],
      hint: [[['leader', steps, table], `You give up the chair, and there is no taking it back. {leader.full} is boss from tonight. You keep a seat at the table and the title of counsellor.`], [['leader', steps], `There is no taking it back. {leader.full} is boss from tonight, and you give advice.`], [stays, `They get what they want. Some will call it wisdom, some weakness.`]],
      does: [answer('concede')],
      goes: [
        {
          when: 'went:stepped', ends: [
            ...held([table, yours],
              `You got up and held the chair for {leader.him}. {leader} sat down in it too fast, and then did not know what to do with {leader.his} hands. Somebody brought you another one from the kitchen.`,
              `You took your glasses, your cigars and the cushion. {leader} asked if {leader.he} could keep the cushion.`,
              `The first thing that {leader} did as boss was to ask you what a boss does on a Monday.`),
            `{leader} has the chair now, and has already asked somebody about the draught.`,
            `By the end of the week everybody was saying {leader}'s name in a lower voice.`,
          ],
        },
        {
          when: 'went:given', ends: [
            `They got what they asked for. Some at the table called it wisdom, and the rest were counting who had asked.`,
            `{leader} shook hands with everybody, twice round, and on the stairs somebody started to sing.`,
            `{leader} had brought a second speech, for if it went badly. {leader.He} put it back in {leader.his} coat.`,
            [asking('books'), `Less comes up the stairs on Fridays now, and more of it stays in the street. {leader} has told everybody whose idea it was.`],
            [asking('books'), `The young ones bought new shoes that week, all at the same shop. The shop has asked what happened.`],
            [[asking('narcotics'), yours], `“Quietly,” you said. {leader} said that you'd never know it was there.`],
            [asking('narcotics'), `The first suitcase came in on a Thursday. It was blue, and nobody would put it on a chair.`],
            [asking('no_narcotics'), `It went off the end of a pier on Monday night, a packet at a time. {leader} stood there and counted.`],
            [asking('no_narcotics'), `By Monday there was none of it in any place of the family's. The old ones had a drink on it, and one of them fell asleep.`],
            [asking('fronts'), `There are signs now over doors that never had one, and a man comes on Thursdays about the books. The other books.`],
            [asking('fronts'), `The family is in linen. {leader} brought a sample to the table and asked everybody to feel it.`],
            [asking('name_heir'), `It was said again at the table, in front of the same people, with {leader}'s name in it this time.`],
          ],
        },
        { ends: BLOWN },
      ],
    },
    refuse: {
      say: `"No. And you can tell your friends I said it."`, hint: `They will remember being refused. If they are strong enough, they will come back.`,
      does: [answer('refuse')],
      goes: [
        {
          when: 'went:no', ends: [
            [yours, `You heard them out and said no. They left the way they came, together.`],
            `{leader} said thank you for the time, and shut the door so carefully that everybody heard the latch.`,
            [[yours, table], `“No,” you said, and went on with your supper. {leader} stood there for a bit. Then all of them went and ate somewhere else, at one table.`],
            [crowd(2), `{leader} nodded, as if {leader.he} had put money on it. Two of the men behind {leader.him} had, and one paid the other on the stairs.`],
            [[yours, table], `You said that you would sooner sell the table. {leader} asked what you wanted for it.`],
            [step, `{leader} said all right, and went on sitting there. The others looked at the two of you, and then at the box.`],
          ],
        },
        { ends: BLOWN },
      ],
    },
    crush: {
      say: `[leader? "Break {leader.him} in front of {leader.his} friends."|"Break him in front of his friends."]`,
      hint: [[['leader', crew], `Demote the leader. The others will be afraid. {leader.He} will be something worse.`], ['leader', `Shame the leader. The others will be afraid. {leader.He} will be something worse.`], `The others will be afraid. The leader will be something worse.`],
      does: [answer('crush')],
      goes: [
        {
          when: 'went:broken', ends: [
            `{leader} was broken back to soldier in front of the men who had followed {leader.him}. Nobody followed {leader.him} home.`,
            `The crew was taken off {leader} between two courses. The men who had come in behind {leader.him} looked at the floor, the ceiling and the cheese.`,
            `{leader} handed in a ring of keys and an address book. {leader.He} asked for the address book back, for the birthdays, and was told no.`,
          ],
        },
        {
          when: 'went:shamed', ends: [
            `{leader} was made to say it again, louder, and on {leader.his} own. Nobody who had come with {leader.him} could remember having an opinion.`,
            `It took four minutes. {leader} went out last and had to find {leader.his} own coat.`,
            [crowd(2), `The ones who had come with {leader} left by twos, and every one of them stopped to shake hands. {leader} was told to sit there until they had gone.`],
          ],
        },
        { ends: BLOWN },
      ],
    },
  },
  auto: 'refuse',
  choice: (s) => {
    const f = faction(s), o = outfit(s);
    if (!f || !o) return 'refuse';
    const said = family.aiAnswer(s.w, s.you, f, family.factionStrength(s.w, o, f), s.rng.next());
    // a stand-in can give away a good deal, but not the chair
    return f.demand === 'step_aside' && said === 'concede' ? 'refuse' : said;
  },
});

// ---------------------------------------------------------------- the sit-down

const war = (s: Stage) => s.w.wars.find((y) => y.id === s.n('war'));
const going: When = (s) => !!war(s) && !war(s)!.ended;
const fallen = (s: Stage) => { const w = war(s)!; return w.losses.a + w.losses.b; };
/** They've sat down over this war before, and he got up. */
const again: When = (s) => !!war(s)?.sat, firstTime: When = (s) => !war(s)?.sat;
/** The rooms that are kept for it. Each table in one war is in another. */
const ROOMS: Record<string, string> = {
  restaurant: `a restaurant in Gull Strand with the shutters down`, parlour: `the back room of a funeral parlour on neutral ground`,
  farm: `a farmhouse upstate that belongs to nobody`, suite: `a hotel suite on Gaslight Row, booked under a dentist's name`,
};
/** Whoever does the talking for the other side. */
const talker = (s: Stage) => { const w = war(s)!, o = s.w.outfits[w.a === s.you.outfitId ? w.b : w.a]; return Object.values(s.w.people).find((p) => p.outfitId === o?.id && p.rank === 'consigliere' && p.died === undefined); };
const ANYBODY: Record<string, string> = { '': `a man you've never met`, he: 'he', He: 'He', him: 'him', his: 'his', His: 'His' };
addWords({
  oftalker: (s, form) => { const q = talker(s); return q ? sayPerson(s.c, q, form || 'full') : ANYBODY[form]; },
  ofdead: (s) => {
    const w = war(s)!, n = fallen(s), [a, b] = [s.w.outfits[w.a]?.name, s.w.outfits[w.b]?.name], whole = n === 1 ? 'one man' : `${inWords(n)} men`;
    return n < 1 ? `Nobody is dead yet between ${a} and ${b}` : (w.id + n) % 2 ? `${cap(whole)} ${n === 1 ? 'is' : 'are'} dead between ${a} and ${b}` : `${cap(a)} and ${b} have buried ${whole} between them`;
  },
  ofthen: (s) => { const n = war(s)?.sat?.dead ?? 0; return n ? inWords(n) : 'nobody'; },
  ofroom: (s) => ROOMS[String(s.x.at)] ?? ROOMS.restaurant,
});
const theirs = inPerson('war');
const sitdown = letter('sitdown', 'THE SIT-DOWN', 'table', {
  domain: 'war',
  cast: {
    war: new NotePart(() => -1), out: new NotePart(() => '', true),
    at: new NotePart(({ w }, x) => { const n = Number(x.war), all = Object.keys(ROOMS); return all[(Math.abs(n) + (w.wars.find((y) => y.id === n)?.sat?.n ?? 0)) % all.length]; }, true),
  },
  title: [`The sit-down`, `A neutral table`, `What the other side wants`, [again, `Another table`], [again, `The same two sides`]],
  words: [
    ...held([firstTime, 'at:restaurant'],
      `A neutral table: a restaurant with the shutters down, and the chairs still up on every table but two. {Ofdead}. {Oftalker} has the other side's terms in an inside pocket, and has not taken them out yet. {Oftalker.He} is eating the bread.`,
      `There's a card in the window of a restaurant in Gull Strand, closed for a bereavement. {Ofdead}, so the card is true enough. {Oftalker} speaks for the other side, and has brought the terms and a bottle. Nobody has asked for a corkscrew.`),
    ...held([firstTime, 'at:parlour'],
      `The back room of a funeral parlour, because nobody starts anything there. {Ofdead}. The undertaker has had most of the work, and brings the coffee himself. {Oftalker} has put the other side's terms on the table, under a brass handle, so that they won't blow away.`,
      `You've been shown into the room where they keep the samples. {Ofdead}, and each side has sat down as far as it can from the oak. {Oftalker} speaks for the other one. {Oftalker.He} has terms, and would like to get to them before somebody comes to look at the pine.`),
    ...held([firstTime, 'at:farm'],
      `A farmhouse upstate that belongs to nobody. It's two hours in the car, and there's a goat. {Ofdead}. {Oftalker} has come about it for the other side, with a list of four things and mud on a good pair of shoes. {Oftalker.He} says that everybody could be home by dark.`,
      `It rained all the way to the farmhouse, and both cars are in the same ditch. It took the two sides together to get the first one out, and nobody mentioned it. {Ofdead}. {Oftalker} has the terms, in ink, and is holding them over the stove to dry.`),
    ...held([firstTime, 'at:suite'],
      `A hotel suite on Gaslight Row, booked under a dentist's name. Each side has a sofa. {Ofdead}. {Oftalker} has the other side's terms on hotel paper, face down. Somebody keeps ringing up from the lobby about a tooth.`,
      `The suite on Gaslight Row has a view of the park, and everybody has been told to keep away from it. {Ofdead}. {Oftalker} speaks for the other side, from behind a bowl of fruit, and says that the terms are fair and the peaches aren't.`),
    [[again, (s) => fallen(s) > (war(s)?.sat?.dead ?? 0)], `It's {ofroom} this time. {Ofdead}, and it was {ofthen} when you sat down the last time. {Oftalker} has the same envelope as before, with something crossed out on it.`],
    [again, `You've all done this before, so nobody shakes hands at the door. It's {ofroom}. {Ofdead}. {Oftalker} says that the terms haven't changed, and that {oftalker.he} has had them typed.`],
    [again, `{Oftalker} didn't think that you'd come again, and says so. It's {ofroom}, and nobody has lit the stove. {Ofdead}. There's one page of terms on the table. The last time you got up before anybody had read it out.`],
  ],
  answers: {
    peace: {
      say: `"Hear the terms. End it."`, hint: `Venues, money or a man may change hands. The killing stops.`,
      goes: [
        {
          when: going, does: [(s) => { const w = war(s)!; w.at = ROOMS[String(s.x.at)]; s.x.out = ops.sitDown(s.c, w); }],
          ends: held('out',
            `The terms: {out}.`,
            `It took until four in the morning, and most of that was over a comma. {out}.`,
            `Somebody wrote it down on the back of a menu, and everybody read it twice: {out}. Then they burnt the menu.`,
            `There was an hour of silence, an hour of lunch and four minutes of business. {out}. The two sides shook hands, and then shook them again in case.`,
            `It was read out slowly, the way that a will is: {out}. Somebody asked if that was all of it.`),
        },
        { ends: `The war was over before anybody sat down.` },
      ],
    },
    refuse: {
      say: `"We are not finished."`, hint: `The war goes on, and nobody will put up a table for it again this season.`,
      goes: [
        {
          when: going, does: [(s) => { const w = war(s)!; w.sat = { n: (w.sat?.n ?? 0) + 1, day: s.w.day, dead: fallen(s) }; }],
          ends: [
            [theirs, `You stood up first and left your napkin on the chair. That was the answer.`],
            [theirs, `You said that you had come to listen, and you had listened. Your coat was on already.`],
            `The two sides left by different doors, eight minutes apart, and the shutters stayed down until dark.`,
            `Whoever owned the place had made a cake for afterwards. It went home in the box that it came in.`,
            `{Oftalker} folded the terms in half, and in half again, and said that they would keep.`,
          ],
        },
        { ends: `The war was over before anybody sat down.` },
      ],
    },
  },
  auto: 'peace',
  choice: (s) => {
    const w = war(s), o = outfit(s);
    if (!w || !o) return 'peace';
    const mine = w.a === o.id ? w.losses.a : w.losses.b, theirs = w.a === o.id ? w.losses.b : w.losses.a;
    return mine > theirs || (s.w.day - w.started) > 365 || !has(s.you, 'vengeful') ? 'peace' : 'refuse';
  },
});

// ---------------------------------------------------------------- the Commission

const motion = (s: Stage) => JSON.parse(String(s.x.motion)) as commission.Motion;
const about = (kind: commission.Motion['kind']): When => (s) => motion(s).kind === kind;
const count = (s: Stage, key: string) => (JSON.parse(String(s.x[key])) as number[]).length;
const opening: When = (s) => !s.n('nth'), next: When = (s) => s.n('nth') > 0;
/** The player's own neck, or his own war. */
const yourNeck: When = (s) => motion(s).about === s.you.id, yourWar: When = (s) => { const w = s.w.wars.find((y) => y.id === motion(s).war); return !!w && [w.a, w.b].includes(s.you.outfitId ?? -1); };
addWords({
  ofmotion: (s) => motion(s).text,
  /** How it stands when it gets round to him. */
  oftally: (s) => {
    const a = count(s, 'ayes'), n = count(s, 'nays'), so = (k: number) => (k ? inWords(k) : 'nobody');
    return [
      `Around the table it's ${so(a)} for and ${so(n)} against so far. They are waiting for you.`,
      `It goes round by the left, and it's ${so(a)} for and ${so(n)} against when it gets to you.`,
      `${cap(so(a))} for it, ${so(n)} against, and then nobody says anything, and that means you.`,
      `Hands go up: ${so(a)} for, ${so(n)} against. Yours is still on the table.`,
    ][(yearOf(s.w.day) + s.n('nth')) % 4];
  },
});
const cast = (vote: string) => (s: Stage) => {
  s.x.out = commission.castPlayerVote(s.c, String(s.x.motion), String(s.x.ayes), String(s.x.nays), vote) ?? '';
  s.x.went = s.w.commission?.votes.at(-1)?.passed ? 'carried' : 'lost';
};
const voted = (own: string): Pick<Answer, 'ends'> => ({
  ends: [
    [['went:carried', 'out'], `{out}`], [['went:carried', 'out'], `It carried. {out}`], [['went:carried', 'out'], `“Carried,” said the man with the list, and turned the page over. {out}`],
    [['went:lost', 'out'], `{out}`],
    ...held(['went:lost', '!out'],
      `It didn't carry. The man with the list put a line through it and asked who wanted lunch.`,
      `Not enough hands. Somebody said that there was always next year, and somebody else said that he had been afraid of that.`,
      `It fell. You could tell who was pleased by how carefully they folded the paper.`,
      own),
  ],
});
const vote = letter('commission_vote', 'THE COMMISSION', 'table', {
  domain: 'commission',
  cast: { motion: new NotePart(() => '{}'), ayes: new NotePart(() => '[]'), nays: new NotePart(() => '[]'), nth: new NotePart(() => 0, true), out: new NotePart(() => '', true), went: new NotePart(() => '', true) },
  title: [`The Commission`, `Your vote`, [opening, `The hotel in the mountains`], [next, `The next thing on the list`], [next, `Before anybody can eat`]],
  words: [
    ...held(opening,
      `A hotel in the mountains, the curtains drawn, the ashtrays full, and nobody has taken off his overcoat. The motion is to {ofmotion}. {Oftally}`,
      `The season is over at the hotel in the mountains, and there are leaves in the pool. They've opened one floor. The motion is to {ofmotion}. {Oftally}`,
      `There was trouble about the rooms, and two men who don't speak have had to share a landing. It's been counted as a peace. The motion is to {ofmotion}. {Oftally}`,
      `Somebody had put name cards round the table, and somebody with more sense has burnt them in an ashtray. The motion is to {ofmotion}. {Oftally}`,
      `The waiters have all been sent to the pictures, so the heads of the families are pouring their own coffee, and there isn't a dry saucer in the room. The motion is to {ofmotion}. {Oftally}`),
    ...held(next,
      `“Next,” says the man with the list. It's to {ofmotion}. {Oftally}`,
      `Sandwiches go round, and nobody speaks until the door is shut again. Then it's to {ofmotion}. {Oftally}`,
      `Somebody opens a window, and somebody else shuts it. The next one is to {ofmotion}. {Oftally}`,
      `There's another before anybody can eat: to {ofmotion}. {Oftally}`),
    [about('books'), `This one comes up every year, like the bill: to {ofmotion}. Everybody at the table has a cousin with an opinion about it. {Oftally}`],
    [about('books'), `It used to take them all morning, and now it takes as long as a cigar. The motion is to {ofmotion}. {Oftally}`],
    [about('narcotics'), `Nobody reads this one aloud. It goes round the table on a folded piece of paper, and it says to {ofmotion}. Everybody who has held it looks for a napkin. {Oftally}`],
    [[about('narcotics'), years(1950)], `One of the old men takes his hearing aid out for this one. The motion is to {ofmotion}. {Oftally}`],
    [[about('sanction'), (s) => motion(s).about !== s.you.id], `The spoons stop for this one. The motion is to {ofmotion}. It's a long name, and it's read out twice. {Oftally}`],
    [[about('sanction'), yourNeck], `The spoons stop for this one, and nobody looks at you. The motion is to {ofmotion}. {Oftally}`],
    [[about('peace'), (s) => !s.holds(yourWar)], `They've been put at the two ends of the table, with the fruit in between. The motion is to {ofmotion}. {Oftally}`],
    [[about('peace'), yourWar], `They've put you at one end of the table and the other side at the other, with the fruit in between. The motion is to {ofmotion}. {Oftally}`],
    [about('seat'), `There's a chair against the wall that wasn't there last year, and nobody is looking at it. The motion is to {ofmotion}. {Oftally}`],
    [about('seat'), `Six people have worked out what a seventh would cost them, on the backs of six envelopes. The motion is to {ofmotion}. {Oftally}`],
  ],
  answers: {
    aye: { say: `"Aye."`, does: [cast('aye')], ...voted(`It didn't carry. The ones who had said yes were given their coats first.`) },
    nay: { say: `"No."`, does: [cast('nay')], ...voted(`It didn't carry. Nobody thanked you for it out loud. One of them passed you the sugar.`) },
    abstain: {
      say: `"I abstain. Write down that I abstained."`, hint: `Nobody will thank you; nobody can blame you.`, does: [cast('abstain')],
      ...voted(`It was written down that you abstained, by somebody who asked how to spell it. The motion fell.`),
    },
  },
  auto: 'abstain',
  choice: (s) => {
    const o = outfit(s);
    if (!o) return 'abstain';
    const pref = commission.prefer(s.c, motion(s), o, s.you);
    return pref > 0.8 ? 'aye' : pref < -0.8 ? 'nay' : 'abstain';
  },
});

// ---------------------------------------------------------------- the campaigns

const race = (s: Stage) => (s.w.elections ?? []).find((y) => y.id === s.n('election'));
const chair = (s: Stage) => { const e = race(s); return e && seats.seatsOf(s.w).find((y) => y.id === e.seat); };
const post = (...kinds: SeatKind[]): When => (s) => { const at = chair(s); return !!at && kinds.includes(at.kind); };
const PUBLIC = post('mayor', 'da', 'governor'), UNION = post('union');
const runner = (s: Stage, i: number) => s.w.people[race(s)!.candidates[i].id];
/** Another outfit has paid for one of them, and everybody has heard. */
const paid = (s: Stage) => race(s)?.candidates.flatMap((cd) => cd.backers.map((by) => ({ by: s.w.outfits[by], who: s.w.people[cd.id] }))).find((x) => x.by && x.by.id !== s.you.outfitId);
const WORK: Record<string, string> = { longshore: 'the piers', drivers: 'the trucks', building: 'the building sites', hotels: 'the hotel kitchens', carters: 'the rubbish carts' };
/** What whoever has the job now is to the outfit. */
const HELD: Record<Hold, readonly string[]> = {
  owned: [', and is yours', ', and has never yet said no to you'], compromised: [', and knows what you know', ', and would sooner that you went on saying nothing'],
  indebted: [', and owes you a favour', ', and has a favour of yours to pay back'], friendly: [', and has always had a good word for you', ', and asks after you'],
  crusader: [', and has been talking to the papers about you', ', and would like you on the front page'], neutral: [''],
};
const local = (s: Stage) => { const name = race(s)!.office.replace(/^President, /, ''); return name.includes('Local') ? name : `the ${name}`; };
addWords({
  ofone: (s, form) => sayPerson(s.c, runner(s, 0), form || 'full'),
  oftwo: (s, form) => sayPerson(s.c, runner(s, 1), form || 'full'),
  ofoffice: (s) => race(s)!.office.replace(/^President, /, ''),
  oflocal: (s) => local(s),
  ofwork: (s) => WORK[chair(s)?.key ?? ''] ?? 'the work',
  ofjob: (s) => { const k = chair(s)?.kind; return k === 'union' ? `president of ${local(s)}` : k === 'da' ? 'District Attorney' : k === 'governor' ? 'governor' : k === 'mayor' ? 'mayor' : seats.officeName(race(s)!.office); },
  ofcost: (s) => dollars(seats.electionCost(s.w, race(s))),
  ofpaid: (s) => { const x = paid(s)!; return `${cap(x.by.name)} put money behind ${x.who.last}`; },
  /** Who has it now and what that is to you, who is family, and who says that he'll clean the place up. */
  ofstand: (s) => {
    const e = race(s)!, seat = chair(s), { w, you } = s, now = seat && seats.holderOf(w, seat), two = e.candidates.map((cd) => w.people[cd.id]), pick = (xs: readonly string[], k = 0) => xs[(e.id + k) % xs.length];
    const hold = seat && you.outfitId !== null ? seats.holdOf(w, seat, you.outfitId) : 'neutral', kin = two.find((p) => kinLabel(w, you, p)), ours = two.find((p) => p !== kin && p.id !== now?.id && p.career?.by !== undefined && p.career.by === you.outfitId);
    const clean = e.candidates.filter((cd) => cd.reformer).map((cd) => w.people[cd.id].last);
    return [
      !now ? pick([`Nobody has the job at present.`, `The chair has been empty for some time.`]) : !two.includes(now) ? pick([`${now.last} isn't standing again.`, `${now.last} has had enough of it, and isn't standing.`, `${now.last} is giving it up.`])
        : `${pick([`${now.last} has the job now`, `${now.last} is in the chair at present`, `${now.last} has held it up to now`])}${pick(HELD[hold], 1)}.`,
      kin && `${kin.first} is your ${kinLabel(w, you, kin)}.`, ours && `${ours.last} got a start in life on the family's money.`,
      clean.length > 1 ? `Both of them say that they're reformers.` : clean.length ? pick([`${clean[0]} is running as a reformer.`, `${clean[0]} is the reformer, and has been photographed with a broom.`, `The word on ${clean[0]}'s posters is reform.`], 2) : '',
    ].filter(Boolean).join(' ');
  },
});
const DRAWER = `The money stayed in the drawer.`;
function back(s: Stage, id: number) {
  const { c, w } = s, p = s.you, e = race(s), o = outfit(s), cd = e?.candidates.find((y) => y.id === id);
  if (!e || !o || !cd) return;
  const cost = seats.electionCost(c.w, e);
  if (o.cash >= cost) o.cash -= cost; else o.clean -= cost - Math.max(0, o.cash), o.cash = Math.min(o.cash, 0);
  cd.backers.push(o.id);
  cd.share += Math.min(0.09, cost / 22000);
  const q = w.people[id];
  if (q) { remember(w, q.id, p.id, { kind: 'debt', act: 'paid_for_campaign', w: 18 }); s.x.horse = q.id; }
}
const counter = inPerson('seats');
/** By the surname, unless there are two of it on the ballot. */
const called = (s: Stage, all: readonly { id: number }[], id: number) => { const p = s.w.people[id]; return all.some((x) => x.id !== id && s.w.people[x.id].last === p.last) ? `${p.first} ${p.last}` : p.last; };
/** One answer for each name on the ballot, so the answers are worked out. How they end is the same for all of them. */
class Campaign extends Desk {
  answers(s: Stage): Record<string, Answer> {
    const { back: backed, ...rest } = super.answers(s), e = race(s), from = s.holds(step) ? 'the box' : 'the family';
    const backs = (e?.candidates ?? []).map((cd): [string, Answer] => [`back_${cd.id}`, {
      ...backed, if: undefined, say: `"Put our money behind ${called(s, e!.candidates, cd.id)}."`, hint: `{ofcost} from ${from}. Ward bosses, unions and papers you hold will push the same way.`, does: [(t) => back(t, cd.id)],
    }]);
    return { ...Object.fromEntries(backs), ...rest };
  }
  options(c: Parameters<Desk['options']>[0], x: Parameters<Desk['options']>[1]) {
    const s = this.stage(c, x), e = race(s), o = outfit(s), cost = seats.electionCost(s.w, e);
    return super.options(c, x).map((q) => (q.key.startsWith('back_') && o && o.cash + o.clean < cost ? { ...q, req: dollars(cost) } : q));
  }
}
const election = new Campaign('election', usual('ELECTION NIGHT', 'paper', {
  waits: 4, domain: 'seats', gone: DRAWER,
  settled: (s) => { const e = race(s), won = e && P(s.w, e.winner); return e?.winner === -1 ? undefined : { said: won ? `They've counted already. ${nm(won)} won it.` : DRAWER }; },
  cast: { election: new NotePart(() => -1), horse: new Later() },
  title: [
    [(s) => !race(s), `Election season`],
    ...held((s) => !!race(s), `Election season: {ofoffice}`, `{Ofone.last} or {oftwo.last}`, [UNION, `Who gets {oflocal}`], [UNION, `The biscuit tin`], [PUBLIC, `Who is to be {ofjob}`], [PUBLIC, `A matter of posters`]),
  ],
  words: [
    ...held([table, UNION],
      `Nobody will take a bet on {oflocal}. It's {ofone} or {oftwo} for president. {ofstand} Every bookmaker in the city would like to hear first what you're going to do.`,
      `The ballot box at {oflocal} is a biscuit tin with a slot cut in the lid. It's {ofone} against {oftwo} this time. {ofstand} The tin sleeps at the treasurer's house. The treasurer has a daughter getting married, and has been telling everybody what it costs.`,
      `One whistle from the president of {oflocal}, and {ofwork} stop. {ofone} and {oftwo} would both like to hold the whistle. {ofstand} About one member in ten votes, and most of those will do it for a hot dinner.`,
      `There was a debate at the hall on Thursday. {ofone} spoke for an hour, {oftwo} spoke for five minutes, and somebody threw a chair at both of them. It's for president of {oflocal}. {ofstand} The people who throw the chairs are for hire, and have sent round their prices.`,
      `Whoever is president of {oflocal} gets the dues, the keys to the hall and a brass bell. {ofone} wants the bell, and so does {oftwo}. {ofstand} The man who counts the votes has stopped by to ask how you are. He has never asked before.`,
      `A man from the hall eats a whole plate of eggs before he gets to it. They're voting for a president at {oflocal}, {ofone} or {oftwo}. {ofstand} The members want to do the right thing, he says. They'd like to be told what it is, and driven there.`,
      `Every wall near the hall has {ofone} on it in chalk, and under that, in other chalk, what {ofone.he} is. {oftwo}'s side has the better spellers. {ofstand} It's for president of {oflocal}, and it rained last night, so somebody will have to pay for paint.`,
      [years(1920, 1986), `Two leaflets were in the lunch pails this morning at {oflocal}. One says that {ofone} sold the members. The other says that {oftwo} did. They came off the same press. {ofstand} The printer has asked who would like to pay for the third.`]),
    ...held([table, PUBLIC],
      [years(1930), `The race for {ofjob} is between {ofone} and {oftwo}. {ofstand} Sound trucks cost money. So do ward captains and poll watchers, and so do the men who remind the right people to vote, with a hand on the shoulder.`],
      `The man from the district club has {ofone} on his left lapel and {oftwo} in his pocket, and wears whichever the room likes. It's for {ofjob}. {ofstand} He hasn't come about money, he says. He says it twice, and looks at the drawer.`),
    ...held([table, post('mayor')],
      `Somebody has drawn a moustache on {ofone}, on every wall from here to City Hall. {oftwo}'s people say that it was children. It was children, paid by the wall. {ofstand} There are two months to go before the vote for mayor, and both sides are out of paste.`,
      `A plate at {ofone}'s dinner is fifty dollars, and a plate at {oftwo}'s is fifty dollars, and it's the same chicken. One of them is going to be mayor. {ofstand} You've been sent a ticket for each.`,
      `{ofone} has kissed forty babies this week, and {oftwo} forty-one. It's for mayor. {ofstand} The ward bosses aren't counting babies. Each of them has a price this month, and is hurt until you ask what it is.`),
    ...held([table, post('da')],
      `There's a drawer at the courthouse for the files that nobody has got round to, and whoever is District Attorney has the key. It's {ofone} or {oftwo} this time. {ofstand} It's a deep drawer. Both sides have let it be known that there's room.`,
      `{ofone} stood on the courthouse steps and said the word crime fourteen times in nine minutes. {oftwo} did it in eight. One of them is going to be District Attorney. {ofstand} Somebody from each side would like to talk to you about the cost of bunting.`,
      `Two people want to be District Attorney, and each of them has promised the voters a big name in the dock by Easter. {ofone} hasn't said whose. {oftwo} has been asked, and coughed. {ofstand} A promise is free. The posters are extra.`),
    ...held([table, post('governor')],
      [years(1920, 1966), `They came through on the same train, {ofone} on the front platform and {oftwo} on the back, and both of them waved at the same cow. One of them will be governor. {ofstand} Upstate they want roads. Down here it only takes money.`],
      [years(1925), `The upstate papers have {ofone} holding a prize pig, and {oftwo} falling off a tractor. The pig looks the most comfortable. It's for governor. {ofstand} They'll need somebody to pay for the city, where there aren't any pigs.`],
      `A governor can open any cell in the state with a fountain pen. {ofone} wants the pen, and so does {oftwo}. {ofstand} There's an old man at the club with a brother in Coldwater, and he has asked you to think about it carefully.`),
    ...held(step,
      `The ward club pays by the wall to have {ofone} pasted up, and a little more to have {oftwo} pasted on top. It's for {ofjob}. {ofstand} Nobody has asked what the box thinks. They've never heard of the box.`,
      `There's a hall and a band, and free sausages for anybody who'll shout for {ofone}. Across the road {oftwo} has the better band. You can hear both from the step. It's for {ofjob}. {ofstand} It takes {ofcost} to be more than somebody shouting.`,
      `A man gave everybody on the step a button with {ofone}'s face on it. Then another man came round with {oftwo}'s. A dog is wearing both. It's for {ofjob}. {ofstand}`,
      [(s) => age(s.w, s.you) < (yearOf(s.w.day) < 1971 ? 21 : 18), `You're {you.age}, so nobody wants your vote for {ofjob}. You can hold a ladder. Somebody has been round from {ofone}, and somebody from {oftwo}, and they both looked at the ladder first. {ofstand}`],
      `They've chalked {ofone} on your side of the street and {oftwo} on the other. It's for {ofjob}, and you can't play ball against either wall until it's over. {ofstand}`),
  ],
  answers: {
    back: {
      say: `"Put our money behind one of them."`, if: () => false,
      goes: [
        {
          when: 'horse', ends: [
            [[PUBLIC, table], `The money went out in envelopes to the district clubs, and by Friday every precinct captain had a new hat. {horse.full} knows where it came from.`],
            `{horse.last} sent a note to say thank you. There was no name at the top of it, and none at the bottom.`,
            `By the weekend the printer had been paid, and the hall had been paid, and the other side's printer had been paid to be slow. {horse.last} has been told what it came to.`,
            [counter, `A man from the campaign took it away in a shoebox, and wrote you a receipt for flowers. {horse.last} will know whose flowers.`],
            [counter, `{horse.full} shook your hand in a corridor where there was no photographer. {horse.He} had looked.`],
            [UNION, `There was a dinner at the hall on Saturday with two kinds of meat, and nobody had to pay to get in. {horse.last} carved.`],
            [UNION, `Everybody who votes before ten gets a ham. {horse.last} says that the hams were {horse.his} own idea.`],
            [PUBLIC, `Forty people have been hired to be pleased to see {horse.last}, wherever {horse.he} goes. {horse.He} has started to know some of them by name.`],
          ],
        },
        { ends: DRAWER },
      ],
    },
    none: {
      say: [[table, `"We stay out of it."`], [step, `"Let them get on with it."`]], hint: `Whoever wins will not owe you anything.`,
      ends: [
        ...held(table,
          DRAWER, `Both of them sent somebody round to ask why. Both got a cup of coffee.`, `The posters went up all the same. Somebody else had paid for the paste.`,
          `{Ofone.last} was told that the family never takes sides. So was {oftwo.last}, in the same words.`,
          [counter, `“Quite right,” said the man with the list, and wrote something down next to your name.`],
          [[counter, PUBLIC, (s) => age(s.w, s.you) >= 21], `You thought that you might vote, like anybody else, and then it rained.`],
          [(s) => !!paid(s), `{Ofpaid}, and the barber knew about it before the week was out.`]),
        ...held(step,
          `You did a night's work for each side, and spent both on pie.`, `The box stayed shut. It's a small box, and nobody had asked.`, `They'll elect somebody. The step will still want sweeping.`,
          `One of the boys shouted for both of them, in two halls, and came back with sausages in his pockets.`),
      ],
    },
  },
  auto: 'none',
  choice: (s) => {
    const o = outfit(s), e = race(s);
    if (!e || !o) return 'none';
    const pick = seats.preferredCandidateFor(s.w, e, o);
    return pick === undefined ? 'none' : `back_${pick}`;
  },
}));

// ---------------------------------------------------------------- the news

/** A letter that other code fills with its own words. */
const carries = () => ({ title: new NotePart(() => 'Word from the club'), text: new NotePart(() => 'Something has happened.') });
/** It says when it happened itself, if it wants to. */
class Bare extends SceneCard { protected date() { return ''; } }
const read = { ok: { say: `Continue` } };
const notice = new Bare('notice', usual('NOTICE', 'paper', { waits: 14, domain: 'notices', cast: carries(), title: `{title}`, words: `{text}`, answers: read }));
const opResult = letter('op_result', 'THE STREET', 'paper', { waits: 14, domain: 'notices', cast: carries(), title: `{title}`, words: `{text}`, answers: read });

export const TABLE_CARDS = [invite, demand, sitdown, vote, election, notice, opResult];
