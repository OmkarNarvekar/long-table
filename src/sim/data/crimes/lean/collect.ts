// Collect a bad debt. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const collect = new Lean({
  key: 'collect', label: 'Collect a bad debt', noun: 'the collection',
  blurb: '{victim} borrowed at six for five in the spring, and now the lights go out when anybody knocks.',
  cat: 'muscle', from: 1920, to: 2019, pace: 'quick', victim: 'civilian', mark: 'm',
  place: {},
  crew: [0, 1], roles: ['muscle'], lead: { nerve: 0.5, presence: 0.5 },
  fits: { hotblooded: 0.04, robust: 0.04, handsome: 0.02, merciful: -0.04 },
  pay: [300, 1400], heat: 2, danger: 0.08, base: 0.74, respect: 2,
  beats: ['hard_case', 'sob_story'],
  ways: [
    { key: 'talk', label: 'Sit down with him and talk', hint: 'Explain it to him like a friend. A friend with a long memory and a short temper.', skill: 'presence',
      win: [
        { t: 'He listened with both hands round a cup of coffee and nodded at every sentence. At the end he went to the drawer, counted it out, and thanked you for coming, like you were a nephew.', not: ['widow'] },
        { t: 'One pot of coffee and no raised voices. A friend with a long memory explained the arithmetic, and the man who owed counted it out on his own kitchen table.', not: ['widow'] },
      ] },
    { key: 'lean', label: 'Lean on him', hint: 'A hand on the back of his neck, in front of his own building, with his neighbours watching.', skill: 'nerve', menace: 3, harm: 'threat',
      win: [
        { t: 'A hand on the back of his neck outside his building, a few quiet words, and he found the money in the time it takes to climb a flight of stairs.', not: ['widow'] },
        { t: 'He went white by the end of the first sentence. The neighbours on the stoop got very interested in their shoes, and the money was in a pocket before the end of the street.', not: ['widow'] },
      ] },
    { key: 'car', label: 'Take his car and his watch', hint: 'He can buy them back.', skill: 'cunning', pay: 0.8,
      win: [
        { t: 'They took his car and his watch in front of his wife, with great politeness, and told him what it would cost to buy them back. He found it.', not: ['widow'] },
        { t: 'He handed over the keys and the watch without a word. By Friday he had found every dollar and walked the whole way to the club to buy his car back.', not: ['widow'] },
      ] },
  ],
  mess: [
    { t: "He paid, but the whole block saw how, and a woman across the street used a word you don't use in front of children.", ways: ['lean', 'car'], not: ['widow'] },
    { t: 'He paid, and then he went to the police, and the police told him very kindly they would look into it.', not: ['widow'] },
    { t: 'He paid, and then he told everybody how nice you had been about it. Three more of them would like a visit.', ways: ['talk'], not: ['widow'] },
  ],
  fail: [
    { t: 'He left town on the Tuesday with his wife, his mother and a very large trunk. The neighbours said he had gone to see a sick uncle.', not: ['widow'] },
    { t: 'The door opened and there was his brother, twice the size of anybody else, with a clear idea why a visitor had come.', not: ['widow'] },
  ],
  turns: [
    { key: 'grocer', blurb: "{victim}'s grocery on {street} has had a good year. He bought a new awning. The loan on the cooler has not been touched in six months, and the cooler hums like a happy man.", pay: 1.1 },
    { key: 'widow', blurb: "A widow on {street} borrowed to bury her husband, and has paid the interest for two years on a principal she's never dented. She brings it in coins, in a handkerchief, and apologises.", pay: 0.6, heat: -1, mark: 'f', win: ["She counted it out of the handkerchief, all of it, and asked if you'd light a candle for him while you were passing."], mess: ["She paid. Then she told the priest, and he told the eleven o'clock Mass."], fail: ["She'd gone to her sister's in Jersey with the handkerchief, and the neighbours had helped her with the trunk."] },
    { key: 'racing', blurb: '{victim} lost two hundred at the Gardens on Saturday, and says it will keep. He says it like a man discussing a ham.', odds: 0.03 },
    { key: 'january', blurb: 'Half the street borrowed for Christmas. In January half the street has stopped answering the door, and the other half is pretending to be the first half.', months: [0, 1], pay: 1.25 },
    { key: 'cousin', blurb: 'A man owes the family a thousand. His cousin sits at the social club every night, drinking anisette and saying nothing, which is more than a cousin should be able to do.', pay: 1.2, odds: -0.04 },
  ],
  leads: [
    { def: 'shylock', chance: 0.3, note: 'The man you called on has a neighbour in the same hole. He told him, over the fence, that the family is a better friend than the bank and charges about the same.' },
  ],
  more: [
    { title: 'The coffee tin', text: '{victim} has paid. All of it, in old notes, out of a coffee tin, and fast. Anybody who pays that fast has another tin.', ways: [0, 1], opts: [
      { label: '"Let\'s see the rest of the kitchen."', hint: 'There may be more. There will certainly be hard feelings.', skill: 'presence', base: 0.57, ok: { pay: 1.7, fx: 'hard' }, bad: { heat: 5, fx: 'hard' }, okText: "It was in the flour. You took the summer's interest as well, and shook the flour off it.", badText: 'There was no other tin. There was a grandmother in the doorway, who watched you put the flour back.' },
      { label: '"Paid is paid. Finish your supper."', hint: 'What was owed, and no more.', ok: { fx: 'honour' }, okText: 'He asked if you would have some. It was lentils.' },
    ] },
  ],
});
