// The line on the map. A planner whom nobody can push is going to drive an expressway through the player's street. If he has a friend in an
// office he hears of it two years early, while it's still pencil, and can go and ask. Nobody ever has. The planner says yes, and then puts
// the pencil down on his side of the table, because the road has to go somewhere: which one, then? If he has no friend there, he reads
// about it on the day that the letters go out, and what's left to ask for is one side of the street or the other. The road is really built,
// and stays on the map (road/road.ts). In the end somebody sends the planner a letter.
import { Block, Bond, Dread, Esteem, Gain, Learns, Name, Owes, Slight, Standing, Wound, Written } from '../../../cards/results';
import '../../../cards/family/card';
import { addWords } from '../../../cards/say';
import type { Stage } from '../../../cards/stage';
import type { Cast, Ref } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { Later, NotePart, PersonPart, SumPart } from '../../../directors/parts';
import { HOODS } from '../../../data/places';
import { holdOf, seatsOf } from '../../../seats';
import { makeThing } from '../../../things';
import type { Person, World } from '../../../types';
import { feel, isAlive, kinWord, P, remember } from '../../../world';
import { draws, endsFor, inks, instead, moveHome, moves, opens, roadOf, type RoadKind } from '../../road/road';
import { era, me, mine, venuesOf, type Ctx } from '../../kit';
import { arrival, by, notIn, Only, stranger, sum } from '../cast';
import { Deed, Marks, said, Story, Then } from '../kit';
import { Earns, Noise, Talk } from '../results';

// ---------------------------------------------------------------- who's in it

/** Somebody in an office who'd get into trouble for him: he's on the payroll, he owes him, or he likes him. */
const OFFICES = ['council', 'mayor', 'ward', 'clerk', 'union'];
const wellWith = (w: World, p: Person) => { const f = feel(w, p.id, me(w).id); return f.affection + f.respect + f.trust >= 30 || seatsOf(w).some((s) => s.holder === p.id && ['owned', 'compromised', 'indebted', 'friendly'].includes(holdOf(w, s, me(w).outfitId))); };
const inOffice = (w: World, p: Person) => ['official', 'politician', 'wardheeler'].includes(p.role) || seatsOf(w).some((s) => s.holder === p.id && OFFICES.includes(s.kind));

/** Somebody whom he knows, or could, who lives in a poorer place that the road could go through. The nearest to him, if there is one, and if there isn't, one of the people of the poorest streets. */
class Elsewhere extends Close {
  private readonly there_ = (c: Ctx, p: Person) => p.outfitId === null && c.w.hoods[p.hood].wealth <= 3 && instead(me(c.w).hood).includes(p.hood);
  constructor() { super([RING.siblings, RING.siblingsMates, RING.matesSiblings, RING.matesParents, RING.parents, RING.uncles, RING.children, RING.childrensMates, RING.nephews, RING.cousins, RING.friends], { age: [24, 74], also: (p, c) => p.outfitId === null && p.role !== 'priest' && p.houseId !== me(c.w).houseId }); }
  fits(c: Ctx, so: Cast): [Ref, number][] {
    const near = super.fits(c, so).filter(([id]) => this.there_(c, c.w.people[Number(id)])); if (near.length) return near;
    const all = Object.values(c.w.people).filter((p) => isAlive(p) && this.suits(c, p, so) && this.there_(c, p)), low = Math.min(...all.map((p) => c.w.hoods[p.hood].wealth));
    return all.filter((p) => c.w.hoods[p.hood].wealth === low).map((p) => [p.id, 1]);
  }
  holds(c: Ctx, who: Ref) { return isAlive(P(c.w, Number(who))); }
}
/** What an outfit has in one neighbourhood. */
const held = (w: World, p: Person, hood: number) => { const o = p.outfitId === null ? undefined : w.outfits[p.outfitId]; return o ? venuesOf(w, o).filter((v) => v.hood === hood).length : 0; };
/** Where the road would hurt him the most. */
const ground = (w: World, p: Person, not: number) => instead(me(w).hood).filter((k) => k !== not).map((k) => ({ k, n: held(w, p, k) })).filter((x) => x.n >= 1).sort((a, b) => b.n - a.n)[0];
const place = (s: Stage, key: string) => HOODS[s.x[key] === undefined || s.x[key] === '' ? roadOf(s.w)?.mid ?? s.you.hood : Number(s.x[key])];
const ends = (w: World) => { const r = roadOf(w); return r ? [r.way[0], r.way[r.way.length - 1]] : endsFor(me(w).hood) ?? [0, 1]; };
/** {inat}: where it comes into the borough. {outat}: where it goes out. {over}: whose houses it takes. {pplace}, {rplace}: the two that he could have instead. {street}: the player's own. */
addWords({
  inat: (s) => HOODS[ends(s.w)[0]].name, outat: (s) => HOODS[ends(s.w)[1]].name, over: (s) => HOODS[roadOf(s.w)?.mid ?? s.you.hood].name, overstreet: (s) => HOODS[roadOf(s.w)?.mid ?? s.you.hood].streets[0],
  pplace: (s) => place(s, 'pmid').name, rplace: (s) => place(s, 'rmid').name, ownstreet: (s) => HOODS[s.you.hood].streets[0],
});

// ---------------------------------------------------------------- what's done

const lays = (kind: RoadKind, mid: (s: Stage) => number, his = true) => (s: Stage) => { draws(s.w, kind, mid(s), { by: his ? s.you.id : undefined, planner: s.p('planner'), seen: true }); };
const home = (s: Stage) => s.you.hood;
/** Whoever sends the letters. He isn't from the ward, and he lives a long way from any road. */
const planner = (c: Ctx, x: Cast): Cast => (isAlive(P(c.w, Number(x.planner ?? -1))) ? {} : { planner: arrival(c, { role: 'official', heritage: 'anglo', ages: [51, 62], sex: c.rng.chance(0.75) ? 'm' : 'f', hood: c.rng.pick(c.w.hoods.filter((h) => h.wealth >= 3 && h.id !== me(c.w).hood)).id }) });
/** The letters go out: from now on everybody knows. */
const letters = (s: Stage) => { if (!roadOf(s.w)) lays('own', home, false)(s); inks(s.w); };
/** The street goes, all but the people whom somebody found a room for. */
const goes = (s: Stage) => { const r = roadOf(s.w), p = s.p('neigh'); if (r && isAlive(p) && s.x.side !== 'odd' && s.x.kept !== 'yes' && p.hood === s.you.hood) r.gone += moveHome(s.c, p); if (r) r.gone += moves(s.c, r.mid, 5); };
const gone = (s: Stage) => { const r = roadOf(s.w), p = s.p('lost'); if (r && isAlive(p) && p.hood === r.mid) r.gone += moveHome(s.c, p); if (r && r.kind !== 'water') r.gone += moves(s.c, r.mid, 6); };
const opensIt = (s: Stage) => opens(s.w);
const wider = (s: Stage) => { const r = roadOf(s.w); if (r) { r.wide = true; if (r.kind !== 'water') r.gone += moves(s.c, r.mid, 6); } };
const kindOf = (s: Stage) => roadOf(s.w)?.kind ?? 'own';
const isKind = (...k: RoadKind[]) => (s: Stage) => k.includes(kindOf(s));

export const ROAD = new Story('v2_road', {
  name: 'The line on the map', about: 'A planner is going to put an expressway through your street. You can ask for it to go somewhere else, and he\'ll ask you where.',
  years: [1948, 1958], rests: 200, weight: 1.5, first: 'begins',
  // half of the time somebody in an office thinks well of him, so that both ways in are played
  arranges: (c) => { const { w, rng } = c; w.v2!.road = undefined; delete w.v2!.road; if (rng.chance(0.6)) { const p = Object.values(w.people).find((q) => isAlive(q) && inOffice(w, q) && stranger(w, q) && !q.inside && !q.away); if (p) remember(w, p.id, me(w).id, { kind: 'debt', act: 'favour', w: 30 }); } },
  cast: {
    where: new Only(({ w }) => !roadOf(w) && !!endsFor(me(w).hood) && instead(me(w).hood).length > 0),
    neigh: new PersonPart({ life: false, age: [35, 78], also: (p, { w }) => p.hood === me(w).hood && stranger(w, p) && p.role !== 'priest' && !kinWord(w, me(w), p) }),
    lost: new Elsewhere(),
    friend: new PersonPart({ age: [25, 85], optional: true, also: (p, c, so) => stranger(c.w, p) && inOffice(c.w, p) && wellWith(c.w, p) && notIn('neigh', 'lost')(p, c, so) }),
    pmid: new NotePart(({ w }, so) => w.people[Number(so.lost)]?.hood ?? 0),
  },
  later: {
    planner: new Later(),
    rival: new PersonPart({ optional: true, life: true, age: [21, 90], also: (p, { w }, so) => p.outfitId !== mine(w)?.id && w.outfits[p.outfitId!]?.boss === p.id && !!ground(w, p, Number(so.pmid)), better: (p, { w }, so) => ground(w, p, Number(so.pmid)).n ** 2 }),
    rmid: new NotePart(({ w }, so) => { const p = P(w, Number(so.rival ?? -1)); return (p && ground(w, p, Number(so.pmid))?.k) ?? ''; }),
    most: new NotePart(({ w }, so) => { const p = P(w, Number(so.rival ?? -1)), o = p && p.outfitId !== null ? w.outfits[p.outfitId] : undefined; return o && so.rmid !== undefined && so.rmid !== '' && held(w, p!, Number(so.rmid)) * 2 > venuesOf(w, o).length ? 'yes' : 'no'; }),
    kin: new NotePart(({ w }, so) => { const p = P(w, Number(so.lost ?? -1)); return p && kinWord(w, me(w), p) ? 'yes' : 'no'; }),
    priest: new PersonPart({ roles: ['priest'], age: [26, 90], optional: true, better: (p, { w }) => (p.hood === roadOf(w)?.mid ? 40 : 1) }),
    reporter: new PersonPart({ roles: ['reporter', 'editor'], life: false, age: [22, 75], optional: true }),
    legs: new SumPart(({ w }) => Math.max(era(w, 900), Math.round(me(w).wealth / 300) * 100)), price: sum(700), small: sum(150),
  },
  doors: {
    begins: (s) => (s.there('friend') ? 'map' : 'letter'),
    under: (s) => (isAlive(s.p('planner')) ? 'visitor' : 'box'),
  },
  deeds: { sold: (s) => { s.you.wealth += Math.round(s.n('price') * 2.6); (s.w.ledger ??= []).push({ day: s.w.day, line: 'five houses, sold to the city', amount: Math.round(s.n('price') * 2.6) }); } },
  chapters: {
    // -------------------------------------------------------------- with a friend in an office
    map: {
      stamp: 'A PARKED CAR', art: 'car', mood: 'dark', size: 0.5, with: ['friend', 'neigh'], broken: 'letter', brings: planner, opens: [lays('own', home, false)],
      title: 'There\'s nothing on it yet',
      words: `{friend.name}, who hears things early, won't come up. {friend.He}'s parked round the corner, and {friend.he} has spread a map of the city over the two of you like a rug. There's nothing on it yet except one line, in pencil. It comes in at {inat} and goes out at {outat}, and in between it's lying on your street.\n\nIt's an expressway, and it's two years off. The pencil is {planner.name}'s, who draws the city's roads. {planner.He} has an office with no elections in it, and has never learnt to drive. Somebody gave {planner.him} a car once, with a ribbon on. {planner.He} sent it back with a note about the tyres.\n\n"{planner.He} rubs things out," says {friend}. "I've seen {planner.him} do it. But {planner.he} presses so hard. You can always feel where it was, with your thumb."`,
      answers: {
        ask: { say: `"Would {planner.he} see me, if I asked?"`, hint: `Plenty of people have pushed {planner.him}. {friend} can't think of anybody who has asked.`, does: [new Marks('asked', 'yes'), new Then('table', [8, 16])], ends: `{friend} thinks about it as far as the lights. "Asked {planner.him} what?" {friend.he} says. For it to go somewhere else, you say. {friend} drives straight past your turning, and has to go round again.` },
        envelope: { say: `Send {planner.him} an envelope first.`, hint: `It has opened every other door in that building.`, cost: 'price', does: [new Gain('price'), new Marks('rude', 'yes'), new Then('table', [6, 12])], ends: `It's back the next morning, with a receipt. {planner.He} has counted it. {planner.He}'ll be in on Thursday until late, the note says, if there was something that you wanted to say.` },
        buy: { say: `Buy houses on the line, before anybody else knows.`, hint: `The city would pay more than twice what you did. Whoever sold them to you would find out why.`, cost: 'price', does: [new Marks('bought', 'yes'), new Learns('you', 'acumen', 1), new Deed('sold', 640), new Then('letter', [500, 620])], ends: `You get five, through a lawyer who doesn't ask. Number eighteen is {neigh.name}'s. {neigh.He} lets you have it for less than it's worth, since it's you, and shows you the trick to the back door.` },
        leave: { say: `"I never saw this."`, hint: `{friend} would sleep better. Nobody else on the street would be told for two years.`, does: [new Marks('hid', 'yes'), new Bond('friend', 'v2_road_quiet', 8), new Then('letter', [500, 620])], ends: `It won't go back into its tube. {friend} drives off with your street sticking out of the window.` },
      },
    },
    table: {
      stamp: 'THE FOURTH FLOOR', art: 'table', mood: 'warm', size: 0.6, with: ['planner', 'neigh'], broken: 'letter',
      title: 'All of it, in pear wood',
      words: `{planner.name} has the whole city on a table, in pear wood. {planner.He} carves it at night, a house at a time. {planner.He} has a pencil behind each ear, and a small tree stuck to {planner.his} sleeve. [rude:yes? "You'll want to check that it was all there," {planner.he} says, about the envelope. "Mind the harbour."|"You came up by the stairs," {planner.he} says. "Mind the harbour."]\n\nWhen a road's coming, the houses have to come off the table, and {planner.he} can't throw them away. There are shoeboxes to the ceiling, with the names of streets on them. People have sent lawyers up here, and a bishop. {planner.He} gives you half of a cheese sandwich, finds your street, and bends over it until {planner.his} nose is in the chimneys.\n\n"I've only ever seen it from above," {planner.he} says. "What's on it?"`,
      answers: {
        names: { say: `Tell {planner.him} who lives there, door by door.`, hint: `It's a long street. {planner.He} has got half a sandwich.`, does: [new Marks('how', 'names'), new Bond('planner', 'v2_road_names', 12), new Then('which', [5, 12])], ends: `You begin with {neigh.name} at number eighteen, who leaves a light on for whoever's last in. By number thirty {planner.he} has put {planner.his} sandwich down. By number forty {planner.he} wants to know who has got the dog. {planner.He} turns over to a clean page for the dog. "I'll come to you," {planner.he} says. "On Sunday. I'll have to bring something with me."` },
        please: { say: `"I'm asking you to put it somewhere else. Please."`, hint: `It's all that you've brought with you.`, does: [new Marks('how', 'please'), new Esteem('planner', 'v2_road_please', 14), new Then('which', [5, 12])], ends: `{planner.He} takes {planner.his} glasses off, and asks if you'd mind saying that again. "Thirty years," {planner.he} says. "They've all told me. The bishop told me." {planner.He} gets out a diary with nothing in it, and finds you a Sunday.` },
        sum: { say: `Tell {planner.him} what it earns in a year.`, hint: `You'd have to get it right. {planner.He} adds up for pleasure.`, goes: [
          { odds: by('acumen', 0.2), does: [new Marks('how', 'sum'), new Learns('you', 'acumen', 0.6), new Esteem('planner', 'v2_road_sum', 8), new Then('which', [5, 12])], ends: `{planner.He} adds it up twice, once from the bottom. Then {planner.he} finds eleven dollars that you'd missed, and puts them in. "It's a good street," {planner.he} says. "It'd be an expensive road. I could come to you on Sunday, and we could look for a cheap one."` },
          { does: [new Marks('how', 'sum'), new Then('letter', [240, 330])], ends: `{planner.He} writes it all down. Under it {planner.he} writes what the road would earn, and turns the paper round so that you can check it. It has two more noughts. You check it. {planner.He} shares out the rest of the sandwich.` },
        ] },
        who: { say: `"You'll have heard who I am."`, if: 'in the life', hint: `It's always been enough before.`, does: [new Marks('how', 'who'), new Learns('you', 'presence', 0.4), new Then('letter', [240, 330])], ends: `"Oh, yes," {planner.he} says. "That's what they told me about your street, when I drew a road down it. They said that it was only people like that." {planner.He} takes a pencil from behind {planner.his} ear, and goes over the line again.` },
      },
    },
    which: {
      stamp: 'YOUR TABLE', art: 'table', mood: 'tense', size: 0.7, with: ['planner', 'lost'], broken: 'letter', meets: ['rival', 'rmid', 'most', 'kin'],
      title: 'Which one, then?',
      words: `{planner.name} has walked, with {planner.his} pockets full. {planner.He} spreads the map on your table and rubs out your street with a piece of your bread. "It still has to get from {inat} to {outat}," {planner.he} says. "I went to see somebody else about that. I got soup."\n\nThen {planner.he} stands some things on the oilcloth in front of you. [rival? There's a dance hall, for {rplace}. {rival.name} has {rival.his} tables there, and nine hundred families have their beds.|] There's a church as big as a thimble, for {pplace}. {lost.name} lives behind that one[kin:yes? . {lost.He}'s your {lost.kin}, and {lost.he}| , and] lent you an umbrella once, and has never mentioned it. And there's a handful of matches, for legs, if it went round by the water. The city won't pay for legs.\n\n{planner.He} turns the pencil round, and puts it down on your side.`,
      answers: {
        rival: { say: `Push the dance hall over to {planner.him}.`, if: ['rival', (s) => s.x.rmid !== ''], hint: `[most:yes? It'd take the floor out from under {rival}. It's nearly everything that {rival.he} has.|{rival} would be a poorer {rival.man}.] The nine hundred families haven't done anything to you.`, does: [lays('rival', (s) => Number(s.x.rmid)), new Marks('named', 'rival'), new Name('cunning', 4), new Learns('you', 'cunning', 1), new Then('hall', [70, 130])], ends: `{planner.He} draws it while you watch, through {rplace}, in one go, without a ruler. In the corner {planner.he} writes the date, and that it was {planner.his} own idea. "People like it to be somebody's," {planner.he} says. The dance hall goes into {planner.his} top pocket. {planner.He} has brought the crumbs of your street in an envelope, in case you wanted them.` },
        parish: { say: `Push the church over to {planner.him}.`, hint: `They're people with nobody to write to. {lost} would think of you.`, does: [lays('parish', (s) => Number(s.x.pmid)), new Marks('named', 'parish'), new Learns('you', 'discretion', 0.6), new Then('letters', [70, 130])], ends: `You use one finger. {planner.He} draws it while you watch, and writes in the corner that it was {planner.his} own idea. "People like it to be somebody's," {planner.he} says, and puts the church into {planner.his} top pocket. It has a bell in it. You can hear it all the way down to the street door.` },
        water: { say: `Give {planner.him} the matches. You'll pay for the legs.`, cost: 'legs', booked: 'legs, for a road', hint: `It's a third of everything that you've got. Nobody would have to move, and nobody would believe it.`, does: [lays('water', (s) => s.you.hood), new Marks('named', 'water'), new Bond('planner', 'v2_road_legs', 24), new Name('generosity', 8), new Name('honour', 6), new Then('news', [300, 420])], ends: `{planner.He} counts them out along the edge of the map, one at a time, from {inat} to {outat}, and is eleven short. You find {planner.him} another box. "It'll be the prettiest thing that I've ever done," {planner.he} says. "It doesn't make any sense at all."` },
        own: { say: `"Then put it back where it was."`, hint: `You'd know every one of them by name.`, does: [lays('own', home), new Marks('named', 'own'), new Esteem('planner', 'v2_road_back', 20), new Name('honour', 10), new Then('side', [20, 40])], ends: `{planner.He} looks at you, and then at the bread. {planner.He} doesn't have to measure it again. {planner.He} puts {planner.his} thumb on the paper and finds the place, and the pencil goes along it by itself.` },
        silent: { say: `"It isn't for me to say."`, hint: `Then {planner.he}'d have to choose. {planner.He} says that it goes where nobody asks {planner.him}.`, does: [lays('parish', (s) => Number(s.x.pmid), false), new Marks('named', 'silent'), new Then('letters', [70, 130])], ends: `"That's what the soup said," says {planner}. {planner.He} waits for a while, to be polite. Then {planner.he} puts the matches back in the box[rival? , and the dance hall back in {planner.his} pocket, because {rival.name} has a lawyer|]. That leaves the church. "Nobody has ever written to me from there," {planner.he} says, and draws it. It has a bell in it. You hear it all the way down the stairs.` },
      },
    },

    // -------------------------------------------------------------- somebody else's letter
    letters: {
      stamp: 'YOUR DOOR', art: 'door', mood: 'dark', size: 0.6, with: ['lost'], broken: 'priest', opens: [letters], meets: ['kin'],
      title: 'The umbrella',
      words: `{lost.name} is on your step in the rain, with a letter inside {lost.his} coat. Everybody in {pplace} had one on the same morning. It gives them ninety days, and doesn't say what for until the second page. {lost.He} has read it so often that it's coming apart at the folds.\n\n{lost.His} umbrella's in your hall, where it has been ever since. You've both seen it. {lost.He} doesn't say anything about it, and wipes {lost.his} feet.\n\n"You know people," {lost.he} says. "I thought, if there was somebody that a person could go and ask."`,
      answers: {
        tell: { say: `Tell {lost.him} how it was done.`, hint: `{lost.He}'d never find out from anybody else.`, does: [new Marks('told', 'yes'), new Wound('lost', 'v2_road_told', 16), new Esteem('lost', 'v2_road_told', 8), new Name('honour', 5), new Then('priest', [180, 280])], ends: `You tell {lost.him} about the table, and the bread, and the things that were on it. {lost.He} wants to know what they'd used for the church. When you've finished, {lost.he} folds the letter along what's left of the folds, says that it was good of you to tell {lost.him}, and takes the umbrella.` },
        rooms: { say: `Find {lost.him} rooms on your own street.`, cost: 'price', booked: 'rooms, for somebody else', hint: `It's a good street. It isn't going anywhere.`, does: [(s) => { const p = s.p('lost'); if (isAlive(p)) moveHome(s.c, p, s.you.hood); }, new Marks('roomed', 'yes'), new Bond('lost', 'v2_road_rooms', 26), new Block(4), new Then('priest', [180, 280])], ends: `They're across the way from yours, on the second floor. {lost.He} has told everybody on the stairs what you did for {lost.him}. When you open your curtains in the morning {lost.he}'s there, opening {lost.theirs}, and waves.` },
        lawyer: { say: `Get {lost.him} a lawyer for the hearing.`, cost: 'small', booked: 'a lawyer, for a hearing', hint: `You know how it ends. It might end later, and dearer.`, goes: [
          { odds: by('acumen', 0.25), does: [new Owes('lost', 'v2_road_lawyer', 16), new Block(3), new Then('priest', [260, 340])], ends: `It's on a Tuesday morning, when everybody's at work. The lawyer talks until four. The road's still coming, but it's coming in the new year, and every door in {pplace} will have a third more than the letter said. {lost} sends you a cake with your name on it.` },
          { does: [new Owes('lost', 'v2_road_lawyer', 8), new Then('priest', [180, 280])], ends: `It's on a Tuesday morning, when everybody's at work. It takes nine minutes. The lawyer sends you a copy of what was said, and it's dated the Monday. {lost} writes to thank you for trying.` },
        ] },
        nobody: { say: `"There isn't anybody."`, hint: `{lost.He}'d believe you.`, does: [new Marks('lied', 'yes'), new Learns('you', 'discretion', 0.6), new Then('priest', [180, 280])], ends: `"No," says {lost}. "I didn't think so. I only thought that I'd ask." You hold out the umbrella. {lost.He} won't take it. You'll be wanting it, {lost.he} says, to go to work in.` },
      },
    },
    hall: {
      stamp: 'YOUR TABLE', art: 'bar', mood: 'tense', size: 0.6, with: ['rival'], broken: 'priest', opens: [letters], meets: ['small'],
      title: '{rival} is getting up a petition',
      words: `{rival.name} has come to your side of the city without anybody behind {rival.him}, carrying a clipboard. {rival.He} has had a letter. So has everybody else in {rplace}, but {rival.he} has had eleven, one for each door. There are two hundred names on the clipboard, and some of them are even alive.\n\n"You can't shoot a road," says {rival}. {rival.He} has looked into it. So {rival.he}'s asking all the families to stand together for once, over something that isn't their own. {rival.He} heard that it was meant to go through yours at first. {rival.He} thinks that you must have been worried sick.\n\n{rival.He} has brought a pen.`,
      answers: {
        sign: { say: `Sign it, and put something in the tin.`, cost: 'small', booked: 'a petition against a road', hint: `It goes by your discretion. {rival.He}'ll be watching your face.`, goes: [
          { odds: by('discretion', 0.3), does: [new Bond('rival', 'v2_road_signed', 14), new Name('cunning', 4), new Then('priest', [180, 280])], ends: `You sign under a man who died in the flu. {rival} shakes your hand with both of {rival.his}, and says that {rival.he} won't forget who stood by {rival.him}. {rival.He} has got you down for a speech.` },
          { does: [new Wound('rival', 'v2_road_pushed', 20), new Slight('rival', 'v2_road_petition', 12), new Then('priest', [180, 280])], ends: `You sign it, and ask how {rival.he} thinks that they'll get round the dance hall. {rival.He} hadn't said that it went through the dance hall. {rival.He} takes back the pen, and puts the top on, and it takes {rival.him} several goes.` },
        ] },
        room: { say: `"Bring your tables over to my side. For a third."`, if: 'an outfit', hint: `{rival.He}'d be paying you rent, and thanking you for it.`, does: [new Earns('price', 2, 'rent, for somebody else\'s tables'), new Owes('rival', 'v2_road_tables', 14), new Noise('rackets', 5), new Name('cunning', 3), new Then('priest', [180, 280])], ends: `They come across on the Friday night, eleven of them, with the felt still on. {rival} walks alongside with a hand on each, as you would with a horse. {rival.He} says that you've been very decent. {rival.He} says so to everybody, and {rival.his} own people have begun to look at you as they used to look at {rival.him}.` },
        tell: { say: `"It was you or me. I said you."`, hint: `{rival.He}'d hate you, and there isn't much that {rival.he} could pay anybody to do about it.`, does: [new Wound('rival', 'v2_road_pushed', 22), new Dread('rival', 'v2_road_pushed', 20), new Name('menace', 6), new Talk(5, 0), new Then('priest', [180, 280])], ends: `{rival.He} looks at the clipboard, all the way down, and turns over the page, and looks at that. "With what?" {rival.he} says. "What did you give {planner.him}?" Bread, you say. {rival.He} leaves you the pen.` },
      },
    },
    priest: {
      stamp: 'AFTER THE LAST ONE', art: 'church', mood: 'plain', size: 0.7, meets: ['priest'], with: ['priest'], broken: 'ribbon', opens: [gone],
      title: 'Two buses, with a parcel',
      words: [
        [(s) => s.x.named === 'silent', `{priest.name} had the last service in {over} on Sunday, and on Monday they took the bell out. {priest.He} has come to you on two buses, with a parcel on {priest.his} knees. It's the register, with everybody who was ever christened there, and {priest.he} doesn't know where to put it.\n\n"You mustn't think that I'm angry with {planner.name}," {priest.he} says. "{planner.He} came to see me before anybody. {planner.He} put a pencil down on my table, and asked which one {planner.he} should have, if {planner.he} didn't have us. I didn't say anything. I gave {planner.him} soup. I thought that if nobody told {planner.him}, {planner.he} couldn't draw it."\n\n{priest.He} moves the parcel along, so that it's on your half of the table. "I hear that you didn't say anything either."`],
        `{priest.name} had the last service in {over} on Sunday, and on Monday they took the bell out. {priest.He} has come to you on two buses, with a parcel on {priest.his} knees. It's the register, with everybody who was ever christened there, and {priest.he} doesn't know where to put it.\n\n"You mustn't think that I'm angry with {planner.name}," {priest.he} says. "{planner.He} came to see me before anybody. {planner.He} put a pencil down on my table, and asked which one {planner.he} should have, if {planner.he} didn't have us. I couldn't say anything. I gave {planner.him} soup."\n\n{planner} had shown {priest.him} the map. {planner.He}'s proud of it. {priest.He} had held it up to the window, to be polite, and there was another line on it, that somebody had rubbed out. You could hardly see it. You could feel it with your thumb.`,
      ],
      answers: {
        say: { say: `"It was my street. I told {planner.him} yours."`, if: 'named:parish,rival', hint: `{priest.He} knows. {priest.He} has come on two buses.`, does: [new Marks('told', 'yes'), new Esteem('priest', 'v2_road_said', 16), new Name('honour', 8), new Learns('you', 'presence', 0.5), new Then('ribbon', [220, 320])], ends: `"Yes," says {priest.first}. "Thank you." {priest.He} asks if that's coffee. {priest.He} has two cups, and tells you who married whom in {over}, and which of them shouldn't have. You find the parcel on the chair when {priest.he}'s gone. {priest.He} must be getting forgetful, {priest.he} says, when you ring.` },
        keep: { say: `Offer to keep the book.`, hint: `People need their names, for passports and pensions. They'd all be coming to you.`, does: [new Marks('book', 'yes'), new Bond('priest', 'v2_road_book', 12), new Block(5), (s) => { makeThing(s.w, 'register', `The register from ${HOODS[roadOf(s.w)?.mid ?? s.you.hood].name}`, { owner: s.you, text: 'Everybody who was ever christened there. It came on two buses.' }); }, new Then('ribbon', [220, 320])], ends: `You put it over the stove, where it's dry. The first of them comes on the Thursday, in his good hat. He's trying to find out if he's old enough to retire. He isn't, by a year, and he looks at you as if there was something that you could do about it.` },
        roof: { say: `Pay for a roof somewhere else.`, cost: 'price', booked: 'a roof', hint: `{priest.He}'d take it. {priest.He}'d want to know what to put on the wall.`, does: [new Marks('roof', 'yes'), new Esteem('priest', 'v2_road_roof', 12), new Name('generosity', 6), new Written('{you} paid for a new roof for the people of {over}, and wouldn\'t have {you.his} name on it.', 'priest', { weight: 2, public: true }), new Then('ribbon', [220, 320])], ends: `There's a shut shoe shop near where most of them have gone, with good light. {priest.He} rings to ask what name should go up. You say that there's no need for one. {priest.He} says that people will wonder. There's a brass plate by the door now, and it says FROM SOMEBODY WHO WAS ASKED.` },
        which: { say: `"Which one would you have said?"`, hint: `{priest.He} has had a long time to think about it.`, does: [new Esteem('priest', 'v2_road_which', 6), new Learns('you', 'acumen', 0.6), new Then('ribbon', [220, 320])], ends: `"Yours," says {priest.first}. {priest.He} hasn't had to think. "I didn't know anybody on it." {priest.He} drinks {priest.his} coffee, and looks out of your window at the washing, and at {neigh.name} going in at eighteen with the shopping. "I do now, of course," {priest.he} says.` },
      },
    },
    news: {
      stamp: 'THE CLARION', art: 'paper', mood: 'light', size: 0.5, with: ['reporter'], meets: ['reporter'], broken: 'ribbon', opens: [letters],
      title: 'Who pays for legs?',
      words: `{reporter.name} has been out in a rowing boat, counting. There's going to be a road on the water from {inat} to {outat}, and it's got eleven hundred legs. It goes three miles out of its way. Nobody has had to move so much as a rabbit hutch, and {reporter.he} can't find out why.\n\n{reporter.He} has been to the city, which says that it didn't pay. {reporter.He} has been to {planner.name}, who showed {reporter.him} some matches. The Clarion thinks that it must be a scandal, and would like to know whose. {reporter.He} has got as far as a cheque, and the cheque has got as far as you.`,
      answers: {
        me: { say: `"It was me. I like the street."`, hint: `Your people would never forget it. The tax man would want to know what with.`, does: [new Talk(8, 8), new Block(14), new Standing(4), new Name('generosity', 8), new Noise('rackets', 12), new Written('The Clarion found out who had paid for the legs of the expressway. It was {you}.', () => [], { weight: 3, public: true }), new Then('ribbon', [240, 340])], ends: `They put it on page one, with a photograph of you, and one of a leg. {neigh.name} comes over from eighteen to shake your hand, and can't think what to say, and says that it must have been a lot of matches. There's a man from the tax office on the Tuesday. He can't think what to say either.` },
        herons: { say: `"It's because of the herons."`, hint: `Somebody would have to have heard of some herons.`, goes: [
          { odds: by('cunning', 0.3), does: [new Name('cunning', 5), new Learns('you', 'cunning', 1), new Marks('herons', 'yes'), new Written('The expressway goes round by the water because of the herons. There is a society for them now, and {you} has a medal from it.', () => [], { weight: 2, public: true }), new Then('ribbon', [240, 340])], ends: `There were four herons, it turns out, and they've been photographed. There's a society. Schoolchildren send it money. It has given you a medal, for services to herons, with one on it, standing on a leg.` },
          { does: [new Talk(3, 1), new Noise('rackets', 5), new Then('ribbon', [240, 340])], ends: `{reporter} writes it down, and asks how you spell it. On Sunday the Clarion has a drawing of you on page four, in a nest.` },
        ] },
        planner: { say: `"Ask {planner.name}. I can't drive a nail."`, hint: `{planner.He} doesn't tell lies. {planner.He} might not understand the question.`, does: [new Learns('you', 'discretion', 0.6), new Bond('planner', 'v2_road_view', 4), new Then('ribbon', [240, 340])], ends: `{planner} told {reporter.him} that somebody had asked nicely. {reporter} thinks that it's the best joke that anybody has made all year. They print it at the bottom of page two, and nobody believes a word.` },
      },
    },

    // -------------------------------------------------------------- his own street
    letter: {
      stamp: 'THE MORNING POST', art: 'envelope', mood: 'dark', size: 0.6, with: ['neigh'], broken: 'ribbon', brings: planner, opens: [lays('own', home, false), letters],
      title: 'Yours is only the steps',
      words: [
        [(s) => s.x.hid === 'yes', `The letters have come. People are standing at their doors with them, reading them out to one another, and finding that they're all the same. It's an expressway, from {inat} to {outat}, and it's taking the even numbers. {neigh.name} at number eighteen has ninety days. "Did you know anything about this?" {neigh.he} calls across to you. You've known for a year and a half.\n\nYours is different. You're on the odd side. The city regrets that it will be needing your front steps.`],
        [said('map'), `The letters have come. People are standing at their doors with them, reading them out to one another, and finding that they're all the same. It's an expressway, from {inat} to {outat}, and it's taking the even numbers. [bought:yes? Five of those are yours. {neigh.name} has read {neigh.his} copy, and then read the date on it, and is counting back on {neigh.his} fingers to when you bought number eighteen.|{neigh.name} at number eighteen has ninety days. "Did you know anything about this?" {neigh.he} calls across to you. {neigh.He} isn't asking for any reason. {neigh.He}'s asking everybody.]\n\nYours is different. You're on the odd side. The city regrets that it will be needing your front steps.`],
        `They came on the same morning, to the whole street. People are standing at their doors, reading them out to one another, and finding that they're all the same. It's an expressway, from {inat} to {outat}, and it's taking the even numbers, from end to end. {neigh.name} at number eighteen has ninety days.\n\nYours is different. You're on the odd side. The city regrets that it will be needing your front steps.\n\nIt's signed by {planner.name}, who has an office with no elections in it. The map had been up in the town hall for two years, for anybody who wished to object. It was on the back of a door.`,
      ],
      answers: {
        ask: { say: `Go and ask {planner.name} to put it somewhere else.`, hint: `It's ink by now.`, does: [new Marks('asked', 'yes'), new Marks('named', 'late'), new Then('side', [4, 9])], ends: `You're told that {planner.he}'s on the fourth floor, and that nobody goes up. There isn't a queue. There's a chair for one, with a cushion on it that has never been sat on.` },
        hall: { say: `Take the whole street to the hearing.`, hint: `{planner.He} can't be pushed. The people who pay for it might be. It goes by your presence.`, goes: [
          { odds: by('presence', 0.25), does: [new Block(8), new Bond('neigh', 'v2_road_hall', 10), new Talk(5, 4), new Learns('you', 'presence', 1), new Then('vans', [80, 100])], ends: `They'd put out twelve chairs. Four hundred came, and brought their own. {planner.name} listened to all of it with {planner.his} hat on {planner.his} knees, and said that it was still coming. But somebody else was counting chairs, and every door on the even side is getting a third more than the letter said.` },
          { does: [new Block(3), new Then('vans', [80, 100])], ends: `Four hundred of you go, with chairs. It was yesterday. They'd put up a notice about it, says the man with the keys, and he takes you round to show you. It's on the back of the same door.` },
        ] },
        buy: { say: `Buy them out before the city does.`, if: '!bought:yes', cost: 'price', hint: `They're frightened, and you've got cash. They'd find out in ninety days what you'd made.`, does: [new Earns('price', 2.6, 'nine houses, sold to the city'), new Slight('neigh', 'v2_road_bought', 14), new Block(-12, 4), new Name('honour', -6), new Learns('you', 'acumen', 0.6), new Then('vans', [80, 100])], ends: `Nine of them have taken it by Friday. {neigh} counts {neigh.his} on the stairs, and asks if you'd heard what the city was going to pay. You said that you'd heard it was slow.` },
        knew: { say: `"I saw it in pencil."`, if: 'hid:yes', hint: `{neigh.He} asked. Nobody would ever have found out.`, does: [new Slight('neigh', 'v2_road_knew', 12), new Name('honour', 8), new Then('vans', [80, 100])], ends: `"When?" says {neigh}. You tell {neigh.him}. {neigh.He} starts to work out what a person could have done with a year and a half, and goes indoors before {neigh.he} has finished.` },
        clock: { say: `Put it behind the clock.`, hint: `It's only the steps.`, does: [new Then('vans', [80, 100])], ends: `There's a gas bill there already, and an invitation to a christening. By the evening somebody has chalked a line down the middle of the street, for the children to jump over.` },
      },
    },
    side: {
      stamp: 'THE FOURTH FLOOR', art: 'table', mood: 'tense', size: 0.6, with: ['planner', 'neigh'], broken: 'vans', opens: [letters],
      title: 'Odd or even',
      words: [
        ['named:own', `{planner.name} has got the whole city on that table, in pear wood, and your street's back in its place. {planner.He} has put in the front steps, all the way along. {planner.He}'d left them out before, because {planner.he} hadn't known that people sat on them.\n\n"I only need the one side," {planner.he} says. "I could take the even numbers. That's {neigh.name}, isn't it, with the light? And two hundred and eleven others. Or I could take the odd ones. It's about the same number, and you." {planner.He} walks two fingers down the middle of the road, between the houses, and stops outside yours. "I don't mind which," {planner.he} says. "I thought that I'd ask."`],
        `{planner.name} has the whole city on a table, in pear wood, and a pencil behind each ear. {planner.He} gets a shoebox down, and puts your street back where it was, house by house, so that you can both see it. "It was only pencil until last month," {planner.he} says. "You could have asked me then. Nobody does."\n\nIt can't come off the street now, because they've ordered the steel. But {planner.he} only needs the one side. The even numbers have {neigh.name} in them, at number eighteen, and two hundred and eleven others. The odd ones have about as many, and you.\n\n{planner.He} walks two fingers down the middle, between the houses, and stops outside yours. "I don't mind which," {planner.he} says.`,
      ],
      answers: {
        odd: { say: `"Take the odd side."`, cost: 'price', booked: 'a move, across the street', hint: `You'd be carrying your own table over the road.`, does: [new Marks('side', 'odd'), new Block(16), new Bond('neigh', 'v2_road_odd', 26), new Name('honour', 12), new Standing(4), new Esteem('planner', 'v2_road_odd', 16), new Then('across', [70, 90])], ends: `{planner.He} picks up your house between finger and thumb and looks in at the windows. {planner.He} asks if you'd like to have it. It fits in your coat pocket, and it's the first time that you've noticed the chimney's crooked.` },
        even: { say: `"Leave it on the even side."`, hint: `They've had their letters. {neigh} has started to pack.`, does: [new Marks('side', 'even'), new Learns('you', 'discretion', 0.4), new Then('vans', [70, 90])], ends: `"That is easier," says {planner}, and begins to take the even side off the table. {planner.He} does number eighteen first. {planner.He} blows the dust off it, and puts it into the box.` },
        dont: { say: `"Don't ask me that."`, hint: `Then it'd stay as it is.`, does: [new Marks('side', 'even'), new Bond('planner', 'v2_road_dont', 5), new Then('vans', [70, 90])], ends: `"No," {planner.he} says. "People don't care for it." {planner.He} moves the sandwich, and sits down. "I do it all day," {planner.he} says. It stays on the even side.` },
      },
    },
    vans: {
      stamp: 'SIX IN THE MORNING', art: 'street', mood: 'dark', size: 0.5, with: ['neigh'], broken: 'ribbon', opens: [goes, (s) => { if (s.x.bought === 'yes') new Slight('neigh', 'v2_road_bought', 14).run(s); }],
      title: 'The last bulb',
      words: `There are eleven vans down the even side with their backs open. It's extraordinary what people have. There's a stuffed owl on the pavement, and a door that somebody's taking, though it isn't clear what for.\n\n{neigh.name}'s building is empty except for {neigh}. {neigh.He}'s on the stairs in {neigh.his} coat, with the light bulb in {neigh.his} hand. {neigh.He} has left a light on there every night for whoever was last in, and {neigh.he} can't work out whether that's {neigh.him}.[bought:yes? {neigh.He} doesn't look across. {neigh.He} got the worst price on that side for number eighteen, and they've all told {neigh.him}.|]`,
      answers: {
        carry: { say: `Go over, and take the other end of the wardrobe.`, hint: `There are four flights, and it's a very good wardrobe.`, does: [new Bond('neigh', 'v2_road_wardrobe', 12), new Block(4), new Then('ribbon', [380, 520])], ends: `It won't go round the second landing. It came in before they'd put the stairs in, it turns out. You and {neigh} sit inside it for a while, out of the way of the men, and then you leave it there. They had to build the road round it for a week.` },
        rooms: { say: `Find {neigh.him} something on the odd side.`, cost: 'price', booked: 'rooms, for somebody across the street', hint: `{neigh.He}'d be the only one who stayed.`, does: [new Marks('kept', 'yes'), (s) => { const p = s.p('neigh'); if (isAlive(p)) moveHome(s.c, p, s.you.hood); }, new Bond('neigh', 'v2_road_kept', 24), new Block(3), new Then('ribbon', [380, 520])], ends: `It's two rooms over the baker's, and it looks across at where {neigh.he} used to live. By that night there's a light on the stairs. The whole building has complained about it. They all came in by it, too.` },
        watch: { say: `Stay behind the curtain.`, hint: `There's nothing that you could say.`, does: [new Slight('neigh', 'v2_road_curtain', 5), new Learns('you', 'discretion', 0.4), new Then('ribbon', [380, 520])], ends: `{neigh} comes out last. {neigh.He} looks up and down for somebody to give the bulb to, and then puts it down in the gutter, very carefully, where a car wouldn't get it. It was gone by lunch. You'd been going to go down for it.` },
      },
    },
    across: {
      stamp: 'SIX IN THE MORNING', art: 'street', mood: 'light', size: 0.5, with: ['neigh'], broken: 'ribbon', opens: [(s) => { const r = roadOf(s.w); if (r) r.gone += moves(s.c, r.mid, 5); }],
      title: 'Your table, in the middle of the road',
      words: `It's upside down, with its legs in the air. {neigh.name} has got the other end. {neigh.He} has kept you the second floor at eighteen, and has washed the stairs, and has counted your chairs as they came across. The even side's all out on its steps to watch the odd side go. Somebody's asking what you're asking for the lamp.\n\nYou can see straight in at your own windows from here. You had no idea that you could be seen shaving.\n\n"Which of you was it?" says {neigh}. "They changed the letters. It was us, and then it wasn't. Somebody must have said something."`,
      answers: {
        me: { say: `"I was asked. I said odd."`, hint: `{neigh.He}'d tell the stairs, and the stairs would tell everybody.`, does: [new Bond('neigh', 'v2_road_steps', 16), new Block(12), new Talk(4, 8), new Written('It was {you} who had the expressway take {you.his} own side of the street.', 'neigh', { weight: 2, public: true }), new Then('ribbon', [380, 520])], ends: `{neigh} puts {neigh.his} end of the table down on your foot. {neigh.He} doesn't notice, and you don't like to say. You haven't paid for a loaf on that street since, and it's getting embarrassing.` },
        nobody: { say: `"They must have made a mistake."`, hint: `They'd find out one day, or they wouldn't.`, does: [new Name('honour', 4), new Learns('you', 'discretion', 1), new Then('ribbon', [380, 520])], ends: `"Well, it was the right one," says {neigh}. {neigh.He} goes red to the ears, and looks at your table, and asks if you'd like the front room.` },
      },
    },

    // -------------------------------------------------------------- the road
    ribbon: {
      stamp: 'OPENING DAY', art: 'crane', mood: 'light', size: 0.7, with: ['planner'], broken: 'box', opens: [opensIt],
      title: 'Full by five o\'clock',
      words: `The mayor has cut the ribbon twice, because somebody's flash didn't go off. There's a band. {planner.name} came on the bus, and has brought two folding chairs and half a sandwich.\n\nAt noon there are nine cars on it, and people wave to them. By five o'clock it's full. It's full from {inat} to {outat}, and nothing on it is moving except for a man in shirtsleeves, who has got out and is walking on ahead to look. {planner} watches for twenty minutes without saying anything. Then {planner.he} feels behind {planner.his} ear.\n\n"It wants another one next to it," {planner.he} says, and gets out the pencil.`,
      answers: {
        pencil: { say: `Take the pencil away from {planner.him}.`, hint: `It goes by your presence. {planner.He} has never let go of one.`, goes: [
          { odds: by('presence', 0.2), does: [new Bond('planner', 'v2_road_pencil', 10), new Marks('stopped', 'yes'), new Learns('you', 'presence', 0.6), new Then('under', [3900, 4700])], ends: `{planner.He} lets you have it. {planner.He} doesn't know what to do with {planner.his} hand after that, so you give {planner.him} the other half of the sandwich. "How do they stand it?" says {planner}. You both watch the man in shirtsleeves, who's coming back.` },
          { does: [wider, new Then('under', [3900, 4700])], ends: `{planner.He} lets you have it. You've got as far as putting it in your pocket when you see that {planner.he}'s drawing on the back of the programme. There was one behind the other ear.` },
        ] },
        home: { say: `"Come on. I'll drive you home."`, hint: `You'd be in it for two hours. {planner.He} has never seen one from the inside.`, does: [new Marks('stopped', 'yes'), new Bond('planner', 'v2_road_drive', 18), new Then('under', [3900, 4700])], ends: [[isKind('water'), `{planner.He} sits with {planner.his} hat on {planner.his} knees. You go a mile in the first hour. There's nothing under you but the tide, and a heron, on one of the legs, looking in. {planner.He} winds down the window. "You can hear it," {planner.he} says, and after that {planner.he} doesn't say anything until {outat}. The pencil's still on the seat when you get in the next morning.`], `{planner.He} sits with {planner.his} hat on {planner.his} knees. For forty minutes you're level with a kitchen on the third floor, where there are five people having macaroni. They look at {planner.him}, and {planner.he} looks at them. One of them holds up a fork. "Who are they?" says {planner}. You don't know. The pencil's still on the seat when you get in the next morning.`] },
        where: { say: `"Where would it go?"`, hint: `Somebody will have to pour it. It might as well be somebody you know.`, does: [wider, new Marks('second', 'yes'), new Earns('price', 2.5, 'gravel, for the other half of a road'), new Esteem('planner', 'v2_road_where', 6), new Then('under', [3900, 4700])], ends: [[isKind('water'), `{planner.He} has thought about that already. It could stand on the same legs, if they were fatter. You find the gravel for it. The herons moved over by about a yard.`], `{planner.He} has thought about that already. It's only the next row of houses. "They'll be used to it there," {planner.he} says. You find the gravel for it. They finish in fourteen months, and it's full by four.`] },
      },
    },
    visitor: {
      stamp: 'YOUR DOOR', art: 'door', mood: 'warm', size: 0.7, with: ['planner'], broken: 'box',
      title: 'They\'ve sent {planner.him} one',
      words: [
        [isKind('water'), `They fish off the legs of the expressway now, and there's a boat that takes people out to look at it. {planner.name} goes most Sundays. {planner.He}'s {planner.age}. They gave {planner.him} a clock.\n\nToday {planner.he}'s on your stairs, sitting down, with a long brown envelope. It's for a car park. It takes the even numbers, and {planner.he} has been at number twenty-two for thirty-one years. There's somebody young in {planner.his} old office, who has a telephone and can drive.\n\n"You asked me once," {planner.he} says. "I've been trying to remember how you did it."`],
        // whoever asked him for anything, in his office or at their own table, never got a letter of his
        [(s) => Boolean(s.x.asked || s.x.how), `They park the ice-cream vans under the expressway in {over} now, and there's somebody who sells hubcaps. When it rains, it goes on raining under there until the Thursday. {planner.name} has been to look. {planner.He}'s {planner.age}. They gave {planner.him} a clock.\n\nToday {planner.he}'s on your stairs, sitting down, with a long brown envelope. It's for a car park. It takes the even numbers, and {planner.he} has been at number twenty-two for thirty-one years. There's somebody young in {planner.his} old office, who has a telephone and can drive.\n\n"You asked me once," {planner.he} says. "I've been trying to remember how you did it."[bought:yes? {planner.He} has heard what you got for your five houses, and asks if this is a good time to sell.|][named:silent? He has tried it your way. "I told them that it wasn't for me to say," {planner.he} says. "I had that from you. They've put me down as having no objection."|][second:yes? He has had years to think. "It's the other half that I think about," {planner.he} says. "I'd never have drawn it, if you hadn't asked me where."|]`],
        `They park the ice-cream vans under the expressway in {over} now, and there's somebody who sells hubcaps. When it rains, it goes on raining under there until the Thursday. {planner.name} has been to look. {planner.He}'s {planner.age}. They gave {planner.him} a clock.\n\nToday {planner.he}'s on your stairs, sitting down, with a long brown envelope. It's for a car park. It takes the even numbers, and {planner.he} has been at number twenty-two for thirty-one years. There's somebody young in {planner.his} old office, who has a telephone and can drive.\n\n"You had one of these from me," {planner.he} says. "I thought that you'd know what a person does."[bought:yes? {planner.He} has heard what you got for your five houses, and asks if this is a good time to sell.|][named:silent? He has tried it your way. "I told them that it wasn't for me to say," {planner.he} says. "I had that from you. They've put me down as having no objection."|][second:yes? He has had years to think. "It's the other half that I think about," {planner.he} says. "I'd never have drawn it, if you hadn't asked me where."|]`,
      ],
      answers: {
        names: { say: `"Tell them who lives there."`, hint: `[how:names? It worked on {planner.him}.|It might work. Nobody ever tells them.]`, does: [new Bond('planner', 'v2_road_names', 8)], ends: `{planner.He} gets a pencil out, to write it down. {planner.He} puts a one, and a full stop after it. You wait. {planner.He} looks down your stairs, at all the doors.\n\n"There's somebody with a dog," {planner.he} says.` },
        go: { say: `Go down there with {planner.him}, and ask.`, hint: `It goes by your presence. {planner.He}'d have to say please.`, goes: [
          { odds: by('presence', 0.3), does: [new Owes('planner', 'v2_road_went', 24), new Name('honour', 4)], ends: `There's a map on the wall with a line on it. {planner} stands in front of it with {planner.his} hat in {planner.his} hands, and says please as if it was something in Greek. And they say yes. They're very nice about it. Then they ask {planner.him} which street they should have instead, and {planner.he} says that {planner.he}'d like to think it over. {planner.He}'s been sitting on your stairs again since four.` },
          { does: [new Bond('planner', 'v2_road_went', 14)], ends: `There's a map on the wall, in ink. The young one has a meeting at three, and is sure that {planner} of all people will understand. {planner.He} does. {planner.He} has a look at the drawing on the way out, and says that it's a very good car park.` },
        ] },
        which: { say: `"Which one should they have instead?"`, hint: `{planner.He}'d know what you meant.`, does: [(s) => { const p = s.p('planner'); if (isAlive(p)) moveHome(s.c, p); makeThing(s.w, 'shoebox', 'A shoebox with a street in it', { owner: s.you, text: 'Pear wood, with a tree. It came on a bus.' }); }, new Esteem('planner', 'v2_road_box', 6)], ends: `{planner.He} thinks about it all the way to the bottom of the letter. Then {planner.he} asks if {planner.he} could borrow a piece of bread. {planner.He} moved out on the Friday, by bus, with forty shoeboxes. One of them was on your step on the Saturday. It's got your street in it, and somebody has gone along and put in the dog.` },
      },
    },
    box: {
      stamp: 'A PARCEL', art: 'door', mood: 'plain', size: 0.5, opens: [opensIt, (s) => { makeThing(s.w, 'shoebox', 'A shoebox with a street in it', { owner: s.you, text: 'Pear wood, with a small tree.' }); }],
      title: 'A shoebox, by special delivery',
      words: `[planner? They've cleared out {planner.name}'s office on the fourth floor. There were three hundred shoeboxes in it.|{planner.name} has died, and they've had to clear out an office on the fourth floor. There were three hundred shoeboxes in it.] Each has the name of a street on it, in pencil, and whoever lived there if anybody had ever said.\n\nThis one says {ownstreet}, and your name. It's all there, in pear wood: the steps, and the lamp post that leans, and a tree that must have been in {planner.his} sleeve for years. Under the tissue there's a piece of your street on paper, cut out of a map. You run your thumb over it, to see.`,
      answers: {
        shelf: { say: `Put it up on the shelf, in the right order.`, does: [new Learns('you', 'presence', 0.4)], ends: `There was one house too many. You try it in every gap, and it doesn't go in any of them. In the end you stand it on the clock.` },
        give: { say: `Give it to {neigh.name}.`, if: 'neigh', hint: `{neigh.He}'d know which was which.`, does: [new Bond('neigh', 'v2_road_given', 10)], ends: `{neigh} has it on the kitchen table. {neigh.He} has put a bulb out of a flashlight on the stairs at eighteen, and it's never off.` },
      },
    },
  },
  memories: {
    v2_road_quiet: '{you} showed {who} a map in {yr}, and {who} never told anybody.',
    v2_road_names: '{who} told {you} in {yr} who lived on a street, door by door, down to the dog.',
    v2_road_please: '{who} went up to the fourth floor in {yr} and said please, which nobody had tried.',
    v2_road_sum: '{who} got a sum right in {yr}, all but eleven dollars.',
    v2_road_legs: '{who} paid in {yr} for eleven hundred legs, so that a road could go round.',
    v2_road_back: '{you} rubbed out a street for {who} in {yr}, and {who} had it put back.',
    v2_road_told: '{who} was asked in {yr} which street to knock down, and said {your} street, and told {you} so.',
    v2_road_rooms: '{who} found {you} rooms in {yr}, when the letters came.',
    v2_road_lawyer: '{who} sent a lawyer to the hearing for {you} in {yr}.',
    v2_road_signed: '{who} signed {your} petition in {yr}, and put something in the tin.',
    v2_road_petition: '{you} brought {who} a pen in {yr}.',
    v2_road_pushed: 'It was {who} who said in {yr} that the road should go through {your} dance hall.',
    v2_road_tables: '{who} made room for {your} tables in {yr}, when the road came.',
    v2_road_said: '{who} told {you} to {your} face in {yr} whose street it had been.',
    v2_road_book: '{who} has kept the register for {you} since {yr}.',
    v2_road_roof: '{who} paid for a roof in {yr}, and wouldn\'t have a name on it.',
    v2_road_which: '{who} asked {you} in {yr} which one {you} would have said.',
    v2_road_view: '{who} sent somebody from the Clarion to {you} in {yr}, to have a look at some matches.',
    v2_road_bought: '{who} bought {your} house in {yr}, and knew about the road.',
    v2_road_hall: '{who} took four hundred chairs to a hearing in {yr}, and {you} brought one.',
    v2_road_odd: '{who} had the road take the other side of the street in {yr}, so that it wouldn\'t be {your} side.',
    v2_road_dont: '{you} asked {who} something in {yr} that nobody cares to be asked.',
    v2_road_wardrobe: '{who} sat in a wardrobe with {you} in {yr}, on the second landing.',
    v2_road_kept: '{who} found {you} two rooms in {yr}, when the whole of {your} side of the street went.',
    v2_road_knew: '{who} told {you} in {yr} that {who} had seen the road in pencil, a year and a half before.',
    v2_road_curtain: '{you} saw {who} behind a curtain in {yr}, on the day that the vans came.',
    v2_road_steps: '{who} said "odd" for {you} in {yr}, and carried a table across.',
    v2_road_pencil: '{who} took a pencil away from {you} in {yr}, and gave {you} half a sandwich.',
    v2_road_drive: '{who} drove {you} home in {yr}. It took two hours, and there was a kitchen.',
    v2_road_where: '{who} asked {you} in {yr} where the other half would go.',
    v2_road_went: '{who} went down to the office with {you} in {yr}, to say please.',
    v2_road_box: '{who} asked {you} in {yr} which one they should have instead.',
    v2_road_given: '{who} gave {you} a street in {yr}, in a shoebox.',
  },
  after: (s) => {
    const n = s.x.named, r = roadOf(s.w); if (!r) return undefined;
    if (n === 'water') return s.x.herons ? 'There\'s an expressway that goes three miles out of its way over the water, and {you} got a medal for saying that it was the herons.' : 'There\'s an expressway that goes three miles out of its way over the water on eleven hundred legs, and it was {you} who paid for the legs.';
    if (s.x.side === 'odd') return 'When the expressway came, {you} was asked which side of the street it should have, and said {you.his} own, and carried a table across.';
    if (n === 'rival' && s.x.told) return 'The expressway was meant for {you.his} street. {you} pushed a dance hall across a table, and it went through {over}.';
    if (n === 'parish' && s.x.told) return 'The expressway was meant for {you.his} street. Somebody asked {you} which one it should have instead, and {you} said {over}.';
    if (n === 'silent') return 'Somebody put a pencil down in front of {you} once, and {you} said that it wasn\'t for {you.him} to say, and the expressway went through {over}.';
    if (r.kind === 'own') return 'The expressway took the even side of {you.his} street, and all that {you} lost by it was the front steps.';
    return undefined;
  },
});
