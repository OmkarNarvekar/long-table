// Take a carting route. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const carting = new Lean({
  key: 'carting', label: 'Take a carting route', noun: 'the route',
  blurb: 'Every restaurant on {street} pays a hauler to take its garbage, and every hauler on the street pays somebody for the right to stand there. The man on the other side would like to be that somebody.',
  cat: 'muscle', from: 1950, to: 2019, rank: 'soldier',
  place: { venues: ['yard'] },
  crew: [1, 3], roles: ['muscle', 'books', 'fixer'], lead: { presence: 0.5, nerve: 0.5 },
  fits: { oldschool: 0.05, connected: 0.05, greedy: 0.04, robust: 0.03 },
  pay: [3000, 16000], heat: 5, danger: 0.1, base: 0.6, respect: 5,
  beats: ['union_agent', 'rival_bidder', 'inspector_early', 'brawl'],
  ways: [
    { key: 'route', label: 'This route is ours, and the other trucks stay home', hint: 'A man at every yard, a word at every kitchen. The oldest property right there is.', skill: 'nerve', roles: ['muscle'], menace: 2,
      win: [
        'A man at every yard and a word at every kitchen. The other trucks stayed home, and the oldest property right in the city was yours by Friday.',
      ] },
    { key: 'sitdown', label: 'A sit-down between the haulers', hint: 'Each gets a street and pays a little to be sure. Everybody grumbles. Everybody agrees.', skill: 'presence', odds: 0.04, heat: -3,
      win: [
        'The haulers met in the back of a restaurant over coffee. Each got a street and agreed to pay a little for the certainty. Everybody grumbled and everybody signed.',
      ] },
    { key: 'bid', label: 'A bid so high that nobody bids against it', hint: 'The city takes the contract at a price nobody can explain. The hauler pays you for being the only bidder.', skill: 'acumen', odds: 0.02, pay: 1.3, months: 1,
      win: [
        'The bid was so high nobody bid against it. The city took the contract at a price nobody could explain, and the hauler paid for being the only name on the paper.',
      ] },
  ],
  mess: [
    'A hauler who lost the route stood on the pavement and cried, and a photographer happened to be passing.',
    { t: 'The city auditor asked about the price at a meeting and was told the matter would be looked into.', ways: ['bid'] },
    'One of the old trucks tipped its last load on the steps of the church, on its way out of the business.',
  ],
  fail: [
    { t: "The other man's drivers were at every yard at dawn with a great many friends.", ways: ['route'] },
    { t: 'The restaurants were frightened, but they were more frightened of the old hauler, and his trucks went round on Monday as usual.', ways: ['route', 'sitdown'] },
    { t: 'Two of the haulers had married the same woman, one after the other, and it came up before the coffee did.', ways: ['sitdown'] },
    { t: 'There was one envelope higher than yours. Nobody could explain that one either.', ways: ['bid'] },
    'The oldest of the haulers took his hat off and called a meeting of all the others, and they decided that they liked things the way they were.',
  ],
  turns: [
    { key: 'strike', label: 'Take the route in a strike', blurb: "The haulers on {street} walked out, and the restaurants' garbage is piling up in the road till the gulls complain. A man with a truck and no principles is worth a fortune this week.", pay: 1.35, heat: 2 },
    { key: 'landfill', blurb: 'The old landfill on the edge of {hood} is full. The new one is run by a man who charges by the load and sees nothing, and what he does not see he does not weigh.', pay: 1.1 },
    { key: 'hospital', blurb: 'The hospital on {street} wants its waste carried off by a man who asks no questions. Every question has a price, and the price is posted on nothing.', odds: 0.03, pay: 1.2 },
    { key: 'old_man', blurb: 'The old man who owns the route on {street} is seventy-nine with no sons. His drivers sit in the yard eating pepper sandwiches and wondering who will pay them in the new year.', odds: 0.04 },
    { key: 'law', label: 'Take a route under the new law', blurb: 'The city passed a law about where garbage may be dumped, and the haulers on the avenue are arguing over who has to drive the extra forty miles. Nobody volunteers.', from: 1970, pay: 1.15 },
  ],
  more: [
    { title: 'Paper and rags', text: 'The route is yours. The man who lost it has a second one, paper and rags from the offices, and he would sooner sell it to you tonight than have it taken off him in the spring.', opts: [
      { label: '"Tonight, then."', hint: 'A second route, cheap, from a man who hates you.', skill: 'acumen', base: 0.57, ok: { pay: 1.4 }, bad: { pay: 0.7 }, okText: 'It is clean and dull, and it has paid every week since.', badText: 'He had already sold it twice that week. You were the third.' },
      { label: '"Keep it. A man should have something to do."', hint: 'The one route, and one fewer enemy.', ok: { fx: 'honour' }, okText: 'He tips his cap to your trucks now, every morning, at the lights.' },
    ] },
  ],
});
