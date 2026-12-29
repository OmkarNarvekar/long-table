// Shake loose a permit. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const permit = new Talk({
  key: 'permit', label: 'Shake loose a permit', noun: 'the permit',
  blurb: 'A builder on {street} has been waiting eleven weeks on a permit that should have taken eleven days, and he has begun to say, in front of witnesses, that everybody has a price.',
  cat: 'fix', from: 1920, to: 2019,
  place: { wealthMin: 2 },
  crew: [0, 1], roles: ['fixer', 'books'], lead: { acumen: 0.5, presence: 0.5 },
  fits: { connected: 0.06, collegeman: 0.05, crooked: 0.04 },
  pay: [900, 7000], heat: 3, danger: 0.02, base: 0.64, respect: 3,
  beats: ['crooked_clerk', 'inspector_early', 'honest_man', 'press'],
  ways: [
    { key: 'envelope', label: 'An envelope on the right desk', hint: 'The cheapest way and the most common. It depends on the desk.', skill: 'presence', cost: 200,
      win: [
        'An envelope on the right desk, and the permit came through next morning with a note about how sorry they were for the delay.',
      ] },
    { key: 'councilman', label: "A call from the councilman's office", hint: 'The permit arrives that afternoon with an apology. The councilman remembers who asked.', skill: 'presence', odds: 0.06, need: 'debt', heat: -2,
      win: [
        "The call came from the councilman's office, and the permit arrived that afternoon with an apology and a stamp. The councilman will remember who asked.",
      ] },
    { key: 'stairs', label: 'An inspector who has an accident on the stairs', hint: "It is nobody's fault, which is the point. A new man is sent, and he has been told.", skill: 'nerve', odds: 0.02, heat: 4, menace: 2,
      win: [
        "The inspector had an accident on the stairs. Nobody's fault, which is the point. A new man was sent, and he had been told.",
      ] },
  ],
  mess: [
    'The permit came, but the clerk who stamped it was seen leaving by the back door with his hat low, and a reporter noticed.',
    { t: 'The builder boasted about it at a dinner, and the man at the next table was no friend.', not: ['stand', 'church_hall'] },
  ],
  fail: [
    'The permit was refused a third time with a new reason, and the clerk would not look up.',
    'A young inspector sat in the office that week, with a good school behind him and a terrible memory for faces.',
  ],
  turns: [
    { key: 'church_hall', blurb: 'The parish wants a hall built behind the church on {street}. The city has sat on the permit for four months over a drawing nobody can find, and the monsignor has started praying at the clerk by name.', odds: 0.03, pay: 0.8, heat: -1 },
    { key: 'stand', blurb: 'A man with a fruit stand on {street} wants to put up a canopy. He has had nine visits from an inspector who says it is the wrong green.', odds: 0.04, pay: 0.75, heat: -1 },
    { key: 'landmark', blurb: 'A contractor with a wrecking crew on {street} found out the building he is paid to pull down is a landmark. He found out an hour after he started, from a man with a clipboard and a hat.', odds: -0.02, pay: 1.1 },
    { key: 'cinema', label: 'Shake loose a cinema permit', blurb: 'A man is building a picture house on {street}. The permit has been in the post since spring, three clerks have told him so, and he has begun to suspect the post.', from: 1930, pay: 1.2 },
    { key: 'tower', label: 'Shake loose a zoning permit', blurb: 'A developer wants a tower on {street}. The zoning board has asked the same question three times in three different ways, and each time the answer cost him lunch.', from: 1955, pay: 1.4, odds: -0.03, heat: 2 },
  ],
  leads: [
    { def: 'bid', chance: 0.3, note: "The builder whose permit came through has a contract to bid on. He's heard the bidding is crooked, and he wants to be on the right side of the crook." },
  ],
  more: [
    { title: 'Eleven more', text: 'The permit is stamped. The man at the desk has eleven others in front of him, all late, all builders, and he squares up the pile with both hands so that you can see how thick it is.', ways: [0, 1], opts: [
      { label: '"Give me their names."', hint: 'Eleven men in a hurry. One of them will know somebody.', skill: 'acumen', base: 0.56, ok: { pay: 1.6, heat: 3 }, bad: { heat: 9 }, okText: 'Nine of them were pleased to hear from you. The other two had already paid somebody else for nothing, and were embarrassed.', badText: "The sixth name on the pile was the commissioner's son-in-law." },
      { label: '"Just the one. Buy yourself a better lamp."', hint: 'One stamp, one envelope.', ok: {}, okText: 'He did buy the lamp. It is green.' },
    ] },
  ],
});
