// The table in the mountains. The wars are costing everybody money, and somebody has to call every family to one hotel. If he has kept his
// word all his life, they ask him to send the invitations, because he's the one person that nobody would think was setting a trap. There
// are six chairs and seven families. What's agreed there is the Commission, on his terms, some years before anybody else would have
// thought of it. The one who was left out is very polite about it.
import { Esteem, Learns, Name, Owes, Shame, Slight, Standing, Written } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage, When } from '../../../cards/stage';
import { Later, PersonPart } from '../../../directors/parts';
import { liveOutfits } from '../../../family';
import { closeWar } from '../../../ops';
import type { World } from '../../../types';
import { chron, isAlive, P } from '../../../world';
import { free, me, members, mine, orgOf, type Ctx } from '../../kit';
import { dinnerOf } from '../../dinner/kit';
import { openMountain } from '../../dinner/mountain';
import { by, Only, sum } from '../cast';
import { Marks, said, Story, Then } from '../kit';
import { Talk } from '../results';

/** The other families, the biggest first. */
function bosses({ w }: Ctx): number[] {
  return liveOutfits(w).filter((o) => o.id !== mine(w)?.id).map((o) => ({ b: P(w, o.boss), n: members(w, o).length + (o.small ? 0 : 30) })).filter((x) => x.b && free(w, x.b) && x.b.id !== me(w).id).sort((a, b) => b.n - a.n).slice(0, 6).map((x) => x.b!.id);
}
/** Whether anybody would come if it was he who asked. */
const trusted = (s: Stage) => { const o = mine(s.w); return (!!o && orgOf(s.w, o).word >= 50) || s.you.rep.honour >= 18; };
const agreed = (w: World, key: string) => !!dinnerOf(w)?.mountain?.matters.find((m) => m.key === key)?.passed;
/** The table itself, which goes on by itself from then on (commission.ts). */
function found(s: Stage) {
  const { w } = s, d = dinnerOf(w), o = mine(w); if (w.commission || !d?.mountain || !o) return;
  const seats = [o.id, ...d.chairs.map((id) => (id === null ? undefined : P(w, id)?.outfitId))].filter((x): x is number => x !== null && x !== undefined && !w.outfits[x].dissolved), yours = d.mountain.matters.filter((m) => m.passed).length === 3;
  const chair = yours ? o.id : seats[1] ?? o.id; w.commission = { seats, chair, booksOpen: true, narcotics: 'banned', formed: w.day, votes: [], sanctioned: [], grievances: [] };
  if (agreed(w, 'peace')) for (const x of w.wars) if (x.ended === undefined && seats.includes(x.a) && seats.includes(x.b)) closeWar(s.c, x, w.outfits[x.a], w.outfits[x.b], ['a telephone call from a hotel']);
  chron(w, { kind: 'commission', head: 'A table for the families', text: `In a hotel in the mountains six families sat down at one table, years before anybody thought that they would. It was ${s.you.first} ${s.you.last} who had sent the invitations, and drawn up the seating. ${yours ? `They gave ${o.name} the chair` : `${w.outfits[chair].name} has the chair`}. They call it the Commission.`, people: [s.you.id, ...d.guests.map((g) => g.id)], houses: [s.you.houseId], weight: 5, public: false });
}

/** How it's told, years later. The first of them that's so. */
const TOLD: readonly (readonly [When, string])[] = [
  [said('asked:no'), '{elder.name} came by tram to ask {you} to write to all the families, because nobody had anything against {you.him}, and was told that it would be nice to keep it like that.'],
  [[said('invitation:go'), 'gate:in'], '{you} wasn\'t asked to the hotel in the mountains, and went anyway, and walked in during the fish with a toaster.'],
  [said('invitation:go'), '{you} wasn\'t asked to the hotel in the mountains, and went anyway, and they helped {you.him} to turn the car round.'],
  [said('invitation:stay'), 'When all the families went to a hotel in the mountains {you} wasn\'t asked, and sat down at home and made a list of why, on both sides of the paper.'],
  [said('nothing'), '{you} told all the families that it was a wedding, and got them round one table in the mountains, and they said no to everything and took their toasters home.'],
  [said('seventh:face'), '{you} got all the families to a hotel in the mountains, where there was a chair too few, and told {out.name} so to {out.his} face.'],
  [said('seventh:chair'), '{you} got all the families to a hotel in the mountains, where there was a chair too few, and promised {out.name} the next one that was empty.'],
  [said('seventh:stool'), '{you} got all the families to a hotel in the mountains, where there was a chair too few, and told {out.name} that it was the hotel\'s fault.'],
  [said('home'), '{you} told all the families that it was a wedding, and got them round one table in the mountains, and there\'s been a table ever since.'],
];

export const MOUNTAINS = new Story('v2_mountains', {
  name: 'The table in the mountains', about: 'Every family in one hotel, before there\'s a Commission. There are six chairs and seven families.',
  years: [1924, 1930], rests: 200, first: 'letter', needs: ['in the life', 'an outfit'], weight: 1.5,
  arranges: ({ w }) => { w.commission = undefined; },
  cast: { six: new Only((c) => !c.w.commission && bosses(c).length === 6) },
  later: {
    elder: new PersonPart({ life: true, age: [30, 95], also: (p, c) => bosses(c).includes(p.id), better: (p) => Math.max(1, p.standing) }),
    out: new Later(), price: sum(700),
  },
  doors: {
    letter: (s) => (trusted(s) ? 'asked' : 'invitation'),
    after: (s) => (Number(dinnerOf(s.w)?.end ?? 0) > 0 ? (isAlive(P(s.w, dinnerOf(s.w)?.mountain?.out)) ? 'seventh' : 'home') : 'nothing'),
  },
  chapters: {
    asked: {
      stamp: 'THE FAMILIES', art: 'envelope', with: ['elder'], meets: ['elder'], mood: 'tense', size: 0.6,
      title: 'They\'d like you to send the invitations',
      words: `{elder.name} came by himself, on a tram, which nobody will believe. {elder.He} runs {elder.outfit}, and {elder.he} hasn't slept in the same bed twice since Easter. {elder.He} put a bag of oranges on your table and said that it's costing everybody too much.\n\nThere's a hotel in the mountains that's shut for the winter. It has a dining room with one big table. If {elder} wrote to the others, they'd think that it was a trap, and they'd be right to, {elder.he} says, because it would've crossed {elder.his} mind. If any of the others wrote, {elder.he} wouldn't go. They've been round everybody twice. You're the only one that nobody could think of a reason about.`,
      answers: {
        yes: { say: `"Give me the addresses."`, hint: `It'd be your table. You'd decide who sat at it.`, cost: 'price', does: [new Talk(4, 4), new Learns('you', 'presence', 1), new Then('hotel', [14, 24])], ends: `You wrote them yourself, with a pen. You said that it was a wedding. All six of them bought a present.` },
        no: { say: `"I'd sooner that nobody could think of a reason next year as well."`, hint: `Somebody else will do it in the end.`, does: [new Esteem('elder', 'v2_mount_no', 6), new Name('honour', 2)], ends: `{elder.He} thought about that all the way down your stairs. {elder.He} left the oranges.` },
      },
    },
    invitation: {
      stamp: 'THE FAMILIES', art: 'envelope', mood: 'plain', size: 0.4,
      title: 'It says that it\'s a wedding',
      words: `Somebody has called every family to a hotel in the mountains. The card says that it's a wedding, and doesn't say whose. It didn't come to you. You saw it on somebody else's mantelpiece, propped up against the clock, where you'd be sure to notice it.\n\nThere was a lot of talk beforehand about who might send them. Your name came up, you're told, and somebody laughed.`,
      answers: {
        go: { say: `Go anyway. Take a present.`, hint: `It goes by your nerve.`, goes: [{ odds: by('nerve', 0.1, 0.75), does: [new Marks('gate', 'in'), new Talk(8, 2), new Name('menace', 3), new Learns('you', 'nerve', 1)], ends: `You walked in during the fish, with a toaster in a ribbon. Nobody knew what to do, so somebody got you a chair. Nothing was agreed, because everybody was thinking about how you'd got past the gate. But they all know your face now.` }, { does: [new Talk(-3, -2), new Standing(-3)], ends: `There were two men at the gate with a list. They were extremely nice about it. They helped you to turn the car round, and one of them asked if the toaster was for them.` }] },
        stay: { say: `Stay at home, and ask yourself why they laughed.`, does: [new Learns('you', 'acumen', 1), new Name('honour', 2)], ends: `You made a list. It took one side of a sheet of paper, and then the other.` },
      },
    },
    hotel: {
      stamp: 'THE HOTEL', art: 'door', mood: 'tense', size: 0.7,
      title: 'There\'s one chair too few',
      words: `The hotel's shut up for the winter, with sheets on everything. They've all come. There are cars down the drive as far as the gate, and six people in the lobby who've each said that they'd never be in a room with one of the others, stamping the snow off, and handing you a toaster.\n\nThe manager took you to one side. There was a big party in August, and somebody danced on a chair. There are six left that match. He could bring up a stool from the bar. You both looked at it. You can't put the head of a family on a stool.`,
      answers: {
        sit: { say: `"Give me ten minutes with the plan."`, hint: `You keep one chair yourself. Somebody goes without. Then there are three things to be agreed.`, does: [(s) => openMountain(s.c, bosses(s.c)), new Then('after', [1, 1])], ends: `You took the sheet off the table yourself. Underneath, somebody had left a paper hat.` },
      },
    },
    seventh: {
      stamp: 'THE LOBBY', art: 'door', with: ['out'], broken: 'home', mood: 'tense', size: 0.7,
      brings: (c) => { const id = dinnerOf(c.w)?.mountain?.out; return id === undefined ? {} as Record<string, number> : { out: id }; },
      title: '{out} has been sitting in the lobby',
      words: `It's done. They're in there now, on the brandy, telling each other that they'd always said so. {out.name} has been out here since noon under a stuffed elk, with {out.his} hat on {out.his} knee. Somebody took {out.him} a sandwich.\n\n{out.He} runs {out.outfit}. {out.He} drove for nine hours to get here. {out.He} stands up when {out.he} sees you, and asks if it went well.`,
      opens: [found],
      answers: {
        face: { say: `Tell {out.him} to {out.his} face: there were six chairs, and you chose.`, hint: `{out.He}'d hate it. {out.He}'d never be able to say that you hid.`, does: [new Shame('out', 'v2_mount_face', 12), new Esteem('out', 'v2_mount_face', 18), new Name('honour', 6), new Talk(4, 8), new Then('home', [60, 90])], ends: `"I see," {out.he} said. "Thank you for telling me." {out.He} shook your hand. {out.He} asked if you'd mind signing the back of the menu, as a souvenir, and {out.he} folded it up very small. {out.He}'ll be polite to you for the rest of {out.his} life.` },
        chair: { say: `"The next one that's empty is yours. You've got my word."`, hint: `It's a promise. There'll be an empty one, sooner or later, and {out.he} knows how they come to be empty.`, does: [new Owes('out', 'v2_mount_next', 10), new Slight('out', 'v2_mount_face', 6), new Marks('next', 'yes'), new Talk(3, 5), new Then('home', [60, 90])], ends: `{out.He} looked through the glass at the six of them. You saw {out.him} looking at each one in turn, for about the same length of time. "I can wait," {out.he} said.` },
        stool: { say: `"There weren't enough chairs. It was the hotel's fault."`, hint: `It's true.`, does: [new Shame('out', 'v2_mount_stool', 26), new Then('home', [60, 90])], ends: `"Of course," {out.he} said. "These old places." On the way out {out.he} stopped by the bar, and had a long look at the stool.` },
      },
    },
    nothing: {
      stamp: 'THE HOTEL', art: 'door', mood: 'plain', size: 0.4,
      title: 'Nobody agreed to anything',
      words: `Three questions were asked, and it was no to all of them. They were very civil. They ate everything, and drank the cellar, and took their toasters home again.\n\nThere'll be a table one day. Everybody who was there has seen what it would look like now. They'll only want somebody else to lay it.`,
      answers: { ok: { say: `Put the sheets back on.`, does: [new Talk(3, 0), new Learns('you', 'acumen', 1)], ends: `The manager has sent you a bill for the brandy, and a chair.` } },
    },
    home: {
      stamp: 'THE FAMILIES', art: 'table', mood: 'warm', size: 0.5, meets: ['elder'],
      title: 'They\'ve started to ask first',
      words: `There's been a quarrel over a dance hall, and two of them wanted to do something about it, and neither of them did. They sent a boy to ask. It went round the six in an afternoon, and came to you last, on the back of a laundry list, for you to sign.\n\nThe florist has sold the second van. He told your cook that he doesn't know what's happened to the city.`,
      opens: [(s) => { if (!s.w.commission) found(s); }],
      answers: {
        sign: { say: `Sign it.`, does: [new Talk(4, 6), new Standing(6), new Name('honour', 3), new Written('{you} sent the invitations, and there has been a table ever since.')], ends: `You signed it. It was a very small dance hall.` },
        read: { say: `Read the whole laundry list first.`, does: [new Learns('you', 'acumen', 1), new Standing(4), new Name('cunning', 2)], ends: `There were eleven shirts on it, and somebody has been putting on weight. You signed it, and wrote that down as well.` },
      },
    },
  },
  after: (s) => TOLD.find(([when]) => s.holds(when))?.[1],
});
