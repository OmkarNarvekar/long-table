// Meet a man off the train. (A crime: see ../kit.ts.)
import { Run } from '../kit';

export const escort = new Run({
  key: 'escort', label: 'Meet a man off the train', noun: 'the visitor',
  blurb: 'A man is arriving from the other city on the evening train with one bag and a message he will not put on paper. He is to be met, driven where he wants to go, and kept out of sight until he leaves.',
  cat: 'family', from: 1920, to: 2019, pace: 'quick',
  place: {},
  crew: [0, 1], roles: ['eyes', 'wheelman', 'muscle'], lead: { discretion: 0.6, presence: 0.4 },
  fits: { plain: 0.05, oldschool: 0.05, familyman: 0.03, patient: 0.03 },
  pay: [0, 250], heat: 1, danger: 0.03, base: 0.8, respect: 4,
  beats: ['tail', 'old_face', 'beat_cop', 'agents'],
  ways: [
    { key: 'meet', label: 'Meet him at the platform and say nothing', hint: 'The drive is forty minutes and nobody says a word. He will remember who drove.', skill: 'discretion',
      win: [
        'You met him on the platform and said nothing. The drive was long and the silence was thick, and he got out at the end and shook your hand like a man who would remember.',
      ] },
    { key: 'dinner', label: 'Feed him, and listen', hint: 'A good table and a long evening. He says things he did not mean to say.', skill: 'presence', odds: 0.02, honour: 2,
      win: [
        'A good table, a long evening, and a man with a glass in his hand who said a great many things he never meant to say. You listened to all of them.',
      ] },
    { key: 'safe', label: 'Put him in a safe house, and sit up', hint: 'Somebody wants to know where he is. They will not find out from you.', skill: 'discretion', odds: 0.04, heat: -2,
      win: [
        'A safe house with a good lock and a window on an alley. You sat up all night with a pot of coffee, and nobody found him, because nobody knew where to look.',
      ] },
  ],
  mess: [
    'A man on the platform looked at the visitor too long and then at his watch.',
    'The visitor asked, loudly, for a certain man by name in the lobby of a hotel.',
  ],
  fail: [
    'He was not on the train. The platform was full of people coming and going and nobody looking for you.',
    'Two men were at the station before you in better coats, with a polite car, and he went with them.',
  ],
  turns: [
    { key: 'banker', blurb: "A man from the other city's bank is coming to talk about a loan. The family would like him fed, driven and lost, in that order, and the fed part is not negotiable.", pay: 1.2 },
    { key: 'witness', blurb: 'A man is arriving who has been called as a witness in a case in the other state. There are people who would very much like to meet him at the station first.', odds: -0.04, heat: 2 },
    { key: 'monsignor', blurb: 'A monsignor from the old country is arriving on the evening train with a letter from a cardinal and nine pieces of luggage. One of them clinks.', pay: 0.9, heat: -2 },
    { key: 'cousin', blurb: 'A cousin of the boss arrives on Friday from the old country with a letter, a cardboard suitcase and no English at all. Somebody will have to feed him and explain the subway.', odds: 0.03 },
  ],
});
