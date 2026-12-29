// Hold the corners. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const war_hold = new Lean({
  key: 'war_hold', label: 'Hold the corners', noun: 'the corners',
  blurb: '{rival} have been strolling their men down {street} in {hood} like they own the sidewalk. The capo wants men on the corners every night until they quit.',
  cat: 'muscle', from: 1920, to: 2019, pace: 'week', war: 'war',
  place: {},
  crew: [1, 3], roles: ['muscle', 'muscle'], lead: { nerve: 0.6, presence: 0.4 },
  fits: { hotblooded: 0.04, veteran: 0.06, hardened: 0.06, humble: 0.02 },
  pay: [0, 400], heat: 8, danger: 0.18, base: 0.6, respect: 6,
  beats: ['brawl', 'beat_cop', 'press'],
  ways: [
    { key: 'show', label: 'Stand there in numbers, coats open', hint: 'Let them count you. Let them lose count.', skill: 'presence',
      win: [
        'They stood on {street} in their coats, eleven nights running, and on the twelfth there was nobody across the road to look at.',
      ] },
    { key: 'clubs', label: 'Meet them with ax handles', hint: 'The first night decides everything after.', skill: 'nerve', menace: 3, heat: 4,
      win: [
        'The first night was the only one that needed the ax handles. After that they were left in a barrel by the door of the candy store, where people could see them.',
      ] },
    { key: 'stores', label: 'Go door to door with the shopkeepers', hint: 'Coffee in every store, a word about who is staying, and a pastry you do not refuse.', skill: 'presence', roles: ['talker'], odds: 0.04, heat: -4,
      win: [
        'There was coffee in every store on {street}, and a pastry in most. By the second week the shopkeepers were telling the other side that they were closed.',
      ] },
  ],
  fail: [
    { t: 'They had brought more coats.', ways: ['show'] },
    { t: 'They had brought ax handles too, and theirs were longer.', ways: ['clubs'] },
    { t: 'The shopkeepers were very kind about it, gave everybody coffee and pulled down their shutters.', ways: ['stores'] },
    'It rained for nine nights, and on the tenth the corners belonged to whoever was still standing on them.',
  ],
});
