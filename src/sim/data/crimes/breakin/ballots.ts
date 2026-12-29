// Stuff the ballot boxes. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const ballots = new BreakIn({
  key: 'ballots', label: 'Stuff the ballot boxes', noun: 'the ballot boxes',
  blurb: 'The ward boss needs his man to win in a district where the dead have always voted early, and often.',
  cat: 'politics', from: 1920, to: 2019,
  place: { months: [9, 10], electionYear: true },
  building: 'office', idea: false,
  crew: [1, 3], roles: ['muscle', 'eyes'], lead: { cunning: 0.6, nerve: 0.4 },
  fits: { oldschool: 0.04, connected: 0.06, honest: -0.2 },
  pay: [400, 1600], heat: 4, danger: 0.05, base: 0.66, respect: 3,
  beats: ['press', 'beat_cop'],
  ways: [
    { key: 'graveyard', label: 'Vote the graveyard and the empty lots', hint: 'Names off the headstones, addresses off the rubble, and one very enthusiastic Mr. Dunne.', skill: 'cunning',
      win: [
        "Names off the headstones, addresses off the rubble. The dead voted early and often, and the ward boss's man won by a margin remarkable in a living district.",
        'The dead of the district turned out in numbers on Tuesday, a long queue from the cemetery gate, and not one of them argued with the clerk.',
      ] },
    { key: 'watchers', label: 'Lean on the poll watchers', hint: 'The watchers remember a sick aunt and go home early.', skill: 'nerve', menace: 2,
      win: [
        'The poll watchers went home early after a quiet word. The boxes were left to the people who knew what to do with them, and the count came in as agreed.',
        'A man with a cigar and good manners stood at every table. The watchers remembered they had somewhere else to be, and nobody saw anything.',
      ] },
  ],
  mess: [
    { t: 'A man was turned away from the poll for having voted twice already, and shouted the name of the man who voted for him.', ways: ['graveyard'] },
    { t: 'A reporter counted the names on the register and the dead among them, and counted again.', ways: ['graveyard'] },
    { t: 'One of the watchers told his wife why he was home so early, and she put on her hat and went to the newspaper.', ways: ['watchers'] },
    'There were more votes in the box than there were doors in the district, and somebody has been round counting the doors.',
  ],
  fail: [
    "The watchers stayed, every one, with notebooks and a lawyer, and nothing could be done that wasn't observed.",
    'A judge sent a man to every polling place that morning, and the man was good at his job.',
  ],
  turns: [
    { key: 'absentee', blurb: 'The absentee ballots from the hospitals and nursing homes on {street} are collected by a man with a pen. A great many old people turn out to have changed their minds in the same handwriting.', odds: 0.04, heat: -2 },
    { key: 'machine_key', blurb: "The man who holds the keys to the voting machines will not be at home on Election Eve. His wife has been told to say he went to Albany for a cousin's hernia.", pay: 1.2 },
    { key: 'challengers', blurb: 'The other side has challengers at every table, with lists, and a lawyer who is persistent and does not drink. Nobody can do anything with a man who does not drink.', odds: -0.05, heat: 2 },
    { key: 'buses', blurb: 'Buses full of friends of the family tour the polling places all day. Not one of them is sure how many times he has voted, and two have asked for lunch money each time.', pay: 1.1, heat: 3 },
  ],
  leads: [
    { def: 'rally', chance: 0.4, note: 'The ward boss carried his district. The candidate he backed has a hall to fill on Thursday and about forty people to fill it with, half of them relatives.' },
  ],
  after: ({ c, o, ok, hooks }) => { if (ok && o) hooks.election?.(c, o); },
});
