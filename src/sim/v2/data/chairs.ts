// The words of the view from a man's chair: what he makes of the others, what they agree between them, and what goes across the city
// in an envelope. {x} is another outfit, {o} his own, {n} a man, {h} a neighbourhood, {s} an office, {c} his captain.
import type { ErrandKind, LineKey, PactKind, PolicyKind, RowKey } from '../types';

export const ROWS: Record<RowKey, { label: string; tip: string }> = {
  fears: { label: 'Fears', tip: 'Who could finish him. He goes by what he believes, and he may have been told wrong.' },
  rising: { label: 'Watches', tip: 'Who is getting too big, too fast. When two bosses watch the same man, they start having lunch.' },
  needs: { label: 'Needs', tip: 'What he can\'t do without just now. Whoever brings it to him will be listened to.' },
  calls: { label: 'Would come if he called', tip: 'Who would turn up for him in a war, or who he thinks would.' },
  gains: { label: 'Who gains if he moves', tip: 'The one who would be helping himself while everybody was busy.' },
  you: { label: 'Thinks of you', tip: 'What he says about you when you aren\'t there.' },
  next: { label: 'Wants next', tip: 'What he is working towards. He\'ll hold to it for years, unless something changes his mind.' },
};
export const LINES: Record<LineKey, { label: string; t: string[] }> = {
  hold: { label: 'Hold somebody back', t: ['To stop {x} before nobody can.', '{x}, cut down to a size that he can sleep next to.'] },
  court: { label: 'Make a friend', t: ['To be on the right side of {x}, for as long as there is one.', '{x} in his kitchen, eating, and in no hurry to leave.'] },
  bleed: { label: 'Let two others bleed', t: ['For {x} to go on being busy. He is selling to both of them.', 'Nothing. He would like {x} to go on as they are, for another year.'] },
  swallow: { label: 'Swallow somebody weaker', t: ['{x}, a street at a time. He thinks that they\'d hardly notice.', 'What {x} has. They aren\'t using it properly.'] },
  deny: { label: 'Keep an office from somebody', t: ['{s}, mostly so that {x} doesn\'t have it.', 'To see to it that {x} never gets {s}.'] },
  repay: { label: 'Settle an account', t: ['{x}, on their knees, in the rain, if it can be arranged.', 'To be able to look at {x} and feel nothing. It\'ll take some doing.'] },
  quiet: { label: 'Be forgotten', t: ['To be left alone. He has stopped wearing the good hat.', 'For the police to find somebody else interesting.'] },
  grow: { label: 'Get bigger', t: ['More of everything. He hasn\'t thought about it further than that.', 'Another few places, and then he\'ll stop. He has said that before.'] },
};
export const FEARS = ['{x}. They are bigger than he is, and they know where he has breakfast.', '{x}. He has counted their men twice, and it came out worse the second time.', '{x}. There\'s an old account between them, and he thinks that he\'s on the wrong side of it.'];
export const FEARS_NOBODY = ['Nobody. It\'s the thing that people who like him worry about.', 'Nobody he\'d name. He sleeps with the light on.'];
export const RISING = ['{x}. They\'ve grown by {pct} in a year, and they\'re being polite.', '{x}. He keeps a list of what they\'ve bought, and he has started on the back of the page.'];
export const RISING_NOBODY = ['Nobody has grown enough to mention. He mentions it anyway.'];
export const NEEDS = {
  ally: ['{x} beside him. He can\'t do it alone, and it cost him something to work that out.', 'Somebody to stand next to. {x} would do.'],
  money: ['Money. He has sold the second car, and says that he never liked it.', 'A loan, from somebody who wouldn\'t mention it at a wedding. {x} have it.'],
  seat: ['{s}. He\'d pay twice what it\'s worth, and everybody knows.', 'A friend in the chair of {s}.'],
  quiet: ['A few quiet months. There are policemen outside who have started to bring sandwiches.'],
  none: ['Nothing that he\'d admit to.', 'Sleep.'],
};
export const CALLS_NOBODY = ['Nobody. He thinks that one or two might send flowers.', 'He says half the city. It\'s his brother-in-law.'];
export const GAINS = ['{x}. They\'d wait until everybody was tired, and then they\'d come round with a cake.', '{x}. They have the most streets next to the trouble, and the least to do with it.'];
export const GAINS_NOBODY = ['He can\'t see that anybody does. That worries him as well.'];
export const YOU = {
  none: ['He doesn\'t know that you exist.', 'He thinks that you\'re somebody\'s cousin.'],
  small: ['He has heard the name. He got it slightly wrong.', 'Small, and quick. He has asked one person about you.'],
  useful: ['Useful, and cheap.', 'Somebody who does what he says he\'ll do. He keeps it to himself, so that you don\'t get dearer.'],
  liked: ['He likes you. He has told his wife so.', 'He\'d take a risk for you. It would have to be a small one.'],
  wary: ['Clever. He doesn\'t mean it kindly.', 'He\'d rather that you were in another city, and doing well there.'],
  hated: ['He has a chair picked out for you. It\'s at the bottom of the river.', 'He can\'t say your name. He says "that person".'],
  big: ['He counts your men at night, instead of sheep.', 'You\'re the reason that he has started being nice to other people.'],
  own: ['You\'re one of his. He thinks about you more than you\'d suppose, and less than you\'d like.'],
};
/** What his nature does to it. */
export const BENT: [string, string][] = [
  ['paranoid', 'He sees a plot where there\'s only a lunch.'], ['proud', 'He won\'t take help that he needs.'], ['coward', 'Everybody looks bigger to him than they are.'],
  ['hotblooded', 'He makes up his mind first, and does the thinking afterwards.'], ['patient', 'He has waited nine years for things before now.'], ['greedy', 'Offer him money, and he\'ll stop thinking about everything else.'],
  ['shy', 'He won\'t move until somebody else has.'], ['vindictive', 'He has never forgotten anything, and he keeps notes.'],
];
export const SOURCES = ['from his barber', 'from the waiter at his table', 'from a driver who has let him down', 'from his sister\'s husband', 'from a girl at the telephone exchange', 'from the man who does his accounts', 'from the priest\'s housekeeper', 'from what he had for lunch, and with whom'];
export const NOTHING = ['He was seen to eat, and to pay, and to go home.', 'You were told three things about him. Two were the same, and one was about somebody else.', 'His barber has a new rule about talking.', 'You learned what he takes for his stomach.'];

export const POLICY: Record<PolicyKind, { label: string; t: string[] }> = {
  chair: { label: 'The chair', t: ['He wants the big chair. He has started giving presents to other people\'s children.', 'The chair. He has sat in it once, when nobody was in, to see how it was.'] },
  own: { label: 'A family of his own', t: ['A family of his own. He has worked out the name, and who\'d come.', 'To be asked by nobody. He keeps his own books, in a different ink.'] },
  safe: { label: 'To die in bed', t: ['To die in his bed, at a great age, with everybody bored.', 'No trouble. He has a boat, and he\'d like to be on it.'] },
  son: { label: 'Something clean for a child', t: ['A clean life for his child. There\'s a school with a crest on it.', 'For his child to be a dentist. He\'ll do anything at all for it, and has.'] },
  dead: { label: 'One man dead', t: ['{n}, dead. He\'s not particular about the day.', '{n}. He knows what time {n} buys the paper.'] },
  street: { label: 'A street', t: ['{h}, all of it. He\'d go to war for it. He\'d go to somebody else\'s war for it.', '{h}. His father sold fruit there, and was moved on.'] },
};
export const BORDER_T = ['He and {n} have an arrangement about {h}. Neither of them collects on the other\'s side, and neither has told his boss.', 'There\'s a table in {h} where he eats with {n} on the first of the month. They go in by different doors.'];

export const PACTS: Record<PactKind, { label: string; tip: string; t: string; ask: string }> = {
  leave: { label: 'Leave each other alone', tip: 'Neither reaches for the other\'s places, and an old account is let lie. Until the day it ends.', t: '{a} and {b} leave each other alone', ask: 'to leave each other alone' },
  share: { label: 'Share', tip: 'One neighbourhood or one official, split between them. It pays both of them every month.', t: '{a} and {b} share {w}', ask: 'to share {w}' },
  stand: { label: 'Stand together', tip: 'Against one outfit, by name. If either of them goes to war with it, the other is supposed to come.', t: '{a} and {b} stand together against {x}', ask: 'to stand together against {x}' },
  lend: { label: 'A loan', tip: 'Money now, for more money later. A man who can\'t pay it back has broken his word, whatever his reasons.', t: '{b} has {sum} of {a}\'s money', ask: 'to borrow {sum}' },
};
export const BROKE = ['{a} had an understanding with {b}. They haven\'t now. {n} had given his word for both of them, and has gone to stay with a sister.', '{a} broke with {b} this week, a good while before the day. {n}, who had vouched for it, has been told by several people that it wasn\'t his fault.'];
export const LEAKED = ['It turns out that {a} and {b} have been friends for some time. They were seen coming out of the same dentist\'s.', 'Somebody\'s driver has told somebody\'s cook about {a} and {b}, and now everybody knows.'];
export const CAME = ['{x} came in beside {b}, the way they\'d said they would. {a} had counted on one war, and has got two.', '{a} thought that it was only {b}. On Tuesday there were cars outside from {x} as well.'];
export const DIDNT = ['{b} sent for {x}, who had given their word. {x} sent back a ham.', '{x} had said that they\'d stand with {b}. They\'ve looked into it, and it turns out that they meant something else.'];
export const SOLD_BOTH = '{x} is selling to both sides, and has asked each of them not to tell the other.';
export const HELPED_SELF = 'While {a} and {b} were busy, {x} walked into {v} and changed the locks.';
export const MADE_PEACE = '{x} got them both to a table. He sat between them, and he paid for the lunch, and he\'ll be paid for it for years.';
export const SLOW = ['{n} was asked for ten men, and sent four, and one of them was his nephew. He earns on those streets.', '{n} has had trouble with his cars. It\'s all of them.'];
export const WORST = '{n} has been given the worst corner of it to hold. He is very popular, and somebody had noticed.';

export const ERRANDS: Record<ErrandKind, { titles: string[]; ask: string[]; inside: string }> = {
  offer: { titles: ['Something to take across town', 'It isn\'t sealed very well', 'They don\'t telephone each other'], ask: ['{n} wants an envelope put into the hand of {m}. Into the hand. Not on to a desk, and not to a son.', 'It\'s one sheet of paper, folded twice. {n} would like {m} to have it, and would like nobody to see you go in.'], inside: 'It\'s an offer, {p}.' },
  warn: { titles: ['A word for somebody', 'He ought to be told'], ask: ['{n} has something to tell {m}, and doesn\'t want to be the one who said it. It\'s in the envelope.', '{n} was going to go himself, and has thought about it. {m} is to have this before the week is out.'], inside: 'It\'s a warning. It says that {c} has a quiet arrangement with somebody across the border in {h}, and gives the days when they meet.' },
  last: { titles: ['The last word', 'He has written it three times'], ask: ['{n} has written to {m}. It was three pages, and it\'s one line now. He watched you put it in your coat.', 'It\'s from {n}, for {m}. "He\'ll know," he said. He didn\'t offer you a drink.'], inside: 'It says that there\'ll be war between them, unless {m} comes himself to say that he\'s sorry. It gives a day.' },
  call: { titles: ['He is calling it in', 'A favour, in writing'], ask: ['{n} is in trouble, and has written to {m}, who once said that he\'d come. You\'re to wait for an answer.', '{n} gave you this for {m}, and held on to the other end of it for a moment.'], inside: 'He\'s asking {m} to come in with him against {x}. He says please, and he has crossed it out, and written it again.' },
};
export const LOSE = ['{n} was waiting by your door. He works for the man who gave you the envelope. He earns well on that border, and he doesn\'t want what\'s in it to happen. "Things get lost," he said. "I lost a hat last week." He\'d pay you {sum} for the inconvenience.'];
export const DELIVERED = ['{m} read it standing up, and then sat down and read it again.', '{m} put on his glasses, and read it, and burned it, and asked if it was still raining.', '{m} read it twice. "Who else has seen this?" You said nobody.'];
export const YES = ['Then he nodded. You weren\'t asked to take anything back except the nod.', 'He wrote one word on the bottom, and it was yes.'];
export const NO = ['"No," he said. "Tell him that I laughed." He hadn\'t.', 'He gave it back to you. "Tell him that you couldn\'t find me."'];
export const READ_WELL = ['Steam, and a knife that you keep for butter. It went back as if nobody had breathed on it.', 'It had been stuck by a man in a hurry. It hardly minded.'];
export const READ_BADLY = ['It tore. You\'ve stuck it down again, and it looks like something that has been stuck down again.', 'You got gravy on it.'];

/** What he can be told, and what it does to him. */
export const TALES = {
  strong: { label: 'They\'re stronger than they look', hint: 'He\'ll count them again tonight.', ok: ['He asked you how many. You thought about it, and said a number, and he wrote it on his cuff.'] },
  weak: { label: 'They\'re finished, and hiding it', hint: 'An empty box, and men who haven\'t been paid.', ok: ['He said that he was sorry to hear it. He was putting on his coat.'] },
  lunch: { label: 'They\'ve been seen with somebody', hint: 'With whoever he likes least, at a table for two.', ok: ['"Having what?" he said. You said that it was the veal. He didn\'t say anything for some time.'] },
} as const;
export const TALE_BAD = ['He listened to all of it, and thanked you, and had somebody walk behind you to the corner.', 'He knew already, and what he knew was different.'];
