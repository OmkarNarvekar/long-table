// The ship that waited. It begins a year too early, with a boot that won't come off. The one who speaks for the player, or the best that he
// has, sent somebody out in a boat for him, and said that it was flat calm. Four small lies were told that night, and all of them are in the
// first chapter: the sender looked out of a window; the pilot said that he had a cold; the player heard a dustbin lid go down the street, and
// has a tooth. By the next summer there's a ship outside, and only the dead man's brother or sister can read that water in the dark. Somebody
// has to go into a kitchen and say what it was like. The story is about who does it. The night itself is a vigil (vigils/data/narrows.ts).
// At the end somebody else is on the player's stairs, getting a pair of boots on, and it's the player who's asked what it's like.
import { Block, Bond, Esteem, Gain, Health, Learns, Name, Owes, Pay, Slight, Standing, Wound, Written } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage } from '../../../cards/stage';
import { NotePart, PersonPart, SumPart } from '../../../directors/parts';
import { claimVenue } from '../../../street';
import { makeThing } from '../../../things';
import { era, free, me, mine } from '../../kit';
import { FAMILY, lostAtSea, NARROWS } from '../../vigils/data/narrows';
import { Opens } from '../../vigils/kit';
import { by, sum } from '../cast';
import { Marks, Story, Then } from '../kit';
import { Dies, Talk } from '../results';

const { brother: _dead, pilot: _pilot, keeper: _keeper, sender: _sender, came: _came, crew: _crew, ...night } = NARROWS.def.cast!;
/** A night in the summer, nine months on or more, when it's getting light by five. How long it has been is worked out from the day that he died (`ago`, `days`). */
const FROM = 130, TO = 222;
const bySummer = (s: Stage) => {
  const day = (s.w.day + 270) % 365.25, wait = day >= FROM && day <= TO ? s.rng.int(0, Math.min(40, TO - day)) : ((FROM - day + 365.25) % 365.25) + s.rng.int(0, 60), n = Math.round(270 + wait);
  new Then('ship', [n, n]).run(s);
};
/** In days. Nobody asks before the summer: a shorter wait is somebody who has only been put here to read it. */
const since = (w: { day: number; people: Record<number, { died?: number }> }, who: unknown) => { const n = w.day - (w.people[Number(who)]?.died ?? 0); return n < 60 || n > 2000 ? 366 : n; };
const MONTHS = ['a few weeks', 'a month', 'two months', 'three months', 'four months', 'five months', 'six months', 'seven months', 'eight months', 'nine months', 'ten months', 'eleven months', 'a year', 'thirteen months', 'fourteen months', 'fifteen months', 'sixteen months', 'seventeen months', 'a year and a half', 'nineteen months', 'twenty months'];
/** What forty cases are to him: a good week, by what he has, and never more than half of it. A bell is that and half as much again. */
const cases = (times: number) => new SumPart(({ w }) => { const has = me(w).wealth; return Math.max(5, Math.round(times * Math.min(has / 2, Math.max(era(w, 300), Math.min(era(w, 2400), has / 60))) / 5) * 5); });
/** Whoever used to send people out isn't there to be asked. */
const gone = (s: Stage) => !free(s.w, s.p('sender'));
/** A pier that nobody has, or one of his own people's: it's his to run from now on, and everybody can see it. */
const pier = (s: Stage) => {
  const o = mine(s.w), all = s.w.venues.filter((v) => v.kind === 'pier'), v = all.find((q) => q.owner === undefined || q.owner === null) ?? all.find((q) => q.owner === o?.id);
  if (v && o) { claimVenue(s.c, v, o); v.manager = s.you.id; }
};
const nightOut = (crew: 'both' | 'ashore') => [new Marks('crew', crew), new Opens(NARROWS), new Then('after', [3, 6])];

export const SHIP = new Story('v2_ship', {
  name: 'The ship that waited', about: 'The best load of the year is lying off in bad weather, and only one person can read that water in the dark.',
  years: [1922, 1932], rests: 60, first: 'boot', needs: ['in the life'],
  cast: {
    brother: new PersonPart({ sex: 'm', life: false, age: [18, 44], also: (p, { w }) => lostAtSea(p, w), better: (p, { w }) => (w.hoods[p.hood]?.docks ? 12 : 1) * (p.role === 'dockworker' ? 6 : 1) }),
    pilot: FAMILY.pilot, keeper: FAMILY.keeper, sender: FAMILY.sender, over: night.over,
  },
  later: {
    ...night, captain: NARROWS.def.later!.captain,
    flowers: sum(45), hire: sum(90), away: sum(120), boat: new SumPart(({ w }) => era(w, 260)), forty: cases(1), bell: cases(1.5),
    days: new NotePart(({ w }, so) => since(w, so.brother)), ago: new NotePart(({ w }, so) => MONTHS[Math.min(MONTHS.length - 1, Math.round(since(w, so.brother) / 30.44))]),
  },
  doors: {
    ship: (s) => (s.x.came === 'theirs' ? 'polite' : 'pier'),
    // it was asked in the boat, and answered, or it's still to come
    after: (s) => (s.x.told === 'sender' ? 'fishing' : s.x.told === 'me' ? 'two' : s.x.told === 'cold' || s.x.cold === 'said' ? 'cold' : s.x.told === 'lied' ? 'log' : 'asks'),
    end: (s) => (s.x.fate === 'aboard' && s.there('rival') && s.there('pilot') && s.there('keeper') ? 'coat' : 'last'),
  },
  chapters: {
    boot: {
      stamp: 'YOUR STAIRS', art: 'door', mood: 'plain', size: 0.4, title: 'It won\'t come off', with: ['sender'],
      opens: [new Dies('brother', 'drowned', undefined, { place: 'on the wreck side of the Narrows' })],
      words: `It blew all night. A dustbin lid went down the street at two and came back at four, and you know that because of your tooth. At seven {sender.name} is sitting on your stairs, trying to get a boot off, and there's sea in it.\n\n"We've lost the boat," {sender.he} tells the boot. "And your forty cases. {pilot.name} always takes it out for us, and {pilot.he} had a cold. So I got the brother out of bed. I told him that it was flat calm." It comes off, and {sender.he} empties it into your umbrella stand.\n\nThe brother was {brother.name}, and he was {brother.age}. They found him at five, drowned, on the wreck side, with his boots on. The funeral's on Saturday at ten, from his {keeper.father}'s, and at ten on Saturday you're having the tooth out. And there's somebody in the hall who was promised ten of those cases, and can't wait.`,
      answers: {
        go: { say: `Move the dentist. Go to the funeral.`, hint: `You'd have the tooth for another week. They mightn't want you there.`, does: [new Marks('came', 'ready'), new Name('honour', 3), new Then('table', [3, 4])], ends: `The dentist says that he can't answer for it. {sender.first} asks if you've got a dry pair of socks. {sender.He} goes home in them, and in one boot, and carries the other.` },
        send: { say: `Send {flowers} round, in an envelope.`, cost: 'flowers', booked: 'flowers', hint: `It's what people do. You'd put your name on it.`, does: [new Marks('came', 'paid'), new Marks('sent', 'yes'), bySummer], ends: `It goes round on the Friday. {keeper.name} says thank you to whoever brought it, and puts it behind the clock. It's a big envelope for a small clock, and you can see it from the door.` },
        him: { say: `Let {sender} go. It was {sender.his} boat.`, hint: `{sender.He} wouldn't tell them so. {sender.He}'d tell them something.`, does: [new Marks('came', 'paid'), new Slight('sender', 'v2_ship_sent', 4), bySummer], ends: `{sender.He} goes, and stands at the back, and is home by one. They'd asked {sender.him} how {sender.he} knew the boy. {sender.He} doesn't care for fish after that. {sender.He} says it's the bones.` },
        tooth: { say: `Keep the dentist. Find ten cases for the one in the hall.`, hint: `It has to come out some time, and it's only the one Saturday.`, does: [new Marks('came', 'theirs'), new Learns('you', 'nerve', 0.2), bySummer], ends: `The one in the hall gets ten cases of somebody else's, and says that they're better. The tooth has four roots, and the dentist keeps it, to show people. On the Monday there's still some sea in the umbrella stand, and it has begun to smell of low water.` },
      },
    },
    table: {
      stamp: 'A KITCHEN', art: 'table', mood: 'dark', size: 0.5, title: 'Nine dishes of potatoes', with: ['keeper', 'pilot'], broken: 'pier',
      words: `Every house in the street has sent potatoes. {keeper.name} has put you in his chair, because it was the only one empty. "He stood there at that door," {keeper.first} says, to the dish, "and he said that it was flat calm, and he said it in such a funny voice. He never talked like that. He'd say that there was a lop on, or it was greasy. Nobody who's been out in it says calm. They'd be asking for it."\n\n{pilot.first} is in the yard in the rain, with no hat on, and has been for two hours. "Look at {pilot.him}," says {keeper.first}. "Never had so much as a cold."`,
      answers: {
        find: { say: `"I'll find out who told him that."`, hint: `You know who told him that. They'd expect to hear from you.`, does: [new Marks('vow', 'yes'), new Esteem('keeper', 'v2_ship_vow', 12), new Name('honour', 2), bySummer], ends: `{keeper.first} gives you some more potatoes. When you go, {pilot.first} is at the gate, with the water running off {pilot.his} chin. "When you've found out," {pilot.he} says, "come to me with it. Don't take it in there."` },
        boat: { say: `Buy them another boat.`, cost: 'boat', booked: 'a boat, for somebody else', hint: `They'd have to find something to call it.`, does: [new Marks('vow', 'boat'), new Bond('pilot', 'v2_ship_boat', 16), new Esteem('keeper', 'v2_ship_boat', 12), bySummer], ends: `It's green. {pilot.first} paints a name on it by {pilot.self}, and it's the one that you'd think. A week later there's a cod on your step, as long as your arm, wrapped in the bill.` },
        mine: { say: `"They were my cases."`, hint: `Everybody at the table would stop eating.`, does: [new Marks('vow', 'mine'), new Esteem('pilot', 'v2_ship_mine', 14), new Name('honour', 5), bySummer], ends: `Everybody stops eating. {keeper.first} looks at you, and at what's in front of you. "You've not touched those," says {keeper.first}. So you eat them. They're cold, and there are a great many, and nobody else picks up a fork until you've finished.` },
        lid: { say: `Say that you heard the wind.`, hint: `You were awake. It doesn't help anybody to know it.`, does: [new Marks('vow', 'lid'), new Esteem('keeper', 'v2_ship_lid', 10), bySummer], ends: `You tell them about the dustbin lid: down the street at two, and back again at four. {keeper.first} puts the spoon down. "Two o'clock," {keeper.first} says. He'd gone out at one. Nobody had known what time it got up.` },
      },
    },
    pier: {
      stamp: 'THE PIER', art: 'piers', mood: 'tense', size: 0.7, title: 'It has to be tonight', with: ['pilot', 'sender'], broken: 'last', meets: ['hand', 'rival', 'them', 'lampman'],
      words: [
        ['came:ready', `It's {ago} since the funeral. There's a schooner lying outside the limit with the best load of the year in her, and a cracked pump. By tomorrow she'll be under the sea or on her way home. Two outfits have paid her captain for it, yours and {them}, so it'll be whoever gets there first. And there's one person in New Harrow who can read the Narrows in the dark.\n\n{pilot.first} is on the pier when you get there, with {pilot.his} boots on. You ask what {pilot.he} wants for it. "Not a cent," says {pilot.first}. "I'll tell you on the way home." {sender.name} has come down too, with an umbrella. "There's nobody about," {sender.he} tells you. "It's flat calm, all the way to the customs house."`],
        `It's {ago} since the funeral. There's a schooner lying outside the limit with the best load of the year in her, and a cracked pump. By tomorrow she'll be under the sea or on her way home. Two outfits have paid her captain for it, yours and {them}, so it'll be whoever gets there first. And there's one person in New Harrow who can read the Narrows in the dark.\n\n{pilot.first} meets you on the pier. [sent:yes? {pilot.He} puts your own envelope down on a bollard. It has never been opened, and there's a clean square on it, where the clock stood.|{pilot.He} looks behind you, to see who you've sent this time.] "{hire}," {pilot.he} says, "and don't talk to me." {sender.name} has come down too, with an umbrella. "Nobody about," {sender.he} says. "Flat calm, all the way to the customs house."`,
      ],
      answers: {
        both: { say: `Take {sender} along. You need the hands.`, if: 'came:ready', hint: `{sender.He} has never been in a boat. {sender.He}'s a talker, too.`, does: nightOut('both') },
        ashore: { say: `Leave {sender} with the trucks.`, if: 'came:ready', hint: `{sender.He}'d see you off, and {sender.he}'d be there when you got in.`, does: nightOut('ashore') },
        hires: { say: `Pay it, and take {sender} along.`, if: '!came:ready', cost: 'hire', booked: 'a pilot, for one night', hint: `You need the hands. {sender.He}'s a talker, and it's a small boat.`, does: nightOut('both') },
        hire: { say: `Pay it, and leave {sender} with the trucks.`, if: '!came:ready', cost: 'hire', booked: 'a pilot, for one night', hint: `{sender.He}'d see you off, and {sender.he}'d be there when you got in.`, does: nightOut('ashore') },
        leave: { say: `Let {them} have it.`, hint: `There'll be another ship. {pilot.first} would still have something to say to you.`, does: [new Talk(-2, 0), new Marks('told', 'no'), new Then('asks', [2, 3])], ends: `You can see her lamp from the end of the pier, a long way out, going up and down. At two in the morning there's another one, going out to it. {pilot.first} watches until it's light, with {pilot.his} boots on, and you go home.` },
      },
    },
    polite: {
      stamp: 'A DOORSTEP', art: 'door', mood: 'tense', size: 0.7, title: 'How\'s the tooth?', with: ['pilot', 'sender', 'keeper'], broken: 'last', meets: ['hand', 'rival', 'them', 'lampman'],
      words: `It's {ago} since the tooth. There's a schooner lying outside the limit with the best load of the year in her, and a cracked pump. By tomorrow she'll be under the sea or on her way home. Two outfits have paid her captain for it, yours and {them}. One person in New Harrow can read the Narrows in the dark, and that's {pilot.name}, and you've never been to that house before.\n\n{pilot.first} hears you out on the step, and doesn't interrupt. "It's kind of you to think of me," {pilot.he} says. "How's the tooth?" Then {pilot.he} shuts the door, very gently. An hour later {pilot.his} boat's tied up at the other pier.\n\n{hand.name} has got a lump of lead, and some string. "It's flat calm," says {sender.first}. "How hard can it be?"`,
      answers: {
        go: { say: `Go without a pilot.`, hint: `You'd have {hand}, a string, and {sender} with an umbrella.`, does: nightOut('both') },
        kitchen: { say: `Go back, and ask {keeper} if you can come in.`, hint: `You'd be very late, and the ship would be gone by morning.`, does: [new Marks('came', 'late'), new Marks('told', 'no'), new Esteem('keeper', 'v2_ship_late', 14), new Name('honour', 6), new Talk(-2, 0), new Then('asks', [1, 2])], ends: `{keeper.first} gives you a chair, and doesn't say whose it is. You've got your speech ready, and you're asked whether you've eaten. At six in the morning {pilot.first} comes in, wet to the neck, with {rival.name}'s money in {pilot.his} hand, and finds you doing the coal.` },
        leave: { say: `Let {them} have it.`, hint: `There'll be another ship. There's only the one Narrows.`, does: [new Talk(-2, 0), new Marks('told', 'no'), new Then('asks', [2, 4])], ends: `They're singing on the other pier by morning. You can hear it from your bed, and there's a very good bass.` },
      },
    },
    asks: {
      stamp: 'THE SEA WALL', art: 'piers', mood: 'plain', size: 0.6, title: 'One question', with: ['pilot', 'sender'], broken: 'last',
      words: [
        ['narrows:taken', `They've put you all in together to dry. {sender.first} has gone to sleep on the bench, with {sender.his} mouth open, and {pilot.first} has the other end of it. {pilot.He} has been looking at the wall for an hour, and it's the wall that {pilot.he} speaks to.\n\n"I went out with you for one thing. Somebody told {brother.first} that it was flat calm. It's {days} days, and I've asked everybody who was on that pier. They all say to ask you."`],
        `{pilot.first} is sitting on the sea wall at the bottom of your street with {pilot.his} boots beside {pilot.him}, and {pilot.he} has been there since the lamps went out. {pilot.He} moves the boots, so that you can sit down.\n\n"I've only got the one question," {pilot.he} says. "Somebody told {brother.first} that it was flat calm. It's {days} days, and I've asked everybody who was on that pier. They all say to ask you."`,
      ],
      answers: {
        name: { say: `"It was {sender.name}."`, hint: `[over:yes? {sender.He}'s the one who speaks for you.|You couldn't do without {sender.him}.] {pilot.first} would know where to find {sender.him}.`, does: [new Marks('told', 'sender'), new Esteem('pilot', 'v2_ship_told', 14), new Then('fishing', [4, 8])], ends: `"Oh," says {pilot.first}. "The one with the umbrella." {pilot.He} puts {pilot.his} boots on, and does up both of them, with a double knot. "Does {sender.he} like fishing?"` },
        me: { say: `"I sent him. They were my cases."`, hint: `Half of that's true. You'd be the one that {pilot.he} came for.`, does: [new Marks('told', 'me'), new Then('two', [4, 8])], ends: `"Say it, then," says {pilot.first}. "Say it the way that you said it to him." So you say it: flat calm. {pilot.He} listens with {pilot.his} head on one side. "Thursday," {pilot.he} says. "Five o'clock. I'll bring sandwiches."` },
        never: { say: `"I never found out."`, hint: `{pilot.He}'d go and look in other places.`, does: [new Marks('told', 'lied'), new Then('log', [20, 40])], ends: `"No," says {pilot.first}. "Well. There'll be a book somewhere." {pilot.He} goes off along the wall in {pilot.his} socks, with a boot in each hand, and stops once, and looks at the sea.` },
        cold: { say: `"What about your cold?"`, hint: `They asked {pilot.him} first, that night. {pilot.He}'d know that you knew.`, does: [new Marks('told', 'cold'), new Marks('cold', 'thrown'), new Wound('pilot', 'v2_narrows_cold', 12), new Then('cold', [6, 12])], ends: `It's a warm morning. {pilot.first} does up {pilot.his} coat, all the buttons, and gets one of them wrong. Then {pilot.he} takes {pilot.his} boots and goes down the steps on the wrong side of the wall, where there's only the beach.` },
      },
    },
    fishing: {
      stamp: 'YOUR STAIRS', art: 'door', mood: 'tense', size: 0.6, title: 'Sandwiches', with: ['sender', 'pilot'], broken: 'last',
      words: `{sender.name} is on your stairs, on the same step as the last time, with both boots on.\n\n"{pilot.first} has been to see me," {sender.he} says. "Very civil. {pilot.He} wanted to know if I liked fishing. Thursday, five in the morning. {pilot.He}'s bringing sandwiches." {sender.He} looks into the umbrella stand, and then at you. "I can't swim, you know. I went in after that boy up to here." It's the first that you've heard of it. "What did you tell {pilot.him}?"\n\nIt has been blowing since dinner. Down the street a dustbin lid has started.`,
      answers: {
        coat: { say: `"What you told him. Wear a thick coat."`, hint: `{sender.He}'d go, knowing. {sender.He} might not thank you for a while.`, does: [new Slight('sender', 'v2_ship_told_him', 8), new Marks('went', 'knowing'), new Then('fits', [2, 3])], ends: `{sender.He} sits there until the stairs get dark. "It looked all right from the window," {sender.he} says. Then {sender.he} goes home and asks for {sender.his} thick coat, and doesn't say what it's for.` },
        with: { say: `"I'll come too."`, hint: `There are only two sandwiches. You'd hear all of it.`, does: [new Marks('went', 'three'), new Bond('sender', 'v2_ship_three', 16), new Then('fits', [2, 3])], ends: `{pilot.first} looks at the two of you on the pier on Thursday, in the wind, and gives you a sandwich each, and has nothing {pilot.self}. Nobody talks until you're past the wreck. Then {pilot.he} turns the engine off. "What's it like?" {pilot.he} says. It isn't you that {pilot.he}'s asking.` },
        cold: { say: `"Tell {pilot.him} that you've got a cold."`, hint: `{pilot.He} knows what one of those is worth.`, does: [new Marks('went', 'dinner'), new Then('fits', [3, 4])], ends: `"There's a lot of it about," says {pilot.first}, when the message comes. {pilot.He}'ll bring something round for it, {pilot.he} says. On the Sunday, at one, just as they're sitting down, there's a knock at {sender.name}'s front door.` },
        blind: { say: `"Nothing. It'll do you good."`, hint: `{sender.He}'d find out what for, about a mile out.`, does: [new Slight('sender', 'v2_ship_blind', 14), new Marks('went', 'blind'), new Learns('you', 'cunning', 0.3), new Then('fits', [2, 3])], ends: `{sender.He}'s so relieved that {sender.he} takes the stairs two at a time, and comes back to ask you if there's a special sort of hat.` },
      },
    },
    fits: {
      stamp: 'AFTER DARK', art: 'door', mood: 'plain', size: 0.7, title: [['went:blind', `A special sort of hat`], ['went:three', `The two of you`], `They fit`], with: ['sender', 'keeper', 'pilot'], broken: 'last',
      words: [
        ['went:three', `You were there for all of it. {pilot.first} asked {sender.first} what it was like, and {sender.he} said that it was all right. {pilot.He} asked again. By the sixth time {sender.first} was shouting it, with both hands on the seat: that it was blowing, that it was getting up, that nobody ought to be out in it. "Thank you," said {pilot.first}, and started the engine.\n\nThen there was the kitchen, and {keeper.first} asked {sender.him} the same thing. "I told him that you could see the end of the pier," {sender.first} said. "You couldn't."\n\nNow {sender.he}'s on your stairs, in a blue jersey out of somebody's drawer. "I've to go on Sunday, and do the coal," {sender.he} says. "{keeper.He} says to bring you."`],
        ['went:blind', `{sender.first} doesn't sit down. {sender.He}'s in somebody else's clothes, a blue jersey with a darn at the elbow, and the special sort of hat is in the sea.\n\n"{pilot.He} turned the engine off, by the wreck," {sender.he} says. "{pilot.He} said, what's it like? I thought that {pilot.he} was making conversation. I said that it was bracing." It went on until about the ninth time. After that it was the kitchen, and {keeper.first}, and the same question. "I told {keeper.him}. I said that it was blowing, that night, and that I'd told him it wasn't."\n\n{sender.He} looks at you. "You knew what {pilot.he} wanted me for. You said that it'd do me good."`],
        ['went:dinner', `{pilot.first} had brought a lemon, for the cold. {pilot.He} sat down where they put {pilot.him}, and {pilot.he} had the soup, and said that it was very good soup. Then {pilot.he} asked {sender.first} across the table what the sea had been like that night. "I said, which night," {sender.first} tells you. "In my own house. {pilot.He} said, take your time. {pilot.He} had some more bread."\n\nIt took until the coffee. {sender.He} has come to you straight from the {keeper.last} kitchen, where {sender.he}'s had to say it all again to {keeper.first}, standing up. "I've to go on Sunday," {sender.he} says. "There's coal."`],
        `When {sender.first} comes back it's in somebody else's clothes. There's a blue jersey, with a darn at the elbow, and it fits.\n\n"{pilot.He} turned the engine off," {sender.he} says. "By the wreck. {pilot.He} said, what's it like? I said that it was all right. {pilot.He} had a sandwich. {pilot.He} said, what's it like?" It went on until about the ninth time. Then {pilot.first} took {sender.him} home, wet through, to that kitchen, and {keeper.first} asked {sender.him} the same thing. "I said that it was blowing. I said that you couldn't see the end of the pier, and I'd told him that you could."\n\n{sender.He} pulls the sleeves down. "I've to go on Sunday. There's coal."`,
      ],
      answers: {
        cake: { say: `"Take a cake."`, if: '!went:three', hint: `{sender.He}'d be going there for years. People would find out why.`, does: [new Bond('keeper', 'v2_ship_kitchen', 12, 'sender'), new Owes('sender', 'v2_ship_cake', 12), new Talk(-2, 2), new Marks('sundays', 'yes'), new Then('end', [40, 80])], ends: `{sender.He} takes one every week. It's the same one, with cherries. {keeper.first} can't stand cherries. By the end of the month everybody on the water knows where {sender.first} is on a Sunday, and what for, and some of them have stopped being afraid of {sender.him}.` },
        come: { say: `"I'll bring the cake."`, if: 'went:three', hint: `You'd be going there for years as well. People would find out why.`, does: [new Bond('keeper', 'v2_ship_come', 20), new Bond('pilot', 'v2_ship_come', 12), new Bond('sender', 'v2_ship_cake', 8), new Talk(-3, 3), new Marks('sundays', 'both'), new Then('end', [40, 80])], ends: `You do the bucket, and {sender.first} does the grate. {keeper.first} sits and watches the pair of you. {brother.first} always left a ring on the floor, {keeper.he} says, just there, where he put the bucket down. You've left one as well.` },
        own: { say: `"I knew. I let you go."`, if: 'went:blind', hint: `{sender.He} knows that. {sender.He} wants to see if you'll say it.`, does: [new Bond('sender', 'v2_ship_owned', 18), new Name('honour', 3), new Marks('sundays', 'yes'), new Then('end', [40, 80])], ends: `"You said that it'd do me good," says {sender.first}. "I said that it was flat calm. We'd neither of us been to look." {sender.He} sits down then, on {sender.his} own step. After a while {sender.he} wants to know what you'd take to a house like that, on a Sunday, and you say a cake.` },
        boats: { say: `"Who's going to see to the boats?"`, if: 'an outfit', hint: `{sender.He}'d give you the pier, if you asked {sender.him} now. {sender.He}'d remember when you asked.`, does: [new Marks('boats', 'you'), pier, new Standing(5), new Learns('you', 'acumen', 0.5), new Slight('sender', 'v2_ship_boats', 14), new Marks('sundays', 'yes'), new Then('end', [40, 80])], ends: `{sender.first} gets the key to the pier off {sender.his} own ring. It takes some time. "I asked them all today if they could swim," {sender.he} says. "There are nine of them, and two can." On the Monday the other seven don't come in. You've got a pier, and two people to send out from it, and {sender.first} takes the next street when {sender.he} sees you coming.` },
        nobody: { say: `"Nobody needs to hear about this."`, if: '!went:three', hint: `[over:yes? {sender.He} speaks for you. If they thought that {sender.he}'d gone soft, somebody else would.|There are people who'd be glad to hear that {sender.he} had gone soft.]`, does: [new Owes('sender', 'v2_ship_nobody', 22), new Slight('keeper', 'v2_ship_back', 6), new Learns('you', 'discretion', 0.5), new Marks('sundays', 'hushed'), new Then('end', [40, 80])], ends: `Nobody does. They only notice that {sender.he} can't be got hold of on a Sunday, and that {sender.he} looks at the sky before {sender.he} says good morning. {keeper.first} has noticed that {sender.he} comes in by the back.` },
      },
    },
    two: {
      stamp: 'PAST THE WRECK', art: 'piers', mood: 'dark', size: 0.7, title: 'Two sandwiches', with: ['pilot', 'sender', 'keeper'], broken: 'last',
      words: `It's twenty to six in the morning, and it's blowing, and you're a mile out in {pilot.first}'s boat with your collar up. Past the wreck {pilot.he} turns the engine off, and she comes round broadside, and lies there, and rolls. {pilot.He} gives you a sandwich. It's fish.\n\n"What's it like?" {pilot.he} says.\n\nYou'd told {pilot.him} that it was you. {pilot.He} has had time to think about that. {brother.first} did the voice for them at the door, that night, and he was very good at voices.`,
      answers: {
        lop: { say: `"There's a lop on it. It's getting up."`, hint: `It's what it's like.`, does: [new Bond('pilot', 'v2_ship_lop', 18), new Marks('stood', 'yes'), new Owes('sender', 'v2_ship_stood', 30), new Marks('sundays', 'yes'), new Then('end', [40, 80])], ends: `"Yes," says {pilot.first}. {pilot.He} finishes the crust. "You don't do it like he did it, though. You never said that in your life." {pilot.He} starts the engine. When you get to the {keeper.last} kitchen there's somebody on the step in front of you, with a hat in one hand and a cake in the other. {sender.first} had heard what you'd said.` },
        calm: { say: `"Flat calm."`, hint: `You'd have to say it well, with that going on behind you.`, goes: [
          { odds: by('cunning', 0.2, 0.7), does: [new Marks('stood', 'took'), new Wound('pilot', 'v2_ship_calm', 16), new Owes('sender', 'v2_ship_stood', 34), new Then('end', [40, 80])], ends: `You do it very well. It's {sender.first} to the life. {pilot.first} stops chewing. Then {pilot.he} takes you home to {keeper.first}, and you say it again there, in the doorway. Nobody shouts. You're asked whether you've had your breakfast.` },
          { does: [new Marks('stood', 'yes'), new Marks('told', 'sender'), new Marks('went', 'knowing'), new Then('fits', [2, 3])], ends: `"No," says {pilot.first}. "It goes up at the end." {pilot.He} says it for you, the way that {brother.first} did it at the door, and {sender.first} is sitting there in the boat with an umbrella. "It's {sender.him}, isn't it?" says {pilot.first}. The sandwich has gone in the sea.` },
        ] },
        wasnt: { say: `"It wasn't me."`, hint: `{pilot.He}'d ask who, then. You're a mile out.`, does: [new Marks('told', 'sender'), new Marks('went', 'knowing'), new Esteem('pilot', 'v2_ship_told', 8), new Then('fits', [2, 3])], ends: `"I know it wasn't," says {pilot.first}. "Eat your sandwich." {pilot.He} lets you lie there and roll until you've told {pilot.him} the rest of it. It's quicker than you'd have thought. It's one name.` },
      },
    },
    log: {
      stamp: 'YOUR STEP', art: 'paper', mood: 'tense', size: 0.7, title: 'They write it down', with: ['pilot', 'sender'], broken: 'last',
      words: `{pilot.first} has been to the harbourmaster's, and they let {pilot.him} copy it out. {pilot.He} reads it to you, holding it a long way off. Wind south-east. Heavy sea on the bar. All boats warned, at ten, and at midnight. "Anybody could have read it," {pilot.he} says. "It was on a board."\n\nThen {pilot.he} went to see the night watchman. Somebody had stood on the end of the pier that night, with an umbrella, waving, and afterwards had gone in after him, up to the chest, twice.\n\n"You said that you never found out," says {pilot.first}. "So I thought you'd want to know. I'm going to ask {sender.him} to go fishing."`,
      answers: {
        name: { say: `"I knew. I should have told you."`, hint: `{pilot.He} knows that. It'd be for you.`, does: [new Marks('told', 'sender'), new Marks('went', 'knowing'), new Esteem('pilot', 'v2_ship_told', 6), new Then('fits', [6, 10])], ends: `{pilot.first} gives you the paper. It's a copy, and {pilot.he} has another. "Was that so hard?" {pilot.he} says. It's a real question, and {pilot.he} waits to see if there's an answer. "You'll have {sender.him} back," {pilot.he} says, when there isn't. "You'll have {sender.him} back wet."` },
        away: { say: `Get {sender} out of the city, tonight.`, cost: 'away', booked: 'a long holiday, for somebody else', hint: `{sender.He}'d be gone until it was forgotten. {pilot.first} has a good memory.`, does: [new Owes('sender', 'v2_ship_away', 20), new Wound('pilot', 'v2_ship_hid', 16), (s) => { const p = s.p('sender'); if (p) p.away = { since: s.w.day, until: s.w.day + 240, why: 'his chest', where: 'a boarding house in the mountains' }; }, new Marks('hid', 'yes'), new Then('end', [40, 80])], ends: `It's a boarding house in the mountains, and there isn't any water nearer than the tap. {sender.He} writes to you every week, to ask what it's like. On the first of every month {pilot.first} walks past {sender.his} front door with two sandwiches, and looks up to see if there's a light.` },
        nice: { say: `"It should be nice weather for it."`, hint: `You'd be letting {pilot.him}. All three of you would know it. {sender.first} wouldn't know it for long.`, does: [new Dies('sender', 'drowned', undefined, { place: 'on the wreck side of the Narrows' }), new Name('honour', -10), new Learns('you', 'nerve', 0.6), new Marks('sank', 'yes'), new Then('end', [40, 80])], ends: `They find {sender.name} on the Friday, on the wreck side. It was blowing from the south-east that morning, and it had been on the board since ten. {sender.He} still had {sender.his} boots on. Somebody must have told {sender.him} that it was flat calm.` },
      },
    },
    cold: {
      stamp: 'A KITCHEN', art: 'table', mood: 'warm', size: 0.7, title: 'The first one ever', with: ['pilot', 'keeper', 'sender'], broken: 'last',
      words: `{keeper.name} has sent for you. {pilot.first}'s in bed, in the room over the kitchen, and you can hear it through the ceiling. It's a cold. They've had to borrow a mustard plaster, because in all these years there had never been one in the house.\n\n"{pilot.He}'s not making sense," says {keeper.first}, and gives you a hot brick to hold, in a piece of flannel. "{pilot.He} keeps on saying that {pilot.he} had a cold. I say, you've got one. {pilot.He} says no, then. The night that {brother.first} went. {pilot.He} had a cold then." {keeper.He} has stopped looking for the pins. "You'd know. They all worked for you. What does {pilot.he} mean?"`,
      answers: {
        truth: { say: `"They asked {pilot.him} first. {pilot.He} wasn't ill."`, hint: `{pilot.He} had looked at the water, and stayed at home, and never told {brother.first} why. {pilot.He} can't say it {pilot.self}.`, does: [new Bond('pilot', 'v2_ship_truth', 16), new Esteem('keeper', 'v2_ship_truth', 10), new Marks('hat', 'yes'), new Then('end', [40, 80])], ends: `{keeper.first} takes the brick out of your hands, and goes up with it, and the door shuts. You sit there and look at the clock. On the Monday {pilot.first} is back on the pier, in the sun, in a thick woollen hat. {pilot.He} isn't allowed out without it, {pilot.he} says, ever again, and {pilot.he} pulls it down over {pilot.his} ears.` },
        fever: { say: `"It's only the fever."`, hint: `{pilot.He} was asked first, that night, and wasn't ill. {pilot.He} would wake up and find that nobody knew. You'd know.`, does: [new Owes('pilot', 'v2_ship_fever', 18), new Learns('you', 'discretion', 0.4), new Marks('hat', 'no'), new Then('end', [40, 80])], ends: `"Yes," says {keeper.first}. "It would be." When {pilot.he}'s well {pilot.first} comes to see you, and stands about, and asks what {pilot.he} said while {pilot.he} was bad. Nothing, you say. {pilot.He} looks at you the way that people look at a bank.` },
        point: { say: `"Ask {sender.name} what it was like."`, hint: `It was {sender.him} who said it, and it would be {keeper} who asked.`, does: [new Marks('told', 'sender'), new Slight('sender', 'v2_ship_told_him', 10), new Marks('sundays', 'yes'), new Then('end', [40, 80])], ends: `{keeper.first} writes {sender.him} a note, in pencil, asking {sender.him} to Sunday dinner. It doesn't say what for. {sender.He} goes, in a clean collar, and {sender.he}'s there until dark, and the Sunday after that {sender.he} goes again. Nobody has sent a note. "There's coal," {sender.he} says.` },
      },
    },
    coat: {
      stamp: 'YOUR DOOR', art: 'door', mood: 'light', size: 0.6, title: 'Your coat\'s back', with: ['rival', 'pilot', 'keeper'], broken: 'last', meets: ['them'],
      words: `Your coat has come home. It has been cleaned, and somebody has sewn on the button that had been missing for years. {rival.name} is inside it. {rival.He} has come up the stairs in it so as not to crease it, {rival.he} says, and {rival.he} takes it off on the mat and hands it to you by the loop.\n\n"There was a boat," {rival.he} says. "The night that the {brother.last} boy was lost. It came in on our side, the right way up, with nobody in it and forty cases. We drank those. We painted the boat." There's money in the left-hand pocket, for the cases, and it's {forty}. The boat's tied up at the bottom of your street.`,
      answers: {
        theirs: { say: `Take it round to {pilot}.`, hint: `It has a new name on it. There's an old one, under the paint.`, does: [new Gain('forty'), new Bond('pilot', 'v2_ship_boatback', 22), new Bond('keeper', 'v2_ship_boatback', 12), new Marks('hull', 'theirs'), new Then('last', [30, 60])], ends: `{pilot.first} walks round it twice. Then {pilot.he} gets out a knife, and starts on the paint, just under the bow, and by dark you can read most of it. It's {keeper.first}'s name. [vow:boat? They tie it up beside the green one. |]"The right way up," says {pilot.first}. {pilot.He} says it again on the way in to the kitchen.` },
        tell: { say: `"Come and tell {keeper} how you found it."`, hint: `{rival.He}'d sooner give you the coat again. Nobody has ever told them anything.`, does: [new Gain('forty'), new Bond('keeper', 'v2_ship_upright', 22), new Slight('rival', 'v2_ship_marched', 4), new Marks('hull', 'theirs'), new Then('last', [30, 60])], ends: `{keeper.first} wants to know one thing, and it's whether the engine was going. It was, says {rival.first}. It was still going when it came up the beach. "Then he wasn't lost," says {keeper.first}. "He knew the way. He fell out, that's all." {rival.He} gets given the potatoes.` },
        keep: { say: `Keep it working. It's a good boat.`, if: 'an outfit', hint: `It'd earn its keep, five nights a week. {pilot.first} would see it go by.`, does: [new Gain('forty'), new Standing(5), new Talk(2, -2), new Slight('pilot', 'v2_ship_grey', 14), new Marks('hull', 'kept'), new Then('last', [30, 60])], ends: `It's grey now, and it goes very well. On the Tuesday {pilot.first} comes along to the end of the pier, and gets down on {pilot.his} knees, and puts a hand on the paint under the bow, where there used to be a name. {pilot.He} says good evening to the boat. {pilot.He} doesn't say it to you.` },
      },
    },
    last: {
      stamp: 'YOUR STAIRS', art: 'door', mood: 'tense', size: 0.9, title: 'What\'s it like?', with: ['hand'], meets: ['hand'],
      words: [
        [gone, `It has been blowing since dinner. A dustbin lid has gone down the street, and it hasn't come back yet. There are forty cases to be fetched tonight, and they're paid for, and {hand.name} is sitting on your stairs, getting a boot on. It's a new pair.\n\n{sender.first} used to see to the boats, and {sender.he} isn't here to be asked. {hand.first} stands up, and stamps, to find out how they feel.\n\n"What's it like out there?" {hand.he} says.`],
        ['boats:you', `It has been blowing since dinner. A dustbin lid has gone down the street, and it hasn't come back yet. There are forty cases to be fetched tonight, and they're paid for, and {hand.name} is sitting on your stairs, getting a boot on. It's a new pair.\n\nThey're your boats now, and there's nobody else to ask. {hand.first} stands up, and stamps, to find out how they feel.\n\n"What's it like out there?" {hand.he} says.`],
        ['sundays:yes,both', `It has been blowing since dinner. A dustbin lid has gone down the street, and it hasn't come back yet. There are forty cases to be fetched tonight, and they're paid for, and {hand.name} is sitting on your stairs, getting a boot on. It's a new pair.\n\n{sender.first} won't tell anybody what it's like any more. {sender.He}'s at the bottom, with {sender.his} umbrella shut, and {sender.he} has sent {hand.him} up to ask you. {hand.first} stands up, and stamps, to find out how they feel.\n\n"What's it like out there?" {hand.he} says.`],
        ['sundays:hushed', `It has been blowing since dinner. A dustbin lid has gone down the street, and it hasn't come back yet. There are forty cases to be fetched tonight, and they're paid for, and {hand.name} is sitting on your stairs, getting a boot on. It's a new pair.\n\n{sender.first} was asked, and went the colour of the wall, and sent {hand.him} to you. Nobody has been told why. {hand.first} stands up, and stamps, to find out how they feel.\n\n"What's it like out there?" {hand.he} says.`],
        `It has been blowing since dinner. A dustbin lid has gone down the street, and it hasn't come back yet. There are forty cases to be fetched tonight, and they're paid for, and {hand.name} is sitting on your stairs, getting a boot on. It's a new pair.\n\n{sender.first} has come up with {hand.him}, under an umbrella. {sender.He} looked out of the window at six, {sender.he} says, and it's flat calm. {hand.first} stands up, and stamps, to find out how they feel.\n\n"Is it?" {hand.he} says to you.`,
      ],
      answers: {
        told: { say: `"It's blowing. Take them off."`, cost: 'forty', booked: 'forty cases, left where they were', hint: `The cases are paid for. Somebody else would have them by the morning.`, does: [new Bond('hand', 'v2_ship_boots', 18), new Name('honour', 5), new Marks('ended', 'told')], ends: `It takes two of you. They've been on for ten minutes, and they're tight. You put them by the stove, and {hand.first} sits there in {hand.his} socks, and neither of you goes to bed. At two there's a dustbin lid, going down the street. At four it comes back.` },
        asked: { say: `"Ask {pilot}."`, if: [(s) => free(s.w, s.p('pilot')) && s.x.hull !== 'kept' && !['yes'].includes(String(s.x.sank)) && s.x.hid !== 'yes'], hint: `{pilot.He}'d go out and look. After that they'd be asking {pilot.him}, and not you.`, does: [new Esteem('pilot', 'v2_ship_asked', 14), new Standing(-4), new Marks('ended', 'asked')], goes: [
          { odds: 0.55, does: [new Gain('forty', 0.7)], ends: `{pilot.first} stands on your step for ten minutes, in the wet. "It'll go down at four," {pilot.he} says. "I'll take {hand.him} at four." By six the cases are on your stairs, and there's a cod on the top one. The night after that they don't come to you. They go round to the {keeper.last} kitchen, and wipe their feet, and ask what it's like.` },
          { does: [new Pay('forty')], ends: `{pilot.first} stands on your step for ten minutes, in the wet. "No," {pilot.he} says. "Not tonight." {pilot.He} says it to {hand.first}, and {hand.he} takes them off without looking at you. Somebody else has the cases by the morning. The night after that they don't come to you. They go round to the {keeper.last} kitchen, and wipe their feet, and ask what it's like.` },
        ] },
        went: { say: `Get your own boots.`, hint: `They're your cases. You'd see what it was like for yourself.`, goes: [
          { odds: by('nerve', 0.3, 0.75), does: [new Gain('forty', 0.6), new Health('you', -3), new Block(4, 2), new Name('menace', 1), new Bond('hand', 'v2_ship_went', 14), new Marks('ended', 'went')], ends: `There's a lop on it, and past the wreck it's worse than that. You're sick over both sides. At six you come in with thirty-one cases and somebody else's bucket, and {hand.first} is on the end of the pier with a blanket. {hand.He} isn't waving.` },
          { does: [new Pay('forty'), new Health('you', -6), new Bond('hand', 'v2_ship_went', 10), new Marks('ended', 'went')], ends: `You get as far as the bar, and have a good look at it, and come back. It takes you until seven. {hand.first} gets your boots off for you, on the stairs, and empties them into the umbrella stand.` },
        ] },
        calm: { say: `"Flat calm."`, hint: `{hand.He}'d believe you. The cases are paid for.`, goes: [
          { odds: 0.4, does: [new Gain('forty'), new Slight('hand', 'v2_ship_calmed', 14), new Slight('pilot', 'v2_ship_again', 14), new Name('honour', -6), new Marks('ended', 'calm')], ends: `{hand.He} believes you. At seven there are forty cases on your stairs, stacked very neatly, with a pair of new boots standing on the top one. {hand.first} has gone home in {hand.his} socks.` },
          { does: [new Dies('hand', 'drowned', undefined, { place: 'on the wreck side of the Narrows' }), new Slight('pilot', 'v2_ship_again', 20), new Name('honour', -14), new Marks('ended', 'drowned')], ends: `{hand.He} believes you. By four you're in the sea up to your chest, with a lantern, shouting. At seven you're sitting on somebody else's stairs, trying to get a boot off, and there's sea in it.` },
        ] },
        bell: { say: `Have a bell put on the wreck side.`, if: 'keeper', cost: 'bell', booked: 'a bell', hint: `It'd cost more than the cases. {hand.first} wouldn't go tonight, and after this nobody would have to ask you.`, does: [new Bond('pilot', 'v2_ship_bell', 24), new Bond('keeper', 'v2_ship_bell', 24), new Name('honour', 6), new Marks('ended', 'bell'), (s) => { makeThing(s.w, 'keepsake', 'the bell on the wreck side', { text: `It has ${s.p('brother')?.first ?? 'a'} ${s.p('brother')?.last ?? 'name'} cast in it.` }); }, new Written(`There's a bell on the wreck side of the Narrows now. The harbourmaster says that it was paid for in cash.`, 'pilot', { weight: 2, public: true })], ends: `{hand.first} takes them off again. It's a month before it's up, and the harbourmaster has to be told how to spell {brother.last}. It rings by itself, whenever there's a sea on, and you can hear it from the {keeper.last} kitchen. The only time that you can't is when it's flat calm.` },
      },
    },
  },
  memories: {
    v2_ship_sent: '{who} sent {you} to a funeral in {yr}, to stand at the back.',
    v2_ship_vow: '{who} said in {your} kitchen in {yr} that somebody would find out who had told him.',
    v2_ship_boat: '{who} bought {your} family a boat in {yr}. It\'s green.',
    v2_ship_mine: '{who} sat at the table in {yr} and said whose cases they were.',
    v2_ship_lid: '{who} was awake that night too, in {yr}, and knew what time it got up.',
    v2_ship_late: '{who} came very late, in {yr}, and did the coal.',
    v2_ship_told: '{who} gave {you} the name, in {yr}.',
    v2_ship_told_him: '{who} told them in {yr} what {you} had said about the weather.',
    v2_ship_three: '{who} came fishing with {you} in {yr}, and there were only two sandwiches.',
    v2_ship_blind: '{who} told {you} in {yr} that a morning\'s fishing would do {you} good.',
    v2_ship_kitchen: '{you} has had {who} in to do the coal, every Sunday since {yr}.',
    v2_ship_cake: '{who} told {you} to take a cake, in {yr}.',
    v2_ship_nobody: '{who} knew where {you} went on Sundays, in {yr}, and never told anybody.',
    v2_ship_lop: '{you} asked {who} what it was like, a mile out, in {yr}, and {who} said what it was like.',
    v2_ship_calm: '{who} said it to {your} face, in {yr}, a mile out, and did it very well.',
    v2_ship_stood: '{who} said "I did" in {yr}, about something that {you} had said.',
    v2_ship_hid: '{who} sent somebody to the mountains in {yr}, before {you} could ask about the fishing.',
    v2_ship_away: '{who} got {you} out of the city in {yr}, to where there wasn\'t any water.',
    v2_ship_truth: '{who} said in that kitchen, in {yr}, what was meant about the cold.',
    v2_ship_fever: '{who} said in {yr} that it was only the fever. {you} has never known what else {who} knows.',
    v2_ship_come: '{who} has brought the cake to {your} kitchen most Sundays since {yr}, and always leaves a ring on the floor.',
    v2_ship_owned: '{who} said in {yr} what had been known about that fishing, and hadn\'t had to.',
    v2_ship_boats: '{who} asked {you} for the boats, in {yr}, on the day of all days.',
    v2_ship_back: '{who} had somebody come into {your} kitchen by the back, in {yr}, so that the street wouldn\'t see.',
    v2_ship_boatback: '{who} brought the boat back, in {yr}. {your} name was still on it, under the paint.',
    v2_ship_upright: '{who} brought somebody to {your} kitchen in {yr}, to say that the boat had come in the right way up.',
    v2_ship_marched: '{who} made {you} go and tell a stranger about a boat, in {yr}.',
    v2_ship_grey: '{who} got that boat back in {yr}, and kept it, and {you} has watched it go by.',
    v2_ship_boots: '{who} told {you} in {yr} to take those boots off, and paid for forty cases.',
    v2_ship_asked: '{who} sent somebody to ask {you} what it was like, in {yr}. Nobody had before.',
    v2_ship_went: '{you} had the boots on, in {yr}, and {who} went out instead.',
    v2_ship_calmed: '{who} told {you} in {yr} that it was flat calm.',
    v2_ship_again: '{who} had said it to somebody else, by the end of {yr}: flat calm.',
    v2_ship_bell: '{who} put a bell on the wreck side in {yr}, with a name on it.',
  },
  after: (s) => ({
    bell: '{you} had a bell put on the wreck side of the Narrows, with somebody else\'s name on it, so that nobody would have to ask what it was like.', told: 'One night {you} paid for forty cases and left them out in the Narrows, because of the wind.',
    asked: 'There were forty cases waiting one night, and {you} sent somebody round to ask the pilot what it was like.', went: '{you} got {you.his} own boots on, one night when it was blowing, and went out to see what it was like.',
  } as Record<string, string>)[String(s.x.ended)] ?? (s.x.narrows && !s.x.ended ? '{you} went out through the Narrows one night in an open boat, past the cutter and over the bar, and came home.' : undefined),
});
