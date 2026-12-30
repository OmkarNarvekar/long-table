// Two days of snow. He has gone into the wrong bar to get out of it, and by the time that he's shaken his coat the door won't open. Six of a
// rival's people, one stove, a ham, one bed, and one good story, which {host} tells twice. The second time {host.he} went down for coal in the
// night, and the first time {host.he} never stirred, and that's the whole of the mystery: the burial club's money never left the building,
// because nobody could have. It's in the cellar, behind more coal than {host} says there is. So whoever works out the story is warm as well.
//
// What can be found: the host never stirred (the first telling), the host went down for a bucket (the second), {fall} went to sleep cold and
// woke up warm, and the host always fetches the coal and always comes back with half of one. Nobody ever puts these together for him.
import '../../../cards/family/card';
import { Bond, Dread, Esteem, Gain, Health, Learns, Name, Owes, Shame, Slight, Wound } from '../../../cards/results';
import type { Stage } from '../../../cards/stage';
import { atOdds, Close, kinTo, RING } from '../../../directors/close';
import { NotePart, OutfitPart, PersonPart, PlacePart, SumPart } from '../../../directors/parts';
import type { Cast } from '../../../director';
import { rankValue } from '../../../outfits';
import { memoryLine } from '../../../text';
import type { Venue } from '../../../types';
import { age, closeKin, hatred } from '../../../world';
import { era, free, has, me, P, type Person, type World } from '../../kit';
import { by, single } from '../../scenes/cast';
import { Ends, Gets, Keeps, Moves, Passes, Tally, To, Vigil, type Play, type VigilAnswer } from '../kit';

const pl = (s: Stage) => s as Play, is = (k: string, ...v: string[]) => (s: Stage) => v.includes(String(s.x[k])), at = (...n: number[]) => (s: Stage) => n.includes(pl(s).at);
const SIX = ['cap', 'host', 'fall', 'foe', 'young', 'snore'] as const;

// ---------------------------------------------------------------- who's in there

/** Everybody of theirs who could be sitting in it: about, grown up, and nothing to the player by blood. */
const theirs = (w: World, v: Venue): Person[] => Object.values(w.people).filter((p) => p.outfitId !== null && p.outfitId === v.owner && p.rank !== 'boss' && free(w, p) && age(w, p) >= 19 && age(w, p) < 80 && p.houseId !== me(w).houseId && !closeKin(w, me(w)).includes(p));
const named = (l: Person[]) => new Set(l.map((p) => p.first)).size;
/** One of theirs, and not another with the same name as somebody who is there already. */
const one = (p: Person, w: World, so: Cast) => { const v = w.venues.find((q) => q.id === Number(so.bar)); return !!v && p.outfitId === v.owner && p.rank !== 'boss' && p.houseId !== me(w).houseId && !closeKin(w, me(w)).includes(p) && p.first !== me(w).first && !SIX.some((k) => { const q = P(w, Number(so[k] ?? -1)); return !!q && q.first === p.first; }); };
const wild = (w: World, p: Person) => hatred(w, p.id, me(w).id) + (has(p, 'hotblooded') ? 12 : 0) + (has(p, 'vindictive') ? 6 : 0) + (has(p, 'proud') ? 4 : 0) + 1;

// ---------------------------------------------------------------- what an hour does

/** What {cap} thinks of him by now. It isn't on the page as a number: it's what the last thing that he asks for depends on. */
const thinks = (n: number) => (s: Stage) => { s.x.cred = s.n('cred') + n; };
/** The fire, for this one stretch: built up, or let down. */
const burns = (how: 'high' | 'low') => (s: Stage) => { s.x.fire = how; };
const settles = (how: string) => (s: Stage) => { s.x.sore = how; };
/** He has been down the cellar, or somebody has for him, and there's half a ton of it. */
const plenty = [(s: Stage) => { s.x.found = 'yes'; pl(s).add('coal', 60); }] as const;
const fresh = (s: Stage) => s.x.found !== 'yes', settled = (s: Stage) => ['told', 'given'].includes(String(s.x.tin_)), gone = (s: Stage) => s.n('ham') <= 0;

export const SNOWED = new Vigil('snow', {
  name: 'Two days of snow', about: 'You\'re shut in a rival\'s bar with six of his people, one stove and a ham.',
  cast: {
    bar: new PlacePart({ also: (v, { w }) => ['bar', 'restaurant', 'nightclub', 'social_club'].includes(v.kind) && v.owner !== undefined && v.owner !== me(w).outfitId && !w.outfits[v.owner]?.dissolved && named(theirs(w, v)) >= 7 && theirs(w, v).filter((p) => age(w, p) >= 34).length >= 4 && theirs(w, v).some((p) => single(w, p) && age(w, p) < 42),
      better: (v, { w }) => (v.kind === 'bar' ? 8 : 1) * (1 + (w.outfits[v.owner!]?.grudges?.[me(w).outfitId ?? -1] ?? 0) / 8) }),
    them: new OutfitPart({ also: (o, { w }, so) => w.venues.some((v) => v.id === Number(so.bar) && v.owner === o.id) }),
    foe: new PersonPart({ life: true, age: [21, 70], also: (p, { w }, so) => one(p, w, so), better: (p, { w }) => wild(w, p) ** 2 }),
    young: new PersonPart({ life: true, age: [19, 41], also: (p, { w }, so) => one(p, w, so) && single(w, p), better: (p, { w }) => 60 - age(w, p) }),
    cap: new PersonPart({ life: true, age: [30, 79], also: (p, { w }, so) => one(p, w, so), better: (p, { w }, so) => (w.venues.find((v) => v.id === Number(so.bar))?.manager === p.id ? 90 : 1) * (1 + rankValue(p.rank)) ** 3 }),
    host: new PersonPart({ life: true, age: [34, 79], also: (p, { w }, so) => one(p, w, so), better: (p) => (has(p, 'greedy') || has(p, 'gambler') || has(p, 'drinker') ? 3 : 1) * (['shopkeeper', 'baker', 'clerk'].includes(p.role) ? 6 : 1) }),
    fall: new PersonPart({ life: true, age: [34, 79], also: (p, { w }, so) => one(p, w, so), better: (p) => 1 / (1 + rankValue(p.rank)) ** 2 }),
    snore: new PersonPart({ life: true, age: [24, 79], also: (p, { w }, so) => one(p, w, so), better: (p) => (has(p, 'drinker') || has(p, 'slow') ? 5 : 1) }),
    sis: new Close([RING.siblings, RING.children, RING.nephews, RING.matesSiblings, RING.cousins, RING.matesNephews, RING.grandchildren, RING.friends], { optional: true, age: [19, 48], never: [atOdds, kinTo('young')], also: (p, { w }, so) => { const y = P(w, Number(so.young)); return !!y && single(w, p) && p.sex !== y.sex && Math.abs(p.born - y.born) < 13 * 365 && p.first !== me(w).first && p.outfitId !== y.outfitId && !SIX.some((k) => P(w, Number(so[k]))?.first === p.first); } }),
    club: new SumPart(({ w }) => era(w, 340)), club2: new SumPart(({ w }) => era(w, 510)), round: new SumPart(({ w }) => era(w, 6)),
    deed: new NotePart(({ w }, so) => { const p = P(w, Number(so.foe)), m = p && [...w.rels[`${p.id}>${me(w).id}`]?.mems ?? []].filter((q) => ['wound', 'humiliation', 'slight', 'betrayal'].includes(q.kind)).sort((a, b) => b.w - a.w)[0]; return p && m ? memoryLine(w, p, m, false) : ''; }),
  },
  title: `Two days of snow`, where: `{now}, in {bar}`,
  clock: ['five o\'clock', 'seven o\'clock', 'nine o\'clock', 'eleven at night', 'the small hours', 'breakfast', 'noon', 'three o\'clock', 'six o\'clock', 'ten at night', 'second night', 'first light'], clockTip: 'From the hour that the door stuck to the hour that somebody can dig it out. It\'ll stop on the second morning. Nearly everything that you do in here takes two or three hours, because there\'s nothing else to do with them.',
  gauges: {
    coal: { label: 'Coal', tip: 'What there is to burn. The stove eats some of it whatever you do. It buys warmth, and warm people are easier. When there\'s none left you\'ll have to burn the furniture, and after that there\'s only one another.', start: 54, words: [[0, 'none'], [16, 'dust, and four lumps'], [38, 'the bottom of the scuttle'], [68, 'a scuttle'], [100, 'plenty']] },
    temper: { label: 'Tempers', tip: 'How much more of one another they can stand, and of you. It goes up by itself, a little every hour, and faster when they\'re cold or hungry. If it gets to the top, somebody will hit you, and there\'s nowhere to be hit but here.', start: (s) => (s.x.deed ? 34 : 28), red: ['above', 70], words: [[14, 'nearly friendly'], [34, 'civil'], [54, 'short'], [74, 'very short'], [99, 'somebody\'s going to get hit'], [100, 'gone']] },
  },
  things: {
    queen: { label: 'The queen of hearts', tip: 'She\'s been missing from the pack for two years. There\'s a telephone number written across her, and you know whose it is.' },
    tin: { label: 'A biscuit tin', tip: 'It\'s under your coat, with a good deal of money in it. It rattles if you breathe out.' },
  },
  sets: (s) => { for (const k of ['cap', 'host'] as const) s.comes(s.n(k)); s.x.ham = 8; s.x.cred = 0; s.x.fire = 'mid'; s.x.knew = 'no'; s.x.tin_ = 'no'; s.x.due = 'no'; s.x.sore = 'no'; },
  first: 'start', hub: 'hub',
  hour: (s) => {
    s.add('coal', s.x.fire === 'high' ? -15 : s.x.fire === 'low' ? -3 : -8); s.add('temper', (s.x.fire === 'high' ? -10 : s.x.fire === 'low' ? 9 : 4) + (gone(s) ? 5 : 0) + (s.g('coal') <= 0 ? 6 : 0)); s.x.fire = 'mid';
    if (s.x.carve) s.x.ham = Math.max(0, Math.round((s.n('ham') - (s.x.carve === 'foe' ? 1.3 : 0.7)) * 10) / 10);
    if (s.at === 6 && s.x.found !== 'yes') s.add('coal', 10); if (s.at >= 1) s.comes(s.n('foe')); if (s.at >= 2) { s.comes(s.n('fall')); s.comes(s.n('snore')); } if (s.at >= 4) s.comes(s.n('young'));
  },
  done: (s) => (s.g('temper') >= 100 ? 'eye' : s.g('coal') <= 0 && s.seen('burn') ? 'heap' : undefined),
  beats: {
    start: {
      title: `The wrong bar`, who: 'cap', mood: 'hard',
      words: `You only went in to get out of it. By the time that you've stamped your feet and seen whose bar it is, the door won't open again: it has come off the roof, all of it at once, and it's up to the handle. {cap.name} has the good chair, by the stove. {cap.He} runs this room for {them}, and there hasn't been anybody of yours in it before who wasn't carried. The one with the towel over {host.his} shoulder is {host}, who keeps the bar, and is pleased. It's somebody new.\n\nIt's going to be two nights. If the coal runs out you'll all be cold. If their tempers do, somebody will hit you, and there's nowhere to go afterwards. But {cap} can't get up and leave either. If {cap.he}'s still talking to you when they dig that door out, you could ask {cap.him} for something, and {cap.he} might say yes.`,
      says: { who: 'cap', t: `Well, you can't stay. And you can't go. Sit down where I can see you.` }, noise: 'slam',
      answers: {
        round: { say: `"I'll buy everybody a drink."`, cost: 'round', booked: 'a round, for six people who don\'t like you', hint: `It'd warm them. They'd want to know what you were after.`, does: [new Moves('temper', -10), new Passes()], ends: `They drink it. {cap} holds {cap.his} up to the light first, and so does everybody else. "What's all this for?" says somebody at the back.` },
        coal: { say: `"How are you off for coal?"`, hint: `You'd be a guest who counts things. Some people like that better than others.`, does: [new Moves('coal', 8), new Keeps('asked', 'yes'), thinks(1), new Passes()], ends: `"That scuttle, and the same again," says {host}, quickly. "I'll do the coal. Nobody else needs to go down there. The third step's gone." {cap} looks at you with a little more interest, and moves {cap.his} feet so that you can get by.` },
        door: { say: `Try the door again.`, hint: `They'd enjoy it. You'd look a fool, and a fool isn't anybody's enemy.`, does: [new Moves('temper', -6), thinks(-1), new Passes()], ends: `You put your shoulder to it. It gives half an inch, and a neat slice of snow comes in and lies down on the mat. "There's one shovel," says {host}. "It's outside." They let you have another go before they tell you that it opens inwards.` },
      },
    },
    ham: {
      at: 1, now: true, title: `A ham`, who: 'foe', mood: 'hard',
      words: `There isn't anything in the kitchen except mustard and a ham. It's a good big one, and it was for somebody's wedding. It has to do seven people for two days, and everybody has done that sum without being asked to.\n\nThe one who has picked up the knife is {foe.name}. You can't mistake {foe}: {foe.he} has a red scarf on, wound twice round, and hasn't taken {foe.his} eyes off you since you came in. [deed? You know why. So does everybody.|It might only be how {foe.he} looks at things.]`,
      says: { who: 'foe', t: `I'll do it. I know how I want it.` },
      answers: {
        foe: { say: `Let {foe} carve.`, hint: `It'd put {foe.him} in a good mood. {foe.He} cuts like somebody who thinks that it'll stop by morning.`, does: [new Keeps('carve', 'foe'), new Moves('temper', -13), new Passes()], ends: `You could sole a boot with them. Everybody has two, and says what a good ham it is, and {foe} is a different person, nearly. There's a surprising amount of plate showing.` },
        you: { say: `Hold out your hand for the knife.`, hint: `You'd make it last. You'd have to get it off {foe.him} first, in front of people.`, why: 'Your nerve.', goes: [
          { odds: by('nerve', 0.35), does: [new Keeps('carve', 'you'), thinks(2), new Slight('foe', 'v2_snow_knife', 5), new Moves('temper', 3), new Passes()], ends: `It's a long time to stand there with your hand out. Then you've got the knife, and {foe} hasn't. You cut it so that you can see the stove through it, and give yourself the last piece, and it's the smallest. {cap} watched where the big ones went.` },
          { does: [new Keeps('carve', 'foe'), new Moves('temper', 9), new Passes()], ends: `"Would you give you a knife?" says {foe}, to the room, and the room thinks that it's very good. {foe.He} carves. {foe.He} does yours last, and it's mostly string.` } ] },
        fall: { say: `"Let the one by the door do it."`, hint: `There's somebody over there on a crate, a long way from the stove. Nobody has said who it is.`, does: [new Keeps('carve', 'fall'), new Bond('fall', 'v2_snow_carve', 10), thinks(-1), new Moves('temper', 6), new Passes()], ends: `It goes quiet. "{fall}?" says {foe}. "You want to give that to {fall}? You'd better count it first." But {fall} has got up, and wiped {fall.his} hands, and taken the knife, and it turns out that {fall.he}'s an artist. Seven plates, and you couldn't get a hair between them. {fall.He} goes back to the crate with {fall.his} own.` },
      },
    },
    tale: {
      at: 2, now: true, title: `The last time that it snowed like this`, who: 'host', mood: 'warm',
      words: `{host} has been waiting for somebody who hasn't heard it. The whole street used to pay into a burial club, and the money was kept here, in a biscuit tin, on the shelf over the bar: {club}. Four of them were snowed in. "{cap} had the bed," says {host}. "I was on the bar, with a coat over me, and I never stirred until it was light. And {fall} was in that chair, with the tin over {fall.his} head." In the morning there was {fall}, and a shelf. Nobody had been out, because nobody could have been. They went through {fall.his} pockets, and the mattress, and a sack of flour.\n\nEverybody laughs at the flour. {fall} is on the crate, by the door, where the draught is, and is doing something to a bootlace.`,
      says: { who: 'host', t: `And do you know, we never found a cent of it?` },
      answers: {
        laugh: { say: `Laugh. It's a good story.`, hint: `They'd like you for it. All but one of them.`, does: [new Moves('temper', -10), new Slight('fall', 'v2_snow_laughed', 6), (s) => told1(s), new Passes()], ends: `It's the flour that does it. {snore.name}, who's the size of a wardrobe and hasn't slept since Wednesday, laughs a good while after everybody else has finished. {snore.He} dropped off in the middle, and only heard the end.` },
        fall: { say: `"What does {fall} say about it?"`, hint: `It isn't done, you'd think, from how they're looking at their drinks.`, does: [new Bond('fall', 'v2_snow_asked', 9), new Moves('temper', 6), (s) => told1(s), new Passes()], ends: `They all look at the crate. "I say what I said then," says {fall}, and gets the lace through the hole. {snore.name}, who's the size of a wardrobe, wakes up and asks what's happened. {snore.He} has missed the whole of it.` },
        cap: { say: `"And you kept {fall.him} on?"`, hint: `You'd say it to {cap}. {cap.He}'d have to think of a reason.`, does: [thinks(1), new Moves('temper', 3), (s) => { told1(s); pl(s).note('{one} had given {one.his} word for {fall}, before the tin went.', s.n('cap')); s.x.vouched = 'yes'; }, new Passes()], ends: `"I'd given my word for {fall.him}," says {cap}. "What was I going to do, take it back?" {cap.He} says it to the stove. {snore.name}, who's the size of a wardrobe, has been asleep with {snore.his} mouth open since the word "burial".` },
      },
    },
    bed: {
      at: 3, now: true, title: `One bed`, who: 'snore', mood: 'uneasy',
      words: `There's one bed, up the back stairs, with a quilt on it and a door that shuts. {cap} hasn't said that it's {cap.theirs}, because {cap.he} has never had to. {fall} hasn't said anything, because {fall.he}'s going to sleep on a crate. But {snore}'s been up since Wednesday, and has begun to lean, and everybody else has moved out of the way of where {snore.he}'s going to go.\n\n"You're company," {host} says to you. "You choose." It isn't kindness. They all want to see who you'd offend.`,
      says: { who: 'snore', t: `I ought to tell you all that I snore.` },
      answers: {
        snore: { say: `"{snore}. Before it lands on somebody."`, hint: `There's a door, and it shuts. And you may want somebody that size in one piece on the second morning.`, does: [new Keeps('bed', 'snore'), new Bond('snore', 'v2_snow_bed', 9), new Moves('temper', -4), new Passes()], ends: `It takes three of you to get {snore.him} round the turn of the stairs. Then it begins. It comes through the ceiling, and it isn't loud down here, only regular, like something being delivered. {cap} says nothing about the bed. {cap.He} says it twice.` },
        cap: { say: `"{cap}, naturally."`, hint: `It's {cap.his} by rights, and {cap.he}'d remember who said so. The rest of you would have {snore}.`, does: [new Keeps('bed', 'cap'), thinks(3), new Moves('temper', 12), new Passes()], ends: `{cap} goes up, slowly, like somebody who'd have gone anyhow. Then {snore} lies down on the floor. By one o'clock {foe} has stuffed bread in {foe.his} ears. By two it's come out again, and {foe.he}'s sitting up with the lamp lit, and wants to know whose idea that was.` },
        fall: { say: `"{fall}. There's ice on that wall."`, hint: `You'd make one friend by it, and it's the one that nobody wants.`, does: [new Keeps('bed', 'fall'), thinks(-2), new Bond('fall', 'v2_snow_bed', 14), new Moves('temper', 12), new Passes()], ends: `"Me?" says {fall}. "What for?" {fall.He} goes up in the end, with {fall.his} boots in {fall.his} hand. "I'd go through the mattress in the morning," says {foe}. {snore} is asleep before anybody can laugh at it, and after that there isn't any use in talking.` },
        you: { say: `Go up yourself, and shut the door.`, hint: `You'd sleep. They'd have the whole night to discuss it.`, hard: true, sure: `Six people would hear the key turn.`, does: [new Keeps('bed', 'you'), new Health('you', 3), thinks(-2), new Moves('temper', 18), new Passes()], ends: `It's a wonderful bed. Somebody has put a brick in it. You can hear them through the floor until two or three, and it's all one word, and it's your name.` },
      },
    },
    phone: {
      at: 5, now: true, title: `The line's back`, who: 'young', mood: 'uneasy', noise: 'phone',
      words: `At breakfast, which is ham, the telephone on the wall rings once by itself, and everybody stands up. The girl at the exchange says that the line's back, and it won't be for long, and it's one call for one house.\n\nThe nearest to it is {young.name}. You've hardly noticed {young}, in a corner, with a good clean collar, who's laughed when the others laughed. {young.He}'s got the receiver against {young.his} chest now. {young.He} looks at {cap}, and {cap} looks at you, because it was {cap.his} turn to choose something and {cap.he} has seen a way out of it.`,
      says: { who: 'young', t: `I'd only be a minute. It's only to say that I'm not dead.` },
      answers: {
        home: { say: `Ring your {sis.kin}, {sis}.`, if: 'sis', hint: `Somebody ought to know where you are. The others would have to go without.`, does: [new Keeps('knew', 'yes'), new Moves('temper', 6), (s) => pl(s).note('{sis} knew that {one} was here, and didn\'t say how.', s.n('young')), new Passes()], ends: `You say where you are. {sis} doesn't ask if you're all right. {sis.He} asks if {young} has got {young.his} scarf. Then neither of you says anything, and it isn't the snow on the line. When you hang up, {young} is taking a great interest in the window, and the window's been white since yesterday.` },
        young: { say: `"Let {young} have it."`, hint: `One minute, out of the only hour that it works. The rest would sulk.`, does: [(s) => { if (s.there('sis')) { s.x.knew = 'yes'; pl(s).note('{one} asked for your {sis.kin}\'s number, and didn\'t have to look it up.', s.n('young')); } }, new Owes('young', 'v2_snow_call', 12), new Moves('temper', 7), new Passes()], ends: [['sis', `{young} turns {young.his} back, and tells the exchange the number very quietly. It's a small room. It's {sis}'s number, your {sis.kin}'s, and {young.he} has it by heart. "It's me," {young.he} says. "No, I've got it on." When {young.he} turns round you're the first thing that {young.he} sees.`], `{young} tells the exchange the number, and says "It's me", and after that {young.he} only listens. It goes on until the line goes. Then {young.he} thanks the telephone, and hangs it up, and there isn't one of you who can think of anything rude to say.`] },
        cap: { say: `"{cap} will have people wondering."`, hint: `It's {cap.his} room. {cap.He}'d have to say who was in it.`, does: [thinks(2), new Moves('temper', -5), new Passes()], ends: `{cap} rings {them.boss}. "Six of us," {cap.he} says, "and one of theirs. No. No, on their own two feet. We're giving them ham." There's a long quack at the other end. "I can't throw anybody out," says {cap}. "I'd have to dig a hole first."` },
        ours: { say: `Ring your own people, and tell them where you are.`, if: ['an outfit', 'men who answer to him'], hint: `They'd be outside on the second morning, with shovels, and it wouldn't only be shovels. Everybody can hear you.`, does: [new Keeps('called', 'yes'), thinks(-2), new Moves('temper', 14), new Passes()], ends: `You say the name of the street and the name of the bar, and that you're quite well. You say "quite well" again, slower. {foe} has stopped chewing. "That was nice," says {cap}, when you've hung up. "Now we've all got something to look forward to."` },
      },
    },
    hub: {
      title: [[at(4), `Somebody's awake`], [at(6), `It hasn't stopped`], [at(8), `Lamps`], [at(9), `Not yet`], [at(10), `The second night`], `{Now}`],
      words: [
        [(s) => at(4)(s) && s.x.bed === 'snore', `It's gone three. Overhead {snore} is going up and down like a pump. Down here it's the stove, and people's feet, and somebody's stomach. {host} is up on the bar, with a coat over {host.him}, and says that {host.he} always sleeps like a stone. {host.His} eyes are open.`],
        [(s) => at(4)(s) && s.x.bed === 'you', `You wake up warm, in the middle of the night, and know that you'd better go down. When you do there's a place left by the stove. It's a very small one, and they watch you fold yourself into it.`],
        [at(4), `It's gone three. {snore} is lying on {snore.his} back, by the stove, with {snore.his} hands folded, and the glasses on the shelf are answering {snore.him}. Six people are listening to it. {foe} has asked twice how thick the snow is, and if a person could be left in it.`],
        [(s) => at(6)(s) && pl(s).g('coal') < 30, `The window's white to the second pane, and the light's coming down through it from the top, like being in a bottle. {host} goes down for coal, and is gone a while, and comes up black to the elbows with half a scuttle. "That's about it," {host.he} says. {fall} has {fall.his} hands up {fall.his} own sleeves.`],
        [at(6), `The window's white to the second pane, and the light comes in over the top of it, like being in a bottle. [carve:foe? The ham has got a waist.|The ham's holding up. Somebody has said grace over it, and wasn't laughing.] {host} goes down for coal, and won't have help, and comes up black to the elbows with half a scuttle.`],
        [(s) => at(8)(s) && gone(s), `There's a bone. {foe} has it, and is going round it with a penknife, and offers it to people. The snow's over the top of the window now, and somebody has lit a second lamp and somebody else has put it out. {cap} says that in {cap.his} opinion a ham ought to be cut thin.`],
        [at(8), `The snow's over the top of the window. {young} has written a name in the steam, and rubbed it out with {young.his} elbow. {cap} and {foe} have had words about whether a door that opens inwards is better than a door that opens outwards, and neither of them's speaking.`],
        [at(9), `They've started going to bed, in the sense that they've stopped getting up. {snore}'s awake, for once, and is asking what day it is, and has been given three answers.`],
        [(s) => at(10)(s) && s.x.tin_ === 'told', `{fall}'s asleep by the stove, with {fall.his} boots off, and has the whole of the warm side. Everybody walks round {fall.him}. {host} is on the crate, and it's a good deal colder over there than {host.he} has been saying it was.`],
        [at(10), `It's stopped. There was a noise before, and you'd all forgotten that it was one, and now that it isn't there it has woken everybody up. They're lying about on the floor, listening for it. In the morning somebody will have to dig. {cap} is in the good chair, with {cap.his} eyes open.`],
        `The stove ticks. Everybody has told everybody else what they'd be doing if they weren't here, and it sounded better the first time.`],
      answers: (s) => ({
        ...(!s.seen('by_fall') && !settled(s) ? { fall: { say: `Take the cold end of the room, by {fall}.`, hint: `{fall.He} went to sleep one night with a tin over {fall.his} head. You'd be cold, and they'd see where you sat.`, does: [new To('by_fall')] } } : {}),
        ...(!s.seen('by_cap') ? { cap: { say: `Pull up a stool next to {cap}.`, hint: `{cap.He} must want something. Everybody does, by now.`, does: [new To('by_cap')] } } : {}),
        ...(!s.seen('cards') ? { cards: { say: `Sit in with {foe} and {young}, at cards.`, hint: `There's a card missing. It hasn't stopped them.`, does: [new To('cards')] } } : {}),
        ...(s.x.found !== 'yes' ? { cellar: { say: `Take the scuttle, and go down for the coal yourself.`, hint: `{host} always goes. {host.He} sits where {host.he} can see the stairs.`, why: 'Your discretion, how closely {host} is watching you, and whether you\'ve heard enough about that other night to pick your moment.', goes: [
          { odds: (q) => by('discretion', 0.02, 0.6)(q) + (q.x.warm === 'yes' ? 0.24 : 0) - (q.x.asked === 'yes' ? 0.1 : 0), does: [new Keeps('way', 'alone'), new Moves('temper', 4), new To('cellar')], ends: `You've got the scuttle and you're on the stairs before {host} has {host.his} boots on. "I'll do that," {host.he} says. "I always do that." You can hear {host.him} looking for the other one.` },
          { does: [new Moves('coal', 12), new Moves('temper', 7), new Passes()], ends: [`{host} is at the top of the stairs before you are, and takes the scuttle out of your hand. "You're company," {host.he} says. "Company sits down." {host.He}'s gone for a good quarter of an hour. {host.He} comes back with half of one.`, `"The third step," says {host}, and has you by the sleeve. {host.He} goes down {host.self}. You can hear {host.him} moving coal about for a good deal longer than it takes to fill half a scuttle, which is what {host.he} brings.`] } ] } } : {}),
        ...(s.g('coal') >= 16 ? { high: { say: `Build the stove up until they take their coats off.`, hint: `They'd be better company. It'd cost twice the coal.`, does: [burns('high'), new Passes()], ends: [`First it's coats, and then collars. {foe} takes the scarf off, and has a neck like anybody else. Somebody starts to sing, and forgets the second verse, and is given it by {fall}, from right over by the door.`, `The pipe goes red as far as the bend. {snore}'s socks begin to steam. For a couple of hours nobody says anything unkind, and then it has to be fed again, and there's that much less to feed it with.`] } } : {}),
        low: { say: `"We'd better let it die down."`, hint: `It'd save most of what there is. You'd be the one who said so.`, does: [burns('low'), thinks(1), new Passes()], ends: [`You sit there and watch it go from yellow to red. "It's all right for you," somebody says. "You've got a vest."`, `They let it down. {foe} breathes out, to show everybody what it looks like. {cap} nods, though, and turns up {cap.his} collar.`, `The corners go first. People who haven't been speaking find that they've got their backs together.`] },
        ...(!s.seen('hub:joke') ? { joke: { say: `Tell them one against yourself.`, hint: `It'd be all round the city by the end of the week. It might be worth it.`, why: 'Your presence.', goes: [
          { odds: by('presence', 0.4), does: [new Moves('temper', -18), thinks(1), new Passes()], ends: `You tell them about the time that you went to the wrong funeral, and were so upset that the family moved you up to the front. {foe} doesn't laugh. {foe.He} goes and stands in the kitchen until {foe.he}'s finished not laughing, and comes back with {foe.his} eyes wet.` },
          { does: [new Moves('temper', 5), new Passes()], ends: `You get to the end of it. "And then what?" says {snore}.` } ] } } : {}),
      }),
    },
    by_fall: {
      title: `The crate`, who: 'fall', mood: 'calm',
      words: `{fall} moves over, and gives you the half that hasn't got a nail in it. There's ice on the inside of the wall here, with a cigarette end in it. {fall.He} doesn't talk for a time, and then {fall.he} does, and keeps {fall.his} voice down, though they've all heard it.\n\n{fall.He} paid it back. It took years. It was so much every Friday, over that bar, to {host}, who kept the club's book. They let {fall.him} go on coming in here, and that's something. But if {fall.he} goes near the shelf, people put a hand on their glass.`,
      says: { who: 'fall', t: `I've been over it more than any of them. I went to sleep cold, and I woke up warm. That's all I can tell you about it.` },
      answers: {
        did: { say: `"Did you take it?"`, hint: `They all think that they know. It may be a long time since anybody asked.`, does: [new Bond('fall', 'v2_snow_asked', 12), warm, new Passes()], ends: `"I've wondered," says {fall}. "I've looked in all the places where I'd have put it."` },
        warm: { say: `"Warm?"`, hint: `It's an odd thing to remember.`, does: [new Bond('fall', 'v2_snow_asked', 8), warm, new Learns('you', 'cunning', 0.2), new Passes()], ends: `"As toast. I thought, that's nice. And then I looked up." {fall.He} pulls the sack closer round {fall.his} knees. Over on the bar {host} has begun to whistle.` },
        move: { say: `Pick up the crate, and put it by the stove.`, hint: `There'd be an argument. You'd be on the wrong side of it, with {fall}.`, does: [new Bond('fall', 'v2_snow_crate', 18), warm, thinks(-1), (s) => { s.x.moved = 'yes'; }, new Moves('temper', 13), new Passes()], ends: `{fall} doesn't want to. You've got it halfway across the floor, with {fall.him} walking behind it, before {foe} says, "Not next to me." So it goes next to you. {fall.He} holds {fall.his} hands out to the stove and says that {fall.he} can only stay a minute.` },
      },
    },
    by_cap: {
      title: `What everybody wants`, who: 'cap', mood: 'wary',
      words: `{cap} watches you sit down. {cap.He} says that there are six people in this room, and that every one of them has sat on that stool since it began, and wanted something. {foe} wants to put you out in the snow. {snore} wants breakfast. [found:yes? {host} wants a word with {cap.him}, and then says that it doesn't matter.|{host} wants everybody to stop offering to help with the coal.] {young} wants a word with {cap.him} in private, and keeps going red, and going away again.\n\n[an outfit? It's no secret what's the matter between your people and {cap.his}. There's enough of it for both sides, and nobody has kept the first page.|You aren't in anybody's outfit. {cap.He} says that it makes you worse, because there's nobody to complain to.]`,
      says: { who: 'cap', t: `So what's yours?` },
      answers: {
        none: { say: `"I want it to stop snowing."`, hint: `{cap.He}'s been saying no all day. It'd leave {cap.him} with one over.`, does: [thinks(3), new Passes()], ends: `{cap} thinks about it, and can't find anything the matter with it. {cap.He} gets out a bottle that wasn't there when the others were asking. "Ask me when the door's open," {cap.he} says. "I'll know what you're like by then."` },
        price: { say: `"What would it take, for us to leave one another alone?"`, hint: `You'd know what to ask for, when it's time to ask. {cap.He} mightn't care for it, with no way out.`, does: [thinks(1), new Keeps('priced', 'yes'), new Moves('temper', 3), new Passes(), (s) => pl(s).note('{one} says to ask when the door\'s open. {one.He}\'ll have made up {one.his} mind what you\'re like.', s.n('cap'))], ends: `"More than two days," says {cap}. But {cap.he} tells you about it all the same, and it takes a couple of hours, and it's odd to hear it from this end. There's a bit in it with you in it, and you come out of it very badly. "Ask me when the door's open," says {cap}.` },
        fall: { say: `"I want to know why {fall} sits over there."`, hint: `It's none of your business.`, does: [new Moves('temper', 4), (s) => pl(s).note('{one} had given {one.his} word for {fall}, before the tin went.', s.n('cap')), new Keeps('vouched', 'yes'), new Passes()], ends: `"Because I'd given my word for {fall.him}," says {cap}. "The week before. I stood up in front of that whole street." {cap.He} has been looking at the good chair's other arm, where there's room for another chair. "We came up together. You wouldn't think so."` },
      },
    },
    cards: {
      title: `Fifty-one`, who: 'foe', mood: 'wary',
      words: `They've played with fifty-one cards for two years, because the queen of hearts has gone. There's a beer mat instead. Everybody can see who's got it, so nobody ever plays hearts, and whoever comes in new loses by it. They play for matches. {foe} has the most, and explains about the beer mat to you afterwards.\n\n{young} plays with {young.his} coat buttoned up to the neck. {young.He}'s the only one who's cold. When {foe} said "queen", {young.he} put a hand flat on {young.his} chest, on the left, and left it there.`,
      says: { who: 'foe', t: `It's {round} the box. I forgot to say that, did I?` },
      answers: {
        lose: { say: `Lose to {foe}, and take your time about it.`, cost: 'round', booked: 'matches', hint: `{foe.He}'s very fond of winning. It might be cheaper than the other thing.`, does: [new Moves('temper', -15), new Passes()], ends: `It's hard work, because {foe} is terrible. {foe.He} explains to you where you went wrong. {foe.He} does it kindly. {foe.He} gets quite hoarse.` },
        win: { say: `Win.`, hint: `With fifty-one, whoever counts has them all by the third hand. {foe} wouldn't take it well.`, why: 'Your cunning.', goes: [
          { odds: by('cunning', 0.4), does: [new Gain('round', 1), new Slight('foe', 'v2_snow_cards', 5), thinks(2), new Moves('temper', 7), new Passes()], ends: `You take every match on the table, and then {foe} turns out {foe.his} pockets, and you have those as well. {cap} has come over to look. "You might leave us some," {cap.he} says. "We've got to light the stove."` },
          { does: [new Moves('temper', -5), new Passes()], ends: `You've counted them perfectly, and you've counted the beer mat as well. {foe} is good about it, for {foe.him}. {foe.He} only mentions it four times.` } ] },
        queen: { say: `"{young}. What have you got in there?"`, hint: `{young.He}'s keeping something warm.`, does: [new Moves('temper', 4), (s) => { if (s.there('sis')) { s.x.knew = 'yes'; pl(s).gets('queen'); pl(s).note('{one} has had the queen of hearts next to {one.his} chest for two years, with {sis}\'s number on it.', s.n('young')); } }, new Slight('young', 'v2_snow_queen', 4), new Passes()], ends: [['sis', `It's the queen. She's gone soft at the corners. "Two years!" says {foe}, and would like to hit {young.him}, and there's no room to swing. But you've picked it up, and there's a telephone number written across her, and it's {sis}'s. Your {sis.kin} {sis}'s. {young} has seen you read it. You put her in your own pocket, face in.`], `It's the queen. She's gone soft at the corners, and there's a telephone number written across her. "Two years!" says {foe}. {young} says that {young.he} never rang it. {young.He} kept meaning to. They let {young.him} have her back, in the end, and go on with the beer mat.`] },
      },
    },
    again: {
      at: 7, now: true, if: (s) => !['told', 'given'].includes(String(s.x.tin_)), title: `The last time that it snowed like this`, who: 'host', mood: (s) => (s.x.found === 'yes' ? 'uneasy' : 'warm'),
      words: [[is('found', 'yes'), `{snore} slept through it, and wants to hear. {host} says that it isn't much of a story. "It's a wonderful story!" says {foe}. "Do the flour!" So {host} stands there with the towel, and does it. {host.He} doesn't look at you, and does it so hard that everybody else turns round to see what you've got on you.\n\nThere was a tin, {host.he} says, and it went. The bed isn't in it, and nor is the bar, nor who slept where, and it's over before {snore} has found {snore.his} glasses. {fall} has looked up. {fall.He} has heard it a great many times, and {fall.he} knows how long it is.`], `{snore} slept through it, and wants to hear. So {host} gives it to {snore.him} from the beginning: the club, the shelf, the tin. It's {club2} by now. {cap} had the bed. They turned out {fall}'s pockets, and the mattress, and the flour, and there's a chimney in it today as well. "And cold!" says {host}. "You don't know what cold is. The stove was out by three. I went down for a bucket myself, and I came back up past {fall}, sitting there with {fall.his} mouth open, and the tin over {fall.his} head, as safe as houses."\n\n{snore} thinks that it's a wonderful story. Everybody laughs at the flour. It isn't quite the same laugh, and {fall} hasn't looked up.`],
      says: { who: 'host', t: [[is('found', 'yes'), `So. That was that.`], `And we never found a cent of it!`] },
      answers: {
        help: { say: `Tell the rest of it for {host.him}.`, if: is('found', 'yes'), hint: `The bed, the bar, the flour. Somebody will have to, or they'll all begin to wonder.`, does: [new Owes('host', 'v2_snow_rest', 10), new Slight('fall', 'v2_snow_laughed', 5), new Name('cunning', 2), new Moves('temper', -8), new Passes()], ends: `You do the flour, and you do it well, and {snore} cries with laughing. {host} has gone to see to something in the kitchen. {fall} claps, at the end, twice.` },
        sum: { say: `"Last night it was {club}."`, if: fresh, hint: `It has grown a good deal since last night.`, does: [new Moves('temper', -4), (s) => told2(s), new Passes()], ends: `Everybody's very pleased, and {host} most of all. "Was it?" {host.he} says. "Well, there's been interest." {host.He} goes off to see to the coal, and laughs all the way down the stairs, and it stops at the third one.` },
        stirred: { say: `"Last night you never got off the bar."`, if: fresh, hint: `It's a small thing. {host.He} tells it well.`, does: [(s) => told2(s), new Keeps('way', 'asked'), new To('cellar')], ends: `"Did I say that?" says {host}. {host.He} laughs. {host.He} picks up the scuttle, and it's got coal in it, and {host.he} puts it down. "I must have meant the other time," {host.he} says. There hasn't been another time. Then {host.he} asks you, quite quietly, if you'd come down and hold the lamp.` },
        where: { say: `"And {cap} heard nothing?"`, if: fresh, hint: `{cap.He} had the bed. {cap.He} was right over the shelf.`, does: [thinks(-2), new Moves('temper', 12), (s) => told2(s), new Passes()], ends: `{cap} puts {cap.his} glass down. "Say it," {cap.he} says. You say that you were only asking. "In my own place," says {cap}, "with my own ham." {cap.He} doesn't throw it at you. You all see {cap.him} think about it.` },
        nothing: { say: `Say nothing, and hand {fall} the mustard.`, hint: `{fall.He} has sat through it twice since yesterday.`, does: [new Bond('fall', 'v2_snow_mustard', 6), (s) => { if (fresh(s)) told2(s); }, new Passes()], ends: `{fall} doesn't want any mustard. {fall.He} takes it, and holds it, and after a while {fall.he} puts some on {fall.his} thumb.` },
      },
    },
    cellar: {
      title: `The third step`, who: (s) => (s.x.way === 'asked' ? s.n('host') : undefined), mood: 'uneasy', noise: 'shut',
      words: [[is('way', 'asked'), `There's nothing wrong with the third step. There's half a ton of coal down here, too, up to the grating. {host} goes round the back of it, and moves four big lumps, and comes out with a biscuit tin. It's full. It's small money, in twists of paper, and each twist has a date on it, and all of them are Fridays.\n\n{host} owed somebody, that winter, by the Monday. {host.He} was going to put it back. {host.He} did, too, by the summer, out of the till, and the club never lost by it. But by then they'd had {fall}'s pockets out. And {fall} would come in every Friday, and put it on the bar, and say thank you.`],
        `There's nothing wrong with the third step. There's half a ton of coal down here, right up to the grating, and it'd see you through till spring. You fill the scuttle from the back, because that's where the big lumps are, and there's a corner of something red. It's a biscuit tin.\n\nIt's full. It's small money, in twists of paper. There's a date on every twist, and they go back years, and all of them are Fridays. You've seen the writing before: it's on the slate behind the bar, next to what everybody owes. Upstairs you can hear {host} asking if you've found the light.`],
      answers: {
        tell: { say: [[is('way', 'asked'), `"Come up and give it to {fall}."`], `Carry it up, and put it on the bar.`], hint: `There'd be seven people in one room, and two nights of it, and nowhere for {host.him} to go.`, does: [...plenty, new Keeps('tin_', 'told'), new To('told')] },
        slip: { say: `Leave it on {fall}'s crate, and see that nobody sees you.`, hint: `{fall.He} can read. It'd be up to {fall.him}.`, why: 'Your discretion.', goes: [
          { odds: by('discretion', 0.4), does: [...plenty, new Keeps('tin_', 'given'), new Owes('fall', 'v2_snow_tin', 26), new Dread('host', 'v2_snow_knew', 12), new Name('cunning', 3), new Moves('temper', -10), new Passes()], ends: `It's there when {fall} comes back from the kitchen. {fall.He} opens it, and reads a Friday, and then another one, with {fall.his} lips moving. {fall.He} looks across at {host}, who's drying a glass that's dry. Then {fall.he} puts the lid on, and the tin under the crate, and sits down on it. Nobody else has noticed a thing. {host} goes on drying it.` },
          { does: [...plenty, new Keeps('tin_', 'told'), new To('told')], ends: `You've got as far as the crate. "What's that?" says {cap}, who hasn't missed anything since the door stuck. "I know that tin."` } ] },
        keep: { say: [[is('way', 'asked'), `"I came down for coal."`], `Put it back, and go up with the coal.`], hint: `{host} would know that you knew. {fall} would go on sitting by the door.`, does: [...plenty, new Keeps('tin_', 'kept'), new Owes('host', 'v2_snow_kept', 24), new Dread('host', 'v2_snow_knew', 10), new Name('honour', -6), new Moves('temper', -8), new Passes()], ends: `You come up with as much as you can carry. "There was more at the back," you say. {host} takes the scuttle from you. {host.He} fills your glass, and it's the good stuff, and {host.he} fills it again before you've got to the bottom, and from then on you can't put it down without its being full. {fall} says how nice it is to have a proper fire.` },
        take: { say: `Put it inside your coat.`, hint: `Who'd {host} complain to?`, hard: true, sure: `It's {fall}'s, every Friday of it.`, does: [...plenty, new Keeps('tin_', 'took'), new Gain('club', 1), new Gets('tin'), new Wound('host', 'v2_snow_took', 10), new Name('honour', -10), new Passes()], ends: `You come up with a full scuttle and your arm against your side. {host} goes down after you, to see that you've shut the grating, {host.he} says, and is down there for some time. When {host.he} comes up {host.he} looks at your coat, and at {fall}, and opens {host.his} mouth. Then {host.he} asks if anybody would like some more ham.` },
      },
    },
    told: {
      title: `Fridays`, who: 'fall', mood: 'calm', noise: 'hush',
      words: `[way:asked? {host} does it standing up. {host.He} gets the tin on to {fall}'s knees and says what it is, and it doesn't take long.|{host} sees the tin, and sits down on the floor behind the bar, where you can't see {host.him}, and says it from there. It doesn't take long.] The stove's roaring. Nobody has thought to put it out.\n\n{fall} opens some of them. {fall.He} reads the dates. {fall.He} doesn't shout, and {foe}, who was going to, doesn't either. "You used to say, 'See you next week,'" says {fall}. "I used to think about that. I thought that it was decent of you."\n\n{cap} has got up out of the good chair, and is standing there with nothing to do.`,
      says: { who: 'cap', t: `You found it. What do you say?` },
      answers: {
        word: { say: `"You gave your word for {fall.him}, {cap}. It was good."`, if: is('vouched', 'yes'), hint: `It cost {cap.him} more than {cap.he} has ever let on. You only know because you asked.`, does: [new Owes('fall', 'v2_snow_tin', 26), new Bond('cap', 'v2_snow_word', 22), thinks(6), new Moves('temper', -14), new Passes()], ends: `{cap} doesn't answer. {cap.He} goes across the room, and it's only four steps, and stands in front of {fall}. "I should have known it," {cap.he} says. "You can't even cheat at cards." It's some time before either of them can do any better than that. Then {cap.he} takes the end of the crate, and {fall} sees what {cap.he}'s about, and takes the other end, and they carry it over to the stove.` },
        his: { say: `"It isn't for me to say. It's {fall}'s."`, hint: `{fall.He}'s had a long time to think what {fall.he}'d like.`, does: [new Owes('fall', 'v2_snow_tin', 30), new Esteem('cap', 'v2_snow_fair', 14), thinks(4), new Moves('temper', -12), new Passes()], ends: `They wait. {fall} puts the lid back on, and it takes {fall.him} two tries. "I'd like to sit by the stove," {fall.he} says. {cap} moves the good chair round for {fall.him}, and holds the back of it.` },
        paid: { say: `"It's been paid back twice. Leave {host.him} be."`, hint: `You'd be taking {host.his} side, with {fall} sitting there.`, does: [new Owes('host', 'v2_snow_spoke', 26), new Bond('fall', 'v2_snow_tin', 12), thinks(1), new Moves('temper', 6), new Passes()], ends: `"Twice," says {cap}. {cap.He} looks at the ceiling, and you can see {cap.him} doing it in Fridays. Nobody touches {host}. Nobody asks {host.him} for a drink, either. They go behind the bar, one after another, and get their own.` },
        cap: { say: `"It's your room, {cap}."`, hint: `You'd be giving {host.him} to somebody who once gave {cap.his} word for {fall}.`, does: [new Wound('host', 'v2_snow_handed', 14), new Health('host', -14), new Owes('fall', 'v2_snow_tin', 18), thinks(3), new Passes()], ends: `It takes one minute, and it's done with the towel round {cap.his} hand. Then {cap.he} picks {host} up, and sits {host.him} on the crate, and gives {host.him} the towel. {fall} has shut {fall.his} eyes for it. "I didn't want that," {fall.he} says. "What would I want that for?"` },
      },
    },
    burn: {
      at: [1, 10], now: true, weight: 500, if: (s) => pl(s).g('coal') <= 0, title: `There's no coal`, noise: 'heart',
      words: `{host} turns the scuttle upside down, and bangs it, to show you. "That's all that there is," {host.he} says. {host.He} says it to the floor. In ten minutes you can see what everybody's saying as well as hear it.\n\nThere's nothing for it but the furniture. Nobody will be the one to choose, because whoever chooses will be told about it for years. So they've all turned round, and they're looking at you.`,
      answers: {
        stools: { say: `The bar stools.`, hint: `{host} had them made. It'd be one evening's worth.`, does: [new Moves('coal', 17), new Keeps('burnt', 'stools'), new Slight('host', 'v2_snow_stools', 6), new Moves('temper', 2)], ends: `They're good oak, and they don't want to. {host} says who used to sit on each of them, as it goes in.` },
        chair: { say: `The good chair.`, hint: `It's the driest thing here. {cap}'s in it.`, does: [new Moves('coal', 22), new Keeps('burnt', 'chair'), thinks(-3), new Moves('temper', -8)], ends: `{cap} looks round to see who you mean. Then {cap.he} gets up. It burns like a hayrick, with a smell of {cap.his} hair oil, and it does everybody else more good than the heat.` },
        door: { say: `The washroom door.`, hint: `There are seven people in here, and another night to go.`, does: [new Moves('coal', 28), new Keeps('burnt', 'door'), new Moves('temper', 14)], ends: `It's pine, and goes up beautifully. It's an hour before anybody needs to go. After that a good deal of singing gets done, by whoever's in there, so that people will know.` },
      },
    },
    sore: {
      at: 9, now: true, title: `It had to come up`, who: 'foe', mood: 'hard',
      words: [[(s) => !!s.x.deed && s.x.deed !== '', `{foe} has moved everything off the table between you: the cards, the lamp, a saucer. {foe.He} has been good for a day and a half, and {foe.he}'s tired of it. {deed}\n\n{foe.He} says it to your face, with the day of the week, and what the weather was like. It's all quite true. The others have found things to do with their boots. There isn't any outside to ask you to step into, or {foe.he}'d have asked.`],
        `{foe} has moved everything off the table between you: the cards, the lamp, a saucer. It isn't anything that you've done to {foe.him}. {foe.He} says so {foe.self}. It's that you're here, and that you've sat there for a day and a half, passing people the mustard, and {foe.he}'s begun to not mind you. {foe.He} can't have that. {foe.He} lives here.\n\nThe others have found things to do with their boots. There isn't any outside to ask you to step into, or {foe.he}'d have asked.`],
      says: { who: 'foe', t: `I'd made up my mind what you were like. I'd like to go on with it.` },
      answers: {
        sorry: { say: [[(s) => !!s.x.deed && s.x.deed !== '', `"It was a rotten thing to do."`], `"I know. I've begun to not mind you, either."`], hint: `In front of all of them. It'd be repeated.`, does: [settles('sorry'), new Esteem('foe', 'v2_snow_sorry', 14), new Name('menace', -3), new Moves('temper', -12), new Passes()], ends: `{foe} had the next thing ready, and now there's nowhere to put it. {foe.He} stands there. Then {foe.he} says that it's a lousy thing to do to a person, saying that, with nowhere for them to go. {foe.He} puts the lamp back.` },
        later: { say: `"When that door opens."`, hint: `{foe.He}'d be as good as gold until then. {foe.He}'d also be first out of it.`, does: [settles('later'), new Keeps('due', 'yes'), new Moves('temper', -24), new Passes()], ends: `It's a great relief to everybody. {foe} shakes your hand on it. For the rest of the evening {foe.he} couldn't be nicer: {foe.he} gives you the better cushion, and asks if you've ever been hit on that side before.` },
        deal: { say: `Push the pack across. "Cut for it."`, hint: `High card has the last word, and that's the end of it. It's as fair as anything has been.`, why: 'It\'s a cut of the cards. It doesn\'t go by anything.', goes: [
          { odds: 0.5, does: [settles('won'), new Moves('temper', -8), thinks(1), new Passes()], ends: `You turn up a nine. {foe} turns up the beer mat. There's a discussion about what the beer mat's worth, and all five of them join in, and {cap} has to rule on it. {foe} takes it like a lamb. {foe.He} says that it's what {foe.he} gets for dealing.` },
          { does: [settles('lost'), new Shame('foe', 'v2_snow_cut', 0), new Moves('temper', 4), new Name('honour', 2), new Passes()], ends: `{foe} has a king. {foe.He} gets the last word, and it turns out that {foe.he} hasn't got one ready. {foe.He} thinks for quite a time. "And another thing," {foe.he} says, and goes to bed.` } ] },
      },
    },
    dig: {
      at: 11, now: true, weight: 90, title: `One shovel`, noise: 'knock', 
      words: [[is('called', 'yes'), `There's a blue line round the door. Then there's a scraping, and it isn't from in here. Somebody on the other side's digging, and there are several of them, and they've brought a lamp. You know the cough.\n\nThe six of them know it too, or can guess. {foe} has gone to stand next to the knife. Nobody has said anything about it, but they've all moved to one side of the room, and you're the other side. {cap} buttons {cap.his} coat, from the bottom up. {cap.He} doesn't take {cap.his} eyes off you.`],
        `There's a blue line round the door, and it's morning. It's as quiet as the inside of a loaf. The shovel's out there, on the other side, leaning on the wall, where {host} left it. So somebody has to go up through the bedroom window, and down, and dig, and it's a good long drop, and it's colder than it looks.\n\n[bed:snore? {snore} has slept for two nights in a bed. {snore.He} comes down the stairs with {snore.his} sleeves rolled up. {snore.He} looks about twenty.|{snore} has had two nights on the boards, and can't straighten up. Nobody else looks much better.]`],
      answers: (s): Record<string, VigilAnswer> => (s.x.called === 'yes' ? {
        out: { say: `Go out to them.`, hint: `You'd be home in half an hour. You came in by yourself, and you'd be going out with an army.`, does: [new Ends('fetched')] },
        wait: { say: `Shout to them to leave the shovels, and wait at the corner.`, hint: `Whatever's still to be said, you'd like to be the only one of yours to hear it.`, does: [thinks(5), new Moves('temper', -10), new To(next)], ends: `There's some muttering out there, and then feet, going away. {cap} undoes the top button again. {foe} finds that {foe.he}'s holding a knife, and cuts {foe.self} the last of the string.` },
      } : {
        me: { say: `Go out by the window yourself.`, hint: `You'd be out. They'd have to take your word for it that you'd dig.`, does: [thinks(3), new Health('you', -3), new To(next)], ends: `You go in up to the chest, and lose a shoe. For a minute you're standing in the street, free as air, with a shovel. Then you dig. It takes until the lamps go out. When the door comes open there's a row of six people behind it, and not one of them had thought that you would.` },
        ...(s.x.bed === 'snore' ? { snore: { say: `"{snore}. You're the only one who's slept."`, hint: `You put {snore.him} in that bed. {snore.He} knows it.`, does: [thinks(2), new To(next)], ends: `{snore} goes out of that window like a cork. There's a thump, and then the whole of the snow in front of the door begins to move, sideways, in very large pieces. It takes {snore.him} ten minutes. {snore.He} says that it's nice to have something to do.` } } : {}),
        host: { say: `"{host} left it out there."`, hint: `It's true. {host.He}'s not as young as all that.`, does: [new Slight('host', 'v2_snow_dug', 4), new To(next)], ends: s.x.tin_ === 'told' ? `{host} goes without being told twice. You hear the shovel start, and stop, and start. {fall} listens to it for a while, and then gets {fall.his} boots on, and goes up, and out of the same window, and after that there's nobody talking out there but there are two of them digging.` : `{host} goes, with a lot of remarks. It takes {host.him} an hour and a half, and you all watch the blue line get wider, and nobody offers.` },
      }),
    },
    due: {
      title: `First one out`, who: 'foe', mood: 'hard',
      words: `The door's open, and the light that comes in is blue, and hurts. You've forgotten how big the street is. {foe} is out in it already. {foe.He} has trodden down a ring in the snow, about the size of a cart, and hung {foe.his} scarf on the lamp-post, and taken {foe.his} coat off and folded it.\n\n{foe.He} isn't angry any more. You can see that {foe.he} isn't. But {foe.he} did say, and so did you, and there are five people in the doorway who've had nothing to look at for two days but a ham.`,
      says: { who: 'foe', t: `Which side was it that you said?` },
      answers: {
        take: { say: `"The left."`, hint: `You'd have a black eye. {foe.He}'d have nothing left to say to you.`, does: [settles('hit'), new Keeps('eye_', 'yes'), new Health('you', -5), new Esteem('foe', 'v2_snow_left', 18), thinks(3), new To('ask')], ends: `{foe.He} hits you once, on the left, about as hard as it deserved. Then {foe.he} gives you a hand up, and brushes the snow off your back for you, and it's a very good handful of snow that {foe.he} puts on your eye.` },
        hit: { say: `Hit {foe.him} first.`, hint: `{foe.He}'s folding a coat.`, does: [settles('first'), new Shame('foe', 'v2_snow_first', 12), new Name('menace', 4), thinks(-3), new To('ask')], ends: `{foe.He} sits down in the snow, and it comes up to {foe.his} chin. {foe.He} looks more surprised than hurt. "I was going to say 'ready'," {foe.he} says. There's some laughing in the doorway, and it isn't all at {foe.him}.` },
        shovel: { say: `Throw {foe.him} the shovel. "Do that bit first."`, hint: `There's a whole street of it.`, why: 'Your presence.', goes: [
          { odds: by('presence', 0.3), does: [settles('dug'), new Esteem('foe', 'v2_snow_shovel', 10), thinks(2), new To('ask')], ends: `{foe} has caught it before {foe.he}'s thought. {foe.He} looks at the snow, and at you, and says a word. Then {foe.he} digs, as far as the corner, very fast, and by the time that {foe.he}'s done it {foe.he} hasn't the breath.` },
          { does: [settles('hit'), new Keeps('eye_', 'yes'), new Health('you', -7), new To('ask')], ends: `{foe} catches it, and puts it down carefully against the wall. "After," {foe.he} says, and hits you on the right. You hadn't been ready for the right.` } ] },
      },
    },
    ask: {
      title: `Before you go`, who: 'cap', mood: (s) => (s.n('cred') > 4 ? 'warm' : s.n('cred') > 0 ? 'calm' : 'wary'),
      words: [[(s) => s.n('cred') > 5, `The street's gone. There's only a white thing with chimneys. {cap} comes out as far as the step with you, in {cap.his} shirtsleeves, and stands there breathing it. {cap.He} doesn't hurry you. {cap.He} has wrapped what's left of the ham in a page of the Clarion, and is holding it behind {cap.his} back until {cap.he} can think how to do it.\n\nIn a minute it'll be a street again, with sides to it.`],
        [(s) => s.n('cred') > 0, `The street's gone. There's only a white thing with chimneys. {cap} comes as far as the doorway. {cap.He} looks better in this light than {cap.he} did by the stove, and so do you, very likely. Two days ago you'd have crossed the road.\n\nIn a minute it'll be a street again, with sides to it. You could ask {cap.him} for one thing, and it had better be a thing that {cap.he} can say yes to.`],
        `The street's gone. There's only a white thing with chimneys. {cap} stands in the doorway with {cap.his} arms folded, and has the look of somebody who's about to have {cap.his} own chair to {cap.self}. You've been in there for two nights, and {cap.he} doesn't think any better of you than when you came in.\n\nStill, {cap.he} hasn't shut the door.`],
      says: { who: 'cap', t: `Go on, then. You've been wanting to ask me something since the ham.` },
      answers: {
        truce: { say: `"Nobody touches anybody, until it snows like this again."`, hint: [[(s) => s.n('cred') > 5, `You've both seen one another in your socks. {cap.He} might.`], [(s) => s.n('cred') > 0, `It could be a year. It could be twenty. {cap.He}'s thinking about it before you've finished.`], `You haven't given {cap.him} much reason to.`], why: 'What {cap} thinks of you, after all that you did and didn\'t do in there, and your presence.', goes: [
          { odds: (s) => Math.max(0.08, Math.min(0.85, 0.14 + s.n('cred') * 0.06 + (s.x.priced === 'yes' ? 0.12 : 0) + by('presence', 0)(s) * 0.5)), does: [new Ends('truce')] }, { does: [new Ends('dug')] } ] },
        match: { say: `"{young} had better come to dinner. On Sunday. At the front door."`, if: ['knew:yes', 'sis', 'young'], hint: `You know whose number it is. {cap} doesn't, yet.`, does: [new Ends('match')] },
        key: { say: `"Give {fall} a key to this door."`, if: is('tin_', 'told', 'given'), hint: `It wouldn't cost {cap.him} anything. You wouldn't get anything by it.`, does: [new Ends('key')] },
        friend: { say: `"{host} can walk me to the corner."`, if: is('tin_', 'kept'), hint: `There's something that the two of you haven't said.`, does: [new Ends('friend')] },
        coat: { say: `"Only my coat. I've got it on."`, needs: 'tin', hint: `You'd like to go while nobody's counting anything.`, does: [new Ends('took')] },
        nothing: { say: `"No. Thank you for the ham."`, hint: `{cap.He}'d wonder about it.`, does: [thinks(1), new Ends('dug')] },
      },
    },
  },
  ends: {
    truce: { word: 'Until it snows', good: true, home: 'Go home', does: [(s) => peace(s), new Bond('cap', 'v2_snow_truce', 20), new Name('honour', 6), new Tally('{cap.name} has given you {cap.his} word, until it snows like that again.'), (s) => tally(pl(s))],
      words: `{cap} looks up at the sky, which is blue from one end to the other, and hasn't a thing in it. "Like this?" {cap.he} says. "Not just any snow. Up to the handle." You say up to the handle. {cap.He} spits on {cap.his} palm, and thinks better of it in this cold, and gives you {cap.his} hand as it is. By the end of the week there are two sets of people in this city who read the weather before they read the racing.` },
    match: { word: 'Sunday', good: true, home: 'Go and tell them', does: [new Bond('young', 'v2_snow_sunday', 24), new Bond('sis', 'v2_snow_sunday', 18), (s) => { for (const [a, b] of [['young', 'sis'], ['sis', 'young']]) new Bond(a, 'v2_snow_number', 26, b).run(s); }, new Tally('{young.name} is coming to dinner on Sunday, by the front door.'), (s) => tally(pl(s))],
      words: `It's the quietest that it has been for two days. {cap} turns round, and {young} is standing there with {young.his} collar done up. "With who?" says {cap}. "Two years, and nobody told me?" {young} says that {young.he}'d been meaning to mention it. {foe} has to go indoors. You're at the corner before you hear anybody behind you, running, and falling over, and getting up again. {young.He} wants to know if {young.he} should bring something. You tell {young.him} not ham.` },
    key: { word: 'A key', good: true, home: 'Go home', does: [new Owes('fall', 'v2_snow_key', 22), new Name('honour', 8), new Name('generosity', 4), new Esteem('cap', 'v2_snow_fair', 10), new Tally('{fall.name} has a key to {bar}.'), (s) => tally(pl(s))],
      words: [[is('tin_', 'given'), `"To {fall}?" says {cap}. "To that one?" {cap.He} has got as far as shaking {cap.his} head. But {host} has come out on the step, and got the ring off {host.his} belt, and is trying to get a key off it with fingers that won't do it. In the end {host.he} gives {fall} the whole ring. {host.He} can't say why, when {cap} asks {host.him}. {host.He} says that it's cold. {fall} knows why, and you do. When you look back from the corner {fall.he} has shut that door, and opened it, and {fall.he}'s shutting it again.`], `"A key," says {cap}. "That's what you want. Out of all of it." {cap.He} has to go through every pocket, and it's on {host}'s ring, and it won't come off. In the end {cap.he} gives {fall} the ring. There are nine keys on it, and {fall} doesn't know what any of them are for. When you look back from the corner {fall.he} has shut that door, and opened it, and {fall.he}'s shutting it again.`] },
    friend: { word: 'Strangers', good: true, home: 'Go home', does: [new Dread('host', 'v2_snow_knew', 8), new Tally('{host.name} will do what you ask, and would like you not to say good morning.'), (s) => tally(pl(s))],
      words: `{host} walks you to the corner, with the shovel over {host.his} shoulder. It's a long way in that snow. "I'd have to not know you," {host.he} says. "If I saw you. You'd understand that." You say that you never forget a face. {host} laughs so much that {host.he} has to hold on to the wall, and then {host.he}'s not laughing. Behind you, on the step, somebody has started to sweep. It's {fall}. {fall.He} does it every morning. Nobody's ever asked {fall.him} to.` },
    took: { word: 'A heavier coat', home: 'Go home, carefully', does: [new Tally('You have {club} that was paid in on Fridays.'), (s) => tally(pl(s))],
      words: `You walk like somebody carrying a full glass. {host} watches you all the way to the corner, from the window, where the snow has slipped. {fall} has come out on the step, in a sack and somebody's gloves, and wishes you a safe road. "Mind how you go," says {fall}. "It's slippery with your arm like that."` },
    dug: { word: 'Good morning', home: 'Go home', does: [new Tally('There\'s a person in {bar} who knows how you take your ham.'), (s) => tally(pl(s))],
      words: [[(s) => pl(s).seen('ask:truce'), `"No," says {cap}. {cap.He} says it nicely. {cap.He} says that if it was up to {cap.him}, and nobody was to hear of it, {cap.he} might, but that you know what people are. There are five of them in the doorway being what people are. You shake hands on nothing at all. A milk cart has got as far as the corner, and the horse is standing there with snow up to its knees, looking at the pair of you.`], `"That's all?" says {cap}. "You sat in there for two days, and that's all?" You can feel {cap.him} watching you the whole way down the street. It isn't easy to walk well in snow that deep. At the corner you look round, and all six of them are out there, in a row, stamping. {snore} waves. Somebody takes hold of {snore.his} arm and puts it down.`] },
    fetched: { word: 'Fetched', home: 'Go home', does: [new Slight('cap', 'v2_snow_fetched', 8), new Name('menace', 3), new Tally('Your people know the way to {bar} now, and what the lock\'s like.'), (s) => tally(pl(s))],
      words: `There are nine of yours in the street, with coal shovels, and none of them has slept. They look past you. They see a stove, and six people in a row, and what's left of a ham. "Are you all right?" somebody asks you. You say that they fed you. It's an odd walk home. Everybody wants to hear about it, and you start to tell them, and you find that you've left out the parts where anybody was decent.` },
    eye: { word: 'A black eye', home: 'Go home, by the wall', does: [new Health('you', -10), new Slight('you', 'v2_snow_eye', 8, 'foe'), new Esteem('foe', 'v2_snow_left', 4), new Tally('You have one eye open. {foe.name} has two sore knuckles, and has shown them to everybody.'), (s) => { s.x.eye_ = 'yes'; tally(pl(s)); }],
      words: `It isn't about anything. Somebody has breathed in, or passed the mustard the wrong way round, and {foe} is over the table. It's soon done. The bad part comes after, because there's nowhere to go: you sit there with a lump of snow on your eye, across a stove from whoever put you on the floor, until it's light, and it isn't light for a long time. At some point {foe} says, "Does it hurt?" You say that it does. "Good," says {foe}, and passes you some more snow.` },
    heap: { word: 'One heap', good: true, home: 'Get up, somehow', does: [thinks(3), new Bond((s) => SIX.map((k) => s.p(k)), 'v2_snow_heap', 10), new Tally('Seven people know something about one another that none of them is ever going to say.'), (s) => tally(pl(s))],
      words: `When there's nothing left that would burn, {cap} fetches the mattress down, and the quilt, and both the curtains. It's put to the vote. You're between {snore} and {foe}. Somebody's feet are like two fish, and nobody will own to them. {fall} is in the middle, because {fall.he}'s the warmest[tin_:told? .|, and it's the first time in years that anybody has got next to {fall.him} on purpose.] When they dig you out, in the morning, there's one large thing on the floor with a lot of boots, and it says to shut the door.` },
  },
  seats: (s) => SIX.filter((k) => s.here.includes(s.n(k))).map((k) => ({ id: s.n(k), note: { cap: 'the good chair', host: 'the bar', fall: s.x.moved === 'yes' || s.x.tin_ === 'told' ? 'the stove' : 'the crate', foe: 'the red scarf', young: 'the clean collar', snore: s.x.bed === 'snore' && s.at < 5 ? 'the bed' : 'the floor' }[k] })),
  drawn: (s) => ({ coal: Math.round(s.g('coal') / 5) * 5, ham: Math.ceil(s.n('ham')), night: [0, 1, 2, 3, 4, 8, 9, 10].includes(s.at) ? 'yes' : '', at: s.at, bed: s.x.bed ?? '', open: ['due', 'ask'].includes(s.v.beat) ? 'yes' : '', warm: s.x.moved === 'yes' || s.x.tin_ === 'told' ? 'yes' : '', burnt: s.x.burnt ?? '', cellar: s.v.beat === 'cellar' ? 'yes' : '', tin: s.v.beat === 'cellar' || s.v.beat === 'told' || s.x.tin_ === 'told' ? 'yes' : '', eye: s.x.eye_ ?? '', ...Object.fromEntries(SIX.map((k) => [k, s.n(k)])) }),
  sense: (s, open) => {
    const pick = (...l: string[]) => l.find((k) => open.includes(k)) ?? open[s.v.dice % open.length];
    switch (s.v.beat) {
      case 'start': return pick('coal'); case 'ham': return pick(s.v.dice % 2 ? 'you' : 'foe'); case 'tale': return pick(s.v.dice % 2 ? 'fall' : 'laugh'); case 'bed': return pick('snore'); case 'phone': return pick(s.v.dice % 2 ? 'young' : 'cap');
      case 'hub': return s.g('temper') > 66 ? pick('high', 'joke', 'cards') : s.g('coal') < 26 ? pick('cellar', 'low') : pick(...(s.v.dice % 3 ? ['cap', 'fall', 'cards', 'joke'] : ['cards', 'joke', 'fall', 'cap']), 'high', 'low');
      case 'by_fall': return pick('did'); case 'by_cap': return pick('none'); case 'cards': return pick(s.g('temper') > 60 ? 'lose' : 'queen'); case 'again': return pick(s.v.dice % 3 ? 'stirred' : 'sum', 'help'); case 'cellar': return pick(['tell', 'slip', 'keep'][s.v.dice % 3]);
      case 'told': return pick('word', 'his'); case 'burn': return pick('stools'); case 'sore': return pick(s.g('temper') > 76 ? 'later' : 'sorry'); case 'dig': return pick('wait', 'snore', 'me'); case 'due': return pick('take');
      case 'ask': return pick(...(s.v.dice % 2 ? ['match', 'key'] : ['key', 'match']), 'friend', 'truce');
    }
    return open[0];
  },
  leave: 'They\'d sit it out for you, and tell you about it when the door\'s open. Whoever it is would be polite, and wouldn\'t win anything.', tune: 'hush',
  gives: ['cap', 'host', 'fall', 'foe', 'young', 'snore', 'sis', 'bar', 'them', 'club', 'tin_', 'knew', 'eye_', 'called', 'bed', 'burnt', 'sore', 'carve'],
  memories: {
    v2_snow_knife: '{who} took the ham away from {you} in {yr}, in front of everybody.',
    v2_snow_carve: '{who} asked for {you} to carve, in the snow of {yr}. Nobody had given {you} a knife for years.',
    v2_snow_rest: '{who} told the rest of it for {you} in {yr}, and did the flour.',
    v2_snow_word: '{who} said in {yr} that {your} word had been good. It was the first that {you} had heard of it.',
    v2_snow_laughed: '{who} laughed at the one about the flour, in {yr}.',
    v2_snow_asked: '{who} sat down by the door in {yr}, and asked {you} what happened.',
    v2_snow_bed: '{who} gave {you} the bed, in the two days of snow in {yr}.',
    v2_snow_call: '{who} let {you} have the telephone in the snow of {yr}, and there was only the one call.',
    v2_snow_crate: '{who} carried {your} crate over to the stove in {yr}.',
    v2_snow_queen: '{who} asked {you} in {yr}, with everybody listening, what {you} had next to {your} chest.',
    v2_snow_cards: '{who} won every match in the place from {you} in the snow of {yr}.',
    v2_snow_mustard: '{who} passed {you} the mustard in {yr}.',
    v2_snow_tin: '{who} found the tin in {yr}. All the Fridays were in it.',
    v2_snow_knew: '{who} knows what was behind the coal in {yr}.',
    v2_snow_kept: '{who} went down for coal in {yr}, and never said what else was there.',
    v2_snow_took: '{who} went off down the street in {yr} with a tin under one arm, and {you} couldn\'t say a word.',
    v2_snow_fair: '{who} was asked what should be done, in the snow of {yr}, and said whose it was to say.',
    v2_snow_spoke: '{who} spoke up for {you} in {yr}, when {you} hadn\'t a friend in the room.',
    v2_snow_handed: '{who} said "It\'s your room" in {yr}, and let them get on with it.',
    v2_snow_stools: '{who} burnt {your} bar stools in {yr}.',
    v2_snow_sorry: '{who} said sorry to {you} in {yr}, with nowhere to go afterwards.',
    v2_snow_cut: '{who} cut the cards with {you} for the last word, in {yr}.',
    v2_snow_dug: '{who} sent {you} out of a window with a shovel in {yr}.',
    v2_snow_left: '{who} said "The left" in {yr}, and stood still for it.',
    v2_snow_first: '{who} hit {you} in {yr} before anybody had said "ready".',
    v2_snow_shovel: '{who} threw {you} a shovel in {yr}, and {you} had dug as far as the corner before it wore off.',
    v2_snow_truce: '{who} shook hands with {you} in {yr}, until it snows like that again.',
    v2_snow_sunday: '{who} asked for the front door, on a Sunday, in {yr}.',
    v2_snow_number: '{who} and {you} had two years of telephone calls before {yr}, and one queen of hearts.',
    v2_snow_key: '{who} could have asked for anything in {yr}, and asked for a key for {you}.',
    v2_snow_fetched: '{who} was dug out of there in {yr} by nine people with shovels, and hardly said goodbye.',
    v2_snow_eye: '{who} hit {you} over the mustard, in {yr}.',
    v2_snow_heap: '{who} was in the heap, in {yr}. It isn\'t talked about.',
  },
});

// ---------------------------------------------------------------- what's written down, and what comes of it

/** What he heard, both times. It's never said what's the matter with it. */
function told1(s: Stage) { pl(s).note('The first time: {club}, on a shelf over the bar. {one} slept on the bar, and never stirred until it was light.', s.n('host')); }
function told2(s: Stage) { pl(s).note('The second time: {club2}. The stove was out by three, and {one} went down for a bucket.', s.n('host')); }
function warm(s: Stage) { pl(s).note('{one} went to sleep cold that night, and woke up warm. {one.He} paid it all back to {host}, on Fridays.', s.n('fall')); s.x.warm = 'yes'; }
/** Out of the snow, and either straight to {cap} on the step, or first to what was promised. */
function next(s: Play) { return s.x.due === 'yes' && s.x.sore === 'later' ? 'due' : 'ask'; }
/** The two outfits have less against each other than they had, on both sides. */
function peace(s: Stage) { const { w, you } = s, o = w.outfits[s.n('them')], m = you.outfitId === null ? undefined : w.outfits[you.outfitId]; if (o && m) { (o.grudges ??= {})[m.id] = (o.grudges[m.id] ?? 0) * 0.25; (m.grudges ??= {})[o.id] = (m.grudges[o.id] ?? 0) * 0.25; } }
function tally(s: Play) {
  if (s.x.tin_ === 'told' && s.v.end !== 'key') s.mark('{fall.name} sits by the stove now. {host.name} doesn\'t.');
  if (s.x.tin_ === 'given' && s.v.end !== 'key') s.mark('{fall.name} has a tin under the crate, and hasn\'t said a word to anybody.');
  if (s.x.sore === 'sorry' && s.v.end !== 'eye') s.mark('{foe.name} has had to find somebody else not to like.');
  if (s.x.eye_ === 'yes' && s.v.end !== 'eye') s.mark('You have a black eye, and {foe.name} thinks the world of it.');
  if (s.x.burnt === 'chair') s.mark('{cap.name} needs a chair.'); else if (s.x.burnt === 'door') s.mark('There\'s no washroom door at {bar}. It\'s been noticed.');
}
