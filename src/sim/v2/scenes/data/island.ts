// The island. An old partner whose heart is failing offers him half of a hotel on Isla Dorada. If he watches before he buys, there's a
// bellboy who'd like to be paid in shoes, five pairs, all the same size, and then he knows how the decade will end. The hotel really pays,
// month after month, until New Year's Eve of 1958, when there's one plane and there are too few seats.
import { Bond, Dread, Esteem, Heat, Learns, Name, Owes, Slight, Standing, Wound, Written } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage, When } from '../../../cards/stage';
import type { Cast } from '../../../director';
import { atOdds, Close, kinTo, RING } from '../../../directors/close';
import { Later } from '../../../directors/parts';
import { die } from '../../../life';
import { him } from '../../../text';
import { hatred, isAlive } from '../../../world';
import { me, pay } from '../../kit';
import { annexOf, written } from '../../annex/state';
import { arrival, by, notIn, sum } from '../cast';
import { Marks, On, said, Says, Story, Then } from '../kit';
import { Talk } from '../results';

const looked = (s: Stage) => s.x.shoes === 'yes';
const owns = (s: Stage) => (s.you.island ?? 0) > 0;
/** What he put in comes back a bit at a time, every month, for as long as there's a hotel. */
const buys = (share: number) => (s: Stage) => { s.you.island = (s.you.island ?? 0) + Math.round(s.n('half') * share * 1.6); };
const sells = (times: number) => (s: Stage) => { const n = Math.round((s.you.island ?? 0) * times); s.you.island = undefined; if (n) pay(s.w, n, 'half of a hotel'); };
/** Those who didn't get a seat. The island was not kind to all of them. */
const left = (...keys: string[]) => (s: Stage) => { for (const k of keys) { const p = s.p(k); if (!isAlive(p)) continue; if (s.rng.chance(k === 'partner' ? 0.7 : 0.3)) die(s.c, p, k === 'partner' ? 'a bad heart' : 'shot'); else p.away = { since: s.w.day, until: s.w.day + s.rng.int(400, 1100), why: 'the island', where: 'a fortress with a view of the sea' }; } };

/** How it's told, years later. The first of them that's so. */
const TOLD: readonly (readonly [When, string])[] = [
  [[said('eve:out'), 'home:boat'], '{you} gave up a seat in the last aeroplane off Isla Dorada, and came home in the bottom of a boat with four hundred lobsters.'],
  [said('eve:out'), '{you} gave up a seat in the last aeroplane off Isla Dorada, and peeled for six days in the kitchen of {you.his} own hotel.'],
  [said('eve:old'), '{you} had four seats in the last aeroplane off Isla Dorada, and took {close.name}\'s hand off {you.his} sleeve, one finger after another.'],
  [said('eve:family'), '{you} got {close.name} and a girl from Ohio into the last aeroplane off Isla Dorada, on the night that the band stopped.'],
  [said('warned:sell'), '{you} had half of a hotel on Isla Dorada, and sold it to somebody that nobody liked, the year before there were chickens in the lobby.'],
  [said('warned:warn'), '{you} told every family that had money on Isla Dorada to get it out by Christmas, and two of them did.'],
  [[said('knows:tell'), 'out:yes'], '{you} told {partner.name} what size shoes a bellboy wanted, and {partner.he} sold a hotel on Isla Dorada while there was still somebody to buy it.'],
  [said('knows:tell'), '{you} told {partner.name} that a hotel on Isla Dorada wasn\'t going to last, because of some shoes, and got {you.his} face patted.'],
  [said('knows:no'), '{you} wouldn\'t buy half of a hotel on Isla Dorada, because of what size shoes the bellboy wanted, and nobody has ever understood it.'],
  [said('decide:no'), '{you} went all the way to Isla Dorada to look at half of a hotel, and left the papers on the table with the pen on top.'],
  [said('offer:no'), '{you} was offered half of a hotel on Isla Dorada, and said that {you.he} didn\'t like anything that {you.he} couldn\'t drive to.'],
  [(s) => ['offer:buy', 'decide:buy', 'knows:buy', 'knows:annex'].some((x) => s.holds(said(x))), '{you} had half of a hotel on Isla Dorada, and {partner.name} had the other half, and a bad heart.'],
];

export const ISLE = new Story('v2_isle', {
  name: 'The island', about: 'Half of a hotel in the sun, from an old partner with a bad heart. It ends on New Year\'s Eve, 1958.',
  years: [1951, 1957], rests: 200, first: 'offer', needs: ['in the life'],
  cast: {
    partner: new Close([RING.uncles, RING.friends, RING.matesParents, RING.parents, RING.cousins, RING.siblings, RING.men, RING.mates], { age: [46, 88], never: [atOdds], also: (p, { w }) => p.id !== me(w).spouse }),
    close: new Close([RING.siblingsMates, RING.nephews, RING.siblings, RING.childrensMates, RING.cousins, RING.men, RING.friends, RING.mates], { age: [20, 66], never: [kinTo('partner')], better: (p, { w }) => 1 + hatred(w, p.id, me(w).id) + (p.wealth < 400 ? 4 : 0), also: (p, c, so) => notIn('partner')(p, c, so) && p.id !== me(c.w).spouse }),
  },
  later: {
    boy: new Later(), half: sum(2600), small: sum(130),
  },
  doors: {
    summer: (s) => (!isAlive(s.p('partner')) ? 'alone' : looked(s) ? 'warned' : 'summer'),
    eve: (s) => (!owns(s) ? 'postcard' : 'eve'),
  },
  fades: 'There was a line in the shipping news about a hotel on Isla Dorada. It has changed its name.',
  chapters: {
    offer: {
      stamp: 'A MAN WITH A SUNTAN', art: 'table', with: ['partner'], mood: 'warm', size: 0.5,
      title: '{partner} has gone brown',
      words: `{partner.name} is your {partner.kin}, and {partner.he} came to dinner in a white suit, in this weather. {partner.He} has a hotel. It's on Isla Dorada, on the front, with a casino on the ground floor and a band that plays until four. It isn't a joint. There are senators in the lift.\n\n{partner.He} gave you half of {partner.his} cake, and then {partner.he} offered you half of the hotel, for {half}. {partner.He} says that it's because you've always been good to {partner.him}. {partner.He} had to stop on your stairs twice coming up, and {partner.he} thinks that nobody saw.`,
      answers: {
        buy: { say: `"Where do I sign?"`, hint: `It pays from the first month. Nobody has ever lost money on the island.`, cost: 'half', does: [buys(1), new Bond('partner', 'v2_isle_yes', 14), new Then('summer', [300, 460])], ends: `{partner.He} had the papers in the white suit, and a pen. {partner.He} kissed you on both cheeks. {partner.He} said that you'd have to come down and see the lobby.` },
        see: { say: `"I'd like to see it first."`, hint: `{partner.He}'ll be hurt, for a minute. You'd have a weekend to look at who's looking.`, cost: 'small', does: [new Then('weekend', [18, 32])], ends: `{partner.He} was hurt for about a minute. Then {partner.he} started telling you about the lift again.` },
        no: { say: `"I don't like anything that I can't drive to."`, does: [new Slight('partner', 'v2_isle_no', 6), new On('eve', 1959, 0, 9)], ends: `{partner.He} finished your half of the cake as well. {partner.He} said that you'd be sorry, and that {partner.he}'d send you a postcard so that you'd be sorrier.` },
      },
    },
    weekend: {
      stamp: 'ISLA DORADA', art: 'bar', with: ['partner'], broken: 'alone', mood: 'warm', size: 0.6,
      brings: (c, x): Cast => (x.boy !== undefined ? {} : { boy: arrival(c, { role: 'waiter', heritage: 'dominican', ages: [58, 67], sex: 'm' }) }),
      title: 'He\'d like to be paid in shoes',
      words: `It's everything that {partner} said. You've been there for two days, and people have carried things for you the whole time. You met a senator in the lift. {partner.He} walks you round the lobby with {partner.his} hand on your arm, and {partner.he}'s holding on to it.\n\nThe bellboy is called {boy.name}, and he must be sixty. He won't take your money. If it's all the same to you, he says, he'd like shoes. Five pairs, good strong ones, for walking. They should all be size nine. {boy.He} has got small feet himself. You mentioned it at dinner, and everybody laughed, and the General's cousin laughed until he had to be given water.`,
      answers: {
        shoes: { say: `Buy him the shoes, and ask who's going walking.`, hint: `There's nowhere to walk to but the mountains.`, cost: 'small', does: [new Marks('shoes', 'yes'), new Bond('boy', 'v2_isle_shoes', 26), new Learns('you', 'cunning', 1), new Then('knows', [1, 1])], ends: `"My sister's boys," he said. "And their friends." He looked at the soles for a long time, and bent them. He asked you how old your children were. Then he said that if it was up to him, he'd take them somewhere else in the winter of any year with a hard summer.` },
        think: { say: `Lie awake, and think about size nine.`, hint: `It goes by your acumen.`, goes: [{ odds: by('acumen', 0.15), does: [new Marks('shoes', 'yes'), new Learns('you', 'acumen', 1), new Then('knows', [1, 1])], ends: `At four o'clock the band stopped, and you had it. Nobody has five nephews with the same feet. You buy for size nine when you don't know who they'll be. It's what the Army does.` }, { does: [new Then('decide', [1, 1])], ends: `You fell asleep somewhere round the third pair.` }] },
        laugh: { say: `Laugh. It's a funny story.`, does: [new Then('decide', [1, 1])], ends: `It got better every time that you told it.` },
      },
    },
    decide: {
      stamp: 'ISLA DORADA', art: 'bar', with: ['partner'], broken: 'alone', mood: 'warm', size: 0.4,
      title: 'The lobby at four in the morning', words: `They mop it with something that smells of limes. {partner} has fallen asleep in one of the big chairs with {partner.his} shoes off. The papers are on the table beside {partner.him}, with a pen on top, so that they won't blow away.`,
      answers: {
        buy: { say: `Sign them.`, hint: `{half}. It pays from the first month.`, cost: 'half', does: [buys(1), new Bond('partner', 'v2_isle_yes', 14), new Then('summer', [300, 460])], ends: `You didn't wake {partner.him}. You put the pen in {partner.his} top pocket, where {partner.he}'d find it.` },
        no: { say: `Leave them there.`, does: [new Slight('partner', 'v2_isle_no', 6), new On('eve', 1959, 0, 9)], ends: `You put {partner.his} jacket over {partner.him}. {partner.He} was very nice about it at breakfast. {partner.He} had your eggs sent back twice, until they were right.` },
      },
    },
    knows: {
      stamp: 'ISLA DORADA', art: 'bar', with: ['partner'], broken: 'alone', mood: 'tense', size: 0.7,
      title: '{partner} is putting everything into it',
      words: `So there are people in the mountains, and somebody's buying them boots. It might be two years, or five. After that this lobby will have chickens in it.\n\n{partner} has put in the house, and the shop, and what {partner.he} had by for {partner.his} funeral. {partner.He}'s showing you where the new wing will go. {partner.He} hasn't been this happy since you were small. There's also a gentleman with a newspaper who's been behind the same palm tree as you for two days, and it's {partner} who's paying him. {partner.He}'s having you followed, in case you'd noticed something.`,
      answers: {
        tell: { say: `Tell {partner.him} about the shoes.`, hint: `{partner.He} won't want to hear it. It goes by your presence.`, goes: [
          { odds: by('presence', 0.05, 0.6), does: [new Owes('partner', 'v2_isle_told', 34), new Learns('you', 'presence', 1), new Marks('out', 'yes'), new On('eve', 1959, 0, 9)], ends: `{partner.He} sat down on somebody's luggage. {partner.He} asked you to say it again, more slowly. "I knew," {partner.he} said. "I've seen their feet." {partner.He} sold it in March to {partner.his} own brother-in-law, whom {partner.he} has never liked, and {partner.he} hasn't worn the white suit since.` },
          { does: [new Slight('partner', 'v2_isle_told', 10), new Then('second', [2, 4])], ends: `"Shoes," {partner.he} said. {partner.He} patted your face. {partner.He} went a bit grey going up the steps, and then {partner.he} said that a person could see that you'd never owned a hotel.` },
        ] },
        buy: { say: `Buy the half anyway.`, hint: `It'd pay for a few years. And {partner.he} wouldn't be by {partner.him}self at the end.`, cost: 'half', does: [buys(1), new Bond('partner', 'v2_isle_yes', 24), new Name('generosity', 3), new Then('summer', [300, 460])], ends: `{partner.He} cried on your collar. You signed it on somebody's back. You've written a date on the inside of your wardrobe door, in pencil, with a question mark.` },
        annex: { if: (s) => !!annexOf(s.w), say: `Mention it to the people over the umbrella shop.`, hint: `They'd like you to buy it, and to keep a room free on the fourth floor. They'd pay half.`, cost: ['half', 2], does: [buys(1), new Bond('partner', 'v2_isle_yes', 14), (s) => { const a = annexOf(s.w)!; a.did++; a.owed++; written(s.w, 'Has a hotel. There is a room for us on the fourth floor, with the blind down.'); }, new Marks('fourth', 'yes'), new Then('summer', [300, 460])], ends: `They'd heard about the shoes. They'd got it down to a size eight and a half. There's a gentleman in 411 now, who never uses the bath.` },
        no: { say: `Go home, and say nothing.`, does: [new Slight('partner', 'v2_isle_no', 4), new On('eve', 1959, 0, 9)], ends: `{partner.He} waved from the end of the jetty until you couldn't see the suit.` },
      },
    },
    second: {
      stamp: 'ISLA DORADA', art: 'bar', with: ['partner'], broken: 'alone', mood: 'plain', size: 0.4,
      title: '{partner} has asked you again', words: `{partner.He} has forgiven you for the shoes. {partner.He} has had a man come and shut the window, because of {partner.his} chest, and the papers are on the bed. {partner.He} says that it doesn't have to be half. {partner.He} says that {partner.he} only wants somebody to ring up about it in the evenings.`,
      answers: {
        some: { say: `Take a quarter.`, cost: ['half', 2], hint: `You know what it'll be worth in the end. You'd be paying for the telephone calls.`, does: [buys(0.5), new Bond('partner', 'v2_isle_yes', 20), new Then('summer', [300, 460])], ends: `{partner.He} rings up at nine every night. {partner.He} tells you who was in the lift.` },
        no: { say: `"Ring me up anyway."`, does: [new Bond('partner', 'v2_isle_rang', 12), new On('eve', 1959, 0, 9)], ends: `{partner.He} did, too. {partner.He} never once mentioned shoes.` },
      },
    },
    alone: { stamp: 'A TELEGRAM', art: 'paper', mood: 'dark', size: 0.4, title: 'It was the stairs', words: `{partner.name} had got as far as the second landing. They found a brochure in {partner.his} hand, and a room key with a brass fish on it.`, answers: { ok: { say: `Keep the fish.`, does: [new Then('eve', [30, 60])], ends: `It's on a nail in your kitchen. It's room 1.` } } },

    // -------------------------------------------------------------- it pays, and then it's light
    summer: {
      stamp: 'THE SUITCASE', art: 'vault', with: ['partner', 'close'], broken: 'warned', mood: 'tense', size: 0.6,
      title: 'The suitcase was light',
      words: `Once a month somebody carries a suitcase from the counting room to the General's cousin, and then the General doesn't notice that there's a casino. On Friday it was four thousand short. The cousin weighed it in his hand. He didn't open it. He's very good.\n\nThere were three people who knew which night it was going. One is {partner}, who had to lie down when {partner.he} heard. One is you. You'd asked {close.name} to go along with it and carry the tickets, because {close.he}'s your {close.kin}, and because {close.he}'d never been anywhere.`,
      answers: {
        make: { say: `Make it up yourself, and don't say why it was short.`, cost: ['half', 5], hint: `The cousin would be satisfied. Somebody close to you would know that you knew.`, does: [new Marks('knew', 'yes'), new Dread('close', 'v2_isle_light', 8), new Owes('close', 'v2_isle_light', 14), new On('eve', 1958, 11, 31)], ends: `You counted it out on the bed. {close} came in to say goodnight, and saw what you were doing, and stood there with the door handle in {close.his} hand. "Goodnight," you said.` },
        ask: { say: `Ask {close}.`, hint: `{close.He}'s family, or as good as.`, does: [new Slight('close', 'v2_isle_asked', 12), new Marks('knew', 'yes'), new Talk(0, -2), new On('eve', 1958, 11, 31)], goes: [{ odds: 0.5, ends: `{close.He} gave you three thousand of it back in {close.his} hat. {close.He} had only wanted, {close.he} said, to see what it was like to order for the table.` }, { does: [new Wound('close', 'v2_isle_asked', 10)], ends: `{close.He} asked if you wanted to look in {close.his} shoes. {close.He} took them off, and threw them at you, one and then the other. They were very new shoes.` }] },
        cousin: { say: `"It's three days of rain. Tell the General that it rained."`, hint: `It goes by your nerve.`, goes: [{ odds: by('nerve', 0.2), does: [new Name('cunning', 3), new Learns('you', 'nerve', 1), new On('eve', 1958, 11, 31)], ends: `The cousin looked out of the window, at the sun on the sea. He said that he'd tell the General about the rain. He thinks that you're the only one of them with any manners.` }, { does: [sells(0.35), new Slight('partner', 'v2_isle_no', 6), new On('eve', 1958, 11, 31), buys(0.35)], ends: `They took half of your half. It was done with a rubber stamp. {partner} says that you should both have worn hats.` }] },
      },
    },
    warned: {
      stamp: 'A HARD SUMMER', art: 'telephone', mood: 'tense', size: 0.6,
      title: 'They want twelve pairs now',
      words: `[boy? {boy.name} has sent you a letter, which he must have had written for him. He hopes that your children are well. He would like twelve pairs, if it isn't a trouble, and he won't be asking again.|A man from the hotel rang up to say that there've been no lemons, and no buses, and that the General's wife has had her piano shipped to Florida.]\n\nIt's been a hard summer. The hotel's full. Everybody who's anybody has booked for New Year's Eve, and {close.name}, your {close.kin}, has asked if there's a room.`,
      answers: {
        sell: { if: owns, say: `Sell your half to somebody that you don't like.`, hint: `There's a queue. They'd remember afterwards who it was that sold.`, does: [sells(1.5), new Name('cunning', 6), new Talk(4, -8), new Marks('out', 'yes'), new On('eve', 1959, 0, 9)], ends: `He beat you down by nine dollars, and he's told everybody. He's bought himself a white suit.` },
        warn: { say: `Tell every family that has money there to get it out by Christmas.`, hint: `Nobody does that. They'd laugh, some of them, and then they wouldn't.`, does: [sells(0.8), new Talk(6, 18), new Name('honour', 8), new Marks('out', 'yes'), new Standing(5), new On('eve', 1959, 0, 9)], ends: `Two of them got out. The others rang each other up about it, and were very funny. You've kept one room, for one night.` },
        stay: { say: `Book the big table for New Year's Eve.`, hint: `You'd be there when it happened. You know that it's coming, and they don't.`, does: [new Marks('plane', 'yes'), new On('eve', 1958, 11, 31)], ends: `You also hired an aeroplane, with a pilot who doesn't drink, and told him to wait at the far end of the field with his lights off. He thinks that it's a woman.` },
      },
    },
    eve: {
      stamp: 'NEW YEAR\'S EVE', art: 'stage', with: ['close'], broken: 'postcard', mood: 'dark', size: 0.95,
      title: 'The band stopped at midnight',
      words: `The General wished everybody a happy new year, and went out to get some air, and got on a boat. By ten past twelve the waiters had all gone. You can hear horns in the streets, and it isn't for the new year.\n\n[plane:yes? Your aeroplane's where you left it, with its lights off.|There's one aeroplane left on the field. It belongs to a senator who's too drunk to find it, and you've got his keys.] It has four seats, and one's yours. [partner? {partner.name} is sitting on the stairs with {partner.his} collar undone, and can't get up them, or down.|] {close.name} has hold of your sleeve. [boy? {boy.name} has brought your bags, out of habit, and says that he's an old man who carried bags for the General's friends, and nobody's going to ask him about shoes tonight.|] There's a singer, too, of about nineteen, in somebody else's dinner jacket. She's from Ohio, and she keeps asking what time it is.`,
      answers: {
        family: { say: `[partner? {partner}, {close}, and the girl from Ohio.|{close}, and the girl from Ohio, and the cook.]`, hint: `[boy? It's what anybody would do. {boy} would be left holding the bags.|It's what anybody would do.]`, does: [left('boy'), new Owes('partner', 'v2_isle_seat', 40), new Owes('close', 'v2_isle_seat', 26), new Then('morning', [1, 2])], ends: `[boy? {boy} shut the door of the aeroplane for you. He knocked on it twice, the way that you do with a taxi.|The pilot asked if there was anybody else. You said that there was, and to go.]` },
        old: { if: ['boy', 'partner'], say: `{partner}, {boy}, and the girl from Ohio.`, hint: `{close} is young, and has two legs, and stole from you.`, shut: (s) => (s.x.knew === 'yes' ? undefined : `You've no reason to leave ${him(s.p('close')!)}.`), does: [left('close'), new Owes('partner', 'v2_isle_seat', 40), new Owes('boy', 'v2_isle_seat', 40), new Wound('close', 'v2_isle_left', 44), new Name('menace', 4), new Then('morning', [1, 2])], ends: `You took {close.his} hand off your sleeve, one finger after another. "It was four thousand," you said. {close.He} asked if you were joking. Everybody in the aeroplane looked at their knees.` },
        out: { say: `Put four of them on it, and stay.`, hint: `There's a fishing boat, sometimes. It goes by your nerve.`, goes: [{ odds: by('nerve', 0.3, 0.85), does: [new Marks('home', 'boat'), new Owes('partner', 'v2_isle_seat', 50), new Owes('close', 'v2_isle_seat', 50), new Owes('boy', 'v2_isle_seat', 50), new Name('honour', 12), new Learns('you', 'nerve', 1), new Talk(8, 10), new Then('morning', [6, 9])], ends: `You walked down to the harbour in a paper hat, singing. Everybody was singing. You got two days in the bottom of a boat with a man called Jesús and four hundred lobsters, and you've never been able to eat one since.` }, { does: [new Owes('partner', 'v2_isle_seat', 50), new Owes('close', 'v2_isle_seat', 50), new Owes('boy', 'v2_isle_seat', 50), new Name('honour', 12), new Talk(8, 10), (s) => { s.you.health = Math.max(20, s.you.health - 30); s.you.island = undefined; }, new Heat(8), new Then('morning', [9, 14])], ends: `They kept you for six days in the kitchen of your own hotel. They weren't cruel. They made you peel. One of them was wearing a very good pair of boots, and when you looked at them he looked at you, and on the seventh day somebody had left the yard door open.` }] },
      },
    },
    morning: {
      stamp: 'NEW YEAR\'S DAY', art: 'paper', mood: 'warm', size: 0.4,
      title: 'There are chickens in the lobby',
      words: `It was in the newsreel. Somebody has put chickens in the lobby, and a boy with a beard's asleep in the big chair with his boots on the arm of it. They look like size nines. The man at the bank says that half of a hotel is what he'd call an interesting piece of paper.\n\n[partner? {partner} watched it twice round, holding your arm. {partner.He} said that they'd kept the brass very nice.|You watched it twice round. They've kept the brass very nice.]`,
      opens: [(s) => { s.you.island = undefined; }],
      answers: {
        frame: { say: `Frame the paper.`, does: [new Learns('you', 'acumen', 1), new Written('{you} got off Isla Dorada on the last night of 1958.')], ends: `It hangs in the hall. People ask you what it cost, and you tell them who was on the plane.` },
        shoes: { if: 'boy', say: `Send a dozen pairs to the hotel, care of the front desk.`, cost: 'small', hint: `Size nine.`, does: [new Says('noticed', () => ({ how: 'knew' })), new Name('cunning', 4), new Written('{you} got off Isla Dorada on the last night of 1958.')], ends: `There was a postcard in the spring. It had a palm tree on it, and it said that they were a bit tight.` },
      },
    },
    postcard: {
      stamp: 'A POSTCARD', art: 'paper', mood: 'plain', size: 0.3,
      title: 'It was posted on New Year\'s Eve',
      words: `[partner? It's from {partner.name}. It has the hotel on it, in colours that you don't get in nature. "Wish you were here," it says. "Full to the doors."|It's one of the hotel's own, in colours that you don't get in nature, and there's no name on it. "Full to the doors," it says.] It got here nine days after the chickens did.\n\n[out:yes? You were out of it by then. There are people who won't sit next to you now, because you were right.|You never bought it. You've been asked a good many times how you knew.]`,
      opens: [(s) => { if (!s.holds(said('knows:tell')) && s.x.out !== 'yes') left('partner')(s); s.you.island = undefined; }],
      answers: {
        shoes: { say: `"I look at people's feet."`, does: [new Name('cunning', 3), new Talk(2, 4)], ends: `Nobody has ever understood it, and nobody has ever asked you to explain.` },
        luck: { say: `"I don't like anything that I can't drive to."`, does: [new Name('honour', 1)], ends: `It's become a saying. There are people who've sold boats.` },
      },
    },
  },
  after: (s) => TOLD.find(([when]) => s.holds(when))?.[1],
});
