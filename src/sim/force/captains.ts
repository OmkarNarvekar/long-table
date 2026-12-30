// What the player reads about a captain: the word before a raid, a face for the newspapers, the terms he offers, the new man behind the
// desk, and the count that he keeps. They are all one station's letters (`Station`, live.ts). Each says plainly in its hints what a choice
// costs, and there is always one that costs nothing today.
import type { DecisionOption, ForceRule, ForceSide, Outfit, Person, Seat, Venue, World } from '../types';
import type { Cast } from '../director';
import type { Stage } from '../cards/stage';
import { dateOf, yearOf } from '../calendar';
import { evOpt as opt, raise } from '../events';
import { has, isAlive, isInside, P, remember, skill, type Ctx } from '../world';
import { first, He, he, him, His, his, nm, numberWord } from '../text';
import { members } from '../outfits';
import { moveSentiment } from '../street';
import { addHeat, addOutfitHeat } from '../law';
import { digInto, fillSeat, policeCover, pressCover, touchHolds, vacate } from '../seats';
import { grantFavour } from '../favours';
import {
  answersFor, callHim, cap, chair, cost, dealOf, deskById, holderOf, house9, lim, mine, money, owes, odd, oddity, placesOn, preOf, seePre, short, SIDE, sideOf,
  spend, telling, trustIn, type Mine,
} from './kit';
import { comeToTerms, felt, known, raidOn, RULE, termsFor } from './precinct';
import { give, givesFor, handOver, keepCost, others, volunteers } from './collar';
import { NOT_TOLD, off, Station, type Desk } from './live';

type Broken = Desk & { r: (typeof RULE)[ForceRule] };
const broken = ({ x }: Stage, d: Desk): Broken | undefined => { const r = RULE[x.rule as ForceRule]; return r && { ...d, r }; };
const listed = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const self = (p: Person) => (p.sex === 'f' ? 'herself' : 'himself');
const DAYS = ['Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const at = (x: Cast) => DAYS[Number(x.seat) % DAYS.length];

// ---------------------------------------------------------------- the word before a raid

type Raided = Desk & { /** The places on the list that are still his. */ vs: Venue[] };
const doorsOf = (w: World, x: Cast): Venue[] => { const m = mine(w); return String(x.places).split(',').map(Number).map((id) => w.venues.find((v) => v.id === id)).filter((v): v is Venue => !!v && !!m && v.owner === m.o.id); };
const theirs = (w: World, s: Seat, m: Mine): Outfit | undefined => others(w, s, m)[0];
/** A party or a barred door: whichever suits him better is the one he thinks of. */
const flair = (m: Mine): 'party' | 'bar' => (skill(m.p, 'nerve') > skill(m.p, 'presence') + 1 ? 'bar' : 'party');

const raidText = (c: Ctx, x: Cast, { s, h, m, vs }: Raided): string => {
  const { w } = c, n = callHim(h), a = he(h), A = He(h), y = yearOf(w.day);
  const names = listed(vs.map((v) => v.name)), day = at(x), d = dealOf(w, s), v = vs[0], it = vs.length === 1, mate = P(w, h.spouse);
  // 1: another outfit has asked for it. 2: he has a reason of his own
  const asked = Number(x.aimed) === 1 ? ` ${telling(c, 'asked', [
    () => `It wasn't ${his(h)} idea, by the way. Somebody's asked for this one.`,
    () => `Somebody has paid for this one, and it was done politely, over lunch.`,
  ])}` : Number(x.aimed) ? ` ${telling(c, 'chose', [
    () => `${A} chose yours ${self(h)}. ${A}'s still sore about the last thing.`,
    () => `It could have been somebody else's door. ${A} went down the list with a pencil until ${a} got to you.`,
  ])}` : '';
  if (x.how === 'call') return telling(c, 'raid:call', [
    () => `The telephone rang twice and stopped, and then it rang again, and it was ${n}'s sergeant, eating something. ${cap(names)}, ${day}, at ten. A dozen men and a photographer. The captain is sorry about it, he said. Downtown has been at ${him(h)} for numbers, and somebody's door has to go in, and yours ${it ? 'is' : 'are'} nearest the house.`,
    () => `A boy brought a cake box from ${isAlive(mate) && mate.sex === 'f' ? `${n}'s wife` : n}. There was no cake in it. There was a laundry ticket with ${names} written on it, and ${day}, and "10 p.m." ${d && d.pay > 0 ? `You pay on the first Friday, and ${a}'s coming anyway. In ${his(h)} view the ticket is what you pay for.` : `${A} thought you'd want to know.`}`,
    () => `${n} told ${his(h)} barber, who told your barber, who nearly had your ear off telling you. They're coming to ${names} on ${day}. ${A}'d be obliged if the place didn't look like it had been expecting ${him(h)}. Last time somebody had left out sandwiches.`,
    () => `A small wreath came to ${v.name}, white carnations.${it ? '' : ` There was one for ${vs[1].name} as well.`} The card said “${day}, ten o'clock, with deepest sympathy”, in ${n}'s handwriting. The man who brought it had been told to say there'd be a dozen mourners and a photographer.`,
    () => `${n} rang to say ${a} couldn't manage lunch on ${day}. You hadn't asked ${him(h)} to lunch. ${A}'d be working until late, ${a} said, and coughed, and in the middle of the cough was ${names}.`,
  ]) + asked;
  if (x.how === 'beat') {
    const { beat } = known(c, s), friend = trustIn(w, beat) >= 38 || (seePre(w, s).ring ?? 0) > w.day, b = he(beat), B = He(beat), last = `Patrolman ${beat.last}`;
    return (friend || c.rng.chance(0.6) ? telling(c, 'raid:beat', [
      () => `${last} has been drinking your coffee for nothing since the spring. This morning ${b} put a dime on the counter and looked at it. “I'd paint ${v.name} on ${day},” ${b} said. “Get everybody out, so they don't breathe it.” Then ${b} took the dime back.`,
      () => `Patrolman ${beat.first} ${beat.last} came in for a pack of cigarettes and paid for it. ${B}'s never paid for anything on this street. ${B} said ${b}'d heard ${day} would be a good night to be somewhere else than ${names}, and asked after your mother.`,
      () => `“You didn't hear it from me,” said ${last}, who'd come in the front door in full uniform and said it across the whole room. ${day}. ${cap(names)}. They've been told to bring the axes.`,
      () => `${last} stopped to light a cigarette, and ${b} doesn't smoke. ${B} held the match and talked to it. “${day},” ${b} told the match. “Ten o'clock. ${cap(names)}.” Then it got to ${his(beat)} fingers, and ${b} said something else.`,
      () => `${last} gave you a ticket for nothing at all, and told you to read it before you lost your temper. Under “place” ${b}'d put ${names}. Under “date” ${b}'d put ${day}. The fine is two dollars, and ${b}'d like it paid, because they're numbered.`,
    ]) : telling(c, 'raid:talk', [
      () => `The woman who does the floors at ${house9(s)} lives over your cousin's shop. She says they had ${names} chalked up on the board this morning with a ring round ${it ? 'it' : 'them'}, and ${day}. She'd have rubbed it out, she says, but they count the chalk.`,
      y < 1960 && (() => `The man who sharpens knives came round with his barrow. He'd done eleven axes for ${house9(s)} that morning, he said, and one of the men had been in such a hurry that he'd let on where. ${cap(names)}, on ${day}. He did your kitchen knives, and charged you double.`),
      y >= 1960 && (() => `The boy who takes the sandwiches up to ${house9(s)} says they've ordered eleven for ${day}, to be eaten early. ${cap(names)} ${it ? 'is' : 'are'} on the blackboard over the counter. He wants to know if there's a tip in it.`),
      () => `${cap(house9(s))} asked a locksmith on ${v.street} what he'd charge to open ${it ? 'a door' : 'two doors'} without breaking anything. He gave them a price, and they said they'd use the axe. It's ${names}, on ${day}, he says, and you'll be wanting a new lock.`,
    ])) + asked;
  }
  const hood = w.hoods[v.hood].name;
  return telling(c, 'raid:smell', [
    y < 1965 && (() => `There's been a man selling pencils on ${v.street} for three days. He hasn't sold one, and he's wearing forty-dollar shoes. Two more have been sitting in a grey Ford with the windows up. It's one of your places in ${hood}, and it's this week, and nobody can tell you which.`),
    y >= 1950 && (() => `There's a man asleep in a doorway on ${v.street}, and has been for three days, and he's clean-shaven every morning. Two more have been sitting in a van that says FLOWERS. It's one of your places in ${hood}, and it's this week, and nobody can tell you which.`),
    () => `Somebody has been counting the people who go into your places. The girl at the newsstand watched him do it. His lips move, she says. ${n} of ${house9(s)} has asked for two wagons on ${day} and hasn't said what for.`,
    () => `The policeman on your corner didn't say good morning. He's said it every morning for a year, and today he looked at his boots. Something's coming in ${hood}, ${day} or near it, and he's embarrassed, and he won't be asked.`,
    () => `Somebody rang ${v.name} and asked what time it gets busy. The boy who answered was very helpful. He told them about ${day}s, and the back stairs, and who tips. They'll have rung your other places in ${hood} too, and nobody else has owned up.`,
    () => `The electric company read the meter at ${v.name} on Monday, and then somebody else from the electric company read it again on Tuesday. The second one had to ask where it was. They're looking at doors in ${hood}, and it'll be one of yours, and it'll be soon.`,
    () => `The bail bondsman has asked his brother to come in on ${day}, and ordered sandwiches for both of them. He always hears first. It's somewhere in ${hood}, he says, and he won't say more, because then nobody would be arrested, and he's got the sandwiches.`,
  ]) + asked;
};

const RAID = new Station<Raided>('fp_raid', {
  late: ({ w, x }) => (!deskById(w, x.seat) || !mine(w) || !doorsOf(w, x).length ? 'They came on the day, and looked at a place that wasn\'t yours any more, and went home.' : 'The captain went before the wagons did. Whoever has the desk now doesn\'t know there was a list.'),
  gone: { words: 'There was talk of a raid, and then nobody came.' },
  title: ({ c, w, x }, { s, h, vs }) => (x.how === 'smell'
    ? telling(c, 'raid:smell:t', [() => 'Two wagons for no reason', () => 'Somebody is coming this week', () => `Something in ${w.hoods[vs[0].hood].name}`, () => 'It is one of yours', () => 'They have been looking at doors'])
    : x.how === 'call' ? telling(c, 'raid:call:t', [() => `${callHim(h)} is sorry about it`, () => `${at(x)}, at ten`, () => `A word from ${house9(s)}`, () => `${callHim(h)} thought you should know`])
      : telling(c, 'raid:beat:t', [() => `Not a good night for ${vs[0].name}`, () => `${at(x)}, and they are bringing the axes`, () => `Somebody at ${house9(s)} talks too much`, () => 'They have an address'])),
  words: ({ c, x }, d) => raidText(c, x, d),
  choices: ({ w, x }, { s, h, m, vs }) => {
    if (x.how === 'smell') {
      const n = cost(w, 70);
      return [
        opt('shut', 'Shut everything for a week', 'You lose a week everywhere. They find locks.'),
        opt('move', 'Get the money out, and leave the lights on', 'They\'ll break the tables and take whoever is there. The cash will be somewhere else.'),
        off('ring', `Find out which one (${money(n)})`, 'If you know a clerk, or meet one.', short(w, n)),
        opt('let', '“Let them look”', `Whatever is on the tables is theirs, and the place is shut for a season.`),
      ];
    }
    const it = vs.length === 1, r = theirs(w, s, m), v0 = volunteers(w, m, 1)[0], f = flair(m), known1 = sideOf(h) !== 'school';
    const out: DecisionOption[] = [opt('clear', 'Clear it out', `They find an empty room. ${known1 ? `${He(h)} still needs an arrest, and will have to look somewhere.` : `${He(h)} will know somebody told you.`}`)];
    if (m.p.rank !== 'associate' && known1) out.push(off('leave', v0 ? `Leave ${him(h)} ${first(v0)} and a table` : 'Leave something to find', `${it ? 'The place' : 'One place'} is shut for a month${v0 ? `, and ${first(v0)} does about as long (${money(keepCost(w, v0))} for ${his(v0)} people)` : ''}. ${He(h)} gets ${his(h)} photograph, and owes you for it.`, v0 ? short(w, keepCost(w, v0)) : undefined));
    if (r && m.p.rank !== 'associate') out.push(opt('door', `Give ${him(h)} ${r.name} instead`, `They go through somebody else's door. If ${r.name} learn who sent them, they'll come and discuss it.`));
    out.push(f === 'party'
      ? opt('party', '(Presence) Hold a christening in there', `Forty aunts, a cake, and somebody from the paper. If it works, ${he(h)} won't go near a door of yours for most of a year. If it doesn't, it's a raid with aunts in it.`)
      : opt('bar', '(Nerve) Bar the door', 'Your men, and bats, and a door that opens inwards. Policemen get hurt, and the whole house remembers it. The street will too.'));
    out.push(opt('let', '“Let them come”', 'You lose what\'s on the tables, and the place, for a season.'));
    return out;
  },
  auto: 'clear',
  chosen: ({ c, w, rng, x }, { s, h, m, vs }, k) => {
    const p = preOf(w, s), d = dealOf(w, s), names = listed(vs.map((v) => v.name)), n9 = callHim(h), a = he(h), A = He(h);
    const smell = x.how === 'smell', tip = x.how === 'call';
    const hit = (days: [number, number], arrest: number, tail: () => string = () => '') => { const b = raidOn(c, s, m.o, vs, { days, arrest }), t = tail(); return `${b.text}${t && ` ${t}`}`; };
    if (k === 'clear') {
      p.need = lim(p.need - 10); if (d && tip) d.trust = lim(d.trust - 3);
      return telling(c, 'raid:clear', [
        () => `They took the door off ${names} at ten sharp and found eleven coffee cups, still warm, and a calendar with the date circled. The photographer took a picture of the calendar.`,
        () => `By nine there was nothing in ${names} but chairs. ${n9} stood in the middle of the floor for some time. A man in the corner was reading a prayer book, upside down.`,
        () => `They found your uncle asleep in ${vs[0].name}, with a hat over his face, and spent an hour looking for something to charge him with. He'd like it known that he slept through the axes.`,
        () => `There was nobody in ${vs[0].name} but a man up a ladder, painting the ceiling. He told them to mind the paint. ${n9} has asked downtown for a new coat.`,
        () => `They found a boy having a piano lesson. He played it for ${n9} from the beginning, with the mistakes, and the wagons waited.`,
        () => `You'd had the door of ${vs[0].name} left open, to save the hinges. There was a broom in the middle of the floor, and a note for the plumber. ${n9} read the note twice.`,
      ]);
    }
    if (k === 'leave') {
      const v0 = volunteers(w, m, 1)[0], v = vs.slice().sort((q, r) => q.tier - r.tier)[0], trust = d?.trust ?? 0;
      if (v0) { const n = keepCost(w, v0); spend(w, n, `${nm(v0)}'s people, while ${he(v0)} is away`); v0.prisonUntil = w.day + rng.int(26, 48); w.metrics.arrests++; remember(w, v0.id, m.p.id, { kind: 'debt', act: 'looked_after_inside', w: 7 }); }
      raidOn(c, s, m.o, [v], { days: [20, 38], arrest: 0, staged: true });
      p.need = lim(p.need - 34); if (d) { d.trust = lim(d.trust + 12 * (1 - trust / 130)); d.gave = w.day; d.men = (d.men ?? 0) + 1; }
      if (!owes(w, h)) grantFavour(c, m.p, h, 'small', 'left something for his men to find');
      return `${v0 ? telling(c, 'raid:left:who', [
        () => `${first(v0)} was dealing solitaire when they came in. ${He(v0)}'d been told to look surprised, and overdid it.`,
        () => `${first(v0)} had a coat on already, and a toothbrush in the pocket. ${n9} had ${him(v0)} take the coat off and start again, for the man from the Ledger.`,
        () => `${first(v0)} put both hands up before they'd finished with the door. One of them told ${him(v0)} to wait.`,
      ]) : telling(c, 'raid:left', [
        () => 'There was a roulette wheel in the middle of the room with a bow on it, practically.',
        () => 'They found one table, one deck, and a chair that was still warm.',
      ])} ${telling(c, 'raid:photo', [
        () => `${n9} had ${his(h)} photograph taken with one foot on ${v.name}'s only decent table. ${A} was so pleased with it that ${a} sent you a print.`,
        () => `The picture's in the Clarion, with ${n9} holding up a pair of dice like a dentist with a tooth. ${A} rang to ask how it had come out in your copy.`,
        () => `${n9} carried the cash box out to the wagon ${self(h)}, twice, because the flash hadn't gone off the first time.`,
      ])}`;
    }
    if (k === 'door') {
      const r = theirs(w, s, m);
      if (!r) return 'There was nobody else to give him.'.replace('him', him(h));
      return handOver(c, s, m, r);
    }
    if (k === 'party') {
      const ch = lim(0.32 + skill(m.p, 'presence') * 0.024 + Math.max(0, pressCover(w, m.o.id)) * 0.2 + (has(m.p, 'familyman') ? 0.05 : 0), 0.3, 0.9);
      if (rng.chance(ch)) {
        p.shy = w.day + 260; p.need = lim(p.need + 8); if (d) d.trust = lim(d.trust - 14);
        remember(w, h.id, m.p.id, { kind: 'slight', act: 'made_a_fool_of', w: 13 });
        for (const hd of s.hoods) moveSentiment(w, hd, m.o.id, 1.5, 0);
        const men = numberWord(rng.int(9, 14));
        return telling(c, 'raid:party', [
          () => `${n9} came through the door of ${vs[0].name} with an axe, behind ${men} men, and into the christening of a baby called Rosalie. There was a cake. There was a priest. Forty women stopped talking at once, which nobody there had ever heard before. The man from the Clarion got it all, the axe and the baby in one picture. They've got it pinned up in every other precinct in the city.`,
          () => `${n9} had the door of ${vs[0].name} down before anybody could open it for ${him(h)}. “Are you the god${h.sex === 'f' ? 'mother' : 'father'}?” said the priest, because the one you'd hired was late. There were ${men} policemen and forty aunts, and everybody had cake. It's in the Clarion, ${n9} at the font, holding the candle.`,
          () => `The first one through the door shouted that nobody was to move, and the priest said he was in the middle of something. ${n9} took ${his(h)} hat off. Then all ${men} of them did. The baby slept through it, and is asleep on the front page of the Clarion, next to an axe.`,
        ]);
      }
      return hit([60, 110], 0.8, () => telling(c, 'raid:party:no', [
        () => `The christening was going well until somebody's aunt sat on the lever and the wheel came up out of the floor. The baby was borrowed. The mother wants it back, and wants paying.`,
        () => `The christening was going well until the cake was cut, and there was a deck of cards in it.`,
        () => `The priest turned out to be a man ${n9} had arrested twice.`,
      ]));
    }
    if (k === 'bar') {
      const ch = lim(0.34 + skill(m.p, 'nerve') * 0.026, 0.3, 0.85);
      felt(c, s, m.o.id, 12);
      m.p.rep.menace = Math.min(100, m.p.rep.menace + 4);
      for (const v of vs) { moveSentiment(w, v.hood, m.o.id, -0.5, 3); }
      if (rng.chance(ch)) {
        addHeat(m.p, 8); addOutfitHeat(m.o, 5);
        const down = cap(numberWord(rng.int(2, 5)));
        return telling(c, 'raid:bar', [
          () => `They got the door open as far as the chain. After that it was bats and knees, down a flight of eleven steps, in the dark. ${down} policemen went to St. Vincent's and one went to a dentist. ${cap(names)} opened again on Saturday. ${n9} has had the names of everybody who was there written on the blackboard, and has given orders that it isn't to be wiped.`,
          () => `They were at it for forty minutes, with one axe between two, and you had a piano against the door and somebody's cousin playing it. ${down} policemen went home in the wagon they'd brought for you. ${n9} stood across the street the whole time, writing.`,
          () => `You had the door opened, and they weren't expecting that, and then you had it shut again on the first one's arm. The rest of it went on down the stairs. ${down} policemen were seen to at St. Vincent's. ${cap(names)} opened on Saturday with a curtain where the door had been. ${n9} has sent for the door.`,
        ]);
      }
      const hurt = members(w, m.o).filter((q) => q.id !== m.p.id && !isInside(w, q) && (q.rank === 'soldier' || q.rank === 'associate')).sort((q, r) => q.standing - r.standing)[0];
      if (hurt) { hurt.health = Math.max(12, hurt.health - 40); hurt.prisonUntil = w.day + rng.int(60, 120); w.metrics.arrests++; }
      return hit([60, 120], 0.7, () => telling(c, 'raid:bar:no', [
        () => `The chain held. The hinges didn't.${hurt ? ` ${nm(hurt)} was carried out on the door.` : ''}`,
        () => `They'd brought a man who used to be a burglar, and he never looked at the door. He took the window out.${hurt ? ` ${nm(hurt)} was standing under it.` : ''}`,
        () => `The icebox against the door held for eleven minutes. Somebody had forgotten to put anything in it.${hurt ? ` ${nm(hurt)} was behind it, pushing.` : ''}`,
      ]));
    }
    if (k === 'shut') {
      const all = w.venues.filter((v) => answersFor(w, m, v) && s.hoods.includes(v.hood) && v.racket);
      for (const v of all) v.closedUntil = Math.max(v.closedUntil ?? 0, w.day + 8);
      p.need = lim(p.need - 6);
      return telling(c, 'raid:shut', [
        () => `You sent everybody home for a week with a story about gas. They came on ${at(x)} with two wagons and walked round ${names}, rattling the handles. One of them left a card.`,
        () => `The notice said CLOSED FOR A DEATH IN THE FAMILY. On ${at(x)} two wagons pulled up outside ${names}, and a sergeant read the notice out to the others. He took his cap off.`,
        () => `Everybody went home for a week and got under somebody's feet. On ${at(x)} two wagons drove down the street, slowly, and up it again, and a boy sold them a newspaper.`,
        () => `A week of locked doors. The wagons came on ${at(x)} all right. They'd nobody to put in them, so they gave the woman from the laundry a lift home.`,
      ]);
    }
    if (k === 'move') {
      for (const v of vs) v.stash = 0;
      const b = raidOn(c, s, m.o, vs, { days: [25, 60], arrest: 0.7 });
      return `${b.text} ${telling(c, 'raid:move', [
        () => `There was forty cents in the till. The rest was in your aunt's oven, and she'd forgotten, and turned it on. You got most of it.`,
        () => `They were very thorough with the till, and there was a button in it. The money was under a baby, in a pram, on the pavement, and the policeman at the door had been making faces at it.`,
        () => `The money had gone round to the parish at four o'clock in a box marked CANDLES. It came back eleven dollars light, with a candle in it.`,
        () => `They had the floorboards up. The takings were at the butcher's, inside a goose. You've had to buy the goose.`,
      ])}`;
    }
    if (k === 'ring') {
      spend(w, cost(w, 70), 'a clerk at the precinct');
      if (rng.chance(lim(0.4 + skill(m.p, 'cunning') * 0.02 + Math.max(0, policeCover(w, m.o.id, s.hoods[0])) * 0.3, 0.3, 0.92))) {
        raise(c, 'fp_raid', { ...x, how: 'beat' }, true);
        return telling(c, 'raid:ring', [
          () => `There's a clerk at ${house9(s)} with a bad tooth and no money for it. It's ${names}, he said, with his hand against his face.`,
          () => `The clerk who types the warrants at ${house9(s)} can't spell, and wanted help with one. It's ${names}.`,
          () => `A clerk from ${house9(s)} wrote it with one finger in the dirt on a car door. It's ${names}. Then he wiped the whole car, to be safe.`,
        ]);
      }
      return hit([30, 80], 0.55, () => telling(c, 'raid:ring:no', [
        () => `The clerk you paid had given you the address of his own brother-in-law, whom he can't stand.`,
        () => `The clerk you paid had been let go from ${house9(s)} in the spring. He'd kept the hat.`,
        () => `You paid a clerk, and he went straight upstairs and told them you'd asked.`,
      ]));
    }
    return hit([30, 85], 0.5, () => (d ? telling(c, 'raid:let', [
      () => `${n9} sent word that ${a}'d asked them to be careful of the glasses.`,
      () => `${n9}'s sergeant came back afterwards with a hammer, and put the door up again.`,
      () => `${n9} left a note under an ashtray to say it was nothing personal.`,
    ]) : ''));
  },
}, ({ w, x }, d) => { const vs = doorsOf(w, x); return vs.length ? { ...d, vs } : undefined; });

// ---------------------------------------------------------------- he needs a face

const NEED = new Station('fp_need', {
  waits: 14,
  gone: { words: NOT_TOLD, ok: 'Forget it' },
  title: ({ c }, { s, h }) => telling(c, 'need:t', [() => `${callHim(h)} needs a face`, () => `${callHim(h)} is short`, () => 'Something for downtown', () => `Thin numbers at ${house9(s)}`, () => 'Downtown is counting']),
  words: ({ c }, { s, h }) => {
    const { w } = c, n = callHim(h), a = he(h), A = He(h), b = his(h);
    const front = sideOf(h) === 'front', d = dealOf(w, s);
    return telling(c, 'need', [
      () => `${n} had the chair next to yours at the barber's, with a hot towel over ${b} face, so that nobody could say the two of you had been seen talking. ${A} said through the towel that downtown had rung ${him(h)} twice this week. ${cap(house9(s))} has the worst numbers in the borough. “I don't need a big one,” said the towel. “I need one with a face.”`,
      odd(w, h) && (() => `${oddity(w, h)}${A} told you so at some length, on a bench by the river, before ${a} got to it. ${front ? `The Ledger is doing a page on the ten best captains, with photographs, and ${a} is eleventh.` : `There's a chart on the wall downtown now, and ${house9(s)} is the short bar at the end.`} ${A} needs an arrest, and ${a}'d sooner it came from you than have to go out and look.`),
      () => `A sergeant brought you ${n}'s regards and wouldn't sit down. The captain's in trouble with ${b} numbers. ${A}'s too proud to ask, so ${a}'d sent the sergeant, who isn't. ${d ? `“${A}'s never asked for much,” the sergeant said, “considering.”` : `“${A}'d remember it,” the sergeant said. “${A}'s got a terrible memory for the other thing.”`}`,
      () => `The fish came wrapped in page six of the Ledger, and somebody had drawn a ring round the arrests. ${cap(house9(s))} has the short line. The man at the fish counter said a captain had asked him to use that page, and that the captain would be in tomorrow, about a mackerel.`,
      () => `${n} rang at seven in the morning to ask if you were awake. ${A}'d been awake since four. Somebody from downtown is coming on Monday to ask what ${house9(s)} does all day. “I said we'd been preventing things,” ${a} said. “They want to see one.”`,
      () => `${n} sat down next to you at the fights and watched three rounds without a word. Then somebody went over, and lay there with his mouth open. “I need one like that,” ${a} said. “Only with a record.” Downtown wants it by the end of the month.`,
      front && (() => `${n} has a photographer coming on Thursday, and nobody to stand next to. ${A}'s told him it's a big one. It can be a medium one, ${a} says, if there's a scar.`),
    ]);
  },
  choices: ({ w }, { s, h }) => {
    const gs = givesFor(w, s), by = (k: string) => gs.find((g) => g.key === k), out: DecisionOption[] = [];
    const own = by('own'), v0 = own?.subs?.length ? P(w, Number(own.subs[0].key)) : undefined;
    if (v0) { const n = keepCost(w, v0); out.push(off('own', `“${first(v0)} will do it”`, `${nm(v0)} does two or three months. ${money(n)} for ${his(v0)} people, and ${he(h)} owes you.`, own?.block ?? short(w, n))); }
    const nob = by('nobody'); if (nob && !nob.block) out.push(opt('nobody', '“There\'s a boy who\'s been robbing my shops”', nob.hint));
    const riv = by('rival'), r = riv?.subs?.length ? w.outfits[Number(riv.subs[0].key)] : undefined;
    if (riv && r && !riv.block) out.push(opt('rival', `“I can tell you where ${r.name} keep the books”`, `Worth more than anything else you could give ${him(h)}. It's also what an informer does, and there are people who can tell the difference and people who can't.`));
    const head = by('headline'); if (head) out.push(off('headline', `“You'll find a warehouse” (${money(head.cost!)})`, head.hint, head.block)); else { const st = by('staged'); if (st && !v0) out.push(opt('staged', '“Come and raid me. I\'ll leave the door open”', st.hint)); }
    out.push(opt('no', '“That\'s your department”', dealOf(w, s) ? `It costs you some of ${his(h)} good opinion, and ${he(h)} still has to find somebody.` : `${He(h)} still has to find somebody.`));
    return out.slice(-5);
  },
  auto: ({ w }, { s }) => { const g = givesFor(w, s).find((y) => y.key === 'nobody'); return g && !g.block ? 'nobody' : 'no'; },
  chosen: ({ c, w, rng }, { s, h, m }, k) => {
    if (k !== 'no') { const g = givesFor(w, s).find((y) => y.key === k); if (g && !g.block) return give(c, s, k, g.subs?.[0]?.key); }
    const d = dealOf(w, s); if (d) d.trust = lim(d.trust - 13);
    // he finds one himself, and he starts with the addresses he knows
    const near = members(w, m.o).filter((q) => q.id !== m.p.id && s.hoods.includes(q.hood) && (q.rank === 'associate' || q.rank === 'soldier') && !isInside(w, q) && q.houseId !== m.p.houseId);
    const who = near.length && rng.chance(0.35) ? rng.pick(near) : undefined;
    preOf(w, s).need = lim(preOf(w, s).need - (who ? 30 : 6));
    if (who) {
      who.prisonUntil = w.day + rng.int(40, 100); w.metrics.arrests++;
      const long = `${numberWord(Math.max(2, Math.round((who.prisonUntil - w.day) / 30.4)))} months`;
      return telling(c, 'need:took', [
        () => `${callHim(h)} said of course, of course, and got ${his(h)} hat. Two days later they picked up ${nm(who)} for spitting. ${He(who)}'s doing ${long}. It was a face, and it was handy.`,
        () => `${callHim(h)} shook hands and went. On Thursday they took ${nm(who)} out of a barber's chair with half a haircut, for an unpaid fine. It's ${long}. The barber has sent you the bill for both sides.`,
        () => `“My department,” ${he(h)} agreed. By the weekend it had ${nm(who)} in it, for obstructing a pavement that's eleven feet wide. That's ${long}.`,
      ]);
    }
    return telling(c, 'need:no', [
      () => `${He(h)} said of course, of course, and got ${his(h)} hat. ${He(h)} left the bill.`,
      () => `“No, no,” ${he(h)} said, “forget I asked.” People say that when they're writing it down.`,
      () => `${He(h)} nodded for some time. Then ${he(h)} asked, as a matter of interest, what time you close.`,
      () => `“My department,” ${he(h)} said. ${He(h)} liked that. ${He(h)} said it again to the sergeant, and the sergeant laughed louder than it deserved.`,
      () => `You said it pleasantly, and ${he(h)} took it pleasantly. On the way out ${he(h)} tried the handle of the back door.`,
    ]);
  },
});

// ---------------------------------------------------------------- terms

const wontHave = (c: Ctx, h: Person, rules: ForceRule[]) => rules.filter((r) => r !== 'season').map((r) => { const t = telling(c, `wont:${r}`, RULE[r].wont.map((f) => () => f(h, ''))); return t.charAt(0).toLowerCase() + t.slice(1); }).join(' And ');
const TERMS = new Station('fp_terms', {
  waits: 30,
  gone: { words: NOT_TOLD, ok: 'Never mind' },
  title: ({ c }, { s, h }) => (sideOf(h) === 'school'
    ? telling(c, 'terms:school:t', [() => `${callHim(h)} will not sit down`, () => `What ${callHim(h)} won't have`, () => `${callHim(h)} doesn't take presents`, () => `${callHim(h)} has come about your doors`])
    : telling(c, 'terms:t', [() => `${callHim(h)} sends compliments`, () => `What ${callHim(h)} takes`, () => 'A captain likes the neighbourhood', () => `${callHim(h)} has noticed you`, () => `The price of ${house9(s)}`])),
  words: ({ c }, { s, h, m }) => {
    const { w } = c, n = callHim(h), a = he(h), A = He(h), b = his(h);
    const t = termsFor(w, s, m.o), mineOn = placesOn(w, m.o.id, s).filter((v) => answersFor(w, m, v)), k = mineOn.length, side = sideOf(h), pay = money(t.pay), month = dateOf(w.day).m;
    const has1 = k === 1 ? 'a place' : `${numberWord(Math.max(2, k))} places`, wont = wontHave(c, h, t.rules), Wont = cap(wont), And = wont ? ` And ${wont}` : '';
    const sore = (w.force?.sore[m.o.id] ?? 0) > 20 ? ` ${telling(c, 'sore', [
      () => `There's something on the price for what happened to one of ${b} men. ${A} didn't bring it up. ${A} put it on the bill.`,
      () => `It would have been less before one of ${b} men got hurt. ${A} mentioned that once.`,
      () => `Part of it is for the policeman who got hurt. ${A} calls it medical.`,
    ])}` : '';
    if (side === 'school') return telling(c, 'terms:school', [
      () => `${n} of ${house9(s)} came ${self(h)}, in uniform, at noon, and wouldn't sit. ${A} doesn't take money, ${a} said, so that needn't come up. ${A} knows you've ${has1} on ${b} ground, and ${a} hasn't the men to shut ${k === 1 ? 'it' : 'them'} this year. So ${a}'d come to say what ${a} won't have. ${Wont} As long as ${a} doesn't have it, ${a}'s got other people to see first.`,
      () => `There was a new hat on your counter, and ${n} was under it. ${oddity(w, h)}${A} was very civil. ${A} had walked past ${has1} of yours that morning and counted the customers, and ${a} told you the number. “I can't close you all,” ${a} said. “I can choose who's first.” Then ${a} told you what puts a man first. ${Wont}`,
      () => `A patrolman asked you, with a please in it, to step round to ${house9(s)}. ${n} had one good chair, and gave it to you, and stayed on ${b} feet. There was a map of the precinct on the wall with ${has1} of yours marked on it in pencil. Pencil rubs out, ${a} said. ${A} told you what would turn it into ink. ${Wont}`,
      () => `The letter was typed, on the city's own paper, and signed, and nobody ever signs one. ${n} doesn't accept presents. ${A} is aware of ${has1} of yours. There are four men on at night and one of them has asthma, so ${a}'s obliged to choose, and ${a}'d set out underneath how it's done. ${Wont} ${A} would call at four for an answer. At four ${a} was in the doorway, with ${b} watch out.`,
      !!mineOn[0] && (() => `${n} was standing in ${mineOn[0].name} with a glass of water, and ${a}'d put down a dime for it. “There are eleven like this on my ground,” ${a} said, “and I've got five men. Six of them are going to be lucky.” ${A} told you what the luck depends on. ${Wont}`),
      () => `The fire inspector brought somebody with him who wasn't a fire inspector. ${n} looked at the exits too, and then at you. ${A} doesn't take anything, ${a} said, so you could put that hand back in your pocket. It's only a question of where ${a} starts, and there are things that move a door up the list. ${Wont}`,
    ]);
    if (side === 'front') return telling(c, 'terms:front', [
      () => `${n} received you in front of a photograph of ${self(h)} shaking hands with a governor. ${oddity(w, h)}Money's all right, ${a} said, ${pay} a month would cover ${b} expenses, but any fool can bring money. What ${a}'d like is an arrest every half-year, with a face people will recognise, and ${a}'d like to be told beforehand so ${a} can get a haircut.${And}`,
      () => `${n} keeps a scrapbook open on a stand, the way other people keep a Bible. ${A}'s in it forty-one times. ${A} turned to the last page and let you see how much of it was empty. ${pay} a month would be civil, ${a} said. What the page wants is an arrest, every half-year, somebody with cheekbones.${And}`,
      () => `${n} saw you at a photographer's, between poses. ${A} was being done from the left. “${pay} a month,” ${a} said, without moving ${b} mouth. “That's the small thing.” The other thing is a man every half-year whom people would cross the street to look at, and a day's notice, for the collar.${And}`,
      () => `There was a reporter in ${n}'s good chair, and ${a} sent him to wait in the corridor. “He costs me a lunch a week,” ${a} said. You'd be paying for the lunch, at ${pay} a month. And there has to be something to tell him while he eats it: an arrest every half-year, the uglier the better.${And}`,
      () => `${n} rang up to ask whether you'd seen the Clarion. ${A}'s on page four, behind somebody's hat. ${pay} a month would be welcome, but what gets a captain onto page one is an arrest, every half-year, and ${a} can't do the arresting and the finding as well.${And}`,
    ]) + sore;
    return telling(c, 'terms:friday', [
      () => `A sergeant came with ${n}'s compliments and a list. The captain has noticed ${has1} of yours on ${b} ground. The captain likes a lively neighbourhood. ${A} thinks ${pay} a month would help ${him(h)} go on liking it, first Friday, inside a Clarion. Not a Ledger. ${A} can't be seen with a Ledger.${And}`,
      () => `${n} was eating clams, and had you wait while ${a} finished. ${oddity(w, h)}Then ${a} wiped ${b} hands one finger at a time and wrote ${pay} on the tablecloth, and "monthly", and poured wine on it. That was the money. The rest ${a} said out loud. ${Wont}`,
      () => `“I'm not a greedy ${h.sex === 'f' ? 'woman' : 'man'},” said ${n}, and then ${a} told you what ${b} brother-in-law gets in the next precinct. ${pay} a month, ${a} thought, for ${has1}. For that the telephone rings before the wagons go. ${Wont} ${A} said it twice, the second time without smiling.`,
      () => `A patrolman sold you a ticket for the policemen's raffle. It was ${pay}, and it'll be ${pay} every month, on the first Friday, and nobody has ever won. What you get is a telephone call before the wagons go. The rules were on the back, in ${n}'s own handwriting. ${Wont}`,
      month >= 4 && month <= 8 && (() => `${n} has a boat. ${A} took you out past the breakwater in it and switched the engine off, so that nobody could hear and you couldn't leave. Eleven years on a captain's pay, ${a} said, and ${a}'d been very careful. ${pay} a month, first Friday. ${A} told you the rest with ${b} hand on the starter. ${Wont}`),
      () => `A man came about an awning. You hadn't asked for an awning. He's a cousin of ${n}'s, and it's ${pay} a month, first Friday, for as long as you have ${has1} on that side of the avenue, and nobody is ever going to come and put it up. What you get is a telephone call before the weather turns. He had the small print by heart. ${Wont}`,
      () => `You were at a wedding, and somebody had moved your card to ${n}'s table. ${A} danced with the bride's ${h.sex === 'f' ? 'uncle' : 'mother'}, and came back, and said it into ${b} napkin. ${pay} a month, first Friday, and you'd hear about the wagons before the drivers did. Then the cake came, and ${a} told you the rest with ${b} mouth full. ${Wont}`,
    ]) + sore;
  },
  choices: ({ w }, { s, h, m }) => {
    const t = termsFor(w, s, m.o);
    if (sideOf(h) === 'school') {
      const hot = (m.o.heat ?? 0) > 50 ? 'Your outfit is in the papers too often for him to be seen agreeing with it.'.replace('him', him(h)) : undefined;
      return [
        off('take', '“That sounds fair, Captain”', `Costs nothing. ${He(h)} leaves your doors alone while you keep to it. No telephone calls: ${he(h)} isn't that kind.`, hot),
        opt('try', '“Let me make it worth your while”', `Some of them only say it. If ${he(h)} means it, you'll have made ${him(h)} angry, and ${he(h)}'ll have a story about you.`),
        opt('later', '“I\'ll bear it in mind”', 'Nothing agreed. You are one more door on the street.'),
      ];
    }
    return [
      opt('take', `“First Friday, in a Clarion” (${money(t.pay)} a month)`, `${He(h)} rings before a raid, asks before ${he(h)} arrests, and can be asked for things. Break ${his(h)} rules three times and it's over, and ${he(h)} knows your addresses.`),
      opt('haggle', '(Acumen) “That\'s a lot of clams”', 'A quarter off, if you are good at it. If you are not, he starts out thinking less of you.'.replace('he starts', `${he(h)} starts`)),
      ...(sideOf(h) === 'friday' ? [opt('arrests', '“I\'d sooner pay you in arrests”', `Half the money, and a man every half-year with a face people will recognise.`)] : []),
      opt('later', '“I\'ll think about it”', 'Nothing agreed. When he needs a door, yours is as near as anybody\'s.'.replace('he needs', `${he(h)} needs`)),
    ];
  },
  auto: (_s, { h }) => (sideOf(h) === 'school' ? 'take' : 'later'),
  chosen: (stage, { s, h, m }, k) => {
    const { c, w, rng } = stage, a = he(h), A = He(h), b = his(h);
    const t = termsFor(w, s, m.o), side = sideOf(h), trust = 34 + Math.min(12, trustIn(w, h) * 0.2);
    preOf(w, s).met = true;
    const seal = (pay: number, rules: ForceRule[], tr: number) => { comeToTerms(c, s, m.o, pay, rules, tr); if (!m.top) m.p.standing = Math.min(100, m.p.standing + 2); };
    if (side === 'school') {
      if (k === 'take') {
        seal(0, t.rules, trust);
        return telling(c, 'terms:school:take', [
          () => `${A} looked at you to see if you were being funny. Then ${a} shook hands, once, and wiped it on ${b} coat. ${A} hasn't been back. You've noticed that the wagons go past your door and stop at the next one.`,
          () => `${A} said good. ${A} held the door for a woman with a pram on ${b} way out. On Tuesday the wagons stopped four doors down.`,
          () => `“Fair's got nothing to do with it,” ${a} said. “There's one I can't get to, and it can be you.” ${A} looked at the clock and wrote the time down in a notebook.`,
          () => `You offered ${him(h)} a coffee to seal it. ${A} said ${a}'d had one. ${A} hadn't. ${His(h)} men walk past your door now with their eyes front.`,
        ]);
      }
      if (k === 'try') {
        if (rng.chance(0.1 + skill(m.p, 'cunning') * 0.006)) {
          h.traits = h.traits.filter((q) => q !== 'honest'); if (!has(h, 'crooked')) h.traits.push('crooked'); seal(Math.max(20, Math.round(cost(w, 90) / 5) * 5), t.rules, 40);
          return telling(c, 'terms:school:bent', [
            () => `${A} looked at it for so long that you had time to be sorry. Then ${a} asked if it was true about the schools, that the good ones cost that much. ${A}'s got three. You could see ${him(h)} doing the sum. ${A} put the envelope in ${b} hat.`,
            () => `${A} didn't pick it up, and ${a} didn't go. ${A} asked how your roof was. ${His(h)} own has been letting in since the spring, ${a} said, and there are five buckets on the stairs, and ${a} knows the note each one makes. ${A} took the envelope for the roof.`,
          ]);
        }
        remember(w, h.id, m.p.id, { kind: 'slight', act: 'offered_bribe', w: 14 }); addHeat(m.p, 5); preOf(w, s).aim = { at: m.o.id, until: w.day + 160 };
        return telling(c, 'terms:school:tried', [
          () => `${A} picked it up by one corner and put it in the poor box at St. Brendan's, in front of eleven people, and told Father Quill who it was from. The ladies of the altar society have been smiling at you. ${cap(house9(s))} has not.`,
          () => `${A} counted it out loud, in the doorway, in front of two patrolmen. Then ${a} gave you a receipt, made out to the widows' fund, with your name spelled right. There's a copy pinned up in ${house9(s)}.`,
          () => `${A} gave it to the first person who came along the street, and that was a boy on a bicycle. “From your friend in there,” ${a} said, and pointed. The boy's been back twice to ask if there's any more. So has a policeman.`,
        ]);
      }
      return telling(c, 'terms:school:later', [
        () => `“Bear it in mind,” ${a} said, and wrote something down, and bore it out of the door with ${him(h)}.`,
        () => `“Do,” ${a} said. ${A} put ${b} hat back on with both hands, like a lid, and went to see the man across the street.`,
        () => `${A} said ${a} wouldn't be asking again. ${A} was looking at the hinges on your door while ${a} said it.`,
        () => `${A} nodded, took out a notebook, and moved you up a line. You could see it from where you were. You're under a laundry.`,
      ]);
    }
    if (k === 'take') {
      seal(t.pay, t.rules, trust);
      return telling(c, 'terms:take', [
        () => `You shook on it. ${His(h)} hand was warm and had a great many rings on it for a policeman. ${A} told you where to have lunch.`,
        stage.holds('a mother living') && (() => `${A} said that was settled, then, and asked after your mother by name. You'd never told ${him(h)} her name.`),
        () => `The first one went in a Clarion, between the racing and the deaths. The sergeant who took it read the racing on the way back.`,
        () => `${A} wouldn't shake on it, in case somebody had a camera. ${A} straightened your collar instead.`,
        () => `“Good,” ${a} said, and shouted down the stairs that you were to be let out by the side. You passed an alderman coming up.`,
        () => `${A} had you say it all back to ${him(h)}, and corrected one word. Then ${a} gave you a number to ring. A bakery answers. You're to ask for a wedding cake.`,
      ]);
    }
    if (k === 'haggle') {
      const ch = lim(0.24 + skill(m.p, 'acumen') * 0.024 + skill(m.p, 'presence') * 0.008, 0.2, 0.85), less = Math.max(10, Math.round((t.pay * 0.75) / 5) * 5);
      if (rng.chance(ch)) {
        seal(less, t.rules, trust);
        return telling(c, 'terms:less', [
          () => `You said you had a brother-in-law too. ${callHim(h)} laughed until ${a} had to hold the table. ${money(less)}. ${A} says you're a thief, and says it warmly.`,
          () => `You asked what the last one paid, and ${a} told you, and then ${a} was sorry ${a} had. ${money(less)}. ${A} said it was a pleasure to be robbed by somebody who'd washed.`,
          () => `“${money(less)},” you said, and ate one of ${b} olives while ${a} thought. ${A} thought through four olives. Then ${a} moved the dish, and that was ${money(less)}.`,
        ]);
      }
      if (rng.chance(0.18)) {
        preOf(w, s).met = true;
        return telling(c, 'terms:walked', [
          () => `${A} put ${b} hat on. ${A} said that in twenty-six years nobody had ever asked ${him(h)} for a discount, and that ${a}'d like to go home and tell somebody. You can go and see ${him(h)} again. ${A}'ll enjoy that.`,
          () => `${A} wrote something on the corner of a newspaper, tore it off and handed it to you. It was the address of a pawnshop. You can come and see ${him(h)} again when you've been.`,
        ]);
      }
      seal(t.pay, t.rules, trust - 8);
      return telling(c, 'terms:full', [
        () => `${A} let you talk. When you'd finished ${a} said ${money(t.pay)}, in the same voice as before, and you paid it. ${A}'s told the sergeants. One of them called you "sport".`,
        () => `You'd got as far as “between friends” when ${a} started writing the number down again, larger. ${money(t.pay)}. ${A}'s kept the paper.`,
        () => `${A} agreed with every word. ${A} agreed about the rent, and the weather, and the price of veal. It's still ${money(t.pay)}, and ${a} had the first month off you on the spot.`,
        () => `${A} laughed, and the sergeant laughed, and somebody on the stairs laughed who'd only heard the laughing. ${money(t.pay)}.`,
      ]);
    }
    if (k === 'arrests') {
      const pay = Math.max(10, Math.round((t.pay * 0.5) / 5) * 5); seal(pay, [...t.rules.filter((r) => r !== 'season'), 'season'], trust + 3);
      return telling(c, 'terms:arrests', [
        () => `${A} thought about it. ${A} had a cousin in the Front Page crowd who'd been made inspector that way. ${money(pay)}, then, and a face inside the half-year. “Somebody ugly,” ${a} said. “They like them ugly.”`,
        () => `${A} liked that better than you'd expected. ${A} got out a calendar with a view of a lake on it and put a ring round a week, six months off. ${money(pay)} a month till then, and somebody who'd look well between two policemen.`,
        () => `“Half,” ${a} said, “and a man.” ${A} wanted to know if he'd have teeth. “They come out better without,” ${a} said. ${money(pay)}, then, first Friday.`,
      ]);
    }
    return telling(c, 'terms:later', [
      () => `${A} said there was no hurry in the world. The sergeant counted your windows on the way out.`,
      () => `“Think,” ${a} said. “Take the week.” ${A} asked whether the glass in your front door was the expensive kind.`,
      () => `${A} was very nice about it. ${A} gave you a calendar from the benevolent association, and a patrolman came round afterwards to see what time you close.`,
      () => `You said you'd think, and ${a} said ${a} would too. By the sergeant's account ${a}'s thought of two of your doors already.`,
    ]);
  },
});

// ---------------------------------------------------------------- a new man behind the desk

const leftHow = (c: Ctx, old: Person | undefined, s: Seat | undefined, year: number): string => {
  const how = s?.history[s.history.length - 1]?.how, n = callHim(old);
  if (!old) return 'The old captain has gone.';
  if (!isAlive(old)) return telling(c, 'left:dead', [
    () => `${n} is dead. There were a lot of flowers, and some of them were from people ${he(old)} had arrested.`,
    () => `${n} is dead, and ${his(old)} name is off the door already. You can still read it where the paint is cleaner.`,
  ]);
  if (how === 'retired') return telling(c, 'left:retired', [
    () => `${n} has retired to a boat that nobody can work out how ${he(old)} paid for.`,
    () => `${n} has retired. There was a dinner for two hundred, and most of the speeches were about somebody else.`,
    () => `${n} has gone to live in the country and keep bees, and is said to be hard on them.`,
  ]);
  if (how === 'resigned') return telling(c, 'left:resigned', [
    () => `${n} has resigned for ${his(old)} health, which was fine until the newspapers started asking about it.`,
    () => `${n} has resigned, to spend more time with ${his(old)} lawyer.`,
  ]);
  if (how === 'jailed') return telling(c, 'left:jailed', [
    () => `${n} is in a cell, on the wrong side of a door ${he(old)} used to have the key to.`,
    () => `${n} is doing time. Half the men on ${his(old)} landing are there because of ${him(old)}, and they've been very welcoming.`,
  ]);
  return telling(c, 'left:moved', [
    () => `${n} has been moved, ${year < 1960 ? 'to the mounted squad, and has never been on a horse' : 'to a desk in Records with no window'}.`,
    () => `${n} has been moved, to a precinct that is mostly cemetery.`,
    () => `${n} has been given the harbour squad, and gets sick on the ferry.`,
    () => `${n} has been moved. ${He(old)} had an hour to clear ${his(old)} desk, and the box clinked all the way down the stairs.`,
    () => `${n} has gone to teach at the police academy. The first lecture was on honesty, and ${he(old)} read it out very well.`,
  ]);
};
/** How he went, when somebody had a hand in it (moves.ts, chair.ts). */
const sent = (c: Ctx, x: Cast, s: Seat, old: Person | undefined): string | undefined => {
  const { w } = c, o = x.by !== undefined && x.by !== '' ? w.outfits[Number(x.by)] : undefined, you = !!o && o.id === mine(w)?.o.id, n = callHim(old).replace('the captain', 'The captain');
  if (x.how === 'race') return telling(c, 'sent:race', [
    () => `The new commissioner has been moving his friends in. ${n} has a precinct across the river now, and is said to miss the restaurants.`,
    () => `There's a new commissioner, and there was a list, and ${n} was on it. It's a precinct across the river, and the food is no good.`,
    () => `The new commissioner owed four people a precinct, and this was one of them. ${n} went across the river with one box and a plant.`,
  ]);
  if (x.how === 'tale') return `${n} is up on charges, and has a lawyer, and the lawyer has a cough.`;
  if (x.how === 'papers') return o && !you ? `${n} was in the Clarion with a boat, and has resigned. It was ${o.name} who paid for the photograph.` : `${n} was in the newspapers, and has resigned.`;
  if (x.how === 'moved' && o) return you ? `${n} has gone, as arranged. There was a small cake.` : `${n} has been moved, and it was ${o.name} who asked for it. They have a friend at City Hall.${Number(x.had) ? ` You had a friend at ${house9(s)}.` : ''}`;
  return undefined;
};
/** How each of them lives, for whoever has asked about him. */
const LIVES: Record<ForceSide, (h: Person) => (() => string)[]> = {
  friday: (h) => [() => SIDE.friday.lives, () => `The rest was in plain view: a boat, and two cars, and a brother-in-law who paves things for the city.`, () => `${He(h)}'s one of the Friday men. ${He(h)} doesn't like a change, and ${he(h)} doesn't like to be rung at home.`],
  front: (h) => [() => SIDE.front.lives, () => `Nobody had to look very hard for the rest. There are clippings, and ${he(h)} gives them out.`, () => `${He(h)} keeps the numbers of four photographers on a card in ${his(h)} hat.`],
  school: (h) => [() => SIDE.school.lives, () => `${He(h)} brings ${his(h)} lunch in a paper bag, and takes the bag home again.`, () => `The neighbours say ${he(h)} mends ${his(h)} own gutters, and gives the change back when the shop gets it wrong.`],
};
const NEWCAP = new Station('fp_newcap', {
  waits: 25,
  gone: { title: 'A new captain', words: NOT_TOLD, ok: 'Wait' },
  title: ({ c }, { s, h }) => telling(c, 'newcap:t', [() => (h.sex === 'f' ? `A new captain in ${house9(s)}` : `A new man in ${house9(s)}`), () => `${cap(house9(s))} changes hands`, () => `${callHim(h)} has ${house9(s)}`, () => `Somebody else's hat in ${house9(s)}`]),
  words: ({ c, w, x }, { s, h }) => {
    const old = P(w, x.old === '' ? undefined : Number(x.old)), n = callHim(h), a = he(h), A = He(h), side = SIDE[sideOf(h)], last = old ? `Captain ${old.last}` : 'the last one', had = Number(x.had);
    const from = x.from !== undefined && x.from !== '' ? deskById(w, x.from) : undefined, knew = from && x.by !== '' && x.by !== undefined ? w.outfits[Number(x.by)] : undefined;
    const who = telling(c, 'newcap:who', [
      () => (h.sex === 'f' ? `The new captain is a woman, ${n}, and she's with ${side.name}.` : `The new man is ${n}, ${side.one}.`),
      () => `${n} has the desk now, and is with ${side.name}.`,
      () => `They've given it to ${n}. Anybody will tell you ${a}'s with ${side.name}.`,
      () => `The door says ${n}, and the paint is wet. ${A}'s with ${side.name}.`,
    ]);
    const now = had ? telling(c, 'newcap:had', [
      had > 1 && (() => `What you had with ${last}, you had with ${old ? him(old) : 'him'}. The new one's found the ledger, and knows to the dollar what it was.`),
      () => `Whatever you'd arranged went out of the door with ${last}. The sergeant who used to stop for a coffee says he's been told to say good morning and nothing else.`,
      () => `You had an understanding with ${last}, and it doesn't come with the desk. The first thing ${n} asked for was a list of everybody who used to ring up.`,
      had > 1 && (() => `This month's envelope came back from ${house9(s)}, with a note to ask who it was for.`),
      () => `${last.charAt(0).toUpperCase() + last.slice(1)} had stopped seeing your doors. The new one's eyes are very good.`,
    ]) : telling(c, 'newcap:new', [
      () => `${A} hasn't met anybody yet. ${A}'s walked the whole precinct twice, on foot, looking up at the windows.`,
      () => `So far ${a}'s had the locks changed at ${house9(s)}, including the cells.`,
      () => `In a week ${a}'s moved the desk, the flag and two sergeants.`,
      () => `${A}'s eaten in a different place every day this week, and asked in each of them who else they pay.`,
      () => `Nobody knows what ${a} takes, or whether. The butcher sent a ham round to find out, and it hasn't come back.`,
    ]);
    return `${sent(c, x, s, old) ?? leftHow(c, old, s, yearOf(w.day))} ${who} ${from ? `${A} used to have ${house9(from)}${knew && knew.id !== mine(w)?.o.id ? `, and was very comfortable there with ${knew.name}` : ''}. ` : ''}${oddity(w, h)}${now}`;
  },
  choices: ({ w }, { h }) => {
    const n = cost(w, 90);
    return [
      off('card', `Send ${him(h)} a basket of fruit (${money(cost(w, 25))})`, `${He(h)}'ll know what it means, and tell you what ${he(h)} wants.`, short(w, cost(w, 25))),
      off('look', `Find out about ${him(h)} first (${money(n)})`, `What ${he(h)} drinks, who ${he(h)} owes, and whether there's anything under the bed.`, short(w, n)),
      opt('wait', `Let ${him(h)} come to you`, 'It looks better. It also takes longer, and he has to raid somebody in the meantime.'.replace('he has', `${he(h)} has`)),
    ];
  },
  auto: 'wait',
  chosen: ({ c, w }, { s, h, m }, k) => {
    const a = he(h), A = He(h);
    if (k === 'card') {
      spend(w, cost(w, 25), 'a basket of fruit'); preOf(w, s).met = true; raise(c, 'fp_terms', { seat: s.id }, true);
      return sideOf(h) === 'school' ? telling(c, 'fruit:school', [
        () => `The fruit came back with one pear missing and a dime taped to the handle, for the pear. Then ${a} came.`,
        () => `The basket came back the same afternoon with every piece of fruit still in it, and a receipt for the basket. ${A} was an hour behind it.`,
        () => `${A} gave it to the men in the cells. They've asked who to thank.`,
      ]) : telling(c, 'fruit', [
        () => `${A} sent the basket back empty, with a note to say the peaches had been excellent.`,
        () => `${A} kept the basket, and sent back a card with a time of day on it and nothing else.`,
        () => `The sergeant brought a thank-you, and the pineapple, because nobody at ${house9(s)} knows how you get into one.`,
        () => `${A} rang to say it had come at a good moment. ${A} asked if you'd paid full price for the grapes, because ${a} doesn't.`,
      ]);
    }
    if (k === 'look') { spend(w, cost(w, 90), `asking about ${callHim(h)}`); const t = digInto(c, m.p, s); return `${t} ${telling(c, `lives:${sideOf(h)}`, LIVES[sideOf(h)](h))}`; }
    return telling(c, 'newcap:wait', [
      () => `You let ${him(h)} walk. ${A}'s bought an apple from every fruit stand in the precinct so far, and paid.`,
      () => `${A} hasn't come. ${His(h)} sergeant has, for a haircut he didn't need, and asked the barber how your business was.`,
      () => `Two weeks now. ${A}'s nodded to you once, across the street, the way you nod at a dog you don't know.`,
      () => `You let ${him(h)} settle in. ${A}'s had the windows of ${house9(s)} washed, and they can see a good deal further.`,
    ]);
  },
});

// ---------------------------------------------------------------- he keeps count

/** What has happened that he said he wouldn't have, as a sentence without its full stop. */
const broke = (c: Ctx, x: Cast, h: Person, r: Broken['r']) => telling(c, `broke:${String(x.rule)}`, r.broke.map((f) => () => f(h, String(x.what ?? ''))));
const STRIKE = new Station<Broken>('fp_strike', {
  gone: { words: NOT_TOLD, ok: 'Let it go' },
  title: ({ c, x }, { h }) => (Number(x.n) >= 2
    ? telling(c, 'strike2:t', [() => `${callHim(h)} is still counting`, () => 'That is twice', () => 'One more and it is over'])
    : telling(c, 'strike1:t', [() => `${callHim(h)} is counting`, () => 'That is once', () => `A word with ${callHim(h)}`])),
  words: ({ c, x }, { s, h, r }) => {
    const what = broke(c, x, h, r), two = Number(x.n) >= 2, n = callHim(h), a = he(h), A = He(h);
    return telling(c, 'strike', [
      () => `${what}. ${n} had you brought to ${house9(s)} by the back stairs and left you on a bench for an hour beside a man who thought he was a tram. Then ${a} held up ${two ? 'two fingers' : 'one finger'}. That was all ${a} did. ${two ? 'There are three on the hand that matters.' : `${A} went back to ${his(h)} egg.`}`,
      () => `“What did I say?” said ${n}. “What was the one thing I said?” ${what}. ${A}'d said it with wine, and ${a}'d said it without, and now there were people from downtown asking ${him(h)} about it in ${his(h)} own office. ${two ? `That's twice. ${A} doesn't have a word for three.` : `That's once.`}`,
      () => `A sergeant came in and ordered the eggs. While he waited for them he put the chairs up on ${two ? 'two of the tables' : 'one of the tables'}, the way they do at closing. ${what}, he said, and the captain thought you'd like to see how a place looks when it's shut. ${two ? 'There was one table left.' : 'He put nothing down for the eggs.'}`,
      () => `${what}. ${n} took your arm outside the bakery and walked you round the block, in uniform, saying good morning to people. You went round ${two ? `twice, because that's how many it is now. Three times round, ${a} said, finishes at the station house` : `once, for the first one. ${A} goes by laps`}.`,
      () => `${n} sent you a calendar from the benevolent association, with ${two ? 'two days' : 'one day'} crossed off in red. ${what}. There's a page at the back for notes, and ${a}'d used it. It said “three”.`,
    ]);
  },
  choices: ({ w }, { s, h }) => {
    const n = cost(w, 150), clean = sideOf(h) === 'school', gs = givesFor(w, s), g = gs.find((y) => y.key === 'nobody' && !y.block) ?? gs.find((y) => y.key === 'own' && !y.block && y.subs?.length);
    return [
      ...(clean ? [] : [off('pay', `“For your trouble” (${money(n)})`, `${He(h)} forgets this one.`, short(w, n))]),
      ...(g ? [opt('man', '“Let me bring you somebody”', g.key === 'nobody' ? 'The boy who has been robbing your shops. It wipes the slate.' : `${g.subs![0].label} does a few weeks. It wipes the slate.`)] : []),
      opt('sorry', '(Presence) “It won\'t happen again”', 'It stays on the count, and he thinks better of you for saying so. It had better be true.'.replace('he thinks', `${he(h)} thinks`)),
      opt('shrug', '“It\'s a big city”', `It stays on the count. ${He(h)} thinks a good deal less of you.`),
    ];
  },
  auto: 'sorry',
  chosen: ({ c, w, rng }, { s, h, m }, k) => {
    const d = dealOf(w, s), a = he(h), A = He(h);
    if (!d) return NOT_TOLD;
    if (k === 'pay') {
      spend(w, cost(w, 150), `${callHim(h)}, for his trouble`.replace('his', his(h))); d.strikes = Math.max(0, d.strikes - 1); d.trust = lim(d.trust + 6);
      return telling(c, 'strike:pay', [
        () => `${A} counted it, and said it was a pleasure to deal with somebody who could count as well. That one's forgotten.`,
        () => `${A} asked what it was for. For the widows, you said. ${A} tore a page out of a small black book, and gave you the page.`,
        () => `It went into the drawer under the sandwiches. By the time the drawer was shut ${a} couldn't remember what you'd come about.`,
      ]);
    }
    if (k === 'man') { const gs = givesFor(w, s), g = gs.find((y) => y.key === 'nobody' && !y.block) ?? gs.find((y) => y.key === 'own' && !y.block && y.subs?.length); if (g) { const t = give(c, s, g.key, g.subs?.[0]?.key); d.strikes = Math.max(0, d.strikes - 1); return `${t} That one's off the count.`; } }
    if (k === 'sorry') {
      const good = rng.chance(lim(0.4 + skill(m.p, 'presence') * 0.03, 0.3, 0.95)); d.trust = lim(d.trust + (good ? 9 : 2));
      return good ? telling(c, 'strike:sorry', [
        () => `You said it plainly, and didn't explain. ${A} said most people explain. ${A} gave you half ${his(h)} sandwich.`,
        () => `${A} had you say it again, slower, and watched your hands while you did. Then ${a} walked you to the front door, past the desk, so that the sergeant would see you leave by it.`,
        () => `“It was stupid,” you said, “and it was ours.” Nobody had ever said "ours" in front of ${him(h)} before. ${A} wrote it down, to keep.`,
      ]) : telling(c, 'strike:sorry:no', [
        () => `${A} said ${a}'d heard that before, from a better class of liar.`,
        () => `“It won't happen again,” ${a} said, in your voice. ${A} does it quite well. The sergeant had to leave the room.`,
        () => `You got as far as “sorry”, and ${a} looked at the clock. There'd been an apology at nine and another at ten, ${a} said, and yours was the short one.`,
      ]);
    }
    d.trust = lim(d.trust - 9); m.p.rep.menace = Math.min(100, m.p.rep.menace + 1);
    const v = placesOn(w, m.o.id, s)[0];
    return telling(c, 'strike:shrug', [
      () => `“It is,” ${a} said. “I've got the bit you ${s.hoods.includes(m.p.hood) ? 'live' : 'make your money'} in.”`,
      !!v && (() => `${A} agreed that it was. Then ${a} had a man stand in ${v.name} until closing time, reading the notices on the wall.`),
      () => `${A} came round the desk and held the door for you. “Mind how you go in it,” ${a} said.`,
    ]);
  },
}, broken);

const OVER = new Station<Broken>('fp_over', {
  gone: { words: NOT_TOLD, ok: 'So be it' },
  title: ({ c }, { h }) => telling(c, 'over:t', [() => `${callHim(h)} has finished with you`, () => 'That was three']),
  words: ({ c, x }, { h, r }) => {
    const b = his(h), a = he(h), A = He(h);
    return `${broke(c, x, h, r)}. That was three. ${sideOf(h) === 'school' ? telling(c, 'over:school', [
      () => `${callHim(h)} came and took back ${b} hand, more or less. ${A} stood in your doorway and read out the addresses of everything you have on ${b} ground, in order, from memory, and then ${a} thanked you for your time.`,
      () => `A patrolman brought a letter, typed, with the carbon copy pinned to it. ${callHim(h)} was mistaken in you, and regrets it. Underneath is a list of everything you have on ${b} ground, with the opening hours.`,
    ]) : telling(c, 'over', [
      () => `This month's envelope came back in this month's Clarion, unopened, with the date written on it. ${A} hasn't said a word. ${A} knows where everything is, because you spent all that time telling ${him(h)}.`,
      () => `The sergeant who collects came in, looked at the envelope, and left it where it was. Then he paid for his coffee. In all this time he's never paid for a coffee.`,
      () => `${callHim(h)} stopped you on the pavement and shook hands, and ${a} never does. “It's been a pleasure,” ${a} said. “I've got all your addresses.”`,
    ])}`;
  },
  choices: ({ w }, { h, m }) => {
    const n = cost(w, 480), top = chair(w), tip = top && m.top ? policeCover(w, m.o.id) : 0;
    return [
      ...(sideOf(h) !== 'school' ? [off('amends', `Go and see ${him(h)}, with a bag (${money(n)})`, 'He may take it, and start again from nothing, at a higher price. He may take it and not start again.'.replace(/\bHe may\b/g, `${He(h)} may`), short(w, n))] : []),
      ...(tip > 0.5 ? [opt('above', 'Have a word with somebody above', `You've friends downtown. ${He(h)} could be found a precinct with more fresh air in it.`)] : []),
      opt('hard', '“Then we\'re strangers”', `Expect ${him(h)} at the door, and sooner than most.`),
    ];
  },
  auto: 'hard',
  chosen: ({ c, w, rng }, { s, h, m }, k) => {
    if (k === 'amends') {
      spend(w, cost(w, 480), `a bag for ${callHim(h)}`); h.wealth += cost(w, 480);
      if (rng.chance(lim(0.35 + skill(m.p, 'presence') * 0.02 + (has(h, 'greedy') ? 0.15 : 0), 0.3, 0.85))) { const t = termsFor(w, s, m.o); comeToTerms(c, s, m.o, Math.round((t.pay * 1.3) / 5) * 5, t.rules, 18); return `${He(h)} weighed the bag in one hand, like a melon. All right, ${he(h)} said. From the beginning, then, and a third more, and ${he(h)}'s got ${his(h)} eye on you. ${He(h)} pointed at which one.`; }
      return `${He(h)} took the bag. ${He(h)} thanked you for the bag. Then ${he(h)} had a man show you out by the front, past everybody.`;
    }
    if (k === 'above') { vacate(c, s, 'rotated'); fillSeat(c, s, 'appointed', true); touchHolds(); const n = holderOf(w, s); return `It took a lunch. ${callHim(h)} has been put in charge of the department's horses, of which there are nine. ${cap(house9(s))} has ${n ? `a Captain ${n.last}` : 'somebody else'} now, who's asked the sergeant what became of the last man, and been told.`; }
    return `You're one more door on the street now. ${callHim(h).replace('the captain', 'The captain')} has asked for the list of streets, and has yours in ${his(h)} own handwriting.`;
  },
}, broken);

export const CAPTAIN_LETTERS = [RAID, NEED, TERMS, NEWCAP, STRIKE, OVER];
