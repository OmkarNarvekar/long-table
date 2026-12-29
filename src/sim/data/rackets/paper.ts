// The paper rackets: contracts, permits and signatures. A sheet is explained in kit.ts.
import { Paper } from './kit';

export const construction = new Paper({
  key: 'construction', label: 'construction and concrete', from: 1946, to: 2019,
  blurb: 'Every new building in the city pays a little extra for its concrete.',
  is: ['building', 'strikable'], unions: ['building'], uses: ['wire'], minds: ['fixer'],
  hosts: ['yard', 'union_hall'],
  income: 1150, heat: 0.5, street: 0, standing: 0.8,
  taste: { gang: 0.2 },
  season: { up: [4, 5, 6, 7, 8], down: [11, 0, 1, 2], n: 0.15, line: 'Concrete doesn\'t set in the frost.' },
  terms: [
    { key: 'right', label: 'Pour it properly', desc: 'The mix is what it says on the paper. An engineer came to look at it, and brought another engineer.', take: -0.06, heat: 0.75, gain: 1.4 },
    { key: 'sand', label: 'Go heavy on the sand', desc: 'It looks the same for eleven years.', take: 0.15, heat: 1.15, loss: 1.1 },
  ],
  steps: [
    ['Men who are not there', 520, 'Eleven names on the payroll. Two of them are the same man and one is a dog.', 'Pay the ghosts', 'acumen', '$.6', 'h5', 'Eleven envelopes, and you signed for all of them. The dog has been made foreman.', 'A man from the city wanted to meet them. You introduced him to your cousins, one after another, in different hats.'],
    ['The low bid', 940, 'Five sealed envelopes, all in the one handwriting.', 'Decide whose turn it is', 'cunning', '$1 s2', 'h6 r-1', 'Everybody bid high but one. It was read out in public by a man who\'d had it for a week.', 'Somebody\'s nephew sent in a real one. It was cheaper, and he could do the work.'],
    ['The power to stop a site', 1500, 'You make one call and the concrete goes hard in the trucks.', 'Stop one, and wait for the telephone', 'nerve', '$1.6 f3 h3', 'h8 r-2', 'It was quiet for a day and a half. Then he rang, and you could hear thirty trucks behind him, turning.', 'He rang the newspaper instead. There\'s a photograph of a hole, and your name underneath.'],
  ],
});

export const carting = new Paper({
  key: 'carting', label: 'garbage carting', from: 1950, to: 2019,
  blurb: 'Route monopolies. Boring, and very lucrative.',
  is: ['building', 'strikable'], unions: ['drivers', 'carters'], uses: ['dock'], minds: ['wheelman'],
  hosts: ['yard', 'garage'],
  income: 640, heat: 0.6, street: 0, standing: 0.8,
  season: { up: [4, 5, 6], down: [0, 1, 2], n: 0.08, line: 'People throw things out in the spring.' },
  terms: [
    { key: 'clean', label: 'Come when you say', desc: 'Every Tuesday and Friday, and the lids go back on. Nobody has seen this done before.', take: -0.04, heat: 0.85, gain: 1.3 },
    { key: 'weigh', label: 'Weigh the truck with the men in it', desc: 'Four of them, and they have all had lunch.', take: 0.12, loss: 0.9 },
  ],
  steps: [
    ['A map of the routes', 400, 'Every bin in the borough, coloured in.', 'Trade a street with the next company', 'acumen', '$.6', '$-.2', 'You gave them the hospital and took nine restaurants. Nobody wants a hospital.', 'You took nine restaurants. Six of them have closed.'],
    ['A heavy thumb', 640, 'It is somebody else\'s rubbish, and it weighs whatever you say.', 'Weigh the big customers again', 'cunning', '$.9', 'r-2 h3', 'The department store has been throwing out eleven tons a week. It was as surprised as anybody.', 'The hotel has bought its own scale, and the porter stands on it when your truck comes.'],
    ['A hole in the ground', 1100, 'Out by the marsh. It takes anything, and it doesn\'t ask what.', 'Bury something for a chemical company', 'discretion', 'q1.4 h2 r-2', 'h9 r-4', 'Forty drums, at night, with the lids on. The birds have gone somewhere else.', 'It came up again in the spring, and it was purple.'],
  ],
});

export const labour = new Paper({
  key: 'labour', label: 'labour racketeering', from: 1920, to: 2019,
  blurb: 'Union locals and their pension funds: the bridge to politics.',
  is: ['building', 'strikable'], unions: ['hotels'], uses: ['private'], minds: ['muscle', 'fixer'],
  hosts: ['union_hall'],
  income: 600, heat: 1.6, street: 0, standing: 0,
  taste: { syndicate: 1.8, gang: 0.2 },
  season: null,
  terms: [
    { key: 'members', label: 'Get them a raise', desc: 'Nine cents an hour. They carried the delegate round the hall, and dropped him.', take: -0.06, heat: 0.75, gain: 1.4 },
    { key: 'fund', label: 'Borrow from the fund', desc: 'The pension fund has lent money to a hotel. There is a sign where the hotel is going to be.', take: 0.17, heat: 1.25, loss: 0.7 },
  ],
  steps: [
    ['A desk at the local', 420, 'It has your cousin\'s name on it, and his hat, and never him.', 'Fix the vote for steward', 'cunning', 's2 r-1 $.3', 'r-3', 'Three hundred voted. There are two hundred and forty in the local.', 'They asked to see the box. It was a good box, but it had been a cake\'s.'],
    ['A tap to turn', 800, 'You can have them out by noon and back by supper.', 'Threaten a strike', 'nerve', '$1 f2', 'h5 r-2', 'You told him that the men were very upset. They were eating their lunch at the time, but they looked upset by three.', 'He said to go ahead. Then you had to tell the men, and the men had rent due.'],
    ['The pension fund', 1600, 'Forty years of other people\'s Fridays.', 'Lend some of it to a friend', 'acumen', 'q1.7 s2 h3', 'h10 r-4', 'It\'s been lent to a hotel in the desert. The hotel hasn\'t been built, and is already doing very well.', 'A widow came to ask about her cheque. She came with a lawyer, and he\'s her son.'],
  ],
});

export const fraud = new Paper({
  key: 'fraud', label: 'fuel tax and stock fraud', from: 1980, to: 2019,
  blurb: 'White-collar crime for the modern family.',
  is: [], uses: ['wire', 'press'], minds: ['books'],
  hosts: ['storefront', 'garage', 'yard'],
  income: 1050, heat: 1.4, street: 0, standing: -0.4,
  taste: { gang: 0.2 },
  season: { up: [2, 3, 9], down: [6, 7, 11], n: 0.12, line: 'It goes by the tax year, like everything honest.' },
  terms: [
    { key: 'small', label: 'Small sums, many names', desc: 'Four hundred dead men each made eleven dollars last quarter.', take: -0.03, heat: 0.7, gain: 0.8 },
    { key: 'bold', label: 'Swing for it', desc: 'The company has a brochure, a view of a lake, and a telephone in a drawer.', take: 0.17, heat: 1.3, loss: 0.7 },
  ],
  steps: [
    ['A company with a nice name', 500, 'It has a brass plate and a telephone that rings in a laundry.', 'Sell shares in it', 'presence', '$.8 h2', 'h6', 'You sold nine thousand shares in a gold mine to a room full of dentists. One of them asked to see the gold, and you showed him your tooth.', 'One of the dentists had a brother at the exchange.'],
    ['A chain of paper', 900, 'Six firms that sell the same fuel to one another, and one that has moved to Panama.', 'Lose the tax on a tanker', 'acumen', '$1.2 h3', 'h8', 'By the time that it reached the pump it had belonged to nine people, and none of them had paid.', 'They found Panama. It was a post box over a barber\'s.'],
    ['A room of telephones', 1700, 'Forty young men in ties, standing on chairs.', 'Ring everybody\'s grandmother', 'presence', '$1.8 h5 r-3', 'h11 r-3', 'They sold it up all morning and you sold out at noon. Forty young men have bought forty cars, all red.', 'One of the grandmothers kept a boy talking for an hour, while her nephew traced it.'],
  ],
});

export const realestate = new Paper({
  key: 'realestate', label: 'real estate', from: 1970, to: 2019,
  blurb: 'Buy Northmoor at the bottom and sell it at the top.',
  is: ['building'], uses: ['wire'], minds: ['books'],
  hosts: ['storefront', 'yard', 'restaurant', 'laundromat', 'nightclub'],
  income: 760, heat: 0.2, street: 0, clean: true, standing: 1,
  taste: { syndicate: 1.8, gang: 0.2 },
  season: { up: [3, 4, 5], down: [10, 11, 0], n: 0.12, line: 'Nobody moves house in the snow.' },
  terms: [
    { key: 'heat', label: 'Fix the boiler', desc: 'It was warm in February. A tenant sent a card.', take: -0.05, wear: 0.8, gain: 1.3 },
    { key: 'turn', label: 'Turn them over fast', desc: 'Paint on Monday, sold on Friday. The buyer finds the river in the cellar some time in April.', take: 0.13, heat: 1.2, loss: 1 },
  ],
  steps: [
    ['A friendly surveyor', 480, 'He can find a crack in anything.', 'Buy a house that is falling down', 'cunning', '$.7', '$-.3', 'He found eleven cracks. You bought it on Monday, and by Wednesday there was only the one.', 'He was right about the cracks.'],
    ['A tenants\' agent', 760, 'He plays the trumpet, and he starts at four.', 'Empty a building', 'nerve', '$1.1 r-4 f2', 'r-5 h4', 'They were out by the end of the month. The last was an old lady who said the trumpet had been getting better.', 'They\'ve formed a committee. They\'ve hired a drummer.'],
    ['A man at the zoning board', 1500, 'He has a map and a rubber.', 'Move a line on the map', 'presence', '$1.7 s2', 'h7', 'It was a park until ten past four. Now it\'s eleven storeys with a doorman.', 'Somebody\'s mother is buried in it.'],
  ],
});
