// Knock over a jeweller. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const jeweller = new BreakIn({
  key: 'jeweller', label: 'Knock over a jeweller', noun: 'the jeweller', head: 'Jewel robbery in {hood}',
  blurb: 'A jeweller on {street} keeps the good stones in a tray under the counter, and closes up alone on Thursdays, humming.',
  cat: 'heist', from: 1920, to: 2019, goods: true,
  place: { wealthMin: 3 },
  building: 'shop',
  crew: [1, 2], roles: ['talker', 'eyes'], lead: { nerve: 0.4, presence: 0.6 },
  fits: { handsome: 0.08, sharp: 0.05, hotblooded: 0.03 },
  pay: [2500, 12000], heat: 12, danger: 0.2, base: 0.55, respect: 5,
  beats: ['hero', 'alarm', 'seen', 'fence_low'],
  ways: [
    { key: 'smash', label: 'Smash the window and run', hint: 'Whatever is in the window. Crude, and the whole block hears it.', skill: 'nerve', heat: 5, pay: 0.6,
      win: [
        'The window went in with the first blow and the tray was in a bag with the second. A woman across the street started screaming before you reached the corner.',
        "Eleven seconds by the jeweller's own clock, and then the street was full of shouting and the car was round the corner with the door still swinging.",
      ] },
    { key: 'closing', label: 'Through the door at closing time', hint: 'A gun on the counter, the blinds down, and a man in an apron asking you to please not shout.', skill: 'presence',
      win: [
        'The blinds were down and the jeweller was calm, the calm of a man who has rehearsed this for twenty years in his sleep, and the good stones came out of the tray without a word.',
        'He was locking up when the door opened. He turned the key back the other way, slowly, so nobody would get upset, and asked if anyone wanted the light on.',
      ] },
    { key: 'appraisal', label: 'As buyers, for the good stones', hint: 'A good suit and a story about a wedding. The tray comes out all by itself.', skill: 'presence', roles: ['talker'], odds: 0.05, pay: 1.25, trait: 'handsome',
      win: [
        'The suit was a good one and the story about the wedding was better. The jeweller laid the tray on the counter himself and was still being helpful when the stones were already in a pocket.',
        'The tray came out one stone at a time, each with a little speech, and by the end of the speeches the best of them had been swapped for glass.',
      ] },
  ],
  mess: [
    { t: "The jeweller had a button under the counter, and by the time anybody noticed he'd pressed it the street was full of men in uniform eating the free cigars.", ways: ['closing', 'appraisal'] },
    'A stone fell out of a bag onto the pavement, and the street will be talking for years about the man who stooped for it.',
    { t: 'The glass went everywhere, and so did the blood, all of it yours. There was enough on the sill to paint a door.', ways: ['smash'] },
    { t: "The window dresser couldn't help himself. He stopped to straighten a necklace, and a man out with his dog saw him do it.", ways: ['dresser'] },
  ],
  fail: [
    'The jeweller had a brother in the back with a revolver he had never fired and was very glad of the chance.',
    'The tray was glass. The good stones were in the safe in the cellar, behind a door that was on no plan you were given, and the man who sold you the plan has a cousin in Newark.',
  ],
  turns: [
    { key: 'estate', blurb: "A jeweller on {street} bought a dead woman's collection from the family for a song, and it sits in his safe until the appraiser comes Friday. The family is still arguing over the price in the hallway.", pay: 1.25 },
    { key: 'exchange', blurb: 'The diamond exchange on {street} is a room of men in dark coats passing stones in envelopes and shaking hands on it. Fridays they all go home early, to their wives, for fish.', from: 1930, pay: 1.15, heat: 2 },
    { key: 'christmas', blurb: 'A jeweller on {street} has the Christmas window in. The whole stock sits in velvet trays for the week behind one pane of glass and a card that says Please Admire.', months: [10, 11], pay: 1.3, heat: 2 },
    { key: 'showroom', label: 'Knock over the showroom', blurb: 'A showroom on {street} is by appointment only: a bell, a very quiet man, and a buzzer that lets you in and locks the door behind you. Nobody gets a cigar.', from: 1950, odds: -0.03, pay: 1.3, heat: 2 },
    { key: 'dresser', blurb: 'The window dresser at a jeweller on {street} was fired after eleven years and is very sorry about it, in a bar, loudly. He knows every case, every key and which one rings.', approach: { key: 'dresser', label: 'The fired window dresser lets you in', hint: 'He knows the cases and the alarm. He wants a share and an apology, in that order.', skill: 'cunning', odds: 0.08 }, win: [{ t: 'The window dresser let you in by the stock-room door with a bow and an apology of his own. He knew the cases and which of them rang. He went home with his share and slept eleven hours.', ways: ['dresser'] }] },
    { key: 'pearls', blurb: 'A jeweller on {street} keeps a rope of pearls on a velvet stand in the window by day and in a tin by night. The tin has a lid and no lock, and he is proud of the lid.', odds: 0.03, pay: 1.1 },
  ],
  leads: [
    { def: 'gems', chance: 0.3, note: "The dealer who took the stones off your hands says, like it's nothing, that the cutters' courier walks the same eleven blocks every Thursday. Same blocks. Same hat." },
    { def: 'pawn', chance: 0.25, on: 'any', note: 'The fence who priced the stones says a pawnbroker on {street} has a safe with a good deal more in it than his sign lets on. Three balls over the door, he says, and a lot more than that inside.' },
  ],
});
