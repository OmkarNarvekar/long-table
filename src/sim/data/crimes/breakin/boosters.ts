// Send in the boosters. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const boosters = new BreakIn({
  key: 'boosters', label: 'Send in the boosters', noun: 'the store',
  blurb: 'A department store on {street} carries more coats than it counts, and the girls in the fitting rooms have noticed which floorwalker is bored.',
  cat: 'theft', from: 1920, to: 2019, pace: 'week', oneGo: true, goods: true,
  place: { wealthMin: 3 },
  cargo: 'coats',
  crew: [1, 3], roles: ['talker', 'eyes'], lead: { cunning: 0.5, presence: 0.5 },
  fits: { handsome: 0.05, plain: 0.04, spendthrift: 0.03, honest: -0.05 },
  pay: [150, 950], heat: 2, danger: 0.04, base: 0.78, respect: 1,
  beats: ['beat_cop', 'seen', 'cop_cousin'],
  ways: [
    { key: 'liner', label: 'Coats with the lining cut out', hint: 'A girl in a fitting room with a razor blade and a long overcoat. A dozen furs in an afternoon.', skill: 'cunning',
      win: [
        'A dozen furs went out of the fitting room under a long overcoat with a razor-cut lining, and the girl who carried them smiled at the floorwalker on the way.',
        'The coat that went into the fitting room was a thin one and the coat that came out was a good deal fatter. It was a cold day, and nobody thought it strange.',
      ] },
    { key: 'faint', label: 'A fainting woman at the perfume counter', hint: 'Everybody comes to help. Nobody counts the watches.', skill: 'presence', odds: 0.03, roles: ['talker'],
      win: [
        'She went down at the perfume counter like a sack, and the whole floor came running, and nobody counted the watches at the next counter.',
        'The woman who fainted did it well, with a little cry and a little sigh, and a crowd of salesgirls with smelling salts. The watch tray was empty by the time she got up.',
      ] },
    { key: 'walker', label: 'The floorwalker looks the other way, at a price', hint: 'A tenth of the take, and he walks his floor very slowly.', skill: 'cunning', odds: 0.1, need: 'tip', heat: -2,
      win: [
        'The floorwalker walked his floor very slowly that afternoon, looking at the ceiling, and was paid a tenth for it in an envelope in the stairwell.',
        'The floorwalker was bored, and then he was paid, and then he got very interested in a window on the far side of the room.',
      ] },
  ],
  mess: [
    "A salesgirl who wasn't paid enough to be loyal and wasn't paid little enough to be quiet said something to the manager.",
    { t: 'A coat was missed that evening, then another, and the store detective has started to have a theory.', ways: ['liner', 'walker'] },
    { t: "The manager gave the woman who fainted some brandy, and she was back the next day for more of it. He'd begun to wonder.", ways: ['faint'] },
  ],
  fail: [
    { t: 'The store had a new detective that week, an ex-sailor, who knew a stolen coat when he saw one.', ways: ['liner', 'walker'] },
    { t: 'The fitting rooms were locked for the sale, and the girl with the razor was stuck in the corridor with a very obvious bulge.', ways: ['liner'] },
    { t: 'A doctor was buying scent for his wife. He knelt down, took her pulse and said in a loud voice that there was nothing the matter with her.', ways: ['faint'] },
    { t: 'Nobody came running. The salesgirls stepped over her. It was the third that week.', ways: ['faint'] },
    { t: 'The floorwalker was taken ill, and the man in his place was paid nothing and saw everything.', ways: ['walker'] },
    'The doors were shut at three for a stocktaking, with everybody still inside and a man at each one.',
  ],
  turns: [
    { key: 'bridal', blurb: 'The bridal salon on {street} has forty gowns on the racks and a floorwalker told to be gracious to everybody. He is gracious to the point of tears, and does not see the girl with the very large hatbox.', pay: 1.1 },
    { key: 'furs', blurb: 'The fur salon on {street} has a dozen sables on the rail with no tag but a price. Two girls are trying on a long coat in front of a very tall mirror, and taking their time about it.', pay: 1.2 },
    { key: 'new_man', blurb: 'The big store on {street} has a new security man, and the girls say he cares more for the lingerie counter than for the doors. His wife is said to be on the third floor, in hats, and not amused.', odds: 0.04, note: 'The new man is watching the wrong counter.' },
    { key: 'christmas', label: 'Send the boosters in at Christmas', blurb: 'The week before Christmas turns every department store on {street} into a stampede. The floorwalkers are too tired to count what goes out of the doors, and Santa Claus on the first floor is plainly drunk.', months: [10, 11], pay: 1.3, heat: 2 },
    { key: 'january', label: 'Send the boosters in for the sales', blurb: 'The January sales bring four thousand women a day through the doors on {street}, and not one store has enough girls on the floor. A woman could walk out in three cardigans.', months: [0, 1, 6, 7], pay: 1.15, odds: 0.03 },
  ],
  more: [
    { title: 'The fourth floor', text: "The girls are out by the side door, twice as fat as they went in. One of them says there's a sable on the fourth floor, on a dummy, with no chain on it, because the chain is being mended.", opts: [
      { label: '"Go back up. Take your time."', hint: 'A sable is worth the rest of it together.', skill: 'nerve', base: 0.48, ok: { pay: 1.9, heat: 3 }, bad: { pay: 0.9, heat: 7, fx: 'arrest_one' }, okText: 'She came down in the lift with it on, and a floorwalker held the door for her.', badText: 'There was no chain on it because there was a man behind the curtain.' },
      { label: '"They count sables. Home."', hint: 'The coats, and home.', ok: {}, okText: 'They stopped for cake on the avenue, four girls in nine coats, in June.' },
    ] },
  ],
});
