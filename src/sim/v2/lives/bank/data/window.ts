// The day of the run: why they've come, what each of them says, and what can be done once and only once.
export const CAUSES: { key: string; years: [number, number]; t: string }[] = [
  { key: 'road', years: [1930, 1933], t: 'The big bank across the road didn\'t open this morning. There\'s a card in the window that says why, and it doesn\'t say why.' },
  { key: 'paper', years: [1920, 2019], t: 'Somebody told somebody on a tram that you\'d run out. By the time it had got to the end of the line, it was you who\'d run.' },
  { key: 'holes', years: [1985, 1992], t: 'It was on the television last night. They said that it was only some of them. They showed a picture of a door, and it looked like yours.' },
  { key: 'paper2', years: [2007, 2010], t: 'It\'s in all the papers, and there are words in it that nobody knew last week. Everybody knows what a queue is.' },
];
export const WHYS: { t: string; fear: number; loud: number; warm: number }[] = [
  { t: '{He} has buried everybody else, and what they left is in here.', fear: 74, loud: 3, warm: 0 }, { t: 'It\'s for a wedding. It\'s on Saturday.', fear: 58, loud: 2, warm: 0 },
  { t: '{He} only came because whoever is in front of {him} did.', fear: 34, loud: 1, warm: 0 }, { t: '{He} has been here since six, with a stool.', fear: 68, loud: 4, warm: 0 },
  { t: '{He} was in the old country when a bank shut there.', fear: 90, loud: 3, warm: 0 }, { t: '{He}\'d like to be told that it\'s all right. {He}\'d like it very much.', fear: 40, loud: 2, warm: 8 },
  { t: '{He}\'s the one who has been shouting.', fear: 62, loud: 7, warm: 0 }, { t: '{He} hasn\'t got very much in here. {He}\'s come to watch.', fear: 26, loud: 5, warm: 0 },
  { t: '{He} does the flowers at the church, and everybody tells {him} everything.', fear: 50, loud: 8, warm: 6 }, { t: '{He} has got a pushcart outside, and somebody\'s boy is minding it.', fear: 56, loud: 2, warm: 0 },
  { t: 'It\'s the money for the lodge, and there are forty of them, and {he}\'s only the treasurer.', fear: 72, loud: 6, warm: 0 }, { t: '{He}\'s apologised twice already, for being here.', fear: 38, loud: 1, warm: 10 },
];
export const SAID: Record<'pay' | 'small' | 'yes' | 'no' | 'half', string[]> = {
  pay: ['{He} counted it, standing at the window, with everybody watching {him} count. It was all there. {He} looked nearly disappointed.', 'You slid it across. {He} had been ready for an argument, and had nowhere to put it.', 'You paid {him} in tens, and asked how {his} knee was. {He} went out past the whole line with it, and didn\'t know what to do with {his} face.'],
  small: ['You paid it in dimes. You counted them out in tens, and then you lost your place, and began again.', 'You asked {him} to sign for it, and then to sign the other one, and then you went to look for a pen that worked.', 'It was all in nickels. {He} had to go home for a bag.'],
  yes: ['"What would I do with it at home?" {he} said, at last, very loudly. "Put it in the oven?" Somebody behind {him} laughed. It was the first time that anybody had, all day.', 'You told {him} who had borrowed it, and what for, by name, one after another, and {he} knew all of them. "So it\'s in the bakery," {he} said. "Yes," you said. {He} went home.', '{He} looked at you for a long time. "You\'d tell me," {he} said. You said that you would. {He} put the book back in {his} bag, and shut the bag so that people could hear it.'],
  no: ['"That\'s what the other one said," {he} said, and {he} said it to everybody. You paid {him}.', '{He} listened to all of it. "I\'ll have it, please," {he} said. The line had gone very quiet, to hear, and now it wasn\'t quiet.', '"If it\'s all right," {he} said, "then you can give it to me."'],
  half: ['{He} took half, and left half. "In case you\'re lying," {he} said, "and in case you aren\'t."', '"Half," {he} said. {He} shook hands on it, and wiped it on {his} coat after.'],
};
export interface Trick { key: string; label: string; hint: string; tip: string; mins: number }
export const TRICKS: Trick[] = [
  { key: 'window', label: 'Stack the notes in the window', hint: 'All of what you\'ve got, in a pile, where the street can see it. Some of the pile is newspaper.', tip: 'People who can see money don\'t want it so much. There\'s a chance that a child will press his nose to the glass and say what he can see. The more you\'ve really got, the less newspaper there is.', mins: 10 },
  { key: 'phone', label: 'Telephone another bank', hint: 'They\'d send some, in a van, in two hours. You\'d pay it back with something on top.', tip: 'It comes in at the front, past everybody, in bags, and it\'s worth as much for being seen as for being spent. Whether they say yes goes by your name.', mins: 15 },
  { key: 'own', label: 'Put your own money on the counter', hint: 'Everything that you\'ve got in your own pocket, up to a point.', tip: 'It goes into the safe with everybody else\'s. If the bank shuts, it\'s gone.', mins: 5 },
  { key: 'friend', label: 'Send for somebody that they listen to', hint: 'To walk past the whole line, and pay something in.', tip: 'It has to be somebody who thinks well of you. Somebody that you\'ve lent to, and who did well out of it, is best of all.', mins: 5 },
  { key: 'coffee', label: 'Send coffee out to them', hint: 'It\'s cold, and they\'ve been standing there since six.', tip: 'It doesn\'t change anybody\'s mind. It changes what they talk about.', mins: 5 },
  { key: 'case', label: 'Ring the man with the suitcases', hint: 'There\'d be enough in the first one. You know whose it is, and he\'d know that you know.', tip: 'A family can always find money by lunchtime. They\'d never ask for it back. They\'d only leave it with you, and more of it every month.', mins: 5 },
];
