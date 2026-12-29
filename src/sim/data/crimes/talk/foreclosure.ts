// Bid at the sheriff's sale. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const foreclosure = new Talk({
  key: 'foreclosure', label: "Bid at the sheriff's sale", noun: 'the sale',
  blurb: 'The sheriff sells the houses on {street} on the courthouse steps, one an hour, and the only men bidding are the ones who came with friends.',
  cat: 'paper', from: 1930, to: 1941, oneGo: true,
  place: { wealthMax: 3 },
  crew: [1, 3], roles: ['muscle', 'fixer', 'books'], lead: { presence: 0.5, nerve: 0.5 },
  fits: { greedy: 0.06, oldschool: 0.04, cruel: 0.04, merciful: -0.06 },
  pay: [2500, 14000], heat: 4, danger: 0.08, base: 0.62, respect: 4,
  beats: ['widow_at_sale', 'rival_bidder', 'honest_man', 'brawl'],
  ways: [
    { key: 'steps', label: 'Stand on the courthouse steps, and be looked at', hint: 'Nobody bids against a dozen men with their hands in their pockets. The house goes for a dollar.', skill: 'nerve', roles: ['muscle'], menace: 2,
      win: [
        'A dozen men stood on the courthouse steps with their hands in their pockets, nobody bid against them, and the building on {street} went for a dollar.',
      ] },
    { key: 'straw', label: 'A straw bidder with a clean name', hint: 'A man with no record buys at auction and signs it over by Friday. The banks oblige.', skill: 'acumen', odds: 0.04,
      win: [
        'A man with no record and a clean name bought at the auction and signed it over by Friday. The bank obliged, and the family kept a roof it had never really lost.',
      ] },
    { key: 'notes', label: 'Buy the notes from the failing bank for a quarter', hint: 'Better paper and slower money. The bank takes whatever it can get, which is not much.', skill: 'acumen', odds: 0.02, pay: 1.3, months: 1,
      win: [
        'The notes came off the failing bank at a quarter on the dollar. Better paper than the bank ever knew, slower money, but certain.',
      ] },
  ],
  mess: [
    { t: 'A woman on the steps told the men with their hands in their pockets what she thought of them, and the sheriff did not stop her.', ways: ['steps', 'straw'] },
    { t: 'A newspaper man took a photograph of the steps, with the faces.', ways: ['steps', 'straw'] },
    { t: "One of the notes turned out to be a judge's sister's.", ways: ['notes'] },
    "The clerk wrote down a name that he'd been asked not to.",
  ],
  fail: [
    { t: 'A rival bidder brought a lawyer and fifty friends. The sheriff, who had not expected a crowd, sold the house to a stranger.', ways: ['steps', 'straw'] },
    { t: 'The bank called the sale off the night before and would not say why, and the steps were empty at ten.', ways: ['steps', 'straw'] },
    { t: 'Somebody had offered the bank thirty cents.', ways: ['notes'] },
    'They paid. An uncle had come from Ohio that morning with the whole of it in a sock.',
  ],
  turns: [
    { key: 'shops', blurb: 'The sheriff is selling the shops on {street}, one an hour. The owners stand on the steps in their aprons and watch their own awnings go.', pay: 1.1 },
    { key: 'tenement', blurb: 'A tenement of twenty families on {street} goes under the hammer at noon on Thursday. Every one of them has been told it will be all right, by a different man.', pay: 1.2, heat: 1 },
    { key: 'widow', label: "Bid on a widow's house", blurb: 'A widow on {street} loses her house on Thursday. The family would like to buy it for a dollar and give it back, if somebody could see to the rest.', pay: 0.7, heat: -2 },
    { key: 'penny', label: 'Bid at the penny sale', blurb: "The neighbours of a farm at the edge of the city came to the sheriff's sale in overalls with a rope in the wagon. The bank's man is a long way from home and keeps looking at the rope.", from: 1932, to: 1935, odds: -0.03, pay: 1.2 },
  ],
  more: [
    { title: 'Eleven dollars', text: 'There is one house left on the list, at the end of {street}. The man who lives in it has stood on the courthouse steps all morning and watched you buy the others. He has eleven dollars. He is holding it in his hand.', ways: [0, 1], opts: [
      { label: '"Bid twelve."', hint: 'A house for twelve dollars, in front of everybody.', ok: { pay: 1.4, fx: 'outrage' }, okText: 'He folded the eleven dollars up again. Then he had a good look at you, starting with the shoes.' },
      { label: '"Let him bid. Everybody cough."', hint: 'One house fewer.', ok: { pay: 0.93, fx: 'mercy' }, okText: 'Sold, for eleven dollars. The sheriff said he had never heard so much coughing.' },
    ] },
  ],
});
