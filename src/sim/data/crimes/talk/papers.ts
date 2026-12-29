// Get a cousin's papers. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const papers = new Talk({
  key: 'papers', label: "Get a cousin's papers", noun: 'the papers',
  blurb: "A cousin of a man in the parish is on a boat from the old country with papers that name him as somebody else's nephew, and the customs house will have a good look at him on Thursday.",
  cat: 'fix', from: 1920, to: 1965,
  place: {},
  crew: [0, 1], roles: ['inside', 'fixer', 'eyes'], lead: { presence: 0.5, cunning: 0.5 },
  fits: { offtheboat: 0.06, merciful: 0.05, familyman: 0.05, honest: -0.04 },
  pay: [100, 900], heat: 2, danger: 0.02, base: 0.66, respect: 4,
  beats: ['crooked_clerk', 'telegram', 'honest_man', 'inspector_early'],
  ways: [
    { key: 'clerk', label: 'A clerk at the customs house', hint: 'He stamps what he is told to stamp. It costs a good deal more than the stamp.', skill: 'cunning', cost: 150, odds: 0.04, need: 'tip',
      win: [
        'The clerk at the customs house stamped what he was told to stamp, and the new arrival walked down the gangway with a name that was not their own and a face that was nearly right.',
      ] },
    { key: 'printer', label: 'A printer who does the whole set', hint: 'Birth certificate, letter, sponsorship. Very good work, and very slow.', skill: 'acumen', roles: ['books'], months: 1,
      win: [
        "The printer did the whole set, the birth certificate, the letter and the sponsor's affidavit. It took a month and it was good work.",
      ] },
    { key: 'bride', label: 'A wife on paper by Wednesday', hint: 'A girl from the parish and a registrar. She is paid, and she will want a very good dress.', skill: 'presence', odds: 0.02, pay: 1.1,
      win: [
        { t: 'A girl from the parish, a registrar on Wednesday morning and a very good dress. The new arrival was married before the boat finished unloading.', not: ['war_bride'] },
      ] },
  ],
  mess: [
    'The papers passed, but a clerk looked up from the third page and studied the new arrival a long time.',
    'The new arrival cried on the gangway in front of an inspector. They thought it was homesickness, and it was.',
  ],
  fail: [
    'The customs man had a memory for faces and a better one for names, and the new arrival was on the next boat home.',
    'The papers named a nephew who died in the spring, and somebody at the office had read the obituary.',
  ],
  turns: [
    { key: 'orphan', blurb: "The cousin from the old country is seventeen and has no papers. A man has told him to say he is somebody else's nephew, and that man will want a favour for it, and he will not say what.", heat: -1 },
    { key: 'relatives', blurb: 'A man at the cannery has a sister on the boat from Naples with a baby, a rosary and a letter that says she is a seamstress. She has never held a needle in her life.', pay: 0.9 },
    { key: 'brother', blurb: "A man in the parish has a brother on a boat who is afraid of the questions. The brother's papers say one thing and his face says another, and the face is the one that sweats.", odds: -0.02, pay: 1.1 },
    { key: 'quota', label: 'Find a place in the quota', blurb: 'The quota for the old country is full for the year. A family in the parish has a mother, two brothers and a grandfather who are not on it, and the grandfather has already sold his goat.', from: 1924, pay: 1.3, heat: 2 },
    { key: 'war_bride', label: "Get a war bride's papers", blurb: 'A soldier from the parish married a girl in Italy and told nobody, least of all his mother. Now the girl and her mother are on a boat with papers that are not in order, and the mother has opinions.', from: 1945, to: 1955, pay: 0.8, heat: -2, win: ["The girl's mother explained it all to the inspector from the beginning, in Italian, with her hands. He stamped everything so that he could go home."] },
    { key: 'stowaway', blurb: 'A deckhand on a freighter in the harbour has a cousin hiding in the coal bunker. The customs men are working down the ship from the bow, and the cousin is coughing.', docks: true, odds: -0.04, pay: 1.2, heat: 2 },
  ],
  more: [
    { title: 'They were not mentioned', text: 'The cousin has come through customs as himself, more or less. He is standing on the pier with his suitcase. Behind him are a woman and two boys who were not mentioned.', ways: [0, 1], opts: [
      { label: '"Take them round by the side gate."', hint: 'Three more sets of papers by tonight. They will pay when they can.', skill: 'discretion', base: 0.58, ok: { pay: 1.4, fx: 'mercy' }, bad: { heat: 9 }, okText: "The printer did three more that afternoon and got one of the boys' ages wrong. He is eleven for the second time.", badText: 'The inspector at the side gate was new, and nobody had told him about anybody.' },
      { label: '"One. That was the arrangement."', hint: 'The cousin, and what was agreed.', ok: {}, okText: 'They went back up the gangway. He stood on the pier waving his hat until they had gone in.' },
    ] },
  ],
});
