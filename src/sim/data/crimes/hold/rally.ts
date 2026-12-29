// Fill the hall. (A crime: see ../kit.ts.)
import { Hold } from '../kit';

export const rally = new Hold({
  key: 'rally', label: 'Fill the hall', noun: 'the rally',
  blurb: 'The candidate is speaking on {street} on Thursday to a hall that holds six hundred, and his people would be very grateful if it held six hundred and fifty, and if all of them stood up at the right times.',
  cat: 'politics', from: 1920, to: 2019,
  place: { electionYear: true },
  scene: 'strike',
  crew: [2, 5], roles: ['muscle', 'talker', 'eyes'], lead: { presence: 0.6, nerve: 0.4 },
  fits: { oldschool: 0.05, connected: 0.05, handsome: 0.04, honest: -0.05 },
  pay: [500, 3000], heat: 3, danger: 0.06, base: 0.7, respect: 4,
  beats: ['brawl', 'press', 'old_face', 'honest_man'],
  ways: [
    { key: 'buses', label: 'Buses, sandwiches and a free beer', hint: 'A crowd for hire. It is the oldest thing in politics, and it still works.', skill: 'acumen',
      win: [
        'Buses, sandwiches and free beer. The hall filled by seven and the candidate spoke to a crowd that cheered every comma, and not a man of them could have told you his name.',
      ] },
    { key: 'heckle', label: "Send men to the other man's rally", hint: 'The hall is full of men who are very loud and very quickly gone.', skill: 'nerve', odds: 0.02, heat: 3, menace: 2,
      win: [
        "Forty men with good lungs went to the other man's rally, shouted, sang and were quickly escorted out. The hall behind them was half empty, and the newspaper said so.",
      ] },
    { key: 'parade', label: 'A parade with our band and our flags', hint: 'Three blocks of noise. Every window on the route learns your name.', skill: 'presence', odds: 0.03, pay: 0.9, months: 1,
      win: [
        'Three blocks of noise, and every window on the route learned the name. The band played the same march seven times and the candidate smiled until his face hurt.',
      ] },
  ],
  mess: [
    { t: 'The sandwiches ran out and the crowd was loud about it, and a reporter heard the man at the back say who paid for the beer.', ways: ['buses'] },
    "A man in the hall shouted the wrong candidate's name at the right moment, was escorted out by four men, and cheered by the rest.",
    { t: 'One of your men was asked on the way out who had sent him, and he told them, and spelled it.', ways: ['heckle'] },
    { t: "The big drum went through a tailor's window on the corner, with the drummer.", ways: ['parade'] },
  ],
  fail: [
    { t: 'The buses were late, the beer was warm, and the candidate spoke to a hall that held six hundred and contained forty-two.', ways: ['buses'] },
    { t: 'The other side paid the bus company more. The buses went to the other hall, and the sandwiches went with them.', ways: ['buses'] },
    { t: 'The other man was good at it. He answered every one of them by name, and two of your forty signed up.', ways: ['heckle'] },
    { t: 'The band had been told the wrong street. It marched round the gasworks twice, and the stokers cheered.', ways: ['parade'] },
    'The candidate was arrested on the Wednesday, about something else.',
  ],
  turns: [
    { key: 'torches', label: 'Fill the hall for the torchlight parade', blurb: 'The torchlight parade on the eve of the vote wants six hundred men with a torch and a bottle each. Every man has his price, and half of them want it in advance.', pay: 1.2 },
    { key: 'church', blurb: 'A congregation of four hundred has been told by its priest to go and hear the candidate. They want a lift and a sandwich, and the old ladies want it to be ham.', pay: 0.9, heat: -1 },
    { key: 'opponent', blurb: 'The other side has hired the hall next door. Its doors are watched by men with a clipboard and a grudge, and one of them has a brother in the fire department.', odds: -0.03, heat: 1 },
    { key: 'television', label: 'Fill the hall for the cameras', blurb: 'The candidate is on television Thursday night. The hall behind him has to look like the whole city, so the front rows need haircuts and the back rows need bodies.', from: 1950, pay: 1.3 },
  ],
  leads: [
    { def: 'ballots', chance: 0.4, note: 'The hall was full and loud and smelled of wet coats. The ward boss wonders if the polling places could be filled the same way on the day.' },
  ],
  more: [
    { title: 'The carnation', text: 'The hall is full to the doors and the candidate has stopped being sick. A young man with a carnation is at your elbow. He works for the other one. He has seen how you fill a hall, and he wants one filled on Saturday.', ways: [0], opts: [
      { label: '"Same sandwiches?"', hint: "Both men's money, for the same six hundred people.", skill: 'presence', base: 0.56, ok: { pay: 1.7 }, bad: { pay: 0.9, fx: 'standing-' }, okText: 'The cheering was better the second time, because they had learned where it went.', badText: 'The same faces were in both photographs, and both photographs were in the same newspaper.' },
      { label: '"I have a candidate."', hint: 'One side, and he will hear that you said so.', ok: { fx: 'honour' }, okText: 'The young man took his carnation away. Yours won by nine votes, and some of those were alive.' },
    ] },
  ],
});
