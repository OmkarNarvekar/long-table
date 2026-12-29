// Burgle a warehouse. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const warehouse = new BreakIn({
  key: 'warehouse', label: 'Burgle a warehouse', noun: 'the warehouse',
  blurb: '{place} has a back door with a padlock a child could open, and a shipment in from the railhead that nobody is sleeping on.',
  cat: 'theft', from: 1920, to: 2019, pace: 'week', goods: true,
  dark: true, shut: true,
  place: { venues: ['warehouse'] },
  crew: [1, 3], roles: ['mechanic', 'wheelman'], lead: { cunning: 0.8, nerve: 0.2 },
  fits: { patient: 0.05, didtime: 0.05, plain: 0.03 },
  pay: [800, 5000], heat: 4, danger: 0.06, base: 0.66, respect: 2,
  beats: ['watchman', 'wrong_cargo', 'fence_low'],
  ways: [
    { key: 'night', label: 'At night with a truck and a crowbar', hint: 'In, load, out, before the beat cop finishes his coffee.', skill: 'nerve',
      win: [
        'In, load, out, and the beat patrolman came round the corner as the tail-lights were going the other way.',
        'The padlock came off with a crowbar and a sound like a cough, and the truck was loaded and gone before the church clock struck the hour.',
      ] },
    { key: 'key', label: "With a copy of the foreman's key", hint: 'Somebody who owes you knows the foreman.', skill: 'cunning', odds: 0.12, need: 'tip',
      win: [
        "The foreman's key turned in the lock like it was made for it, which it was. The foreman was at home in bed, sleeping the sleep of the thoroughly paid.",
        "The copy of the key worked on the first turn, and the warehouse was quiet for an hour, with the foreman's cousin holding the door and complaining about his feet.",
      ] },
  ],
  mess: [
    'The truck was overloaded and left tracks, and the tracks went a very long way.',
    'A dog in the next yard barked the whole time, and his owner has a telephone and nothing else to do.',
  ],
  fail: [
    { t: "The shipment hadn't come in from the railhead. The warehouse was full of crates of nothing much, and a good deal of it was carried to the truck before anybody found out.", not: ['cold', 'tenant', 'fire_damaged'] },
    { t: 'The foreman changed the lock that morning without a word to anybody, because of a dream his wife had.', ways: ['key'] },
    { t: 'The beat patrolman had sore feet, and sat down on the loading dock to rest them. He rested them for two hours.', ways: ['night'] },
    'Somebody had been there the night before with a bigger truck. There was nothing left on the floor but a shoe.',
  ],
  turns: [
    { key: 'bonded', blurb: "{place} holds whisky that has paid its duty and waits for a boat. The night watchman is somebody's uncle, and the somebody is not saying whose.", from: 1934, pay: 1.2 },
    { key: 'cold', blurb: '{place} has two tons of frozen meat, a broken compressor and a sale on Tuesday. By Tuesday the meat is gravy. Move it Monday.', odds: 0.04, pay: 0.8, heat: -1 },
    { key: 'holiday_stock', blurb: 'Every toy soldier, tin drum and tinsel angel in the city sits in {place} for six weeks before Christmas, and the lock on the door is the same one they bought in 1931.', months: [8, 9, 10], pay: 1.3 },
    { key: 'tenant', blurb: "Somebody rents half of {place} for a business of his own and just brought in forty crates of things he'd rather the landlord didn't see. He's been sweating through his collar all week.", pay: 0.9, heat: -2 },
    { key: 'fire_damaged', blurb: '{place} had a small fire last week, and the insurance company has not sent anyone yet. Everything in it is damaged, so cheap, and everything smells of smoke, so nobody asks.', odds: 0.05, pay: 0.8 },
  ],
  leads: [
    { def: 'truck', chance: 0.35, note: 'The foreman says the load goes out at five on Tuesdays. The driver carries no gun, only a rosary on the mirror and a great deal of faith.' },
  ],
  more: [
    { title: 'The cage', text: 'The truck is full to the doors. At the back, past the crates, there is a wire cage with its own padlock and nothing in the paperwork about it. Somebody has hung a coat over the front so that nobody would ask.', opts: [
      { label: '"Get the crowbar."', hint: 'The truck will have to make room.', role: 'mechanic', skill: 'cunning', base: 0.5, ok: { pay: 1.7, heat: 2 }, bad: { pay: 0.9, heat: 9, fx: 'seen' }, okText: 'Furs, eleven of them, in brown paper. The foreman had been robbing his own warehouse for a year, and he was in no position to report it.', badText: 'The cage had a bell of its own that had nothing to do with the rest of the building. You left the crowbar there, and a glove.' },
      { label: '"Whoever hung that coat can keep it."', hint: 'A full truck, and home.', ok: {}, okText: 'You took the padlock off the back door with you and hung it on a nail at home.' },
    ] },
  ],
});
