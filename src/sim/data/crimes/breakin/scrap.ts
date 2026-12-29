// Move the war plant's copper. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const scrap = new BreakIn({
  key: 'scrap', label: "Move the war plant's copper", noun: 'the copper',
  blurb: 'The plant on {street} runs three shifts for the army. A ton of copper wire leaves the yard every week, and some honest soul in the ledger room writes it down as scrap.',
  cat: 'theft', from: 1941, to: 1950, pace: 'week', goods: true,
  place: { wealthMax: 2 },
  cargo: 'copper wire',
  crew: [2, 3], roles: ['wheelman', 'inside', 'eyes'], lead: { cunning: 0.5, nerve: 0.5 },
  fits: { offtheboat: 0.04, patient: 0.05, robust: 0.04, orphan: 0.04, honest: -0.06 },
  pay: [1800, 8000], heat: 7, danger: 0.07, base: 0.64, respect: 3,
  beats: ['watchman', 'dog', 'deadline', 'fence_low'],
  ways: [
    { key: 'gate', label: "Through the gate, on the foreman's say", hint: "The foreman signs for scrap and the truck leaves with wire. He wants a third, and he'll tell you it should be half.", skill: 'cunning', odds: 0.08, need: 'tip',
      win: [
        'The foreman signed for scrap and the truck went through the gate with copper wire under a tarpaulin. The sergeant on the gate saluted it.',
        'The foreman wanted a third and got a quarter. The reels of wire left the plant in the dark under a pile of broken pallets, one honest-looking load at a time.',
      ] },
    { key: 'salvage', label: 'In a truck marked for the salvage drive', hint: 'A flag on the door and two boys in scout hats. Nobody stops the salvage drive.', skill: 'presence', roles: ['wheelman'],
      win: [
        'A flag on the door and two boys in scout hats. Nobody stops the salvage drive, and the truck took the wire out the front gate to a cheer.',
        'The truck had the right flag and the right slogan, and the guard at the gate gave the boys in the back a nickel for the cause.',
      ] },
    { key: 'siding', label: 'Off the rail siding in the dark', hint: 'The cars sit all night. So do the guards, in the hut, with the radio.', skill: 'nerve', heat: 3,
      win: [
        'The cars sat on the siding all night and the guards sat in the hut with the radio, and the wire that was on the cars at midnight was somewhere else by one.',
        'The radio had a ball game on, and the guards listened with their feet on the stove while a whole car of copper was unloaded forty yards away in the dark.',
      ] },
  ],
  mess: [
    'A foreman counted the reels, found the count short, and has started asking about the trucks.',
    'A clerk in the plant office saw the truck leave at an odd hour and mentioned it at lunch to a man who writes things down.',
  ],
  fail: [
    'The wire went out on Monday that week instead of Thursday, and the yard was swept bare of everything but dust.',
    'An army auditor was at the plant that week with a little notebook and no sense of humour whatever.',
  ],
  turns: [
    { key: 'foundry', blurb: "The foundry on {street} melts down the army's scrap and weighs it in at night. The man on the scales is paid by the shift and not by the pound, and has opinions about both.", pay: 1.1 },
    { key: 'lead', blurb: 'A cable maker on {street} has a ton of lead sheathing in the yard for the army. The watchman is a veteran of the last war, promised a bonus he will never see, and he has said so to the dog.', odds: 0.03 },
    { key: 'shipyard', blurb: 'The shipyard on the pier builds for the Navy in copper, and the copper arrives faster than the paperwork ever has. A foreman there has a new hat and no explanation for it.', docks: true, pay: 1.25, heat: 2 },
    { key: 'drive', label: 'Take the salvage drive', blurb: 'The salvage drive has filled the lot behind the school on {street} with bedsprings, pots and a ton of brass. A truck is due Monday, and a truck could very easily come early. The ladies of the committee knit through everything.', from: 1942, to: 1945, odds: 0.04, heat: -2 },
    { key: 'surplus', label: 'Take the surplus lot', blurb: 'The war is over and the army is selling off surplus by the lot. The lot at the depot on {street} was counted by a sergeant who never was much good at it, and who has been seen buying drinks.', from: 1945, to: 1950, pay: 1.15 },
    { key: 'tin', blurb: 'The cannery on {street} has two tons of tin plate set aside for the war effort. The night man has a cousin who needs it more, and a truck.', pay: 0.9 },
  ],
  more: [
    { title: "The army's brass", text: "The foreman has a pencil behind each ear and is enjoying himself. He says there's brass as well. Shell cases, four tons, behind the paint shed under a sheet, and the army thinks they are in Ohio.", opts: [
      { label: '"Then let\'s not upset Ohio. Load it."', hint: "Brass pays better than copper. It also has the army's name on it.", skill: 'acumen', base: 0.5, ok: { pay: 1.7, heat: 4 }, bad: { pay: 0.9, heat: 12 }, okText: 'It went out in the same truck, over two nights, under a load of broken chairs. Ohio has written twice.', badText: 'The army counts shell cases. It counts them every Friday.' },
      { label: '"Copper only. I\'ve a cousin over there."', hint: 'The copper, and home.', ok: { fx: 'honour' }, okText: 'The foreman put one of the pencils away. He said he had a nephew over there himself.' },
    ] },
  ],
});
