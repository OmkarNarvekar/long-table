// The ones who owe, and what they bring instead of the money.
import { Close, RING } from '../../directors/close';
import { NotePart, SumPart } from '../../directors/parts';
import { myLists, now, onLists, payer } from '../../lists';
import { FOR } from '../../lists/loans';
import { Gone, Named } from '../kin/kit';
import { EVENT, Kindness, Offer, Plea } from '../formula';
import { Bond, Dread, Esteem, Gain, Heat, HoodHeat, Marker, Name, Owes, Slight, Wound } from '../results';
import { askedFor, brought, scenes } from '../scene';
import { CaughtUp, ForWhat, Hushed, Lent, LetOff, Off, Owed, PassesTo, Pays, StillOwed, Talked, Warms } from './kit';
import type { Stage } from '../stage';

const scene = scenes({ stamp: 'THE BOOK', art: 'ledger', needs: ['people who owe him'] });

const piano = scene('debt_piano', {
  mood: 'light', size: 0.3, every: 72, weight: 2.7, formula: new Offer('who', 5),
  cast: { who: new Pays('loans', (x) => (x.owed ?? 0) > 35), sum: new StillOwed(), what: new ForWhat() },
  title: 'It has all its keys',
  words: `{who.name} owes you {sum}, for {what}, and hasn't got it, and has got a piano. It's outside. It came down two flights on a mattress, with a cousin underneath it, and it has been standing on the pavement since eight o'clock this morning with a crowd round it. A man you've never seen before is playing "O Holy Night". {who} says that it's worth twice what's owed. {who.He} says that it has all its keys, and that one of them does nothing, but it's one of the high ones.`,
  answers: {
    take: {
      is: 'take', say: `"All right. We're square."`, hint: `The debt is finished. You have a piano.`,
      does: [new Warms(10), new Off()],
      ends: `It took six men and a door to get it up your stairs. There's a groove in the wall now, all the way up, at the height of a hip. Nobody in your house plays. The key that does nothing is one of the ones in the middle.`,
    },
    home: {
      is: 'refuse', say: `"Take it back upstairs. And have a month."`, hint: `Free. They'll have two months to find it.`,
      does: [new LetOff(), new Owes('who', 'favour', 7)],
      ends: `It went back up in the rain. The cousin has hurt his back, and says that it was nicer going down. {who} plays it with the window open now when you go by, and it's always the same carol.`,
    },
    sell: {
      is: 'insult', say: `Sell it from the pavement, to whoever wants it.`, hint: `You get back some of it, in front of the whole street.`,
      does: [new Gain('sum', 2), new Owed(0.5), new Warms(-20, 8), new Talked(-3, 3)],
      ends: `A man who keeps a dance hall had it for next to nothing. The one who had been playing stopped, and shut the lid, and wiped it with his sleeve. {who} walked behind it as far as the corner.`,
    },
  },
  auto: 'home',
});

const ring = scene('debt_ring', {
  mood: 'tense', size: 0.35, every: 60, weight: 2.7, formula: new Plea('who', undefined, 8),
  cast: { who: new Pays('loans', (x) => x.late >= 1 || (x.owed ?? 0) > 70), mate: new Close([RING.mate], { to: 'who', life: false, never: [] }), sum: new StillOwed(), some: new StillOwed('who', 0.4) },
  title: 'It came off with soap',
  words: `{who.name} owes you {sum}, and has put a ring on the table instead. It's {mate.name}'s. It's a thin one, and it has worn flat on one side, and there's a bit of soap in it still. {mate} doesn't know. {mate} thinks that it went down the sink, and has had the pipe off twice, and is having it off again tonight. {who} wants to know what you'd give {who.him} for it, and would like you to say so quickly.`,
  answers: {
    back: {
      is: 'help', say: `"Put it back in the pipe."`, hint: `Free, and nothing from {who} for two months.`,
      does: [new LetOff(), new Bond('who', 'was_there', 8), new Warms(12)],
      ends: `{mate} found it on the third time, with a wrench, at ten at night, and shouted so loudly that the people downstairs came up. There was wine. {who} drank to the pipe. {mate} has told everybody that {mate.he} knew all along that it was in there.`,
    },
    take: {
      is: 'refuse', say: `Weigh it in your hand, and put it in your pocket.`, hint: `Worth about {some}, and it comes off what's owed.`,
      does: [new Gain('some'), new Owed(0.6), new Warms(-16, 6), new CaughtUp()],
      ends: `{who} watched it go into the pocket. A man on the avenue gave you {some}, and dropped it in a drawer with about two hundred others. {mate} still has the pipe off, and has started on the one in the bath.`,
    },
    tell: {
      is: 'refuse', say: `Take it round to {mate} yourself.`, hint: `Free. {who} will have some explaining to do.`,
      does: [new Warms(-12, 4), new Esteem('mate', 'stood_up', 8), new CaughtUp()],
      ends: `{mate} opened the door with a wrench in one hand. You held the ring out, and {mate.he} looked at it, and then went past you to the top of the stairs and called {who.his} name down them, all of it, with the saints. {who} was at your door at eight the next morning, to say that it wouldn't happen again. {mate} had brought {who.him}.`,
    },
  },
  auto: 'back',
});

const tip = scene('debt_tip', {
  mood: 'plain', size: 0.35, every: 48, weight: 2.5, formula: new Offer('who', 5),
  cast: { who: new Pays('loans'), sum: new StillOwed(), haul: askedFor(210) },
  title: '{who} knows something',
  words: `{who.name} hasn't got it this week, and has got something better. {who.He} looks behind {who.him} before {who.he} says it, and there's only a wall there. {who.His} brother-in-law sweeps up at a warehouse. On Thursday there'll be forty cases of tinned salmon on the pavement by the side door, for an hour, because of a man who can't count. {who} thinks that somebody could make {haul} on it. {who.He} thinks that this should be worth the {sum}.`,
  answers: {
    go: {
      is: 'take', say: `"All right. If it's there, you owe me nothing."`, hint: `It goes by your cunning. If the salmon is there, so is the money.`,
      goes: [
        { odds: (s) => 0.4 + s.you.skills.cunning * 0.025, does: [new Gain('haul'), new Off()], ends: `It was there. It was exactly where {who.he} had said, and the man who couldn't count had left them a trolley. You cleared {haul}. {who} doesn't owe you anything, and has given your name to {who.his} brother-in-law, who has a lot of ideas.` },
        { does: [new Heat(5), new Slight('who', 'came_up_short', 3), new Warms(-4, 6)], ends: `There were forty cases on the pavement, and there was a policeman sitting on one of them, eating a peach. You asked for the way to the station. {who} has sworn on four different people that it had never happened before.` },
      ],
    },
    cash: {
      is: 'refuse', say: `"I can't eat a story. Friday."`, hint: `Free.`, does: [new Warms(-5, 5)],
      ends: `{who} went away and told somebody else. Tinned salmon was very cheap in the neighbourhood that month, and everybody had it, and everybody asked you if you'd tried it.`,
    },
    small: {
      is: 'take', say: `"I'll knock a bit off for it, whether it's there or not."`, hint: `You let somebody else go and look, and a fifth comes off what's owed.`,
      does: [new Owed(0.8), new Warms(9)],
      ends: `You sold the story to two brothers with a van, for a case of it. {who} was so pleased at having sold something that {who.he} has been back twice since, once about shoes, and once about a man who sleeps with his window open.`,
    },
  },
  auto: 'small',
});

const pennies = scene('debt_pennies', {
  mood: 'warm', size: 0.35, every: 72, weight: 2.4, formula: new Kindness('who', 8),
  cast: { who: new Pays('loans', undefined, { age: [24, 90] }), kid: new Close([RING.children, RING.grandchildren, RING.nephews, RING.siblings], { to: 'who', age: [6, 13], life: false, never: [] }), sum: new StillOwed(), what: new ForWhat() },
  title: '{kid} has brought it in a sock',
  words: `{kid.name} is {kid.age}, and is {who.name}'s {kid.kin}. {kid.He} has come by {kid.self}, with a sock, and {kid.he} would like to pay what {who} owes, please. {kid.He} heard {who} through the wall, talking about {what} and about you. There are four hundred and eleven pennies in the sock. {kid.He} has counted them on the way here, {kid.he} says, and a lady helped. {kid.He} wants to know how many more there are after this one.`,
  answers: {
    done: {
      is: 'give', say: `Count them all, slowly. "That's it exactly."`, hint: `You lose the {sum}. {who} will never forget it.`,
      does: [new Off(), new Bond('kid', 'was_there', 10), new Name('honour', 3)],
      ends: `It took twenty minutes, and you lost your place once, on purpose. You gave {kid.him} a receipt. {who} came that night with {who.his} hat in {who.his} hands, and the receipt in the hat, and couldn't get started. The sock is still in your drawer.`,
    },
    keep: {
      is: 'give', say: `"You hold on to those. Tell {who} to take the summer off."`, hint: `Nothing for two months. The debt is still there.`,
      does: [new LetOff(), new Bond('kid', 'listened', 5)],
      ends: `{kid} was very disappointed, and carried the sock home again, and told everybody in the house what you'd said. {who} hadn't known that {kid.he} had gone out. There was a certain amount of shouting, and then somebody made pancakes.`,
    },
    take: {
      is: 'hurt', say: `Take the sock.`, hint: `Four dollars and eleven cents. {who} will be afraid to be late again.`,
      does: [(s) => { s.you.wealth += 4; }, new CaughtUp(), new Warms(-20, 26), new Talked(-5, 6), new Name('menace', 2)],
      ends: `You said that it was a start. {kid} asked if {kid.he} could have the sock back, because it was one of two. {who} has paid on the day ever since, and gets somebody else to bring it.`,
    },
  },
  auto: 'keep',
});

const mat = scene('debt_mat', {
  mood: 'plain', size: 0.4, every: 42, weight: 3.4, formula: EVENT,
  cast: { who: new Pays('loans', (x) => x.late >= 2), kin: new Close([RING.siblings, RING.children, RING.parents, RING.uncles, RING.cousins], { to: 'who', age: [21, 80], life: false, never: [], also: (p, { w }) => !onLists(w).has(p.id) }), sum: new StillOwed() },
  title: 'The key was under the mat',
  words: `Nobody has seen {who.name} since Sunday. The key was under the mat, and the mat was clean. In the kitchen there's a cup, and a chair, and a calendar with a train on it. The bed has gone. How does somebody get a bed down four flights without anybody hearing? The whole landing has been asked, and the whole landing is a very heavy sleeper. {kin.name} still lives across the street, and is {who.his} {kin.kin}, and has drawn {kin.his} curtains. {who} owes you {sum}.`,
  answers: {
    kin: {
      say: `Knock on {kin}'s door.`, hint: `Somebody is going to owe you this. It may as well be family.`,
      does: [new PassesTo('kin'), new Slight('kin', 'ruled_against', 7), new Warms(-10, 14, 'kin')],
      ends: `{kin} said that it was nothing to do with {kin.him}, and then what was owed, to the dollar, before you'd mentioned it. {kin.He} pays on Fridays now. {kin.He} has written to {who}, care of a post office, and what {kin.he} wrote went through to the other side of the paper.`,
    },
    station: {
      say: `See who's at the station.`, hint: `It goes by your cunning. {who} can't have got far with a bed.`,
      goes: [
        { odds: (s) => 0.25 + s.you.skills.cunning * 0.03, does: [new CaughtUp(), new Warms(-6, 24), new Dread('who', 'threatened', 6)], ends: `{who.He} was on platform two, sitting on it. {who.He} had paid extra for it, and they wouldn't put it on the train. You had a cup of tea together. Four porters carried the bed home, up all four flights, and this time everybody on the landing opened their doors to look.` },
        { does: [new Talked(0, -7), new Off()], ends: `There was a porter who remembered the bed. He'd helped with it. It had gone west, he said, with somebody very cheerful asleep on top of it.` },
      ],
    },
    go: {
      say: `Put the key back under the mat.`, hint: `You lose the {sum}, and the others will hear that it can be done.`,
      does: [new Talked(3, -9), new Off(), new Bond('kin', 'listened', 5)],
      ends: `{kin}'s curtains opened at about six. A card came at the new year, with no name on it, and a picture of a very large lake. Somebody had put an arrow on the lake, and written "me".`,
    },
  },
  auto: 'go',
});

const last = scene('debt_last', {
  mood: 'warm', size: 0.3, every: 48, weight: 3.4, formula: new Kindness('who', 5),
  cast: { who: new Pays('loans', (x, l) => (x.owed ?? 99) < 32 && x.late === 0 && l.w.day - x.since > 200), sum: new StillOwed(), what: new ForWhat(), more: new StillOwed('who', 3) },
  title: 'The last of it',
  words: `{who.name} has brought you the last of it. It's {sum}, and it's in one piece, in an envelope that has been ironed. It was for {what}. {who.He} wants you to get the book out and cross the name off while {who.he} watches, and then {who.he} wants to see the page. {who.He} has dressed for it. There's a flower.`,
  answers: {
    cross: {
      is: 'give', say: `Get the book out. Use the red pencil.`, hint: `You take the {sum}, and {who} is clear of you.`,
      does: [new Gain('sum'), new Off(), new Esteem('who', 'did_business', 8)],
      ends: `{who} asked if {who.he} could do it. You gave {who.him} the pencil, and {who.he} went through the name four times, and tore the paper. Afterwards {who.he} shook your hand and couldn't think of anything to say, and gave you the flower.`,
    },
    free: {
      is: 'give', say: `"Keep it. Buy somebody dinner."`, hint: `You lose the {sum}. You can call on {who} one day.`,
      does: [new Off(), new Marker('who', 'small', 'let off the last of what was owed'), new Name('honour', 1)],
      ends: `{who} had been saving up what {who.he} was going to say when {who.he} paid you, and now {who.he} couldn't use it. It was going to be quite rude. {who.He} went and had the veal.`,
    },
    more: {
      is: 'pass', say: `"You're good for it. Do you want some more?"`, cost: 'more', hint: `{more} out, and the name stays in the book.`,
      does: [new Owed(4), new Lent(), new Warms(-12)],
      ends: `You could see {who.him} get as far as no. Then {who.he} thought about the roof, and about a coat {who.he} had seen. The flower was on the floor when {who.he} had gone.`,
    },
  },
  auto: 'cross',
});

const notebook = scene('list_notebook', {
  needs: undefined, stamp: 'A WORD', art: 'badge',
  mood: 'dark', size: 0.6, every: 30, weight: 5.1, formula: EVENT, waits: 30,
  cast: { who: new Pays(undefined, (x) => x.talks !== undefined), cost: askedFor(120) },
  title: '{who} has a new friend',
  words: `{who.name} pays you every month, and has started having coffee. It's always the same table, at the back, and it's always with the same man. He has very clean shoes, and he pays for both of them, and he asks for the receipt. Three people have told you about it. One of them says that {who.he} does the talking and he does the writing, and that they've got as far as a second notebook.`,
  answers: {
    kind: {
      say: `Get to the table first, and sit down at it.`, hint: `It goes by your presence, and by how {who} feels about you.`,
      goes: [
        { odds: (s) => 0.2 + s.you.skills.presence * 0.03 + (payer(s.w, s.x.who)?.x.like ?? 20) * 0.006, does: [new Hushed(), new Warms(16, 4), new Bond('who', 'listened', 6)], ends: `You ordered for both of you. It came out slowly: nobody had asked {who.him} how {who.he} was in two years, and the man with the shoes had, on the first day. So you asked. It took an hour and three quarters. The other one came in, and saw you, and went and stood at the counter with his notebook, and then he went home.` },
        { does: [new Heat(7), new Warms(-4)], ends: `{who} looked at you, and picked up {who.his} cup, and moved to the next table with it. The man with the shoes came in and sat down there, and wished you good morning by name. He spelled it out loud while he wrote it.` },
      ],
    },
    clear: {
      say: `Send {who.him} away for a month, somewhere with a beach.`, cost: 'cost', hint: `{cost}, and {who} never pays you again. There's nothing to say about somebody you ask for nothing.`,
      does: [new Hushed(), new Off(), new Owes('who', 'favour', 8), new Heat(-3)],
      ends: `There was a card for you, with a donkey on it. There was one for the man with the shoes as well. He showed it to people in his office, and they say that it was the same donkey.`,
    },
    frighten: {
      say: `Have two men sit at the next table.`, hint: `Free. It stops, and somebody at the station writes down that it stopped.`,
      does: [new Hushed(), new Warms(-20, 26), new Dread('who', 'threatened', 12), new Heat(3), new HoodHeat(3)],
      ends: `They didn't do anything. One of them had soup. {who} spilled {who.his} coffee, and mopped it up with the man's own notes, and said that {who.he} didn't remember any of it. {who.He} has gone back to drinking tea at home.`,
    },
  },
  auto: 'clear',
});

// ---- brought, when somebody who owes dies

const letter = brought({ stamp: 'THE BOOK', art: 'candle', formula: EVENT });
const widowed = letter('debt_widowed', {
  mood: 'dark', size: 0.5, waits: null,
  cast: { who: new Named(), dead: new Gone(), venue: new NotePart(() => ''), sum: new SumPart(({ w }) => now(w, 60)), owed: new NotePart(() => 60), why: new NotePart(() => 'rent') },
  title: '{who} has come straight from the church',
  words: [`{dead.name} has died, and owed you {sum}. {who.name} has known about it the whole time. {who.He} found the first of the envelopes behind the clock, and {who.he} never said a word, and {who.he} put the clock back exactly where it was every Friday for as long as it went on. Now {who.he} has come straight from the church, in somebody else's gloves, with {dead.his} watch in {who.his} hand. {who.He} says that {who.he} would like to hear the number from you, because {who.he} wants to see if it's the same as the one that {who.he} has.`, `{dead.name} has died, and owed you {sum}. {who.name} didn't know. {who.He} found it on the morning of the funeral, going through the pockets of the good coat, because it was the good coat that {dead.he} was going to wear. There was a list in there, with your name at the top and a line through every Friday. {who} has come straight from the church. {who.He} has {dead.his} watch in {who.his} hand, and {who.he} asks if there is somewhere that {who.he} should sign.`],
  answers: {
    tear: {
      say: `"There's nothing to sign. It was paid."`, hint: `You lose the {sum}. It's a lie, and {who} will know that it is.`,
      does: [new Bond('who', 'was_there', 14), new Name('honour', 3)],
      ends: `{who} looked at you, and at the watch, and put it back in {who.his} pocket. "{dead.He} never told me that," {who.he} said. "{dead.He} never told me a thing." {who.He} stayed for a coffee. {who.He} was wearing {dead.his} good coat. {dead} had gone in the other one.`,
    },
    slow: {
      say: `"There's no hurry. When you can."`, hint: `The debt is {who.theirs} now, on easy terms.`,
      does: [(s) => inherit(s), new Esteem('who', 'listened', 5)],
      ends: `{who} began on a new line, underneath the last one, in {who.his} own hand. {who.He} writes a good deal more neatly than {dead.he} did. {who.He} comes on Thursdays, so as not to do it on a Friday.`,
    },
    watch: {
      say: `Take the watch.`, hint: `Worth about half of it.`,
      does: [new Gain('sum', 2), new Wound('who', 'greedy', 12), new Name('menace', 2), new Name('honour', -4)],
      ends: `It was going when {who.he} gave it to you, and it stopped on the way home. The man on the avenue had it open for a minute, and said that there was nothing wrong with it.`,
    },
  },
  auto: 'slow',
});
/** It goes on at the same place, under another name. */
function inherit(s: Stage) {
  const l = myLists(s.w, 'loans').find((q) => q.v.id === Number(s.x.venue)), p = s.p('who'); if (!l || !p || p.outfitId !== null || l.of(p.id)) return;
  l.list.xs.push({ who: p.id, since: s.w.day, like: 52, fear: 28, ask: 0, late: 0, can: 1, owed: Number(s.x.owed) || 60, why: String(s.x.why) in FOR ? String(s.x.why) : 'funeral' });
}
export const LOAN_CARDS = [piano, ring, tip, pennies, mat, last, notebook, widowed];
