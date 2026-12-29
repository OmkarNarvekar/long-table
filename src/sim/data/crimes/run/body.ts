// Get rid of a body. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const body = new Run({
  key: 'body', label: 'Get rid of a body', noun: 'the body',
  blurb: "There is a carpet in the trunk of a car parked behind {place}. Nobody asks what's in it. It's a very good carpet.",
  cat: 'family', from: 1920, to: 2019, pace: 'quick',
  place: {},
  crew: [0, 1], roles: ['eyes', 'wheelman'], lead: { discretion: 0.7, nerve: 0.3 },
  fits: { plain: 0.06, patient: 0.04, cruel: 0.03, devout: -0.04 },
  pay: [0, 300], heat: 0, danger: 0.02, base: 0.78, respect: 4,
  beats: ['seen', 'tail'],
  ways: [
    { key: 'river', label: 'The river, wrapped in chain', hint: 'The river gives things back sometimes. Ask any fisherman.', skill: 'nerve',
      win: [
        'The river, wrapped in chain, four in the morning, off the end of a pier. Nobody on earth saw it go, and the river gave nothing back that week or the next.',
        'It went off the end of the pier with a splash no louder than a fish. The chain did the rest, and the current carried the news a long way from {hood}.',
      ] },
    { key: 'lime', label: 'Lime, in a farm field upstate', hint: 'Slow, sure, and a long night with a shovel and a bad back.', skill: 'discretion', odds: 0.06,
      win: [
        'Lime, a farm field upstate, a long night with a shovel and a thermos. In the morning the field looked exactly as it had before, which is a gift a field has.',
        'The ground was soft and the shovels were good. By dawn there was a field with nothing in it but a slight swelling and a quiet crow.',
      ] },
    { key: 'crusher', label: 'The crusher at the salvage yard', hint: 'A car goes in. A cube comes out.', skill: 'cunning', odds: 0.1, from: 1950,
      win: [
        'The car went into the crusher at the salvage yard with the carpet in the trunk, and a cube came out the far end the size of a piano. The yard man never looked.',
        "The crusher took four minutes with the yard man's back turned. A cube of metal as wide as a bed went onto a pile of other cubes and became part of a skyline.",
      ] },
  ],
  mess: [
    { t: 'A fisherman at the end of the pier saw a car at four in the morning and wondered about it all day.', ways: ['river'] },
    { t: 'The shovel was left behind, and the shovel had a name burned into the handle.', ways: ['lime'] },
    { t: 'The cube went for scrap with a shoe showing. The man at the foundry has kept the shoe.', ways: ['crusher'] },
    "The carpet was missed. It had been a present from somebody's mother.",
  ],
  fail: [
    { t: 'A boy walking his dog found something in the weeds. The dog had found it first.', ways: ['lime'] },
    { t: 'The river gave it back on the third day at the foot of a bridge, to a very surprised bridge-keeper.', ways: ['river'] },
    { t: 'The crusher stopped halfway, as it does when it rains, and the yard man sent for his brother-in-law, who is a patrolman.', ways: ['crusher'] },
    "The car wouldn't start, and a policeman very kindly helped to push it.",
  ],
  turns: [
    { key: 'farm', blurb: 'A farm out past the last bus stop has a pond and a farmer who owes the family and has never once asked what for. He keeps pigs, and the pigs are not fussy.', odds: 0.04, heat: -1 },
    { key: 'foundation', blurb: 'There is a building going up on {street}, and the foundation gets poured at six in the morning. The foreman is a man who counts his own fingers every day and has never once been wrong.', pay: 1.1, odds: 0.03 },
    { key: 'cemetery', blurb: "A grave dug for Thursday's funeral has come out a foot too deep. The gravedigger has been paid to swear it was always so, and the priest has been told not to measure.", heat: -2 },
    { key: 'incinerator', blurb: 'The incinerator at the back of {place} burns every night, and the man who minds it is a dull man who reads the racing form and has no interest in anything it eats.', odds: 0.05 },
  ],
  open: ({ o }) => !!o,
});
