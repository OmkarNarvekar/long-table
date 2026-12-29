// Work with an old grudge in it: the player's own against somebody, somebody's against the player, and one that is neither, brought by a
// man who has seen how the player works.
import { Close, RING } from '../../directors/close';
import { Neighbour } from '../people';
import { EVENT, Offer } from '../formula';
import { Bond, Dread, Esteem, Name, Owes, Slight, Standing } from '../results';
import { askedFor, costs, scenes } from '../scene';
import { Coming, Did, Easier, Foe, harmed, OffBoard, OnBoard, shutPlace, Sore, stranger, Tip, VictimOf, What } from './kit';

const scene = scenes({ stamp: 'THE WORK', art: 'street', needs: ['in the life', 'at liberty'], gone: 'That one has gone by.' });

const chair = scene('work_chair', {
  mood: 'tense', size: 0.45, every: 60, weight: 3.4, formula: new Offer('who', 6),
  cast: {
    foe: new Foe(), what: new Tip((d) => d.victim === 'rival', { where: (v, { w }, so) => v.owner !== undefined && v.owner === w.people[Number(so.foe)]?.outfitId }), who: new Neighbour({ age: [18, 74] }), why: new What('foe', 'yours'), cost: costs(9),
  },
  title: 'A red leather chair',
  words: `{who.name} washes the floors at {what.place}, and has something that you might like to hear. {foe.full} has {foe.his} lunch there now. {foe.He} has brought {foe.his} own chair, and it's red leather, with brass studs, and nobody else may sit in it. {why} {who} knows nothing about any of that. {who} only says that there's nobody on the door on a Monday, and that it's a very heavy chair to wash under.`,
  answers: {
    chair: {
      is: 'take', say: `"Monday, you said?"`, hint: `The job goes on your board, and it should be easier than usual. {foe.outfit} won't like it.`,
      does: [new OnBoard('what', { key: 'chair', label: 'A message for {foe}, at {what.place}', blurb: `{foe.full} has {foe.his} lunch at {what.place}, in a red leather chair of {foe.his} own. {why} There's nobody on the door on a Monday.`, after: `{foe} has had the red chair moved well away from the window, and has {foe.his} lunch in it with {foe.his} back to the wall.`, odds: 0.1 })],
      ends: `{who} described the chair to you again, in case there should be any mistake.`,
    },
    cushion: {
      is: 'refuse', say: `Send {foe.him} a cushion for it.`, hint: `Costs {cost}. {foe} will know what you mean, and so will everybody.`, cost: 'cost', does: [new Slight('foe', 'insulted', 6), new Standing(2)],
      ends: `It was pink, with a tassel, and there was no name with it. {foe} had everybody in the place lined up against the wall. Then {foe.he} had it thrown out. Then {foe.he} had it brought back in, because of {foe.his} spine.`,
    },
    eat: {
      is: 'refuse', say: `"Let {foe.him} eat."`, hint: `Free. No job.`, does: [new Name('honour', 1)],
      ends: `{who} was disappointed. One of the brass studs came in the post a week later, with nothing to say who it was from. It's a good stud.`,
    },
  },
  auto: 'eat',
});

const dog = scene('work_dog', {
  mood: 'tense', size: 0.4, every: 48, weight: 3.2, formula: EVENT,
  cast: { job: new Coming(shutPlace), foe: new Sore(), why: new What('foe', 'theirs'), cost: askedFor(110) },
  title: `They've been told to expect you`,
  words: `Somebody has been to {job.place}, to talk about you, and you haven't even done it yet. It's {foe.name}. {why} {foe.He} has found out what's on your list, and has told them to keep a light on and a dog in. {foe.He} hasn't been to the police. {foe.He} says that {foe.he} doesn't want you arrested. {foe.He} wants to be there when you meet the dog.`,
  answers: {
    right: {
      say: `Go and see {foe}, and put it right.`, hint: `Costs {cost}. The job goes easier, and {foe} will think better of you.`, cost: 'cost', does: [new Esteem('foe', 'apologised', 8), new Easier(0.05)],
      ends: `{foe} counted it, and said that it had never been about the money, and counted it again. The light is off now. The dog has been sent to somebody's aunt.`,
    },
    bone: {
      say: `Buy a bone.`, hint: `Free. The job is still on your board, and it'll be harder.`, does: [new Easier(-0.06), new Standing(1)],
      ends: `The butcher asked you what sort of dog it was for. You had to tell him that you hadn't met it.`,
    },
    off: {
      say: `Leave it. There'll be others.`, hint: `Free. The job comes off your board.`, does: [new OffBoard()],
      ends: `{foe} sat up for three nights, with a coat on, to watch. On the third one {foe.he} got up to stretch {foe.his} legs, and met the dog.`,
    },
  },
  auto: 'off',
});

const ladder = scene('work_ladder', {
  mood: 'light', size: 0.4, every: 72, weight: 3.4, formula: new Offer('who', 8),
  cast: {
    past: new Did({ came: true, like: harmed, days: 700 }), who: new VictimOf('past'),
    kin: new Close([RING.siblingsMates, RING.matesSiblings, RING.cousins, RING.siblings, RING.uncles, RING.nephews], { to: 'who', sex: 'm', life: false, age: [21, 70], never: [], also: (p, { w }) => stranger(w, p) }),
    what: new Tip((d) => d.victim === 'civilian' && d.cat === 'muscle' && d.pace === 'quick'),
  },
  title: 'You were very thorough',
  words: `{who.name} was outside for an hour before {who.he} knocked. You called on {who.him} yourself, {past.when}, and {who.he} would like to say, first of all, that you were very thorough. {kin.name}, who is {who.his} {kin.kin}, borrowed {who.his} good ladder in the spring, and some money with it, and laughs when {who.he} asks for them. {who} wonders if you'd ask. {who.He} would like {kin.him} asked the way that you asked {who.him}.`,
  answers: {
    ask: {
      is: 'take', say: `"What sort of ladder?"`, hint: `The job goes on your board.`,
      does: [new OnBoard('what', { key: 'ladder', label: 'Get a ladder back', blurb: `{kin.name} owes {who.name} money, and a good ladder, and laughs about it. {who} has seen how you work, from close to, and asked for you by name.`, after: `The ladder was back by the morning. {who} has painted {who.his} name on it, on every rung.`, odds: 0.06 }, 'who', 'kin')],
      ends: `It's a wooden one, with twelve rungs. {who} asked if {who.he} could come along and hold your coat.`,
    },
    note: {
      is: 'take', say: `Send {kin} your card.`, hint: `Free. No job. It goes by your name for hardness. If {kin} laughs at that as well, you'll look a fool.`,
      goes: [
        { odds: (s) => 0.35 + s.you.rep.menace * 0.006, does: [new Owes('who', 'favour', 5), new Dread('kin', 'threatened', 5)], ends: `You wrote "Ladder" on the back of it. It came home the same night, with the money tied to the top rung, and a ham.` },
        { does: [new Standing(-2)], ends: `You wrote "Ladder" on the back of it. {kin} has put it up behind the bar at his club, next to the one from the man who does the drains.` },
      ],
    },
    no: {
      is: 'refuse', say: `"I'm not a library."`, hint: `Free. No job.`,
      ends: `{who} said that {who.he} understood, and thanked you, and walked backwards as far as the stairs. {kin} has lent the ladder to somebody else.`,
    },
  },
  auto: 'no',
});

export const GRUDGE_CARDS = [chair, dog, ladder];
