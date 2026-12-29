// Rob the pawnbroker. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const pawn = new BreakIn({
  key: 'pawn', label: 'Rob the pawnbroker', noun: 'the pawnshop',
  blurb: "The pawnbroker on {street} keeps forty thousand dollars of other people's wedding rings in a safe he has never trusted, under a sign that says nobody is ever robbed twice.",
  cat: 'theft', from: 1920, to: 2019, goods: true,
  shut: true,
  place: { wealthMax: 3, venues: ['storefront'] },
  building: 'shop', cargo: 'pledged watches',
  crew: [1, 2], roles: ['mechanic', 'eyes'], lead: { cunning: 0.5, nerve: 0.5 },
  fits: { patient: 0.05, sharp: 0.04, hotblooded: 0.03, greedy: 0.03 },
  pay: [1000, 5500], heat: 5, danger: 0.08, base: 0.64, respect: 2,
  beats: ['alarm', 'owner_back', 'fence_low', 'dog'],
  ways: [
    { key: 'sunday', label: 'Through the skylight on a Sunday', hint: 'The street is empty, the church bells cover the noise, and the safe is older than the man who owns it.', skill: 'cunning', roles: ['mechanic'],
      win: [
        'The skylight came out on a Sunday morning when the street was empty and the church was full. The safe was older than the man who owned it and a good deal less patient.',
        'The street was at Mass, and the pawnbroker was at Mass, and by the time the bells stopped the safe was open and the wedding rings were in a coat.',
      ] },
    { key: 'customer', label: 'As a customer, with a gun in the coat', hint: 'A pledge ticket is a very small piece of paper. The counter is a very long one.', skill: 'nerve', heat: 3,
      win: [
        'The pawnbroker looked at the pledge ticket and then at the gun in the coat, and emptied the safe into a pillowcase without being asked twice. He apologised for the weight.',
        'A pledge ticket is a small piece of paper and the counter is a long one, and the pawnbroker found the counter was a good deal shorter than it looked.',
      ] },
    { key: 'clerk', label: 'The clerk is tired of being paid in tickets', hint: 'He leaves the back latch off. He wants a tenth, and the sad story told right.', skill: 'cunning', odds: 0.1, need: 'tip', heat: -2,
      win: [
        'The clerk had been paid in pawn tickets for eleven years. He left the back latch off and a story ready, and the pawnbroker believed every word.',
        'The back latch was off and the clerk was very sad about it. His sadness went on some time, and a good part of it was genuine.',
      ] },
  ],
  mess: [
    { t: 'The pawnbroker had a button, and it rang in the next shop, whose owner has a loud voice.', ways: ['customer'] },
    { t: "A woman who'd come to redeem a ring saw all of it, and won't be redeeming it now.", ways: ['customer'] },
    { t: 'The skylight came down before you did, and it was heard over the organ.', ways: ['sunday'] },
    { t: 'The clerk wept so hard over the robbery that a detective sat down beside him and asked what was really the matter.', ways: ['clerk'] },
    'A wedding ring rolled out of the bag and into the gutter. Half the street was on its knees looking for it when the police came round.',
  ],
  fail: [
    'The safe was empty. The pawnbroker had been robbed twice in the spring and had started leaving his money at the bank, like a Christian.',
    { t: 'The back latch was on and the shutters were on, and the pawnbroker sat in the back with a shotgun and nothing to do all night.', ways: ['clerk'] },
    { t: 'The pawnbroker had a cold and had stayed at home from church. Home was a cot in the back, under the skylight.', ways: ['sunday'] },
    { t: "He looked at the gun, and then at the price ticket still tied to it. He asked whether you'd care to pledge it.", ways: ['customer'] },
  ],
  turns: [
    { key: 'jewels', blurb: 'Pawnbroker {owner} took in a diamond ring from a woman who cried and a gold watch from a man who did not. Both are in the safe over the weekend, and he has been telling people which one he feels sorry for.', pay: 1.1 },
    { key: 'unredeemed', label: 'Rob the pawnbroker before his sale', blurb: 'The sale of unredeemed pledges is Saturday, so every ring and watch {owner} owns has come up from the cellar and been counted into trays. He has counted them four times and trusts nobody, including the trays.', pay: 1.25, heat: 1 },
    { key: 'old_safe', blurb: "The safe in {owner}'s back room was built before the first war and has never been moved. {owner} is nearly seventy and sleeps in the shop with a cat that bites.", odds: 0.05, pay: 0.85 },
    { key: 'depression', label: 'Rob the pawnbroker in the bad years', blurb: 'Every family on {street} has pawned the wedding silver this winter. {owner} has so many pledges in the safe that the ticket box will not close, and he has taken to sitting on it.', from: 1930, to: 1941, pay: 1.3 },
    { key: 'service', label: 'Rob the pawnbroker in wartime', blurb: "As the boys ship out, the wedding rings and the service medals go over {owner}'s counter. He keeps the lot in a safe with the combination written on his cuff, and he has the same shirt on three days running.", from: 1941, to: 1946, pay: 1.2 },
  ],
  more: [
    { title: 'His other book', text: "The bag is full. On the shelf over the safe is his other book, the one the police don't see: who pawned what, and who came in crying. There are some large names in it, in small handwriting.", opts: [
      { label: '"Bring the book."', hint: 'Men will pay to have their page back.', skill: 'cunning', base: 0.55, ok: { pay: 1.5, heat: 2 }, bad: { heat: 9, fx: 'outrage' }, okText: "A city judge bought back his page. So did the judge's wife, on a different day, and neither of them mentioned the other.", badText: 'The first man you showed his page to was a deacon with nothing left to lose. He told everybody, beginning with the police.' },
      { label: '"Leave the book. Leave the wedding rings too."', hint: 'Lighter by a tray. People will know who did it, and what he left.', ok: { pay: 0.85, fx: 'mercy' }, okText: 'He came down in the morning and found the tray on the counter with every wedding ring in it. He has taken the sign out of the window.' },
    ] },
  ],
});
