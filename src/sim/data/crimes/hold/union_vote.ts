// Win a union election. (A crime: see ../kit.ts.)
import { Hold } from '../kit';

export const union_vote = new Hold({
  key: 'union_vote', label: 'Win a union election', noun: 'the union vote',
  blurb: 'The local votes for its officers next month, and a reformer with a mimeograph machine and a clean collar thinks he can win.',
  cat: 'muscle', from: 1920, to: 2019,
  place: { seat: 'union' },
  scene: 'strike', idea: false,
  crew: [1, 3], roles: ['muscle', 'talker'], lead: { presence: 0.7, nerve: 0.3 },
  fits: { oldschool: 0.05, offtheboat: 0.04, connected: 0.06 },
  pay: [600, 2400], heat: 4, danger: 0.1, base: 0.6, respect: 4,
  beats: ['press', 'brawl'],
  ways: [
    { key: 'count', label: 'Count the ballots ourselves', hint: 'Who cares how they vote? Who counts is all there is.', skill: 'cunning', roles: ['books'],
      win: [
        "It doesn't matter how the men vote. It matters who counts. The count was done in a back room by four men with a pencil, and the reformer lost by a very respectable margin.",
        'The ballot box left the hall at eight and was counted at ten. In those two hours a majority of two hundred for the reformer became a majority of eleven for the other side.',
      ] },
    { key: 'floor', label: 'Stand in the aisles of the hall', hint: 'Men vote different with you standing there.', skill: 'nerve', roles: ['muscle'], menace: 2,
      win: [
        'Men vote differently with you standing in the aisle. They voted the way they had always meant to, with a hand over the ballot.',
        'The reformer stood at the door handing out his mimeographed sheets. Every man who went in ignored him, in front of the men standing in the aisle.',
      ] },
  ],
  mess: [
    "The reformer's wife stood outside the hall with a placard, and the newspapers photographed her.",
    "A man in the hall cried 'Fix!' and was taken outside. They are still talking about the shout.",
  ],
  fail: [
    'The reformer had watchers at every table, and the watchers had been to school. The count was done in the open, with bad grace.',
    'The hall was full of men somebody bigger had told to vote the other way, and they did.',
  ],
  turns: [
    { key: 'old_guard', blurb: "The president of the local has been in twenty-two years, and he'll be in twenty-three, if the right men count the right ballots. He has a watch from the members, and it stopped.", odds: 0.03 },
    { key: 'hall', blurb: 'The nomination meeting at the hall will be packed, and the men with the loudest voices are on the wrong side. One of them has brought a horn.', pay: 0.9, heat: 2 },
    { key: 'pensioners', blurb: "The pensioners of the local still have a vote. Three hundred of them will do whatever the man who brings the bus tells them, and they'll do it sweetly, for a sandwich.", odds: 0.05, heat: -2 },
    { key: 'slate', blurb: 'A slate of young men with college and good intentions is running against the officers, and one of them is very good at speeches. He says "comrades". Nobody likes it.', pay: 1.15, odds: -0.03 },
  ],
  leads: [
    { def: 'sweetheart', chance: 0.35, note: 'The reformers are out, the new officers are friendly, and the owners want a contract signed before the members can read it. Reading, the owners feel, only causes trouble.' },
  ],
  after: ({ c, o, ok, hooks }) => { if (ok && o) hooks.union?.(c, o); },
});
