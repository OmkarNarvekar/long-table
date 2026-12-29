// Pad the relief payroll. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const relief = new Talk({
  key: 'relief', label: 'Pad the relief payroll', noun: 'the relief rolls',
  blurb: 'A relief project on {street} employs four hundred men at thirty cents an hour to dig a trench, and it has been paying six hundred for a month.',
  cat: 'paper', from: 1933, to: 1943,
  place: { wealthMax: 3 },
  crew: [1, 2], roles: ['inside', 'books'], lead: { cunning: 0.5, acumen: 0.5 },
  fits: { connected: 0.06, crooked: 0.05, collegeman: 0.04 },
  pay: [1500, 7500], heat: 4, danger: 0.02, base: 0.66, respect: 3,
  beats: ['inspector_early', 'deadline', 'press', 'crooked_clerk'],
  ways: [
    { key: 'foreman', label: 'A foreman who adds names', hint: 'Dead men, children and a very large Mr. Smith. The cheques go to a barber.', skill: 'cunning', need: 'tip', odds: 0.06,
      win: [
        'The foreman added names: dead men, children and a very large Mr. Smith. The cheques went to a barber, and the trench was dug by the men who were really there.',
      ] },
    { key: 'paymaster', label: "The paymaster's slate", hint: 'Twenty minutes with the books and nobody the wiser. Dull, steady and fairly safe.', skill: 'acumen', roles: ['books'],
      win: [
        "Twenty minutes with the books and nobody the wiser. The paymaster's slate came out two hundred men heavier, and the cheques were drawn on the Friday.",
      ] },
    { key: 'lumber', label: 'A truck of project lumber that goes home with the foreman', hint: 'Every house in the district gets a new porch. Everybody says thank you.', skill: 'nerve', odds: 0.01, heat: 2,
      win: [
        'A truck of project lumber went home with the foreman. Every house in the district had a new porch by Easter, and everybody said thank you.',
      ] },
  ],
  mess: [
    { t: 'A relief inspector noticed that the crew in the photograph had the same face in the front row eleven times.', ways: ['foreman', 'paymaster'] },
    "A man in the trench said he had never been paid for a week he hadn't worked, and was overheard.",
    { t: 'One of the porches was still painted government green.', ways: ['lumber'] },
  ],
  fail: [
    { t: 'The audit came a month early. The auditor, a young man in a hat, counted every man twice, and the payroll was back to its true size by dinner.', ways: ['foreman', 'paymaster'] },
    "A man on the project wrote to the President, and the President's office wrote to the project.",
    { t: 'The lumber had been counted, and then it had been nailed to something.', ways: ['lumber'] },
  ],
  turns: [
    { key: 'park', blurb: 'A project to dig a park in {hood} has six hundred names on the books and three hundred men in the pit. The foreman is a cousin of somebody, and the somebody eats well.', pay: 1.1 },
    { key: 'road', blurb: 'The road gang on the avenue has forty men on the payroll for every thirty at the kerb. The engineer counts from the office, with the door shut.', odds: 0.03 },
    { key: 'writers', blurb: 'A project for out-of-work artists on {street} has forty painters on the books. Nine of them have ever held a brush, and three of those were house painters.', pay: 0.9 },
    { key: 'winter', label: 'Pad the relief payroll in the cold', blurb: 'In the dead of winter the relief rolls on {street} swell by half. The paymaster has a long queue, a short temper and a cold in the head.', months: [11, 0, 1], pay: 1.2 },
  ],
  more: [
    { title: 'Eight hundred shovels', text: "The names are all on the sheet, and the dead are drawing thirty cents an hour. The foreman says there's a shed with eight hundred new shovels in it, for four hundred men, and a hardware man in the next county who would like to meet them.", ways: [0, 1], opts: [
      { label: '"Half the shovels. They can take turns."', hint: 'The shovels have a stamp on the handle.', skill: 'acumen', base: 0.56, ok: { pay: 1.5, heat: 2 }, bad: { pay: 0.9, heat: 9 }, okText: 'The trench is no further along than it was. It was always going to be that sort of trench.', badText: 'The hardware man sold them back to the government, and the government recognised the handles.' },
      { label: '"Leave them something to lean on."', hint: 'The names, and that is all.', ok: {}, okText: 'Four hundred men leaned on them till Christmas.' },
    ] },
  ],
});
