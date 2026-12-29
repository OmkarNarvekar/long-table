// The shops that sell a pair of hands. A sheet is explained in kit.ts.
import { Bench, job, step, way as w } from './kit';

export const tailor = new Bench({
  key: 'tailor', label: 'A tailor\'s', to: 1985, hosts: ['storefront'], is: ['shelf'], starter: true,
  names: ['{last}, Tailor', '{last} and Son', 'The Straight Seam'],
  homes: 130, spend: 6.2, goods: 0.34, rent: 30, hands: 2,
  stuff: 'cloth', hand: 'cutter', role: 'seamstress', best: [4, 9, 12],
  ways: [
    w('mend', 'Mending and turning', 'Collars, cuffs, and trousers that belonged to an older brother.', { draw: 0.09, spend: -0.1 }),
    w('measure', 'Made to measure', 'Eleven measurements, and a tactful silence about three of them.', { spend: 0.28, draw: -0.08, cost: 0.06 }),
    w('uniform', 'Uniforms', 'Conductors, nurses and doormen. It\'s dull, and it\'s every month.', { draw: 0.03, spend: 0.04 })],
  buys: { cloth: 1 },
  steps: [
    step('A cutter\'s table', 220, 'Eleven feet of maple. There\'s a burn at one end, from an iron and an argument.', 'v.05 g.03', 'Make one for the window', 'nerve', 'n4 c.05', '$-.3', 'It was dove grey. Three men came in and asked if it was taken, and one of them was the right size.', 'You cut it on the bias at two in the morning. It\'s a very expensive cushion.'),
    step('A fitting room with a stove', 480, 'A man will stand still for longer if his feet are warm.', 's.08', 'Dress somebody who gets looked at', 'cunning', '$.6 n4', '$-.4', 'He read the news in it, in front of everybody. The telephone went before he\'d finished the weather.', 'He wore it to be arrested in. It looked very good going up the steps.'),
    step('A label inside the collar', 1400, 'Black, with your name in silver thread. Widows find it, and bring the suit back for the son.', 's.12 g.04', 'Take the measurements of a whole wedding', 'presence', '$.9 n2', 'g-6', 'Fourteen men, and the shortest and the tallest were twins. They looked like a painting of themselves.', 'Two of them put on nine pounds between the fitting and the church.')],
  marks: [['the shoulder', 'There\'s nothing in it. It just hangs there. Other tailors have unpicked one to look.'], ['the coat with the deep pocket', 'It takes a newspaper, a bottle or a small dog.'], ['the mend nobody finds', 'You can offer a man a dollar to point to it.']],
  day: { orders: [['eighteen suits for a wedding', 'It\'s tomorrow. The first tailor has gone to Baltimore with the deposit.'], ['the band\'s new uniforms', 'Sixty jackets with frogging, and the parade is at two.']], jobs: [job('cut', 'Cutting', 28, 'craft', 'Measure it again. You only get to do it once.'), job('sew', 'The machines', 28, 'nerve', 'Your foot goes to sleep before you do.'), job('hand', 'Buttonholes', 18, 'craft', 'Twenty-two stitches in each, and they all show.', true), job('press', 'Pressing and fitting', 20, 'presence', 'Stand still, sir. No, sir, it\'s meant to do that.')] },
});

export const barber = new Bench({
  key: 'barber', label: 'A barber\'s', hosts: ['storefront', 'social_club'], is: ['sits'], starter: true,
  names: ['{last}\'s Chair', 'Two Chairs', 'The Hot Towel'],
  homes: 240, spend: 2.1, goods: 0.12, rent: 24, hands: 2,
  stuff: 'soap and steel', hand: 'barber', role: 'shopkeeper', best: [4, 12],
  ways: [
    w('quick', 'In and out', 'Nine minutes a head, and no opinions.', { draw: 0.08, spend: -0.05 }),
    w('talk', 'A place to talk', 'There are four chairs for waiting, and most of the men in them have had their hair cut already.', { draw: 0.05, good: 0.08 }),
    w('towel', 'Hot towels and a shave', 'They come out looking like photographs of themselves.', { spend: 0.2, cost: 0.05 })],
  buys: { medicine: 1 },
  steps: [
    step('A chair that goes back', 140, 'Red leather and nickel, and it weighs what a horse weighs. Men fall asleep in it and say things.', 's.06', 'Shave a man on the day he gets married', 'nerve', 'n4 $.2', 'n-3', 'Your hand was steady, and his wasn\'t. He tipped you a dollar, and named you in the speech.', 'It was only a nick. There\'s a photograph of it in every album in two families.'),
    step('A shelf of bottles with your label', 340, 'Bay rum, brilliantine, and something violet that nobody admits to.', 's.08', 'Cut the whole orphanage', 'presence', 'n6 i3', 'g-4', 'Fifty-one boys and one bowl. The sister in charge has written to the bishop about you, and it was the good kind of letter.', 'You\'ve all got it now. You\'ve shaved each other.'),
    step('Three more chairs, and somebody for each', 900, 'You can hear nine conversations at once, and be in four.', 'h.2 r20', 'Take on a boy, and teach him', 'acumen', 'k5 g5 n2', 'g-3', 'He swept for a month. Then he did your own hair, in front of everybody, and you kept your eyes shut. It was all right.', 'He did your own hair, in front of everybody. You\'re wearing a hat.')],
  marks: [['the hot towel', 'You put something in the water. Judges have asked.'], ['the straight parting', 'You could rule a ledger with it.'], ['the ten-minute talk', 'It\'s free with the haircut, and most of them come for it.']],
  day: { orders: [['the morning of the big funeral', 'Two hundred men, and every one of them wants to look sorry and expensive.'], ['the boat is in', 'Three hundred sailors who haven\'t seen a mirror since Lisbon.']], jobs: [job('towels', 'Towels and water', 22, 'nerve', 'Hot. Hotter than that.'), job('cut', 'Cutting', 30, 'craft', 'What did you have last time? Was that here?'), job('shave', 'The razor', 18, 'craft', 'Don\'t make him laugh.', true), job('door', 'Coats and hats', 20, 'presence', 'Whose is the grey one? They\'re all grey.')] },
});

export const garage = new Bench({
  key: 'garage', label: 'A garage', hosts: ['garage', 'yard'], is: ['shelf'],
  names: ['{last} Motors', 'The Honest Spanner', '{last}\'s Garage'],
  homes: 120, spend: 8.4, goods: 0.42, rent: 40, hands: 2,
  stuff: 'parts', hand: 'mechanic', role: 'mechanic', best: [5, 6, 11],
  ways: [
    w('mend', 'Mend it properly', 'You show them the old part, and where it broke.', { draw: 0.04, good: 0.1, cost: 0.03 }),
    w('petrol', 'A pump out front', 'Pennies, a hundred times a day.', { draw: 0.1, spend: -0.1 }),
    w('sell', 'One for sale by the gate', 'With a card in the window that tells the truth about the clutch.', { spend: 0.2, draw: -0.04 })],
  buys: { parts: 0.6, fuel: 0.4 },
  steps: [
    step('A pit and a hoist', 340, 'You can stand up under a truck now. It\'s peaceful down there.', 'v.04 h.08', 'Stay open on the first cold morning', 'nerve', '$.7 n4', 'g-5', 'Sixty-one cars that wouldn\'t start. You started fifty-eight, and gave the other three a push down the hill.', 'Your own van wouldn\'t start.'),
    step('A tow truck', 700, 'Yellow, with a hook. When there\'s a crash people look up the road for it.', 'd.07 r14', 'Go out for somebody at three in the morning', 'presence', 'n5 c.04', 'g-4', 'It was a doctor, in evening clothes, with a flat tyre and a patient. He has told everybody he operates on.', 'It was a prank. You could hear them laughing in the hedge.'),
    step('An agency', 1800, 'Four new ones behind glass, and a man in a tie to open the doors and shut them again. It\'s the sound that sells it.', 's.14 r10', 'Lend one to the mayor', 'cunning', 'i7 n3 $.4', '$-.4', 'He opened a bridge in it. Your name was on the back, in chrome, in all four newspapers.', 'He opened a bridge with it.')],
  marks: [['the ear', 'You listen to it for a minute with a screwdriver against your skull, and then you say what it is.'], ['the old part in a bag', 'They get it back, with a label on, so they can see what they paid for.'], ['the paint', 'Eleven coats. You can do your tie in it.']],
  day: { orders: [['twenty hearses before noon', 'They\'ve all been standing since the summer, and it\'s a very big funeral.'], ['the Sunday race', 'Nine cars, and none of them is legal and none of them starts.']], jobs: [job('strip', 'Taking it apart', 26, 'nerve', 'Remember where that goes.'), job('mend', 'Mending it', 30, 'craft', 'That didn\'t go there.'), job('tune', 'Tuning', 18, 'craft', 'Listen. There. Did you hear it stop?', true), job('wash', 'Washing and handing over', 18, 'presence', 'It\'s the clean ones that they say drive better.')] },
});

export const undertaker = new Bench({
  key: 'undertaker', label: 'An undertaker\'s', hosts: ['storefront'], is: [],
  names: ['{last} and Sons', 'The Quiet House'],
  homes: 90, spend: 8.2, goods: 0.33, rent: 42, hands: 2,
  stuff: 'timber', hand: 'driver', role: 'undertaker', best: [1, 2, 12],
  ways: [
    w('plain', 'The same for everybody', 'One box, one car, and one price on a card.', { draw: 0.1, good: 0.08, spend: -0.12 }),
    w('band', 'With a band', 'Six horses, or whatever there is instead of horses.', { spend: 0.24, draw: -0.05 }),
    w('wait', 'Pay when you can', 'They always do. It can take nine years.', { draw: 0.12, cost: 0.07 })],
  buys: { timber: 0.8, cloth: 0.2 },
  steps: [
    step('A chapel of your own', 380, 'Forty chairs and a window with a lily in it. It\'s for people who\'ve fallen out with the priest.', 's.06 h.06', 'Bury somebody who has nobody', 'nerve', 'n6 i4', 'g-3', 'You were the only one there, and then the street came. Somebody must have said something. There were ninety of them by the end, singing.', 'It rained, and it was you and the driver. You read it anyway.'),
    step('Two black cars', 760, 'They\'ve never been over nineteen miles an hour. The driver dreams about it.', 's.08 r12', 'Go and sit with a family before they send for you', 'presence', 'n4 c.05', 'n-4', 'You didn\'t say anything about it. You mended a chair. When the time came, they sent a boy for you, and not for a price.', 'He\'s much better. He asked who you were.'),
    step('A stone yard', 1500, 'Marble, and a man with one eye who cuts letters. He\'s never spelled a name wrong, and he\'s been asked to.', 's.12 v.03', 'Sell them the plot next to it', 'acumen', '$.9', 'n-4', 'They thanked you. They\'ve put a small bench there, and he goes on Sundays and tells her what things cost.', 'It turned out that they\'d been hoping for some distance.')],
  marks: [['the plain oak', 'It\'s the same wood and the same handles for everybody. The rich ask what else there is, and you say nothing.'], ['the face', 'He looked better than he had for years, and three people told his wife so.'], ['the walk', 'You go in front, on foot, with your hat off. The trams stop.']],
  day: { orders: [['a senator', 'There\'ll be two thousand people, and a band, and a widow and another widow.'], ['eleven from the fire', 'The whole ward is coming. You\'re doing it at cost.']], jobs: [job('wood', 'The carpenter\'s bench', 28, 'nerve', 'Listen to the saw, and nothing else.'), job('dress', 'Making ready', 26, 'craft', 'Ask for a photograph. Not the wedding one.'), job('flowers', 'Names and flowers', 18, 'craft', 'Two of the cards are from the same woman.', true), job('lead', 'Leading them in', 20, 'presence', 'Slowly. Slower than that.')] },
});

export const laundromat = new Bench({
  key: 'laundromat', label: 'A laundromat', from: 1948, hosts: ['laundromat'], is: ['sits'],
  names: ['The Snowdrop', '{last}\'s Wash', 'Eleven Machines'],
  homes: 230, spend: 2.9, goods: 0.2, rent: 40, hands: 1,
  stuff: 'soap and power', hand: 'attendant', role: 'clerk', best: [1, 2, 11],
  ways: [
    w('late', 'Open until midnight', 'It\'s the only light on the street after ten, and people come and sit in it.', { draw: 0.1, cost: 0.04 }),
    w('fold', 'We fold it for you', 'She folds a fitted sheet in nine seconds. People come to watch.', { spend: 0.2, cost: 0.06 }),
    w('alone', 'Leave them to it', 'There\'s a sign with eleven rules on it.', { cost: -0.04, good: -0.04 })],
  buys: { fuel: 0.7, medicine: 0.3 },
  steps: [
    step('A machine for the big things', 300, 'It takes a carpet. It once took a man\'s whole tent, and gave him back a smaller one.', 's.06', 'Do the football team\'s for nothing', 'nerve', 'n4 c.05', 'g-4', 'It was November, and it was mud to the neck. They came out white, and the mothers wept.', 'They came out pink. They won, though, and now they want it done every week.'),
    step('A hatch for dry cleaning', 520, 'It comes back on a hanger, in a bag, with a ticket. Whatever was in the pocket is in an envelope.', 's.1', 'Give back what was in a pocket', 'nerve', 'n6', '$-.1', 'It was four hundred dollars and a letter. He counted the money, and then he sat down and read the letter.', 'It was a letter. You gave it to his wife.'),
    step('The hotels\' sheets', 1500, 'Nine hundred a day, by the back door. You could sail to Lisbon.', 'h.18 r16', 'Turn it round in one night', 'acumen', '$.9 t5', 'g-7', 'They had a full house, and a burst pipe on the fifth floor. It was all back by six, folded, and still warm.', 'You sent the Regent\'s to the Plaza. The Plaza kept them.')],
  marks: [['the fold', 'It comes out square, and it stays square. They hate to unfold it.'], ['the smell', 'It\'s only soap and hot iron. A man told you that he\'d proposed because of it.'], ['the chair by dryer six', 'It\'s warm, and it hums. There\'s a rota.']],
  day: { orders: [['the flood', 'Every cellar on the avenue. Eleven hundred blankets, and a cold night coming.'], ['the hospital\'s whites', 'Their boiler has gone, and they operate at eight.']], jobs: [job('sort', 'Sorting', 22, 'acumen', 'Whites. Is that a white?'), job('wash', 'The machines', 28, 'nerve', 'Four of them work if you kick them.'), job('iron', 'The iron', 18, 'craft', 'You get one go at a pleat.', true), job('fold', 'Folding and tickets', 24, 'craft', 'Corner to corner, and walk towards each other.')] },
});
