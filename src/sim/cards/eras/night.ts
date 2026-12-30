// The moment an evening turns: a brawl, a dancer, a dealer, the patrol wagon.
import { grantFavour } from '../../favours';
import { NotePart, ReasonPart } from '../../directors/parts';
import { addSecret } from '../../acts';
import { addHeat } from '../../law';
import { cover } from '../../seats';
import { has } from '../../scenekit';
import { addHeat as hoodHeat } from '../../street';
import { nm, he, him } from '../../text';
import { isAlive, P, remember, skill } from '../../world';
import { EVENT } from '../formula';
import { Bond, Esteem, Name, Owes, Slight } from '../results';
import type { Stage } from '../stage';
import { era, Found, Given } from './kit';

// ---------------------------------------------------------------- the evening turns

const t = (s: Stage) => s.p('t')!;
const skillOdds = (s: Stage, k: 'nerve' | 'presence', base: number) => base + (skill(s.you, k) - 10) * 0.04;
const arrest = (s: Stage, heat: number) => { s.w.metrics.arrests++; addHeat(s.you, heat); };

const NIGHTS: Record<string, string> = { brawl: 'bar', dancer: 'stage', dealer: 'cards', cells: 'bars' };
const moment = era('LATER THAT NIGHT', 'bar')('moment', {
  art: (s) => NIGHTS[String(s.x.kind)],
  formula: EVENT, waits: 6,
  cast: {
    t: new Given(), kind: new ReasonPart(['brawl', 'dancer', 'dealer', 'cells']),
    place: new NotePart(() => 'the Anchor'), house: new NotePart(() => 'nobody you know'), oid: new NotePart(() => -1),
    tm: new NotePart(({ w }, x) => P(w, Number(x.t))?.sex ?? 'm'),
    sp: new Found(({ w }, x) => P(w, P(w, Number(x.t))?.spouse)),
  },
  title: [['kind:brawl', `Somebody says something`], ['kind:dancer', `Closing time at the club`], ['kind:dealer', `The dealer's hands`], ['kind:cells', `The patrol wagon`]],
  words: [
    ['kind:brawl', `Past midnight, {place}. A longshoreman at the bar, with forearms like hams and half a bottle in him, has been looking at {t} all night, and now he says it out loud: something about {t.his} [tm:m? mother|husband], and something about a goat. The room goes quiet. The bartender picks up a bottle he does not need. {t} looks at you.`],
    ['kind:dancer', `The last show is over. {t} has had a great deal of champagne, none of it paid for, and is putting on {t.his} coat with one arm in the wrong sleeve to leave with one of the dancers. [sp? {t.His} {t.spouse} is at home.] You are the only one at the table who knows {t.him}.`],
    ['kind:dealer', `Three in the morning, the room over the social club. You have been watching the man with the cards, and he is dealing {t} seconds: slowly, carefully, from the bottom, all night. {t} is down six hundred dollars and keeps saying it is not {t.his} night. The game belongs to {house}.`],
    ['kind:cells', `The patrol wagon is outside, and two patrolmen are coming in with their sticks out, a big one and a bigger one. You and {t} are standing in the middle of what used to be a bar. Somebody's bridgework is on the floor.`],
  ],
  answers: {
    fight: {
      if: 'kind:brawl', say: `"Put the man through the window."`, hint: `Nerve {mynerve}. {t} will tell this story for years, one way or the other.`,
      does: [(s) => hoodHeat(s.w, s.you.hood, 3)],
      goes: [
        {
          odds: (s) => skillOdds(s, 'nerve', 0.4) + (has(s.you, 'robust') ? 0.1 : 0),
          does: [new Esteem('t', 'stood_up_for', 14), new Bond('t', 'raised_hell', 8), new Name('menace', 2)],
          ends: `The longshoreman went through the front window and lay on the sidewalk in the glass, thinking it over. The owner wanted to know who was paying for the window. {t} has told the story at every table since, and the longshoreman gets bigger every time.`,
        },
        {
          does: [(s) => { s.you.health = Math.max(5, s.you.health - s.rng.int(5, 15)); }, new Bond('t', 'stood_up_for', 6)],
          ends: `The longshoreman was bigger up close than he was across the room, and he had a friend. You woke up on the sidewalk with {t} holding a handkerchief to your face. {t.He} said you hit the friend, at least. {t.He} may be lying.`,
        },
      ],
    },
    laugh: {
      if: 'kind:brawl', say: `"Buy the man a drink and laugh it off."`, hint: `Presence {mypresence}. Some men respect that more.`,
      goes: [
        { odds: (s) => skillOdds(s, 'presence', 0.45), does: [new Esteem('t', 'night_out', 6)], ends: `You bought the longshoreman a whiskey and told him the one about the priest and the mule, which you did not remember well and ruined. He laughed anyway. By closing time he had his arm round your neck and was crying about his mother.` },
        { does: [new Slight('t', 'night_out', 6)], ends: `The longshoreman laughed at you, and so did half the bar, and somebody at the back did the voice. {t} walked home ahead of you, fast, so nobody would think you were together.` },
      ],
    },
    leave: { if: 'kind:brawl', say: `"Come on, {t}. Not here."`, hint: `Nobody gets hurt. Nobody tells the story.`, ends: `You took {t} out by the elbow. On the street {t.he} said nothing for a whole block. Then {t.he} said you had a lot of nerve, and that {t.he} would remember it.` },
    cover: {
      if: 'kind:dancer', say: `"Go on. I was with you all night."`, hint: `You will cover for {t.him}. {t.He} owes you, and you know something.`,
      does: [(s) => { vice(s); const w = t(s), sp = P(s.w, w.spouse); grantFavour(s.c, s.you, w, 'small', sp ? `covered for ${him(w)} with ${nm(sp)}` : `said nothing about ${him(w)} and the dancer`); }],
      ends: [['sp', `{t} left with the dancer. Two days later {t.his} {t.spouse} asked you where you had both been, and you told the story you had agreed. {t} owes you, and you know something.`], ['!sp', `{t} left with the dancer. {t} owes you, and you know something.`]],
    },
    home: {
      if: 'kind:dancer', say: `"I'm taking you home, {t}."`, hint: `{t.His} family will be grateful. {t.He} may not be.`,
      does: [(s) => { const sec = vice(s), sp = P(s.w, t(s).spouse); if (sp && isAlive(sp)) remember(s.w, sp.id, s.you.id, { kind: 'debt', act: 'night_out', w: 10 }); remember(s.w, t(s).id, s.you.id, { kind: 'slight', act: 'night_out', w: 5 }); sec.knownBy = sec.knownBy.filter((id) => id === s.you.id); }],
      ends: [['sp', `You put {t} in a taxi and rode home with {t.him}. {t.He} did not speak to you for a week. {t.His} {t.spouse} sent you a cake with a note, and the note said thank you, and the cake was too good to be a coincidence.`], ['!sp', `You put {t} in a taxi and rode home with {t.him}. {t.He} did not speak to you for a week.`]],
    },
    watch: { if: 'kind:dancer', say: `"Say nothing."`, hint: `You saw it. That is worth something, later.`, does: [(s) => { vice(s); }], ends: `{t} left with the dancer, and you finished your drink. You saw it, and the dancer saw you see it. That is worth something, some day. Possibly a lot.` },
    call: {
      if: 'kind:dealer', say: `"Call it out in front of the room."`, hint: `{t} owes you. The house will not thank you.`,
      does: [new Owes('t', 'stood_up_for', 16), (s) => {
        const w = s.w, house = s.n('oid'), mine = s.you.outfitId; t(s).wealth += 600;
        if (house >= 0 && w.outfits[house] && mine !== house && mine !== null) (w.outfits[house].grudges ??= {})[mine] = (w.outfits[house].grudges?.[mine] ?? 0) + 6;
      }],
      ends: `You put your hand flat on the dealer's and turned it over, and there was the ace in the man's palm like a pimple. The room went very still. {t} got {t.his} money back, and the house got a very bad night, and the dealer got a ride in a car.`,
    },
    quiet: { if: 'kind:dealer', say: `"Pull {t.him} out, and tell {t.him} on the stairs."`, hint: `{t.He} owes you, quietly.`, does: [new Owes('t', 'stood_up_for', 10)], ends: `You told {t} on the stairs. {t.He} went white, then red, then a colour you did not know a {t.man} could go, and then shook your hand for a long time, like a {t.man} trying to get water out of a pump.` },
    cut: {
      if: 'kind:dealer', say: `"Have a word with the dealer afterwards about your share."`, hint: `Money for you. If {t.he} ever finds out, {t.he} will never forgive it.`,
      does: [(s) => { s.you.wealth += 300; }],
      goes: [
        { odds: 0.25, does: [(s) => remember(s.w, t(s).id, s.you.id, { kind: 'betrayal', act: 'rigged', w: 30 })], ends: `The dealer gave you three hundred. A month later {t} heard the whole story from a waiter, and has not spoken to you since.` },
        { ends: `The dealer gave you three hundred dollars in the alley, folded small, and the word of a man who had never seen you, which he repeated three times. You counted it under a lamp.` },
      ],
    },
    run: {
      if: 'kind:cells', say: `"The back door!"`, hint: `Fast feet and luck.`,
      goes: [
        { odds: 0.55, does: [new Bond('t', 'raised_hell', 6)], ends: `You went out through the kitchen and over two fences, and ended up laughing in a doorway on Mulberry Bend with {t}, both of you out of breath.` },
        { does: [(s) => arrest(s, 6)], ends: `The back door opened onto a patrolman eating an apple. You spent the night in the cells, on a bench with a man who sang.` },
      ],
    },
    talk: {
      if: 'kind:cells', say: `"Let me talk to the sergeant."`, hint: `Presence {mypresence}. Sergeants have been reasonable before.`,
      goes: [
        { odds: (s) => skillOdds(s, 'presence', 0.4) + cover(s.w, s.you.outfitId, ['captain'], s.you.hood) * 0.3, ends: `The sergeant knew your name, or knew someone who did. You paid for the window, and a fine that was not written down, and walked home.` },
        { does: [(s) => arrest(s, 6)], ends: `The sergeant was not interested in talking. A night in the cells, and your name in the blotter.` },
      ],
    },
    blame: {
      if: 'kind:cells', say: `"It was me. {t} had nothing to do with it."`, hint: `A night in the cells for you, and {t} will not forget it.`,
      does: [(s) => arrest(s, 8), new Owes('t', 'stood_up_for', 16)],
      ends: `You held out your wrists. {t} walked home. {t.He} was waiting outside the precinct in the morning with coffee and a roll, and a face like a {t.man} whose bill has been paid.`,
    },
  },
  auto: (s) => ({ brawl: 'leave', dancer: 'watch', dealer: 'quiet', cells: 'talk' } as Record<string, string>)[String(s.x.kind)],
});

/** What is now known about him: that he has a weakness, and that the player knows it. */
function vice(s: Stage) {
  const sec = t(s).secrets.find((q) => q.kind === 'vice') ?? addSecret(s.w, t(s), { kind: 'vice', severity: 2 });
  if (!sec.knownBy.includes(s.you.id)) sec.knownBy.push(s.you.id);
  return sec;
}

export const NIGHT_CARDS = [moment];
