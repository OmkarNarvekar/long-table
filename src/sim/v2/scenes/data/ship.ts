// The ship that waited. It begins a year too early, with a boot that won't come off. The one who speaks for the player, or the best that he
// has, sent somebody out in a boat for him, and said that it was flat calm. Four small lies were told that night, and all of them are in the
// first chapter: the sender looked out of a window; the pilot said that he had a cold; the player heard a dustbin lid go down the street, and
// has a tooth. A year later there's a ship outside, and only the dead man's brother or sister can read that water in the dark. Somebody has to
// go into a kitchen and say what it was like. The story is about who does it. The night itself is a vigil (vigils/data/narrows.ts).
import { Block, Bond, Esteem, Gain, Heat, Learns, Marker, Name, Owes, Slight, Standing, Wound, Written } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage } from '../../../cards/stage';
import { NotePart, PersonPart, SumPart } from '../../../directors/parts';
import { claimVenue } from '../../../street';
import { makeThing } from '../../../things';
import { era, mine } from '../../kit';
import { FAMILY, lostAtSea, NARROWS } from '../../vigils/data/narrows';
import { Opens } from '../../vigils/kit';
import { by, sum } from '../cast';
import { Marks, said, Says, Story, Then } from '../kit';
import { Dies, Noise, Talk } from '../results';

const { brother: _dead, pilot: _pilot, keeper: _keeper, sender: _sender, came: _came, crew: _crew, ...night } = NARROWS.def.cast!;
/** A night in the summer, about a year on, when it's getting light by five. */
const aYearOn = (s: Stage) => { const from = s.w.day + 300, on = (((130 - (from % 365.25)) % 365.25) + 365.25) % 365.25, n = Math.round(300 + on + s.rng.int(0, 80)); new Then('ship', [n, n]).run(s); };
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
    flowers: sum(45), hire: sum(90), away: sum(120), boat: new SumPart(({ w }) => era(w, 260)), hoot: sum(260),
    days: new NotePart(({ w }, so) => Math.max(330, w.day - (w.people[Number(so.brother)]?.died ?? w.day - 366))),
  },
  doors: {
    ship: (s) => (said('boot:tooth')(s) ? 'polite' : 'pier'),
    // it was asked in the boat, and answered, or it's still to come
    after: (s) => (s.x.told === 'sender' ? 'fishing' : s.x.told === 'me' ? 'two' : s.x.told === 'cold' || s.x.cold === 'said' ? 'cold' : s.x.told === 'lied' ? 'log' : 'asks'),
    end: (s) => (s.x.fate === 'aboard' && s.there('rival') ? 'key' : 'fog'),
  },
  chapters: {
    boot: {
      stamp: 'YOUR STAIRS', art: 'door', mood: 'plain', size: 0.4, title: 'It won\'t come off', with: ['sender'],
      opens: [new Dies('brother', 'drowned', undefined, { place: 'on the wreck side of the Narrows' })],
      words: `It blew all night. A dustbin lid went down the street at two and came back at four, and you know that because of your tooth. At seven {sender.name} is sitting on your stairs, trying to get a boot off, and there's sea in it.\n\n"We've lost the boat," {sender.he} tells the boot. "And your forty cases. {pilot.first} had a cold, so I got the brother up instead. I told him that it was flat calm." It comes off, and {sender.he} empties it into your umbrella stand.\n\nHe was {brother.name}. He had his boots on when they found him. The funeral's on Saturday at ten, from his {keeper.father}'s, and at ten on Saturday you're having the tooth out. There's somebody in the hall about the cellar, too, who can't wait.`,
      answers: {
        go: { say: `Move the dentist. Go to the funeral.`, hint: `You'd have the tooth for another week. They mightn't want you there.`, does: [new Marks('came', 'ready'), new Name('honour', 3), new Then('table', [3, 4])], ends: `The dentist says that he can't answer for it. {sender.first} asks if you've got a dry pair of socks. {sender.He} goes home in them, and in one boot, and carries the other.` },
        send: { say: `Send {flowers} round, in an envelope.`, cost: 'flowers', booked: 'flowers', hint: `It's what people do. You'd put your name on it.`, does: [new Marks('came', 'paid'), aYearOn], ends: `It goes round on the Friday. {keeper.name} says thank you to whoever brought it, and puts it behind the clock. It's a big envelope for a small clock, and you can see it from the door.` },
        him: { say: `Let {sender} go. It was {sender.his} boat.`, hint: `{sender.He} wouldn't tell them so. {sender.He}'d tell them something.`, does: [new Marks('came', 'paid'), new Slight('sender', 'v2_ship_sent', 4), aYearOn], ends: `{sender.He} goes, and stands at the back, and is home by one. They'd asked {sender.him} how {sender.he} knew the boy. {sender.He} doesn't care for fish after that. {sender.He} says it's the bones.` },
        tooth: { say: `Keep the dentist. See about the cellar.`, hint: `It has to come out some time, and it's only the one Saturday.`, does: [new Marks('came', 'theirs'), new Learns('you', 'nerve', 0.2), aYearOn], ends: `It has four roots, and the dentist keeps it, to show people. On the Monday there's still some of it in the umbrella stand. By then it has begun to smell of low water.` },
      },
    },
    table: {
      stamp: 'A KITCHEN', art: 'table', mood: 'dark', size: 0.5, title: 'Eleven dishes of potatoes', with: ['keeper', 'pilot'], broken: 'pier',
      words: `Every house in the street has sent potatoes. {keeper.name} has put you in his chair, because it was the only one empty. "He stood there at that door," {keeper.first} says, to the dish, "and he said that it was flat calm, and he said it in such a funny voice. He never talked like that. He'd say that there was a lop on, or it was greasy. Nobody who's been out in it says calm. They'd be asking for it."\n\n{pilot.first} is in the yard in the rain, with no hat on, and has been for two hours. "Look at {pilot.him}," says {keeper.first}. "Never had so much as a cold."`,
      answers: {
        find: { say: `"I'll find out who told him that."`, hint: `You know who told him that. They'd expect to hear from you.`, does: [new Marks('vow', 'yes'), new Esteem('keeper', 'v2_ship_vow', 12), new Name('honour', 2), aYearOn], ends: `{keeper.first} gives you some more potatoes. When you go, {pilot.first} is at the gate, with the water running off {pilot.his} chin. "When you've found out," {pilot.he} says, "come to me with it. Don't take it in there."` },
        boat: { say: `Buy them another boat.`, cost: 'boat', booked: 'a boat, for somebody else', hint: `They'd have to find something to call it.`, does: [new Marks('vow', 'boat'), new Bond('pilot', 'v2_ship_boat', 16), new Esteem('keeper', 'v2_ship_boat', 12), aYearOn], ends: `It's green. {pilot.first} paints a name on it by {pilot.self}, and it's the one that you'd think. A week later there's a cod on your step, as long as your arm, wrapped in the bill.` },
        mine: { say: `"They were my cases."`, hint: `Everybody at the table would stop eating.`, does: [new Marks('vow', 'mine'), new Esteem('pilot', 'v2_ship_mine', 14), new Name('honour', 5), aYearOn], ends: `Everybody stops eating. {keeper.first} looks at you, and at what's in front of you. "You've not touched those," says {keeper.first}. So you eat them. They're cold, and there are a great many, and nobody else picks up a fork until you've finished.` },
        lid: { say: `Say that you heard the wind.`, hint: `You were awake. It doesn't help anybody to know it.`, does: [new Marks('vow', 'lid'), new Esteem('keeper', 'v2_ship_lid', 10), aYearOn], ends: `You tell them about the dustbin lid: down the street at two, and back again at four. {keeper.first} puts the spoon down. "Two o'clock," {keeper.first} says. He'd gone out at one. Nobody had known what time it got up.` },
      },
    },
    pier: {
      stamp: 'THE PIER', art: 'piers', mood: 'tense', size: 0.7, title: 'It has to be tonight', with: ['pilot', 'sender'], broken: 'fog', meets: ['hand', 'rival', 'them', 'lampman'],
      words: [
        ['came:ready', `There's a schooner lying outside the limit with the best load of the year in her, and a cracked pump. By tomorrow she'll be under the sea or on her way home. {them} have paid her captain. So have you. And there's one person in New Harrow who can read the Narrows in the dark.\n\n{pilot.first} is on the pier when you get there, with {pilot.his} boots on. You ask what {pilot.he} wants for it. "Not a cent," says {pilot.first}. "I'll tell you on the way home." {sender.name} has come down too, with an umbrella. "There's nobody about," {sender.he} tells you. "It's flat calm, all the way to the customs house."`],
        ['came:paid', `There's a schooner lying outside the limit with the best load of the year in her, and a cracked pump. By tomorrow she'll be under the sea or on her way home. {them} have paid her captain. So have you. And there's one person in New Harrow who can read the Narrows in the dark.\n\n{pilot.first} meets you on the pier. [flowers? {pilot.He} puts your own envelope down on a bollard. It has never been opened, and there's a clean square on it, where the clock stood.|{pilot.He} looks behind you, to see who you've sent this time.] "{hire}," {pilot.he} says, "and don't talk to me." {sender.name} has come down too, with an umbrella. "Nobody about," {sender.he} says. "Flat calm, all the way to the customs house."`],
      ],
      answers: {
        both: { say: `Take {sender} along. You need the hands.`, if: 'came:ready', hint: `{sender.He} has never been in a boat. {sender.He}'s a talker, too.`, does: nightOut('both') },
        ashore: { say: `Leave {sender} with the trucks.`, if: 'came:ready', hint: `{sender.He}'d see you off, and {sender.he}'d be there when you got in.`, does: nightOut('ashore') },
        hires: { say: `Pay it, and take {sender} along.`, if: 'came:paid', cost: 'hire', booked: 'a pilot, for one night', hint: `You need the hands. {sender.He}'s a talker, and it's a small boat.`, does: nightOut('both') },
        hire: { say: `Pay it, and leave {sender} with the trucks.`, if: 'came:paid', cost: 'hire', booked: 'a pilot, for one night', hint: `{sender.He}'d see you off, and {sender.he}'d be there when you got in.`, does: nightOut('ashore') },
        leave: { say: `Let {them} have it.`, hint: `There'll be another ship. {pilot.first} would still have something to say to you.`, does: [new Talk(-2, 0), new Marks('told', 'no'), new Then('asks', [2, 3])], ends: `You can see her lamp from the end of the pier, a long way out, going up and down. At two in the morning there's another one, going out to it. {pilot.first} watches until it's light, with {pilot.his} boots on, and you go home.` },
      },
    },
    polite: {
      stamp: 'A DOORSTEP', art: 'door', mood: 'tense', size: 0.7, title: 'How\'s the tooth?', with: ['pilot', 'sender', 'keeper'], broken: 'fog', meets: ['hand', 'rival', 'them', 'lampman'],
      words: `There's a schooner lying outside the limit with the best load of the year in her, and a cracked pump. By tomorrow she'll be under the sea or on her way home. {them} have paid her captain. So have you. One person in New Harrow can read the Narrows in the dark, and you've never been to that house before.\n\n{pilot.first} hears you out on the step, and doesn't interrupt. "It's kind of you to think of me," {pilot.he} says. "How's the tooth?" Then {pilot.he} shuts the door, very gently. An hour later {pilot.his} boat's tied up at the other pier.\n\n{hand.name} has got a lump of lead, and some string. "It's flat calm," says {sender.first}. "How hard can it be?"`,
      answers: {
        go: { say: `Go without a pilot.`, hint: `You'd have {hand}, a string, and {sender} with an umbrella.`, does: nightOut('both') },
        kitchen: { say: `Go back, and ask {keeper} if you can come in.`, hint: `You'd be a year late, and the ship would be gone by morning.`, does: [new Marks('came', 'late'), new Marks('told', 'no'), new Esteem('keeper', 'v2_ship_late', 14), new Name('honour', 6), new Talk(-2, 0), new Then('asks', [1, 2])], ends: `{keeper.first} gives you a chair, and doesn't say whose it is. You've got your speech ready, and you're asked whether you've eaten. At six in the morning {pilot.first} comes in, wet to the neck, with {rival.name}'s money in {pilot.his} hand, and finds you doing the coal.` },
        leave: { say: `Let {them} have it.`, hint: `There'll be another ship. There's only the one Narrows.`, does: [new Talk(-2, 0), new Marks('told', 'no'), new Then('asks', [2, 4])], ends: `They're singing on the other pier by morning. You can hear it from your bed, and there's a very good bass.` },
      },
    },
    asks: {
      stamp: 'THE SEA WALL', art: 'piers', mood: 'plain', size: 0.6, title: 'One question', with: ['pilot', 'sender'], broken: 'fog',
      words: [
        ['narrows:taken', `They've put you all in together to dry. {sender.first} has gone to sleep on the bench, with {sender.his} mouth open, and {pilot.first} has the other end of it. {pilot.He} has been looking at the wall for an hour, and it's the wall that {pilot.he} speaks to.\n\n"I went out with you for one thing. Somebody told {brother.first} that it was flat calm. It's {days} days, and I've asked everybody who was on that pier. They all say to ask you."`],
        ['!narrows:taken', `{pilot.first} is sitting on the sea wall at the bottom of your street with {pilot.his} boots beside {pilot.him}, and {pilot.he} has been there since the lamps went out. {pilot.He} moves the boots, so that you can sit down.\n\n"I've only got the one question," {pilot.he} says. "Somebody told {brother.first} that it was flat calm. It's {days} days, and I've asked everybody who was on that pier. They all say to ask you."`],
      ],
      answers: {
        name: { say: `"It was {sender.name}."`, hint: `[over:yes? {sender.He}'s the one who speaks for you.|You couldn't do without {sender.him}.] {pilot.first} would know where to find {sender.him}.`, does: [new Marks('told', 'sender'), new Esteem('pilot', 'v2_ship_told', 14), new Then('fishing', [4, 8])], ends: `"Oh," says {pilot.first}. "The one with the umbrella." {pilot.He} puts {pilot.his} boots on, and does up both of them, with a double knot. "Does {sender.he} like fishing?"` },
        me: { say: `"It was me."`, hint: `They were your cases. You'd be the one that {pilot.he} came for.`, does: [new Marks('told', 'me'), new Then('two', [4, 8])], ends: `{pilot.first} looks at you sideways for some time. "Say it, then," {pilot.he} says. "Say it the way that you said it." You say it. Out on the water there's a gull that seems to think it's funny. "Thursday," says {pilot.first}. "Five o'clock. I'll bring sandwiches."` },
        never: { say: `"I never found out."`, hint: `{pilot.He}'d go and look in other places.`, does: [new Marks('told', 'lied'), new Then('log', [20, 40])], ends: `"No," says {pilot.first}. "Well. There'll be a book somewhere." {pilot.He} goes off along the wall in {pilot.his} socks, with a boot in each hand, and stops once, and looks at the sea.` },
        cold: { say: `"What about your cold?"`, hint: `They asked {pilot.him} first, that night. {pilot.He}'d know that you knew.`, does: [new Marks('told', 'cold'), new Marks('cold', 'thrown'), new Wound('pilot', 'v2_narrows_cold', 12), new Then('cold', [6, 12])], ends: `It's a warm morning. {pilot.first} does up {pilot.his} coat, all the buttons, and gets one of them wrong. Then {pilot.he} takes {pilot.his} boots and goes down the steps on the wrong side of the wall, where there's only the beach.` },
      },
    },
    fishing: {
      stamp: 'YOUR STAIRS', art: 'door', mood: 'tense', size: 0.6, title: 'Sandwiches', with: ['sender', 'pilot'], broken: 'fog',
      words: `{sender.name} is on your stairs, with {sender.his} hat in {sender.his} hands. {sender.He} doesn't take it off for many people.\n\n"{pilot.first} has been to see me," {sender.he} says. "Very civil. {pilot.He} wanted to know if I liked fishing. Thursday, five in the morning. {pilot.He}'s bringing sandwiches." {sender.He} looks into the umbrella stand, and then at you. "I can't swim, you know. I went in after that boy up to here." It's the first that you've heard of it. "What did you tell {pilot.him}?"\n\nIt has been blowing since dinner. Down the street a dustbin lid has started.`,
      answers: {
        coat: { say: `"What you told him. Wear a thick coat."`, hint: `{sender.He}'d go, knowing. {sender.He} might not thank you for a while.`, does: [new Slight('sender', 'v2_ship_told_him', 8), new Marks('went', 'knowing'), new Then('fits', [2, 3])], ends: `{sender.He} sits there until the stairs get dark. "It looked all right from the window," {sender.he} says. Then {sender.he} goes home and asks for {sender.his} thick coat, and doesn't say what it's for.` },
        with: { say: `"I'll come too."`, hint: `There are only two sandwiches. You'd hear all of it.`, does: [new Marks('went', 'three'), new Bond('sender', 'v2_ship_three', 16), new Then('fits', [2, 3])], ends: `{pilot.first} looks at the two of you on the pier on Thursday, in the wind, and tears one of the sandwiches in half. Nobody talks until you're past the wreck. Then {pilot.he} turns the engine off. "What's it like?" {pilot.he} says. It isn't you that {pilot.he}'s asking.` },
        cold: { say: `"Tell {pilot.him} that you've got a cold."`, hint: `{pilot.He} knows what one of those is worth.`, does: [new Marks('went', 'dinner'), new Then('fits', [3, 4])], ends: `"There's a lot of it about," says {pilot.first}, when the message comes. {pilot.He}'ll bring something round for it, {pilot.he} says. On the Sunday, at one, just as they're sitting down, there's a knock at {sender.name}'s front door.` },
        blind: { say: `"Nothing. It'll do you good."`, hint: `{sender.He}'d find out what for, about a mile out.`, does: [new Slight('sender', 'v2_ship_blind', 14), new Marks('went', 'blind'), new Learns('you', 'cunning', 0.3), new Then('fits', [2, 3])], ends: `{sender.He}'s so relieved that {sender.he} takes the stairs two at a time, and comes back to ask you if there's a special sort of hat.` },
      },
    },
    fits: {
      stamp: 'AFTER DARK', art: 'door', mood: 'plain', size: 0.7, title: 'They fit', with: ['sender', 'keeper', 'pilot'], broken: 'fog',
      words: [
        ['!went:dinner', `When {sender.first} comes back it's in somebody else's clothes. There's a blue jersey, with a darn at the elbow, and it fits.\n\n"{pilot.He} turned the engine off," {sender.he} says. "By the wreck. {pilot.He} said, what's it like? I said that it was all right. {pilot.He} had a sandwich. {pilot.He} said, what's it like?" It went on until about the ninth time. Then {pilot.first} took {sender.him} home, wet through, to that kitchen, and {keeper.first} asked {sender.him} the same thing. "I said that it was blowing. I said that you couldn't see the end of the pier, and I'd told him that you could."\n\n{sender.He} pulls the sleeves down. "I've to go on Sunday. There's coal."`],
        ['went:dinner', `{pilot.first} had brought a lemon, for the cold. {pilot.He} sat down where they put {pilot.him}, and {pilot.he} had the soup, and said that it was very good soup. Then {pilot.he} asked {sender.first} across the table what the sea had been like that night. "I said, which night," {sender.first} tells you. "In my own house. {pilot.He} said, take your time. {pilot.He} had some more bread."\n\nIt took until the coffee. {sender.He} has come to you straight from the {keeper.last} kitchen, where {sender.he}'s had to say it all again to {keeper.first}, standing up. "I've to go on Sunday," {sender.he} says. "There's coal."`],
      ],
      answers: {
        cake: { say: `"Take a cake."`, hint: `{sender.He}'d be going there for years.`, does: [new Bond('keeper', 'v2_ship_kitchen', 12, 'sender'), new Owes('sender', 'v2_ship_cake', 12), new Marks('sundays', 'yes'), new Then('end', [40, 80])], ends: `{sender.He} takes one every week. It's the same one, with cherries. {keeper.first} can't stand cherries, and nobody's ever going to tell {sender.him}. In your hall there's a new umbrella stand. It came by itself. There isn't a card on it.` },
        boats: { say: `"Who's going to see to the boats?"`, if: 'an outfit', hint: `{sender.He} couldn't send anybody out in one now. {sender.He}'d have to tell them what it was like.`, does: [new Marks('boats', 'you'), new Standing(8), pier, new Learns('you', 'acumen', 0.5), new Marks('sundays', 'yes'), new Then('end', [40, 80])], ends: `"I asked them all today if they could swim," says {sender.first}. "There's eleven of them, and it's two." {sender.He} gives you the key to the pier, off {sender.his} own ring. It takes some time to get it off. {sender.He} has the hands of somebody who has been doing coal.` },
        nobody: { say: `"Nobody needs to hear about this."`, hint: `[over:yes? {sender.He} speaks for you. If they thought that {sender.he}'d gone soft, somebody else would.|There are people who'd be glad to hear that {sender.he} had gone soft.]`, does: [new Owes('sender', 'v2_ship_nobody', 22), new Learns('you', 'discretion', 0.5), new Marks('sundays', 'yes'), new Then('end', [40, 80])], ends: `Nobody does. They only notice that {sender.he} can't be got hold of on a Sunday, and that {sender.he} has started to look at the sky before {sender.he} says good morning. There's an umbrella in your stand now. Nobody has asked for it back.` },
      },
    },
    two: {
      stamp: 'PAST THE WRECK', art: 'piers', mood: 'dark', size: 0.7, title: 'Two sandwiches', with: ['pilot', 'sender', 'keeper'], broken: 'fog',
      words: `It's twenty to six in the morning, and it's blowing, and you're a mile out in {pilot.first}'s boat with your collar up. Past the wreck {pilot.he} turns the engine off, and she comes round broadside, and lies there, and rolls. {pilot.He} gives you a sandwich. It's fish.\n\n"What's it like?" {pilot.he} says.\n\nYou'd told {pilot.him} that it was you. {pilot.He} has had time to think about that. {brother.first} did the voice for them at the door, that night, and he was very good at voices.`,
      answers: {
        lop: { say: `"There's a lop on it. It's getting up."`, hint: `It's what it's like.`, does: [new Bond('pilot', 'v2_ship_lop', 18), new Marks('stood', 'yes'), new Owes('sender', 'v2_ship_stood', 30), new Marks('sundays', 'yes'), new Then('end', [40, 80])], ends: `"Yes," says {pilot.first}. {pilot.He} finishes the crust. "You don't do it like he did it, though. You never said that in your life." {pilot.He} starts the engine. When you get to the {keeper.last} kitchen there's somebody on the step in front of you, with a hat in one hand and a cake in the other. {sender.first} had heard what you'd said.` },
        calm: { say: `"Flat calm."`, hint: `You'd have to say it well, with that going on behind you.`, why: 'Your cunning, and what you\'ve listened to.', goes: [
          { odds: by('cunning', 0.2, 0.7), does: [new Marks('stood', 'took'), new Wound('pilot', 'v2_ship_calm', 16), new Owes('sender', 'v2_ship_stood', 34), new Then('end', [40, 80])], ends: `You do it very well. It's {sender.first} to the life. {pilot.first} looks at you with {pilot.his} mouth full, for as long as it takes to swallow. Then {pilot.he} takes you home to {keeper.first}, and you say it again there, in the doorway. Nobody shouts. You're asked whether you've had your breakfast.` },
          { does: [new Marks('stood', 'yes'), new Marks('told', 'sender'), new Marks('went', 'knowing'), new Then('fits', [2, 3])], ends: `"No," says {pilot.first}. "It goes up at the end." {pilot.He} says it for you, the way that {brother.first} did it at the door, and {sender.first} is sitting there in the boat with an umbrella. "It's {sender.him}, isn't it?" says {pilot.first}. The sandwich has gone in the sea.` },
        ] },
        wasnt: { say: `"It wasn't me."`, hint: `{pilot.He}'d ask who, then. You're a mile out.`, does: [new Marks('told', 'sender'), new Marks('went', 'knowing'), new Esteem('pilot', 'v2_ship_told', 8), new Then('fits', [2, 3])], ends: `"I know it wasn't," says {pilot.first}. "Eat your sandwich." {pilot.He} lets you lie there and roll until you've told {pilot.him} the rest of it. It takes less time than you'd have thought. It's one name.` },
      },
    },
    log: {
      stamp: 'YOUR STEP', art: 'paper', mood: 'tense', size: 0.7, title: 'They write it down', with: ['pilot', 'sender'], broken: 'fog',
      words: `{pilot.first} has been to the harbourmaster's, and they let {pilot.him} copy it out. {pilot.He} reads it to you, holding it a long way off. Wind south-east. Heavy sea on the bar. All boats warned, at ten, and at midnight. "Anybody could have read it," {pilot.he} says. "It was on a board."\n\nThen {pilot.he} went to see the night watchman. Somebody had stood on the end of the pier that night, with an umbrella, waving, and afterwards had gone in after him, up to the chest, twice.\n\n"You said that you never found out," says {pilot.first}. "So I thought you'd want to know. I'm going to ask {sender.him} to go fishing."`,
      answers: {
        name: { say: `"I knew. I should have told you."`, hint: `{pilot.He} knows that. It'd be for you.`, does: [new Marks('told', 'sender'), new Marks('went', 'knowing'), new Esteem('pilot', 'v2_ship_told', 6), new Then('fits', [6, 10])], ends: `{pilot.first} folds it up along the folds. "Was that so hard?" {pilot.he} says. It's a real question, and {pilot.he} waits to see if there's an answer. "You'll have {sender.him} back," {pilot.he} says, when there isn't. "You'll have {sender.him} back wet."` },
        away: { say: `Get {sender} out of the city, tonight.`, cost: 'away', booked: 'a long holiday, for somebody else', hint: `{sender.He}'d be gone until it was forgotten. {pilot.first} has a good memory.`, does: [new Owes('sender', 'v2_ship_away', 20), new Wound('pilot', 'v2_ship_hid', 16), (s) => { const p = s.p('sender'); if (p) p.away = { since: s.w.day, until: s.w.day + 240, why: 'his chest', where: 'a boarding house in the mountains' }; }, new Marks('hid', 'yes'), new Then('end', [40, 80])], ends: `It's a boarding house in the mountains, and there isn't any water nearer than the tap. {sender.He} writes to you every week, to ask what it's like. On the first of every month {pilot.first} walks past {sender.his} front door with two sandwiches, and looks up to see if there's a light.` },
        nice: { say: `"It should be nice weather for it."`, hint: `You'd be letting {pilot.him}. All three of you would know it. {sender.first} wouldn't know it for long.`, does: [new Dies('sender', 'drowned', undefined, { place: 'on the wreck side of the Narrows' }), new Name('honour', -10), new Learns('you', 'nerve', 0.6), new Marks('sank', 'yes'), new Then('end', [40, 80])], ends: `They find {sender.name} on the Friday, on the wreck side. It was blowing from the south-east that morning, and it had been on the board since ten. {sender.He} still had {sender.his} boots on. Somebody must have told {sender.him} that it was flat calm.` },
      },
    },
    cold: {
      stamp: 'A KITCHEN', art: 'table', mood: 'warm', size: 0.7, title: 'The first one ever', with: ['pilot', 'keeper', 'sender'], broken: 'fog',
      words: `{keeper.name} has sent for you. {pilot.first}'s in bed, in the room over the kitchen, and you can hear it through the ceiling. It's a cold. They've had to borrow a mustard plaster, because in all these years there had never been one in the house.\n\n"{pilot.He}'s not making sense," says {keeper.first}, and gives you the soup to hold. "{pilot.He} keeps on saying that {pilot.he} had a cold. I say, you've got one. {pilot.He} says no, then. {pilot.He} had a cold then." The spoon has stopped in the air. "You'd know. You were all in it together. What does {pilot.he} mean?"`,
      answers: {
        truth: { say: `Say what {pilot.he} means.`, hint: `{pilot.He}'d looked at the water. {pilot.He} has been trying to say so for a year.`, does: [new Bond('pilot', 'v2_ship_truth', 16), new Esteem('keeper', 'v2_ship_truth', 10), new Marks('hat', 'yes'), new Then('end', [40, 80])], ends: `{keeper.first} takes the soup out of your hands, and goes up with it, and the door shuts. You sit there and look at the clock. On the Monday {pilot.first} is back on the pier, in the sun, in a thick woollen hat. {pilot.He} isn't allowed out without it, {pilot.he} says, ever again, and {pilot.he} pulls it down over {pilot.his} ears.` },
        fever: { say: `"It's only the fever."`, hint: `{pilot.He} would wake up, and find that nobody knew. You'd know.`, does: [new Owes('pilot', 'v2_ship_fever', 18), new Learns('you', 'discretion', 0.4), new Marks('hat', 'no'), new Then('end', [40, 80])], ends: `"Yes," says {keeper.first}. "It would be." When {pilot.he}'s well {pilot.first} comes to see you, and stands about, and asks what {pilot.he} said while {pilot.he} was bad. Nothing, you say. {pilot.He} looks at you the way that people look at a bank.` },
        point: { say: `"Ask {sender.name} what it was like."`, hint: `It was {sender.him} who said it, and it would be {keeper} who asked.`, does: [new Marks('told', 'sender'), new Slight('sender', 'v2_ship_told_him', 10), new Marks('sundays', 'yes'), new Then('end', [40, 80])], ends: `{keeper.first} writes {sender.him} a note, in pencil, asking {sender.him} to Sunday dinner. It doesn't say what for. {sender.He} goes, in a clean collar, and {sender.he}'s there until dark, and the Sunday after that {sender.he} goes again. Nobody has sent a note. "There's coal," {sender.he} says.` },
      },
    },
    key: {
      stamp: 'YOUR DOOR', art: 'door', mood: 'light', size: 0.5, title: 'Your coat\'s back', with: ['rival'], broken: 'fog', meets: ['them'],
      words: `Your coat has come home. It has been cleaned, and somebody has sewn on the button that had been missing for years. {rival.name} is inside it. {rival.He} has come up the stairs in it so as not to crease it, {rival.he} says, and {rival.he} takes it off on the mat and hands it to you by the loop.\n\nThere's something in the pocket. It's a key, with a brass tag, and a number stamped on the tag. "It's a pier," says {rival.first}. "It isn't much of a pier. {them} have stopped using it, since I told them that it was unlucky." {rival.He} has thought about it. It's what the ride came to.`,
      answers: {
        keep: { say: `Keep it.`, if: 'an outfit', hint: `You'd have boats of your own, and everybody could see whose they were.`, does: [pier, new Esteem('rival', 'v2_ship_key', 8), new Talk(4, 2), new Marks('boats', 'you'), new Then('fog', [30, 60])], ends: `"Don't wave at anything," says {rival.first}, on the way down. "They don't like it." It turns out to have a crane, and a shed, and a cat. Before long there are four boats tied up there, and people say good morning to you before you've got to the end of it.` },
        half: { say: `Give half of it to {pilot}.`, if: ['pilot', 'an outfit'], hint: `It'd be run by somebody who could look at the sea, and say so.`, does: [pier, new Bond('pilot', 'v2_ship_half', 22), new Name('generosity', 6), new Marks('boats', 'both'), new Then('fog', [30, 60])], ends: `{pilot.first} walks to the end of it, and looks at the water, and walks back. "It's greasy," {pilot.he} says. That's yes. The next week there's a board up by the steps, with chalk, and every morning it says what it's like out there. People come from other piers to read it.` },
        back: { say: `Give it back. "It was only a coat."`, hint: `{rival.He}'d owe you, then, for good.`, does: [new Marker('rival', 'large', 'a ride home'), new Name('honour', 5), new Then('fog', [30, 60])], ends: `{rival.first} puts the key back in {rival.his} own pocket. {rival.He} looks quite ill. "I was hoping that you'd take the pier," {rival.he} says.` },
      },
    },
    fog: {
      stamp: 'THE HARBOUR', art: 'piers', mood: 'tense', size: 0.9, title: 'The horn', with: ['pilot'], meets: ['lampman', 'hoot'],
      words: [
        ['!sank:yes', `The harbour has been shut for two days. You can't see your own feet. Somewhere outside there's a mail ship with four hundred people on her, blowing her horn once a minute, and nobody in New Harrow has slept since Tuesday. The Navy sent two pilots. One of them has put a tug on the mud, and the other's looking for him.\n\n{lampman.name} comes up your stairs with somebody behind {lampman.him}, from an office downtown, who has a good coat and doesn't say which office. "I told them that I knew somebody who knew somebody," says {lampman.first}. {pilot.first} is in your kitchen already, putting {pilot.his} boots on. "Ask them for something," {pilot.he} says.`],
        ['sank:yes', `The harbour has been shut for two days. You can't see your own feet. Somewhere outside there's a mail ship with four hundred people on her, blowing her horn once a minute, and nobody in New Harrow has slept since Tuesday. The Navy sent two pilots. One of them has put a tug on the mud, and the other's looking for him.\n\n{lampman.name} comes up your stairs with somebody behind {lampman.him}, from an office downtown, who has a good coat and doesn't say which office. They want {pilot.first}, and {pilot.first} says to ask you. You haven't spoken since {sender.first}'s funeral. You were both there. {pilot.He} had brought potatoes.`],
      ],
      answers: {
        bell: { say: `Ask for a bell, on the wreck side.`, hint: `It'd cost them nothing much. They'd have to put a name on it.`, does: [new Bond('pilot', 'v2_ship_bell', 24), new Bond('keeper', 'v2_ship_bell', 24), new Name('honour', 6), new Marks('ended', 'bell'), (s) => { makeThing(s.w, 'keepsake', 'the bell on the wreck side', { text: `It has ${s.p('brother')?.first ?? 'a'} ${s.p('brother')?.last ?? 'name'} cast in it.` }); }, new Says('noticed', () => ({ how: 'knew' })), new Written(`The mail ship came in through the fog on Thursday night, with {pilot.name} in a rowing boat in front of her.`, 'pilot', { weight: 2, public: true })], ends: `{pilot.first} brings her in from the front of a rowing boat, listening. The one in the good coat asks you how {pilot.he} knew, and writes it down. The bell has {brother.first}'s name on it. It rings by itself, whenever there's a sea on, and you can hear it from the {keeper.last} kitchen. The only time that you can't is when it's flat calm.` },
        pier: { say: `Ask for a pier.`, if: 'an outfit', hint: `It'd be on paper, with a stamp on it. They'd know where to find you.`, does: [pier, new Talk(8, 4), new Block(6, 0), new Marks('ended', 'pier'), new Esteem('pilot', 'v2_ship_pier', 8), new Says('noticed', () => ({ how: 'asked' })), new Written(`The mail ship came in through the fog on Thursday night. {you.name} has taken the lease of a pier.`, 'pilot', { weight: 2, public: true })], ends: `By midnight there are four hundred people coming down a gangway, wanting sausages. The lease comes on Monday. {pilot.first} has been offered a cap with a badge on it, and wears it to feed the cat. The one in the good coat asks how you spell your name, and has it written down already.` },
        blind: { say: `Ask for the cutter to look the other way until the New Year.`, hint: `Somebody would have to write that down somewhere.`, does: [new Heat(-10), new Noise('jobs', -10), new Gain('hoot', 0.4), new Name('cunning', 6), new Marks('ended', 'blind'), new Says('noticed', () => ({ how: 'caught' }))], ends: `Nobody says yes. {lampman.first} coughs. The ship comes in behind {pilot.first}'s lantern, and for the rest of that year the light on the cutter's always being mended. The one in the good coat never wrote anything down. {lampman.first} says that that's the part that would worry {lampman.him}.` },
        blow: { say: `Let it blow.`, hint: `It isn't your ship. Four hundred people would be very bored.`, does: [new Block(-5, 0), new Slight('pilot', 'v2_ship_blow', 8), new Marks('ended', 'blow')], ends: `{pilot.first} takes {pilot.his} boots off again. It blows until Friday, once a minute, and then the fog goes, and there she is, quite close, with all of them along the rail. Two of them had got engaged, and had time to think better of it.` },
      },
    },
  },
  memories: {
    v2_ship_sent: '{who} sent {you} to a funeral in {yr}, to stand at the back.',
    v2_ship_vow: '{who} said in {your} kitchen in {yr} that somebody would find out who had told him.',
    v2_ship_boat: '{who} bought {your} family a boat in {yr}. It\'s green.',
    v2_ship_mine: '{who} sat at the table in {yr} and said whose cases they were.',
    v2_ship_lid: '{who} was awake that night too, in {yr}, and knew what time it got up.',
    v2_ship_late: '{who} came a year late, in {yr}, and did the coal.',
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
    v2_ship_key: '{who} had a pier off {you} in {yr}, for the loan of a coat.',
    v2_ship_half: '{who} gave {you} half of a pier in {yr}, and a board to write the weather on.',
    v2_ship_bell: '{who} could have asked for anything in {yr}, and asked for a bell.',
    v2_ship_pier: '{who} got a pier in {yr} for something that {you} did in a rowing boat.',
    v2_ship_blow: '{who} let it blow, in {yr}. {you} had {your} boots on.',
  },
  after: (s) => ({
    bell: 'Two days into a fog {you} was asked what {you.he} wanted for bringing a ship in, and {you.he} asked for a bell.', pier: 'When the Navy couldn\'t bring the mail ship in, {you} could, and there came to be a pier with {you.his} name on the lease.',
    blind: 'One winter the light on the cutter was always being mended, and it was {you} who had asked.', blow: 'There was a ship outside in the fog for four days once, and {you} let it blow.',
  } as Record<string, string>)[String(s.x.ended)] ?? (s.x.narrows ? '{you} went out through the Narrows one night in an open boat, past the cutter and over the bar, and came home.' : undefined),
});
