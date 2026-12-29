// How a man is behind the bars. What he says tells you what he's afraid of, and what he's afraid of tells you what to say to him.
import { age, loyalty } from '../../../world';
import { has, isAlive, me, P, skill } from '../../kit';
import { Table, type NatureB, type WordB } from '../kit';

export const WORDS_B = new Table<WordB>([
  { key: 'home', label: 'Somebody is with your family', hint: 'And will be there in the morning, and has brought a cake.', right: ['{He} put {his} forehead against the bars, and left it there. "Tell them I ate something," {he} said.', '"Who is it?" {he} asked. You told {him}. {He} nodded, and sat down for the first time that night.'], wrong: ['"Why?" {he} said. "What have you told them?" You\'ve given {him} something new to think about.'] },
  { key: 'date', label: 'You\'ll be home on Friday', hint: 'A day of the week is something to hold on to.', right: ['"Friday," {he} said. {He} counted it on {his} fingers, and it came to three. {He} can do three.', '{He} asked if it was a promise. You said that it was. {He} has scratched a line on the wall already.'], wrong: ['"I\'ve heard Friday before," {he} said. It was a mistake to say a day.'] },
  { key: 'proud', label: 'I told them not to waste their time on you', hint: 'They asked who\'d talk. You said that it wouldn\'t be this one.', right: ['{He} stood up straighter, and did up {his} collar. When the detective came back, {he} didn\'t turn {his} head.', '"You said that?" {he} said. {He}\'ll tell people that you said it for the rest of {his} life.'], wrong: ['{He} laughed, and it wasn\'t a good laugh. Now {he} knows that they\'re asking everybody.'] },
  { key: 'stare', label: 'Say nothing. Only look', hint: 'Until one of you looks at the floor.', right: ['It took a minute. {He} looked at the floor, and then took the cigarette out of {his} mouth and trod on it. It wasn\'t {his} brand.', '"I never told him anything," {he} said. You hadn\'t asked. {He} didn\'t say it again.'], wrong: ['"What?" {he} said. "What did I do?" You\'d come all this way, and you\'ve frightened {him}.'] },
]);
const kids = (w: Parameters<NatureB['weight']>[0], p: Parameters<NatureB['weight']>[1]) => p.children.some((k) => { const q = P(w, k); return isAlive(q) && age(w, q) < 15; });
export const NATURES_B = new Table<NatureB>([
  {
    key: 'family', name: 'Thinking about home', hold: 34, needs: 'home', weight: (w, p) => 1 + (kids(w, p) ? 4 : 0) + (isAlive(P(w, p.mother)) ? 1.5 : 0) + (has(p, 'familyman') ? 3 : 0),
    says: ['"What time is it? She doesn\'t put the chain on until I\'m in."', '"There\'s a pot on the stove. I only went out for an hour."', '"Who\'s going to tell my mother? Don\'t let it be a policeman."'],
    held: ['{He} asked for a pencil, and wrote a letter home. {He} didn\'t write anything else.', 'They asked {him} about you, and {he} told them about {his} mother\'s knees, for an hour.'], talked: ['They let {him} use the telephone to say goodnight. It was a kind thing to do, and it cost you.', 'The detective had a picture of his own children in his wallet. He took it out at about four.'],
  },
  {
    key: 'cell', name: 'Doesn\'t like the door', hold: 26, needs: 'date', weight: (w, p) => (has(p, 'didtime') ? 0.2 : 2) + (has(p, 'coward') ? 4 : 0) + (has(p, 'paranoid') ? 3 : 0) + Math.max(0, 10 - skill(p, 'nerve')) * 0.3,
    says: ['"There isn\'t a window. Did you see that there isn\'t a window?"', '"How long is it, usually? Somebody said ninety days. Is it ninety days?"', '"They take your belt. Nobody ever told me that they take your belt."'],
    held: ['{He} was sick twice, and said nothing in between.', '{He} counted the bricks. There are four hundred and twelve, and that\'s all that anybody got out of {him}.'], talked: ['They left {him} by {himself} for three hours with the light on. When they came back, {he} thanked them for coming.', '{He} asked them if {he} could wait somewhere with a window. They have a room with a window.'],
  },
  {
    key: 'proud', name: 'Insulted', hold: 42, needs: 'proud', weight: (_w, p) => 1 + (has(p, 'proud') ? 5 : 0) + (p.rank === 'capo' ? 3 : 0) + (has(p, 'hotblooded') ? 2 : 0),
    says: ['"They\'ve put me in with a man who steals bicycles."', '"He called me son. He\'s younger than my shoes, and he called me son."', '"Nobody has even asked me anything. They asked the waiter."'],
    held: ['{He} told them that {he}\'d speak to somebody of {his} own rank, and nobody could think who that was.', '{He} corrected their spelling, and otherwise didn\'t help.'], talked: ['They told {him} that they\'d heard {he} was only a driver. {He} put them right. {He} put them right about everything.', 'Somebody said that it couldn\'t have been {his} idea. It was a clever thing to say.'],
  },
  {
    key: 'dealing', name: 'Has a cigarette that isn\'t his', hold: 22, needs: 'stare', weight: (w, p) => 0.5 + (has(p, 'twofaced') ? 6 : 0) + (has(p, 'greedy') ? 2 : 0) + (has(p, 'ambitious') ? 1.5 : 0) + Math.max(0, 10 - loyalty(w, p.id, me(w).id)) * 0.12,
    says: ['"There\'s one of them who isn\'t so bad. He gave me a light."', '"I\'m only saying what they said. They said that it doesn\'t have to be both of us."', '"You didn\'t need to come down. I\'m all right. We\'ve been having a chat."'],
    held: ['{He} smoked all of their cigarettes, and gave them an address in Ohio.', '{He} talked all night, and in the morning they read it back, and there was nothing in it.'], talked: ['{He} asked what it would be worth. They told {him}. {He} thought that it was fair.', '{He} was the first to be given breakfast.'],
  },
  {
    key: 'steady', name: 'Reading the newspaper', hold: 88, weight: (_w, p) => 0.7 + (has(p, 'didtime') ? 3 : 0) + (has(p, 'standup') ? 3 : 0) + (has(p, 'oldschool') ? 3 : 0) + Math.max(0, skill(p, 'discretion') - 9) * 0.5,
    says: ['"Go home. You look terrible."', '"Bring me the racing page, if you\'re coming back. This one\'s got a hole in it."', '"I\'ve slept in worse. I\'ve paid rent on worse."'],
    held: ['{He} was asleep before they\'d finished the first question.', 'They got {his} name, and they had to look at the sheet for that.'], talked: ['Nobody knows what they said to {him}. {He} doesn\'t know {himself}.'],
  },
]);
