// The player's own men: one who wants to come over, one who has been locked up, one who is drifting.
import { bump, isOwn, leadOf, loseMan, makeOwn, ownerOf, sawHim, whyNotOwn } from '../../crews';
import { infl } from '../../kit';
import { counsel } from '../../somebody';
import { Later } from '../../directors/parts';
import { nm } from '../../text';
import { isAlive, remember } from '../../world';
import { Kindness, Plea } from '../formula';
import { Bond, Owes, Slight, type Does } from '../results';
import { addWords } from '../say';
import type { Stage, When } from '../stage';
import { closed, CrewCard, fives, not, note, them } from './kit';

const CREW = 'THE CREW';
const pay = (s: Stage, n: number, line: string) => { s.you.wealth -= n; (s.w.ledger ??= []).push({ day: s.w.day, line, amount: -n }); };
const have = (s: Stage) => Math.max(0, s.you.wealth);

// ---------------------------------------------------------------- he wants to be with you

const bar = (s: Stage) => whyNotOwn(s.w, s.p('who')!, true);
const barred: When = (s) => !!bar(s);
const married: When = (s) => isAlive(s.w.people[s.p('who')!.spouse ?? -1]);
const turnedDown = { does: [new Slight('who', 'turned_down', 3)], ends: `{who} said sure, sure, and walked home. It's eleven blocks.` };
const tookHimOn: Does[] = [(s) => makeOwn(s.w, s.p('who')!), new Bond('who', 'took_him_on', 10)];
const waited = `{who.full} waited by your car for forty minutes, in the wrong shoes for it.`;
const official = `“I do my work with you anyhow,” {who.he} says. “I'd as soon it was official.”`;
const paper = `{who.He}'s with {owner.full}, on paper. {owner} takes {owner.his} piece every Friday and couldn't tell you`;

const manAsks = new CrewCard('man_asks', {
  formula: new Plea('who'), stamp: CREW, art: 'car', waits: 60,
  cast: { who: them(), owner: new Later() },
  title: '{who} wants to be with you',
  words: [
    [['owner', married], `${waited} ${paper} the name of {who.his} {crewmate}. ${official}`],
    [['owner', not((s) => isAlive(s.w.people[s.p('who')!.spouse ?? -1]))], `${waited} ${paper} where {who.he} lives. ${official}`],
    ['!owner', `${waited} {who.He}'s with nobody in particular. ${official}`],
  ],
  answers: {
    yes: {
      say: '“Then you\'re with me”',
      hint: [['owner', `{who.He} comes when you call, and you take a small piece of what {who.he} earns. {owner} will hear about it from somebody else.`], ['!owner', `{who.He} comes when you call, and you take a small piece of what {who.he} earns.`]],
      goes: [
        { when: barred, is: 'refuse', ...turnedDown },
        { is: 'help', does: [(s) => { const o = s.p('owner'); if (o && o.id !== s.you.id) remember(s.w, o.id, s.you.id, { kind: 'slight', act: 'took_his_man', w: 5 }); }, ...tookHimOn], ends: `{who} is with you. {who.He} told four people before supper.` },
      ],
    },
    square: {
      if: 'owner', say: 'See {owner} about it first ({crewfives.150})', hint: 'Nobody can say you went behind his back.',
      goes: [
        { when: barred, is: 'refuse', ...turnedDown },
        {
          when: 'owner', is: 'help',
          does: [(s) => { const o = s.p('owner')!, n = fives(s, 150); pay(s, n, `squaring ${nm(o)} for a man`); o.wealth += n; }, ...tookHimOn],
          ends: `{owner} put the money in {owner.his} shirt pocket and said the kid was all right, {who.he} ate a lot. {who} is with you.`,
        },
        { is: 'help', does: tookHimOn, ends: `{who} is with you. {who.He} told four people before supper.` },
      ],
    },
    no: { say: '“Stay where you are”', hint: '{who.He} asked, and {who.he} was told no.', is: 'refuse', ...turnedDown },
  },
  auto: (s) => (bar(s) ? 'no' : 'yes'),
}, {
  derive: (c, x) => ({ owner: ownerOf(c.w, c.w.people[Number(x.who)])?.id ?? '' }),
  shut: (s, key) => (key === 'yes' ? closed(bar(s)) : key === 'square' ? { req: bar(s) ?? (s.you.wealth < fives(s, 150) ? 'You do not have it.' : undefined), off: !!bar(s) || s.you.wealth < fives(s, 150) } : undefined),
});

// ---------------------------------------------------------------- in a cell

addWords({
  crewcounsel: (s) => counsel(s.w),
  /** Whoever {who} is married to. */
  crewmate: (s) => (s.w.people[s.p('who')!.spouse!]?.sex === 'm' ? 'husband' : 'wife'),
});
const seen: Does = (s) => sawHim(s.w, s.p('who')!);
const sat: Does[] = [seen, new Slight('who', 'left_holding', 10), (s) => bump(s.w, leadOf(s.p('who')!), -3)];
const nobody = `Nobody went. {who} used {who.his} telephone call on you and got the bakery downstairs.`;

const manInside = new CrewCard('man_inside', {
  formula: new Kindness('who'), stamp: 'PICKED UP', art: 'bars', waits: null,
  cast: { who: them() },
  title: 'They\'ve got {who}',
  words: `{who.full} is in a cell, and {who.he} gave them your name, only as the person to telephone. A {who.man} who's with you has a right to expect something. A lawyer called {crewcounsel} will take it on for {crewfives.250}, and he's awake at this hour, which is most of what you're paying for.`,
  answers: {
    lawyer: {
      say: 'Send {crewcounsel} ({crewfives.250})', hint: '{who.He} is out sooner, or at least not alone in there. The others will see it.',
      goes: [
        {
          when: (s) => s.you.wealth >= fives(s, 250), is: 'give',
          does: [seen, (s) => {
            const m = s.p('who')!;
            pay(s, fives(s, 250), `a lawyer for ${nm(m)}`);
            if (!m.inside && m.prisonUntil && m.prisonUntil > s.w.day) m.prisonUntil = s.w.day + Math.ceil((m.prisonUntil - s.w.day) * 0.5);
          }, new Owes('who', 'looked_after_inside', 14), (s) => bump(s.w, leadOf(s.p('who')!), 2)],
          ends: `{crewcounsel} went in with a cigar behind his ear and came out with a date. {who} asked him who was paying, and he said who.`,
        },
        { is: 'hurt', does: sat, ends: nobody },
      ],
    },
    home: {
      is: 'give', say: 'Send something round to {who.his} people ({crewfives.40})', hint: '{who.He} asked for a lawyer and got a ham.',
      does: [seen, (s) => pay(s, Math.min(have(s), fives(s, 40)), `something for ${nm(s.p('who'))}'s people`), new Owes('who', 'looked_after_inside', 5)],
      ends: `A boy went up with a ham and an envelope. {who}'s people sent back the plate, washed.`,
    },
    leave: { is: 'hurt', say: 'Let {who.him} sit', hint: '{who.He} knew what the work was. So do the rest of them, now.', does: sat, ends: nobody },
  },
  auto: (s) => (s.you.wealth > fives(s, 700) ? 'lawyer' : 'home'),
}, {
  shut: (s, key) => (key === 'lawyer' ? closed(s.you.wealth < fives(s, 250) ? 'You do not have it.' : undefined) : undefined),
});

// ---------------------------------------------------------------- looking around

const lapsed: When = (s) => !isOwn(s.w, s.p('who')!);
const sweeten = (key: 'dinner' | 'money', base: number): Does => (s) => {
  const m = s.p('who')!, n = Math.min(have(s), fives(s, base));
  pay(s, n, key === 'dinner' ? `dinner with ${nm(m)}` : `something for ${nm(m)}`);
  if (key === 'money') m.wealth += n;
};
const manDrifting = new CrewCard('man_drifting', {
  formula: new Kindness('who'), stamp: CREW, art: 'door', waits: 30,
  cast: { who: them(), to: new Later() },
  title: '{who} is looking around',
  words: `You haven't worked with {who.full} since the last time the clocks changed. {who.He}'s been seen eating breakfast with other people, on their money, and laughing at things that aren't funny. {who.He}'s still with you. {who.He}'s thinking about it, though, and a {who.man} who thinks about it has usually got somewhere to go.`,
  answers: {
    dinner: {
      say: 'Take {who.him} to dinner ({crewfives.25})', hint: '{who.He} gets an evening, and {who.he} gets heard.',
      goes: [
        { when: lapsed, ends: [] },
        { is: 'give', does: [sweeten('dinner', 25), new Bond('who', 'kept_sweet', 12), seen], ends: `{who} had the veal and then {who.he} had your veal. By the coffee {who.he} was telling you what {who.he} wants to call {who.his} boat, if {who.he} ever gets a boat.` },
      ],
    },
    money: {
      say: 'Put {crewfives.150} in {who.his} hand', hint: 'Quicker than dinner. It is worth less to {who.him} by spring.',
      goes: [
        { when: lapsed, ends: [] },
        { is: 'give', does: [sweeten('money', 150), new Owes('who', 'kept_sweet', 8), seen], ends: `{who} counted it in the doorway and said you shouldn't have. {who.He} was gone before you could agree.` },
      ],
    },
    go: {
      say: 'Let {who.him} go, then', hint: '{who.He} finds another soldier to be with, and nobody is sore about it.',
      goes: [
        { when: lapsed, ends: [] },
        { is: 'pass', does: [(s) => { s.x.to = loseMan(s.c, s.p('who')!)?.id ?? ''; }], ends: `{who} shook your hand and thanked you for everything. [to? By Thursday {who.he} was with {to.full}, in a new hat.|{who.He} answers to the capo now, like anybody else.]` },
      ],
    },
  },
  auto: (s) => (s.you.wealth > fives(s, 200) ? 'dinner' : 'go'),
}, {
  shut: (s, key) => {
    const base = key === 'dinner' ? 25 : key === 'money' ? 150 : 0;
    return base ? closed(s.you.wealth < fives(s, base) ? 'You do not have it.' : undefined) : undefined;
  },
});

export const OWN_CARDS = [manAsks, manInside, manDrifting];
