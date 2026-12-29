// A crap game at the feast. (A crime: see ../kit.ts.)
import { Hold } from '../kit';

export const dice = new Hold({
  key: 'dice', label: 'A crap game at the feast', noun: 'the crap game',
  blurb: 'For ten nights the feast fills {street} with sausage smoke and brass. Behind the bandstand there is room for a blanket and a pair of dice.',
  cat: 'hustle', from: 1920, to: 2019, pace: 'quick',
  place: { heritage: ['italian'], months: [7, 8] },
  scene: 'door',
  crew: [1, 2], roles: ['muscle', 'eyes'], lead: { presence: 0.5, acumen: 0.5 },
  fits: { gambler: 0.06, oldschool: 0.04 },
  pay: [400, 2200], heat: 2, danger: 0.08, base: 0.76, respect: 2,
  beats: ['stickup', 'beat_cop'],
  ways: [
    { key: 'bandstand', label: 'Behind the bandstand, under the lights', hint: "The priest pretends he's looking at the saint. Everybody else plays.", skill: 'presence',
      win: [
        "The priest found something to look at in the sky, the band played louder, and behind the bandstand the blanket went down and the dice came out. The feast's collection ran short by a fat envelope.",
        'Under the bandstand lights, with the feast roaring round them, a hundred men knelt in the dirt like a congregation and made their offering to a different saint.',
      ] },
    { key: 'floating', label: 'A floating game, a new cellar every night', hint: 'Harder on the cops, harder on the stick-up men, harder on your knees.', skill: 'cunning', heat: -1,
      win: [
        'A new cellar every night, the cops always one cellar behind, and the stick-up men, who are not clever, one behind them.',
        'A new cellar every night and a boy on every corner to pass the word. The dice ran eleven nights and not one policeman got his coat dirty.',
      ] },
  ],
  mess: [
    "Somebody's cousin shot a seven he had no business shooting, and the argument carried to the next parish.",
    { t: 'A stick-up man in a stocking mask came down the cellar stairs. He was very quickly sorry.', ways: ['floating'] },
    { t: 'The tuba player put down his tuba and joined the game, and the whole of {street} noticed the hole in the march.', ways: ['bandstand'] },
  ],
  fail: [
    { t: 'The feast broke up early for rain. The bandstand stood empty and the dice stayed in your pocket, warm and useless.', ways: ['bandstand'] },
    { t: "The cops weren't a cellar behind that night. They were in it, with a very large lamp.", ways: ['floating'] },
    { t: "The boy on the corner sent them all to last night's cellar. The woman who lives there charged them for coffee.", ways: ['floating'] },
    'The dice turned out to belong to somebody, and he came for them with four cousins.',
  ],
  turns: [
    { key: 'procession', blurb: "At six the saint goes down {street} on eight men's shoulders, with dollar bills pinned to his robe. The whole district is on the pavement with its pockets full, and the confraternity will bet on anything that moves, including the saint.", pay: 1.15 },
    { key: 'fireworks', blurb: 'On the last night of the feast the fireworks go up over {street} at ten. For forty minutes nobody is looking at anything below the rooftops, and the women are all saying ooh.', pay: 1.2, odds: 0.03 },
    { key: 'sausage', blurb: 'The sausage stand on {street} has run a floating crap game behind its grill for six years, which would be fine, except now it floats into the wrong hands. The owner smells of onions and asks for help very politely.', odds: 0.04, pay: 0.9 },
    { key: 'veterans', blurb: 'The veterans of the district play on feast nights with the last of their pay envelopes. One of them has been winning more than anybody ought, and he rolls with his left hand.', odds: 0.02, heat: 1 },
  ],
  more: [
    { title: 'The navy', text: 'It is the last night of the feast, the band has packed up, and the blanket is covered in money. A crowd of sailors has come singing along {street}, paid that afternoon, and they want to know if this is where the dice are.', ways: [0], opts: [
      { label: '"Make room for the navy."', hint: "A month's pay in every pocket. There are nineteen of them.", skill: 'presence', base: 0.56, ok: { pay: 1.6, heat: 3 }, bad: { pay: 0.7, heat: 6, fx: 'hurt_crew' }, okText: "You had their pay by one o'clock. You bought them all breakfast with it, and they sang.", badText: 'They won for an hour, and then they lost, and then one of them picked up the dice and looked at them.' },
      { label: '"Blanket up. Good night, gentlemen."', hint: 'What is on the blanket, and home.', ok: {}, okText: 'You gave the saint his ten per cent, in the box, where the priest could see you do it.' },
    ] },
  ],
});
