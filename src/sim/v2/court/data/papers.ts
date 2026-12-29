// The papers. Each one proves one line of a story wrong (`proves`), or in another copy looks as if it did and doesn't (`idle`). A paper
// only ever says things about the witness or the city, never about the player: he knows what he owes and what he wears.
// {T+25} is a time and {D-1} a date, counted from the night itself. The rest of the tags are in kit.ts.
import { Clock, Paper, Table } from '../kit';

export const PAPERS = new Table([
  // ---------------------------------------------------------------- he was somewhere else
  new Paper('tram', { name: 'Tram ticket', to: 1949, breaks: 'place', doors: ['who', 'day'],
    proves: 'Found in {w}\'s coat. Punched at the North Gate, four miles away, at {T+5} on {D}.',
    idle: ['Found in {w}\'s coat. Punched on {street} at {T+25} on {D}.', 'Found in {w}\'s coat. Punched at the North Gate, four miles away, at {T+5} on {D-1}.'] }),
  new Paper('bus', { name: 'Bus transfer', from: 1950, to: 1994, breaks: 'place', doors: ['who', 'day'],
    proves: 'Found in {w}\'s coat. Torn off at the North Gate, four miles away, at {T+5} on {D}.',
    idle: ['Found in {w}\'s coat. Torn off on {street} at {T+25} on {D}.', 'Found in {w}\'s coat. Torn off at the North Gate, four miles away, at {T+5} on {D-1}.'] }),
  new Paper('hotel', { name: 'Hotel register', breaks: 'place', doors: ['who', 'day'],
    proves: 'The Seaview, eleven miles out. {w}, one night. Arrived {T-50} on {D}.',
    idle: ['The Seaview, eleven miles out. {w}, one night. Arrived {T-50} on {D+2}.'] }),
  new Paper('hospital', { name: 'Hospital slip', breaks: 'place', doors: ['mind', 'time'],
    proves: 'St. Vincent\'s, {D}. {w}, a cut hand. Came in {T-20}, went home {T+55}.',
    idle: ['St. Vincent\'s, {D-1}. {w}, a cut hand. Came in {T-20}, went home {T+55}.'] }),
  new Paper('phone', { name: 'Telephone bill', from: 1933, to: 1994, breaks: 'place', doors: ['who', 'time'],
    proves: 'From {w}\'s own rooms, {D}. One call, begun at {T-8}. Thirty-one minutes.',
    idle: ['From {w}\'s own rooms, {D}. One call, begun at {T+95}. Thirty-one minutes.'] }),
  new Paper('ticket', { name: 'Parking ticket', from: 1938, breaks: 'place', doors: ['who', 'time'],
    proves: 'Written out to {w}, {D}, at {T+5}. Outside the ferry terminal, four miles away. “Driver present, and rude.”',
    idle: ['Written out to {w}, {D}, at {T+140}. Outside the ferry terminal. “Driver present, and rude.”', 'Written out to {w}, {D-2}, at {T+5}. Outside the ferry terminal. “Driver present, and rude.”'] }),
  new Paper('cash', { name: 'Cash machine slip', from: 1981, breaks: 'place', doors: ['who', 'day'],
    proves: '{w}\'s card, at the airport, {D}, {T+3}. Forty dollars. Balance, eleven.',
    idle: ['{w}\'s card, at the airport, {D-4}, {T+3}. Forty dollars. Balance, eleven.'] }),
  new Paper('mobile', { name: 'Mobile phone records', from: 1997, breaks: 'place', doors: ['who', 'time'],
    proves: '{w}\'s own number, {D}. One call at {T-8}, thirty-one minutes, through the mast at the airport.',
    idle: ['{w}\'s own number, {D}. One call at {T+95}, thirty-one minutes, through the mast at the airport.'] }),

  // ---------------------------------------------------------------- he couldn't have seen it
  new Paper('lamps', { name: 'Lighting log', to: 1975, dark: true, breaks: 'see', doors: ['time', 'day'],
    proves: '{street}, {D}. All lamps out from {T-45} until midnight.',
    idle: ['{street}, {D}. All lamps out from {T+50} until midnight.', '{street}, {D+1}. All lamps out from {T-45} until midnight.'] }),
  new Paper('fog', { name: 'Harbour log', dark: true, breaks: 'see', doors: ['time', 'day'],
    proves: '{D}. Fog over the whole city from {T-70}. Could not see my own boots until morning.',
    idle: ['{D}. Fog came in at {T+75}. Clear as glass before that.'] }),
  new Paper('specs', { name: 'Optician\'s book', breaks: 'see', doors: ['mind', 'who'],
    proves: '{w}, spectacles, very strong. Left to be mended {D-2}. Collected {D+3}.',
    idle: ['{w}, spectacles, very strong. Left to be mended {D-6}. Collected {D-2}.'] }),
  new Paper('fence', { name: 'Builder\'s permit', breaks: 'see', doors: ['day', 'mind'],
    proves: '{street}. A solid fence, ten feet high, the whole length of the pavement. Up {D-6}, down {D+6}.',
    idle: ['{street}. A solid fence, ten feet high, the whole length of the pavement. Up {D+2}, down {D+14}.'] }),
  new Paper('power', { name: 'Letter from the electric company', from: 1960, dark: true, breaks: 'see', doors: ['time', 'day'],
    proves: 'We regret the loss of power to the whole of {street} on {D}, from {T-45} until 2.10 in the morning.',
    idle: ['We regret the loss of power to the whole of {street} on {D+1}, from {T-45} until 2.10 in the morning.'] }),

  // ---------------------------------------------------------------- he hadn't been at work
  new Paper('wages', { name: 'Wages book', breaks: 'why', doors: ['mind', 'who'],
    proves: '{Work}. {w}, paid off and let go on {D-9}. Not to be taken back.',
    idle: ['{Work}. {w}, a full week, up to {D+2}. Never late.'] }),
  new Paper('shut', { name: 'Notice off a door', breaks: 'why', doors: ['day', 'mind'],
    proves: '{Work}. Closed for repairs from {D-3} to {D+3}. No staff.',
    idle: ['{Work}. Closed for repairs from {D+4} to {D+9}. No staff.'] }),
  new Paper('card', { name: 'Time card', from: 1925, breaks: 'why', doors: ['time', 'who'],
    proves: '{Work}. {w}, {D}. Clocked in at {T-160}, clocked out at {T+95}.',
    idle: ['{Work}. {w}, {D}. Clocked in at {T-420}, clocked out at {T-40}.'] }),

  // ---------------------------------------------------------------- he knows the accused very well. All of it is in his own hand
  new Paper('diary', { name: 'Page of a diary', breaks: 'rel', doors: ['who', 'mind'],
    proves: 'In {w}\'s own hand, {D-30}. “Saw {c} again. Crossed the road. One of these days I\'ll say something.”',
    idle: ['In {w}\'s own hand, {D-30}. “Saw {x} again. Crossed the road. One of these days I\'ll say something.”'] }),
  new Paper('letter', { name: 'Letter to a newspaper', breaks: 'rel', doors: ['who', 'day'],
    proves: '“Something ought to be done about {c}. I have known {c.him} for years, and so has everybody.” Signed, {w}. They didn\'t print it.',
    idle: ['“Something ought to be done about {x}. I have known {x.him} for years, and so has everybody.” Signed, {w}. They didn\'t print it.'] }),
  new Paper('list', { name: 'Christmas card list', breaks: 'rel', doors: ['who', 'mind'],
    proves: '{w}\'s own. Forty names. One of them is crossed out hard enough to go through the paper, and it\'s {c}.',
    idle: ['{w}\'s own. Forty names. One of them is crossed out hard enough to go through the paper, and it\'s {x}.'] }),

  // ---------------------------------------------------------------- his clock was wrong. One for each way of knowing the time
  new Paper('pawn', { name: 'Pawn ticket', breaks: 'time', doors: ['mind', 'who'], when: (f) => f.clock === 'watch',
    proves: 'One watch, the property of {w}. Pawned {D-4}, bought back {D+5}.',
    idle: ['One watch, the property of {w}. Pawned {D-9}, bought back {D-3}.'] }),
  new Paper('parish', { name: 'Parish letter', breaks: 'time', doors: ['day', 'mind'], when: (f) => f.clock === 'bell',
    proves: 'St. Anthony\'s, {month}. The bell has not rung since Christmas. The rope is on order.',
    idle: ['St. Anthony\'s, {month}. The bell is mended, and rang all this month, as some have written to complain.'] }),
  new Paper('bank', { name: 'Letter from a savings bank', breaks: 'time', doors: ['time', 'mind'], when: (f) => f.clock === 'bankclock',
    proves: 'To our customers, {month}. Yes, we know. The clock over the door has said twenty past four since the spring. A man is coming.',
    idle: ['To our customers, {month}. The clock over the door has been put right, and we thank the many people who wrote.'] }),
]);

export const CLOCKS = new Table([
  new Clock('watch', 'I looked at my watch.'),
  new Clock('bell', 'I\'d just heard the bell at St. Anthony\'s.', { to: 1970 }),
  new Clock('bankclock', 'I looked up at the clock on the savings bank.'),
]);

/** What everybody swears to. */
export const CLAIMS = {
  place: 'I was on {street}, right outside {at}.',
  time: 'It was {T}. {clocksays}',
  see: 'I saw {c} go by, as plain as I see you.',
  why: 'I\'d finished work at {T-40}, and I was walking home.',
  rel: 'I\'ve nothing to do with {c}. We\'ve never spoken.',
} as const;
/** What is said when one of them has just been shown to be wrong. */
export const SO_THEN = {
  place: 'Then you were somewhere else.', time: 'Then you don\'t know what time it was.', see: 'Then you couldn\'t have seen anybody.',
  why: 'Then you weren\'t walking home from work.', rel: 'Then you know {c} very well.',
} as const;
