// The block: the shop that stops paying, the new man on the beat, a fire, a number that comes in, two pushcarts.
import { beating } from '../../acts';
import { Part, type Cast, type Ref } from '../../director';
import { Close, RING } from '../../directors/close';
import { PlacePart, PersonPart, ReasonPart, type AsksPerson } from '../../directors/parts';
import { remember, isAlive, has, skill, type Ctx } from '../../world';
import { cover } from '../../seats';
import { inLife, outfitOf, price, year } from '../../scenekit';
import { EVENT, Quarrel } from '../formula';
import { MinderOf, Neighbour, Office } from '../people';
import { Block, Dread, Esteem, Gain, Heat, HoodHeat, Name, OutfitHeat, Owes, Pay, Secret, Slight, Standing, Written, Wound } from '../results';
import { costs, scenes } from '../scene';
import type { Stage } from '../stage';
import { layoffOdds, mum, Owed, Shutting, talkOdds, trait, wed } from './kit';

const scene = scenes({ stamp: 'THE STREET', art: 'street' });
const ourPlaces = (s: Stage) => s.w.venues.filter((v) => v.owner === s.you.outfitId && s.you.outfitId !== null && v.hood === s.you.hood);

// ---------------------------------------------------------------- a shopkeeper stops paying

/** A place of ours that pays, and is run by a man, or by nobody you would name. */
class Paying extends PlacePart {
  constructor() {
    super({ also: (v, { w }) => {
      const p = w.people[w.player.charId], m = w.people[v.manager ?? -1];
      return p.outfitId !== null && v.owner === p.outfitId && v.hood === p.hood && v.kind !== 'social_club' && v.kind !== 'union_hall' && !(m && isAlive(m) && (m.sex === 'f' || m.id === p.id));
    } });
  }
}
/** Whose places are next door to ours. */
class Cutters extends Part {
  readonly of = 'reason';
  readonly sole = false;
  readonly optional = true;
  fits({ w }: Ctx): [Ref, number][] { const p = w.people[w.player.charId]; return w.venues.filter((u) => u.hood === p.hood && u.owner !== undefined && u.owner !== p.outfitId).map((u) => [u.owner!, 1]); }
  holds() { return true; }
}
const WHO = `[man? {man.name}, who runs {venue},|The man who runs {venue}]`;
const inBack = (s: Stage) => { const m = s.p('man'); if (m && isAlive(m)) beating(s.c, s.you, m, `in the back of ${s.w.venues.find((v) => v.id === Number(s.x.venue))!.name}`); };

const wontPay = scene('wont_pay', {
  mood: 'plain', size: 0.25,
  needs: ['people of his own'],
  formula: EVENT,
  every: 24, weight: (s) => (inLife(s.you) && ourPlaces(s).length ? 2.5 : 0),
  cast: {
    venue: new Paying(), man: new MinderOf('venue', { sex: 'm' }), why: new ReasonPart(['priest', 'rival', 'broke', 'nephew']), cost: costs(60),
    them: new Cutters(), wed: wed('man'), mum: mum('man'), kids: trait('man', (q, c) => q.children.some((k) => isAlive(c.w.people[k]))),
    girl: trait('man', (q, c) => q.children.some((k) => { const d = c.w.people[k]; return isAlive(d) && d.sex === 'f' && c.w.day - d.born < 13 * 365; })),
  },
  title: `The {venue.kind} on {venue.street}`,
  words: [
    ['why:priest', `${WHO} didn't pay on Friday. He told the boy who collects that he went to confession, and the new priest says paying you is the same as stealing, and that a man ought to let himself be robbed before he turns thief. He said it nice and polite. He said it loud, with the customers standing there holding their bread.`],
    ['why:rival', `${WHO} didn't pay on Friday. Some other people came in Tuesday, he says, and told him he pays them now. Wore good hats, too. He doesn't want trouble. He just wants to know who gets the envelope, and he'd appreciate it if you gentlemen settled it among yourselves before he runs out of Fridays.`],
    ['why:broke', `${WHO} didn't pay on Friday, or the Friday before. He showed the boy his books, which are honest, and terrible. [wed? The wife is sick, the rent went up,|The rent went up,] and the new place across the street sells the same stuff for less. He'll pay when he can, he says. He was crying a little, in front of the boy, who didn't know where to put his hands.`],
    ['why:nephew', `${WHO} didn't pay on Friday. The nephew, nineteen years old and he's seen too many pictures, came out from the back with a broom in his fist and told the boy who collects to tell his bosses to come themselves next time. The nephew has a friend on the police, he says. Everybody's nephew has a friend on the police.`],
  ],
  answers: {
    carry: {
      if: 'why:broke', say: `"Carry him till he's on his feet. Poor bastard."`, hint: `Nothing for a few months. The block will hear you are a reasonable man.`,
      does: [new Block(5, -1), new Name('generosity', 2), new Name('honour', 1), new Owes('man', 'favour', 12)],
      goes: [
        { when: 'man', ends: `You sent word that {venue} could skip until the spring. {man} came to the club to thank you in person, in his good coat, and brought a cake. It was a bad cake. You ate two slices. By Saturday the whole street had it that you were a soft touch, and by Sunday that you were a saint, and by Monday two other shopkeepers paid more than they owed, to get in on it.` },
        { ends: `You sent word that {venue} could skip until the spring. The cake came anyway. By Saturday the whole street had it that you were a soft touch, and by Sunday that you were a saint, and by Monday two other shopkeepers paid more than they owed, to get in on it.` },
      ],
    },
    find: {
      if: 'why:rival', say: `"Who came in Tuesday? I want a name and a hat size."`, hint: `Somebody is testing your people. You want a name.`,
      goes: [
        {
          when: 'them', does: [(s) => {
            const o = s.w.outfits[s.n('them')]; if (o.boss !== undefined) remember(s.w, s.you.id, o.boss, { kind: 'slight', act: 'took_venue', w: 8 });
            const own = outfitOf(s.w, s.you); if (own) (own.grudges ??= {})[o.id] = (own.grudges[o.id] ?? 0) + 6;
          }, new Standing(2)],
          ends: `It took two days. The men who came in on Tuesday were from {stcutters}, young ones, testing the fence the way young ones do when their bosses aren't looking, or are. [a boss over him? The boss has the name now.|You have the name now.] Nobody has done anything yet, and everybody likes it that way until it stops.`,
        },
        { ends: `It took two days to find out that nobody came in on Tuesday. The shopkeeper made it up to see what you would do. Now he knows, and he's got a new story [wed? for his wife|to tell].` },
      ],
    },
    priest: {
      if: 'why:priest', say: `"I'll go see this priest. I'll bring my mother's regards."`, hint: `A conversation about the poor box. Careful: priests have friends.`,
      goes: [
        { odds: 0.55, does: [new Pay('cost', 1 / 5), new Block(3, 0)], ends: `You sat in the rectory parlour with your hat on your knee, drinking tea that tasted of the radiator, and talked to the new priest about the roof, and the orphans, and the poor box, and your mother. At the end he took the envelope. {stshop} paid on Friday. The priest's next sermon was on the sin of pride, and he looked at the back pew the whole time.` },
        { does: [new Heat(4), new Name('honour', -2)], ends: `The new priest listened for ten minutes and then told you to leave his house. He didn't raise his voice. He held the door. The next Sunday's sermon was the moneylenders in the temple, and half the church turned round to look at your pew, and your mother, God help you, nodded along.` },
      ],
    },
    example: {
      say: `"Make an example. First one pays in teeth, the rest pay in cash."`, hint: `Fear on the block. The police may notice the example.`,
      does: [new Block(-3, 8), new HoodHeat(5), new Name('menace', 3), (s) => { if (s.x.why === 'rival') new Standing(2).run(s); }],
      goes: [
        { when: 'man', does: [inBack], ends: `{Lads.two} went in at closing time. One of them straightened the awning first, so it wouldn't get hurt. {man} spent a week in the hospital and paid, [wed? through his wife,|] on the Friday he got out. Every shopkeeper on {venue.street} paid early that week, and the baker paid on Wednesday, which nobody had asked for.` },
        { ends: `{Lads.two} went in at closing time and broke everything that could be broken, and then the things that couldn't. {stshop} paid on Monday. So did everybody else on {venue.street}, early, with their hats in their hands.` },
      ],
    },
    visit: {
      say: `"I'll go in myself. Buy a loaf, ask after [kids? his kids|the family]. Smile a lot."`, hint: `No violence. Your face in his doorway is the message.`,
      does: [new Block(1, 3)],
      goes: [
        { when: 'why:nephew', ends: `You went in on a Saturday morning when it was full, bought a loaf of bread, asked after [mum? his mother|the family] by name, [kids? and his children by name,|] and the nephew by name. You paid for the bread[girl? , and even left a nickel for the girl|]. {stshop} paid on Monday, with an apology, and the nephew went to live with relatives in another state, and has been very happy there, they say.` },
        { ends: `You went in on a Saturday morning when it was full, bought a loaf of bread, and asked after [mum? his mother|the family] by name[kids? , and his children by name|]. You paid for the bread[girl? , and even left a nickel for the girl|]. {stshop} paid on Monday, with an apology.` },
      ],
    },
  },
});

// ---------------------------------------------------------------- the new beat cop

const short = (s: Stage, n: number) => (s.you.wealth < n ? `$${Math.round(n).toLocaleString('en-US')}` : undefined);
const beatCop = new Shutting('st_beat_cop', {
  mood: 'plain', size: 0.3,
  formula: EVENT,
  stamp: 'THE LAW', art: 'street', every: 48, weight: (s) => (inLife(s.you) ? 1.8 : 0),
  cast: { cop: new Office(['patrolman'], { sex: 'm', age: [18, 34] }), cost: costs(50), wed: wed('cop'), mum: mum('cop') },
  title: `A new man on the beat`,
  words: [
    `There's a new patrolman on {street}: {cop.name}, young, with a fresh haircut and a uniform that still smells of the store. On his second day he handed back the envelope the candy store leaves for the beat man. The candy man nearly cried. On his third day he wrote down the licence number of every car outside the club, and tipped his cap to you while he did it.`,
    `The beat cop who'd been on {street} for eleven years, the one whose kids you sent to summer camp, got moved to the docks. Nobody asked you. The new one is {cop.name}. He walks slower than the old one did, and he looks in windows, which nobody on this street is used to.`,
  ],
  answers: {
    transfer: {
      say: `"Have the captain find him a nice quiet beat in another borough."`, hint: `He is gone by the end of the month. The captain will want something for it.`,
      does: [new Standing(1)],
      ends: `By the first of the month {cop.name} was walking a beat in a part of Ashgrove where the most exciting thing that happens is a dog. The captain sent word that he'd be grateful for a little something at Christmas, and named the something. It was a ham, and also a number.`,
    },
    envelope: {
      say: `"A bigger envelope. Every man has a number."`, hint: `{stx10.cost}. If he takes it, he is yours. If he does not, he has it in writing.`,
      goes: [
        { odds: 0.6, does: [new Pay('cost', 0.1), new Owes('cop', 'offered_bribe', 8, 'you')], ends: `He took it. He looked at it a long time first, in the doorway of the candy store, like it might go off, and then he put it in his inside pocket and walked on, slower. [wed? He has a wife.|] The licence numbers stopped.` },
        { does: [new Heat(6)], ends: `He took it, and logged it, and handed it to his sergeant, and the sergeant handed it to somebody downtown with a better office. Nothing's come of it yet. There's a file, though, and your name is on the tab, spelled right.` },
      ],
    },
    dirt: {
      say: `"Find out about him. Everybody has something."`, hint: `A week of asking. It could go either way.`,
      goes: [
        { odds: 0.5, does: [new Secret('cop', { kind: 'vice', severity: 1 })], ends: `It took a week. {cop} has a girl in a rooming house on the river side, [wed? and a wife in Ashgrove who doesn't know about her.|and would rather nobody knew.] You haven't said a word to him. You just nodded to him on the street, in a certain way, and tapped your own hatband. He stopped writing down licence numbers that afternoon.` },
        { ends: `He's clean. He goes to Mass, [mum? hands his pay packet to his mother unopened,|] and doesn't drink. There's nothing, and he knows you looked, because the man you sent to look asked the wrong person, who is the cop's cousin.` },
      ],
    },
    leave: {
      say: `"Leave him alone. Be careful for a while."`, hint: `Business slows down on that street. Nothing else happens.`,
      does: [new OutfitHeat(-2)],
      ends: `You told the men to move the card game upstairs and keep the cars off the avenue. Give him a year. He'll be a sergeant somewhere else, or he'll be like the others. Most of them get to be like the others.`,
    },
  },
}, {
  transfer: (s) => (s.you.outfitId !== null && cover(s.w, s.you.outfitId, ['captain'], s.you.hood) > 0 ? undefined : 'no captain of yours here'),
  envelope: (s) => short(s, s.n('cost') * 10),
});

// ---------------------------------------------------------------- fire

const burning = (y: number) => y >= 1969 && y < 1980;
/** The one who owns it, when it was set: from somewhere else in town. */
class Landlord extends PersonPart {
  constructor(want: AsksPerson = {}) { super({ sex: 'm', roles: ['landlord', 'shopkeeper', 'clerk'], age: [36, 80], life: false, optional: true, also: (z, c, x) => x.set !== 'no' && z.hood !== c.w.people[c.w.player.charId].hood, ...want }); }
}
const scorch = [new Block(5, 6), new Name('menace', 3), new Heat(6), new HoodHeat(4)];
const fire = scene('fire', {
  mood: 'dark', size: 0.65,
  formula: EVENT,
  stamp: 'FIRE', art: 'fire', every: 60, weight: (s) => (burning(year(s.w)) ? 2.5 : 1),
  cast: {
    set: new ReasonPart({ yes: ({ w }) => (burning(year(w)) ? 1 : 0.25), no: ({ w }) => (burning(year(w)) ? 0 : 0.75) }),
    landlord: new Landlord(), cost: costs(500), n: new ReasonPart(Array.from({ length: 16 }, (_, i) => String(i + 9))),
  },
  title: `Fire on {street}`,
  words: `The tenement at the end of {street} went up a little after two in the morning. By the time the engines came, the stairs were gone. {n} families are standing on the sidewalk in blankets, and somebody's grandmother is sitting on a trunk holding a canary cage, and the Red Cross won't be there until the afternoon. [landlord? The firemen are saying, not quiet about it, that it started in three places at once. The landlord is {landlord.full}, and he has been trying to empty that building for a year.|]`,
  answers: {
    rooms: {
      say: `"Rooms for everybody at the hotel on the avenue. Tonight."`, cost: 'cost', hint: `{cost}. The block will never forget it.`,
      does: [new Block(8, 0), new Name('generosity', 4), new Written(`{you.full} paid for rooms for the families burned out on {street}.`, () => [], { public: true })],
      ends: `By dawn every family from the building was in a hotel room with clean sheets, and the hotel manager, who'd wanted to ask about the deposit, had been told whose account to send the bill to and decided not to ask. The {stpaper} ran a paragraph about an anonymous benefactor. Nobody on the block thinks it was anonymous. The block thinks it's the best-kept secret in town.`,
    },
    hall: {
      say: `"Open the social club. Cots, coffee, and the women will bring food."`, hint: `Your club full of strangers for a week. The block will see your doors open.`,
      does: [new Block(6, 0), new Name('generosity', 2), new HoodHeat(1)],
      ends: `For a week the club was full of cots and crying babies and old women playing {stgame} at the card tables for matchsticks, and the men did their business in the car like salesmen. At the end of the week the families found places, and the club smelled of talcum powder for a month. Nobody on the block will hear a word against you now. Try it. They'll tell you where to go.`,
    },
    landlord: {
      if: 'landlord', say: `"Find {landlord.full}. I want to talk to him about his building."`, hint: `A different kind of justice. The police may see it as a different kind of crime.`,
      goes: [
        {
          when: 'landlord', odds: 0.5,
          does: [...scorch, (s) => beating(s.c, s.you, s.p('landlord')!, 'on his own doorstep'), new Gain('cost', 0.5)],
          ends: `{landlord.full} was found on his own doorstep, in his slippers, and by morning his jaw was wired shut. He paid every family a year's rent through his lawyer, and a little for you, for your trouble. He's sold his other buildings. He says that he never liked buildings.`,
        },
        { when: 'landlord', does: [...scorch, new Dread('landlord', 'threatened', 12)], ends: `{landlord.full} went to the police before you got to him, and the police gave him a man on his door, a big one, with a sandwich. He's sold the lot to a developer. The block thinks you tried. The detectives think so too, and they've written it down.` },
        { ends: `By the time you asked for him, the landlord was past talking to.` },
      ],
    },
    none: {
      say: `"The Red Cross will be here in the afternoon."`, hint: `Nothing. People notice nothing, too.`,
      does: [new Block(-3, 0)],
      ends: `The Red Cross came in the afternoon with blankets and coffee. Two of the families went to relatives, the rest to a shelter in another borough. For a year you passed the building on your way to the club, windows black, a shoe still on the third-floor sill, until they tore it down. Nobody on the block said a word to you about it, and that was worse.`,
    },
  },
});

// ---------------------------------------------------------------- the numbers widow

const hard = (s: Stage) => has(s.you, 'cruel') || has(s.you, 'greedy');
const bigHit = scene('big_hit', {
  mood: 'light', size: 0.45,
  formula: EVENT,
  stamp: 'THE NUMBER', art: 'paper', every: 48, weight: (s) => (inLife(s.you) ? 1.5 : 0),
  cast: {
    widow: new Neighbour({ sex: 'f', age: [45, 120], also: (q, c) => !isAlive(c.w.people[q.spouse ?? -1]) }),
    cost: new Owed(), num: new ReasonPart(Array.from({ length: 900 }, (_, i) => String(i + 100))),
    boy: new Close([RING.children, RING.grandchildren, RING.nephews], { to: 'widow', sex: 'm', age: [14, 35], optional: true }),
    inlaw: new Close([RING.childrensMates], { to: 'widow', sex: 'm', optional: true }),
  },
  title: `{widow} hit the number`,
  words: `{widow.name}, a widow on {street}, has played {num} every day for nineteen years, a dime at a time. It was her late husband's birthday. Yesterday it came in, God knows why, after nineteen years. At six hundred to one she is owed {cost}, which is more than the drawer at the bank on your block holds this week, and every runner in the neighbourhood already knows, and the barber knows, and the barber's wife.`,
  auto: (s) => { const cost = s.n('cost'); return s.you.wealth >= cost * 1.4 ? 'pay' : s.you.wealth >= cost / 2 ? 'half' : 'lost'; },
  answers: {
    pay: {
      say: `"Pay her. Every cent. In person, with my hat off."`, cost: 'cost', hint: `{cost}. Every player in the borough will hear the bank pays. They will play more.`,
      does: [new Block(7, 0), new Name('honour', 3), new Owes('widow', 'favour_large', 10), (s) => { const o = outfitOf(s.w, s.you); if (o) o.cash += Math.round(s.n('cost') * 0.6); }],
      ends: `You took it to her yourself in a paper bag from the bakery, and sat in her kitchen while she counted it twice with a wet thumb, and drank her terrible coffee. By the next week the runners on the avenue were taking a third more slips. The bank pays, people say now. They say your name right after, like an amen.`,
    },
    half: {
      say: `"Half now, and a little every week until it is paid."`, cost: ['cost', 2], hint: `{cost/2} now. Honest, slow.`,
      does: [new Block(2, 0)],
      ends: `{widow} took half and a promise. A boy brings an envelope every Friday. She is very grateful. She is also telling everybody on the block, in the butcher's, on the stoop, at Mass, exactly how much is left, to the dollar.`,
    },
    layoff: {
      if: (s) => skill(s.you, 'cunning') >= 8, say: `"Lay it off with a bigger bank."`, cost: ['cost', 1 / 0.35],
      hint: `Cunning {stcunning}. {stx35.cost} up front, and about {stlayoff} in 100 that the bigger bank takes the rest. If it will not, you are left owing the widow the difference.`,
      goes: [
        { odds: (s) => layoffOdds(s.you), does: [new Block(6, 0), new Name('honour', 2), new Name('cunning', 2), new Owes('widow', 'favour_large', 8)], ends: `A man on the far side of the river who writes bigger books than yours took the bet at a discount and sent a car with the money in it. You walked it up her stairs yourself, four flights. Nobody on the avenue knows how it was done, only that it was done, and that the bank pays.` },
        { does: [new Block(-2, 0), new Name('honour', -1)], ends: `The bigger bank looked at the slip, looked at your face, and named a number that wasn't the number. {widow} got part of what she was owed and a promise about the rest. She didn't say a word about it. The runners said plenty.` },
      ],
    },
    talk: {
      if: (s) => skill(s.you, 'presence') >= 8, say: `"Sit with her, and ask what she needs it for."`, cost: ['cost', 1 / 0.3],
      hint: `Presence {stpresence}. About {stx30.cost}, [boy? a job for her {boy.kin},|] and about {sttalk} in 100 that she takes it as respect and not as an insult.`,
      goes: [
        { when: 'boy', odds: (s) => talkOdds(s.you), does: [new Block(5, 0), new Name('honour', 2), new Owes('widow', 'favour_large', 12)], ends: `You sat in her front room under the picture of the husband, a big man with a mustache like a push broom, and asked about {boy} before you asked about the money. She took a third, and {boy} starts at the bakery on Monday, and she told the whole block you were a gentleman. Nobody on the avenue thinks the bank is cheating her.` },
        { when: '!boy', odds: (s) => talkOdds(s.you), does: [new Block(5, 0), new Name('honour', 2), new Owes('widow', 'favour_large', 12)], ends: `You sat in her front room under the picture of the husband, a big man with a mustache like a push broom, and asked after her people before you asked about the money. She took a third, and she told the whole block you were a gentleman. Nobody on the avenue thinks the bank is cheating her.` },
        { does: [new Block(-3, 0), new Wound('widow', 'welshed', 6)], ends: `She heard you out, and then she said her husband played that number nineteen years so she'd never have to be talked to by men like you. You left the envelope on the table. She didn't touch it till you were down the stairs, and she told people that, too.` },
      ],
    },
    lost: {
      say: `"The slip got lost. Slips get lost. It happens every day."`,
      hint: [[(s) => hard(s), `Free, and you will sleep. The neighbourhood will know exactly what happened.`], [(s) => !hard(s), `Free. The neighbourhood will know exactly what happened, and you may not sleep as well.`]],
      does: [new Block(-8, 3), (s) => { new Name('honour', hard(s) ? -2 : -4).run(s); new Wound('widow', 'welshed', hard(s) ? 10 : 14).run(s); }],
      ends: `The slip got lost. {widow} came to the club and stood outside it for an afternoon in her black coat, not saying anything, just standing, with her purse in both hands. The next week the runners on the avenue took half the slips they used to. People are playing with the other bank now. [inlaw? Her {inlaw.kin} {inlaw} is the other bank's cousin.|]`,
    },
  },
});

// ---------------------------------------------------------------- the pushcart judge

const pushcarts = scene('pushcarts', {
  mood: 'light', size: 0.15,
  formula: new Quarrel('old', 'man'),
  stamp: 'A JUDGMENT', art: 'street', every: 30, weight: (s) => (s.you.standing >= 15 || inLife(s.you) ? 1.5 : 0.4),
  cast: { old: new Neighbour({ sex: 'm', age: [55, 120] }), man: new Neighbour({ sex: 'm', age: [20, 35] }), goods: new ReasonPart(['fruit', 'fish', 'hot chestnuts', 'shoelaces and razor blades', 'ices']) },
  title: `A question of a corner`,
  words: `{old.name} has sold {goods} from a pushcart on the corner of {street} for thirty-one years. This spring {man.name}, who is young and has a louder voice and a cart with a bell on it, started setting up on the same corner an hour earlier. They've fought twice, once with fists and once with a herring. Neither will go to the police. Both have come to you, shouting, at the same time, in two languages.`,
  answers: {
    old: {
      is: 'for_a', say: `"The corner is {old}'s. Thirty-one years is thirty-one years."`, hint: `Custom. The old men will approve.`,
      does: [new Name('honour', 1), new Standing(1), new Owes('old', 'favour', 10), new Slight('man', 'ruled_against', 6)],
      ends: `{man} moved his cart two blocks down, where he does better, as it happens, being louder. {old} sends a bag of {goods} to the club every Friday, whether anybody wants it or not. Nobody wants it. Everybody eats it.`,
    },
    young: {
      is: 'for_b', say: `"The corner goes to whoever is there first. {man} is there first."`, hint: `The new way. The young will approve.`,
      does: [new Name('honour', 1), new Standing(1), new Owes('man', 'favour', 10), new Slight('old', 'ruled_against', 10)],
      ends: `{old} stood on the corner the next morning with his cart, looking at the younger man's cart and its bell, and then he went home. He hasn't come out since. The young man sells a lot of {goods}. Some of the old women have stopped buying from him, and they tell him why, at length, while he's wrapping.`,
    },
    split: {
      is: 'settle', say: `"Mornings for one, afternoons for the other. And if I hear about a herring again, nobody has a corner."`, hint: `Fair. Neither one will be happy. Both will obey.`,
      does: [new Name('honour', 1), new Standing(1), new Esteem('old', 'listened', 6), new Esteem('man', 'listened', 6)],
      ends: `For a week they both grumbled. Then the old man started taking his afternoons at the café, and the young man started minding the old man's cart while he did, and now they split a sandwich at noon and argue about the Dodgers. The block calls it your judgment. They tell it at weddings, and it gets better every time, and the herring gets bigger.`,
    },
  },
});

export const BLOCK_CARDS = [wontPay, beatCop, fire, bigHit, pushcarts];
