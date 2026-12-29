// Cars for the chop shop. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const cars = new BreakIn({
  key: 'cars', label: 'Cars for the chop shop', noun: 'the cars',
  blurb: 'The chop shop under the el pays by the car, no questions, and this month the owner is crazy for Cadillacs.',
  cat: 'theft', from: 1925, to: 2019, pace: 'week', oneGo: true,
  dark: true,
  place: {},
  crew: [0, 2], roles: ['wheelman', 'mechanic'], lead: { cunning: 0.5, nerve: 0.5 },
  fits: { orphan: 0.06, slow: -0.04, robust: 0.02 },
  pay: [400, 1800], heat: 3, danger: 0.04, base: 0.76, respect: 1,
  beats: ['beat_cop', 'owner_back'],
  ways: [
    { key: 'street', label: 'Off the street, one at a time', hint: 'A slim jim and a steady hand.', skill: 'nerve',
      win: [
        'A slim jim, a steady hand and a quiet engine. The Cadillac was off {street} in forty seconds, and the owner will be told in the morning, over eggs.',
        'The third car of the night and the easiest. The owner was at dinner, the street was dark, and the engine turned over like it had been waiting.',
      ] },
    { key: 'lot', label: "Off a dealer's lot, six at once", hint: 'A man who knows the lot, a car carrier, and more luck than you deserve.', skill: 'cunning', pay: 1.6, heat: 2, roles: ['mechanic'],
      win: [
        "Six cars went up the ramp of the carrier in the dark, and the night man at the dealer's lot had a fine view of the sky.",
        'The man who knew the lot knew the gaps in its lights, and six cars went out of the gate one after another with their headlamps off, like a funeral.',
      ] },
  ],
  mess: [
    'A patrol car came round the corner just as the last of them pulled out, and nobody will forget that chase, least of all the man with the fruit cart.',
    "One of the cars wouldn't start, and the man who was meant to be driving it stood in the street a long minute with a face like a dropped pie.",
  ],
  fail: [
    { t: 'The Cadillac had a horn that stuck, and it was the loudest thing in the district. Dogs three streets over joined in.', ways: ['street'] },
    { t: 'The lot was empty. The dealer moved the stock that afternoon for no reason anyone could find, and the night man was waiting by the gate with a flashlight and a long face.', ways: ['lot'] },
    'The chop shop had been raided that morning. You drove about for half the night with something very shiny and nowhere to take it.',
  ],
  turns: [
    { key: 'dealer', blurb: 'A dealer on {street} has twelve new cars on the lot and one night man, who has a girl. She comes by at ten. He is not looking at the cars.', pay: 1.1, odds: 0.03 },
    { key: 'valet', blurb: "The garage on {street} keeps the rich men's cars overnight. The night boy can be taught to leave a key in the wrong pocket, for a five.", odds: 0.05, heat: -1 },
    { key: 'export', blurb: "A man at the docks is shipping eighty cars overseas in containers and doesn't much mind whose they are. He says it with a toothpick in his mouth.", from: 1960, pay: 1.3, docks: true },
    { key: 'rental', blurb: 'A rental agency on {street} has a fleet of new cars and a manager who counts them on Fridays, and only on Fridays, with a clipboard, and his lips moving.', from: 1955, pay: 1.05 },
    { key: 'theatre', blurb: "The theatres let out at eleven, but the men who own the cars on the block are in the bars next door and won't be back before one.", night: true, odds: 0.05, wt: 0.9 },
    { key: 'showroom', blurb: 'The showroom on {street} pays a man to polish the cars. On Saturdays he leaves the keys of the demonstrators in a drawer, under a sandwich.', odds: 0.03 },
  ],
  leads: [
    { def: 'chop', chance: 0.35, note: 'The man who runs the garage under the el will pay double for one particular car. He knows where it sleeps at night, too. He asked about it twice and never once asked about the weather.' },
  ],
  more: [
    { to: 1968, title: "The doctor's car", text: 'The last one is round the corner by now. Across {street} a doctor has left his own car at the kerb with the engine running and the door open, and gone up some steps with his bag. It is long and black, and there is a fur rug in it.', opts: [
      { label: '"He makes a good living. Get in."', hint: 'The best car of the night. Its owner is coming back for it.', role: 'wheelman', skill: 'nerve', base: 0.5, ok: { pay: 1.5, heat: 3 }, bad: { heat: 10, fx: 'seen' }, okText: 'The chop shop kept the rug. The papers had the doctor on the kerb with his bag in his hand, and the baby was a girl.', badText: "The doctor's wife was in the back, asleep under the rug. She woke at the second corner, and she had a voice." },
      { label: '"Somebody up there is sick. Leave it."', hint: 'The night as it stands.', ok: { fx: 'honour' }, okText: 'You shut the car door for him, so the rug would stay dry.' },
    ] },
    { from: 1964, title: 'A passenger', text: 'The last one is round the corner by now, and whoever is driving it has stopped, and is waving at you. There is a seat with straps in the back of it. In the seat there is a boy of about two, awake, with a biscuit. He offers you the biscuit.', opts: [
      { label: '"Take him back. Drive like his mother."', hint: 'One car fewer, and nobody any the wiser.', ok: { pay: 0.8, fx: 'mercy' }, okText: 'She was still in the shop. She never knew the car had moved. There was not much left of the biscuit.' },
      { label: '"The firehouse on the corner. Then the car."', hint: 'The firemen will look after him. The police will look after you.', skill: 'discretion', base: 0.56, ok: { heat: 4 }, bad: { heat: 14, fx: 'outrage' }, okText: 'The firemen gave him a helmet. His picture was in the paper with it on.', badText: 'There is not a patrolman in {hood} without a child about that size.' },
    ] },
  ],
});
