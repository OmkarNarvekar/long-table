// Stage a collision. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const collision = new Talk({
  key: 'collision', label: 'Stage a collision', noun: 'the accident',
  blurb: 'A truck that brakes hard in front of a good-looking car, with six people in it and a lawyer on the way, is worth ten thousand dollars if the doctor is on your side.',
  cat: 'paper', from: 1950, to: 2019, oneGo: true,
  place: {},
  crew: [2, 3], roles: ['talker', 'books', 'wheelman'], lead: { cunning: 0.5, presence: 0.5 },
  fits: { sharp: 0.05, collegeman: 0.04, handsome: 0.04, honest: -0.05 },
  pay: [2500, 14000], heat: 4, danger: 0.08, base: 0.6, respect: 3,
  beats: ['hero', 'cop_cousin', 'press', 'honest_man'],
  ways: [
    { key: 'brake', label: 'A truck that stops hard on the avenue', hint: 'Nobody means any harm. Everybody has a neck.', skill: 'nerve', roles: ['wheelman'],
      win: [
        { t: 'The truck stopped hard on the avenue in front of a very good car. Nobody meant any harm, and everyone in the car found they had a neck.', not: ['bus', 'cab', 'mall'] },
        'There was a bang, not a loud one, and then nothing, and then everybody discovered that they had a neck.',
      ] },
    { key: 'doctor', label: 'A doctor who writes it up as serious', hint: 'The bills do the rest. He is paid a third, and is very thorough.', skill: 'presence', odds: 0.05, need: 'debt',
      win: [
        'The doctor wrote it up as serious and the bills did the rest. He got a third, and was as thorough as men are who get a third.',
      ] },
    { key: 'mill', label: 'A lawyer who files fifty claims in a month', hint: 'Fifty at two thousand. Nobody looks until the insurance company starts to count.', skill: 'acumen', odds: 0.02, pay: 1.25, months: 1,
      win: [
        'The lawyer filed fifty claims in a month at two thousand apiece, and nobody looked till the insurance company began to count.',
      ] },
  ],
  mess: [
    'One of the passengers moved too freely getting out of the car, and a man on the pavement was a claims adjuster.',
    'A policeman at the scene had been to the same wedding as the driver, and wrote that down.',
  ],
  fail: [
    { t: 'The truck stopped, the car did not, and the car belonged to a judge who was in no mood to be hit.', not: ['bus', 'cab', 'mall'] },
    'The insurance company had a man on the avenue that afternoon with a camera, and every passenger was photographed climbing out with a healthy neck.',
  ],
  turns: [
    { key: 'bus', blurb: 'A city bus stops short on {street} at five in the evening with forty passengers aboard. Thirty of them will want a lawyer by supper, and twenty will want two.', pay: 1.2, heat: 2 },
    { key: 'doctor_friend', blurb: 'A doctor on {street} writes the report for a third of the fee. He has two cousins at the bar and a waiting room full of necks.', odds: 0.03 },
    { key: 'cab', blurb: 'A cab clips a car at the light on {street} with six people in it. That is all the excuse anybody needs, and the cabbie is a cousin of a cousin.', pay: 0.9 },
    { key: 'rain', label: 'Stage a collision in the first rain', blurb: 'The first rain of the winter has made the avenue slick as a plate. Nobody will think it strange for a truck to skid.', months: [9, 10, 11], odds: 0.04 },
    { key: 'mall', label: 'Stage a collision in a car park', blurb: 'The lot at the new mall on {street} is full on Saturdays. A car that backs into a parked one with its owner sitting in it has the best witness there is.', from: 1975, pay: 0.85 },
  ],
  more: [
    { title: 'The seventh passenger', text: 'Six people have stiff necks, and the lawyer is pleased with every one of them. A seventh has turned up at his office. He was walking past at the time, and he would like to have been in the car.', ways: [0, 1], opts: [
      { label: '"He was lying down in the back."', hint: 'One more neck, and nobody knows whose it is.', skill: 'cunning', base: 0.54, ok: { pay: 1.4 }, bad: { pay: 0.8, heat: 8 }, okText: 'He limped into the hearing on the wrong leg and changed over halfway across the room. They settled out of pity.', badText: 'He worked for the insurance company. He had been walking past accidents for a living for nine years.' },
      { label: '"Tell him it was a small car."', hint: 'Six, as arranged.', ok: {}, okText: 'He took it well. He is keeping an eye out for another one.' },
    ] },
  ],
});
