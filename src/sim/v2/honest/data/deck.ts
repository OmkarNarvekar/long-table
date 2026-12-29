// What happens to somebody who keeps an honest shop. Every one of these pulls two ways: there's a cheap answer that somebody will know about,
// a dear one, and often a third that only a good shopkeeper would see. None of them ends anything. A new one is a new row.
import { Bond, Esteem, Name, Owes, Slight } from '../../../cards/results';
import type { CardDef } from '../../../cards/card';
import { Close, RING } from '../../../directors/close';
import { PersonPart } from '../../../directors/parts';
import type { Stage } from '../../../cards/stage';


import { boss, me, type World } from '../../kit';
import { by, byName, Credit, Crosses, Did, Jots, Leans, local, Money, Shop, Shuts, sum } from '../results';
import { first, honestOf, hooks, side } from '../state';
import { isA } from '../../../data/shops';
import type { Label } from '../../../data/shops/kit';
import { settled } from '../shop';
import { wasAsked, whoCould } from '../../room';

export interface DeckDef extends CardDef { years?: readonly [number, number]; when?: (w: World) => boolean }
/** What the shop has in it: something to eat, something that people can't do without, or anything on a shelf at all. */
const sort = (...ks: Label[]) => (w: World) => isA(first(w)?.trade, ...ks), food_ = sort('food'), keeps = sort('daily'), stocks = sort('shelf');
const food = Object.assign((x: World | Stage) => food_('w' in x ? x.w : x), {});
const adult = (lo: number, hi: number) => ({ age: [lo, hi] as [number, number] });
const hand = (o: { optional?: boolean } = {}) => new PersonPart({ ...o, life: false, age: [16, 74], also: (p, { w }) => !!first(w)?.hands.some((x) => x.id === p.id), better: () => 1 });
const regular = () => new PersonPart({ life: false, age: [18, 90], also: (p, { w }) => !!first(w)?.regulars.some((x) => x.id === p.id) });
const crook = (o: { young?: boolean } = {}) => new PersonPart({ life: true, age: o.young ? [19, 36] : [24, 70], also: (p, { w }) => p.id !== boss(w, w.outfits[p.outfitId!])?.id && p.houseId !== me(w).houseId });
const bossOf = () => new PersonPart({ life: true, age: [28, 85], also: (p, { w }) => p.outfitId !== null && w.outfits[p.outfitId]?.boss === p.id && !w.outfits[p.outfitId].small && p.houseId !== me(w).houseId });
const kin = (o: object = {}) => new Close([RING.siblings, RING.children, RING.siblingsMates, RING.matesSiblings, RING.nephews, RING.cousins], { life: false, age: [18, 45], ...o });
const rivalIs = (by_?: (s: Stage) => number | undefined, hard = 46) => (s: Stage) => { const x = first(s.w); if (x) x.rival = { name: s.rng.pick(['the Bargain Corner', 'Three Brothers', 'the New Economy', 'the Penny Wise']), hard, ...(by_ ? { by: by_(s) } : {}) }; };


/** Somebody who could have a word at City Hall, if he knows anybody. */
const hall = (s: Stage) => whoCould(s.c, 'hall', me(s.w).hood)[0];
export const DECK: Record<string, DeckDef> = {
  sacks: {
    cast: { man: local({ ...adult(24, 60) }), save: sum(48) }, when: stocks, stamp: 'THE BACK DOOR', art: 'car', every: 70, weight: 1.2,
    title: ['Half price, and it\'s Tuesday', 'The lamps are off'], words: [
      `{man.name} has a van at the back door with a load of just what you sell, at half of what you pay. It's good stuff. You put your hand in it. {man.He} says that an order was cancelled.\n\nThere's another shop's name on the sacks. Somebody has begun to pick the letters off, and got tired.`,
      `{man.name} knows about a warehouse where somebody forgot to lock the door. {man.He}'s got a load of it outside, with the lamps off, and {man.he}'d take half. {man.He} keeps looking at the end of the street.\n\nOne of the boxes has a delivery note on it. It's for a shop that you know. He has four children.`,
    ],
    answers: {
      buy: { say: `Buy it.`, hint: `{save} to the good this month. {man} would know that you did.`, does: [Crosses('Bought a load at half price, with somebody else\'s name on the sacks.', 'man'), new Money(48, 'a cheap load'), new Leans('street', 6)], ends: `You burned the sacks yourself, in the yard, after dark. It took longer than you'd have thought.` },
      no: { say: `"Not at my door."`, does: [new Slight('man', 'v2_civil_no', 2), Did('Wouldn\'t buy something that had been stolen.')], ends: `{man.He} shut the doors of the van. By six o'clock you could tell who hadn't said no, because they'd put a card in the window.` },
      ring: { say: `Ring up the name on the sacks.`, hint: `Somebody is being robbed, and may not know it. It goes by your acumen.`, goes: [{ odds: by('acumen', 0.3), does: [new Leans('trade', 14), new Leans('street', -8), new Credit(5), new Shop(4), Did('Told a stranger that they were being robbed.')], ends: `It was a man with a very small voice. He'd been short every month since the spring, and had sacked two people for it. He supplies you now, at a price that he won't let you mention.` }, { does: [new Leans('trade', 4), new Leans('street', -8)], ends: `A girl wrote it down. Nobody rang back. {man} has started parking on the other side of the road, facing you.` }] },
    },
  },
  inspector: {
    cast: { man: local({ sex: 'm', ...adult(34, 62) }), box: sum(12) }, stamp: 'THE COUNTER', art: 'papers', every: 56, weight: 1.3,
    title: ['He\'s found something about the drains', 'It\'s about the stair', 'The wrong chimney'], words: [
      `{man.name} is from the city, and has a form. He has looked at your drains for a good deal longer than drains deserve. There's a rule about them, he says, and it's from 1887, and he'd hate to see a place like this shut for three weeks.\n\nHe's holding the form in one hand. The other hand isn't holding anything.`,
      `{man.name} has come about the stairs. You've got one stair. {man.He} measured it four times, and each time it was a little higher. There's a fine for it, {man.he} says, and a much smaller thing that isn't a fine.\n\n{man.He} has put {man.his} hat on your counter, the wrong way up.`,
      `It's the chimney this time. {man.name} went up on the roof in good shoes, and came down with a photograph of somebody else's chimney. {man.He} would hate to have to send it in.\n\n{man.He} asked how business was, and looked at the till, and waited.`,
    ],
    answers: {
      pay: { say: `Put {box} in the other hand.`, cost: 'box', hint: `He'd go away, and he'd be back at Christmas.`, does: [Crosses('Paid an inspector to like the drains.', 'man'), new Leans('city', 3)], ends: `"They're very good drains," he said.` },
      wait: { say: `"Then I'd like that in writing."`, hint: `It could be three weeks. City Hall may think more of you, or less.`, goes: [{ when: (s) => (honestOf(s.w)?.sides.city ?? 0) > 52 || !!honestOf(s.w)?.had.papers, does: [new Leans('city', 3), Did('Has never paid a man for a piece of paper.')], ends: `He began to write, and got as far as your name. Then he stopped, and looked at it. Somebody downtown had mentioned it. "It's probably only a smell," he said.` }, { odds: by('presence', 0.2), does: [Did('Has never paid a man for a piece of paper.')], ends: `He'd run out of forms. He'd come back with one. That was some time ago.` }, { does: [new Shuts(20), new Leans('city', -4), Did('Shut for three weeks sooner than pay an inspector.')], ends: `It took you twenty days, a new pipe, and four visits to a room with one chair in it. When you opened again there was a queue, because people like to know what it was.` }] },
      ring: { say: `"You'd better ring the office. I'll give you a name."`, if: (s) => !!hall(s), hint: `Somebody you know could see to it. It's one more thing that they've done for you.`, does: [(s) => { const h = hall(s); if (h) wasAsked(s.c, h.key, 'hall', 'Rang the office about an inspector'); }, new Leans('city', 1)], ends: `He rang from your telephone, and listened, and said "Yes, sir" three times. He put his hat on the right way up. They were very good drains, he said.` },
      fix: { say: `Take your coat off, and ask him to show you.`, hint: `There might be something wrong with the drains.`, cost: ['box', 0.5], does: [new Leans('city', 6), new Shop(2)], ends: `There was something wrong with the drains. You were both down there for an hour and a half. He turned out to know a great deal about it, and to have nobody to tell.` },
    },
  },
  wages: {
    cast: { hand: hand() }, stamp: 'THE BACK ROOM', art: 'papers', every: 70, when: (w) => { const s = first(w); return !!s && settled(w, s) < 60; },
    title: 'It\'s been a thin month', words: `There's a way of doing it, and everybody on the street does it. You write one wage in the book, and you pay another one out of the drawer, and nobody pays the tax on the difference. {hand.name} asked you about it. {hand.He}'d have a little more to take home, and so would you.`,
    answers: { two: { say: `Keep two books, until it's better.`, hint: `{hand} would know, and so would the second book.`, does: [Crosses('Kept two sets of wages.', 'hand'), new Money(40, 'the second book'), new Credit(-6)], ends: `You bought it at a stationer's on the other side of town. It's the same colour as the first one, and you've already picked up the wrong one twice.` }, no: { say: `"One book. I'd only lose the other one."`, does: [Did('Kept one set of books in a bad year.'), new Credit(4)], ends: `{hand} shrugged. "You'd have been bad at it," {hand.he} said.` }, own: { say: `Go without yourself, and pay them properly.`, hint: `It comes out of your own pocket.`, does: [new Money(-34, 'wages, out of your own pocket'), new Shop(3, 1, 9), new Bond('hand', 'v2_civil', 8), Did('Went without, and paid the people who worked there.')], ends: `Nobody was supposed to find out. On Thursday there was a pie on your chair, with a plate over it.` } },
  },
  offered: {
    cast: { kid: kin(), man: crook() }, stamp: 'YOUR OWN TABLE', art: 'table', every: 60, weight: 1.4,
    title: '{kid} has been offered something', words: `{kid.name} is your {kid.kin}, and is {kid.age}, and has new shoes. {man.name} has offered {kid.him} a night's work. It's only driving. For one night {kid.he}'d get what your shop makes in a month, and {kid.he}'s told you so, across the potatoes, to see what you'd do with your face.`,
    answers: {
      job: { say: `"Come and work for me. I'll pay you properly."`, hint: `It's a tenth of the money. It goes by what people say about the shop.`, goes: [{ odds: byName(0.25), does: [new Bond('kid', 'gave_honest_work', 18), new Leans('street', -4), (s) => { const p = s.p('kid'), x = first(s.w); if (p && x && !x.hands.some((h) => h.id === p.id)) x.hands.push({ id: p.id, craft: 22, glad: 62 }); }, Did('Kept somebody in the family out of the other trade.')], ends: `{kid.He} came on the Monday, late, with the shoes on. By the end of the week you couldn't have said what colour they were, and {kid.he}'d stopped looking at the door.` }, { does: [(s) => joins(s)], ends: `{kid.He} laughed, and kissed you on the top of the head. {kid.He} drove on the Friday. {kid.He}'s with {man.outfit} now. {kid.He} sends your mother flowers.` }] },
      let: { say: `Say nothing, and pass the salt.`, hint: `{kid.He}'s grown up. {kid.He} may say no without you.`, goes: [{ odds: 0.4, does: [new Esteem('kid', 'v2_civil', 5)], ends: `{kid.He} never went. {kid.He} told you in the spring. {kid.He} said that {kid.he}'d been waiting all through the pudding for you to shout.` }, { does: [(s) => joins(s)], ends: `{kid.He} went. There's a car outside on Sundays now, and it isn't the same one for long.` }] },
      man: { say: `Go and see {man}, and ask {man.him} to leave {kid.him} alone.`, hint: `You'd be asking somebody like that for something.`, goes: [{ odds: by('presence', 0.3), does: [new Leans('street', 9), new Leans('city', -4), new Owes('you', 'v2_owes_word', 6, 'man'), Did('Asked a crook for a favour, and got it.')], ends: `"I've got a sister," {man.he} said. That was all {man.he} said about it. {kid} was told that the car had been sold. {man} nods to you now, and people see it.` }, { does: [(s) => joins(s), new Leans('street', 3)], ends: `{man.He} heard you out, and was sorry, and said that it wasn't {man.him} who'd asked. {kid.He} had.` }] },
    },
  },
  sweet: {
    cast: { girl: new Close([RING.children, RING.siblings, RING.nephews], { age: [18, 32], life: false, also: (p) => p.spouse === undefined }), man: crook({ young: true }) }, stamp: 'YOUR OWN TABLE', art: 'dance', every: 160,
    title: '{girl} has brought somebody home', words: `{man.name} has lovely manners. {man.He} stood up when your neighbour came in to borrow a pan. {man.He} says that {man.he}'s in haulage. {girl.name} is your {girl.kin}, and hasn't taken {girl.his} eyes off {man.him} since the soup, and you know exactly what {man.he} is, because you've seen {man.him} on a Friday.`,
    answers: {
      no: { say: `"I'd sooner you didn't come here again."`, hint: `{girl} will remember who said it.`, does: [new Slight('girl', 'v2_shut_door', 14), new Leans('street', -8), new Leans('city', 3)], ends: `{man.He} thanked you for the dinner. {girl.He} went down with {man.him} to the street, and was gone for an hour and ten minutes, and {girl.he} hasn't said good morning since.` },
      ask: { say: `Ask {man.him} what {man.he}'d do if {man.he} could do anything.`, hint: `Nobody has asked {man.him}. It goes by your presence.`, goes: [{ odds: by('presence', 0.18), does: [(s) => { const p = s.p('man'); if (p) { p.outfitId = null; p.rank = 'none'; p.capo = undefined; p.role = 'mechanic'; } }, new Bond('man', 'v2_asked_me', 16), new Bond('girl', 'v2_civil', 14), new Leans('street', -5), Did('Talked somebody out of the other trade over a pudding.')], ends: `{man.He} thought for so long that the gravy got a skin. Engines, {man.he} said. {man.He} walked out on all of them in the spring, with two black eyes, and there's a garage that needs somebody.` }, { does: [new Leans('street', 3)], ends: `"This," {man.he} said, and looked at {girl}. It's hard to argue with somebody who means it.` }] },
      let: { say: `Pass {man.him} the bread.`, hint: `They'd have you in common with some people that you don't like.`, does: [new Bond('girl', 'v2_civil', 10), new Leans('street', 10), new Leans('city', -8)], ends: `{man.He} took the end piece, and said that it was the best bit, and it is. There was somebody across the road with a notebook when they left.` },
    },
  },
  till: {
    cast: { boss: bossOf(), cut: sum(65) }, stamp: 'A CLEAN NAME', art: 'bar', every: 80, weight: 1.2, when: (w) => (first(w)?.name_ ?? 0) > 45,
    title: '{boss} likes your books', words: `{boss.name} has a problem with money. It's that {boss.he} has it. {boss.He} can't put it anywhere without somebody asking, and you have a till that rings all day, and a name that nobody has ever looked up.\n\nIt would go in on Mondays and come out on Fridays as wages for people who don't exist. {cut} a month would stay where it was. {boss.He} is asking you very nicely, and there are two people by the door who are asking less nicely.`,
    answers: {
      yes: { say: `"Mondays, then."`, hint: `{cut} every month for a year. It's the biggest lie there is, and it'd have your handwriting on it.`, does: [Crosses('Put somebody else\'s money through the till.', 'boss'), (s) => { honestOf(s.w)!.had.till = s.w.day + 365; }, new Leans('street', 22), new Credit(-10)], ends: `The first bag came in a cake box. It balanced beautifully. The till has never been so happy.` },
      no: { say: `"It only rings when somebody buys something."`, hint: `{boss.He} isn't used to it.`, does: [new Leans('street', -12), new Name('honour', 6), Did('Wouldn\'t wash money for anybody.'), new Slight('boss', 'v2_civil_no', 6)], ends: `{boss} looked at you for some time, as you'd look at a fish. "That's what I liked about it," {boss.he} said.` },
      cousin: { say: `"The tax man was in on Thursday. He's coming back."`, hint: `It isn't true. It goes by your cunning, and {boss.he}'ll check.`, goes: [{ odds: by('cunning', 0.35), does: [new Leans('street', 3)], ends: `{boss} looked at the till with real sympathy. {boss.He} sent you a bottle of something, and a card.` }, { does: [new Leans('street', -18), new Slight('boss', 'v2_lied_to_me', 10)], ends: `{boss} knows the tax man. {boss.He} has his telephone number. {boss.He} rang it, from your shop, while you stood there.` }] },
    },
  },
  strike: {
    cast: { hand: hand(), leader: new PersonPart({ optional: true, life: false, roles: ['unionman'], age: [25, 70] }) }, stamp: 'MONDAY MORNING', art: 'street', every: 90, weight: (s) => ((honestOf(s.w)?.sides.trade ?? 40) < 40 ? 1.6 : 0.7),
    title: ['They\'ve all walked out', 'The aprons are on the hook'], words: [
      `It's the whole district. It isn't about you. {hand.name} came to tell you {hand.self} with {hand.his} cap in {hand.his} hand, and said that {hand.he}'d wiped everything down first.\n\n[leader? {leader.name} is on a box at the corner, and every shop on the street is shut or wishes that it was.|There's somebody on a box at the corner, and every shop on the street is shut or wishes that it was.]`,
      `It began at the yards, and by noon it had got to your street. {hand.name} put {hand.his} apron on the hook, very neatly, and said that {hand.he} was sorry, and that {hand.he} wasn't sorry either.\n\n[leader? {leader.name} has a list of every shop that's still open.|Somebody has a list of every shop that's still open.]`,
    ],
    answers: {
      join: { say: `Shut the shop, and take them soup.`, hint: `You'd lose the month. They'd never forget it. City Hall wouldn't either.`, does: [new Shuts(24), new Leans('trade', 24), new Leans('city', -10), new Shop(9, 1, 26), Did('Shut the shop, and fed the people who\'d walked out of it.')], ends: `You made the soup in the yard, in something that had been a bath. It lasted for twenty-four days. When they came back they were eleven minutes early.` },
      open: { say: `Open, and serve on your own.`, hint: `Some people need to eat. Some of them will call you a name.`, does: [new Leans('trade', -14), new Leans('city', 8), new Shop(-3, 1.04, -12)], ends: `You served four hundred people. Somebody wrote a word on the shutter, and spelled it wrong, and somebody else corrected it.` },
      pay: { say: `Sign what they're asking for, today.`, hint: `You'd be the first on the street. It'd cost you every month.`, does: [(s) => { const x = first(s.w); if (x) x.wage = 2; }, new Leans('trade', 16), new Shop(5, 1.03, 18), new Leans('city', -3), Did('Was the first on the street to sign.')], ends: `They came back in after forty minutes. The other owners sent somebody round to ask what you thought you were doing. He bought something while he was there.` },
    },
  },
  front: {
    cast: { man: crook() }, stamp: 'ACROSS THE ROAD', art: 'street', every: 110, weight: 1.3, when: (w) => !first(w)?.rival,
    title: 'It\'s cheaper across the road', words: `A place has opened opposite, with a new sign, and it sells what you sell for less than you pay for it. You've done the sum four times. Nobody could live on that. There's nobody in there half the time, and they don't seem to mind.\n\n{man.name} stands in the doorway in the afternoons, eating an apple.`,
    answers: {
      better: { say: `Let them be cheap. Be better.`, hint: `People will try it. Some of them will come back.`, does: [rivalIs((s) => s.p('man')?.outfitId ?? undefined, 40), new Shop(3)], ends: `You changed the window. Over the way they changed theirs, to exactly the same thing, with a lower number on it.` },
      watch: { say: `Sit at the window for a week, and count what goes in and what comes out.`, hint: `Something's wrong with their sums. It goes by your acumen.`, goes: [{ odds: by('acumen', 0.32), does: [rivalIs((s) => s.p('man')?.outfitId ?? undefined, 34), (s) => { const x = first(s.w)?.rival; if (x) x.found = true; }, new Jots('You know what the place across the road is for. It buys nothing, and it banks every day.')], ends: `Two deliveries in a week, and a bag to the bank every afternoon. It isn't a shop. It's a way of washing something, with a bell on the door. You wrote it all down, with the times. What you do with it is on the page about the shop.` }, { does: [rivalIs((s) => s.p('man')?.outfitId ?? undefined, 46)], ends: `You counted forty people in, and thirty-eight out, and lost count when somebody stopped to talk to you.` }] },
      match: { say: `Match their prices.`, hint: `They aren't trying to make money. You are.`, does: [rivalIs((s) => s.p('man')?.outfitId ?? undefined, 44), (s) => { const x = first(s.w); if (x) x.price = 0; }], ends: `You wrote new cards. By the time that they were dry, there were new ones over there too. {man} waved.` },
    },
  },
  winter: {
    cast: { who: regular(), owes: sum(16) }, when: keeps, stamp: 'THE COUNTER', art: 'door', every: 34, weight: 1.2,
    title: ['{who} has put something back', '{who} was looking at the prices', 'Three coins short'], words: [
      `{who.name} had it on the counter, and counted, and put some of it back. Then {who.he} counted again. There's a child outside, looking at the window, in somebody else's coat.\n\nIt would come to about {owes} by the spring.`,
      `{who.name} asked if you had any of yesterday's. You didn't, and {who.he} stood there for a moment, reading a price that {who.he}'d already read. It's the third week that the factory has been shut.\n\nWhat {who.he} needs would come to about {owes} by the spring.`,
      `There were eleven coins on the counter, and it wanted fourteen. {who.name} moved them about with one finger, as if they might come to more in a different order. The people behind {who.him} had all found something to look at.\n\nIt would come to about {owes} by the spring.`,
    ],
    answers: {
      slate: { say: `"Pay me when it's warmer."`, cost: 'owes', hint: `You may never see it.`, does: [new Bond('who', 'v2_fed_us', 20), new Shop(5), new Name('generosity', 4), Did('Let people eat on the slate.')], ends: `{who.He} didn't say thank you. {who.He} said that {who.he}'d write it down, and {who.he} did, on {who.his} own piece of paper, in very small writing.` },
      work: { say: `"I need somebody to do the windows."`, hint: `They don't need doing. {who.He}'d know that.`, cost: ['owes', 2], does: [new Bond('who', 'v2_gave_a_chair', 14), new Shop(3)], ends: `{who.He} does them on Tuesdays and Fridays. They've never been so clean, and a bird has flown into one.` },
      no: { say: `Look at something under the counter until {who.he}'s gone.`, hint: `You can't feed everybody.`, does: [new Shop(-4)], ends: `There wasn't anything under the counter. The child waved.` },
    },
  },
  bid: {
    cast: { man: local({ roles: ['politician', 'wardheeler', 'official', 'clerk'], ...adult(30, 68) }), basket: sum(60), worth: sum(420) }, stamp: 'CITY HALL', art: 'papers', every: 100, weight: 1.1, when: (w) => food(w) && (first(w)?.name_ ?? 0) > 50,
    title: 'The hospital needs a supplier', words: `It's four hundred beds, three times a day, for two years. It'd be worth {worth}. There are sealed envelopes, and {man.name} opens them, and you've heard that some are heavier than others.\n\nThere's a basket of fruit on {man.his} desk already. It has a card in it from somebody who has never been known to give anybody a grape.`,
    answers: {
      fair: { say: `Put in the lowest price that you can live on.`, hint: `It goes by what people say about you, and by City Hall.`, goes: [{ odds: (s) => byName(-0.12)(s) + (honestOf(s.w)?.sides.city ?? 30) / 260, does: [new Money(420, 'the hospital'), new Leans('city', 6), new Shop(8), Did('Won a contract with nothing in the envelope but the price.')], ends: `Somebody on the committee had been a patient. She'd eaten what they were giving them. She asked to see the lowest one again.` }, { does: [new Leans('city', -2)], ends: `It went to the grapes. The sheets went to them as well.` }] },
      fruit: { say: `Send a better basket: {basket}.`, cost: 'basket', hint: `It works. {man} would have it in a drawer.`, does: [Crosses('Bought a contract with a basket of fruit.', 'man'), new Money(420, 'the hospital'), new Leans('city', 4)], ends: `You put a pineapple in it. {man} rang up {man.self} to say how much {man.he}'d liked the pineapple.` },
      prove: { say: `Find out what was under the grapes.`, hint: `You'd need the papers to print it. It goes by your cunning.`, goes: [{ odds: by('cunning', 0.22), does: [new Money(420, 'the hospital'), new Leans('city', -8), new Leans('street', -5), new Shop(12), Did('Proved that a contract had been bought.')], ends: `The girl who'd carried it upstairs had wondered why it weighed eleven pounds. It was on page one. They held the whole thing again, with the door open, and everybody's envelope was very thin.` }, { does: [new Leans('city', -14)], ends: `There was nothing under the grapes by the time that anybody looked. There weren't any grapes. {man} has a long memory, and stamps things.` }] },
    },
  },
  cook: {
    cast: { hand: hand(), more: sum(9) }, stamp: 'THE BACK ROOM', art: 'door', every: 66, weight: 1.1,
    title: ['{hand} has had an offer', 'There\'s a letter with a crest on it'], words: [
      [food, `Somebody uptown has been in, three times, and eaten what {hand.name} makes with {hand.his} eyes shut. They'd pay {hand.him} half as much again. {hand.He} told you before {hand.he}'d answered them, and {hand.he} didn't have to do that.\n\nIt's {hand.his} hands that people come in for. You both know it.`],
      `Somebody uptown has been in, three times, and watched {hand.name} work, and gone away without buying anything. They'd pay {hand.him} half as much again. {hand.He} told you before {hand.he}'d answered them, and {hand.he} didn't have to do that.\n\nIt's {hand.his} hands that people come in for. You both know it.`,
      `{hand.name} asked if you had a minute, and then didn't say anything for most of it. There's a letter from a place uptown. It's got a crest on it. It's half as much again, and Sundays.\n\n{hand.He} had folded it so many times that it wouldn't lie flat.`,
    ],
    answers: {
      raise: { say: `"I'll give you what they would."`, cost: ['more', 4], hint: `It's fair. The others will hear.`, does: [new Bond('hand', 'v2_civil', 12), (s) => { const x = first(s.w)?.hands.find((h) => h.id === s.p('hand')?.id); if (x) { x.glad = 88; x.craft = Math.min(100, x.craft + 5); } }], ends: `{hand.He} nodded, and went back in. You could hear {hand.him} singing. {hand.He} can't sing.` },
      part: { say: `"Have a piece of it. Your name goes up under mine."`, hint: `{hand.He}'d never leave. You'd never quite own it again.`, does: [new Bond('hand', 'v2_name_on_sign', 26), new Shop(6, 1.03, 6), (s) => { const x = first(s.w)?.hands.find((h) => h.id === s.p('hand')?.id); if (x) { x.glad = 100; x.craft = Math.min(100, x.craft + 14); } }, new Money(-30, 'a partner\'s share'), Did('Put somebody else\'s name on the sign.')], ends: `The painter came on the Saturday. {hand} stood across the road the whole time, and told people that {hand.he} was waiting for a tram.` },
      go: { say: `"Take it. I would."`, hint: `{hand.He}'d go, and {hand.he}'d take it all with {hand.him} in {hand.his} hands.`, does: [new Bond('hand', 'v2_let_me_go', 16), (s) => { const x = first(s.w); if (x) { x.hands = x.hands.filter((h) => h.id !== s.p('hand')?.id); x.custom *= 0.93; } }, new Leans('trade', 9)], ends: `{hand.He} sends people. They come in and say who told them to, and look round, and you can see them thinking that it's smaller than {hand.he}'d said.` },
    },
  },
  votes: {
    cast: { man: new PersonPart({ life: false, roles: ['politician', 'wardheeler'], age: [28, 72] }) }, stamp: 'OCTOBER', art: 'papers', every: 76, when: (w) => (first(w)?.name_ ?? 0) > 42,
    title: ['{man} would like your window', 'There\'s a vote in nine days'], words: [
      `{man.name} would like to put a poster in it. {man.He}'d also like you to stand next to {man.him} on Thursday, on a cart, and say nothing. You've got a name that people trust, {man.he} says, and {man.he} hasn't had time to get one.`,
      `{man.name} came round the counter to shake hands with you, which nobody does. There's a vote in nine days. {man.He} needs a window on this street, and yours is the one that people look in.\n\n{man.He} has already brought the poster. {man.He}'s smiling on it a good deal more than {man.he} is now.`,
    ],
    answers: {
      yes: { say: `Give {man.him} the window.`, hint: `{man.He}'d owe you. Half of your customers can't stand {man.him}.`, does: [new Leans('city', 16), new Shop(-4), new Owes('man', 'v2_lent_window', 14), (s) => { honestOf(s.w)!.had.papers = 1; }], ends: `{man.He} won by ninety votes. {man.He} says that forty of them were yours, and the other fifty were dead.` },
      no: { say: `"The window's for what I sell."`, does: [new Leans('city', -6), new Shop(4), Did('Never lent the window to anybody.')], ends: `{man.He} put it in next door's. People came in to say that they'd noticed.` },
      stand: { say: `"What if I stood?"`, hint: `For the ward, with nobody's money. It goes by your name on the street.`, goes: [{ odds: byName(-0.22), does: [new Leans('city', 26), new Leans('street', -10), new Shop(8), new Name('honour', 6), (s) => { honestOf(s.w)!.had.seat = s.w.day; }, Did('Was voted in, with nobody\'s money.')], ends: `You had one speech, and it was about drains. You won by eleven votes. {man} asked for them to be counted again, and then there were fourteen.` }, { does: [new Leans('city', -5), new Shop(5), new Money(-22, 'an election')], ends: `You came third. The man who came fourth was in prison. But eleven hundred people wrote your name down, by hand, and some of them spelled it right.` }] },
    },
  },
  saw: {
    cast: { man: crook(), dead: local({ ...adult(24, 70) }) }, stamp: 'CLOSING TIME', art: 'alley', every: 120, title: 'You were putting the shutter up',
    words: `You had your back to the wall and the pole in your hands, and {man.name} had somebody up against a car. It was {dead.name}, who buys from you. It didn't take long. Then {man} looked round, and saw you, and thought about it, and put one finger to {man.his} lips, as you would with a child.\n\n{dead.He}'s in the hospital, and hasn't said who.`,
    answers: {
      say: { say: `Tell them who it was.`, hint: `You saw it. That's all you'd be saying.`, does: [new Leans('city', 14), new Leans('street', -20), new Name('honour', 7), new Shop(3), Did('Said who it was, when nobody else would.'), (s) => { const e = honestOf(s.w)?.envelope; if (e) e.press = Math.min(100, e.press + 18); }], ends: `You said it to a man with a cold, in a green room. He asked if you were sure. He was hoping that you weren't.` },
      quiet: { say: `Go and see {dead}, and take something to eat.`, hint: `You wouldn't have told anybody. {dead.He}'d know that you'd seen.`, does: [new Bond('dead', 'v2_came_to_see', 10), new Leans('street', 6)], ends: `{dead.He} ate it, on one side. You talked about the shop. When you got up to go {dead.he} said, "It was dark, wasn't it?" and you said that it was.` },
      none: { say: `Put the shutter up.`, does: [new Leans('street', 3), new Name('honour', -3)], ends: `It wouldn't go in the groove. It took you four tries, and it's never taken more than one.` },
    },
  },
  bank: {
    cast: { man: local({ roles: ['clerk', 'shopkeeper', 'official'], ...adult(35, 66) }) }, years: [1930, 1933], every: 200, weight: 6, stamp: 'NINE IN THE MORNING', art: 'papers',
    title: 'There\'s a queue outside the bank', words: `It goes round the corner. Nobody in it is talking. {man.name} works there, and came in for something at half past eight, and forgot to buy it. {man.He} said that it was perfectly all right, twice, to the wall.\n\nThere's enough of yours in there to hurt.`,
    answers: {
      queue: { say: `Get in the queue.`, hint: `You'd have it by noon, if it lasts until noon. So would everybody who saw you standing there.`, goes: [{ odds: 0.55, does: [new Leans('trade', -5), new Jots('You got your money out of the bank.')], ends: `You got it, in small notes, and walked home with it in a cake tin. They shut the doors at twenty past two. {man} was the last one out.` }, { does: [new Money(-120, 'the bank that shut'), new Leans('trade', -5)], ends: `You were eleven people from the door when it closed. Somebody in front of you sat down on the kerb and took off a shoe, and looked into it.` }] },
      stay: { say: `Take what's in the till, and put it in, in front of everybody.`, hint: `If they see you do it, some of them might go home. It goes by what people say about you.`, goes: [{ odds: byName(0.05), does: [new Shop(16), new Leans('trade', 18), new Credit(35), new Leans('city', 8), Did('Put money into a bank while everybody else was taking it out.')], ends: `You walked past the whole queue with the drawer under your arm, and said good morning to the ones that you knew. You asked for a receipt. It took about a minute before the first one went home. The bank is still there, and your picture is in the back office, next to the clock.` }, { does: [new Money(-170, 'the bank that shut'), new Shop(8), new Credit(8), Did('Put money into a bank while everybody else was taking it out.')], ends: `Somebody laughed. It shut at two. But they'd all seen you do it, and there isn't a person on the street who won't cross the road to shake your hand, which is cheaper than paying you.` }] },
      keep: { say: `Leave it where it is, and open the shop.`, goes: [{ odds: 0.5, does: [new Credit(5)], ends: `It held. Nobody knows why that one did, and the one by the park didn't.` }, { does: [new Money(-120, 'the bank that shut')], ends: `It shut at twenty past two. You got a letter about it in the autumn, with a very good crest on it.` }] },
    },
  },
  ration: {
    cast: { man: crook(), more: sum(55) }, years: [1942, 1946], every: 14, weight: 3, when: food, stamp: 'THE BACK DOOR', art: 'car', title: 'There isn\'t any, and he has some', words: `There's a book of stamps for everything now, and nothing to put the stamps on. {man.name} has a cold store by the river with no name on it. {man.He} could let you have what nobody else has got, every week, as long as you don't ask for a stamp.\n\nThere's a queue outside already. It thinks that you've had a delivery.`,
    answers: {
      buy: { say: `"How much of it?"`, hint: `{more} a month, while it lasts. There are people whose sons are over there.`, does: [Crosses('Sold things in the war without the stamps.', 'man'), new Money(110, 'things without a stamp'), new Leans('street', 9), new Shop(-3, 1.08)], ends: `You sold it out of the back, to people who didn't look at you. A woman with a telegram in her bag came to the front, with her book, and you told her that there wasn't any.` },
      no: { say: `"Everybody gets the same here."`, does: [new Shop(8), new Leans('city', 5), new Leans('street', -5), Did('Gave everybody the same, right through the war.')], ends: `You cut it into very small pieces, and weighed them where people could see. Nobody complained. Somebody said that it was like church.` },
    },
  },
  road: {
    cast: { man: local({ roles: ['politician', 'official', 'clerk', 'wardheeler'], ...adult(30, 66) }), offer: sum(520) }, years: [1950, 1968], every: 230, weight: 2.4, stamp: 'A MAN WITH A MAP', art: 'papers', title: 'There\'s a line through your shop', words: `It's in red pencil. It's going to be a road, on legs, with six lanes. {man.name} unrolled the map on your counter and put a tin on each corner. The line comes down from the hill, and misses the club, and the bank, and the houses with the lawns. Then it goes through your street like a ruler.\n\nThey'd give you {offer} for it.`,
    answers: {
      take: { say: `Take the {offer}, and start again somewhere else.`, hint: `Half of the people who buy from you would be scattered all over the city.`, does: [new Money(520, 'the road'), (s) => { const x = first(s.w); if (x) { x.custom *= 0.45; x.regulars = x.regulars.slice(0, 1); x.owned = false; } }, new Leans('trade', -8)], ends: `You took the sign down yourself. It's a nice new street, with trees in wire cages. You can hear the road from here. Everybody can.` },
      fight: { say: `Get the whole street to the hearing.`, hint: `It goes by your name, and by the people who trade next to you.`, goes: [{ odds: (s) => byName(-0.2)(s) + (honestOf(s.w)?.sides.trade ?? 30) / 300, does: [new Shop(18, 1.08), new Leans('trade', 22), new Leans('city', -10), new Name('honour', 6), Did('Moved a road.')], ends: `Four hundred people came, and brought their lunch. {man} had put out thirty chairs. It goes round now. There's a bend in it that the drivers all swear at, and they call it by your name.` }, { does: [new Money(420, 'the road'), new Shop(7), new Leans('trade', 10), (s) => { const x = first(s.w); if (x) { x.custom *= 0.5; x.owned = false; } }, Did('Stood up at the hearing about the road.')], ends: `They listened for nine hours, and thanked everybody. The first house came down on the Monday. You all watched it from your doorways, with your arms folded, like people at a christening.` }] },
      who: { say: `Ask who drew it.`, hint: `Somebody chose where it went. It goes by your cunning.`, goes: [{ odds: by('cunning', 0.2), does: [new Money(900, 'the road, at the proper price'), new Leans('city', -12), new Shop(8), Did('Found out who had drawn the road.')], ends: `A cousin of somebody's had bought nine corners along it, the winter before. You mentioned one of them, by its number. {man} took the tins off the map, one at a time, and asked you what you thought was fair.` }, { does: [new Leans('city', -8)], ends: `"An engineer," {man.he} said. It was the only time that {man.he} hadn't looked at you.` }] },
    },
  },
  fires: {
    cast: { man: local({ ...adult(30, 66) }), sumof: sum(700) }, years: [1967, 1982], every: 120, weight: 1.6, stamp: 'THE BLOCK', art: 'street', title: 'It\'s the fourth this month', words: `The buildings on your block have been burning down. They always burn at night, and there's never anybody in them, and the owner always turns out to have been well insured on the Tuesday. {man.name} came in, bought gum, and asked what you were insured for. {man.He} knows somebody who could get you {sumof} for a place that isn't worth half of that.`,
    answers: {
      yes: { say: `"What night?"`, hint: `You'd have the money, and no shop, and {man.him}.`, does: [Crosses('Let the shop burn, for the insurance.', 'man'), new Money(700, 'the insurance'), new Shuts(150), new Shop(-14), (s) => { const x = first(s.w); if (x) x.custom *= 0.4; }], ends: `You took the photographs home first, a few at a time, so that nobody would notice the wall.` },
      no: { say: `Sit up on the roof, with a hose and whoever will come.`, hint: `The whole block might come.`, does: [new Leans('trade', 14), new Leans('street', -8), new Shop(12), new Leans('city', 5), Did('Sat on a roof with a hose for a summer.')], ends: `By August there were eleven of you, and somebody had brought a radio. Your block is the only one on the avenue with a complete set of windows.` },
      tell: { say: `Write down which ones, and who owns them, and send it to the Clarion.`, hint: `It goes by your acumen.`, goes: [{ odds: by('acumen', 0.28), does: [new Leans('city', 16), new Leans('street', -16), new Shop(10), Did('Worked out who was burning the block.')], ends: `It was one lawyer and nine names. You found it from the dates. There was a photograph of him on page one, getting into a car, with a newspaper over his face, and it was the same newspaper.` }, { does: [new Leans('street', -8)], ends: `They printed it with one of the names wrong, and had to say sorry to a dentist.` }] },
    },
  },
  suits: {
    cast: { offer: sum(4200) }, years: [1966, 2019], every: 130, weight: 1.1, stamp: 'A VERY GOOD SUIT', art: 'papers', when: (w) => (first(w)?.name_ ?? 0) > 58, title: 'They\'d like to buy your name', words: `There were three of them, and they all had the same pen. They don't want the shop. They've got four hundred shops. They'd like to put your name on them, and your grandmother's face on the bags, and they'd pay {offer} for it. You wouldn't have to do anything. They'd rather that you didn't.`,
    answers: {
      sell: { say: `Take the {offer}.`, hint: `You couldn't call the shop by your own name any more.`, does: [new Money(4200, 'your name'), new Shop(-26), Did('Sold the family\'s name.'), (s) => { const x = first(s.w); if (x) x.name = 'The Shop on the Corner'; }], ends: `It's a very good likeness of her. She's smiling. Nobody in the family can remember her doing that.` },
      no: { say: `"She'd come back and kill me."`, does: [new Shop(9), new Name('honour', 3), Did('Wouldn\'t sell the family\'s name.')], ends: `They left you a pen. It's a very good pen.` },
      some: { say: `"One shop. I choose the people, and it's as good as this one."`, hint: `They won't like it. It goes by your presence.`, goes: [{ odds: by('presence', 0.2), does: [new Money(1300, 'a licence'), new Shop(7), new Credit(20)], ends: `It took nine months and eleven drafts. There's a line in it about butter. Their lawyer tried four times to take it out.` }, { does: [new Shop(3)], ends: `They looked at each other, and one of them put his pen away.` }] },
    },
  },
  hook: {
    cast: { who: new PersonPart({ age: [18, 90], also: (p, { w }) => hooks(w).some((h) => h.knows === p.id) }), price: sum(70) }, stamp: 'SOMETHING YOU DID', art: 'envelope', every: 30, weight: 2, when: (w) => hooks(w).some((h) => w.day - h.d > 500), title: '{who} remembers it very well',
    words: `{who.name} has fallen on hard times, or says so. It isn't a threat. {who.He} only wanted to talk about old days, and one of them in particular. It's on the page about your hands. "{thing}" {who.He} had the day of the week.\n\nIt'd cost you {price} for {who.him} to stop reminiscing.`,
    answers: {
      pay: { say: `Give {who.him} the {price}.`, cost: 'price', hint: `{who.He}'ll be back when it's gone.`, does: [new Jots('You paid somebody to forget something.')], ends: `{who.He} was very grateful. {who.He} said that {who.he} had a terrible memory, really, for a month or two at a time.` },
      own: { say: `Say it yourself, first, to whoever needs to hear it.`, hint: `It'll cost you with everybody. After that nobody can sell it.`, does: [(s) => { for (const h of hooks(s.w)) if (h.knows === s.p('who')?.id) h.out = true; }, new Shop(-10), new Leans('city', -8), new Name('honour', 9), new Money(-60, 'a fine'), Did('Owned up to something, before somebody else could.')], ends: `You said it to a clerk, who had to go and find out which form it was. It was in the paper, quite small. Some people didn't come in for a while. {who.name} came in, and looked at you as if you'd broken something of {who.theirs}.` },
      no: { say: `"Tell whoever you like."`, hint: `{who.He} might.`, goes: [{ odds: 0.5, ends: `{who.He} thought about it, and asked if you could spare a coffee instead.` }, { does: [(s) => { for (const h of hooks(s.w)) if (h.knows === s.p('who')?.id) h.out = true; }, new Shop(-16), new Leans('city', -16), new Credit(-15), new Money(-140, 'a fine')], ends: `{who.He} did. There were two men with a warrant and a great interest in the back of your ledger. It's settled now. It took a year.` }] },
    },
  },
};
/** He goes off with the man who asked him. */
function joins(s: Stage) { const p = s.p('kid'), m = s.p('man'); if (!p || !m || m.outfitId === null) return; p.outfitId = m.outfitId; p.rank = 'associate'; p.capo = m.rank === 'capo' ? m.id : m.capo; p.joined = s.w.day; side(s.w, 'street', 6); side(s.w, 'city', -4); }
