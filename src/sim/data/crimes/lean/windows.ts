// Send a message to a rival's place. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const windows = new Lean({
  key: 'windows', label: "Send a message to a rival's place", noun: 'the message',
  blurb: "{rival} has been selling on our side of {street} like it's a fair. The family wants it to stop, and the family would like nobody to die over a cannoli.",
  cat: 'family', from: 1920, to: 2019, pace: 'week', oneGo: true, victim: 'rival',
  place: {},
  crew: [1, 2], roles: ['muscle'], lead: { nerve: 1 },
  fits: { hotblooded: 0.06, cruel: 0.04, patient: -0.04 },
  pay: [0, 0], heat: 6, danger: 0.12, base: 0.78, respect: 3,
  beats: ['beat_cop', 'rival_men'],
  ways: [
    { key: 'bricks', label: 'Bricks through the windows at three in the morning', hint: "Plain enough. They'll know whose it was by breakfast.", skill: 'nerve',
      win: [
        'Bricks through the windows at three in the morning, and nobody saw anything. The owner swept up the glass on {street} next day with a face that said he knew whose it was.',
        'The glass went in with a sound like a dropped tray, and by morning the whole street knew who had been displeased. The owner put boards over the hole and did not complain.',
      ] },
    { key: 'visit', label: 'Two men in good coats at the lunch hour, and a quiet word with the owner', hint: 'Nothing broken. Nobody in that room forgets who stood at the counter, and who ordered nothing.', skill: 'presence', heat: -2,
      win: [
        'Two men in good coats at the lunch hour and a quiet word with the owner at the end of the counter. Nothing was broken, and nobody in the room forgot who stood there.',
        'They had lunch, they paid, and they left a very large tip. The owner understood the tip better than anything he had understood in years.',
      ] },
    { key: 'supplier', label: "Turn the supplier's truck back at the corner", hint: "No bread, no beer, no ice. A place can't argue with an empty cooler.", skill: 'cunning', heat: -2,
      win: [
        "The supplier's truck was turned back at the corner. No bread, no beer, no ice, and a place can't argue with that. By Thursday it stopped trying.",
        'The truck came round the corner of {street} at six and there was a man standing in the road. The driver knew him, and turned round and went home.',
      ] },
    { key: 'car', label: "Burn the owner's car outside his house", hint: 'His wife will watch it from the window in her slip. That does not get forgiven.', skill: 'nerve', heat: 3,
      win: [
        "The owner's car burned outside his house in the small hours. His wife watched from the window, the street came out in its nightclothes, and the family was not forgiven quickly.",
        'It was a handsome car and it made a handsome fire. The owner stood in his dressing gown and watched it with the face of a man who had been warned.',
      ] },
  ],
  mess: [
    { t: 'A woman across the street saw a car and wrote down the number. Her husband told her to throw it away.', ways: ['bricks', 'car', 'supplier'] },
    { t: 'A patrolman on the corner heard the glass and took his time arriving.', ways: ['bricks'] },
    { t: 'One of the good coats had a laundry ticket pinned to it, with an address.', ways: ['visit'] },
    'The owner told everybody who came in that week whose name to remember, and he spelled it for them.',
  ],
  fail: [
    'The place was guarded that night by four men on chairs with shotguns on their knees, and the street was the quietest it had ever been.',
    'The rival owner had friends in the precinct, and the precinct sent a car to sit outside his door till morning.',
  ],
  turns: [
    { key: 'corner', blurb: 'A boy from {rival} stands on the corner of {street} every night with a paper bag, doing nothing. Everybody knows who pays him. He has taken to whistling.', odds: 0.03 },
    { key: 'bars', blurb: '{rival} has offered the bars on {street} a better price, and two of them said yes before the salesman finished his drink.', heat: 2 },
    { key: 'cousin', blurb: 'A cousin of a man in the family has taken a job with {rival}, and the family would like him reminded where his people are. His mother has already been told he is sick.', odds: 0.04, heat: -2 },
    { key: 'wreath', blurb: '{rival} sent a wreath the size of a door to a funeral on {street} that was not theirs. There was a ribbon on it with their name. The family has noticed.', odds: -0.02 },
  ],
  /** It is for when somebody is selling on your corner or the families are at odds, and never a routine. */
  open: ({ w, p, o }) => {
    if (!o) return false;
    const friction = w.wars.some((x) => !x.ended && (x.a === o.id || x.b === o.id)) || o.goal?.kind === 'expand' || o.goal?.kind === 'avenge';
    return friction && !(w.jobs ?? []).some((j) => j.def === 'windows' && j.leader === p.id && w.day - j.offered < 150);
  },
});
