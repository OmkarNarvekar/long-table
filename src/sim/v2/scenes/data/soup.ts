// The soup kitchen. Somebody has taken the wrong truck, and there are four tons of beans to get rid of. By Friday there's a line round the corner,
// and three people who'd like their name over the door. The one who's in the line with a pencil, the one with the ladle and the one who would
// shut it down are the three who could have the ward afterwards, and whoever gets it has a list with the player's own people on it.
// What he says in the first chapter about how it's to be done is what's said to him in the last (`rule`).
import { Block, Bond, Dread, Esteem, Heat, Learns, Marker, Name, Owes, Pay, Secret, Shame, Slight, Works, Wound, Written, type Does } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage } from '../../../cards/stage';
import { dateOf } from '../../../calendar';
import { PARISHES } from '../../../data/seats';
import type { Cast } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { Later, NotePart, PersonPart } from '../../../directors/parts';
import { die } from '../../../life';
import { fillSeat, holderOf, seatOfPerson, seatsOf, vacate } from '../../../seats';
import { He } from '../../../text';
import type { Person, World } from '../../../types';
import { age, has, isAlive, P, type Ctx } from '../../../world';
import { me } from '../../kit';
import { by, notIn, Only, stranger, sum } from '../cast';
import { Deed, Marks, said, Says, Story, Then } from '../kit';
import { Earns, Noise, Talk } from '../results';

// ---------------------------------------------------------------- who, and why

const winter = ({ w }: Ctx) => { const d = dateOf(w.day); return d.m === 0 || d.m > 9 || (d.m === 9 && d.d >= 15); };
const wardOf = (w: World) => seatsOf(w).find((s) => s.kind === 'ward' && s.hoods.includes(me(w).hood));
const one = (so: Cast, k: string, w: World) => P(w, Number(so[k] ?? -1));
const kidsOf = (w: World, p: Person) => p.children.filter((k) => isAlive(w.people[k]) && age(w, w.people[k]) < 16).length;
const unseated = (w: World, p: Person) => !seatOfPerson(w, p.id);

/** What he said on the first night. He'll hear it again. */
const RULE: Record<string, string> = { ticket: 'Everybody gets one, and nobody gets two.', sermon: 'First you listen. Then you eat.', nobody: 'There\'s one line, and nobody asks who\'s in it.' };
/** They all used to say no for a living. */
const WAS: Record<string, (p: Person) => string> = {
  landlord: (p) => `${He(p)} had the building on the corner until the bank did, and came up for the rent in person, in gloves. If anybody asked for another week ${p.sex === 'm' ? 'he' : 'she'} said no without taking them off.`,
  clerk: (p) => `${He(p)} was the loans window at the savings bank, until there weren't any savings. ${He(p)} has said no to half of this line, and never looked up to do it.`,
  lawyer: (p) => `${He(p)} had a brass plate, and a girl at a desk to tell people like these that no, ${p.sex === 'm' ? 'he' : 'she'} was out.`,
  official: (p) => `${He(p)} had a counter at City Hall, and shut it at four o'clock, whoever was next.`,
  shopkeeper: (p) => `${He(p)} had the shop with NO CREDIT in the window in gold leaf. Then ${p.sex === 'm' ? 'he' : 'she'} asked the bank for some.`,
  teacher: (p) => `${He(p)} taught arithmetic until the city stopped paying for it, and has failed half of this line, some of them twice.`,
};
/** Somebody has it now, if they've lived to take it. */
function vote(s: Stage) {
  const seat = seatsOf(s.w).find((x) => x.id === s.n('seat')), p = s.p('runner'); if (!seat || !isAlive(p) || seat.holder === p.id) return;
  const had = seatOfPerson(s.w, p.id); if (had) vacate(s.c, had, 'resigned');
  if (seat.holder !== undefined) vacate(s.c, seat, 'lost');
  fillSeat(s.c, seat, 'elected', false, p);
  const step = p.path?.[p.path.length - 1]; if (p.sex === 'f' && step) step.why = step.why.replace('He came', 'She came').replace('his way', 'her way');
}
const sits = (s: Stage) => { const seat = seatsOf(s.w).find((x) => x.id === s.n('seat')), p = s.p('runner'); return !!seat && isAlive(p) && holderOf(s.w, seat)?.id === p.id; };
const runs = (who: string) => new Marks('runner', (s) => s.n(who));
const named = (how: string, who?: string): Does[] => [new Marks('named', how), ...(who ? [new Marks('namer', (s: Stage) => s.n(who))] : [])];
const years = new Then('years', [850, 1200]);
const form = new Then('form', [30, 70]);
const next = new Then('beans', [16, 24]);
const better = (n: number): Does => (s) => { const p = s.p('sick'); if (isAlive(p)) p.health = Math.max(12, Math.min(100, p.health + n)); };
/** How long somebody can wait, by what there is of them. */
const lasts = (s: Stage) => { const p = s.p('sick'); return !p ? 1 : Math.max(0.35, Math.min(0.95, 1.25 - age(s.w, p) / 110 - Math.max(0, 60 - p.health) / 100)); };
const says = (how: 'knew' | 'asked') => new Says('noticed', () => ({ how }));

export const SOUP = new Story('v2_soup', {
  name: 'The soup kitchen', about: 'You\'re feeding a neighbourhood, and everybody wants their name over the door.',
  years: [1930, 1938], rests: 80, first: 'pot', needs: ['in the life'],
  cast: {
    cold: new Only(winter),
    hand: new Close([RING.men, RING.friends, RING.siblingsMates, RING.matesSiblings, RING.siblings, RING.nephews, RING.cousins, RING.mates], { age: [17, 60] }),
    ward: new PersonPart({ life: false, age: [25, 90], also: (p, { w }) => stranger(w, p) && wardOf(w)?.holder === p.id }),
    seat: new NotePart(({ w }) => wardOf(w)?.id ?? -1),
    priest: new PersonPart({ roles: ['priest'], age: [25, 90], better: (p, { w }) => (seatOfPerson(w, p.id)?.hoods.includes(me(w).hood) ? 90 : 1) }),
    cook: new PersonPart({ life: false, age: [36, 66], roles: ['baker', 'homemaker', 'seamstress', 'shopkeeper'], also: (p, c, so) => stranger(c.w, p) && unseated(c.w, p) && notIn('hand', 'ward')(p, c, so), better: (p) => (has(p, 'honest') || has(p, 'just') ? 4 : 1) }),
    collar: new PersonPart({ life: false, age: [38, 66], roles: ['landlord', 'clerk', 'lawyer', 'official', 'shopkeeper', 'teacher'], also: (p, c, so) => stranger(c.w, p) && unseated(c.w, p) && notIn('hand', 'cook')(p, c, so) && p.houseId !== one(so, 'cook', c.w)?.houseId, better: (p) => ({ clerk: 1, teacher: 2, shopkeeper: 2 }[p.role] ?? 9) }),
    rival: new PersonPart({ life: true, age: [26, 75], also: (p, c, so) => stranger(c.w, p) && p.outfitId !== me(c.w).outfitId && !c.w.outfits[p.outfitId!]?.small && notIn('hand')(p, c, so), better: (p) => (p.rank === 'capo' ? 9 : p.rank === 'soldier' ? 5 : 1) }),
  },
  later: {
    week: sum(160), bed: sum(1100), namer: new Later(), runner: new Later(),
    insp: new PersonPart({ optional: true, life: false, roles: ['official', 'clerk'], age: [28, 66], also: (p, c, so) => stranger(c.w, p) && unseated(c.w, p) && notIn('collar', 'cook')(p, c, so) }),
    sick: new Close([RING.parents, RING.mate, RING.matesParents, RING.siblings, RING.uncles, RING.siblingsMates, RING.cousins, RING.friends, RING.men, RING.mates], { age: [30, 95], optional: true, never: [], also: notIn('hand', 'cook', 'collar', 'ward', 'rival', 'priest', 'insp') }),
    was: new NotePart(({ w }, so) => { const p = one(so, 'collar', w)!; return (WAS[p.role] ?? WAS.official)(p); }),
    why: new NotePart(({ w }, so) => {
      const p = one(so, 'hand', w)!, n = kidsOf(w, p), him = p.sex === 'm' ? 'him' : 'her';
      return n > 1 ? `"There are ${['', '', 'two', 'three', 'four', 'five', 'six'][n] ?? 'seven'} at home," ${p.sex === 'm' ? 'he' : 'she'} says. "I'm feeding everybody's kids but mine. When did you last pay me?"`
        : has(p, 'gambler') ? `${He(p)} owes it to somebody who takes bets, and had been given until Friday. ${He(p)} would have asked you for it, but you hadn't paid ${him} since the beans came.`
        : `You haven't paid ${him} since the beans came. ${He(p)} hadn't liked to bring it up. Everybody was being so nice.`;
    }),
    parish: new NotePart(({ w }) => PARISHES[w.hoods[me(w).hood]?.borough] ?? 'St. Brigid\'s'),
    mum: new NotePart(({ w }) => P(w, me(w).mother)?.first ?? ''),
    rule: new NotePart((_c, so) => RULE[String(so.how)] ?? RULE.nobody),
  },
  doors: {
    after: (s) => (['priest', 'ward', 'rival'].includes(String(s.x.named)) ? 'wisher' : 'mouse'),
    years: (s) => (!sits(s) ? 'form' : s.x.runner === s.x.cook ? 'no' : s.x.runner === s.x.collar ? 'yes' : 'thanks'),
  },
  deeds: { vote },
  chapters: {
    // -------------------------------------------------------------- one pot too many
    pot: {
      stamp: 'THE PARISH HALL', art: 'church', mood: 'plain', size: 0.4, with: ['hand', 'cook', 'priest'],
      title: 'Four tons of beans',
      words: `{hand} has taken the wrong truck. It ought to have been cigarettes. It's beans, white ones, dry, four tons of them, and nobody will give {hand.him} a nickel. "Somebody must pay for beans," {hand.he} keeps saying.\n\n{cook.name} asked if {cook.he} could have a sack of them. {cook.He} had the stove in the parish hall for one evening, by leave of {priest.name}, the priest, and made too much. On Tuesday there were forty people on the steps. Tonight it's four hundred, round the corner and past the pawnshop. {cook.He} raps somebody on the knuckles with the ladle, and a second roll goes back in the basket. "One," {cook.he} says. Then {cook.he} looks at you. They're your beans. How is it to be done?`,
      answers: {
        ticket: { say: `"Tickets. Everybody gets one, and nobody gets two."`, hint: `It'd be fair, and there'd be no pushing. They'd have to come up to a window and ask.`, does: [new Marks('how', 'ticket'), new Bond('cook', 'v2_soup_ladle', 8), new Name('honour', 2), new Then('line', [2, 4])], ends: `{hand} gets the tickets from a man who prints them for a dance hall, so they say ADMIT ONE, LADIES HALF PRICE. The first person at the window has to give a name three times before {hand} can hear it.` },
        sermon: { say: `"First they listen. Then they eat."`, hint: `{priest.name} would lend you the hall for as long as you liked. The soup would get cold.`, does: [new Marks('how', 'sermon'), new Bond('priest', 'v2_soup_full', 16), new Then('line', [2, 4])], ends: `{priest.name} hasn't had four hundred people since Easter, and gives them all of it. They learn to start coughing at forty minutes. {cook} has one eye on the pulpit and the other on the pot, and puts in more water at Gethsemane.` },
        nobody: { say: `"One line, and nobody asks who's in it."`, hint: `Some would come who could pay, and some would come twice. But they'd all come.`, does: [new Marks('how', 'nobody'), new Block(3), new Name('generosity', 5), new Then('line', [2, 4])], ends: `On the second night there's a fur collar in it, and a boy who has been round four times in four different caps. {cook} looks at the fourth cap, and fills his bowl. "That one suits you," {cook.he} says.` },
        back: { say: `"Find out whose they are, and give them back."`, hint: `Somebody across town is short of a truck. The steps would be full again tomorrow, whatever you did.`, does: [new Esteem('rival', 'v2_soup_back', 14), new Slight('cook', 'v2_soup_shut', 8), new Name('honour', 3)], ends: `{rival.name}, who's with {rival.outfit}, counts the sacks twice. Nobody has ever given {rival.him} anything back before, and {rival.he} wants to know what's wrong with them. {cook} stands on the steps and tells people that there isn't any. {cook.He} has to go on telling them, because the ones round the corner can't hear.` },
      },
    },
    line: {
      stamp: 'THE LINE', art: 'street', mood: 'dark', size: 0.3, with: ['collar'], broken: 'door',
      opens: [(s) => { const p = s.p('collar')!; p.wealth = Math.min(p.wealth, 6); }],
      title: 'Something to read on a wall',
      words: `There's somebody near the back with {collar.his} collar up, who turns round to read the wall whenever you come by. There's nothing written on it. It's {collar.name}. {was}\n\n[how:ticket? The name on {collar.his} ticket is John Smith, like nine others.|][how:sermon? {collar.He} sat through all of {priest}'s sermon with {collar.his} hat over {collar.his} face, like somebody asleep.|][how:nobody? Nobody has asked who {collar.he} is. The woman in front has started to look, though.|] {collar.His} shoes are very good, and they've got newspaper in them. {collar.He} has a stub of pencil, and every so often {collar.he} counts along the line, and writes something small on {collar.his} cuff.`,
      answers: {
        away: { say: `Find something to look at across the street.`, hint: `{collar.He}'d never be sure whether you'd seen.`, does: [new Marks('seen', 'away'), new Bond('collar', 'v2_soup_away', 14), new Learns('you', 'discretion', 0.5), new Then('door', [4, 7])], ends: `When you look round again {collar.he}'s eating, on {collar.his} feet, with {collar.his} back to everybody. {collar.He}'s there the next night too, and moves {collar.his} head a quarter of an inch when you go by. It might have been the wind.` },
        works: { say: `"You can count, can't you? I need somebody at the table."`, hint: `{collar.He} would have earned it then. {collar.He}'d also have to sit where everybody could see who it was.`, does: [new Marks('seen', 'works'), new Works('collar', 'clerk'), new Bond('collar', 'v2_soup_table', 20), new Then('door', [4, 7])], ends: `{collar.He} says that {collar.he} only happened to be passing. Then {collar.he} sits down and rules three lines on a sheet of paper. By nine o'clock you know how many came, and from which streets, and that one of them is called Napoleon. {collar.He} has {collar.his} own soup last, and signs for it.` },
        name: { say: `"Good evening, {collar.name}." Say it so that they can all hear.`, hint: `It's how people used to say it to {collar.him}. It goes by your presence. If it came out wrong, {collar.he} wouldn't be back.`, goes: [
          { odds: by('presence', 0.3), does: [new Marks('seen', 'name'), new Esteem('collar', 'v2_soup_evening', 26), new Name('honour', 3), new Then('door', [4, 7])], ends: `It's a long time since anybody said all of it. {collar.He} turns round, and puts {collar.his} collar down. "Good evening," {collar.he} says, and somebody in front says it too, and {collar.he} goes in to {collar.his} beans like a person who has booked a table.` },
          { does: [new Marks('seen', 'shamed'), new Shame('collar', 'v2_soup_loud', 14), new Then('door', [4, 7])], ends: `It goes along the line. Somebody laughs, and somebody else says "No" through the nose, just as {collar.name} used to. {collar.He} walks off up the street, very straight. {cook} leaves {collar.his} bowl on the table until they put the lights out.` },
        ] },
        door: { say: `Have a bowl left at {collar.his} door, with a plate on it.`, hint: `{collar.He} needn't stand here again. {collar.He}'d know that you knew where {collar.he} lives.`, does: [new Marks('seen', 'door'), new Owes('collar', 'v2_soup_plate', 18), new Name('generosity', 4), new Then('door', [4, 7])], ends: `The bowl comes back in the morning, washed. On the third day there's a button in it, off a good coat. {hand} thinks that it fell in. On the fourth day there's another one.` },
      },
    },

    // -------------------------------------------------------------- a name over the door
    door: {
      stamp: 'WHEN THEY\'D ALL GONE', art: 'table', mood: 'light', size: 0.5, with: ['hand', 'cook', 'priest', 'ward', 'rival'], broken: 'beans',
      title: 'Room for one name',
      words: `{hand} has painted a board for over the door. It's white, and that's as far as {hand.he} has got. By ten o'clock there are three people in the kitchen about it.\n\n{priest.name} would like it to say {parish}. It's {priest.his} hall, and a saint doesn't cost anything. {ward.name} would like it to say {ward.name}. {ward.He} has the ward, and knows the health inspector, and it'd be a pity about the health inspector. {rival.name} is with {rival.outfit}, and would like it to say {rival.name}, because it was {rival.his} truck. If you look at it like that, {rival.he} has been feeding four hundred people a night, and nobody had the manners to tell {rival.him}.\n\n{cook} is drying the ladle. They're all looking at you.`,
      answers: {
        saint: { say: `"It's the priest's hall. Give it to the saint."`, hint: `Nobody would pick a fight with a saint. Nobody would think of thanking you, either.`, does: [...named('priest', 'priest'), new Bond('priest', 'v2_soup_board', 16), new Name('honour', 3), new Then('after', [12, 18])], ends: `{ward} says that {ward.he} has always been devoted to {parish}. {rival} asks if there's room underneath. By morning the board's blue, with a halo on it, and somebody has left a crutch against the wall.` },
        ward: { say: `"Put {ward.name} on it. {ward.He} can see to the inspector."`, hint: `There'd be no inspector. {ward.He}'d get the votes, and you'd get the bill.`, does: [...named('ward', 'ward'), new Bond('ward', 'v2_soup_board', 16), new Name('cunning', 2), new Then('after', [12, 18])], ends: `{ward.He} has the letters in the car. They're brass, and they were made on Monday.` },
        rival: { say: `"They were {rival}'s beans. Say so."`, hint: `{rival.He} would forget about the truck. You'd be giving somebody else's outfit your own street to be loved in.`, does: [...named('rival', 'rival'), new Bond('rival', 'v2_soup_board', 20), new Block(-2), new Then('after', [12, 18])], ends: `{rival} had come for a fight, and has four men out in the yard with nothing to do. {rival.He} asks you what you want for it. {rival.He} asks you again. Then {rival.he} sends the four of them for a ladder, and stands in the road until midnight, telling them that it isn't straight.` },
        plain: { say: `"It's soup. Write SOUP."`, hint: `Nobody could say that you'd taken sides. All three of them would go home without it, and one of them knows the inspector.`, does: [...named('plain'), new Slight('ward', 'v2_soup_no_board', 7), new Slight('rival', 'v2_soup_no_board', 7), new Name('honour', 5), new Then('after', [12, 18])], ends: `{hand} does it in black, a foot high, and gets the spacing wrong, so that there's a piece of white at the end where another word ought to go. People ask {hand.him} about it. The three of them leave one after the other, and nobody holds the door.` },
        mother: { say: `"My mother's."`, hint: `It'd be your own name, as near as makes no difference. They'd know whom to thank, and whom to ask about a truck.`, if: (s) => !!P(s.w, s.you.mother), does: [...named('mine'), new Marks('told', 'yes'), new Talk(4, 1), new Heat(4), new Slight('rival', 'v2_soup_no_board', 12), new Slight('ward', 'v2_soup_no_board', 7), new Then('after', [12, 18])], ends: `It says {mum}'s now, in red. Three people in the line tell {cook} that they remember your mother, and two of them that she couldn't cook.` },
      },
    },
    wisher: {
      stamp: 'THE PAPER', art: 'paper', mood: 'light', size: 0.4, with: ['namer', 'cook'], broken: 'beans',
      title: [['named:priest', 'A well-wisher'], ['named:ward', 'Your ear is in it'], ['named:rival', 'The king of beans'], 'A well-wisher'],
      words: [
        ['named:ward', `{ward.name} is on the front page of the Evening Clarion, feeding four hundred people. {ward.He} has got the ladle by the wrong end. "I only did what anybody would," {ward.he} tells them. {ward.He} thought of it in the night, it says, and wept. There's an ear at the edge of the picture, and it's yours.\n\n{ward.He} has had two hundred copies sent round, and the photographer has sent the bill to you. So has the baker, and so has the man for the onions. It's {week} this week. Nobody has thought of sending any of them to {ward}.`],
        ['named:rival', `{rival.name} can't walk down a street any more. Women hand {rival.him} babies. The barber won't take {rival.his} money. {rival.He} has bought a white hat, and comes over on Thursdays to go along the line in it, asking people if it was hot enough. "I had nothing as a child," {rival.he} tells the Evening Clarion. {cook} knows the person who used to sell them the hay for the pony.\n\n{rival.He} hasn't sent a bean, or an onion. The onions this week come to {week}, with the bread, and the bill's made out to you.`],
        `The parish paper is out, with a whole page about the kitchen. It's all the work of {parish}, it says, and of {priest.name}, who has been up to {priest.his} elbows in it. (Once, {cook} says. {priest.He} had dropped {priest.his} glasses in.) At the bottom there's a line for you: "The beans were the gift of a well-wisher, whom we should so like to see in church."\n\nThere's an envelope with it. It's the bill for the bread and the onions, which is {week}. It's addressed to the Well-Wisher, and it found you by the first post.`,
      ],
      answers: {
        pay: { say: `Pay it, and take the sacks round by the yard before it's light.`, cost: 'week', booked: 'bread and onions, for somebody else\'s kitchen', hint: `Nobody would have to know. Four hundred people is a lot of eyes, though.`, does: [new Marks('told', 'yes'), new Block(4), new Name('generosity', 6), next], ends: `It's six in the morning, and black. There are nine people standing in the yard, and you never told anybody that you'd be coming. Nobody says good morning. They take the other ends of the sacks.` },
        key: { say: `"You can have the door. I want the key to it."`, hint: `It'd cost you {week} just the same. It's a small thing to ask for, and people don't look hard at small things.`, cost: 'week', booked: 'bread and onions, and a key', does: [new Marks('key', 'yes'), new Learns('you', 'cunning', 0.6), next], ends: `{namer} gives it to you out of the drawer with the string in it. On the Friday {namer.he} brings a bishop to see {namer.his} kitchen, and the two of them have to stand on the step until you've finished your dinner.` },
        stop: { say: `Send the bill to {namer}.`, hint: `There'd be a thin week before {namer.he} paid it. The line wouldn't know whose fault that was.`, does: [new Slight('namer', 'v2_soup_bill', 8), new Slight('cook', 'v2_soup_thin', 6), new Name('cunning', 4), new Block(-2), next], ends: `By Wednesday it's hot water with a carrot going round in it. {namer} comes to look at the carrot. {namer.He} pays, and counts it out on the table like somebody pulling {namer.his} own teeth, and asks if they all have to have bread.` },
        stand: { say: `Get in the line yourself, with your collar up.`, hint: `It'd take you an hour, and you'd hear what they say when nobody's listening.`, cost: 'week', booked: 'bread and onions', does: [new Marks('told', 'yes'), new Learns('you', 'cunning', 0.4), new Block(3), new Bond('cook', 'v2_soup_stood', 12), next], ends: `The man behind you says that it's nothing to do with {namer}, and that it's all paid for by some gangster. Everybody knows, he says, but you're not to let on, because it would embarrass him. At the table {cook} fills your bowl, and doesn't look up. "One," {cook.he} says.` },
      },
    },
    mouse: {
      stamp: 'THE HEALTH INSPECTOR', art: 'door', mood: 'light', size: 0.4, with: ['ward', 'cook'], broken: 'beans', meets: ['insp'],
      title: '{ward.He} had brought it with {ward.him}',
      words: `The health inspector has a cold, so {ward.name} has come instead. {ward.He}'s wearing the inspector's white coat, which stops at {ward.his} elbows, and {ward.he} has found a mouse in the flour.\n\n{cook} comes and has a look at it. It has been dead for some time. There's sawdust on it, and there isn't any flour here. There never has been. "That's what makes it so serious," {ward.name} says.\n\nIt'd take {ward.him} a month to look into, with the hall shut. Then {ward.he} looks up at the board, and says that it's a handsome piece of work. [named:plain? There's room at the end of it, {ward.he} says, for another word.|There's room under your mother, {ward.he} says, for somebody else.]`,
      answers: {
        soup: { say: `Sit {ward.him} down with everybody, and give {ward.him} a bowl.`, hint: `There are sixty to a table. It goes by your presence whether they'd frighten {ward.him}, or only watch.`, goes: [
          { odds: by('presence', 0.3), does: [new Shame('ward', 'v2_soup_mouse', 7), new Marks('told', 'yes'), new Block(4), new Talk(3, 1), next], ends: `Sixty people stop talking. The one on {ward.his} left passes {ward.him} the salt. {ward.He} eats every bean, and thanks {cook}, and picks up {ward.his} mouse by the tail, and asks if there's another way out.` },
          { does: [new Pay('week'), new Slight('ward', 'v2_soup_mouse', 5), next], ends: `{ward.He} eats it, and has some more, and writes in {ward.his} book the whole time. Seats sixty, {ward.he} puts, and one door. The next day somebody comes to knock a second one through the wall, and the bill's yours.` },
        ] },
        pay: { say: `"How much is a mouse?"`, cost: 'week', booked: 'a mouse', hint: `{week}, by the look of {ward.him}. There are a great many mice in the ward.`, does: [new Bond('ward', 'v2_soup_paid', 5), new Noise('rackets', -2), next], ends: `{ward.He} makes you out a receipt for it, and {ward.he} takes the mouse away with {ward.him}. {cook} sees it again on the Friday, at the bakery. It has lost an ear.` },
        share: { say: `Give {ward.him} the rest of the board.`, hint: `There'd be no more mice. {ward.He}'d be over the door for as long as it was.`, does: [new Marks('shared', 'yes'), new Bond('ward', 'v2_soup_board', 14), next], ends: `[named:plain? It says SOUP {ward.last} now, all in one line, and people who come from other streets take it for the name of the soup.|It says {mum}'s, and then {ward.name}, and an old woman in the line asks {cook} how long {ward} and your mother have been married.]` },
        real: { say: `Send somebody round to see how the inspector's cold is.`, if: 'insp', hint: `If there's a cold, you've lost a morning and {ward} knows that you looked. It goes by your cunning.`, goes: [
          { odds: by('cunning', 0.3), does: [new Slight('ward', 'v2_soup_mouse', 8), new Bond('insp', 'v2_soup_cold', 12), new Name('cunning', 4), next], ends: `{insp.name} is at home, in excellent health, papering a bedroom. {insp.He} hadn't been told that {insp.he} was ill. {insp.He} comes down in {insp.his} overalls, passes the kitchen in four minutes, and asks {ward} for the coat.` },
          { does: [new Slight('ward', 'v2_soup_mouse', 5), new Block(-3), next], ends: `{insp.name} has a cold. {insp.He} gives it to {hand}, who gives it to {cook}, and the hall's shut until Thursday without any help from the mouse.` },
        ] },
      },
    },

    // -------------------------------------------------------------- the beans are short
    beans: {
      stamp: 'HALF PAST SIX', art: 'table', mood: 'tense', size: 0.6, with: ['hand', 'cook'], broken: 'shut',
      title: 'Somebody must pay for beans',
      words: `There ought to be thirty sacks, and there are nineteen. [seen:works? {collar.name} has it on a sheet of paper, in two columns.|{cook} tells by how far down {cook.he} has to put {cook.his} arm.] Somebody has been selling them across the river, a sack at a time. It turns out that somebody would pay for beans after all, and that {hand} had gone on asking until {hand.he} found him.\n\n{why}\n\nYou've got {hand.him} by the stove, with an apron on. The hatch is open. There are four hundred people on the other side of it with their bowls, and it's gone quiet. They knew before you did. Nobody had liked to tell you.`,
      answers: {
        ladle: { say: `"You serve them. And you tell them why it's thin."`, hint: `Four hundred times. {hand.He}'d have to look at all of them, and they'd have to look at {hand.him}.`, does: [new Shame('hand', 'v2_soup_ladled', 6), new Bond('hand', 'v2_soup_kept', 12), new Block(4), new Then('shut', [10, 16])], ends: `It's thirty bowls before {hand.he} can say it. After that {hand.he} says it to every one of them. "It's thin because of me." An old man holds up his spoon and lets it run off, to see. "It was thin last Tuesday, too," he says. "Was that you?"` },
        pay: { say: `Pay {hand.him} what you owe {hand.him}. Then ask {hand.him} for the sacks.`, cost: 'week', booked: 'wages, late', hint: `They'd see you do both. Some of them would only see the first.`, does: [new Bond('hand', 'v2_soup_wages', 18), new Name('honour', 4), new Pay('week'), new Then('shut', [10, 16])], ends: `You count it out on the hatch, a week at a time, and it takes longer than you'd like. {hand} looks at it. Then {hand.he} goes for {hand.his} coat. There are eight sacks in the yard by the morning. There are also five people at the back door who've been peeling onions for you since the first week, and who had never thought of asking until now.` },
        own: { say: `Go to the hatch. "I told {hand.him} to sell them."`, hint: `They'd be your sacks then, and your shame. It goes by your presence whether anybody believes it.`, goes: [
          { odds: by('presence', 0.25, 0.85), does: [new Bond('hand', 'v2_soup_took_it', 26), new Name('honour', 6), new Block(6), new Marks('told', 'yes'), new Then('shut', [10, 16])], ends: `Not one of them believes you. They look at you, and they look at {hand}. Then the line moves up, and people who've never said good evening to you say it. {hand} drops three bowls in a row.` },
          { does: [new Bond('hand', 'v2_soup_took_it', 26), new Block(-6), new Then('shut', [10, 16])], ends: `They believe you. A man puts his bowl down on the hatch, empty, and goes home, and a woman puts hers inside it. Most of them are back by Friday, because it's soup. Nobody says good evening.` },
        ] },
        out: { say: `Take {hand.his} apron, and give {hand.him} a bowl. "The line starts round the corner."`, hint: `{hand.He}'d be hungry, and {hand.he}'d be looked at. {hand.He} has been your {hand.kin} for a long time.`, does: [new Shame('hand', 'v2_soup_lined', 14), new Dread('hand', 'v2_soup_lined', 8), new Block(2, 3), new Marks('gone', 'yes'), new Then('shut', [10, 16])], ends: `{hand.He} stands in it for an hour, with a yard of empty pavement in front of {hand.him} and another behind. When {hand.he} gets to the table {cook} gives {hand.him} what everybody gets. {hand.He} carries it outside to eat. In the morning there are four sacks in the yard, and no {hand}.` },
        hit: { say: `Hit {hand.him}.`, hint: `Nobody would take anything from you again. They'd all have seen it, down to the ones who can hardly see over the hatch.`, does: [new Wound('hand', 'v2_soup_hit', 14), new Block(-3, 9), new Name('menace', 5), new Marks('feared', 'yes'), new Then('shut', [10, 16])], ends: `It's only once. {hand.He} sits down in the onions with {hand.his} hand to {hand.his} mouth. Then they come up to the hatch with their bowls, one at a time, and each of them says thank you to you, and looks at the floor. They've never said it before.` },
      },
    },

    // -------------------------------------------------------------- nine hundred people
    shut: {
      stamp: 'TEN PAST NINE', art: 'telephone', mood: 'tense', size: 0.8, with: ['ward', 'cook'], broken: 'seat',
      title: 'Would you please come and get them',
      words: `It's the worst week of the winter, and last night {ward.name} had the hall shut. [named:ward? It's {ward.his} own name over the door, and now it's on the padlock as well.|{ward.He} has put {ward.his} own padlock on it.] The grocers had been to see {ward.him}, in a body. Nobody has bought a bean in the ward since you started giving them away.\n\nThis morning there were people on the steps of {ward.his} office, with their bowls. It was four hundred at eight o'clock, and it's nine hundred now, down the stairs and across the avenue, on both sides of a tram that can't get out. They aren't shouting. When somebody goes to the window, they ask for you. [named:rival? {namer.name} has been down to say that it's {namer.his} name on the board, and they moved up to make room for {namer.him}.|][named:priest? {namer.name} has been down to say that it's {namer.his} hall, and they moved up to make room for {namer.him}.|]\n\nYou never told them to go. {ward.He}'s on the telephone, from under {ward.his} desk by the sound of it. "Would you come and get them?" {ward.he} says. "Please?"`,
      answers: {
        walk: { say: `Go and get them.`, hint: `They'd come home with you, all nine hundred, down the middle of the avenue. People write that sort of thing down.`, does: [new Marks('crowd', 'yes'), new Talk(8, 3), new Heat(5), new Block(6), new Then('seat', [30, 60])], ends: [
          ['feared:yes', `You say, "Come on, then," and they come. They all come at once, and nobody speaks, and wherever you look they're looking somewhere else. {ward} watches it from the window. {ward.He} sends the key round before you've got as far as the bridge, with a note to say that {ward.he} hadn't understood.`],
          `You've been trying to think of something to say to them, and you haven't got anything. So you turn round and start walking. When you get to the hall and look back, the last of them hasn't left {ward}'s steps yet. {cook} takes the padlock off with the poker. It's four hours to serve them all, and the tram driver has two bowls.`,
        ] },
        key: { say: `"What do you mean, shut? I'm in it now."`, if: 'key:yes', hint: `{ward.He} put {ward.his} padlock on the front. You've had the other key since you paid for the onions.`, does: [new Marks('crowd', 'yes'), new Esteem('ward', 'v2_soup_key', 16), new Name('cunning', 6), new Noise('jobs', -3), new Block(4), new Then('seat', [30, 60])], ends: `{ward.He} doesn't say anything. You can hear {ward.him} not saying it. You send one boy down to the avenue to tell them that it's on the table, and round by the yard. In five minutes there's nobody outside {ward}'s office but a tram, and it goes too.` },
        come: { say: `"Come down and open it yourself."`, hint: `{ward.He}'d have to walk through nine hundred people with the key. It goes by your presence, and by what they think of you, how that looks.`, goes: [
          { odds: (s) => (s.x.feared === 'yes' ? 0.35 : by('presence', 0.35)(s)), does: [new Marks('light', 'yes'), new Shame('ward', 'v2_soup_through', 5), new Esteem('ward', 'v2_soup_through', 18), new Talk(4, 4), new Then('seat', [30, 60])], ends: `{ward.He} comes out holding the key up in front of {ward.him}, like a candle. They let {ward.him} through. They don't hurry about it, and {ward.he} says excuse me about nine hundred times. {ward.He} opens the hall. Then nobody seems to know what comes next, so {ward.he} takes {ward.his} coat off and picks up a ladle[named:ward?, by the right end this time|].` },
          { does: [new Slight('ward', 'v2_soup_through', 12), (s) => { const p = s.p('ward'); if (isAlive(p)) p.health = Math.max(20, p.health - 8); }, new Talk(3, -2), new Heat(4), new Then('seat', [30, 60])], ends: `{ward.He} gets as far as the third step. Somebody drops a bowl. {ward.He} thinks that it's something else, and goes back in without opening the door first, and it's a glass door. There are seven stitches, and the hall's open by noon. {cook} sends {ward.him} some soup.` },
        ] },
        price: { say: `"What's it worth to you?"`, hint: `This morning {ward.he}'d give you anything. {ward.He}'d pay in money and in favours. They'd be standing out there while you counted.`, does: [new Marker('ward', 'large', 'fetched nine hundred people off the steps'), new Earns('week', 6, 'nine hundred people, fetched'), new Name('cunning', 5), new Block(-5), new Then('seat', [30, 60])], ends: `It takes twenty-five minutes, and it's as good a twenty-five minutes as you've ever had. By the end of it {ward.he} has paid you for six weeks of onions, in notes, and owes you a large favour besides. Then you go down for them. The girl at the exchange had been listening, and it had got to the avenue before you did. They go home. They go without you.` },
        noon: { say: `"I'll be along at noon." Hang up.`, hint: `{ward.He}'d remember it for as long as {ward.he} lived. It's cold, and nobody has told the nine hundred that it's a lesson.`, does: [new Dread('ward', 'v2_soup_noon', 24), new Slight('cook', 'v2_soup_noon', 10), new Name('menace', 4), new Block(-4, 4), new Then('seat', [30, 60])], ends: `{ward.He} rings at ten, and at five past, and then every two minutes. When you get there an old man is sitting on the kerb, and they've put four coats on him, and he can't feel his feet. {cook} is rubbing them. "He wanted to go home at ten," {cook.he} tells you. "They said to him, wait, somebody's coming."` },
      },
    },

    // -------------------------------------------------------------- who runs
    seat: {
      stamp: 'YOUR STEP', art: 'door', mood: 'plain', size: 0.6,
      title: 'It can\'t be you',
      words: [[['cook', 'collar', 'ward'], `The ward votes in three weeks. Nobody has asked you to stand, because of what you do. They've asked you who. There are nine hundred people who'd write down any name that you said, and two of them have been round to ask you how to spell it.\n\n{cook.name} says that {cook.he}'d hate it, and has already told you what {cook.he}'d do about the drains. {collar.name} would like it very much. That's what was going on {collar.his} cuff: everybody who ever came through the line, with the street. {collar.He} thinks of them as votes. {ward.name} is outside, with {ward.his} collar up, reading your wall. {ward.He} has seen the light, {ward.he} says, and would like to come in and describe it.`],
        `The ward votes in three weeks. Nobody has asked you to stand, because of what you do. They've asked you who. There are nine hundred people who'd write down any name that you said, and two of them have been round to ask you how to spell it.\n\nThey're standing in your kitchen now, with a pencil. One of them has licked it.`],
      answers: {
        cook: { say: `"{cook.name}."`, if: 'cook', hint: `{cook.He}'d be good at it. {cook.He}'d be just as good at it on the day that you wanted something.`, does: [new Bond('cook', 'v2_soup_ran', 14), new Name('honour', 4), new Then('count', [20, 22])], ends: `{cook.He} says no four times. Then {cook.he} asks what time it starts in the mornings, and whether there's a stove.` },
        collar: { say: `"{collar.name}."`, if: 'collar', hint: `{collar.He} has been hungry, and doesn't mean to be again. {collar.He}'d never say no to you. You might wonder who else {collar.he}'d never say no to.`, does: [runs('collar'), new Deed('vote', 21), new Owes('collar', 'v2_soup_ran', 24), years], ends: `[seen:shamed? "Good evening," {collar.he} says, by your full name, so that they can hear it across the street. It's the only thing that {collar.he} ever says about it.|{collar.He} shuts {collar.his} eyes for a second.] Then {collar.he} tells you what the count is going to be, street by street. On the night the forecast is out by four votes, and {collar.he} apologises for all four.` },
        ward: { say: `Let {ward.him} in.`, if: 'ward', hint: `You know what {ward.he} costs, and {ward.he} knows what nine hundred people look like. {ward.He} might even mean it.`, does: [runs('ward'), new Marks('backed', 'yes'), new Deed('vote', 21), new Owes('ward', 'v2_soup_ran', 20), new Slight('collar', 'v2_soup_passed', 6), years], ends: `{ward.He} cries at your table. You can tell that {ward.he} has practised it, and then somewhere in the middle you can tell that {ward.he} never practised that bit. {ward.He} gets in by six hundred. {ward.He} thanks {ward.his} mother, and the Lord, and the voters.` },
        none: { say: `"It's your vote. Write down whoever you like."`, hint: `They'd be disappointed in you. Then they'd have to think of somebody.`, goes: [
          { odds: 0.45, when: 'cook', does: [runs('cook'), new Deed('vote', 21), new Name('honour', 5), years], ends: `"But who?" one of them says. On the night there are two hundred and six votes for you, which isn't allowed. There's one for Napoleon. Of all the rest {cook.name} has the most, by nineteen. {cook.He} hadn't stood, and hears about it from the milkman.` },
          { when: 'ward', does: [runs('ward'), new Deed('vote', 21), new Name('honour', 5), years], ends: `"But who?" one of them says. On the night there are two hundred and six votes for you, which isn't allowed, and one for Napoleon. {ward.name} gets back in by nineteen. {ward.He} goes over the two hundred and six with {ward.his} finger, one at a time, to see if {ward.he} knows the writing.` },
          { does: [new Name('honour', 5), new Then('form', [60, 120])], ends: `"But who?" one of them says. On the night there are two hundred and six votes for you, which isn't allowed, and one for Napoleon. Somebody whom nobody has ever seen gets in by nineteen.` },
        ] },
      },
    },
    count: {
      stamp: 'NINE O\'CLOCK', art: 'vault', mood: 'tense', size: 0.6, with: ['cook', 'ward'], broken: 'form',
      title: 'A hundred and twelve short',
      words: [
        ['hand', `The polls shut at ten. [gone:yes? {hand} has turned up, for the first time since the beans.|] {hand} has had somebody on the door of the polling place all day, ticking, and makes it that {cook.name} is a hundred and twelve behind {ward.name}. {cook.He}'s at the stove, because people have still got to eat.\n\n{hand} wants you to come and look in the yard. There's a truck with the engine running, and in the back of it, standing up, men from across the river who have never heard of {cook}. "A bowl apiece and they'll vote for {cook.him}," {hand} says. "Names off the line. I can do four trips before ten." {hand.He} looks at the kitchen window. "All {cook.he}'d see is more for supper."\n\nThrough the wall you can hear the ladle come down on somebody's knuckles, and {cook} telling them how many.`],
        `The polls shut at ten. Somebody on the door of the polling place makes it that {cook.name} is a hundred and twelve behind {ward.name}. {cook.He}'s at the stove, because people have still got to eat.\n\nThere's a truck in the yard with the engine running, and in the back of it, standing up, men from across the river whom you didn't ask for. The driver has names off the line for them to vote under, and can do four trips before ten. A bowl apiece is all they want. All {cook} would see is more for supper.\n\nThrough the wall you can hear the ladle come down on somebody's knuckles, and {cook} telling them how many.`,
      ],
      answers: {
        box: { say: `"Drive."`, hint: `{cook.He}'d win. There'd be one thing about {cook.him} that you knew and {cook.he} didn't.`, does: [new Marks('stuffed', 'yes'), runs('cook'), new Deed('vote', 1), new Name('honour', -5), new Name('cunning', 4), years], ends: `{cook.He} wins by sixty-one. They fetch {cook.him} out of the kitchen with {cook.his} apron on, and {cook.he} says that {cook.he} never thought there'd be so many. {cook.He} makes you come and stand next to {cook.him}. "Look at them all," {cook.he} says to you.` },
        leave: { say: `"Take them home."`, hint: `There's an hour yet, and half the streets round the hall haven't been in. {cook.He} could still lose. It goes by whether the line knows who fed it.`, goes: [
          { odds: (s) => (s.x.told === 'yes' ? 0.82 : s.x.feared === 'yes' ? 0.35 : 0.6), does: [runs('cook'), new Deed('vote', 1), new Name('honour', 5), years], ends: `They count until two in the morning, and in the last box it's {cook}, and {cook}, and {cook}, and one for Napoleon. Some of the papers have got soup on. {cook.He} wins by nineteen. "Who are all these people?" {cook.he} says. {cook.He} could have told you what every one of them had for dinner.` },
          { does: [runs('ward'), new Deed('vote', 1), new Name('honour', 5), new Slight('cook', 'v2_soup_lost', 2), years], ends: `{cook.He} loses by forty. {cook.He} nods, and wants to know how many there'll be for breakfast. {ward.name} comes over to shake {cook.his} hand, and has the sense to ask for a bowl.` },
        ] },
        tell: { say: `Go and ask {cook}.`, hint: `You know what {cook.he}'d say. {cook.He}'d know, afterwards, that you'd asked.`, goes: [
          { odds: (s) => (s.x.told === 'yes' ? 0.82 : s.x.feared === 'yes' ? 0.35 : 0.6), does: [new Esteem('cook', 'v2_soup_asked', 18), runs('cook'), new Deed('vote', 1), new Name('honour', 6), years], ends: `{cook.He} goes on stirring. "How many are in the truck?" You tell {cook.him}. "Then that's how many I'd owe," {cook.he} says, "and I wouldn't know one of their names. Feed them and send them home." They go home fed. {cook.He} wins by nineteen, and knows every one of the people who did it.` },
          { does: [new Esteem('cook', 'v2_soup_asked', 18), runs('ward'), new Deed('vote', 1), new Name('honour', 6), years], ends: `{cook.He} goes on stirring. "How many are in the truck?" You tell {cook.him}. "Then that's how many I'd owe," {cook.he} says, "and I wouldn't know one of their names. Feed them and send them home." They go home fed. {cook.He} loses by forty, and tells you to mind your sleeve on the stove.` },
        ] },
      },
    },

    // -------------------------------------------------------------- some years later
    no: {
      stamp: 'THE WARD OFFICE', art: 'table', mood: 'plain', size: 0.7, with: ['cook', 'sick'], meets: ['sick'], broken: 'form', opens: [better(-14)],
      title: 'Eleven names',
      words: `{sick.name}, your {sick.kin}, has been coughing for months, and it's the lung. The city has forty beds up in the hills, where the air is, and a list for them. {cook.name} has the ward's part of it in a biscuit tin. There are eleven names. You took {cook.him} a cake.\n\n{cook.He} asked how your {sick.kin} was sleeping, and knew the name of the doctor. The cake would go round nicely, {cook.he} said, there being eleven of them. Then {cook.he} looked at you over {cook.his} glasses. "{rule}" [how:ticket? {cook.He} tore you a ticket off a roll. ADMIT ONE, it says.|][how:sermon? And {cook.he} read you the names, all eleven, with what each of them had.|][how:nobody? {cook.He} showed you the bench in the passage, and which end of it was the end.|]\n\nYou'd said it yourself, in front of {cook.his} stove, with four hundred people listening. You'd thought at the time that it was rather good.`,
      answers: {
        wait: { say: `"Twelfth, then."`, hint: `It moves about once a week. It goes by how strong {sick} is, and {sick.he}'s {sick.age}.`, goes: [
          { odds: lasts, does: [new Esteem('cook', 'v2_soup_twelfth', 24), new Name('honour', 6), better(24), form], ends: `It's eleven weeks. You go up on the train with {sick.him}, and {sick.he} gets a bed by the window. The ten who are still there all have better ones. {sick} says that they talk about {cook.name} at night. "You can't get anything out of that {cook.man}," they tell {sick.him}. "Not if you were {cook.his} own mother." {sick.He} comes home eight months later, fatter, and complaining about the food.` },
          { does: [(s) => { const p = s.p('sick'); if (isAlive(p)) die(s.c, p, 'consumption'); }, new Slight('cook', 'v2_soup_late', 4), new Name('honour', 6), form], ends: `The letter comes in the tenth week, on the Tuesday. The {service} for {sick} was on the Monday. {cook.name} comes to the house, and doesn't say anything about lists. {cook.He} has brought soup, and a ladle, and stands in your kitchen in {cook.his} coat until everybody has had some.` },
        ] },
        first: { say: `Go and see whoever's at the top of it.`, if: 'collar', hint: `It's {collar.name}. {collar.He} would remember you. {collar.He}'d remember all of it.`, goes: [
          { when: 'seen:shamed', does: [better(-8), form], ends: `{collar.He} has one room, three floors up, and you can hear {collar.him} breathing from the second. "Good evening, {you.name}," {collar.he} says, as loudly as {collar.he} can, so that they can hear it all the way down. Then {collar.he} shuts the door. {sick} gets the bed in the twelfth week, thinner, and is a year getting right.` },
          { does: [better(24), (s) => { const p = s.p('collar'); if (isAlive(p)) p.health = Math.max(14, p.health - 30); }, new Owes('you', 'v2_soup_bed', 20, 'collar'), new Bond('collar', 'v2_soup_even', 8), form], ends: `{collar.He} has one room, three floors up, and you can hear {collar.him} breathing from the second. You haven't got as far as asking. "I've had mine," {collar.he} says. {collar.He} writes it out for {cook.name} on a sheet of paper, with three ruled lines, and dates it. {sick} goes up on the Thursday, and is home in a year and can manage stairs. [seen:door? {collar.His} coat's on the back of the door. There isn't a button left on it.|{collar.He} says that it's only the stairs.]` },
        ] },
        doctor: { say: `Pay for a bed somewhere else.`, cost: 'bed', booked: 'a bed with a terrace', hint: `There's a place with a terrace. It'd cost you a great deal, and it wouldn't cost the eleven anything.`, does: [better(18), form], ends: `It has a terrace, and somebody who plays the cello at four. {sick} hates it. {sick.He} has heard that in the city's one they play cards. In the twelfth week there's a letter from {cook.name}, to say that it's {sick.his} turn, and would you mind if {cook.he} gave it to the thirteenth. {sick} is home within the year, well, and still on about the cello.` },
        chair: { say: `"Do you know how you got that chair?"`, if: 'stuffed:yes', hint: `{cook.He} doesn't. You'd get the bed. It isn't a thing that you could say again.`, does: [better(24), new Slight('cook', 'v2_soup_box', 24), new Name('honour', -8), (s) => { const seat = seatsOf(s.w).find((x) => x.id === s.n('seat')); if (seat && seat.holder === s.p('cook')?.id) { vacate(s.c, seat, 'resigned'); const p = s.p('cook')!; if (p.role === 'wardheeler') p.role = 'baker'; fillSeat(s.c, seat, 'appointed'); } }, form], ends: `You tell {cook.him}. "How many?" {cook.he} says. It was a hundred and seventy-three. {cook.He} takes the list out of the tin and writes {sick.name} at the top, very clearly. That's the Thursday, and it sends {sick} home well inside the year. Then {cook.he} gets {cook.his} coat off the hook, and the ladle off the wall, and puts the key down in front of you. "One," {cook.he} says.` },
      },
    },
    yes: {
      stamp: 'THE WARD OFFICE', art: 'table', mood: 'light', size: 0.7, with: ['collar', 'sick'], meets: ['sick'], broken: 'form', opens: [better(-14), (s) => { const p = s.p('cook'); if (isAlive(p)) p.health = Math.max(20, p.health - 12); }],
      title: 'Before you\'d finished asking',
      words: `{sick.name}, your {sick.kin}, has been coughing for months. It's the lung. The city has forty beds up in the hills, where the air is, and a list for them, and {collar.name} keeps the list for the ward. There are eleven names on it. You'd got as far as the word "bed".\n\n"Yes," {collar.he} said. "Of course. Thursday." {collar.He} hasn't said no to anybody since {collar.he} got in. Two undertakers have each been promised the old school, and a man has been told that he can have the river.\n\n[cook? {cook.name} was sitting on the stairs when you came down, with {cook.his} hand on {cook.his} chest and a letter in it. "It's the third Thursday that I've been promised," {cook.he} told you. {cook.He} coughed. {cook.He} had been first.|There was somebody sitting on the stairs when you came down, with a letter. It was the third Thursday that they'd been promised.]`,
      answers: {
        take: { say: `Say good morning, and go on down.`, hint: `{sick} would have a bed by Thursday. Nobody would ever mention it.`, does: [better(24), (s) => { const p = s.p('cook'); if (isAlive(p)) p.health = Math.max(12, p.health - 25); }, new Slight('cook', 'v2_soup_stairs', 14), new Name('honour', -5), form], ends: [['cook', `You're nearly at the street. "One," says {cook}, behind you, to nobody in particular. {sick} goes up on the Thursday, and is home within the year.`], `{sick} goes up on the Thursday, gets a bed by the window, and is home within the year. The bed was still warm when {sick.he} got into it, {sick.he} says.`] },
        refuse: { say: `Go back up, and make {collar.him} say no.`, hint: `{sick} would have to wait for {sick.his} turn. {collar.He} hasn't done it for years, and used to be very good at it.`, does: [better(8), new Esteem('collar', 'v2_soup_no', 22), new Bond('cook', 'v2_soup_turn', 26), new Name('honour', 8), form], ends: `You make {collar.him} say it to you, across the desk. It takes {collar.him} three goes. "{rule}" At the third one a typist in the next room stands up. [cook? {cook} goes on the Thursday.|The one on the stairs goes on the Thursday.] {sick} gets a bed eleven weeks later, and comes home, slowly, inside two years. By then there's one undertaker.` },
        both: { say: `"Two beds. Thursday."`, if: 'cook', hint: `{collar.He}'d say yes. What {collar.he} wouldn't say is whose the other one was.`, does: [better(24), (s) => { const p = s.p('cook'); if (isAlive(p)) p.health = Math.min(100, p.health + 20); }, new Bond('cook', 'v2_soup_turn', 16), form], ends: `There are two beds by Thursday, side by side. {cook} is sitting up in the first week, telling the kitchen there about portions. {sick} is home inside the year. In the third there's a name in the notices, quite a long one, and it takes you all day to think where you'd seen it. It was second on the list.` },
        box: { say: `"What else have you said yes to?"`, hint: `{collar.He} writes everything down. {collar.He}'d say yes to that as well.`, does: [better(24), new Secret('collar', { kind: 'record', severity: 3 }), new Name('cunning', 6), new Learns('you', 'acumen', 0.6), form], ends: `It's a green tin box, in order of the alphabet, and {collar.he} carries it down to the car for you. {sick} has the bed on the Thursday, and is home within the year. The box has the undertakers in it, and the river. Under W there's a letter from Washington, from somebody who would like to see the nine hundred names. {collar.He} had said yes to it on the same day.` },
      },
    },
    thanks: {
      stamp: 'THE WARD OFFICE', art: 'table', mood: 'light', size: 0.7, with: ['ward', 'sick'], meets: ['sick'], broken: 'form', opens: [better(-14)],
      title: 'Just once',
      words: `{sick.name}, your {sick.kin}, has been coughing for months. It's the lung. The city has forty beds up in the hills, where the air is, and a list for them, with eleven names on it, and it's in {ward.name}'s drawer. {ward.He} gets it out. {ward.He} has even got the top off the pen.\n\nThere's only one thing, {ward.he} says. [backed:yes? Everybody in the ward knows who put {ward.him} there.|Everybody in the ward knows who fed it that winter.] When {ward.he} opens a playground they look round to see if you've come. [named:ward? It was {ward.his} name over that door, in brass, and in the whole of that winter not one of them ever thanked {ward.him} for the soup.|{ward.He} has had drains dug and lamps put up, {ward.he} says, and nobody on the avenue has ever thanked {ward.him} for either.]\n\n"Just once," {ward.he} says, "I'd like somebody to thank me. Out on the steps. So that people can hear."`,
      answers: {
        thank: { say: `Go out on the steps, and thank {ward.him} for the soup.`, hint: `It wouldn't cost a cent, and {sick} would have the bed on Thursday. You'd be thanking {ward.him} for what you did, and you'd have to say it so that it carried.`, does: [better(24), new Bond('ward', 'v2_soup_thanked', 28), new Name('generosity', 5), new Talk(-4, 2), form], ends: `"I'd like to thank {ward.name} for the soup," you say. There are sixty or seventy people about by then. Nobody laughs. An old man takes his hat off, and starts to clap, and it gets as far as the tram stop. {ward} has {ward.his} eyes shut, with the tears running down, and never sees which way they're all looking. {sick} goes up on the Thursday, and is home within the year.` },
        line: { say: `"{rule}"`, hint: `You said it to four hundred people. {sick} would be twelfth, and {sick.he}'s {sick.age}.`, goes: [
          { odds: lasts, does: [better(20), new Esteem('ward', 'v2_soup_rule', 20), new Name('honour', 9), form], ends: `{ward.He} writes it down, every word, and has you say the end again. {sick} gets there in the twelfth week, and comes home the year after next, well enough. They've got it up behind the counter in the ward office now, in a frame, with {ward.name} underneath, and visitors copy it out.` },
          { does: [(s) => { const p = s.p('sick'); if (isAlive(p)) die(s.c, p, 'consumption'); }, new Esteem('ward', 'v2_soup_rule', 20), new Name('honour', 9), form], ends: `{ward.He} writes it down, every word, and has you say the end again. The letter with the bed in it comes the day after they've buried {sick}. It's up behind the counter in the ward office now, what you said, in a frame, with {ward.name} underneath.` },
        ] },
        desk: { say: `"What was it like, under that desk?"`, if: (s) => s.holds(said('shut')), hint: `{ward.He}'d hear that you could fetch them again. There'd be no bed for whoever was going on Thursday.`, does: [better(24), new Dread('ward', 'v2_soup_desk', 20), new Name('menace', 4), form], ends: `The form's signed before {ward.he} has found {ward.his} glasses, and it's in the wrong place. Nobody wants that crowd on the stairs twice. {sick} goes up on the Thursday, and is home within the year. In the summer a woman whom you've never met spits on the pavement in front of you, quite neatly, and walks on. She'd been told Thursday, too.` },
      },
    },

    // -------------------------------------------------------------- and a man from Washington
    form: {
      stamp: 'WASHINGTON, D.C.', art: 'envelope', mood: 'light', size: 0.5, meets: [],
      title: 'Person responsible',
      words: `Somebody from one of the President's committees has been over from Washington about the soup. He was very polite, with clean shoes and a form. There are other cities with a winter in them, and they'd like to know how it was done, and who did it.\n\nHe has been asking for a week, up and down the streets round the hall. According to the people who ate there, you're a tall Swede. You're two nuns. You're dead, and it was a lovely service. [feared:yes? One of them gave him your address, and asked him not to say who had.|Nobody could tell him where you live, and one of them was standing on your step at the time.] [seen:works? They all remember Napoleon.|]\n\nHe has gone home, and left the form behind, in case. It's all filled in but for one line. PERSON RESPONSIBLE, it says, and there's a space.`,
      answers: {
        me: { say: `Put your own name.`, hint: `It would go in a drawer in Washington, and be there when you weren't.`, does: [says('knew'), new Heat(4), new Talk(3, 2), new Written('{you.name} put a name to the soup kitchen, on a government form.', () => [], { weight: 1 })], ends: `It looks rather short. They'd left room for a title.` },
        cook: { say: `Put {cook.name}.`, if: 'cook', hint: `{cook.He} made it. {cook.He} might say that you had no business to.`, does: [says('asked'), new Bond('cook', 'v2_soup_form', 14), new Name('honour', 4)], ends: `They write to {cook.him} from Washington, with an eagle at the top, and ask for the recipe. {cook} takes a week over the answer. "Beans," {cook.he} puts.` },
        board: { say: `Write in what it says over the door.`, hint: `It'd be true, in its way. Somebody would have to go and look for them.`, does: [says('asked'), new Name('cunning', 3)], ends: [
          ['shared:yes', `There's a file in Washington now with {ward.name} on the front of it, and there are three people reading it. It's the longest that anybody has ever thought about {ward.him}.`],
          ['named:priest', `They write to {parish}, care of the hall, to thank {parish} for all that {parish} has done, and to ask if they could have a photograph.`],
          ['named:ward', `They write to {ward.name}, on thick paper, and {ward.he} has it framed. It's a questionnaire.`],
          ['named:rival', `There's a file in Washington now with {rival.name} on the front of it. {rival.He} had always said that they'd hear of {rival.him} there one day.`],
          ['named:mine', `There's a file in Washington now on a woman called {mum}, who fed nine hundred people a day, and whom three witnesses remember, and who couldn't cook.`],
          `There's a file in Washington now on a Mr. Soup. They've been to four addresses.`,
        ] },
        blank: { say: `Send it back as it is.`, hint: `They'd have to put something.`, does: [says('asked'), new Learns('you', 'discretion', 0.6)], ends: `It comes back in a month. Somebody has gone over the space in pencil, with a cross where a person should be, and stamped it NOT KNOWN.` },
      },
    },
  },
  memories: {
    v2_soup_ladle: '{who} gave {you} four tons of beans in {yr}, and let {you} hold the ladle.',
    v2_soup_full: '{who} filled the hall for {you} in {yr}. It took beans to do it.',
    v2_soup_back: '{who} gave {you} back a truck of beans in {yr}, and {you} still can\'t think why.',
    v2_soup_shut: '{who} had the beans taken away in {yr}, and {you} was the one who had to tell the line.',
    v2_soup_away: 'There was a line in {yr}, and {you} was in it, and {who} found something to look at across the street.',
    v2_soup_table: '{who} gave {you} a pencil and a chair in {yr}, when {you} hadn\'t eaten since the day before.',
    v2_soup_evening: '{who} said good evening to {you} in {yr}, by {your} whole name, in front of four hundred people.',
    v2_soup_loud: '{who} said {your} name in {yr}, so that the whole of a soup line could hear it. Somebody laughed.',
    v2_soup_plate: '{who} had soup left at {your} door all one winter, with a plate on it. {you} paid in buttons.',
    v2_soup_board: '{who} gave {you} the name over the door of the soup kitchen in {yr}.',
    v2_soup_no_board: 'There was room for one name over the soup kitchen in {yr}, and {who} didn\'t give it to {you}.',
    v2_soup_bill: '{who} let {you} have the credit for the soup in {yr}, and then sent {you} the bill.',
    v2_soup_thin: 'There was a week in {yr} when {you} had one carrot, and that was {who}.',
    v2_soup_stood: '{who} stood in {your} line for an hour in {yr}, and got one bowl, like anybody.',
    v2_soup_mouse: '{you} found a mouse in {yr}. {who} still asks after it.',
    v2_soup_paid: '{who} bought a mouse from {you} in {yr}, and asked for a receipt.',
    v2_soup_cold: '{who} was the one who told {you} in {yr} that {you} had a cold.',
    v2_soup_ladled: '{you} had to tell four hundred people in {yr} why the soup was thin.',
    v2_soup_kept: '{you} sold eleven sacks of beans in {yr}, and {who} gave {you} the ladle.',
    v2_soup_wages: '{you} sold {your} way through eleven sacks in {yr}, and {who} paid {you} what was owing first.',
    v2_soup_took_it: '{who} told four hundred people in {yr} that it wasn\'t {you}. It was {you}.',
    v2_soup_lined: '{who} took {your} apron in {yr}, and sent {you} to the end of the line.',
    v2_soup_hit: '{who} hit {you} in {yr}, in front of four hundred people with bowls.',
    v2_soup_key: '{you} locked the front of the soup kitchen in {yr}. {who} had the key to the back.',
    v2_soup_through: '{who} made {you} walk through nine hundred people in {yr}, with a key.',
    v2_soup_noon: '{who} left nine hundred people standing in the cold until noon in {yr}. {you} was there.',
    v2_soup_ran: '{you} got the ward in {yr}, and {who} was the one who said the name.',
    v2_soup_passed: '{you} had nine hundred names on {your} cuffs in {yr}, and {who} gave the ward to somebody else.',
    v2_soup_lost: '{you} lost the ward by forty in {yr}. {who} had only asked {you} to try.',
    v2_soup_asked: '{who} had a truckload of voters for {you} in {yr}, and came and asked first.',
    v2_soup_twelfth: '{who} wanted something from {you} in {yr}, and was twelfth on the list, and waited.',
    v2_soup_late: '{you} kept {who} on a list with somebody dying, and thinks of it.',
    v2_soup_bed: '{who} gave up a bed in the hills in {yr}, so that {you} could have it for somebody.',
    v2_soup_even: '{you} thinks that the soup is paid for now, as far as {who} is concerned.',
    v2_soup_box: '{who} told {you} in {yr} how {you} had won. It had been a hundred and seventy-three.',
    v2_soup_stairs: '{you} was first on the list in {yr}, and {who} came down the stairs with {your} Thursday.',
    v2_soup_no: '{who} made {you} say no in {yr}. It took three goes.',
    v2_soup_turn: '{who} went back up the stairs in {yr}, and {you} got {your} bed.',
    v2_soup_thanked: '{who} thanked {you} for the soup in {yr}, on the steps, out loud.',
    v2_soup_rule: '{who} wouldn\'t jump a queue in {yr}, and gave {you} something to put in a frame.',
    v2_soup_desk: '{who} asked {you} what it had been like under the desk.',
    v2_soup_form: '{who} put {your} name on a form for Washington in {yr}, and they wrote to ask how {you} made beans.',
  },
  after: (s, ending) => {
    if (!s.holds(said('line'))) return undefined;
    if (ending === 'cook') return 'In the winter that {you} fed nine hundred people out of a parish hall, somebody came from Washington to ask who had done it, and was given the name of the cook.';
    if (s.holds(said('beans:own'))) return 'In the winter of the soup kitchen somebody was selling the beans, and {you} went to the hatch and told four hundred people that it was {you}.';
    if (s.holds(said('shut:walk'))) return 'In the worst week of one bad winter nine hundred people stood in the avenue with their bowls and asked for {you}, and {you} went down and walked them home.';
    return 'One winter {you} fed a whole neighbourhood out of a parish hall, and three other people wanted their names over the door.';
  },
});
