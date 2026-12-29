// What the player reads about the Department: the word before a raid, a captain who needs a face for the newspapers, the terms he
// offers, the count he keeps, the new man behind the desk, and a dead policeman. Registered at startup (see wire.ts). Each letter says
// plainly in its hints what a choice costs, and there is always one that costs nothing today.
import type { DecisionOption, ForceRule, Outfit, Person, Seat, Venue } from '../types';
import { yearOf } from '../calendar';
import { evOpt as opt, raise, registerSpecs, type EventSpec } from '../events';
import { allowWait } from '../directors/window';
import { has, isAlive, isInside, P, remember, skill, type Ctx } from '../world';
import { first, He, he, him, His, his, nm, numberWord } from '../text';
import { members } from '../outfits';
import { moveSentiment } from '../street';
import { addHeat, addOutfitHeat, casesAgainst } from '../law';
import { digInto, fillSeat, policeCover, pressCover, touchHolds, vacate } from '../seats';
import { registerWords } from '../talk/kit';
import { grantFavour } from '../favours';
import {
  answersFor, callHim, cap, chair, cost, dealOf, deskById, forceOf, handles, holderOf, house9, lim, me, mine, money, note, owes, placesOn, preOf, quirkOf, seePre, short, SIDE, sideOf,
  spend, trustIn, type Mine,
} from './kit';
import { comeToTerms, endTerms, felt, known, raidOn, RULE, strike, termsFor } from './precinct';
import { give, givesFor, handOver, keepCost, others, volunteers, whisper } from './collar';
import { answerHunt, bossGives, huntLine, huntOn, huntOpts, ours, theFallen } from './hunt';
import { RACE_SPECS } from './chair';

type X = Record<string, number | string>;
const seatIn = (c: Ctx, x: X): Seat | undefined => deskById(c.w, x.seat);
const captain = (c: Ctx, x: X): Person | undefined => { const s = seatIn(c, x); return s && holderOf(c.w, s); };
const off = (key: string, label: string, hint: string | undefined, why: string | undefined): DecisionOption => ({ key, label, hint, req: why, off: !!why });
const listed = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const gone = 'By the time you got to it there was a different man behind the desk, and he had not been told.';
const DAYS = ['Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const at = (x: X) => DAYS[Number(x.seat) % DAYS.length];

// ---------------------------------------------------------------- the word before a raid

const doorsOf = (c: Ctx, x: X): Venue[] => { const m = mine(c.w); return String(x.places).split(',').map(Number).map((id) => c.w.venues.find((v) => v.id === id)).filter((v): v is Venue => !!v && !!m && v.owner === m.o.id); };
const theirs = (c: Ctx, x: X): Outfit | undefined => { const s = seatIn(c, x), m = mine(c.w); return s && m ? others(c.w, s, m)[0] : undefined; };
/** A party or a barred door: whichever suits him better is the one he thinks of. */
const flair = (m: Mine): 'party' | 'bar' => (skill(m.p, 'nerve') > skill(m.p, 'presence') + 1 ? 'bar' : 'party');

const raidText = (c: Ctx, x: X): string => {
  const { w, rng } = c, s = seatIn(c, x), h = captain(c, x), m = mine(w), vs = doorsOf(c, x);
  if (!s || !h || !m || !vs.length) return 'There was talk of a raid, and then nobody came.';
  const names = listed(vs.map((v) => v.name)), day = at(x), d = dealOf(w, s), v = vs[0], it = vs.length === 1;
  const asked = Number(x.aimed) ? ` It wasn't ${his(h)} idea, by the way. Somebody's asked for this one.` : '';
  if (x.how === 'call') return rng.pick([
    `The telephone rang twice and stopped, and then it rang again, and it was ${callHim(h)}'s sergeant, eating something. ${cap(names)}, ${day}, at ten. A dozen men and a photographer. The captain is sorry about it, he said. Downtown has been at ${him(h)} for numbers, and somebody's door has to go in, and yours ${it ? 'is' : 'are'} nearest the house.${asked}`,
    `A boy brought a cake box from ${callHim(h)}'s wife. There was no cake in it. There was a laundry ticket with ${names} written on it, and ${day}, and "10 p.m.", in green ink. ${d ? `You pay this man on the first Friday, and he's coming anyway. In his view the ticket is what you pay for.`.replace('this man', has(h, 'proud') ? 'this man' : 'this man').replace("he's", `${he(h)}'s`).replace('In his view', `In ${his(h)} view`) : `${He(h)} thought you'd want to know.`}${asked}`,
    `${callHim(h).replace('the captain', 'The captain')} told ${his(h)} barber, who told your barber, who nearly had your ear off telling you. They're coming to ${names} on ${day}. ${He(h)}'d be obliged if the place didn't look like it had been expecting ${him(h)}. Last time somebody had left out sandwiches.${asked}`,
  ]);
  if (x.how === 'beat') {
    const { beat } = known(c, s), friend = trustIn(w, beat) >= 38 || (seePre(w, s).ring ?? 0) > w.day;
    return friend || rng.chance(0.6) ? rng.pick([
      `Patrolman ${beat.last} has been drinking your coffee for nothing since the spring. This morning ${he(beat)} put a dime on the counter and looked at it. “I'd paint ${v.name} on ${day},” ${he(beat)} said. “Get everybody out, so they don't breathe it.” Then ${he(beat)} took the dime back.${asked}`,
      `Patrolman ${beat.first} ${beat.last} came in for a pack of cigarettes and paid for it. ${He(beat)}'s never paid for anything on this street. ${He(beat)} said ${he(beat)}'d heard ${day} would be a good night to be somewhere else than ${names}, and asked after your mother.${asked}`,
      `“You didn't hear it from me,” said Patrolman ${beat.last}, who'd come in the front door in full uniform and said it across the whole bar. ${day}. ${cap(names)}. They've been told to bring the axes.${asked}`,
    ]) : `The woman who does the floors at ${house9(s)} lives over your cousin's shop. She says they had ${names} chalked up on the board this morning with a ring round ${it ? 'it' : 'them'}, and ${day}. She'd have rubbed it out, she says, but they count the chalk.${asked}`;
  }
  return rng.pick([
    `There's been a man selling pencils on ${v.street} for three days. He hasn't sold one, and he's wearing forty-dollar shoes. Two more have been sitting in a ${yearOf(w.day) < 1950 ? 'grey Ford' : 'van that says FLOWERS'} with the windows up. It's one of your places in ${w.hoods[v.hood].name}, and it's this week, and nobody can tell you which.${asked}`,
    `Somebody has been counting the men who go into your places. The girl at the newsstand watched him do it. His lips move, she says. ${callHim(h).replace('the captain', 'The captain')} of ${house9(s)} has asked for two wagons on ${day} and hasn't said what for.${asked}`,
    `The policeman on your corner didn't say good morning. He's said it every morning for a year, and today he looked at his boots. Something's coming in ${w.hoods[v.hood].name}, ${day} or near it, and he's embarrassed, and he won't be asked.${asked}`,
  ]);
};

const raidSpec: EventSpec = {
  title: (c, x) => (x.how === 'smell' ? c.rng.pick(['A man selling pencils', 'Two wagons for no reason', 'Somebody is coming this week']) : x.how === 'call' ? c.rng.pick(['The telephone rings twice', `${callHim(captain(c, x))} is sorry about it`]) : c.rng.pick(['A patrolman pays for his cigarettes', `Not a good night for ${doorsOf(c, x)[0]?.name ?? 'cards'}`])),
  text: raidText,
  options: (c, x) => {
    const { w } = c, s = seatIn(c, x), m = mine(w), h = captain(c, x), vs = doorsOf(c, x);
    if (!s || !m || !h || !vs.length) return [opt('let', 'Good')];
    if (x.how === 'smell') {
      const n = cost(w, 70);
      return [
        opt('shut', 'Shut everything for a week', 'You lose a week everywhere. They find locks.'),
        opt('move', 'Get the money out, and leave the lights on', 'They\'ll break the tables and take whoever is there. The cash is in your aunt\'s oven.'),
        off('ring', `Find out which one (${money(n)})`, 'If you know a clerk, or meet one.', short(w, n)),
        opt('let', '“Let them look”', `Whatever is on the tables is theirs, and the place is shut for a season.`),
      ];
    }
    const it = vs.length === 1, r = theirs(c, x), v0 = volunteers(w, m, 1)[0], f = flair(m), known1 = sideOf(h) !== 'school';
    const out: DecisionOption[] = [opt('clear', 'Clear it out', `They find coffee cups and a calendar. ${known1 ? `${He(h)} still needs an arrest, and will have to look somewhere.` : `${He(h)} will know somebody told you.`}`)];
    if (m.p.rank !== 'associate' && known1) out.push(off('leave', v0 ? `Leave ${him(h)} ${first(v0)} and a table` : 'Leave something to find', `${it ? 'The place' : 'One place'} is shut for a month${v0 ? `, and ${first(v0)} does about as long (${money(keepCost(w, v0))} for ${his(v0)} people)` : ''}. ${He(h)} gets ${his(h)} photograph, and owes you for it.`, v0 ? short(w, keepCost(w, v0)) : undefined));
    if (r && m.p.rank !== 'associate') out.push(opt('door', `Give ${him(h)} ${r.name} instead`, `They go through somebody else's door. If ${r.name} learn who sent them, they'll come and discuss it.`));
    out.push(f === 'party'
      ? opt('party', '(Presence) Hold a christening in there', `Forty aunts, a cake, and somebody from the paper. If it works, ${he(h)} won't go near a door of yours for most of a year. If it doesn't, it's a raid with aunts in it.`)
      : opt('bar', '(Nerve) Bar the door', 'Your men, and bats, and a door that opens inwards. Policemen get hurt, and the whole house remembers it. The street will too.'));
    out.push(opt('let', '“Let them come”', 'You lose what\'s on the tables, and the place, for a season.'));
    return out;
  },
  auto: () => 'clear',
  resolve: (c, x, k) => {
    const { w, rng } = c, s = seatIn(c, x), h = captain(c, x), m = mine(w), vs = doorsOf(c, x);
    if (!s || !m || !vs.length) return 'They came on the day, and looked at a place that wasn\'t yours any more, and went home.';
    if (!h) return 'The captain went before the wagons did. Whoever has the desk now doesn\'t know there was a list.';
    const p = preOf(w, s), d = dealOf(w, s), names = listed(vs.map((v) => v.name));
    const smell = x.how === 'smell', tip = x.how === 'call';
    const hit = (days: [number, number], arrest: number, tail = '') => { const b = raidOn(c, s, m.o, vs, { days, arrest }); return `${b.text}${tail}`; };
    if (k === 'clear') {
      p.need = lim(p.need - 10); if (d && tip) d.trust = lim(d.trust - 3);
      return rng.pick([
        `They took the door off ${names} at ten sharp and found eleven coffee cups, still warm, and a calendar with the date circled. The photographer took a picture of the calendar.`,
        `By nine there was nothing in ${names} but chairs. ${callHim(h).replace('the captain', 'The captain')} stood in the middle of the floor for some time. A man in the corner was reading a prayer book, upside down.`,
        `They found your uncle asleep in ${vs[0].name}, with a hat over his face, and spent an hour looking for something to charge him with. He'd like it known that he slept through the axes.`,
      ]);
    }
    if (k === 'leave') {
      const v0 = volunteers(w, m, 1)[0], v = vs.slice().sort((a, b) => a.tier - b.tier)[0], trust = d?.trust ?? 0;
      if (v0) { const n = keepCost(w, v0); spend(w, n, `${nm(v0)}'s people, while ${he(v0)} is away`); v0.prisonUntil = w.day + rng.int(26, 48); w.metrics.arrests++; remember(w, v0.id, m.p.id, { kind: 'debt', act: 'looked_after_inside', w: 7 }); }
      raidOn(c, s, m.o, [v], { days: [20, 38], arrest: 0, staged: true });
      p.need = lim(p.need - 34); if (d) { d.trust = lim(d.trust + 12 * (1 - trust / 130)); d.gave = w.day; d.men = (d.men ?? 0) + 1; }
      if (!owes(w, h)) grantFavour(c, m.p, h, 'small', 'left something for his men to find');
      return `${v0 ? `${first(v0)} was dealing solitaire when they came in. ${He(v0)}'d been told to look surprised, and overdid it.` : 'There was a roulette wheel in the middle of the room with a bow on it, practically.'} ${callHim(h).replace('the captain', 'The captain')} had ${his(h)} photograph taken with one foot on ${v.name}'s only decent table. ${He(h)} was so pleased with it that ${he(h)} sent you a print.`;
    }
    if (k === 'door') {
      const r = theirs(c, x);
      if (!r) return 'There was nobody else to give him.'.replace('him', him(h));
      const t = handOver(c, s, m, r);
      return `${t}`;
    }
    if (k === 'party') {
      const ch = lim(0.32 + skill(m.p, 'presence') * 0.024 + Math.max(0, pressCover(w, m.o.id)) * 0.2 + (has(m.p, 'familyman') ? 0.05 : 0), 0.3, 0.9);
      if (rng.chance(ch)) {
        p.shy = w.day + 260; p.need = lim(p.need + 8); if (d) d.trust = lim(d.trust - 14);
        remember(w, h.id, m.p.id, { kind: 'slight', act: 'made_a_fool_of', w: 13 });
        for (const hd of s.hoods) moveSentiment(w, hd, m.o.id, 1.5, 0);
        return `${callHim(h).replace('the captain', 'The captain')} came through the door of ${vs[0].name} with an axe, behind ${numberWord(rng.int(9, 14))} men, and into the christening of a baby called Rosalie. There was a cake. There was a priest. Forty women stopped talking at once, which nobody there had ever heard before. The man from the Clarion got it all, the axe and the baby in one picture. They've got it pinned up in every other precinct in the city.`;
      }
      return hit([60, 110], 0.8, ` The christening was going well until somebody's aunt sat on the lever and the wheel came up out of the floor. The baby was borrowed. The mother wants it back, and wants paying.`);
    }
    if (k === 'bar') {
      const ch = lim(0.34 + skill(m.p, 'nerve') * 0.026, 0.3, 0.85);
      felt(c, s, m.o.id, 12);
      m.p.rep.menace = Math.min(100, m.p.rep.menace + 4);
      for (const v of vs) { moveSentiment(w, v.hood, m.o.id, -0.5, 3); }
      if (rng.chance(ch)) { addHeat(m.p, 8); addOutfitHeat(m.o, 5); return `They got the door open as far as the chain. After that it was bats and knees, down a flight of eleven steps, in the dark. ${numberWord(rng.int(2, 5)).replace(/^./, (y) => y.toUpperCase())} policemen went to St. Vincent's and one went to a dentist. ${cap(names)} opened again on Saturday. ${callHim(h).replace('the captain', 'The captain')} has had the names of everybody who was there written on the blackboard, and has given orders that it isn't to be wiped.`; }
      const hurt = members(w, m.o).filter((q) => q.id !== m.p.id && !isInside(w, q) && (q.rank === 'soldier' || q.rank === 'associate')).sort((a, b) => a.standing - b.standing)[0];
      if (hurt) { hurt.health = Math.max(12, hurt.health - 40); hurt.prisonUntil = w.day + rng.int(60, 120); w.metrics.arrests++; }
      return hit([60, 120], 0.7, ` The chain held. The hinges didn't.${hurt ? ` ${nm(hurt)} was carried out on the door.` : ''}`);
    }
    if (k === 'shut') {
      const all = w.venues.filter((v) => answersFor(w, m, v) && s.hoods.includes(v.hood) && v.racket);
      for (const v of all) v.closedUntil = Math.max(v.closedUntil ?? 0, w.day + 8);
      p.need = lim(p.need - 6);
      return `You sent everybody home for a week with a story about gas. They came on ${at(x)} with two wagons and walked round ${names}, rattling the handles. One of them left a card.`;
    }
    if (k === 'move') {
      for (const v of vs) v.stash = 0;
      const b = raidOn(c, s, m.o, vs, { days: [25, 60], arrest: 0.7 });
      return `${b.text} There was forty cents in the till. The rest was in your aunt's oven, and she'd forgotten, and turned it on. You got most of it.`;
    }
    if (k === 'ring') {
      spend(w, cost(w, 70), 'a clerk at the precinct');
      if (rng.chance(lim(0.4 + skill(m.p, 'cunning') * 0.02 + Math.max(0, policeCover(w, m.o.id, s.hoods[0])) * 0.3, 0.3, 0.92))) { raise(c, 'fp_raid', { ...x, how: 'beat' }, true); return `There's a clerk at ${house9(s)} with a bad tooth and no money for it. It's ${names}, he said, with his hand against his face.`; }
      return hit([30, 80], 0.55, ` The clerk you paid had given you the address of his own brother-in-law, whom he can't stand.`);
    }
    return hit([30, 85], 0.5, d ? ` ${callHim(h).replace('the captain', 'The captain')} sent word that ${he(h)}'d asked them to be careful of the bar.` : '');
  },
};

// ---------------------------------------------------------------- he needs a face

const needSpec: EventSpec = {
  title: (c, x) => c.rng.pick([`${callHim(captain(c, x))} needs a face`, `${callHim(captain(c, x))} is short`, 'Something for downtown']),
  text: (c, x) => {
    const { w, rng } = c, s = seatIn(c, x), h = captain(c, x);
    if (!s || !h) return gone;
    const front = sideOf(h) === 'front', d = dealOf(w, s);
    return rng.pick([
      `${callHim(h)} had the chair next to yours at the barber's, with a hot towel over ${his(h)} face, so that nobody could say the two of you had been seen talking. ${He(h)} said through the towel that downtown had rung ${him(h)} twice this week. ${cap(house9(s))} has the worst numbers in the borough. “I don't need a big one,” said the towel. “I need one with a face.”`,
      `${callHim(h)} ${quirkOf(h)}. ${He(h)} told you so at some length, on a bench by the river, before ${he(h)} got to it. ${front ? `The Ledger is doing a page on the ten best captains, with photographs, and ${he(h)} is eleventh.` : `The commissioner has a chart on his wall now, and ${house9(s)} is the short bar at the end.`} ${He(h)} needs an arrest, and ${he(h)}'d sooner it came from you than have to go out and look.`,
      `A sergeant brought you ${callHim(h)}'s regards and wouldn't sit down. The captain's in trouble with his numbers. He's too proud to ask, so he'd sent the sergeant, who isn't. ${d ? `“He's never asked for much,” the sergeant said, “considering.”` : `“He'd remember it,” the sergeant said. “He's got a terrible memory for the other thing.”`}`.replace(/\bhis numbers\b/, `${his(h)} numbers`).replace(/\bHe's too proud\b/, `${He(h)}'s too proud`).replace(/so he'd sent/, `so ${he(h)}'d sent`),
    ]);
  },
  options: (c, x) => {
    const { w } = c, s = seatIn(c, x), h = captain(c, x), m = mine(w);
    if (!s || !h || !m) return [opt('no', 'Forget it')];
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
  auto: (c, x) => { const s = seatIn(c, x), g = s && givesFor(c.w, s).find((y) => y.key === 'nobody'); return g && !g.block ? 'nobody' : 'no'; },
  resolve: (c, x, k) => {
    const { w, rng } = c, s = seatIn(c, x), h = captain(c, x), m = mine(w);
    if (!s || !h || !m) return gone;
    if (k !== 'no') { const g = givesFor(w, s).find((y) => y.key === k); if (g && !g.block) return give(c, s, k, g.subs?.[0]?.key); }
    const d = dealOf(w, s); if (d) d.trust = lim(d.trust - 13);
    // he finds one himself, and he starts with the addresses he knows
    const near = members(w, m.o).filter((q) => q.id !== m.p.id && s.hoods.includes(q.hood) && (q.rank === 'associate' || q.rank === 'soldier') && !isInside(w, q) && q.houseId !== m.p.houseId);
    const who = near.length && rng.chance(0.35) ? rng.pick(near) : undefined;
    preOf(w, s).need = lim(preOf(w, s).need - (who ? 30 : 6));
    if (who) { who.prisonUntil = w.day + rng.int(40, 100); w.metrics.arrests++; return `${callHim(h).replace('the captain', 'The captain')} said of course, of course, and got ${his(h)} hat. Two days later they picked up ${nm(who)} for spitting. ${He(who)}'s doing ${numberWord(Math.max(2, Math.round((who.prisonUntil - w.day) / 30.4)))} months. It was a face, and it was handy.`; }
    return rng.pick([`${He(h)} said of course, of course, and got ${his(h)} hat. ${He(h)} left the bill.`, `“No, no,” ${he(h)} said, “forget I asked.” People say that when they're writing it down.`]);
  },
};

// ---------------------------------------------------------------- terms

const wontHave = (rules: ForceRule[]) => rules.filter((r) => r !== 'season').map((r) => RULE[r].wont.charAt(0).toLowerCase() + RULE[r].wont.slice(1)).join(' And ');
const termsSpec: EventSpec = {
  title: (c, x) => (captain(c, x) && sideOf(captain(c, x)!) === 'school' ? `${callHim(captain(c, x))} will not sit down` : c.rng.pick([`${callHim(captain(c, x))} sends compliments`, `What ${callHim(captain(c, x))} takes`, 'A captain likes the neighbourhood'])),
  text: (c, x) => {
    const { w, rng } = c, s = seatIn(c, x), h = captain(c, x), m = mine(w);
    if (!s || !h || !m) return gone;
    const t = termsFor(w, s, m.o), n = placesOn(w, m.o.id, s).filter((v) => answersFor(w, m, v)).length, side = sideOf(h);
    const has1 = n === 1 ? 'a place' : `${numberWord(Math.max(2, n))} places`, sore = (w.force?.sore[m.o.id] ?? 0) > 20 ? ` There's something on the price for what happened to one of ${his(h)} men. ${He(h)} didn't bring it up. ${He(h)} put it on the bill.` : '';
    if (side === 'school') return rng.pick([
      `${callHim(h)} of ${house9(s)} came ${him(h) === 'her' ? 'herself' : 'himself'}, in uniform, at noon, and wouldn't sit. ${He(h)} doesn't take money, ${he(h)} said, so that needn't come up. ${He(h)} knows you've ${has1} on ${his(h)} ground, and ${he(h)} hasn't the men to shut ${n === 1 ? 'it' : 'them'} this year. So ${he(h)}'d come to say what ${he(h)} won't have. ${cap(wontHave(t.rules))} As long as ${he(h)} doesn't have it, ${he(h)}'s got other people to see first.`,
      `There was a new hat on your counter, and ${callHim(h)} was under it. ${He(h)} ${quirkOf(h)}. ${He(h)} was very civil. ${He(h)} had walked past ${has1} of yours that morning and counted the customers, and ${he(h)} told you the number. “I can't close you all,” ${he(h)} said. “I can choose who's first.” Then ${he(h)} told you what puts a man first. ${cap(wontHave(t.rules))}`,
    ]);
    if (side === 'front') return `${callHim(h)} received you in front of a photograph of ${him(h) === 'her' ? 'herself' : 'himself'} shaking hands with a governor. ${He(h)} ${quirkOf(h)}. Money's all right, ${he(h)} said, ${money(t.pay)} a month would cover ${his(h)} expenses, but any fool can bring money. What ${he(h)}'d like is an arrest every half-year, with a face people will recognise, and ${he(h)}'d like to be told beforehand so ${he(h)} can get a haircut. ${wontHave(t.rules) ? `And ${wontHave(t.rules)}` : ''}${sore}`;
    return rng.pick([
      `A sergeant came with ${callHim(h)}'s compliments and a list. The captain has noticed ${has1} of yours on ${his(h)} ground. The captain likes a lively neighbourhood. ${He(h)} thinks ${money(t.pay)} a month would help ${him(h)} go on liking it, first Friday, inside a Clarion. Not a Ledger. ${He(h)} can't be seen with a Ledger. And ${wontHave(t.rules)}${sore}`,
      `${callHim(h)} was eating clams, and had you wait while ${he(h)} finished. ${He(h)} ${quirkOf(h)}. Then ${he(h)} wiped ${his(h)} hands one finger at a time and wrote ${money(t.pay)} on the tablecloth, and "monthly", and poured wine on it. That was the price. The rest ${he(h)} said out loud. ${cap(wontHave(t.rules))}${sore}`,
      `“I'm not a greedy man,” said ${callHim(h)}, and then ${he(h)} told you what ${his(h)} brother-in-law gets in the next precinct. ${money(t.pay)} a month, ${he(h)} thought, for ${has1}. For that the telephone rings before the wagons go. ${cap(wontHave(t.rules))} ${He(h)} said it twice, the second time without smiling.${sore}`,
    ]).replace("I'm not a greedy man", h.sex === 'f' ? "I'm not a greedy woman" : "I'm not a greedy man");
  },
  options: (c, x) => {
    const { w } = c, s = seatIn(c, x), h = captain(c, x), m = mine(w);
    if (!s || !h || !m) return [opt('later', 'Never mind')];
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
  auto: (c, x) => (captain(c, x) && sideOf(captain(c, x)!) === 'school' ? 'take' : 'later'),
  resolve: (c, x, k) => {
    const { w, rng } = c, s = seatIn(c, x), h = captain(c, x), m = mine(w);
    if (!s || !h || !m) return gone;
    const t = termsFor(w, s, m.o), side = sideOf(h), trust = 34 + Math.min(12, trustIn(w, h) * 0.2);
    preOf(w, s).met = true;
    const seal = (pay: number, rules: ForceRule[], tr: number) => { comeToTerms(c, s, m.o, pay, rules, tr); if (!m.top) m.p.standing = Math.min(100, m.p.standing + 2); };
    if (side === 'school') {
      if (k === 'take') { seal(0, t.rules, trust); return `${He(h)} looked at you to see if you were being funny. Then ${he(h)} shook hands, once, and wiped it on ${his(h)} coat. ${He(h)} hasn't been back. You've noticed that the wagons go past your door and stop at the next one.`; }
      if (k === 'try') {
        if (rng.chance(0.1 + skill(m.p, 'cunning') * 0.006)) { h.traits = h.traits.filter((q) => q !== 'honest'); if (!has(h, 'crooked')) h.traits.push('crooked'); seal(Math.max(20, Math.round(cost(w, 90) / 5) * 5), t.rules, 40); return `${He(h)} looked at it for so long that you had time to be sorry. Then ${he(h)} asked if it was true about the schools, that the good ones cost that much. ${He(h)}'s got three. You could see ${him(h)} doing the sum. ${He(h)} put the envelope in ${his(h)} hat.`; }
        remember(w, h.id, m.p.id, { kind: 'slight', act: 'offered_bribe', w: 14 }); addHeat(m.p, 5); preOf(w, s).aim = { at: m.o.id, until: w.day + 160 };
        return `${He(h)} picked it up by one corner and put it in the poor box at St. Brendan's, in front of eleven people, and told Father Quill who it was from. The ladies of the altar society have been smiling at you. ${cap(house9(s))} has not.`;
      }
      return `“Bear it in mind,” ${he(h)} said, and wrote something down, and bore it out of the door with ${him(h)}.`;
    }
    if (k === 'take') { seal(t.pay, t.rules, trust); return rng.pick([`You shook on it. ${His(h)} hand was warm and had a great many rings on it for a policeman. ${He(h)} told you where to have lunch.`, `${He(h)} said that was settled, then, and asked after your mother by name. You'd never told ${him(h)} her name.`, `The first one went in a Clarion, between the racing and the deaths. The sergeant who took it read the racing on the way back.`]); }
    if (k === 'haggle') {
      const ch = lim(0.24 + skill(m.p, 'acumen') * 0.024 + skill(m.p, 'presence') * 0.008, 0.2, 0.85), less = Math.max(10, Math.round((t.pay * 0.75) / 5) * 5);
      if (rng.chance(ch)) { seal(less, t.rules, trust); return `You said you had a brother-in-law too. ${callHim(h).replace('the captain', 'The captain')} laughed until ${he(h)} had to hold the table. ${money(less)}. ${He(h)} says you're a thief, and says it warmly.`; }
      if (rng.chance(0.18)) { preOf(w, s).met = true; return `${He(h)} put ${his(h)} hat on. ${He(h)} said that in twenty-six years nobody had ever asked ${him(h)} for a discount, and that ${he(h)}'d like to go home and tell ${his(h)} wife. You can go and see ${him(h)} again. ${He(h)}'ll enjoy that.`.replace('his wife', h.sex === 'f' ? 'her husband' : 'his wife').replace('her wife', 'her husband'); }
      seal(t.pay, t.rules, trust - 8); return `${He(h)} let you talk. When you'd finished ${he(h)} said ${money(t.pay)}, in the same voice as before, and you paid it. ${He(h)}'s told the sergeants. One of them called you "sport".`;
    }
    if (k === 'arrests') { const pay = Math.max(10, Math.round((t.pay * 0.5) / 5) * 5); seal(pay, [...t.rules.filter((r) => r !== 'season'), 'season'], trust + 3); return `${He(h)} thought about it. ${He(h)} had a cousin in the Front Page crowd who'd been made inspector that way. ${money(pay)}, then, and a face by the summer. “Somebody ugly,” ${he(h)} said. “They like them ugly.”`; }
    return `${He(h)} said there was no hurry in the world. The sergeant counted your windows on the way out.`;
  },
};

// ---------------------------------------------------------------- a new man behind the desk

const leftHow = (old: Person | undefined, s: Seat | undefined, year: number): string => {
  const how = s?.history[s.history.length - 1]?.how;
  if (!old) return 'The old captain has gone.';
  if (!isAlive(old)) return `${callHim(old)} is dead. There were a lot of flowers, and some of them were from people ${he(old)} had arrested.`;
  if (how === 'retired') return `${callHim(old)} has retired to a boat that nobody can work out how ${he(old)} paid for.`;
  if (how === 'resigned') return `${callHim(old)} has resigned for ${his(old)} health, which was fine until the newspapers started asking about it.`;
  if (how === 'jailed') return `${callHim(old)} is in a cell, on the wrong side of a door ${he(old)} used to have the key to.`;
  return `${callHim(old)} has been moved, ${year < 1960 ? 'to the mounted squad, and has never been on a horse' : 'to a desk in Records with no window'}.`;
};
/** How he went, when somebody had a hand in it (moves.ts, chair.ts). */
const sent = (c: Ctx, x: X, old: Person | undefined): string | undefined => {
  const { w } = c, o = x.by !== undefined && x.by !== '' ? w.outfits[Number(x.by)] : undefined, you = !!o && o.id === mine(w)?.o.id, n = callHim(old).replace('the captain', 'The captain');
  if (x.how === 'race') return `The new commissioner has been moving his friends in. ${n} has a precinct across the river now, and is said to miss the restaurants.`;
  if (x.how === 'tale') return `${n} is up on charges, and has a lawyer, and the lawyer has a cough.`;
  if (x.how === 'papers') return o && !you ? `${n} was in the Clarion with a boat, and has resigned. It was ${o.name} who paid for the photograph.` : `${n} was in the newspapers, and has resigned.`;
  if (x.how === 'moved' && o) return you ? `${n} has gone, as arranged. There was a small cake.` : `${n} has been moved, and it was ${o.name} who asked for it. They have a friend at City Hall. You had a friend at ${house9(seatIn(c, x)!)}.`;
  return undefined;
};
const newcapSpec: EventSpec = {
  title: (c, x) => { const s = seatIn(c, x), h = captain(c, x); return s && h ? (h.sex === 'f' ? `A new captain in ${house9(s)}` : `A new man in ${house9(s)}`) : 'A new captain'; },
  text: (c, x) => {
    const { w } = c, s = seatIn(c, x), h = captain(c, x), old = P(w, x.old === '' ? undefined : Number(x.old));
    if (!s || !h) return gone;
    const from = x.from !== undefined && x.from !== '' ? deskById(w, x.from) : undefined, knew = from && x.by !== '' && x.by !== undefined ? w.outfits[Number(x.by)] : undefined;
    return `${sent(c, x, old) ?? leftHow(old, s, yearOf(w.day))} ${h.sex === 'f' ? `The new captain is a woman, ${callHim(h)}, and she's with ${SIDE[sideOf(h)].name}.` : `The new man is ${callHim(h)}, ${SIDE[sideOf(h)].one}.`} ${from ? `${He(h)} used to have ${house9(from)}${knew && knew.id !== mine(w)?.o.id ? `, and was very comfortable there with ${knew.name}` : ''}.` : ''} ${He(h)} ${quirkOf(h)}. ${Number(x.had) ? `What you had with ${old ? `Captain ${old.last}` : 'the last one'}, you had with ${old ? him(old) : 'him'}. The new one's found the ledger, and knows to the dollar what it was.` : `${He(h)} hasn't met anybody yet. ${He(h)}'s walked the whole precinct twice, on foot, looking up at the windows.`}`;
  },
  options: (c, x) => {
    const { w } = c, h = captain(c, x), n = cost(w, 90);
    if (!h) return [opt('wait', 'Wait')];
    return [
      off('card', `Send ${him(h)} a basket of fruit (${money(cost(w, 25))})`, `${He(h)}'ll know what it means, and tell you what ${he(h)} wants.`, short(w, cost(w, 25))),
      off('look', `Find out about ${him(h)} first (${money(n)})`, `What ${he(h)} drinks, who ${he(h)} owes, and whether there's anything under the bed.`, short(w, n)),
      opt('wait', `Let ${him(h)} come to you`, 'It looks better. It also takes longer, and he has to raid somebody in the meantime.'.replace('he has', `${he(h)} has`)),
    ];
  },
  auto: () => 'wait',
  resolve: (c, x, k) => {
    const { w } = c, s = seatIn(c, x), h = captain(c, x), m = mine(w);
    if (!s || !h || !m) return gone;
    if (k === 'card') { spend(w, cost(w, 25), 'a basket of fruit'); preOf(w, s).met = true; raise(c, 'fp_terms', { seat: s.id }, true); return sideOf(h) === 'school' ? `The fruit came back with one pear missing and a dime taped to the handle, for the pear. Then ${he(h)} came.` : `${He(h)} sent the basket back empty, with a note to say the peaches had been excellent.`; }
    if (k === 'look') { spend(w, cost(w, 90), `asking about ${callHim(h)}`); const t = digInto(c, m.p, s); return `${t} ${SIDE[sideOf(h)].lives}`; }
    return `You let ${him(h)} walk. ${He(h)}'s bought an apple from every fruit stand in the precinct so far, and paid.`;
  },
};

// ---------------------------------------------------------------- he keeps count

const strikeSpec: EventSpec = {
  title: (c, x) => (Number(x.n) >= 2 ? `${callHim(captain(c, x))} has two fingers up` : `${callHim(captain(c, x))} is counting`),
  text: (c, x) => {
    const { w, rng } = c, s = seatIn(c, x), h = captain(c, x), r = RULE[x.rule as ForceRule];
    if (!s || !h || !r) return gone;
    const what = x.what ? `${r.broke}: ${String(x.what)}` : r.broke, two = Number(x.n) >= 2;
    return rng.pick([
      `${what}. ${callHim(h)} had you brought to ${house9(s)} by the back stairs and left you on a bench for an hour beside a man who thought he was a tram. Then ${he(h)} held up ${two ? 'two fingers' : 'one finger'}. That was all ${he(h)} did. ${two ? 'There are three on the hand that matters.' : `${He(h)} went back to ${his(h)} egg.`}`,
      `“What did I say?” said ${callHim(h)}. “What was the one thing I said?” ${what}. ${He(h)}'d said it with wine, and ${he(h)}'d said it without, and now there were people from downtown asking ${him(h)} about it in ${his(h)} own office. ${two ? `That's twice. ${He(h)} doesn't have a word for three.` : `That's once.`}`,
    ]);
  },
  options: (c, x) => {
    const { w } = c, h = captain(c, x), s = seatIn(c, x), m = mine(w);
    if (!h || !s || !m) return [opt('shrug', 'Let it go')];
    const n = cost(w, 150), clean = sideOf(h) === 'school', gs = givesFor(w, s), g = gs.find((y) => y.key === 'nobody' && !y.block) ?? gs.find((y) => y.key === 'own' && !y.block && y.subs?.length);
    return [
      ...(clean ? [] : [off('pay', `“For your trouble” (${money(n)})`, `${He(h)} forgets this one.`, short(w, n))]),
      ...(g ? [opt('man', '“Let me bring you somebody”', g.key === 'nobody' ? 'The boy who has been robbing your shops. It wipes the slate.' : `${g.subs![0].label} does a few weeks. It wipes the slate.`)] : []),
      opt('sorry', '(Presence) “It won\'t happen again”', 'It stays on the count, and he thinks better of you for saying so. It had better be true.'.replace('he thinks', `${he(h)} thinks`)),
      opt('shrug', '“It\'s a big city”', `It stays on the count. ${He(h)} thinks a good deal less of you.`),
    ];
  },
  auto: () => 'sorry',
  resolve: (c, x, k) => {
    const { w, rng } = c, s = seatIn(c, x), h = captain(c, x), m = mine(w), d = dealOf(w, s);
    if (!s || !h || !m || !d) return gone;
    if (k === 'pay') { spend(w, cost(w, 150), `${callHim(h)}, for his trouble`.replace('his', his(h))); d.strikes = Math.max(0, d.strikes - 1); d.trust = lim(d.trust + 6); return `${He(h)} put the finger down. ${He(h)} said it was a pleasure to deal with somebody who could count as well.`; }
    if (k === 'man') { const gs = givesFor(w, s), g = gs.find((y) => y.key === 'nobody' && !y.block) ?? gs.find((y) => y.key === 'own' && !y.block && y.subs?.length); if (g) { const t = give(c, s, g.key, g.subs?.[0]?.key); d.strikes = Math.max(0, d.strikes - 1); return `${t} The finger's gone down.`; } }
    if (k === 'sorry') { const good = rng.chance(lim(0.4 + skill(m.p, 'presence') * 0.03, 0.3, 0.95)); d.trust = lim(d.trust + (good ? 9 : 2)); return good ? `You said it plainly, with your hat in your hands. ${He(h)} said ${he(h)}'d had captains lie to ${him(h)} in that chair for less. ${He(h)} gave you half the egg.` : `${He(h)} said ${he(h)}'d heard that before, from a better class of liar.`; }
    d.trust = lim(d.trust - 9); m.p.rep.menace = Math.min(100, m.p.rep.menace + 1);
    return `“It is,” ${he(h)} said. “I've got the bit you live in.”`;
  },
};

const overSpec: EventSpec = {
  title: (c, x) => `${callHim(captain(c, x))} sends it back`,
  text: (c, x) => {
    const { w } = c, s = seatIn(c, x), h = captain(c, x), r = RULE[x.rule as ForceRule];
    if (!s || !h || !r) return gone;
    return `${x.what ? `${r.broke}: ${String(x.what)}` : r.broke}. That was three. ${sideOf(h) === 'school' ? `${callHim(h)} came and took back ${his(h)} hand, more or less. ${He(h)} stood in your doorway and read out the addresses of everything you have on ${his(h)} ground, in order, from memory, and then ${he(h)} thanked you for your time.` : `This month's envelope came back in this month's Clarion, unopened, with the date written on it. ${He(h)} hasn't said a word. ${He(h)} doesn't need to. ${He(h)} knows where everything is, because you spent all that time telling ${him(h)}.`}`;
  },
  options: (c, x) => {
    const { w } = c, h = captain(c, x), n = cost(w, 480), top = chair(w), tip = top && mine(w)?.top ? policeCover(w, mine(w)!.o.id) : 0;
    if (!h) return [opt('hard', 'So be it')];
    return [
      ...(sideOf(h) !== 'school' ? [off('amends', `Go and see ${him(h)}, with a bag (${money(n)})`, 'He may take it, and start again from nothing, at a higher price. He may take it and not start again.'.replace(/\bHe may\b/g, `${He(h)} may`), short(w, n))] : []),
      ...(tip > 0.5 ? [opt('above', 'Have a word with somebody above', `You've friends downtown. ${He(h)} could be found a precinct with more fresh air in it.`)] : []),
      opt('hard', '“Then we\'re strangers”', `Expect ${him(h)} at the door, and sooner than most.`),
    ];
  },
  auto: () => 'hard',
  resolve: (c, x, k) => {
    const { w, rng } = c, s = seatIn(c, x), h = captain(c, x), m = mine(w);
    if (!s || !h || !m) return gone;
    if (k === 'amends') {
      spend(w, cost(w, 480), `a bag for ${callHim(h)}`); h.wealth += cost(w, 480);
      if (rng.chance(lim(0.35 + skill(m.p, 'presence') * 0.02 + (has(h, 'greedy') ? 0.15 : 0), 0.3, 0.85))) { const t = termsFor(w, s, m.o); comeToTerms(c, s, m.o, Math.round((t.pay * 1.3) / 5) * 5, t.rules, 18); return `${He(h)} weighed the bag in one hand, like a melon. All right, ${he(h)} said. From the beginning, then, and a third more, and ${he(h)}'s got ${his(h)} eye on you. ${He(h)} pointed at which one.`; }
      return `${He(h)} took the bag. ${He(h)} thanked you for the bag. Then ${he(h)} had a man show you out by the front, past everybody.`;
    }
    if (k === 'above') { vacate(c, s, 'rotated'); fillSeat(c, s, 'appointed', true); touchHolds(); const n = holderOf(w, s); return `It took a lunch. ${callHim(h)} has been put in charge of the department's horses, of which there are nine. ${cap(house9(s))} has ${n ? `a Captain ${n.last}` : 'somebody else'} now, who's asked the sergeant what became of the last man, and been told.`; }
    void strike;
    return `You're one more door on the street now. ${callHim(h).replace('the captain', 'The captain')} has asked for the list of streets, and has yours in ${his(h)} own handwriting.`;
  },
};

// ---------------------------------------------------------------- people have noticed

const whisperSpec: EventSpec = {
  title: (c) => c.rng.pick(['You have been lucky', 'Somebody has been counting']),
  text: (c) => {
    const { w, rng } = c, m = mine(w);
    if (!m) return 'There was some talk, and it passed.';
    const q = members(w, m.o).filter((y) => y.id !== m.p.id && !isInside(w, y) && (y.rank === 'capo' || y.rank === 'soldier' || y.rank === 'consigliere')).sort((a, b) => skill(b, 'cunning') - skill(a, 'cunning'))[0];
    const who = q ? nm(q) : 'Somebody at the end of the table';
    return rng.pick([
      `${who} has a head for figures, and has been using it. Since last year the police have been through this one's door, and that one's, and never yours. ${q ? He(q) : 'He'} said it over the coffee, smiling, with ${q ? his(q) : 'his'} spoon going round and round. “Some people,” ${q ? he(q) : 'he'} said, “they've got a saint.” Everybody laughed. Everybody looked at you to see how you did it.`,
      `Nobody's said it to you. Your cousin heard it at the barber's. The police always seem to know where to find other people, and a man at the barber's was wondering out loud who they get it from. He said your name, and then he said he was only talking. ${who} was in the next chair.`,
    ]);
  },
  options: (c) => {
    const { w } = c, m = mine(w), t = m && Object.keys(w.force?.pre ?? {}).some((k) => { const s = deskById(w, k); return !!dealOf(w, s); });
    return [
      opt('pinch', 'Get arrested', 'Five or six weeks in a cell, for something small. There\'s no better reference.'),
      opt('laugh', '(Presence) “Sure. Me and the commissioner”', 'If they laugh with you, it\'s over for a while. If they don\'t, they\'ll remember you tried.'),
      ...(t ? [opt('pay', '“I pay a captain. Ask him what it costs”', 'It\'s true, and it answers the question. It also tells the whole table you have one.')] : []),
      opt('quiet', 'Say nothing', 'It may die down, if you give nobody else to the police for a while.'),
    ];
  },
  auto: () => 'quiet',
  resolve: (c, _x, k) => {
    const { w, rng } = c, m = mine(w), f = forceOf(w);
    if (!m) return;
    const boss = P(w, m.o.boss), n = f.whisper ?? 0;
    if (k === 'pinch') { f.whisper = 0; const s = deskById(w, Object.keys(f.pre)[0]); addHeat(m.p, 3); m.p.prisonUntil = w.day + rng.int(32, 46); w.metrics.arrests++; m.p.standing = Math.min(100, m.p.standing + 2); void s; return `You hit a policeman's horse with a newspaper, on purpose, in front of the policeman. It's five weeks on Halloran Island. The food is what you'd think. The whole table came to see you off, and the one who can count brought a salami, and wouldn't look at you.`; }
    if (k === 'laugh') {
      if (rng.chance(lim(0.3 + skill(m.p, 'presence') * 0.03 + m.p.standing / 300 - n / 300, 0.15, 0.9))) { f.whisper = n * 0.3; return `“Sure,” you said, “me and the commissioner. He does my ironing.” It wasn't much of a joke. You were lucky in who laughed first.`; }
      f.whisper = n + 6; if (boss && boss.id !== m.p.id && isAlive(boss)) remember(w, boss.id, m.p.id, { kind: 'slight', act: 'talks_to_police', w: 9 });
      return `Nobody laughed. Somebody asked for the sugar. ${boss && boss.id !== m.p.id ? `${nm(boss)} heard about it by supper.` : ''}`.trim();
    }
    if (k === 'pay') {
      f.whisper = n * 0.15; m.p.standing = Math.min(100, m.p.standing + 2);
      if (boss && boss.id !== m.p.id && isAlive(boss)) remember(w, boss.id, m.p.id, { kind: 'esteem', act: 'brought_word', w: 6 });
      return `They were quiet, and then they all wanted to know how much. By Friday three men you hardly know had asked if your captain could do something about a parking ticket.`;
    }
    f.whisper = n * 0.8;
    if (n > 55) { m.p.standing = Math.max(0, m.p.standing - 6); if (boss && boss.id !== m.p.id && isAlive(boss)) remember(w, boss.id, m.p.id, { kind: 'slight', act: 'talks_to_police', w: 12 }); return `You said nothing, and they noticed that as well. There was a meeting on Thursday. You heard about it on Friday.`; }
    return `You said nothing, and cut your meat. It'll be somebody else next month. There's always somebody.`;
  },
};

// ---------------------------------------------------------------- a dead policeman

const huntText = (c: Ctx, x: X): string => {
  const { w, rng } = c, h = huntOn(w), m = mine(w);
  if (!h || !m) return 'It was over before anybody asked you.';
  const q = P(w, h.by), who = theFallen(h), o = h.outfit !== null ? w.outfits[h.outfit] : undefined, hood = w.hoods[h.hood].name, late = Number(x.n) >= 3;
  const line = huntLine(w, m);
  if (late) return `${rng.pick([
    `${numberWord(h.turns).replace(/^./, (y) => y.toUpperCase())} months of it now, over ${who}. ${numberWord(h.raids).replace(/^./, (y) => y.toUpperCase())} doors. The other houses have stopped being polite about it. They'd like to open on Saturdays again, and they've started asking each other whose man it was.`,
    `They still have ${who}'s photograph on the front desk of every house in the city, with a candle. Nobody can place a bet. A man from another family bought you lunch, and he wanted to know if you'd heard anything, and he asked you three times in three different ways.`,
  ])} ${line}`;
  if (Number(x.n) === 2) return `You know who did it now. ${line} That's worth something to a great many people this week, and some of them would sooner you'd never found out.`;
  if (h.known && q?.id === m.p.id) return `${who} is dead in ${hood}, and you did it. ${h.kids ? `There ${h.kids === 1 ? 'was a child' : `were ${numberWord(h.kids)} children`} in the newspaper, in a row, by height.` : `The Ledger has the mother on its front page, holding a photograph of ${P(w, h.dead)?.sex === 'f' ? 'her' : 'him'}.`} Every policeman who can be spared is going to walk behind him in white gloves on Thursday. After that they'll take the gloves off. You've had the coat burned. ${line}`.replace('walk behind him', `walk behind ${P(w, h.dead)?.sex === 'f' ? 'her' : 'him'}`);
  if (h.known && o?.id === m.o.id) return `${who} is dead in ${hood}, and it was one of yours. ${q ? `${nm(q)} came to tell you ${q.sex === 'f' ? 'herself' : 'himself'}, with ${his(q)} hat on the wrong way round. ${He(q)} says ${he(q)} never saw the uniform.` : ''} They'll bury ${P(w, h.dead)?.sex === 'f' ? 'her' : 'him'} on Thursday, and on Friday they'll start on the doors, everybody's, one house after another, until they're given somebody. ${line}`;
  return rng.pick([
    `Somebody has shot ${who}, in ${hood}. Nobody at your table did it, or nobody's said so. It doesn't matter. The commissioner's cancelled all leave. The bookmakers shut at noon without being asked, and there's a rumour that one of the families is raising the reward itself. Whoever did it has shut the whole city, and the city would like to meet him. ${line}`,
    `By the time you'd finished your breakfast the police had been to three card rooms and a dentist. ${who}, in ${hood}, last night, in the back. ${h.kids ? `${numberWord(h.kids).replace(/^./, (y) => y.toUpperCase())} ${h.kids === 1 ? 'child' : 'children'}.` : 'Twenty-six years old.'} They'll go through every house in the city till one of them hands over a man, and it makes no difference to them whose door they start with. ${line}`,
  ]);
};
const huntSpec: EventSpec = {
  title: (c, x) => { const h = huntOn(c.w); return !h ? 'It is over' : Number(x.n) >= 3 ? 'They are still at it' : Number(x.n) === 2 ? 'You know who it was' : c.rng.pick([`${h.what} ${h.name.split(' ').slice(-1)[0]} is dead`, 'Somebody has killed a policeman']); },
  text: huntText,
  options: (c) => {
    const w = c.w, os = huntOpts(w), h = huntOn(w), m = mine(w);
    const out = os.filter((o) => !o.block || o.cost).slice(0, 4).map((o) => off(o.key, `${o.label}${o.cost ? ` (${money(o.cost)})` : ''}${o.key === 'wear' && o.subs?.[0] ? `: ${o.subs[0].label}` : ''}`, o.hint, o.block));
    return [...out, opt('sit', h && m && ours(h, m) ? 'Say nothing to anybody' : 'Go to work', 'They look at everybody. You can do any of this later, from the Department page.')];
  },
  auto: () => 'sit',
  resolve: (c, _x, k) => answerHunt(c, k),
};

const huntBossSpec: EventSpec = {
  title: () => 'He wants to see you about it',
  text: (c) => {
    const { w } = c, h = huntOn(w), m = mine(w), boss = m && P(w, m.o.boss), q = P(w, h?.by);
    if (!h || !m || !boss || !q) return 'It was about something else, in the end.';
    return q.id === m.p.id
      ? `${nm(boss)} had the lamb sent back, so you knew it wasn't dinner. ${He(boss)} asked how long you'd been with ${him(boss)}. ${He(boss)} knew how long. Then ${he(boss)} told you what ${theFallen(h)} was costing, by the week, across nine neighbourhoods, and pushed the bread at you. “I've got forty families eating off this table,” ${he(boss)} said. “Tell me what you'd do.”`
      : `${nm(boss)} wants to know about ${nm(q)}. ${He(q)}'s yours, so ${he(boss)}'s asking you first, as a courtesy. It's ${theFallen(h)}, and it's costing every table in the outfit, and the other houses have started sending their consiglieri round with cakes. “${first(q)}'s a good boy,” ${he(boss)} said. “They're all good boys.”`;
  },
  options: (c) => {
    const { w } = c, h = huntOn(w), m = mine(w), q = P(w, h?.by), n = cost(w, 700);
    if (!h || !m || !q) return [opt('ok', 'Good')];
    const self = q.id === m.p.id;
    return [
      opt('train', self ? '“I\'ll go away for a while”' : `“I'll put ${him(q)} on a train”`, self ? 'Four months in a back room. They\'re much less likely to find you, and he can say he doesn\'t know where you are.' : `${He(q)} is out of reach, and grateful. It goes on costing your boss money, and he'll remember who asked.`),
      opt('stand', '(Presence) “Give me a month. I\'ll fix it”', 'He gives you two months, if he believes you. After that he does it his own way.'),
      off('money', `“I'll carry what it costs” (${money(n)})`, 'It isn\'t the money. But it\'s a little bit the money.', m.p.wealth < n ? `You do not have ${money(n)}.` : undefined),
      opt('let', self ? '“Do what you have to”' : `“Then give them ${first(q)}”`, self ? 'He gives them your name, and gives you a few hours. It goes to the courts, with one witness, and you have a lawyer.' : `It stops tonight. ${first(q)} gets thirty years, and ${he(q)} will know you were asked.`),
    ];
  },
  auto: () => 'stand',
  resolve: (c, _x, k) => {
    const { w, rng } = c, h = huntOn(w), m = mine(w), boss = m && P(w, m.o.boss), q = P(w, h?.by);
    if (!h || !m || !q || !boss) return 'It had been settled by the time you got there.';
    const self = q.id === m.p.id;
    if (k === 'train') { h.asked = undefined; const t = answerHunt(c, 'away'); if (!self) remember(w, boss.id, m.p.id, { kind: 'slight', act: 'cost_the_table', w: 6 }); h.asked = m.o.id; return t; }
    if (k === 'money') { m.p.wealth -= cost(w, 700); m.o.cash += cost(w, 700); (w.ledger ??= []).push({ day: w.day, line: 'what it is costing the table', amount: -cost(w, 700) }); return `${nm(boss)} counted it, and gave you back a twenty that was torn. ${He(boss)} says ${he(boss)} never heard of any policeman.`; }
    if (k === 'stand') {
      if (rng.chance(lim(0.4 + skill(m.p, 'presence') * 0.025 + m.p.standing / 250, 0.3, 0.92))) { (w.player.cool ??= {}).fboss = w.day + 62; return `${He(boss)} looked at you for as long as it takes to butter bread. All right. Two months. ${He(boss)} had the lamb brought back, and you ate it, and you couldn't tell anybody what it tasted of.`; }
      return bossGives(c);
    }
    if (!self) remember(w, q.id, m.p.id, { kind: 'betrayal', act: 'gave_to_the_police', w: 30 });
    return bossGives(c);
  },
};

const huntEndSpec: EventSpec = {
  title: () => 'It has stopped',
  text: (_c, x) => String(x.text),
  options: () => [opt('ok', 'Open the doors')],
  auto: () => 'ok',
  resolve: () => undefined,
};

// ---------------------------------------------------------------- something is being written down

const smellSpec: EventSpec = {
  title: () => 'A man has been asking the butcher',
  text: (c, x) => {
    const { w, rng } = c, inv = (w.cases ?? []).find((v) => v.id === Number(x.inv)), m = mine(w);
    if (!inv || !m) return 'It was somebody else he was asking about.';
    const you = inv.targets.includes(m.p.id);
    return rng.pick([
      `A polite man with ink on his cuff has been into the butcher's, the bank and the church. He told the butcher he was from an insurance company. He wanted to know what ${you ? 'you' : m.o.name} spend${you ? '' : 's'} on veal. The butcher told him, and added a third, out of pride.`,
      `Somebody's been through your dustbins and put the lids back on straight. Nobody in this street has ever put a lid back on straight.`,
      `Your aunt had a very nice young man in for coffee. He's writing a book about the neighbourhood. He had two slices of the ricotta cake, and he asked who you went to school with, and he wrote it all down in a book that said PROPERTY OF THE CITY on the back.`,
    ]);
  },
  options: (c) => {
    const { w } = c, n = cost(w, 130);
    return [
      off('find', `Find out whose he is (${money(n)})`, 'If there is a file, you will know who is carrying it and how thick it is.', short(w, n)),
      opt('still', 'Be boring for a month', 'Your own name cools. If there is a file, it gets nothing new from you.'),
      opt('leave', '“There\'s always somebody asking”', 'There is.'),
    ];
  },
  auto: () => 'still',
  resolve: (c, x, k) => {
    const { w, rng } = c, inv = (w.cases ?? []).find((v) => v.id === Number(x.inv)), m = mine(w);
    if (!inv || inv.phase === 'closed' || !m) return 'He hasn\'t been back. The butcher\'s been asking for him.';
    if (k === 'find') { spend(w, cost(w, 130), 'finding out who is asking'); if (rng.chance(lim(0.5 + skill(m.p, 'cunning') * 0.02 + Math.max(0, policeCover(w, m.o.id)) * 0.2, 0.4, 0.95))) { if (!inv.knownBy.includes(m.o.id)) inv.knownBy.push(m.o.id); const lead = P(w, inv.lead); return `He isn't from an insurance company. ${lead ? `${cap(lead.role === 'detective' ? 'Detective ' : '')}${nm(lead)} sent him.` : 'He\'s from downtown.'} There's a file on ${m.o.name}, and there ${inv.evidence.length === 1 ? 'is one thing' : `are ${numberWord(inv.evidence.length)} things`} in it. It's with the others now, on the Department page.`; } return `He gave your man a card with an insurance company on it, and there's an insurance company at the address. They've never heard of him, but they tried to sell your man a policy.`; }
    if (k === 'still') { addHeat(m.p, -12); if (m.top) addOutfitHeat(m.o, -3); return `You went to bed at ten. You bought a newspaper, and paid, and took the change. The butcher says the man looked at his notebook on Thursday and yawned.`; }
    return `There is. You've started putting the lids on crooked yourself, to be fair to him.`;
  },
};

export function wireForceLetters() {
  allowWait('fp_newcap', 25); allowWait('fp_terms', 30); allowWait('fp_whisper', 30); allowWait('fp_smell', 40); allowWait('fp_need', 14); allowWait('fp_hunt_end', 8); allowWait('fp_race', 25); allowWait('fp_race_turn', 12); allowWait('fp_race_end', 20);
  registerSpecs({
    fp_raid: raidSpec, fp_need: needSpec, fp_terms: termsSpec, fp_newcap: newcapSpec, fp_strike: strikeSpec, fp_over: overSpec, fp_whisper: whisperSpec,
    fp_hunt: huntSpec, fp_hunt_boss: huntBossSpec, fp_hunt_end: huntEndSpec, fp_smell: smellSpec, ...RACE_SPECS,
  }, {
    fp_race: 'seats', fp_race_turn: 'seats', fp_race_end: 'seats',
    fp_raid: 'seats', fp_need: 'seats', fp_terms: 'seats', fp_newcap: 'seats', fp_strike: 'seats', fp_over: 'seats', fp_hunt_end: 'notices', fp_smell: 'law',
  });
  // an arrest he was promised, by a day he will remember
  registerWords([{
    what: 'fp_arrest', size: 2,
    text: (w, y) => { const h = P(w, y.to); return `to bring ${h ? him(h) : 'him'} an arrest`; },
    kept: (w, y) => { const s = deskById(w, y.ref), z = s && seePre(w, s); return !!z && z.who === y.to && (z.gave ?? -1) >= y.day; },
    void: (w, y) => { const s = deskById(w, y.ref); return !s || s.holder !== y.to; },
    onBroken: (c, y) => {
      const { w, rng } = c, s = deskById(w, y.ref), h = s && holderOf(w, s), m = mine(w);
      if (!s || !h || !m) return;
      const d = dealOf(w, s); if (d) d.trust = lim(d.trust - 22);
      const who = members(w, m.o).filter((q) => q.id !== m.p.id && q.houseId !== m.p.houseId && !isInside(w, q) && (q.rank === 'associate' || q.rank === 'soldier') && (m.top || q.sponsor === m.p.id || q.capo === m.p.id || q.pledge?.to === m.p.id))[0];
      if (who) { who.prisonUntil = w.day + rng.int(90, 160); w.metrics.arrests++; preOf(w, s).need = lim(preOf(w, s).need - 30); note(w, `You owed ${callHim(h)} an arrest. ${He(h)} waited until the day, and then ${he(h)} took ${nm(who)}.`, s.id); }
    },
  }]);
}
export { endTerms, casesAgainst, whisper, he };
