// Get the snow contract. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const snow = new Talk({
  key: 'snow', label: 'Get the snow contract', noun: 'the snow contract',
  blurb: 'The city pays by the hour for every plough it hires after a snowfall, and when the sky goes the colour of dishwater the men who own the ploughs start to count their money.',
  cat: 'politics', from: 1920, to: 2019,
  place: { months: [10, 11, 0, 1, 2] },
  crew: [0, 2], roles: ['fixer', 'books', 'muscle'], lead: { acumen: 0.6, presence: 0.4 },
  fits: { connected: 0.06, collegeman: 0.04, greedy: 0.04 },
  pay: [3000, 16000], heat: 3, danger: 0.02, base: 0.62, respect: 4,
  beats: ['inspector_early', 'union_agent', 'rival_bidder', 'press'],
  ways: [
    { key: 'hours', label: 'Our ploughs, billed for twice the hours', hint: 'The inspector counts from the depot. He does not count from the street.', skill: 'acumen',
      win: [
        'The inspector counted the hours from the depot and not the street. The ploughs were billed for twice what they worked, and the city paid without a murmur.',
      ] },
    { key: 'other', label: "Make sure the other contractors' ploughs stay in the yard", hint: 'A potato in the exhaust, a rumour of a strike. Nobody is hurt, and the streets stay white.', skill: 'nerve', odds: 0.02, heat: 3,
      win: [
        "A potato in the exhaust and a rumour of a strike, and the other contractors' ploughs stayed in the yard. Nobody was hurt, and the streets stayed white until your trucks came.",
      ] },
    { key: 'forecast', label: 'A man at the weather bureau who sees it coming', hint: 'Two days ahead, a truck on every corner. The contracts are signed before it starts.', skill: 'cunning', odds: 0.04, need: 'tip', heat: -2,
      win: [
        'A man at the weather bureau saw it coming two days ahead. There was a truck on every corner when the first flake fell, and the contracts were signed before the sky went white.',
      ] },
  ],
  mess: [
    'A councilman asked why the same ploughs were out three nights when the snow fell on two.',
    'A driver had a long talk with a reporter in a diner at three in the morning.',
  ],
  fail: [
    'The snow melted by noon, the ploughs sat idle in the yard, and the contract was worth a handful of hours.',
    'The city hired its own trucks that year, and the old contractors stood in the depot with their hats in their hands.',
  ],
  turns: [
    { key: 'blizzard', label: 'Get the snow contract for the blizzard', blurb: 'A blizzard is forecast for Thursday. The city has eighty ploughs and needs two hundred, and the radio says it will be the worst in years, which the radio says every year.', pay: 1.3 },
    { key: 'airport', blurb: 'The airport wants its runways cleared before dawn and will pay whatever the man with the plough says. He says it slowly, over coffee.', pay: 1.4, heat: 2 },
    { key: 'commissioner', blurb: 'The new commissioner of public works wants to be seen doing something. The man who owns the ploughs knows his brother, and the brother knows a good restaurant.', odds: 0.04 },
    { key: 'election', blurb: 'The election is three weeks off and the mayor wants every street clear by Monday. The people who own the ploughs know it, and have put their prices in a very small font.', pay: 1.25, heat: 1 },
  ],
  more: [
    { title: 'The clipboard', text: 'The ploughs have been billed for twice the hours they did, and it is still coming down. The man at the city yard has been up two nights. If somebody else were to hold the clipboard, he says, he could lie down for an hour.', ways: [0], opts: [
      { label: '"Give me the clipboard."', hint: 'You could write down anything.', skill: 'acumen', base: 0.58, ok: { pay: 1.5, heat: 2 }, bad: { pay: 0.9, heat: 8 }, okText: 'The city was cleared four times that night, according to the clipboard. You could not see across {street}.', badText: "He didn't lie down. He rang the mayor's office from the telephone in the salt shed." },
      { label: '"Go home. We\'re rich enough tonight."', hint: 'Twice the hours will do.', ok: {}, okText: 'He slept at the yard, on the salt, with his hat over his face.' },
    ] },
  ],
});
