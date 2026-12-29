// Move the knock-offs. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const knockoffs = new Run({
  key: 'knockoffs', label: 'Move the knock-offs', noun: 'the knock-offs',
  blurb: 'A shipping container from overseas holds forty thousand handbags with the right name sewn inside, and the man at the swap meet will take all of them and ask nothing.',
  cat: 'paper', from: 1978, to: 2019, federal: 1980, goods: true,
  place: {},
  cargo: 'handbags',
  crew: [1, 3], roles: ['books', 'inside', 'talker'], lead: { acumen: 0.6, cunning: 0.4 },
  fits: { greedy: 0.05, modern: 0.05, collegeman: 0.04, honest: -0.04 },
  pay: [2000, 16000], heat: 5, danger: 0.02, base: 0.64, respect: 3,
  beats: ['inspector_early', 'fence_low', 'agents', 'wrong_cargo'],
  ways: [
    { key: 'container', label: 'Buy a container, label it, and move it fast', hint: 'Bulk and speed. The port is full of men who can see one thing and not another.', skill: 'acumen', roles: ['books'],
      win: [
        { t: 'A container, a label and a quick move. The port was full of men who could see one thing and not another, and the shipment was on its way to the swap meets before the paper dried.', not: ['films'] },
      ] },
    { key: 'loft', label: 'A loft with a dozen sewing machines', hint: 'Cheaper cloth and a closer market. The women sew for a dollar an hour and ask no questions.', skill: 'cunning', odds: 0.03, pay: 1.1, heat: 3,
      win: [
        { t: 'A dozen sewing machines in a loft, women sewing for a dollar an hour and asking no questions. The goods were stitched and shipped by the end of the month.', not: ['films', 'watches', 'perfume'] },
      ] },
    { key: 'meet', label: 'Move them through the swap meets', hint: 'Slow, and in cash. The stallholders are happy to be told it is a reproduction.', skill: 'presence', odds: 0.02, heat: -2,
      win: [
        'Slow, and in cash. Every stallholder at the swap meet was happy to be told the goods were a reproduction, and happier to sell them as the real thing.',
      ] },
  ],
  mess: [
    { t: "A customs inspector looked into the container, then into the manifest, then into the leader's eyes.", ways: ['container'], not: ['films'] },
    'A woman at a swap meet held one up to the light and said, in a clear voice, that it was not the real thing.',
    'The name had one letter wrong, and a schoolteacher noticed it.',
  ],
  fail: [
    { t: 'The container was seized at the port on a tip, forty thousand pieces and a lawyer from the brand in a very good coat.', ways: ['container'], not: ['films'] },
    'The market had fifty other sellers that week with the same goods, and by Friday the price had fallen to nothing.',
    'The brand had sent two young men with a camera, and they bought one of everything.',
  ],
  turns: [
    { key: 'watches', blurb: 'A container of watches with the right name on the dial sits in the port under a customs seal. The man in the office is a friend, and he likes the look of one on his wrist.', pay: 1.2, win: [{ t: "They keep very good time until about Thursday, and by Thursday they'd all been sold.", ways: ['loft'] }] },
    { key: 'perfume', blurb: 'A shipment of perfume in the right bottle and the wrong contents waits in a warehouse near {street}. It smells like a bus station in a dress.', odds: 0.03, win: [{ t: 'The bottles were right. By the time that anybody got home and took the stopper out, you were in another street.', ways: ['loft'] }] },
    { key: 'sneakers', label: 'Move the knock-off sneakers', blurb: 'Every child in {hood} wants the sneakers. They cost two hundred dollars in the shops and forty in a container from overseas, and the children cannot tell, or will not.', from: 1980, pay: 1.1 },
    { key: 'tourists', blurb: 'The tourists come through {street} in July with their cameras, their cash and an appetite for a bargain. They will buy a gold watch off a man with no shirt.', months: [5, 6, 7], pay: 1.25 },
    { key: 'films', label: 'Move the knock-off films', blurb: 'A man in a loft on {street} has a hundred machines that can copy a film overnight. The film is not even in the cinemas yet, and he sells it with the popcorn.', from: 1998, pay: 1.3, heat: 2, win: [{ t: 'A hundred machines ran all night, and by Friday the whole of {hood} knew how it ended.', ways: ['container', 'loft'] }] },
  ],
  more: [
    { title: 'The real shop', text: "Every bag has gone. The woman who has the real shop on the avenue, the one with the doorman, has been to see the man at the swap meet. She can't tell them apart either. She would like three hundred.", opts: [
      { label: '"Front window, or back room?"', hint: 'The best customer there is, unless she is something else.', skill: 'acumen', base: 0.54, ok: { pay: 1.6, heat: 3 }, bad: { pay: 0.9, heat: 9 }, okText: 'They have been in the front window since the spring, at eleven times the price. Last week a real one was returned to her as a fake.', badText: 'She could tell them apart in the dark. So could the two men from the company, behind the mirror.' },
      { label: '"We don\'t sell to amateurs."', hint: 'What went at the swap meet.', ok: {}, okText: 'She was insulted. She bought one for herself on the Sunday, in dark glasses.' },
    ] },
  ],
});
