// The shops that sell what somebody else made. A sheet is explained in kit.ts.
import { Shelf, job, step, way as w } from './kit';

export const grocer = new Shelf({
  key: 'grocer', label: 'A grocery', hosts: ['storefront', 'candy_store'], is: ['food', 'daily', 'shelf'], starter: true,
  names: ['{last}\'s', '{last} Provisions', 'The Good Scale'],
  homes: 170, spend: 9.5, goods: 0.62, rent: 36, hands: 2,
  stuff: 'wholesale food', hand: 'counterman', role: 'shopkeeper', best: [12],
  ways: [
    w('slate', 'A slate behind the counter', 'People pay on Fridays, and some of them pay on other Fridays.', { draw: 0.12, cost: 0.05 }),
    w('cash', 'Cash only', 'There\'s a sign. It costs you the ones who most need a shop.', { draw: -0.06, cost: -0.03 }),
    w('home', 'Things from home', 'Cheese, oil, and a sausage that makes old men go quiet.', { spend: 0.14, draw: -0.02 })],
  buys: { meat: 0.6, flour: 0.4 },
  steps: [
    step('Your own scales, sealed', 180, 'Brass, with a stamp from the city. You leave them facing the customer.', 'g.05', 'Go to the market at four yourself', 'cunning', '$.5 k2', 'g-3', 'You bought a wet cartload of artichokes from a man who wanted to go home. They were gone by noon.', 'He said that they\'d open up nicely. They did, on Sunday, in the yard.'),
    step('A boy, a bicycle and a basket', 420, 'He takes the corners on one wheel. The eggs arrive as eggs.', 'd.08 r9', 'Send round what they forgot', 'presence', 'c.06 n4', '$-.2', 'You put in the thing that each of them had forgotten to ask for, and a note. Nineteen of them paid for it, and the other one cried.', 'It turned out that they hadn\'t forgotten.'),
    step('Your own name on the jar', 1400, 'Tomatoes, oil and anchovies. There\'s a drawing of your grandmother, and she looks as if you owe her money.', 's.1 v.05', 'Get it into the big store downtown', 'acumen', '$.8 t6 n2', 't-4', 'The buyer opened one with his own penknife. There are forty jars in a pyramid now, under a chandelier.', 'He wanted to change the grandmother.')],
  marks: [['the smoked sausage', 'It hangs in the window from October. Dogs have been known to sit there.'], ['the lemon oil', 'A Greek captain brings it in a can that says something else.'], ['the pickles in the barrel', 'You take your sleeve up and go in after one. It\'s half the pleasure.']],
  day: { orders: [['Christmas Eve', 'Everybody has asked for the same eel.'], ['food for the hospital, by noon', 'Four hundred beds, and their own man has let them down.']], jobs: [job('sort', 'Opening crates', 26, 'nerve', 'Bring a hammer, and look before you put your hand in.'), job('weigh', 'Weighing it out', 24, 'acumen', 'A pound is a pound.'), job('pack', 'Packing the hampers', 18, 'craft', 'Eggs on top. Eggs are always on top.', true), job('carry', 'Carrying it round', 22, 'presence', 'Four floors up, and they\'re all on the fourth floor.')] },
});

export const pharmacy = new Shelf({
  key: 'pharmacy', label: 'A pharmacy', hosts: ['storefront', 'candy_store'], is: ['daily', 'shelf'],
  names: ['{last}, Chemist', 'The Green Cross'],
  homes: 200, spend: 4.4, goods: 0.5, rent: 38, hands: 2,
  stuff: 'medicines', hand: 'dispenser', role: 'clerk', best: [1, 2, 11],
  ways: [
    w('night', 'A bell for the night', 'It rings, and you go down. People remember who came down.', { draw: 0.08, good: 0.08, cost: 0.05 }),
    w('soda', 'A soda fountain', 'Six stools. Half the marriages on the street began on them.', { spend: 0.14, cost: 0.05 }),
    w('plain', 'Only what works', 'You take the tonics off the shelf. There was money in the tonics.', { good: 0.16, spend: -0.08 })],
  buys: { medicine: 0.9, fuel: 0.1 },
  steps: [
    step('A proper dispensary', 260, 'Two hundred small drawers with a Latin word on each. One of them has always had mints in it.', 'g.05', 'Sit up with somebody\'s child', 'nerve', 'n5 c.03', 'g-3', 'The fever broke at five. The father came down in his socks and couldn\'t find the words, and then came in every day for a year and bought soap.', 'You sat up all night, and it was wind.'),
    step('A weighing machine by the door', 420, 'A penny, and it tells your fortune. It told the monsignor that he\'d meet a tall stranger.', 'd.05 s.03', 'Make up a cough mixture of your own', 'acumen', '$.6 k3 n2', 'n-3', 'It tastes like a church and it works. The doctor has started sending people for it without telling them why.', 'It turned eleven people\'s teeth green. It wore off.'),
    step('A name that doctors trust', 1500, 'They ring you before they write it down. Twice this month you\'ve said no, and twice they\'ve thanked you.', 'c.05 g.06', 'Give the nurses a room to sit in', 'presence', 'i6 n4', '$-.2', 'Nine nurses, one gas ring, and every piece of news in the hospital. They won\'t hear a word against you.', 'They used it to hold a strike meeting.')],
  marks: [['the brown bottle', 'It\'s for the chest. It\'s also for nerves, horses and a door that sticks.'], ['the rose cream', 'A dollar downtown, and a dime from you, and it\'s the same cream.'], ['the powder for heads', 'There\'s a line for it on Mondays.']],
  day: { orders: [['a bad winter, and the hospital has run out', 'Six hundred bottles by the morning. People are counting on the number.'], ['every child in the ward, for the school doctor', 'Seven hundred spoonfuls, and seven hundred sugar lumps.']], jobs: [job('measure', 'Measuring', 26, 'acumen', 'There\'s a line on the glass, and then there\'s a smaller line.'), job('mix', 'Mixing', 24, 'nerve', 'Stir until your arm is somebody else\'s.'), job('label', 'Labels', 18, 'craft', 'A small mistake here is a large one.', true), job('hand', 'Handing it over', 22, 'presence', 'Say it twice. They\'re not listening, they\'re frightened.')] },
});

export const radio = new Shelf({
  key: 'radio', label: 'A radio shop', from: 1926, to: 1990, hosts: ['storefront'], is: ['shelf'],
  names: ['{last} Radio', 'The Loudspeaker'],
  homes: 120, spend: 7.4, goods: 0.58, rent: 38, hands: 2,
  stuff: 'sets', hand: 'repairman', role: 'clerk', best: [11, 12],
  ways: [
    w('weekly', 'So much a week', 'They take it home today. You\'ll be on their list until spring.', { draw: 0.12, cost: 0.07 }),
    w('mend', 'A bench at the back', 'You can hear what\'s wrong with most of them from the door.', { good: 0.1, spend: -0.05 }),
    w('window', 'One playing in the window', 'On fight nights there are two hundred people on the pavement.', { draw: 0.08 })],
  buys: { electric: 1 },
  steps: [
    step('A listening room', 260, 'Two armchairs and a rug, so that a man can hear what it would be like to be a man who had one.', 's.06', 'Leave one with a family for a week', 'cunning', '$.7 n2', '$-.3', 'You went back on the Friday to collect it. All six of them were sitting round it, and the grandmother had hold of the cord.', 'You went back on the Friday. They\'d moved.'),
    step('A van and a ladder', 520, 'For aerials. The boy who goes up can see into eleven kitchens, and says nothing about ten of them.', 'd.06 r10', 'Mend the church\'s for nothing', 'presence', 'n5 i3', 'g-3', 'The monsignor\'s voice came out of the wall like the wrath of God. People jumped. He has asked for it to be left like that.', 'It picks up the police. He has asked for it to be left like that.'),
    step('Sets with your own badge', 1500, 'You build them at the back, at night. They look like the dear ones, and they\'re warmer.', 's.1 v.05', 'Put one in the window of the bank', 'acumen', '$.8 t5', 't-3', 'It played dance music to the queue all through a run on the savings. The manager says it saved the branch.', 'It caught fire, slowly, in front of everybody.')],
  marks: [['the walnut one', 'The cabinet is by a man who made coffins. It has the same handles.'], ['the one that gets Havana', 'On a clear night, after eleven, with the window open.'], ['the repair you can\'t see', 'They bring them from other cities, wrapped in blankets.']],
  day: { orders: [['the big fight, on loudspeakers', 'Four thousand people in the square, and it starts at nine.'], ['forty sets for the new hospital', 'One at every bed, by the time the mayor cuts the ribbon.']], jobs: [job('crates', 'Unpacking', 22, 'nerve', 'Straw everywhere, and a cat that came with it.'), job('wire', 'Wiring', 30, 'craft', 'Red to red.'), job('tune', 'Tuning', 18, 'craft', 'Turn it till the voice has a face.', true), job('fix', 'Up the ladder', 20, 'nerve', 'Somebody hold the bottom. Somebody hold him.')] },
});

export const records = new Shelf({
  key: 'records', label: 'A record shop', from: 1950, to: 2008, hosts: ['storefront'], is: ['shelf', 'sits'],
  names: ['{last} Records', 'The Third Track', 'B Sides'],
  homes: 110, spend: 7.1, goods: 0.52, rent: 42, hands: 2,
  stuff: 'records', hand: 'buyer', role: 'clerk', best: [6, 11, 12],
  ways: [
    w('booth', 'Listening booths', 'They hear it three times and buy the one next to it.', { draw: 0.1, cost: 0.03 }),
    w('local', 'The ones made round here', 'Three hundred copies each, and you know everybody on the sleeve.', { good: 0.1, draw: 0.02 }),
    w('chart', 'Whatever\'s on the radio', 'By the box, by the door.', { spend: 0.1, good: -0.03 })],
  buys: { electric: 1 },
  steps: [
    step('A buyer with ears', 220, 'She\'s nineteen and she\'s wrong about nothing. She won\'t have the song about the rabbit in the shop.', 'g.06', 'Bet on something nobody has heard', 'cunning', '$.8 n3', '$-.4', 'You bought three hundred at eleven cents. The song was in every car in the city by June.', 'You\'ve got three hundred of them. They make good plates.'),
    step('A stage the size of a door', 520, 'On Saturdays somebody stands on it. One of them went on to be somebody.', 'd.07 r6', 'Get a name in to sign the sleeves', 'presence', '$.7 c.06', 'n-2', 'He came two hours late with a cold. They\'d have waited till Christmas. You sold out of him, and of handkerchiefs.', 'He signed them. He signed them all with somebody else\'s name.'),
    step('A label of your own', 1600, 'You press five hundred at a time. The sleeve is printed by a man who does funeral cards, and you can tell.', 's.1 c.03', 'Drive the boxes to every radio station', 'nerve', '$.9 n4', '$-.4 g-3', 'The night man in the third town was asleep. When he woke up he played it four times, to apologise.', 'You had a puncture, and the sun got to them. They\'re bowls now.')],
  marks: [['the wall at the back', 'It isn\'t for sale. People come from abroad to be told so.'], ['the Saturday box', 'New in at ten. There are elbows.'], ['the tape under the counter', 'It was recorded in a kitchen, and you can hear the kettle.']],
  day: { orders: [['the midnight sale', 'It\'s out at twelve, and they\'ve been on the pavement since lunch.'], ['a dance for a thousand', 'They want two turntables and somebody who knows when to stop.']], jobs: [job('stock', 'Opening boxes', 24, 'nerve', 'Mind the corners. They mind about the corners.'), job('choose', 'What comes next', 26, 'craft', 'Watch their feet.'), job('sleeve', 'Prices and sleeves', 18, 'craft', 'A thumbprint is a dollar off.', true), job('till', 'The till', 22, 'presence', 'He hasn\'t got enough, and he\'s been waiting since lunch.')] },
});

export const video = new Shelf({
  key: 'video', label: 'A video shop', from: 1981, to: 2009, hosts: ['storefront'], is: [],
  names: ['{last} Video', 'The Late Return'],
  homes: 200, spend: 4.4, goods: 0.35, rent: 44, hands: 2,
  stuff: 'tapes', hand: 'clerk', role: 'clerk', best: [1, 7, 12],
  ways: [
    w('new', 'Thirty of the new one', 'They\'re all gone by six on Friday.', { draw: 0.1, cost: 0.05 }),
    w('wall', 'A wall of the others', 'There\'s a boy who has seen every one, and will tell you.', { good: 0.12 }),
    w('kind', 'No late fees', 'They bring them back late, with a cake.', { draw: 0.07, spend: -0.06 })],
  buys: { electric: 1 },
  steps: [
    step('Numbered shelves', 200, 'It took four nights. Nobody has asked where anything is since, and you miss it.', 'v.04 d.03', 'Ring up the late ones', 'nerve', '$.6', 'n-3', 'Forty tapes came back in a morning. One had been in Florida.', 'You rang a widow. It was his favourite, and she hadn\'t been able to take it out of the machine.'),
    step('A member\'s card', 420, 'Laminated. Boys keep it in front of their driving licence.', 'd.07', 'Have a night of the same director', 'presence', 'n4 c.05', '$-.2', 'Nineteen people on folding chairs, and an argument that went on until two. It\'s every month now.', 'Nobody came. You watched all four. They\'re very good.'),
    step('Machines on the corner', 1300, 'You put your card in and a tape comes out. There are three, and one of them says thank you.', 'h.12 r14', 'Buy up the shop that\'s shutting', 'acumen', '$.8 c.05', '$-.5', 'You got eleven hundred films for the price of the shelves. The shelves were good too.', 'They were all the same exercise tape.')],
  marks: [['the shelf by the door', 'The boy who works there chose them. Marriages have come of it.'], ['the ones that were banned', 'In plain boxes. There\'s nothing in most of them.'], ['the popcorn', 'You sell more of that than you do of anything.']],
  day: { orders: [['the storm that\'s coming', 'They\'ve been told to stay in until Monday. Everybody wants three.'], ['the big one, out on Friday', 'You\'ve got sixty copies and six hundred names.']], jobs: [job('wind', 'Rewinding', 22, 'nerve', 'Nobody ever does it.'), job('find', 'Finding it', 28, 'craft', 'It has a man in it, and a dog. That\'s all they can remember.'), job('check', 'Checking what\'s in the box', 18, 'craft', 'Look. Always look.', true), job('desk', 'The desk', 22, 'presence', 'There\'s a child, and he\'s standing very tall.')] },
});
