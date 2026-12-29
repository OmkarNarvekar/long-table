// Teach a welcher a lesson. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const lesson = new Lean({
  key: 'lesson', label: 'Teach a welcher a lesson', noun: 'the lesson',
  blurb: '{victim} has been telling people on {street} that the shylock can whistle for it. He does the whistle.',
  cat: 'muscle', from: 1920, to: 2019, pace: 'quick', victim: 'civilian', mark: 'm',
  place: {},
  crew: [0, 1], roles: ['muscle'], lead: { nerve: 1 },
  fits: { cruel: 0.06, hotblooded: 0.06, robust: 0.04, merciful: -0.08 },
  pay: [200, 800], heat: 3, danger: 0.06, base: 0.82, respect: 2,
  beats: ['hard_case', 'sob_story'],
  ways: [
    { key: 'fists', label: 'Fists, in the alley', hint: 'He will walk again.', skill: 'nerve', harm: 'beating',
      win: [
        'It was done in the alley in four minutes by the light of one lamp. He will walk again, and he will think about it every time it rains.',
      ] },
    { key: 'bat', label: 'A bat, in front of his building', hint: 'For the neighbours to see.', skill: 'nerve', heat: 3, menace: 4, harm: 'beating',
      win: [
        'In front of his own building with the neighbours at the windows, so they would see and tell the rest. They told it well.',
      ] },
    { key: 'wife', label: 'In front of his wife', hint: 'Nobody forgets it, least of all her.', skill: 'nerve', menace: 5, honour: -4, trait: 'cruel', harm: 'kin',
      win: [
        'In front of his wife, who did not scream. That was the worst of it. He will be a different man in the shop on Monday.',
      ] },
  ],
  mess: [
    'The lesson was taught, but a boy on the stairs saw whose cars were at the kerb, and that boy remembers cars.',
    "He took it badly and said so, loudly, to a man on a bench who turned out to be a detective's father.",
  ],
  fail: [
    'The welcher had a gun in the drawer of his shop counter and a sudden rush of courage. Nobody enjoyed what followed.',
    'His brothers were in the building, all four of them, and the lesson was over before it started.',
  ],
  turns: [
    { key: 'loudmouth', blurb: '{victim} has been telling the whole of {street} what he thinks of the family, at the top of his voice, in a bar, standing on a stool.', odds: 0.03 },
    { key: 'card_game', blurb: "{victim} runs a card game in the back of a shop on {street} and hasn't kicked up a share. He thinks the family can't count.", pay: 1.2 },
    { key: 'informer', blurb: '{victim} has been seen talking to a man from the precinct more than once. Both times he was holding a cup of coffee, and neither time was he drinking it.', heat: 2, odds: -0.03, pay: 1.15 },
    { key: 'bully', blurb: "A bully on {street} takes money off children on their way to school. He took a boy's lunch Tuesday. The whole street would be grateful, and the mothers would bring pie.", pay: 0.5, heat: -2, odds: 0.05 },
  ],
  leads: [
    { def: 'collect', chance: 0.4, note: "A neighbour watched the whole thing from his window with a glass of milk. He has a debt of his own that wants collecting, and he asks, hat in hand, if you'd call." },
  ],
  more: [
    { title: 'The butcher', text: "{victim} has been taught. He is sitting against the wall with his hat in his lap, and he says he isn't the only one. There's a butcher on the next block who does the whistle too, and does it better.", opts: [
      { label: '"Show me the butcher."', hint: 'A second debt on the same evening.', role: 'muscle', skill: 'nerve', base: 0.55, ok: { pay: 1.8, heat: 2, fx: 'menace' }, bad: { pay: 0.9, fx: 'hurt_crew' }, okText: 'The butcher paid across the counter in an apron, and put in two pounds of veal.', badText: 'It was a very large butcher, holding what butchers hold.' },
      { label: '"One a night. Go and wash your face."', hint: 'The one you came for.', ok: {}, okText: 'He said thank you, which surprised both of you.' },
    ] },
  ],
});
