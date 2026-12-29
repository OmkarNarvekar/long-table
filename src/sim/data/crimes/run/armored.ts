// Take an armoured car. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const armored = new Run({
  key: 'armored', label: 'Take an armoured car', noun: 'the armoured car', head: 'Armoured car taken',
  blurb: 'The armoured car that collects from the track and the department stores ends its week at a depot on {street}, and the whole week is in the back.',
  cat: 'heist', from: 1930, to: 2019, rank: 'soldier', federal: 1934,
  place: { venues: ['warehouse', 'garage', 'yard'] },
  theirs: true,
  crew: [3, 5], roles: ['gun', 'wheelman', 'inside'], lead: { nerve: 0.5, cunning: 0.5 },
  fits: { veteran: 0.12, hardened: 0.08, patient: 0.06, sharp: 0.06 },
  pay: [20000, 110000], heat: 32, danger: 0.45, base: 0.34, respect: 12,
  beats: ['guards', 'split', 'getaway', 'heat_after'],
  ways: [
    { key: 'depot', label: 'At the depot, with a guard on our side', hint: 'A guard with a bookie leaves a door on the latch.', skill: 'cunning', odds: 0.15, need: 'tip',
      win: [
        'The guard on the gate was sick that morning, or said he was, and the gate sat on the latch. The depot was a very quiet place for eleven minutes.',
        'The guard with the debts left the side door on the latch, as he was paid to. He was a long way off when the shouting started, studying the sky like it owed him money.',
      ] },
    { key: 'road', label: 'On the road, a truck across it', hint: 'Shotguns and a stolen dump truck. Loud, quick, and the neighbours will say they heard thunder.', skill: 'nerve', roles: ['wheelman'], heat: 6,
      win: [
        "The dump truck went across the road at the bend and the armoured car's brakes screamed. The rest was shotguns and noise, and for hours after you could still hear your own ears.",
        'The truck was across the road when the armoured car came round the bend, and the driver did what drivers do. A minute of shouting, then a great deal of metal being cut.',
      ] },
  ],
  mess: [
    "The armoured car's guard got off two rounds and they went into a shop front on {street}. The shop sold hats. The owner wants to talk about the hats.",
    { t: "It was done, but the truck was left behind with the keys in it and somebody's name in the logbook. Whose handwriting, God help us.", ways: ['road'] },
    { t: "The guard with the debts overdid it. He'd tied himself up, and the detectives asked him to show them how.", ways: ['depot'] },
  ],
  fail: [
    { t: "The depot had a new man on the gate that week, a very young one with a very old rifle. He didn't know the rules, and that is the worst thing in a guard.", ways: ['depot'] },
    { t: 'The armoured car came round the bend a quarter of an hour early, with a second car behind it that nobody had mentioned. Somebody should have been asked about that second car.', ways: ['road'] },
    { t: 'The guard on your side had told his wife, and she had sent him to confession. The gate was shut, and there was a priest standing beside it.', ways: ['depot'] },
    { t: 'The truck went across the road and stalled, and the armoured car went round it on the grass.', ways: ['road'] },
    'The back was full of nickels, a week of them, and nobody could lift one bag.',
  ],
  turns: [
    { key: 'department', blurb: 'Every Thursday the armoured car for the department stores on {street} stops twice at the same depot, and the second time the guards are tired and one of them is eating.', odds: 0.03 },
    { key: 'bank_run', blurb: "A bank's own armoured car does the Friday round of the branches on {street}, with one stop at a diner. The guards have a standing order there: two eggs, rye, and the whole crew in the booth.", from: 1940, pay: 1.1 },
    { key: 'christmas', blurb: "Come the week before Christmas the armoured cars run double, and the depot on {street} sits on an extra night's cash behind the same two locks. Same two. Nobody bought a third.", months: [10, 11], pay: 1.35, heat: 3 },
    { key: 'new_depot', blurb: "A new depot on {street} has a camera over the gate and a dog, and everybody says it's perfect. Nobody has looked at the loading bay, where a man props the door with a milk crate.", from: 1965, odds: -0.02, pay: 1.2 },
    { key: 'replacements', blurb: "With the drivers a week out on strike, the company is running the cars with replacements, two to a truck. They don't know the route, and they don't know each other, and one of them is already sick of the other.", odds: 0.06, heat: 2, wt: 0.7 },
    { key: 'cinemas', blurb: 'The armoured car that does the cinemas on {street} makes its pickup after the last show. The second guard is always asleep on the seat, with the picture still going in his head.', odds: 0.03 },
  ],
  leads: [
    { def: 'payroll', chance: 0.3, note: "The guard hasn't shut up since the armoured car went missing. Among other things he says a plant on {street} sends its cash round in a station wagon, with a kid at the wheel eating a sandwich." },
  ],
});
