// Mind a singer's room. (A crime: see ../kit.ts.)
import { Hold } from '../kit';

export const show = new Hold({
  key: 'show', label: "Mind a singer's room", noun: 'the singer',
  blurb: 'A singer who fills {place} three nights a week has had a note under her door, misspelled, which her manager says makes it worse. He wants to know who will be at the end of the bar when she goes on.',
  cat: 'muscle', from: 1920, to: 2019,
  place: { night: true },
  scene: 'door',
  crew: [1, 3], roles: ['muscle', 'eyes', 'talker'], lead: { nerve: 0.5, presence: 0.5 },
  fits: { robust: 0.05, handsome: 0.04, hotblooded: 0.03 },
  pay: [600, 4500], heat: 4, danger: 0.12, base: 0.68, respect: 3,
  beats: ['brawl', 'old_face', 'rival_men', 'loose_tongue'],
  ways: [
    { key: 'front', label: 'Sit at the front table and be seen', hint: 'Nobody makes trouble in front of men like you. Quiet money for a quiet night.', skill: 'presence', roles: ['muscle'],
      win: [
        'You sat at the front table and were seen, and nobody makes trouble in front of men like you. The act got through its whole set in a steady voice.',
      ] },
    { key: 'word', label: 'A quiet word with the man who wrote the note', hint: 'He is easy to find. He will take more persuading.', skill: 'nerve', odds: 0.03, menace: 2, heat: 2,
      win: [
        { t: 'The man who wrote the note was easy to find and harder to persuade. It took a quiet word in a quiet alley, and by Saturday the dressing room was getting flowers instead.', not: ['comic', 'chorus', 'band', 'married', 'rock'] },
      ] },
    { key: 'rival', label: "Spoil the rival room's Saturday instead", hint: "A fire alarm, a rat in the kitchen. The singer's crowd goes where the singer goes.", skill: 'cunning', odds: 0.02, pay: 1.2, heat: 3,
      win: [
        "A fire alarm at eight and a rat in the kitchen at nine. The rival room's Saturday was ruined, the crowd followed the star, and the owner could not get through his own door for the line.",
      ] },
  ],
  mess: [
    { t: 'The star took the bow and looked straight at the table with the big men, and was seen to do it.', ways: ['front'] },
    "A man in the third row shouted a name, and it was not the singer's. The whole room heard it.",
    'The act was a great success, and so was the fight in the kitchen, which could be heard from the front.',
  ],
  fail: [
    { t: "The man with the note sat in the room all evening and the star's voice shook at every turn. Nothing came of anything except a bad night.", not: ['comic', 'chorus', 'band', 'married', 'rock'] },
    "The star's manager had hired his own men. Three of them stood at the end of the bar when you arrived, and they were not friendly.",
    'The lights failed in the second number. When they came on again everybody was standing up, and some of them were holding chairs.',
  ],
  turns: [
    { key: 'comic', blurb: 'The comedian at {place} told a joke about the wrong man in the third row. The man in the third row has a brother who owns a pistol, and the brother laughed last.', odds: -0.02, win: [{ t: 'Somebody told him the joke again, slowly, in the alley. This time he saw what was funny about it.', ways: ['word'] }] },
    { key: 'chorus', blurb: 'The girls in the chorus at {place} get walked home by a man the owner pays. Lately the man has been taking more than his pay, and the girls have started walking in threes.', pay: 0.9, win: [{ t: 'The man who walks them home was walked home himself, by two of yours, and has taken up other work.', ways: ['word'] }] },
    { key: 'band', blurb: 'The band leader at {place} has been offered a contract by the club across the river. He said he would think about it, in front of the whole band, and the trombone is already packing.', pay: 1.1, win: [{ t: 'The club across the river has found out that it has a band leader already.', ways: ['word'] }] },
    { key: 'married', blurb: "The singer at {place} was seen on the arm of a married man. The married man's wife has hired somebody to take a look at her, and he is not a photographer.", odds: -0.03, heat: 1, win: [{ t: 'The man who was hired to look at her was looked at himself, for a whole evening. He has sent the wife her money back.', ways: ['word'] }] },
    { key: 'rock', label: "Mind a young singer's room", blurb: "A boy from the south who makes the girls scream is playing {place} for two nights. The owner would like the crowd kept in one piece, and the boy kept out of the ladies' room.", from: 1955, pay: 1.25, heat: 2, win: [{ t: "The boy's manager was told which door the girls would be at, and the boy went out by the other one, under a blanket.", ways: ['word'] }] },
  ],
  more: [
    { title: 'The second house', text: 'They are standing on the chairs. The manager is beside you with wet eyes and a cigar. If you could get her to do another show, now, he could sell the same tickets to the same people.', ways: [0, 1], opts: [
      { label: '"I\'ll ask her."', hint: 'She has been singing since nine, and she has a jar in her hand.', skill: 'presence', base: 0.56, ok: { pay: 1.6 }, bad: { pay: 0.9, fx: 'standing-' }, okText: 'She looked at you in the mirror and finished her cigarette. Then she put her shoes back on.', badText: 'It was a jar of cold cream, and it was full, and she has a good arm.' },
      { label: '"She\'s sung. Put the lights up."', hint: 'One show, and no trouble at the end of it.', ok: { fx: 'honour' }, okText: 'A note came down from her room. It was very short, and everything in it was spelled correctly.' },
    ] },
  ],
});
