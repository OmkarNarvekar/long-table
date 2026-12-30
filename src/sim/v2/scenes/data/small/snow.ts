// Two days of snow. He's shut in a rival's bar with six of his people, one stove and a ham. The two nights are a vigil (vigils/data/snow.ts).
// This is how he came to be in there, which is a bet if it isn't winter yet, and what comes to his door when it has melted, by how it went.
import { Bond, Dread, Esteem, Gain, Health, Heat, Learns, Marker, Name, Owes, Shame, Slight, Wound } from '../../../../cards/results';
import '../../../../cards/family/card';
import type { Stage } from '../../../../cards/stage';
import { dateOf, dayOf } from '../../../../calendar';
import { atOdds, Close, RING } from '../../../../directors/close';
import { Later, NotePart, SumPart } from '../../../../directors/parts';
import { wedding } from '../../../../life';
import { leaveLife } from '../../../../scenekit';
import { era, me } from '../../../kit';
import { Opens } from '../../../vigils/kit';
import { SNOWED as NIGHT } from '../../../vigils/data/snow';
import { by, single, sum } from '../../cast';
import { Deed, Marks, runOf, Story, Then } from '../../kit';
import { Talk } from '../../results';

const { bar, them, club, round } = NIGHT.def.cast!;
/** A day in the month that he picked, and never one that has gone by. */
const Snows = (bet: string, months: readonly number[]) => (s: Stage) => {
  const r = runOf(s.w, s.x.run), m = s.rng.pick([...months]), y = dateOf(s.w.day).y, d = (q: number) => dayOf(q, m, m ? 3 + s.rng.int(0, 18) : 8 + s.rng.int(0, 20)), next = d(y); if (!r) return;
  r.cast.bet = bet; r.next = 'snowed'; r.day = next > s.w.day + 3 ? next : d(y + 1);
};
const deepWinter = (s: Stage) => { const { m, d } = dateOf(s.w.day); return (m === 0 && d > 4) || (m === 1 && d < 25); };
/** It's still theirs, and there are still enough of them to be shut in with. */
const stands = (s: Stage) => bar.fits(s.c, {}).some(([id]) => id === s.x.bar);
const Sunday = (s: Stage) => { const r = runOf(s.w, s.x.run); if (!r) return; r.next = 'dinner'; r.day = s.w.day + 2; while (dateOf(r.day).wd !== 0) r.day++; };
const wed = (s: Stage) => { const a = s.p('young'), b = s.p('sis'); if (single(s.w, a) && single(s.w, b)) wedding(s.c, a.sex === 'm' ? a : b, a.sex === 'm' ? b : a); };
const more = (n: number) => (s: Stage) => { const o = s.w.outfits[s.n('them')], m = me(s.w).outfitId; if (o && m !== null) (o.grudges ??= {})[m] = Math.max(0, (o.grudges[m] ?? 0) + n); };

export const SNOW = new Story('v2_s_snow', {
  name: 'Two days of snow', about: 'You\'re shut in a rival\'s bar with six of his people, one stove and a ham.', small: true,
  years: [1920, 1966], rests: 50, first: 'start', cast: { bar, them },
  later: {
    cap: new Later(), host: new Later(), fall: new Later(), foe: new Later(), young: new Later(), snore: new Later(), sis: new Later(),
    friend: new Close([RING.friends, RING.men, RING.siblings, RING.cousins, RING.mates], { optional: true, age: [18, 70], never: [atOdds] }),
    club, round, won: new SumPart(({ w }) => era(w, 60)), bill: sum(40), near: new NotePart(({ w }) => (dateOf(w.day).m >= 10 ? 'yes' : 'no')),
  },
  doors: {
    start: (s) => (deepWinter(s) ? 'snowed' : 'book'),
    snowed: (s) => (stands(s) ? 'snowed' : ''),
    after: (s) => ({ truce: 'word', key: 'fridays', friend: 'glove', took: 'step', match: 'dinner', dug: 'bill', fetched: 'bill', eye: 'bill', heap: 'bill' } as Record<string, string>)[String(s.x.snow)] ?? '',
  },
  deeds: { wed, elope: (s) => { if (s.rng.chance(0.6)) wed(s); } },
  chapters: {
    book: {
      stamp: 'A SLIP OF PAPER', art: 'paper', mood: 'light', size: 0.3, title: 'A book on the weather',
      words: [
        `They've opened a book at {bar} on what month the snow will stop the trams. It's {them}'s place, and there isn't a person in it who'd pass you the salt, but they'll take anybody's money on anything. [near:yes? It won't be long, one way or the other.|It's a long way off, and that's how they get people to put money on it.] The slip has come round by a boy, with a space for your name, and somebody has spelt it out for you underneath, in case.`,
        `A boy has brought you a slip of paper from {bar}, on {bar.street}. That's one of {them}'s, and you don't drink there, and it's well known why. But they're taking bets on when the snow will stop the trams, and they've sent it to everybody that they don't like, so as not to lose money to a friend.`],
      answers: {
        jan: { say: `January.`, cost: 'round', booked: 'the weather', hint: `Ten to one. You'd have to go in there to collect.`, does: [Snows('jan', [0])], ends: `The boy writes it down with his tongue out. He says that he's got February himself, but it's only a nickel.` },
        feb: { say: `February.`, cost: 'round', booked: 'the weather', hint: `Ten to one. You'd have to go in there to collect.`, does: [Snows('feb', [1])], ends: `"That's what the priest has got," says the boy. He isn't supposed to tell you.` },
        none: { say: `"It won't stop them at all."`, cost: 'round', booked: 'the weather', hint: `Four to one. It'd be a pleasure to be right in front of those people.`, does: [Snows('none', [0, 1])], ends: `He turns the slip over, to see if there's a place for that, and writes it on the back.` },
        no: { say: `Give the boy a nickel, and send him home.`, hint: `You don't bet with people whom you wouldn't eat with.`, does: [new Learns('you', 'discretion', 0.2)], ends: `He puts the nickel on February.` },
      },
    },
    snowed: {
      stamp: 'THE STREET', art: 'street', mood: 'tense', size: 0.4, title: 'It isn\'t stopping',
      words: [
        [(s) => s.x.bet === 'none', `It began last night. By noon the trams had stopped where they were, with their lights on, and you'd lost your bet. It's coming down now like somebody emptying a mattress. You can't see your own hand, or whose door that is, and it's the only one in the street with a lamp over it.`],
        [(s) => s.x.bet !== undefined, `It began last night. By noon the trams had stopped where they were, with their lights on, and it's the right month, and you've won. It's ten to one. {bar} is at the end of this street, and there's a lamp over the door, and you'd very much like to see their faces.`],
        `It began last night, and by noon the trams had stopped where they were, with their lights on. You've been walking for an hour, and you've come as far as you'd go in five minutes. You can't feel your feet. There's one lamp in the whole of this street, over a door, and somebody has opened it to look out.`,
        `The trams have stopped, and the cabs, and then the people. It's been coming down since last night. There's a horse going by on its own, with nobody holding it, and it seems to know where it's going, and you don't. There's a door on your left with a light in it, and a smell of coal.`.replace('it seems to know where it\'s going, and you don\'t', 'it knows where it\'s going')],
      answers: {
        go: { say: [[(s) => s.x.bet === 'jan' || s.x.bet === 'feb', `Go in and get it.`], `Go in, for five minutes.`], hint: `Only until it eases off.`, does: [(s) => { if (s.x.bet === 'jan' || s.x.bet === 'feb') { s.x.paid = 'yes'; new Gain('won').run(s); } }, new Opens(NIGHT), new Then('after', [9, 18])] },
        walk: { say: `Keep walking.`, hint: `It's not so far, in the summer.`, does: [new Health('you', -5), new Name('menace', 1)], ends: `It takes you until ten at night, and it takes two weeks to be able to feel one of your toes. On the third day you hear that there were six of {them}'s shut in at {bar}, with a ham, and that two of them still aren't speaking.` },
      },
    },
    word: {
      stamp: 'YOUR DOOR', art: 'door', mood: 'tense', size: 0.5, title: 'Somebody didn\'t look at the sky', with: ['cap', 'foe'], meets: ['friend'],
      words: `It hasn't snowed since. {cap.name} is at your door, by {cap.self}, and wipes {cap.his} feet for a long time. It's about {foe}. [friend? {foe.He} has thrown {friend.name} into the harbour. There'd been a remark. {friend}'s all right, and has a cold, and is going round telling people that there's a truce on.|{foe.He} has put a brick through your front window. There'd been a remark. The brick had "No offence" on it.] {cap.He} gave you {cap.his} word, {cap.he} says, up to the door handle. So {cap.he}'d like to know what you want done.`,
      answers: {
        sorry: { say: `"Have {foe} come round and say it."`, hint: `{foe.He}'d do it, for {cap}. {foe.He}'d do it badly.`, does: [new Esteem('cap', 'v2_snow_held', 14), new Slight('foe', 'v2_snow_sent', 8), new Name('honour', 4), more(-10)], ends: `{foe.He} comes on the Saturday, in the red scarf, with a paper that somebody has written out for {foe.him}. {foe.He} gets as far as "deeply". Then {foe.he} asks if you've got any mustard, and you both have to look at the floor.` },
        nothing: { say: `"I didn't see a thing."`, hint: `It'd hold. [friend? {friend} would want to know whose side you're on.|You'd be paying for your own glass.]`, does: [new Owes('cap', 'v2_snow_blind', 22), new Slight('friend', 'v2_snow_cold', 7), more(-16)], ends: `"No," says {cap}. "It was dark." {cap.He} stays for a drink. Nobody has told you what to call somebody that you've made a peace with and don't trust, and it turns out that you call {cap.him} {cap}.` },
        over: { say: `"Then it's melted."`, hint: `You'd be the one who said it. They'd like it on your own side of the street.`, does: [new Slight('cap', 'v2_snow_melted', 12), new Name('menace', 5), new Talk(3, -3), more(22)], ends: `{cap} puts {cap.his} gloves back on. "I told them that you'd say something decent," {cap.he} says. "I had money on it."` },
      },
    },
    dinner: {
      stamp: 'SUNDAY', art: 'table', mood: 'light', size: 0.5, title: 'At the front door', with: ['young', 'sis'],
      words: `{young.name} is twenty minutes early, and has walked round the block. {young.He}'s brought flowers, and a bottle, and, because {young.he} couldn't decide, a ham. {young.He} sits where {young.he}'s put. All your relations look at {young.him}, and {young.he} says that it's thawed nicely. {sis} hasn't said a word, and has gone scarlet, and keeps passing {young.him} things that {young.he}'s already got.\n\nThen {young.he} puts {young.his} napkin down and says it. {young.He} wants to marry your {sis.kin}, {young.he} says, and {young.he} knows who {young.he} works for.`,
      answers: {
        ask: { say: `"What are you asking me for? Ask {sis}."`, hint: `There'd be somebody of {them}'s at your table every Christmas, and one of yours at theirs.`, does: [new Bond('young', 'v2_snow_yes', 26), new Bond('sis', 'v2_snow_yes', 22), new Deed('wed', 60), more(-14)], ends: `{sis} says that {young.he} did ask. {young.He} asked the summer before last, and {sis.he} said yes. "I've been waiting for one of you to find out," {sis.he} says. {sis.He} passes {young.him} the bread.` },
        leave: { say: `"Not while you work for them."`, hint: `It's a thing that people say. {young.He}'d have to go to {them.boss} and ask.`, why: 'It goes by how much {young} wants it, and nobody can see that but {sis}.', goes: [
          { odds: 0.55, does: [(s) => { const p = s.p('young'); if (p) leaveLife(s.c, p); }, new Bond('young', 'v2_snow_yes', 18), new Bond('sis', 'v2_snow_yes', 14), new Deed('wed', 90), more(8)], ends: `{young.He} goes there and then, with {young.his} napkin on. {young.He}'s back by dark with a split lip, and out of a job, and {young.he} would like to know if there's any ham left.` },
          { does: [new Slight('sis', 'v2_snow_no', 14), new Slight('young', 'v2_snow_no', 10), new Deed('elope', 120)], ends: `"They'd kill me," says {young}. {young.He} isn't complaining, only telling you. {sis} walks {young.him} to the corner, and it's a long time before you hear the door.` } ] } as never,
        no: { say: `"No."`, hint: `They managed for two years without your knowing.`, does: [new Wound('sis', 'v2_snow_no', 12), new Shame('young', 'v2_snow_no', 10), new Deed('elope', 100)], ends: `{young} thanks you for the dinner. {sis} finishes hers, and folds her napkin, and asks who'd like coffee. The telephone bill that month is the biggest that you've ever seen.`.replace('finishes hers, and folds her napkin', 'finishes what\'s on the plate') },
      },
    },
    glove: {
      stamp: 'YOUR POCKET', art: 'paper', mood: 'tense', size: 0.4, title: 'A glove that isn\'t yours', with: ['host'],
      words: `{host.name} has walked past you in the street twice this month, and looked at a wall. This morning there's a glove in your coat pocket. There's a piece of a slate pencil in it, and a bill from {bar}, and on the back of the bill it says that {them} have been buying dinners for a policeman, and he's going to look in on you, and what day. It's been a great help. There's a line under that, and then: "Is that enough?"`.replace('It\'s been a great help. ', ''),
      answers: {
        enough: { say: `Send the glove back, with "Yes" in it.`, hint: `You'd be quits. You'd have to tidy up by that day.`, does: [new Heat(-8), new Bond('host', 'v2_snow_quits', 16), new Name('honour', 3)], ends: `The policeman looks in, and is shown everything, and admires the wallpaper. You see {host} once more that winter, across a road. {host.He} looks straight at you, and scratches {host.his} ear, and it might have been good morning.`.replace('that winter', 'that month') },
        more: { say: `Send it back with "No".`, hint: `There's a glove a month in it. {host.He}'d never sleep.`, does: [new Heat(-8), new Dread('host', 'v2_snow_more', 18), new Learns('you', 'cunning', 0.6), new Marker('host', 'large', 'what was behind the coal')], ends: `The next one's a left glove. It has a name in it, and an address, and nothing else, and it's been written by somebody who had to keep stopping.` },
        fall: { say: `Write: "It isn't me that you owe."`, if: 'fall', hint: `{host.He} knows where the tin is. {host.He} knows where the crate is, too.`, does: [new Heat(-4), new Owes('fall', 'v2_snow_tin', 18), new Bond('host', 'v2_snow_quits', 8), new Name('honour', 7)], ends: `You don't hear anything for a month. Then somebody tells you a funny thing about {bar}. There was a fight there, or there nearly was, over nothing that anybody would talk about, and now {fall} sits by the stove, and {host} washes {fall.his} glass.` },
      },
    },
    fridays: {
      stamp: 'A FRIDAY', art: 'table', mood: 'warm', size: 0.4, title: 'It\'s hard to stop', with: ['fall'],
      words: `{fall.name} is on your step with a biscuit tin. {fall.He}'s had a shave. {fall.He} puts it down in the middle of your table, and sits a good way off from it.\n\nIt's all {fall.his}, and {fall.he} can't spend it. {fall.He} has tried. {fall.He} got as far as a coat, and they'd wrapped it, and {fall.he} came out without it. And every Friday {fall.he} wakes up with the money ready in {fall.his} hand, and goes halfway there. {fall.He} thought that you might like half. You found it, after all.`,
      answers: {
        coat: { say: `Get your things on, and go with {fall.him} for the coat.`, hint: `It'd take up the afternoon.`, does: [new Bond('fall', 'v2_snow_coat', 18), new Name('generosity', 4)], ends: `It's blue, with a velvet collar, and it's a terrible coat. {fall} walks past {bar} in it. Then {fall.he} finds that {fall.he}'s forgotten something, and walks past again.` },
        keep: { say: `"Leave it here. Come and fetch it on Fridays."`, hint: `You'd have {fall.him} at your table once a week for years. {them} would hear of it.`, does: [new Bond('fall', 'v2_snow_fridays', 26), new Slight('cap', 'v2_snow_visits', 4), new Learns('fall', 'nerve', 0.5)], ends: `{fall.He} comes at four. {fall.He} takes out one twist, and reads you the date on it, and tells you what {fall.he} was doing that week. By the second month there are neighbours who come in for it.` },
        half: { say: `"Half's fair."`, hint: `It was {fall.his} idea.`, does: [new Gain('club', 2), new Slight('fall', 'v2_snow_half', 5), new Name('honour', -4)], ends: `{fall.He} counts it out for you, one Friday for {fall.him} and one Friday for you. {fall.He} does it twice, so as to be sure. "That's that, then," {fall.he} says. {fall.He} leaves you the tin.` },
      },
    },
    step: {
      stamp: 'SIX IN THE MORNING', art: 'door', mood: 'dark', size: 0.5, title: 'It was behind the coal', with: ['host'],
      words: `{host.name} has been on your step since before it was light, and won't come in. {host.He} says what's in the tin that you went off with, and why. {fall} paid it, and never owed it. {host.He} had been going to give it back. {host.He} knows how that sounds. There wasn't a day that {host.he} didn't go down and look at it.\n\n"I could have gone on like that," says {host}. "It was there, you see. Now I go down, and there's only coal." {host.He}'s got forty dollars, and a watch.`.replace('forty dollars, and a watch', 'a watch, and what was in the till'),
      answers: {
        back: { say: `Fetch the tin.`, cost: 'club', booked: 'a biscuit tin, with everything in it', hint: `It'd have to be all of it. {host.He} knows what's in there, to the penny.`, does: [new Owes('host', 'v2_snow_back', 28), new Name('honour', 10), new Owes('fall', 'v2_snow_tin', 12)], ends: `{host.He} doesn't count it. {host.He} goes off down the road with it in both arms. You hear a week later that {fall} has bought everybody in {bar} a drink, and that {host} wouldn't take one.` },
        keep: { say: `"What tin?"`, hint: `{host.He} can't go to {cap}. {host.He} can't go to anybody.`, does: [new Wound('host', 'v2_snow_took', 24), new Name('honour', -8), new Name('cunning', 3)], ends: `{host.He} stands there. "It's red," {host.he} says. "It's got a ship on it." Then {host.he} wishes you good morning, and goes down your steps one at a time, and holds on to the rail.` },
        fall: { say: `"Does {fall} know who had it, all those years?"`, if: 'fall', hint: `{host.He}'d do a great deal for you not to say that again.`, does: [new Dread('host', 'v2_snow_more', 26), new Marker('host', 'large', 'a biscuit tin'), new Name('menace', 4), new Name('honour', -5)], ends: `"No," says {host}. {host.He} takes the watch out, and looks at it, and gives it to you.` },
      },
    },
    bill: {
      stamp: 'BY HAND', art: 'envelope', mood: 'light', size: 0.3, title: 'To two nights', with: ['host'],
      words: `There's a bill from {bar}, in {host.name}'s writing. "To two nights. To ham, your share. To coal. [burnt:stools? To bar stools, oak, six.|][burnt:chair? To one chair, {cap}'s, that was {cap.his} mother's.|][burnt:door? To one washroom door, and to what everybody has had to go through since.|][snow:eye? To one red scarf, spoilt, blood.|][called:yes? To one lock, your friends.|][snow:heap? To washing the curtains.|] To telling you a story, twice, no charge." It comes to {bill}. At the bottom somebody else has put, in pencil, "It was quite a good ham."`,
      answers: {
        pay: { say: `Pay it.`, cost: 'bill', booked: 'two nights, and ham', hint: `It'd be the first money that has ever gone from you to them by post.`, does: [new Esteem('host', 'v2_snow_paid', 8), new Esteem('cap', 'v2_snow_paid', 6), new Name('honour', 2), more(-6)], ends: `You get a receipt. {host} has put "with thanks" on it, and crossed it out, and then written it again.` },
        ham: { say: `Send them a ham.`, cost: ['bill', 2], booked: 'a ham', hint: `It'd have to be a bigger one.`, does: [new Bond((s) => ['cap', 'host', 'fall', 'foe', 'young', 'snore'].map((k) => s.p(k)), 'v2_snow_ham', 7), new Name('generosity', 3), more(-10)], ends: `It takes two boys to carry it. You hear that there was a discussion about who was to carve, and that it went on until quite late, and that somebody said, "What would {you.first} do?" and there was a silence.` },
        own: { say: `Send them one back.`, hint: `"To company."`, does: [new Name('cunning', 3), new Slight('foe', 'v2_snow_bill', 3), new Talk(2, 1), more(4)], ends: `"To listening. To the same story, again. To {snore}, by night, per hour. To not laughing at the beer mat." You make it come to exactly the same. Somebody has framed it. It's behind the bar, where the tin used to be.` },
      },
    },
  },
  memories: {
    v2_snow_held: '{who} kept to it in {yr}, when {you} came about {foe}.'.replace(', when {you} came about {foe}.', ', when it would have been easier not to.'),
    v2_snow_sent: '{who} had {you} come and say sorry off a piece of paper in {yr}.',
    v2_snow_blind: '{who} hadn\'t seen a thing, in {yr}, and {you} knew that it wasn\'t so.',
    v2_snow_cold: '{you} got wet in {yr}, and {who} said that it had been dark.',
    v2_snow_melted: '{who} said in {yr} that it had melted.',
    v2_snow_yes: '{who} said yes, or near enough, over a ham, in {yr}.',
    v2_snow_no: '{who} said no in {yr}, with everybody at the table.',
    v2_snow_quits: '{who} sent {your} glove back in {yr}.',
    v2_snow_more: '{who} wanted more, in {yr}, and {you} had nobody to tell.',
    v2_snow_coat: '{who} went with {you} for a coat, in {yr}.',
    v2_snow_fridays: '{who} kept the tin for {you} from {yr}, and {you} came for it on Fridays.',
    v2_snow_visits: '{who} has had one of {your} people at the table every Friday since {yr}.',
    v2_snow_half: '{who} thought that half was fair, in {yr}.',
    v2_snow_back: '{who} gave the tin back in {yr}, with every Friday in it.',
    v2_snow_paid: '{who} paid {your} bill in {yr}, for two nights and ham.',
    v2_snow_ham: '{who} sent a ham in {yr}. It took two boys to carry it.',
    v2_snow_bill: '{who} sent a bill in {yr}, for company.',
  },
  after: (s) => ({
    truce: '{you} was shut in for two days by the snow, in {bar} of all places, and came out with a truce.', match: '{you} was shut in for two days by the snow with six people who couldn\'t stand {you.him}, and one of them turned out to be courting the {sis.kin}.',
    key: 'When the snow stopped the trams {you} spent two days in {bar}, and could have asked them for anything, and asked for a key for somebody else.', dug: '{you} was shut in for two days by the snow, in {bar} of all places, and thanked them for the ham.', fetched: '{you} was shut in for two days by the snow, in {bar} of all places, and had to be dug out by {you.his} own people.',
    eye: '{you} was shut in for two days by the snow, in {bar} of all places, and came home with one eye.', heap: '{you} was shut in for two days by the snow, in {bar} of all places, and there\'s a part of it that {you.he} won\'t tell.',
  } as Record<string, string>)[String(s.x.snow)],
});
void Marks; void by;
