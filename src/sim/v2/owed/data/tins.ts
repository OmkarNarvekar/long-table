// Why somebody would leave their money with him, and what they say about it. `to`: who it's for, if they don't come back for it.
// Gaps (kit.ts, `fill`): {mate} is their husband or wife, {mate.he} he or she, {to} whoever it's for.
import type { Way } from './reasons';
export interface Tin { key: string; why: string; says: string; to: 'mate' | 'other' | 'child' | 'mother' | 'sibling'; /** Which child it can be. */ child?: { sex: 'm' | 'f'; age: [number, number] }; told: string; months: [number, number] }
export const TINS: Tin[] = [
  { key: 'wife', why: 'My wife finds things', says: 'It isn\'t that I don\'t trust {mate.him}. {mate.He} finds things. {mate.He} found my father\'s medal, and it was inside a clock.', to: 'other', told: 'If anything happens, it\'s for {to}. Not for my {mate}. You\'d have to think of something to tell my {mate}.', months: [8, 40] },
  { key: 'away', why: 'I might have to go away', says: 'It may be nothing. My lawyer says that it\'s nothing, and he said it very slowly.', to: 'mate', told: 'If they keep me, give {to} some of it every month. Don\'t give it all at once. {to.He}\'d lend it to somebody.', months: [10, 50] },
  { key: 'boy', why: 'It\'s for the boy', says: 'He isn\'t to know. He\'d only stop working. When I was his age I\'d have stopped working.', to: 'child', child: { sex: 'm', age: [13, 34] }, told: 'It\'s for {to}. Not until there\'s something that you\'d be proud to give it for. You\'ll know.', months: [20, 70] },
  { key: 'bank', why: 'I don\'t like banks', says: 'I knew a man who put his money in a bank. He went to look at it, and they said that it wasn\'t there. They said that it was in a street of houses in Ohio.', to: 'mother', told: 'If I\'m not here, my mother gets it. That\'s {to}. She\'ll say that she doesn\'t want it.', months: [8, 60] },
  { key: 'out', why: 'I\'m going to get out', says: 'I\'m not telling anybody else. Another year of this, and then there\'s a place by the sea, with a boat that goes with it. You hold on to it. If I hold on to it, I\'ll spend it on being unhappy.', to: 'other', told: 'If I don\'t get as far as the sea, it\'s for {to}. {to.He} thinks that I sell insurance.', months: [12, 40] },
  { key: 'speak', why: 'We don\'t speak', says: 'It isn\'t for me. It\'s for somebody that I don\'t speak to. We haven\'t for eleven years. It was about a wardrobe.', to: 'sibling', told: 'When I\'ve gone, it\'s for {to}. Don\'t say that I was sorry. Say that {to.he} can have the wardrobe.', months: [14, 60] },
  { key: 'girl', why: 'It\'s for her wedding', says: 'She isn\'t courting anybody. I only want to be ready, in case it\'s somebody with a band.', to: 'child', child: { sex: 'f', age: [12, 28] }, told: 'It\'s {to}\'s, on the day that she gets married. If you can\'t stand him, you can tell her that there isn\'t any.', months: [16, 60] },
  { key: 'stone', why: 'It\'s for a stone', says: 'It\'s for a stone, for when I need one. I\'ve seen what people put up when they\'re in a hurry. There\'s one with a dolphin on it.', to: 'child', told: 'Give it to {to}, for the stone. My name, spelled right, and the two years. No dolphins.', months: [18, 70] },
  { key: 'saturday', why: 'I can\'t be trusted on a Saturday', says: 'If it\'s in the house on a Saturday, it isn\'t in the house on the Sunday. If I come for it on a Saturday, you\'re to say that you\'re out.', to: 'mate', told: 'If I don\'t come for it at all, it\'s {to}\'s. {to.He} has been paying for my Saturdays since we met.', months: [8, 36] },
];
export const TIN = Object.fromEntries(TINS.map((t) => [t.key, t])) as Record<string, Tin>;

/** How it's brought. {says} and {told} are the tin's own. */
export const HANDING: Way[] = [
  { title: '{p.first} has brought you a biscuit tin', t: 'It\'s {sum}, in small notes, with a rubber band round it. {He} wants you to look after it. "{says}"\n\nThen {he} told you the rest, and made you say it back. "{told}"' },
  { title: 'It isn\'t biscuits', t: '{p} waited until there was nobody else, and took a tin out from under {his} coat. There\'s a castle on the lid. You counted what was in it together, twice, and got {sum} both times.\n\n"{says}"\n\nThere was one more thing. "{told}"' },
  { title: 'Something for under your floor', t: 'There were potatoes on top. Under the potatoes there was a tin, and in the tin there was {sum}. {p.first} looked into the bag as if somebody else had packed it.\n\n"{says}"\n\n{He} wanted to know which of your boards came up. "{told}"' },
  { title: '{p.first} went round the block three times', t: '{p} went round the block three times, to see if there was anybody behind {him}. There never is. {He} has {sum} with {him}, in a tin, in a hat, in a bag.\n\n"{says}"\n\nThe rest of it {he} said into your ear, though there were only the two of you. "{told}"' },
  { title: '{p.first} would like you to have this for a while', t: 'You thought that it was a present, and you\'d begun to thank {him}. It\'s an old tin with {sum} in it, and you\'re only to look after it.\n\n"{says}"\n\n{He} has thought about what happens if {he} doesn\'t come back. "{told}"' },
  { title: '{p.first} has shut your curtains', t: 'The first thing that {p} did was to shut your curtains. The second was to put a tin on your table. There\'s {sum} in it, with the faces all looking the same way.\n\n"{says}"\n\n{He} stood up to tell you the last part. "{told}"' },
];
/** What comes of it. `first`: it's the only one under there. */
export const HELD: { t: string; first?: boolean }[] = [
  { first: true, t: 'You took up the board, and there was a tin there already, from whoever had the place before you. It had a button in it.' },
  { t: '{He} wanted to see where. Then {he} didn\'t, and stood in the passage with {his} hands over {his} eyes until you\'d finished with the hammer.' },
  { t: 'You\'d got the chair back over it before {he} asked about damp. There isn\'t any damp. {He} has stopped you in the street twice since, to ask how it is.' },
  { t: '{He} said that {he} didn\'t want a receipt. {He} stood there for some time, not wanting one.' },
  { first: false, t: 'There\'s one under there already. You put them side by side, and then you thought about it, and scratched a letter on each of the lids.' },
];
export const HELD_PAID = ['{He} counted off a tenth. "That\'s fair," {he} said, and it was, and {he} didn\'t stay for coffee.', '"For the floor," {he} said, counting it out, and asked what you\'d want for a wall.', '{He} paid you. {He} said that a bank would have wanted less, but that a bank asks for your name.'];
export const NOT_HELD = ['{He} picked it up again. "No, you\'re right," {he} said. {He} carried it home under {his} coat, and everybody could see what it was.', '{He} said that it was only an idea. You saw {him} go down the street with it under one arm, looking at other people\'s houses.', 'It took {him} three tries to get the lid back on. You\'d have helped, but then you\'d have been holding it.'];

/** When they come for it. {there}: what's under the board. */
export const ASKED_BACK: Way[] = [
  { title: '{p.first} has come for the tin', t: '"Have you still got that thing of mine?" {he} said. {He} has been trying not to ask since {he} came in.\n\n{there}' },
  { title: '{p.first} has brought a bag', t: '{p} has brought a bag with {him}, folded very small, and has put it on your table, and hasn\'t said what it\'s for.\n\n{there}' },
  { title: '{p.first} was wondering about your floor', t: '{p} asked how you were, and how the house was, and then how the floor was.\n\n{there}' },
  { title: 'It\'s time to take up the board', t: '{p} thinks that {he} left something with you once. {He} isn\'t sure. It would have been in a tin, {he} says, and it would have been on a Tuesday.\n\n{there}' },
];
export const ALL_THERE = ['It\'s where you put it. {sum}, and the rubber band.', 'You haven\'t touched it. It\'s {sum}, and there\'s a spider living on the lid.', 'It\'s {sum}. You counted it when it went in, and it hasn\'t had any young.'];
export const NOT_ALL = ['There ought to be {sum} in it. There\'s {left}. You know where the rest went, and so would anybody who\'d seen you lately.', 'It had {sum} in it when it went under. It\'s got {left} in it now. You\'d always meant to see to that first.'];
/** And what they say: when it's all there, when he has made it up in the next room, when he owns to it, and when he doesn't. */
export const GIVEN = {
  give: ['{He} didn\'t count it. {He} held it for a moment, to see how much it weighed. Then {he} opened it and gave you the biscuit that had been in there all the time.', '{He} counted it, and it was right, and {he} went red. "I\'d count it if a priest gave it to me," {he} said.', 'There\'s a mark on the lid now, where the leg of your chair was. {He} said that {he} liked it better with the mark.'],
  fill: ['{He} didn\'t count it. {He} held it for a moment, to see how much it weighed. You\'d put the rubber band back on with your teeth, in the dark.', 'You were a long time in the next room. "I thought that you\'d lost the board," {he} said. {He} didn\'t count it.'],
  own: ['"It doesn\'t matter," {he} said. {He} asked if things were all right with you. That was the worst part of it. {He} won\'t bring you anything again.', '"You could have asked me for it," {he} said. {He} thanked you for what was left. {He} was careful to leave you the tin.'],
  believed: ['{He} looked at it, and you could see {him} deciding that {he} couldn\'t add. "I must have been thinking of something else," {he} said.', '{He} asked if you had mice. You said that you\'d heard something. "They\'ll eat anything," {he} said.'],
  burned: ['{He} asked if anybody was hurt. You said that nobody was. "Well, then," {he} said, and sat down, and looked at the place where the floor was.', '{He} wanted to know which room. {He} stood in it, and said that {he} could still smell it, and thanked you for getting out.'],
  caught: ['{He} nodded. {He} went on nodding all the way to the door. By Friday everybody that you know had heard how much was in it, down to the last ten, and what kind of biscuits.', '"It\'s written on the inside of the lid," {he} said, and it was, in pencil, to the dollar, with the date. {He} has been showing people the lid.'],
};
