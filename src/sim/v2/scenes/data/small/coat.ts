// The wrong coat. He's come home in somebody else's, with a gun in one pocket and his own address in the other. Two people are waiting on his
// corner for the coat that he usually wears, and the one who was to see it done has got it on. Somebody really hates him, and that's who is
// behind it. And somebody held the wrong coat out for him, who has minded coats for nine years and never mixed up two.
import { Bond, Dread, Esteem, Health, Heat, Learns, Marker, Name, Slight, Wound } from '../../../../cards/results';
import type { Does } from '../../../../cards/results';
import '../../../../cards/family/card';
import type { Stage } from '../../../../cards/stage';
import { atOdds, Close, RING } from '../../../../directors/close';
import { NotePart, PersonPart, PlacePart } from '../../../../directors/parts';
import { reconcile } from '../../../../acts';
import { memoryLine, yearOfDay } from '../../../../text';
import { ensureIndex, getRel, hatred, isAlive, P, remember, skill, type Ctx } from '../../../../world';
import { free, me } from '../../../kit';
import { add, def, gone, inUse, wrote } from '../../../own/state';
import { by, kinFeel, notIn, stranger, sum } from '../../cast';
import { Marks, said, Story, Then } from '../../kit';
import { Dies, Jailed, Talk } from '../../results';

const HATES = 10;
/** What it's about, for whoever wants him dead: the worst thing between them, as it would be told to him. */
const grudge = ({ w }: Ctx, id: number) => {
  const p = P(w, id), m = p && [...(getRel(w, id, me(w).id)?.mems ?? [])].filter((x) => ['wound', 'humiliation', 'betrayal', 'slight'].includes(x.kind)).sort((x, y) => y.w - x.w)[0];
  // a quarrel that happened this year (the one that the story makes up, too) isn't dated as though it were old
  return p && m ? memoryLine(w, p, m, false).split(/(?<=\.) (?=[A-Z])/)[0].replace(` in ${yearOfDay(w.day)}`, yearOfDay(m.day) === yearOfDay(w.day) ? ' not long ago' : ` in ${yearOfDay(w.day)}`) : '';
};
/** What happens to the coat happens to the one that he's really got. */
const coat = (t: string, lost = false) => (s: Stage) => { const x = inUse(s.w, 'coat'); if (x) { if (lost) gone(s.w, x, t); else wrote(s.w, x, t); } };
const keepGun = (s: Stage) => { add(s.w, 'auto', { say: 'It was in the pocket of somebody else\'s coat.' }); };
const shot: Does[] = [new Dies('pro', 'shot', 'lamp', { place: 'on a corner, in somebody else\'s coat' }), coat('it has three holes in it, and the police have it', true)];
const cloak = (a: number, b: number) => new Then('cloak', [a, b]);
const kin = (kind: 'bond' | 'wound', act: string, n: number) => (s: Stage) => kinFeel(s.w, s.p('pro'), s.you, kind, act, n);

export const COAT = new Story('v2_s_coat', {
  name: 'The wrong coat', about: 'You\'ve come home in somebody else\'s coat, and there\'s a gun in the pocket. It needs somebody who really hates you.', small: true,
  years: [1920, 2019], rests: 60, first: 'hour',
  arranges: ({ w }) => {
    const u = me(w), all = [...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => stranger(w, p) && free(w, p) && hatred(w, p.id, u.id) < 60); if (all.some((p) => hatred(w, p.id, u.id) >= HATES)) return;
    const p = all.filter((q) => q.outfitId !== null && q.outfitId !== u.outfitId && ['soldier', 'capo'].includes(q.rank)).sort((x, y) => skill(y, 'presence') - skill(x, 'presence'))[0]; if (p) remember(w, p.id, u.id, { kind: 'humiliation', act: 'slapped_public', w: 20, witnesses: 4, place: 'outside a barber\'s' });
  },
  cast: {
    hater: new PersonPart({ age: [18, 85], also: (p, { w }) => stranger(w, p) && hatred(w, p.id, me(w).id) >= HATES, better: (p, { w }) => hatred(w, p.id, me(w).id) ** 2 }),
    pro: new PersonPart({ life: true, age: [24, 66], also: (p, c, so) => stranger(c.w, p) && p.outfitId !== me(c.w).outfitId && p.houseId !== P(c.w, Number(so.hater))?.houseId && ['associate', 'soldier'].includes(p.rank), better: (p, { w }) => (1 + p.kills) * (p.sex === me(w).sex ? 6 : 1) }),
    // (a part can't be called "wait": begin() uses the name)
    lamp: new PersonPart({ life: true, age: [19, 60], also: (p, c, so) => stranger(c.w, p) && notIn('hater', 'pro')(p, c, so) && p.outfitId !== me(c.w).outfitId && ['associate', 'soldier'].includes(p.rank), better: (p, { w }, so) => (p.outfitId === P(w, Number(so.hater))?.outfitId ? 30 : 1) }),
    check: new PersonPart({ life: false, age: [19, 62], roles: ['clerk', 'idle', 'homemaker', 'seamstress', 'student', 'retired'], also: (p, c, so) => stranger(c.w, p) && ['hater', 'pro', 'lamp'].every((k) => P(c.w, Number(so[k]))?.houseId !== p.houseId) }),
    place: new PlacePart({ also: (v) => v.kind === 'restaurant', better: (v, { w }) => (v.hood === me(w).hood ? 20 : 1) }),
    coat: new NotePart(({ w }) => { const x = inUse(w, 'coat'); return x ? def(x).n : 'grey overcoat'; }),
    why: new NotePart((c, so) => grudge(c, Number(so.hater)) || 'You can\'t think what you did.'),
    fee: sum(150),
  },
  later: {
    friend: new Close([RING.men, RING.siblings, RING.friends, RING.mates], { age: [18, 65], optional: true, never: [atOdds], also: (p, c, so) => notIn('hater', 'pro', 'lamp', 'check')(p, c, so) && p.outfitId !== null && ['associate', 'soldier', 'capo'].includes(p.rank), better: (p) => p.skills.nerve }),
    sarge: new PersonPart({ roles: ['sergeant', 'detective'], optional: true, also: (p, c, so) => notIn('hater')(p, c, so) }),
  },
  chapters: {
    hour: {
      stamp: 'YOUR HALL', art: 'door', mood: 'tense', size: 0.7, title: 'It\'s a heavy one tonight', meets: ['friend'],
      words: [
        `You're home before you find that it isn't your coat. {check.first} held it out for you at {place}, as {check.he} always does, and you put your arms in and said good night. "It's a heavy one tonight," {check.he} said. There's a gun in the left pocket. In the right there's a cloakroom ticket, with a telephone number on the back, and a page from a notebook. "Two on the corner from midnight," it says. "They'll look for a {coat}." The address under it is yours. It's eleven. You'd usually have stayed until they put the chairs up, but the fish was off. So somebody else is out there in your {coat}, with your name in the lining, your keys, and half a packet of peppermints.`,
        `There's a gun in your coat, and you don't remember putting it there. There's a cloakroom ticket too, with a telephone number on the back, and a page from a notebook. "Two on the corner from midnight," it says. "They'll look for a {coat}." The address is yours. The coat isn't. You had it from {check.first}, who minds them at {place}, and who held it out for you, and said, "It's a heavy one tonight." It's eleven. You're only home because the fish was off. So somebody else is walking about in your {coat}, with your name in the lining, your keys, and half a packet of peppermints.`,
      ],
      answers: {
        number: { say: `Ring the number on the ticket, and say nothing.`, hint: `Somebody's sitting next to it. You might know the voice.`, does: [new Marks('knows', 'yes'), new Learns('you', 'cunning', 0.4), new Then('voice')], ends: `It's picked up before it has finished ringing once. "Is it done?" says {hater.name}.` },
        place: { say: `Ring {place}, and ask who's got your coat.`, hint: `If it was you, you'd have gone back for it.`, does: [new Then('swap')], ends: `It's {check.first} who answers. There's a {pro.man} here, {check.he} says, asking for a coat, and {pro.he}'s very upset. "{pro.He} wants to know if you've looked in the pockets."` },
        friend: { say: `Ring {friend}, and have the corner seen to.`, if: 'friend', hint: `{friend.He}'d come. {friend.He}'d bring somebody. The one in your coat would see it from across the road.`, goes: [
          { odds: (s) => Math.min(0.85, 0.3 + (s.p('friend')?.skills.nerve ?? 8) * 0.035), does: [new Marks('how', 'friend'), new Bond('friend', 'v2_coat_rang', 6), new Health('lamp', -30), new Dread('lamp', 'v2_coat_corner', 14), keepGun, coat('Somebody else wore it for a night, and it came back brushed.'), cloak(5, 9)], ends: `{friend.first} comes round the corner at ten past twelve with a milk crate. There are two of them waiting, {lamp.name} and a smaller one, and they're looking the wrong way. It's over in a minute, and it isn't quiet. They'd been hired on the telephone, they say, and told about a {coat}. Across the road somebody in a {coat} turns round, and walks away quite fast.` },
          { does: [new Marks('how', 'friend'), new Bond('friend', 'v2_coat_rang', 6), new Health('friend', -25), new Health('lamp', -15), new Slight('friend', 'v2_coat_hurt', 6), keepGun, coat('Somebody else wore it for a night, and it came back brushed.'), cloak(8, 12)], ends: `{friend.first} goes for the bigger of the two, and it's the small one who has the knife. They get away over a wall. {friend.He} sits in your kitchen while somebody sews up {friend.his} arm. "They kept asking me where my coat was," {friend.he} says.` },
        ] },
        police: { say: `Ring the police, and report a stolen {coat}.`, hint: `They'd look for it. Everybody else is, tonight.`, does: [new Marks('how', 'police'), new Jailed('pro', 0.25, 'stealing a coat'), new Heat(2), new Slight('pro', 'v2_coat_police', 14), keepGun, coat('It spent a week in a cage at the precinct, with a label on.'), cloak(6, 10)], ends: `At ten to twelve two patrolmen meet a {pro.man} called {pro.name} on your corner, in your {coat}, and go through the pockets under the lamp. {lamp.name}, one of the two who were hired for it, is watching for a {coat}, and sees one with a patrolman on each side of it, and goes home. {pro.first} can't say whose coat it is, and doesn't like to say what has become of {pro.his} own.` },
        window: { say: `Ring nobody. Put the light out, and sit by the window.`, hint: `They've been told to look for a {coat}. There's only one of those tonight, and you're not in it.`, does: [...shot, new Marks('how', 'window'), new Learns('you', 'cunning', 0.4), new Then('body')], ends: `At five past twelve somebody comes up the street in your {coat}, to see how it's going. {pro.He} stops under the lamp, and looks for the number of your house. It's three shots, and then it's people running, two one way and the rest of the street the other. {pro.He}'d been eating a peppermint.` },
      },
    },
    voice: {
      stamp: 'TEN PAST ELEVEN', art: 'telephone', mood: 'tense', size: 0.7, title: '"Is it done?"',
      words: `You can hear a clock, and a tap running, and somebody at the other end trying not to breathe. You'd know {hater.first} {hater.last} anywhere. {why} "It's early," {hater.he} says. "Why's it early? Say something, for God's sake." {hater.He} thinks that you're whoever ought to have this coat on. The two who are waiting for you will be at the corner in fifty minutes, and {hater.he}'s the only one who can send them home.`,
      answers: {
        done: { say: `"It's done. Tell them to go home."`, hint: `You'd be dead until the morning. {hater.He}'d sleep well, and then {hater.he}'d go out for a paper.`, does: [new Marks('how', 'done'), new Name('cunning', 5), new Dread('hater', 'v2_coat_done', 22), keepGun, coat('Somebody else wore it for a night, and it came back brushed.'), new Talk(2, 0), cloak(5, 9)], ends: `"Good," {hater.first} says, and then, "Did {you.he} say anything?" You think about it. "{you.He} said the fish was off," you say. In the morning you're at the kiosk before {hater.him}, buying a paper. {hater.He} puts {hater.his} money down, and says good morning, and then sees whom {hater.he} has said it to.` },
        off: { say: `"Call it off. Somebody's talked."`, hint: `{hater.He}'d never know who. {hater.He}'d look at everybody {hater.he} had.`, does: [new Marks('how', 'off'), new Slight('hater', 'v2_coat_talked', 12, 'pro'), new Slight('hater', 'v2_coat_talked', 12, 'lamp'), new Name('cunning', 3), keepGun, coat('Somebody else wore it for a night, and it came back brushed.'), cloak(5, 9)], ends: `There's a crash, which is the tap being turned off by somebody in a hurry. "Who?" says {hater.first}. You put the telephone down. Nobody comes to the corner. By the end of the week {hater.he} has stopped speaking to four people. One is {lamp.name}, who was to have been on your corner.` },
        name: { say: `Say who it is, and that you've got the wrong coat.`, hint: `{hater.He}'d call them off. {hater.He}'d never answer a telephone again.`, does: [new Marks('how', 'name'), new Dread('hater', 'v2_coat_name', 30), new Name('menace', 3), keepGun, coat('Somebody else wore it for a night, and it came back brushed.'), cloak(5, 9)], ends: `You give {hater.him} your full name, and spell the last part. You say that you've got a coat here with a gun in it, and you thought it might be {hater.theirs}, and is {hater.he} cold? The tap runs. At midnight there's nobody on the corner, and at one o'clock there's still nobody, and you eat something.` },
      },
    },
    swap: {
      stamp: 'HALF PAST ELEVEN', art: 'table', mood: 'tense', size: 0.6, title: 'Both hands on the table',
      words: `The chairs are up at {place}. {pro.name} is by the kitchen door in your {coat}, with both hands on the table and your keys between them. There's a peppermint paper next to the keys, folded very small. "I'd like you to know that this has never happened before," {pro.he} says. {pro.He} has been sitting here working it out. {pro.He} was to be on your corner at midnight, to see it done, and it's a {coat} that they've been told to shoot. "They wouldn't have looked," {pro.he} says. "They're not the sort who look." {check.first} is drying glasses, and has dried that one already.`,
      answers: {
        even: { say: `Swap coats, and shake hands.`, hint: `{pro.He}'d send the two of them home. {pro.He}'d owe you for this, if {pro.he}'s the kind who counts.`, does: [new Marks('how', 'even'), new Marker('pro', 'large', 'gave back a coat, and a corner to go home from'), new Bond('pro', 'v2_coat_even', 20), coat('Somebody else wore it for an hour, and had a peppermint.'), new Name('honour', 4), cloak(5, 9)], ends: `You hold the other one for {pro.him}, and {pro.he} holds yours. {pro.He} pats the left pocket, and nods, and is out of the door by ten to twelve. {pro.He} has left you what {pro.he}'d have paid for the peppermints, in small change, in a row.` },
        paid: { say: `Pay {pro.him}, to say that it's done.`, cost: 'fee', booked: 'a man\'s word, and a coat', hint: `Whoever it was would want to hear all about it. {pro.He} could tell you who asked.`, does: [new Marks('how', 'paid'), new Marks('knows', 'yes'), new Dread('hater', 'v2_coat_done', 18), new Name('cunning', 4), coat('Somebody else wore it for an hour, and had a peppermint.'), cloak(5, 9)], ends: `{pro.He} does it from the telephone in the kitchen, with {pro.his} back to you. {pro.He}'s very good. There's a bit where {pro.his} voice goes. "It was {hater.name}," {pro.he} says, when {pro.he}'s put it down. "{hater.He} cried. I don't know what sort of crying." In the morning you say hello to {hater.first} outside a bank.` },
        who: { say: `"Who wants me dead?"`, hint: `There are rules about that. There must be rules about the coat as well.`, goes: [
          { odds: by('presence', 0.3), does: [new Marks('how', 'who'), new Marks('knows', 'yes'), new Esteem('pro', 'v2_coat_asked', 10), new Dread('pro', 'v2_coat_asked', 8), coat('Somebody else wore it for an hour, and had a peppermint.'), cloak(5, 9)], ends: `{pro.He} looks at the gun, which you've put down on your side. Then {pro.he} breathes on the window by the door, and writes in it with one finger, and stands back so that you can see. It says {hater.last}. By the time that you've got your own coat on it has gone. "I never said a word," says {pro.first}.` },
          { does: [new Marks('how', 'even'), new Esteem('pro', 'v2_coat_asked', 6), coat('Somebody else wore it for an hour, and had a peppermint.'), cloak(5, 9)], ends: `"I can't," {pro.he} says. "You see that I can't." {pro.He} does look sorry. {pro.He} gives you your coat, and brushes the shoulders of it, and at ten to twelve {pro.he} goes up to your corner in the other one and sends two people home to bed.` },
        ] },
        walk: { say: `Keep {pro.his} gun, and walk {pro.him} home to your corner.`, hint: `In your coat, in front of you, on the side where the lamps are. {pro.He}'d know by the second lamp.`, does: [...shot, new Marks('how', 'walk'), new Name('menace', 8), new Name('honour', -8), new Then('body')], ends: `{pro.He} has worked it out by the first lamp. "They won't look," {pro.he} says. "No," you say. {pro.He} asks if {pro.he} can have the last peppermint. You stop at the grocer's, in the doorway, and {pro.he} goes on, because you've told {pro.him} to, and under the lamp {pro.he} takes {pro.his} hat off, so that they'd see {pro.his} face. {pro.He} was right about them.` },
      },
    },
    body: {
      stamp: 'SIX IN THE MORNING', art: 'door', mood: 'dark', size: 0.6, title: 'Your name in the lining', meets: ['sarge'],
      words: `[sarge? {sarge.name} of the police is on your step|There's an officer on your step], with a parcel under one arm, and stands and looks at you. "You're dead," says the officer. "I've come to tell your family." It's in the parcel. It's your {coat}, and it has three holes in it, and your name. {pro.name} was in it, with your keys in {pro.his} pocket, a hundred feet from here. "So I'll ask you, then," says the officer. "How did {pro.he} come to have your coat on?"`,
      answers: {
        lent: { say: `"I lent it to {pro.him}. It was raining."`, hint: `It'd be a kindness, and they'd have nobody else to ask. You'd have to go to the funeral.`, does: [new Heat(4), kin('bond', 'v2_coat_lent', 12), new Name('generosity', 3), new Name('honour', -3), cloak(6, 10)], ends: `It's written down. On the Thursday {pro.first}'s people all come up to you, one after another, and tell you that {pro.he} always felt the cold. You say that {pro.he} was no trouble. Somebody gives you a plate of ham.` },
        wrong: { say: `"Ask at {place}. They gave out the wrong one."`, hint: `It's the truth. They'd go and ask {check.first} about it, and so might other people.`, does: [new Marks('named', 'yes'), new Slight('check', 'v2_coat_named', 8), cloak(6, 10)], ends: `The officer writes down {check.first}'s name, and how to spell it, and asks what {check.he}'s like. "Careful," you say, before you've thought.` },
        dead: { say: `"Am I? Then you'd better come in."`, hint: `There'd be breakfast, and nothing else. It'd go by how you did it.`, goes: [
          { odds: by('presence', 0.3), does: [new Talk(3, 0), new Esteem('sarge', 'v2_coat_breakfast', 8), cloak(6, 10)], ends: `The officer has two eggs, and then another one. By the end of it you've heard about {pro.first}'s record, the captain's knees, and a sister in the country. "I never asked you about the coat," says the officer at the door. You say no, and hold out the hat.` },
          { does: [new Heat(10), cloak(6, 10)], ends: `The officer comes in, and doesn't sit, and looks at the hook in the hall, where there's a coat that isn't yours. "Whose is that one?" says the officer.` },
        ] },
      },
    },
    cloak: {
      stamp: 'THE CLOAKROOM', art: 'table', mood: 'plain', size: 0.6, title: [['asked:yes', 'By the door'], 'Nine years'], with: ['check'],
      words: [
        ['asked:yes', `{check.first} goes on brushing your collar, where there isn't anything. {hater.name} is by the door over one coffee, and has been since six, and can see the pair of you in the mirror. You'd better do something with your face. Whatever you say next, it'll be heard, and by the morning it'll have been told to people who weren't here.`],
        `You've had a week to think about it. {check.first} has minded the coats at {place} for nine years. {check.He} once told you, from the weight, that you'd changed your cigars. {check.He} doesn't mix up coats. [how:window,walk? Yours is new, and {check.he} takes it from you with both hands.|You've got your own again, and {check.he} takes it from you with both hands.] "That's better," {check.he} says. Then, to the coat: "{hater.name}'s been in, asking how it came to happen. I said I was tired." [knows:yes? You both look at the ticket.|So that's who it was. {why}] [named:yes? "The police have been too," {check.he} says. "They said that you sent them."|"{hater.He} asked me twice," {check.he} says.][hater? {hater.first} is in again tonight, over one coffee.|]`,
      ],
      answers: {
        shout: { say: `Shout at {check.him} about the coat, in front of everybody.`, hint: `It'd be all over the city that {check.he}'s a fool. Nobody pays to have a fool seen to.`, does: [new Bond('check', 'v2_coat_shouted', 26), new Name('honour', -3), new Marks('safe', 'yes'), new Then('table', [12, 25])], ends: `You do it properly. You do the price of the coat, and what a child of six could manage. {check.He} cries, and {check.he}'s good at it, and they take a week off {check.his} money while you stand there. {hater.first} finishes {hater.his} coffee. When you go {check.he} holds your coat out for you, and doesn't look at you, and you get into it. Two streets away you put your hand in the pocket. There's a full packet of peppermints, to make up the half.` },
        ask: { say: `Let {check.him} brush it, and ask why.`, if: '!asked:yes', hint: `{check.He}'d tell you, quietly. It wouldn't make {check.him} any safer.`, does: [new Marks('asked', 'yes'), new Then('cloak')], ends: `{check.He} finds something on the collar, and brushes it. "I felt it when I hung it up," {check.he} says. "So I looked in the other pocket. There were thirty-eight coats in here that night, and I hold every one of them." Brush. "Out of all of them, three people say good night to me," {check.he} says. "I've counted. You're one."` },
        thank: { say: `Put {fee} in the saucer.`, cost: 'fee', booked: 'the cloakroom', hint: `You'd like {check.him} to have it. So would anybody who was watching you put it there.`, goes: [
          { odds: by('discretion', 0.25, 0.8), does: [new Bond('check', 'v2_coat_saucer', 20), new Name('generosity', 4), new Then('table', [12, 25])], ends: `You put your gloves down on top of it, and leave the gloves. {check.He} rings the bell for the next one. In the spring there's somebody new with the coats, who gives you a ticket and doesn't look up. {check.first} has bought a share in a hat shop, on the other side of the river.` },
          { does: [new Bond('check', 'v2_coat_saucer', 12), new Health('check', -30), new Wound('check', 'v2_coat_stairs', 20, 'hater'), new Then('table', [12, 25])], ends: `In the mirror {hater.first} is counting it as well. On the Friday {check.first} is met on {check.his} own stairs. It's {check.his} left hand. "I can still do it with the one," {check.he} says, when you go to see {check.him}. "They only have to put their arms in."` },
        ] },
        away: { say: `Find {check.him} something else, a long way from here, tonight.`, cost: 'fee', booked: 'a job, and a month\'s rent', hint: `{check.He}'d be safe. {check.He} likes it here, and it'd be you who was turning {check.him} out of it.`, does: [new Marks('gone', 'yes'), new Bond('check', 'v2_coat_away', 14), (s) => { const p = s.p('check'); if (p) { p.role = 'clerk'; p.hood = (p.hood + 7) % s.w.hoods.length; } }, new Learns('check', 'discretion', 1), new Then('table', [12, 25])], ends: `{check.He} puts {check.his} own coat on, which you've never seen. It's thin, and it's too long for {check.him}. "Who'll do yours?" {check.he} says. You hold it for {check.him}, and {check.he} looks round for the ticket.` },
      },
    },
    table: {
      stamp: 'THREE WEEKS LATER', art: 'table', mood: 'tense', size: 0.7, title: 'Good evening', with: ['hater'],
      words: `{hater.name} comes into {place} on a Thursday, with company, and sees you, and it's too late to go out again. [how:paid,who? {hater.He} says good evening. {why} Then there was a {coat}, and now there's this.|{hater.He} says good evening, as though there were nothing between you but a few tables. There's been a {coat}, and now there's this.] {hater.He} gives up {hater.his} own coat at the door, and sits where {hater.he} can see your hands. You've still got the page from the notebook, with your address on it, in {hater.his} writing. The veal's very good tonight. They bring {hater.him} some, and {hater.he} moves it about.`,
      answers: {
        coat: { say: `Have {hater.him} given the wrong coat.`, hint: `The heavy one, or one like it, with the page back in the pocket and the address changed. {hater.He}'d never forgive it, and somebody would have to hold it out.`, does: [new Dread('hater', 'v2_coat_wrong', 34), new Wound('hater', 'v2_coat_wrong_w', 18), new Name('cunning', 6), new Talk(3, 0)], goes: [
          { when: 'gone:yes', ends: `Somebody holds it out for {hater.him}, and {hater.he} gets into it. You see {hater.him} through the glass, on the steps, find that there's something in the left pocket. Then {hater.he} looks in the right. You'd taken some trouble over the seven in {hater.his} house number. {hater.He} stands there while the cabs go by, and doesn't seem to know how to get out of it.` },
          { odds: by('discretion', 0.35, 0.85), ends: `Somebody holds it out for {hater.him}, and {hater.he} gets into it. You see {hater.him} through the glass, on the steps, find that there's something in the left pocket. Then {hater.he} looks in the right. You'd taken some trouble over the seven in {hater.his} house number. {hater.He} stands there while the cabs go by, and doesn't seem to know how to get out of it.` },
          { does: [new Health('check', -30), new Wound('check', 'v2_coat_stairs', 20, 'hater')], ends: `Somebody holds it out for {hater.him}, and {hater.he} gets into it. You see {hater.him} through the glass, on the steps, find that there's something in the left pocket. Then {hater.he} looks in the right. You'd taken some trouble over the seven in {hater.his} house number. {hater.He} stands there while the cabs go by, and doesn't seem to know how to get out of it.\n\nBy Friday {hater.he} has worked out who holds coats. {check.first} is met on {check.his} own stairs, and it's {check.his} left hand.` },
        ] },
        sit: { say: `Take your plate over, and sit down.`, hint: `You'd have to talk about it. It'd go by how you did, and by how long {hater.he} has been carrying it.`, goes: [
          { odds: by('presence', 0.25), does: [(s) => { const p = s.p('hater'); if (p && isAlive(p)) reconcile(s.c, s.you, p, 'over a plate of veal'); }, new Name('honour', 4)], ends: `You say your side of it, and {hater.first} says {hater.theirs}, and there turn out to be two different evenings in it. It takes until they put the chairs up. {hater.He} says that {hater.he}'ll pay for the coat. You ask whether that's yours or the one with the gun in it, and it's the first time that anybody at that table has laughed since the soup.` },
          { does: [new Slight('hater', 'v2_coat_sat', 6)], ends: `{hater.He} hears you out. Then {hater.he} takes your fork off your plate, and wipes it, and gives it back to you. "I wouldn't have missed," {hater.he} says. "If I'd done it myself." {hater.He} leaves the veal.` },
        ] },
        same: { say: `Hire the same two, and send them to {hater.his} corner.`, cost: 'fee', booked: 'two on a corner', hint: `They know the work. They've been told off about it once already.`, goes: [
          { odds: 0.5, does: [new Dies('hater', 'shot', 'lamp', { place: 'on a corner' }), new Heat(12), new Name('menace', 8), (s) => kinFeel(s.w, s.p('hater'), s.you, 'wound', 'v2_coat_corner_kin', 14)], ends: `They look this time. It's a Tuesday. You're at {place} until they put the chairs up, where forty people can see you, and the officer who comes in at one o'clock has to stand and wait while you finish. "What did you have?" says the officer. "The fish," you say.` },
          { does: [new Heat(8), new Wound('hater', 'v2_coat_same', 16), new Name('menace', 3)], ends: `You'd told them that it was a brown coat with a velvet collar. {hater.first} had lent it to {hater.his} doorman. He's all right. He was carrying a dustbin, and he says that it rang like a bell. {hater.first} has gone to stay with cousins, and has written to say that you might at least have had it cleaned.` },
        ] },
        leave: { say: `Say good evening, and enjoy your dinner.`, hint: `{hater.He}'d wonder when. You could let {hater.him} wonder for years.`, does: [new Dread('hater', 'v2_coat_evening', 16), new Learns('you', 'cunning', 0.4)], ends: `{hater.He} has {hater.his} coat brought to the table, and looks in both pockets before {hater.he} puts it on. {hater.He} does that everywhere now. People think that it's money.` },
      },
    },
  },
  memories: {
    v2_coat_rang: '{who} rang {you} at eleven at night in {yr}, about a corner.',
    v2_coat_hurt: '{who} sent {you} to a corner in {yr}, and one of them had a knife.',
    v2_coat_corner: '{who} sent somebody round the corner to {you} with a milk crate, in {yr}.',
    v2_coat_corner_kin: '{who} had asked two people to be on a corner, in {yr}, and everybody knows it.',
    v2_coat_police: '{who} had {you} arrested for stealing a coat in {yr}. {You} would rather it had been anything else.',
    v2_coat_done: '{who} rang {you} up in {yr} to say that it was done, and was at the kiosk the next morning, buying a paper.',
    v2_coat_talked: '{who} may have been the one who talked in {yr}. Somebody did.',
    v2_coat_name: '{who} rang {you} in {yr}, about a coat, and spelt the name.',
    v2_coat_even: '{who} held {your} coat for {you} in {yr}, at ten to twelve, with the gun still in it.',
    v2_coat_asked: '{who} asked {you} a question in {yr} that nobody ought to ask, and put the gun down first.',
    v2_coat_lent: '{who} lent a good coat to somebody in {your} family in {yr}, because it was raining.',
    v2_coat_named: '{who} gave {your} name to the police in {yr}, over a coat.',
    v2_coat_breakfast: '{who} was supposed to be dead in {yr}, and gave {you} eggs.',
    v2_coat_shouted: '{who} called {you} a fool in front of forty people in {yr}. {You} kept the ticket.',
    v2_coat_saucer: '{who} left {you} a good deal in a saucer in {yr}, for a mistake with a coat.',
    v2_coat_stairs: '{who} had {you} met on the stairs in {yr}, over a coat.',
    v2_coat_away: '{who} took {you} away from the coats in {yr}, and held {your} own.',
    v2_coat_wrong: '{who} had {you} given the wrong coat in {yr}. {You} looks in both pockets now.',
    v2_coat_wrong_w: '{who} sent {you} home in {yr} with a page of {your} own writing in the pocket.',
    v2_coat_sat: '{who} came over to {your} table in {yr}, with a plate.',
    v2_coat_same: '{who} sent two people to {your} corner in {yr}, and they were the same two.',
    v2_coat_evening: '{who} wished {you} a good dinner in {yr}, and that was all.',
  },
  after: (s, ending) => {
    const is = (q: string) => s.holds(said(q));
    return is('voice:done') ? 'Somebody was once told on the telephone that {you} was dead, and it was {you} who rang to say so.' : ending === 'coat' ? 'There was somebody who looked in both pockets of a coat for twenty years, wherever they were, and {you} knew why.'
      : is('cloak:shout') ? '{you} called somebody a fool in front of a whole restaurant once, over a coat, and had never been so well looked after.' : is('hour:window') || is('swap:walk') ? 'A policeman came at six one morning to tell {you.his} family that {you} was dead, and {you} answered the door.' : undefined;
  },
});
