// The words that v2 adds, explained. They join the base game's glossary, so <T k="cred"> works on any page.
import { createElement as h, type ReactNode } from 'react';
import { GLOSSARY } from '../components';

const w = (title: string, ...body: string[]): { title: string; body: ReactNode } => ({ title, body: body.map((t, i) => h('p', { key: i, style: { margin: i ? '6px 0 0' : 0 } }, t)) });
export const WORDS = {
  tier: w('Size', 'Four sizes: corner boys, a street gang, a street outfit, and a big outfit. An outfit goes up when the street takes it for the next size: enough people, enough places, enough street cred, and long enough for people to get used to it. It can go down again the same way.'),
  cred: w('Street cred', 'How many people know the name (presence), and whether they believe what it says (word). Being seen to do things raises the first. Doing what you said you would raises the second.', 'It opens doors and draws eyes. A gang nobody has heard of gets left alone by the police and by the families.'),
  lean: w('Office or Street', 'Where the weight sits. The Street is the underboss and the capos: men, corners and muscle. The Office is the consigliere and the people upstairs: money, friends and quiet work.', 'It moves with what the outfit does and who is good at his job. When one side is weak the family has to lean on the other.'),
  upstairs: w('Upstairs', 'People who work for the consigliere and not for a capo. It is safer than the street and slower to rise in. Men go up after a scare, or because they are better with a pencil than with a pistol. A few come down again, and one who comes down and proves himself is called a stand-up guy.'),
  pencil: w('The Pencil', 'He runs the Upstairs from day to day and counts what the crews send in. The made men elect him, because he keeps the consigliere honest. The boss or the consigliere can name one instead, and the men remember it.'),
  desk: w('A desk', 'One person upstairs with people of his own: the courts, the money, the ears, the unions. Each does something every day, has one quiet weapon, and one big play that takes months.'),
  bagman: w('Bag Men', 'The consigliere\'s own few. They carry the envelopes, and do one piece of quiet work at a time.'),
  button: w('Button Men', 'The underboss\'s own few. One job, then home.'),
  bookf: w('The book of favours', 'What people in offices owe the consigliere. A desk spends from it.'),
  leash: w('How close they are', 'How likely they are to stay. Money, presents, protection and respect bring them closer. A heavy cut, a slow answer and a better offer do the opposite.'),
  patron: w('Who you answer to', 'You pay a share, and you can use their name. You go to see one man there, and what he thinks of you matters more than what the family does.'),
  blank: w('A word you don\'t know yet', 'Somebody said it in English, and to you it was a noise. The words fill in as the months go by. To learn faster, sit with your cousin and a newspaper: it is on The Corner page.'),
  colours: w('Whose colour it is', 'An outfit wears the colour of the big outfit it pays, whether it pays straight or through somebody in between.', 'Grey is a gang on its own, or one that pays somebody no bigger than a middling outfit. Under each name it says who that is.'),
  policy: w('Paying two families', 'Every outfit has its own rule. Only us: a gang that pays somebody else has betrayed you. Tell us first: it may, if it asks. We don\'t mind: anybody can pay anybody.'),
  mywar: w('A war of your own', 'You against one other captain, with your own crew, your own gangs and your own money. It is not the family\'s business until somebody makes it so.'),
  patience: w('The bosses\' patience', 'Every loud week uses some of it. When it runs out you are both sent for.'),
  killing: w('Killing a made man', 'Without permission it is the worst thing there is. The two bosses meet within days. Somebody is handed over, or paid for, or lied about, or it is a war.'),
  proxy: w('Somebody else\'s war', 'Two gangs are fighting, and there is a captain behind each of them. You can send money, guns or men. Each makes it easier to see your hand.'),
  exposed: w('In the open', 'Something has brought him out: a christening, a girl, a tooth. It won\'t last.'),
  weeks: w('The money clock', 'Wages, bail, widows and sandwiches. When it runs out, so do the men. A good consigliere can tell you how long you have, and guess at how long they have.'),
  aim: w('What it is for', 'A street, a man or a debt. Once you have it you can stop, and nobody will think less of you.'),
  carrier: w('Who carries the envelopes', 'The captains and clerks still have to be paid in a war. Somebody has to walk there with it, and the other side knows that too.'),
  guards: w('Who stands at the door', 'A captain can put his men on somebody at the top. They make it harder to reach him. They also see who comes and goes, and they work for whoever sent them.'),
  stake: w('What he wants out of it', 'Some people do well out of a war, and some would like it to be over. They all say that they only want what is best for the family.'),
  noisej: w('Noise from jobs', 'Detectives listen for this: things that go missing, people who were seen, shots. A careful crew can live for years without making any.'),
  noiser: w('Noise from rackets', 'The street and the other outfits hear this first, and the police later. It comes with holding a place and collecting on it. It grows slowly.'),
  umbrella: w('An umbrella', 'Somebody with friends in office keeps the rain off you: a warning, a lawyer, a word with a captain. You pay by the month. It costs less if you ask before you need it.'),
  quietjob: w('A quiet job', 'One big thing, done so that nobody ever knows. The night, the sale and the silence are each a test. What your people are like decides how they go. A difficult man is a risk, and never a certainty: there\'s a sign, then a slip, then a leak, and you can step in each time.'),
  bench: w('The man on the bench', 'A policeman who knows you by a number. You give him names. He gives you a blind eye.'),
  table: w('A table', 'Every people in the city has its own table, for things that are bigger than any one outfit.', 'Street outfits and big outfits have a voice at it. A street gang is asked in when its street cred is 45. Corner boys aren\'t asked. The bigger and better known you are, the more your voice weighs.', 'To call one yourself as a street gang you also need somebody with a chair to speak for you.'),
  piles: w('Three piles', 'What is yours goes to whoever comes after you. What you are owed goes only if you told them about it. The chair and the crew were lent to you, and everybody decides again.'),
  heeds: w('Does he listen', 'Whether your word holds when you aren\'t in the room. It comes from respect, or from fear. Someone with both hardly needs to raise his voice.'),
  nerve: w('Nerve', 'How steady all of you are. A good night raises it and a bad one takes it down.'),
  probation: w('Probation', 'New men brought in with a gang wait before they have a vote. The boss decides how long. The underboss would say one year, the consigliere three.'),
  temperature: w('The city\'s temper', 'The city fills up with crews, something sets it off, there is a bloodletting, and then it goes quiet. After that it fills up again.'),
  runsit: w('Ask, tell, or handle', 'Ask me: he comes to you first. Tell me after: he decides, and you read about it on one page a month. Handle it: he decides, and it goes in the Chronicle.'),
} as const;
export type WordKey = keyof typeof WORDS;
Object.assign(GLOSSARY, WORDS);
