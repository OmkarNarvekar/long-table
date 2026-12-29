// Move the books before the raid. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const cd_books = new Talk({
  key: 'cd_books', label: 'Move the books before the raid', noun: 'the books',
  blurb: "The task force is going through the family's places in {hood} one at a time, with a photographer. The ledgers at {place} can't be there when they arrive.",
  cat: 'paper', from: 1920, to: 2019, pace: 'quick', war: 'crackdown',
  place: {},
  crew: [0, 1], roles: ['books', 'wheelman'], lead: { cunning: 0.5, discretion: 0.5 },
  fits: { patient: 0.05, sharp: 0.05, plain: 0.04 },
  pay: [0, 200], heat: 0, danger: 0.02, base: 0.7, respect: 5,
  beats: ['tail', 'agents', 'seen'],
  ways: [
    { key: 'trunk', label: 'Into the trunk of a car, tonight', hint: 'Simple, if nobody is watching the street. Somebody is always watching the street.', skill: 'discretion',
      win: [
        'The ledgers went into the trunk under a blanket and a spare wheel. They were across the river before the photographer had loaded his camera.',
      ] },
    { key: 'church', label: 'Into a church basement', hint: 'A priest whose roof the family paid for. Nobody searches a church.', skill: 'cunning', odds: 0.1, need: 'debt',
      win: [
        'Eleven ledgers went into the church basement, between the Christmas crib and the folding chairs. One of the shepherds is standing on the spring quarter.',
      ] },
    { key: 'burn', label: 'Burn them in the furnace', hint: 'Nothing to find. Nothing to collect on, either.', skill: 'nerve', odds: 0.15, pay: 0,
      win: [
        'They burned slowly, being mostly figures. The furnace was still warm at noon, and the whole building said how nice it was.',
      ] },
  ],
  fail: [
    { t: 'The car was stopped at the end of the street for a broken lamp.', ways: ['trunk'] },
    { t: 'The priest had a visitor when they got there, and the visitor had a warrant.', ways: ['church'] },
    { t: 'The furnace had been out since March.', ways: ['burn'] },
    'They came a day early, and by the back.',
  ],
});
