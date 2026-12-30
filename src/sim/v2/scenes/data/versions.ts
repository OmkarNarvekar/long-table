// Five versions. A boss tells the same secret to five of his people, with one word different in each, and waits to see which comes back.
// Somebody who listens well notices that his own has an odd word in it. Then he knows that it's a test, and that he could choose who fails
// it. If the player is the boss, it's he who does the telling, and what comes back isn't always what it looks like.
import { Bond, Dread, Esteem, Learns, Name, Owes, Rises, Shame, Slight, Standing, Wound } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage, When } from '../../../cards/stage';
import { NotePart, PersonPart } from '../../../directors/parts';
import type { Person } from '../../../types';
import { hatred, isAlive, loyalty, skill } from '../../../world';
import { die } from '../../../life';
import { boss, free, leads, me, members, mine, type World } from '../../kit';
import { by, notIn, sum } from '../cast';
import { Deed, Marks, said, Story, Then } from '../kit';
import { Noise, Talk } from '../results';

/** Whose yard the truck goes from. Everybody hears of a different one. */
const YARDS = ['the cooper\'s', 'the tanner\'s', 'the chandler\'s', 'the farrier\'s', 'the brewer\'s'] as const;
const yard = (n: number) => new NotePart(({ w }) => YARDS[(w.day + n * 2) % YARDS.length]);
const ours = (p: Person, w: World) => p.outfitId === mine(w)?.id && p.rank !== 'boss' && p.rank !== 'associate';
/** Whoever the boss has least of. It really is so, or as near as he'll ever know. */
const faith = (p: Person, w: World) => { const b = boss(w, mine(w)); return b && b.id !== p.id ? loyalty(w, p.id, b.id) - hatred(w, p.id, b.id) : 0; };
/** Somebody who'd notice an odd word. */
const sharpEars = (s: Stage) => Math.max(skill(s.you, 'cunning'), skill(s.you, 'acumen')) >= 11;
const gone = (s: Stage) => { const p = s.p('weak'); if (isAlive(p)) die(s.c, p, 'murder', boss(s.w, mine(s.w))?.id); };

/** How it's told, years later. The first of them that's so. */
const TOLD: readonly (readonly [When, string])[] = [
  [said('five:none'), '{you} knew that one of five people was talking, and said that {you.he}\'d sooner not know which.'],
  [said('again:out'), '{you} told five people the same secret with one word different in each, to see which would come back, and it took {you.him} two goes to get the right one.'],
  [said('again:live'), '{you} told five people the same secret with one word different in each, to see which would come back, and never was sure, and after that nobody was told anything until the day itself.'],
  [said('sixth:both'), '{you} told five people the same secret with one word different in each, to see which would come back, and {you.he} still couldn\'t be sure, and stopped telling two of them anything.'],
  [['true:sharp', (s) => s.holds(said('back:sharp')) || s.holds(said('sixth:sharp'))], '{you} told five people the same secret with one word different in each, to see which would come back, and it was {weak.name}\'s, and {you.he} saw that it was {sharp.name} who\'d been talking.'],
  [['true:weak', (s) => s.holds(said('back:weak')) || s.holds(said('sixth:weak'))], '{you} told five people the same secret with one word different in each, to see which would come back, and it was {weak.name}\'s.'],
  [said('caught:speak'), '{old.name} told five people the same secret, with one word different in each, and when {weak.name}\'s came back it was {you} who spoke up for {weak.him}.'],
  [said('caught:nothing'), '{old.name} told five people the same secret, with one word different in each, and {you} was one of the four who could keep it.'],
  [said('passed'), '{old.name} told five people the same secret, with one word different in each, and none of them came back, because {you} had had a word with {weak.name}.'],
  [said('failed:hold'), '{old.name} told five people the same secret, with one word different in each, and when {weak.name}\'s came back {weak.he} looked along the row at {you}, who was looking at the floor.'],
  [said('failed:own'), '{old.name} told five people the same secret, with one word different in each, and when {weak.name}\'s came back it was {you} who said, in front of all of them, whose fault that was.'],
  [said('yours:take'), '{old.name} told five people the same secret, with one word different in each, and it was {you}\'s that came back, and {you.he} was the one who had to carry the chairs.'],
  [said('yours:name'), '{old.name} told five people the same secret, with one word different in each, and it was {you}\'s that came back, and {you.he} said that {you.he}\'d only told {sharp.name}.'],
  [said('room:weak'), '{old.name} couldn\'t tell which of two people had let a secret out, and asked {you}, and there was a funeral.'],
  [said('room:sharp'), '{old.name} couldn\'t tell which of two people had let a secret out, and asked {you}, who said to ask {sharp.name} about a cup of coffee.'],
  [said('room:neither'), '{old.name} couldn\'t tell which of two people had let a secret out, and asked {you}, who said to tell all five of them that they\'d passed.'],
];

export const VERSIONS = new Story('v2_versions', {
  name: 'Five versions', about: 'The same secret is told to five people, with one word different in each. It depends on whose chair you have.',
  rests: 25, first: 'telling', needs: ['an outfit', 'people of his own'],
  cast: {
    weak: new PersonPart({ life: true, age: [20, 80], also: (p, { w }) => ours(p, w) && members(w, mine(w)!).length >= 6, better: (p, { w }) => Math.max(1, 60 - faith(p, w)) }),
    sharp: new PersonPart({ life: true, age: [22, 80], also: (p, c, so) => ours(p, c.w) && notIn('weak')(p, c, so), better: (p) => p.skills.cunning ** 2 }),
  },
  later: {
    old: new PersonPart({ optional: true, also: (p, { w }) => p.id === boss(w, mine(w))?.id && p.id !== me(w).id }),
    word: yard(0), other: yard(1), third: yard(2), small: sum(60),
  },
  doors: {
    telling: (s) => (leads(s.w, mine(s.w)) ? 'five' : sharpEars(s) ? 'odd' : 'plain'),
    count: (s) => (leads(s.w, mine(s.w)) ? 'back' : s.holds(said('weigh:pass')) ? 'failed' : s.holds(said('plain:repeat')) ? 'yours' : s.holds(said('odd:warn')) || s.holds(said('weigh:tell')) ? 'passed' : 'caught'),
  },
  deeds: { gone },
  chapters: {
    // ---------------------------------------------------------------- it's told to him
    plain: {
      stamp: 'THE BACK ROOM', art: 'table', with: ['old', 'sharp'], broken: 'quiet', meets: ['old', 'word'], mood: 'plain', size: 0.3,
      title: 'It goes on Thursday',
      words: `{old.name} asked you to stay behind and help with the chairs. {old.He} has never moved a chair in {old.his} life. There's a truck on Thursday, {old.he} said, out of {word} yard, with something in it that nobody's to know about. {old.He}'s only telling you. {old.He} said that twice, and looked at your tie.\n\n{sharp} was waiting outside in the car with the engine on, and asked what all that had been about.`,
      answers: {
        shut: { say: `"Chairs."`, hint: `It's what you were told to say, more or less.`, does: [new Then('count', [6, 11])], ends: `"Chairs," {sharp} said, and drove for a while. "I did chairs on Monday."` },
        repeat: { say: `"There's a truck on Thursday."`, hint: `{sharp}'s a friend. {sharp.He} would've heard about it anyway.`, does: [new Bond('sharp', 'v2_versions_trust', 5), new Marks('loose', 'yes'), new Then('count', [6, 11])], ends: `You said {word} yard, and {sharp} laughed, and said was it now. You asked what was funny. {sharp.He} said that it was nothing, and that {sharp.he}'d heard it a bit differently.` },
      },
    },
    odd: {
      stamp: 'THE BACK ROOM', art: 'table', with: ['old', 'weak', 'sharp'], broken: 'quiet', meets: ['old', 'word', 'other', 'small'], mood: 'tense', size: 0.5,
      title: 'There hasn\'t been a yard there for years',
      words: `{old.name} asked you to stay behind and help with the chairs. There's a truck on Thursday, {old.he} said, out of {word} yard, with something in it that nobody's to know about. {old.He}'s only telling you.\n\nYou thought about it on the stairs. But {word} yard has been a cinema for years, and {old.he} knows that, because {old.he} did {old.his} courting there. So it isn't a yard. It's a word that belongs to you. Somebody else has been given another one, and {old.he}'ll be sitting in there with a pencil, waiting to hear which of them comes back up the street.\n\nThat's {weak} on the pavement now, looking pleased. Somebody has just told {weak} a secret.`,
      opens: [new Learns('you', 'cunning', 1)],
      answers: {
        keep: { say: `Say nothing to anybody, and go home.`, hint: `You'd pass. Whoever fails would fail without you.`, does: [new Then('count', [6, 11])], ends: `You walked home the long way, and didn't stop for a drink, in case you should enjoy it.` },
        warn: { say: `Tell {weak} to keep {weak.his} mouth shut about chairs.`, hint: `{weak.He} doesn't know that it's a test. If anybody ever heard that you'd said so, you'd have failed it as well.`, does: [new Owes('weak', 'v2_versions_warned', 24), new Marks('warned', 'yes'), new Then('count', [6, 11])], ends: `"What chairs?" {weak.he} said. Then you watched it go in, a bit at a time, like a man reading a telegram. {weak.He} sat down on the kerb. {weak.He}'d been on {weak.his} way to the barber's.` },
        coffee: { say: `Buy {weak} a coffee, and find out what {weak.his} word is.`, hint: `Then you'd have somebody else's name, and you could leave it anywhere.`, cost: 'small', goes: [{ odds: by('cunning', 0.35), does: [new Then('weigh', [1, 2])], ends: `It took one coffee and a piece of the lemon cake. "Out of {other} yard," {weak.he} said, and wiped {weak.his} mouth. "But you never heard it from me."` }, { does: [new Then('count', [6, 11])], ends: `{weak.He} told you all about {weak.his} brother's kidneys. {weak.He} had two pieces of the lemon cake. Either {weak.he}'s cleverer than you thought, or {weak.he} had forgotten the whole thing already.` }] },
        back: { say: `Go back in. "That yard's a cinema."`, hint: `{old.He}'ll like it, or {old.he} won't.`, goes: [{ odds: by('presence', 0.25), does: [new Esteem('old', 'v2_versions_saw', 18), new Bond('old', 'v2_versions_saw', 10), new Standing(6), new Name('cunning', 5), new Then('room', [6, 11])], ends: `{old.He} put the pencil down. "I saw one about a camel there," {old.he} said. "Shut the door." {old.He} has shown you the list. There are five names on it, and five yards, and yours has a tick by it.` }, { does: [new Slight('old', 'v2_versions_spoilt', 8), new Then('count', [6, 11])], ends: `"Is it," {old.he} said. {old.He} asked who else you'd told that to. {old.He} went on asking it, in different ways, until eleven o'clock.` }] },
      },
    },
    weigh: {
      stamp: 'IN YOUR POCKET', art: 'street', with: ['weak', 'old', 'sharp'], broken: 'quiet', mood: 'tense', size: 0.6,
      title: 'You\'ve got somebody else\'s word',
      words: `It's {other} yard. If that gets said in a barber's chair on Wednesday, by anybody at all, then on Thursday it'll be {weak} who said it. {weak.He} has {weak.his} good shoes on, and has gone home to tell nobody, and be proud of it.\n\nYou've got it in your pocket like a man's house key.`,
      answers: {
        drop: { say: `Drop it down a drain.`, hint: `Nobody will ever know that you had it.`, does: [new Name('honour', 3), new Then('count', [5, 9])], ends: `You went to your own barber, and talked about the weather, and he said that you were quiet.` },
        pass: { say: `Leave it at the barber's.`, hint: `{weak.He}'d be finished, one way or the other. {weak.His} chair would be empty.`, does: [new Name('menace', 2), new Name('honour', -6), new Learns('you', 'nerve', 1), new Then('count', [5, 9])], ends: `You didn't even have to say it well. You said that you'd heard something about {other} yard, and that it was probably nothing. The barber went on cutting. In the mirror, he'd stopped blinking.` },
        tell: { say: `Give it back to {weak}. "It's a test. That one's yours."`, hint: `{weak.He}'d owe you for as long as {weak.he} lives.`, does: [new Owes('weak', 'v2_versions_warned', 30), new Bond('weak', 'v2_versions_warned', 10), new Then('count', [5, 9])], ends: `{weak.He} got hold of your sleeve and didn't let go of it for three streets.` },
      },
    },
    room: {
      stamp: 'THE LIST', art: 'door', with: ['old', 'weak', 'sharp'], broken: 'quiet', meets: ['other', 'third'], mood: 'dark', size: 0.7,
      title: '{old} would like to know what you think',
      words: `It came back. A bookmaker had it off a barber, and the barber said {other} yard, and that's {weak}'s. {old.name} has drawn a line under it with a ruler.\n\n"Now look at this one," {old.he} says. {sharp} was given {third} yard, and nobody has breathed a word of it anywhere, and {sharp} is a talker. {sharp.He} has told you what {sharp.he} paid for {sharp.his} teeth. {old} turns the pencil round and round. "One of them can't keep a secret," {old.he} says, "and I think that the other one kept two. What would you do?"`,
      answers: {
        weak: { say: `"It's {weak}'s word. That's what the test was for."`, does: [new Shame('weak', 'v2_versions_named', 14), new Rises('weak', -14), new Deed('gone', 9), new Name('menace', 3)], ends: `{old.He} nodded, because it was simple, and {old.he}'s tired. {sharp} gave a very good talk at the funeral.` },
        sharp: { say: `"Ask {sharp} who {sharp.he} had coffee with."`, hint: `It goes by whether {sharp.he} really did.`, goes: [{ odds: 0.6, does: [new Esteem('old', 'v2_versions_saw', 16), new Standing(8), new Wound('sharp', 'v2_versions_named', 16), new Rises('sharp', -16), new Owes('weak', 'v2_versions_warned', 26), new Name('cunning', 6)], ends: `{sharp} had it all ready, and it was so good that {old} asked to hear it again. It was a different coffee the second time. {weak} will never know how near it was, unless somebody tells {weak.him}.` }, { does: [new Slight('sharp', 'v2_versions_named', 14), new Rises('weak', -8), new Standing(-3)], ends: `{sharp} was so hurt that {sharp.he} cried. {sharp.He}'d been at {sharp.his} mother's all week, and there were four aunts who said so. {old} let everybody off with a shout. {sharp} hasn't sat next to you since.` }] },
        neither: { say: `"I'd tell all five of them that they passed."`, hint: `One of them would know that it wasn't so.`, does: [new Esteem('old', 'v2_versions_saw', 12), new Learns('you', 'acumen', 1), new Standing(4), new Dread('weak', 'v2_versions_passed', 10), new Noise('rackets', -6)], ends: `{old.He} looked at you for some time. On Friday {old.he} told each of them, by themselves, how pleased {old.he} was. Four of them went and had a drink. One of them went home and was sick, and hasn't said a word to a barber since.` },
      },
    },
    caught: {
      stamp: 'ON THE THURSDAY', art: 'table', with: ['old', 'weak'], broken: 'quiet', meets: ['other'], mood: 'dark', size: 0.6,
      title: 'There wasn\'t any truck',
      words: `Everybody was asked for eight o'clock. There wasn't a truck. There were five chairs in a row, and {old.name} had a piece of paper. {old.He} read out five yards, one after the other, and asked each of you to put up a hand for your own, like school.\n\nThe one that had come back up the street was {other} yard. {weak} was looking at the floor. {weak.He} had already put {weak.his} hand up.`,
      answers: {
        nothing: { say: `Say nothing.`, hint: `You passed.`, does: [new Standing(4), new Shame('weak', 'v2_versions_sat', 5), new Rises('weak', -12), new Deed('gone', 14)], ends: `{old.He} told the rest of you that you could go. On the way out somebody asked if anybody was hungry, and it turned out that people were.` },
        speak: { say: `"{weak.He}'s a fool. {weak.He} isn't a rat."`, hint: `You'd be putting your name next to {weak.his}. It goes by your presence.`, goes: [{ odds: by('presence', 0.25), does: [new Owes('weak', 'v2_versions_spoke', 36), new Esteem('old', 'v2_versions_saw', 6), new Name('honour', 4), new Rises('weak', -6)], ends: `{old.He} thought about it with the paper in {old.his} hand. "Then {weak.he}'s your fool," {old.he} said. {weak} drives you everywhere now. You've asked {weak.him} not to talk while {weak.he}'s doing it.` }, { does: [new Owes('weak', 'v2_versions_spoke', 20), new Standing(-6), new Deed('gone', 14)], ends: `"I didn't ask," {old.he} said. {old.He} wasn't even angry. {weak} looked at you when they took {weak.him} out, and nodded, the way that you would to somebody who'd held a door.` }] },
      },
    },
    passed: {
      stamp: 'ON THE THURSDAY', art: 'table', with: ['old', 'weak'], broken: 'quiet', mood: 'light', size: 0.4,
      title: 'Everybody passed',
      words: `{old.name} had a row of chairs, and five yards on a piece of paper, and nothing to do with them. Not one had come back. {old.He} turned the paper over, in case it was on the other side. {old.He} asked if any of you had heard anything, anything at all, and {weak} said "What about?" in a very high voice.\n\n{old.He}'s looking along the row, and {old.he}'s got as far as you.`,
      answers: {
        chairs: { say: `"Do you want these put back?"`, does: [new Standing(2), new Bond('weak', 'v2_versions_warned', 6)], ends: `"No," {old.he} said. "Leave them." {old.He} was still sitting there when you all went, with a pencil, in front of five chairs.` },
        good: { say: `"Then you can trust all of us. That must be a weight off."`, hint: `{old.He}'d know, then. It goes by your presence.`, goes: [{ odds: by('presence', 0.3), does: [new Esteem('old', 'v2_versions_saw', 12), new Standing(5), new Name('cunning', 4)], ends: `{old.He} looked at you, and at {weak}, and at you. Then {old.he} laughed so hard that somebody brought {old.him} water. "Get out," {old.he} said. "All of you. Go and have lunch."` }, { does: [new Slight('old', 'v2_versions_spoilt', 8), new Standing(-3)], ends: `"Trust you with what?" {old.he} said. Nobody had mentioned that it was a secret. Nobody had mentioned anything.` }] },
      },
    },
    failed: {
      stamp: 'ON THE THURSDAY', art: 'table', with: ['old', 'weak'], broken: 'quiet', mood: 'dark', size: 0.7,
      title: 'There were five chairs in a row',
      words: `{old.name} read out five yards from a piece of paper. {weak} put {weak.his} hand up for {weak.his} own, very straight, because {weak.he}'d kept it. {weak.He} had been looking forward to saying so.\n\nThen {old} said where it had been heard. {weak} went through everybody that {weak.he} had spoken to since Monday, out loud, trying to help. {weak.He} got to you, and the lemon cake. {weak.He} stopped there. {weak.He} didn't say it. {weak.He} just looked at you with {weak.his} mouth a bit open.`,
      answers: {
        hold: { say: `Look at the floor.`, hint: `Nobody could ever prove it.`, does: [new Deed('gone', 7), new Standing(6), new Learns('you', 'discretion', 1), (s) => { const w = s.p('sharp'); if (w && free(s.w, w)) new Dread('sharp', 'v2_versions_sat', 12).run(s); }], ends: `There's a chair free now, and some streets that go with it. {sharp} has been very polite to you ever since. {sharp.He} takes {sharp.his} own coffee with {sharp.him} when {sharp.he} comes.` },
        own: { say: `"I had it from {weak.him}, and I dropped it. That's on me."`, hint: `It might cost you your place. It'd be the bravest thing that anybody in that room had ever seen.`, does: [new Standing(-14), new Shame('old', 'v2_versions_spoilt', 6), new Owes('weak', 'v2_versions_spoke', 40), new Name('honour', 12), new Talk(0, 4)], ends: `Nobody breathed. {old.He} folded the paper up smaller and smaller. "You had four people to blame it on," {old.he} said at last. {old.He} has taken two of your streets away. {old.He} has also started asking you to lunch.` },
      },
    },
    yours: {
      stamp: 'ON THE THURSDAY', art: 'table', with: ['old', 'sharp'], broken: 'quiet', meets: ['word'], mood: 'dark', size: 0.7,
      title: 'It was your word that came back',
      words: `There were five chairs in a row. {old.name} read out five yards, and asked where each of you had thought that the truck was. There wasn't a truck. You had {word} yard, and so did a bookmaker on the other side of the river by Tuesday night.\n\nYou'd only told one person, in a car with the engine on. {sharp} is two chairs down, looking very sorry for you.`,
      answers: {
        take: { say: `"I said it. I shouldn't have."`, hint: `You needn't say who to.`, does: [new Standing(-8), new Name('honour', 5), new Learns('you', 'discretion', 2), new Dread('sharp', 'v2_versions_sat', 8)], ends: `"No," {old.he} said, "you shouldn't." It cost you a month's money, and you had to carry all five chairs back by yourself. {sharp} offered to help you with them. You said that you did chairs on Mondays.` },
        name: { say: `"I told {sharp}. Ask {sharp.him} who {sharp.he} told."`, hint: `It's true. It isn't pretty.`, goes: [{ odds: by('presence', 0.2), does: [new Wound('sharp', 'v2_versions_named', 18), new Rises('sharp', -14), new Standing(-3), new Learns('you', 'discretion', 1)], ends: `{sharp} started with "Me?" and went on for much too long. {old} listened to it the way that you'd listen to a car that's going to break down. You were both fined, and {sharp} was fined twice.` }, { does: [new Wound('sharp', 'v2_versions_named', 14), new Standing(-14)], ends: `"So that's two people you've told on," {old.he} said, "and it's only Thursday."` }] },
      },
    },
    quiet: { stamp: 'THE BACK ROOM', art: 'table', title: 'Nobody mentions the truck', mood: 'plain', size: 0.2, words: `Thursday came, and nothing went out of any yard. Somebody had put five chairs in a row, and somebody else has put them back. If it was a test, whoever was marking it has other things to think about.`, answers: { ok: { say: `Leave it.`, does: [new Learns('you', 'discretion', 1)], ends: `You've stopped using that barber, all the same.` } } },

    // ---------------------------------------------------------------- he does the telling
    five: {
      stamp: 'YOUR BACK ROOM', art: 'table', with: ['weak', 'sharp'], broken: 'quiet', meets: ['other', 'third'], mood: 'tense', size: 0.5,
      title: 'Somebody is telling them things',
      words: `Three times this winter somebody across the river has known a thing on the Tuesday that you only said on the Monday. You've been over it in the bath. It has to be one of five.\n\nThere's an old way of finding out. You tell each of them, alone, about a truck on Thursday, and you change one word. {weak} would get {other} yard, and {sharp} would get {third} yard, and three others would get theirs. Then you'd sit with a pencil and wait to see which yard comes back up the street.`,
      answers: {
        five: { say: `Tell all five.`, hint: `You'd know by Thursday. You'd have to do something about it on Friday.`, does: [new Marks('true', (s) => (s.rng.chance(0.5) ? 'weak' : 'sharp')), new Then('count', [6, 10])], ends: `You did it with the chairs, one at a time. They were all so pleased to be told. {sharp} asked you to say it again.` },
        none: { say: `"I'd sooner not know which."`, hint: `You'd stop telling any of them anything. They'd notice.`, does: [new Noise('rackets', -6), new Name('cunning', 1), (s) => { for (const k of ['weak', 'sharp']) new Slight(k, 'v2_versions_cold', 5).run(s); }], ends: `You've started saying things on the Thursday that you want done on the Thursday. It works. They stand about on a Monday, though, like people outside a shut shop.` },
      },
    },
    back: {
      stamp: 'YOUR BACK ROOM', art: 'envelope', with: ['weak', 'sharp'], broken: 'quiet', mood: 'dark', size: 0.8, meets: ['small'],
      title: 'It was {other} yard',
      words: `A bookmaker had it off a barber by Wednesday noon. That's {weak}'s word, and nobody else's in the world. You've drawn a line under it.\n\nThen you looked at the line. {weak} gets {weak.his} hair cut by {weak.his} sister. [true:sharp? And the barber says that whoever it was tipped him a dollar, and {weak} has never tipped anybody.|And {sharp} came by last night without being asked, to say what a shame it was, when you hadn't told {sharp.him} anything yet.]`,
      answers: {
        weak: { say: `Send for {weak}.`, hint: `It's {weak.his} word. It was your own test.`, does: [new Deed('gone', 3)], goes: [{ when: 'true:sharp', does: [new Dread('sharp', 'v2_versions_sat', 6), new Marks('wrong', 'yes'), new Then('again', [70, 120])], ends: `{weak.He} thought that it was about {weak.his} rise. {weak.He} said that {weak.he}'d had coffee with {sharp} on Tuesday, and lemon cake, and that {weak.he}'d never told a soul. You'd already stood up.` }, { does: [new Name('menace', 4), new Talk(2, 2)], ends: `{weak.He} said that {weak.he}'d never told a soul. Then {weak.he} asked if it would make any difference if it was only the once. {sharp} hadn't been told. {sharp.He}'d just guessed, because {sharp.he} does that.` }] },
        sharp: { say: `Send for {sharp}.`, hint: `You'd be saying that somebody took {weak}'s word out of {weak.his} pocket.`, goes: [{ when: 'true:sharp', does: [new Rises('sharp', -30), new Wound('sharp', 'v2_versions_named', 20), new Owes('weak', 'v2_versions_warned', 30), new Name('cunning', 8), new Learns('you', 'cunning', 1), new Talk(4, 4)], ends: `You asked {sharp.him} what sort of cake it was. {sharp.He} said "Lemon" before {sharp.he}'d thought about it. It went very quiet, and {sharp.he} looked at the door, and there was somebody in front of it.` }, { does: [new Wound('sharp', 'v2_versions_named', 18), new Rises('sharp', -6), new Then('again', [70, 120])], ends: `{sharp} listened to all of it. Then {sharp.he} said that {sharp.he}'d only come round because {sharp.he}'d seen your face, and that {sharp.he} was sorry that {sharp.he}'d bothered. You've still got a line under {weak}, and now you've got one through {sharp}.` }] },
        sixth: { say: `Tell a sixth version.`, hint: `Only to {weak}, and only where {sharp} can't have it. It goes by your cunning.`, goes: [{ odds: by('cunning', 0.3), does: [new Learns('you', 'cunning', 1), new Then('sixth', [6, 10])], ends: `You told {weak} in the steam baths, with nobody else there but a man asleep. It was a glover's yard this time. There's never been a glover's yard.` }, { does: [new Then('sixth', [6, 10]), new Marks('muddy', 'yes')], ends: `You told {weak} in the car. It was a glover's yard this time. You think that the window was open.` }] },
      },
    },
    sixth: {
      stamp: 'THE GLOVER\'S YARD', art: 'envelope', with: ['weak', 'sharp'], broken: 'quiet', mood: 'dark', size: 0.7,
      title: 'What came back',
      words: `[true:sharp? Nothing came back. It's been nine days, and nobody anywhere has said a word about a glover. {weak} asks you every morning if the truck got off all right, in a whisper. {sharp} has had coffee with {weak} four times.|It came back on the Friday. The barber's cousin had it, and he'd got the glover's name.]\n\n[muddy:yes? It would be neater if the window had been shut.|There was nobody else there but a man asleep, and you've since had him woken up.]`,
      answers: {
        weak: { say: `"Then it's {weak}."`, goes: [{ when: 'true:sharp', does: [new Deed('gone', 3), new Marks('wrong', 'yes'), new Then('again', [70, 120])], ends: `{sharp} said that you'd had no choice. {sharp.He} said it before anybody had told {sharp.him} what you'd done.` }, { does: [new Deed('gone', 3), new Name('menace', 3), new Talk(3, 3)], ends: `{weak.He} cried, and said that it was only ever to {weak.his} brother-in-law. You had somebody ask the brother-in-law. It was true. He'd been getting ten dollars a time, and he'd kept it all.` }] },
        sharp: { say: `"Then it's {sharp}."`, goes: [{ when: 'true:sharp', does: [new Rises('sharp', -30), new Wound('sharp', 'v2_versions_named', 20), new Owes('weak', 'v2_versions_warned', 30), new Name('cunning', 8), new Talk(5, 5)], ends: `You had {sharp.him} sit in the row of five by {sharp.him}self. You told {sharp.him} that {weak} was as deep as a well, and that {sharp.he}'d brought the wrong bucket. {sharp.He} asked what would happen to {sharp.his} car.` }, { does: [new Wound('sharp', 'v2_versions_named', 16), new Then('again', [70, 120])], ends: `{sharp} asked you to say it again, because {sharp.he} couldn't believe it. On the way out {sharp.he} held the door for {weak}, who was whistling.` }] },
        both: { say: `Send neither of them anywhere, and tell neither of them anything.`, hint: `You'd have two people at your table who don't know why it's gone so quiet.`, does: [new Noise('rackets', -8), (s) => { for (const k of ['weak', 'sharp']) new Slight(k, 'v2_versions_cold', 6).run(s); }, new Learns('you', 'discretion', 1)], ends: `It stopped. You'll never know which. At the Christmas dinner they both laughed at the same thing, and you wrote that down as well.` },
      },
    },
    again: {
      stamp: 'MONDAY', art: 'table', with: ['sharp'], broken: 'quiet', mood: 'dark', size: 0.6,
      title: 'They knew on the Tuesday',
      words: `It's happened again. You said a thing on Monday, to three people, and across the river they had it by Tuesday. [wrong:yes? You'd thought that this was over. There's an empty chair at the table that says so, and {weak.his} hat's still on the hook.|{weak} still comes to lunch, and still whistles.]`,
      answers: {
        out: {
          say: `[wrong:yes? "So it was {sharp}."|"So it was {weak}."]`, hint: `You'd be sure this time.`,
          goes: [{ when: 'wrong:yes', does: [new Rises('sharp', -30), new Wound('sharp', 'v2_versions_named', 20), new Name('menace', 3), new Learns('you', 'acumen', 1)], ends: `{sharp} said that {sharp.he}'d wondered how long it would take you. You had the hat sent home to {weak}'s people. You couldn't think of anything to put in with it.` }, { does: [new Deed('gone', 3), new Learns('you', 'acumen', 1), new Bond('sharp', 'v2_versions_trust', 12)], ends: `You went to see {sharp} first, and said that you'd been wrong. It took you three streets to get it out. {sharp.He} said that it was all right, and that {sharp.he}'d never liked that car.` }],
        },
        live: { say: `Say it all on Thursdays from now on.`, hint: `You'd never have to be sure of anybody again.`, does: [new Noise('rackets', -5), new Learns('you', 'discretion', 1)], ends: `It works very well. Nobody has asked you to help with the chairs in a long time.` },
      },
    },
  },
  after: (s) => TOLD.find(([when]) => s.holds(when))?.[1],
});
