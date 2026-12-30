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

export const PACTS: Record<PactKind, { label: string; tip: string; t: string; ask: string; /** After "he would like", when it's you who is asked. */ like: string }> = {
  leave: { label: 'Leave each other alone', tip: 'Neither reaches for the other\'s places, and an old account is let lie. Until the day it ends.', t: '{a} and {b} leave each other alone', ask: 'to leave each other alone', like: 'the two of you to leave each other alone' },
  share: { label: 'Share', tip: 'One neighbourhood or one official, split between them. It pays both of them every month.', t: '{a} and {b} share {w}', ask: 'to share {w}', like: 'to share {w} with you' },
  stand: { label: 'Stand together', tip: 'Against one outfit, by name. If either of them goes to war with it, the other is supposed to come.', t: '{a} and {b} stand together against {x}', ask: 'to stand together against {x}', like: 'the two of you to stand together against {x}' },
  lend: { label: 'A loan', tip: 'Money now, for more money later. A man who can\'t pay it back has broken his word, whatever his reasons.', t: '{b} has {sum} of {a}\'s money', ask: 'to borrow {sum}', like: 'to borrow {sum}' },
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

/** An envelope. In what is asked and in what is inside, every "he" is {n}, who sends it, and {m} is who it's for. */
export const ERRANDS: Record<ErrandKind, { titles: string[]; ask: string[]; inside: string[] }> = {
  offer: { titles: ['Something to take across town', 'It isn\'t sealed very well', 'They don\'t telephone each other', 'By hand, and not by the post', 'There\'s no stamp on it', 'One sheet, folded twice'], ask: [
    '{n} wants an envelope put into the hand of {m}. Into the hand. Not on to a desk, and not to a son.', 'It\'s one sheet of paper, folded twice. {n} would like {m} to have it, and would like nobody to see you go in.',
    'It\'s for {m}. "Not to whoever opens the door," {n} said. "Whoever opens the door has a cousin."', '{n} sat down next to you on a bench, fed the pigeons, and left you the bag. There\'s an envelope in the bottom of it, for {m}.',
    '{n} asked you if you could read. When you said yes, he licked the flap a second time. It\'s for {m}.', '{n} doesn\'t trust the post with it, or the telephone. He isn\'t sure about you either, and said so, but you have legs. It\'s for {m}.',
    'There was a good deal of coughing before {n} came to it. He has had an idea that might suit {m}, and he\'d like to be in another street when it\'s read.',
  ], inside: ['It\'s an offer, {p}.', 'It gets through the weather and the children, and comes to an offer, {p}.', 'Most of it is compliments. The last line is an offer, {p}.'] },
  warn: { titles: ['A word for somebody', 'Somebody ought to be told', 'There\'s no name on it', 'From nobody in particular', 'It won\'t be welcome'], ask: [
    '{n} has something to tell {m}, and doesn\'t want to be the one who said it. It\'s in the envelope.', '{n} was going to go himself, and has thought about it. {m} is to have this instead, and is to wonder where it came from.',
    'It\'s for {m}, and there\'s nothing on the front to say so. If anybody asks who sent you, {n} says, you found it.', '{n} heard something at a barber\'s that {m} ought to know. He isn\'t doing it out of kindness, and he told you so twice.',
    'It\'s for {m}, and it isn\'t good news. {n} says that he\'d want to be told himself, if it were one of his.', '{n} has had this in a drawer for a week, and has slept badly. Once {m} has it, {m} can sleep badly.',
  ], inside: ['It\'s a warning. It says that {c} has a quiet arrangement with somebody across the border in {h}, and gives the days when they meet.', 'There are two names in it, and one of them is {c}. They eat together in {h}, it says, and they\'ve stopped collecting on each other\'s side.', '"I\'d look at what {c} does in {h}," it says, "and at who does it with {c}." There\'s a list of dates.'] },
  last: { titles: ['The last word', 'It has been written three times', 'You aren\'t to wait for an answer', 'Nobody said good evening', 'It has a day in it', 'Straight there, and straight home'], ask: [
    '{n} has written to {m}. It was three pages, and it\'s one line now. He watched you put it in your coat.', 'It\'s from {n}, for {m}. "You needn\'t say anything," he said. He didn\'t offer you a drink.',
    '{n} asked you what day it was, and wrote it at the top, so that there\'d be no argument later. It\'s for {m}.', 'Nobody in the room would look at it. {n} held it out to you by the corner. It goes to {m}, and you don\'t stay.',
    '"Put that in front of {m}, and go home by another street," {n} said, and gave you a pair of gloves to do it in.', 'It\'s for {m}, and it\'s been sealed with candle wax, by somebody who isn\'t used to it. {n} has some on his cuff.',
    'Everybody had been sent out but the dog. {n} read it over to the dog, with his lips moving, and then gave it to you. It\'s for {m}.',
  ], inside: ['It says that there\'ll be war between them unless {m} comes in person to say sorry. It gives a day.', 'Come and apologise, it says, and come alone. Otherwise it\'s war. There\'s a day in it, and he has underlined the day.', 'It\'s one line. {m} can be on the doorstep before the day, and be sorry, or can stay at home, and have a war.'] },
  call: { titles: ['Somebody is calling it in', 'A favour, in writing', 'To somebody who might come', 'You\'re to wait for an answer', 'There are mattresses in the hall'], ask: [
    '{n} is in trouble, and has written to {m} to say so. You\'re to wait for an answer.', '{n} gave you this for {m}, and held on to the other end of it for a moment.',
    '{n} is thinner than he was. He\'d like {m} to have this, and if you\'re asked, he looks very well.', 'There was somebody asleep on the stairs with boots on, and a cot across the front door. {n} moved it himself to let you out. The letter is for {m}.',
    '{n} has a war on his hands, and has remembered how fond he is of {m}. It\'s all in the envelope.', '"Say that I\'d do the same for {m}," {n} said. Then he thought about that, and told you to say nothing, and just to hand it over.',
  ], inside: ['He\'s asking {m} to come in with him against {x}. He says please, and he has crossed it out, and written it again.', 'He wants {m} beside him against {x}, this month and not next. He says how many men he has, and the number has been changed.', 'It says that {x} won\'t stop when they\'ve finished with him, and that {m}\'s is the next house along. Would {m} come in now, while there are two of them?'] },
};
/** Why it's him who is asked: he has done it before, he is known in the street, or nobody knows him. */
export const WHY_YOU = {
  before: ['You\'ve done this before, and nobody has heard about it. That\'s why it\'s you.', 'Your name came up, and nobody at the table could say anything about you. It was taken as a reference.', 'You were asked for by name, and they had the name right, but for one letter.', 'It\'s believed that you don\'t look at what\'s in them.', 'It was going to be somebody\'s nephew. The nephew talks.'],
  known: ['It\'s you because people will think that you\'re there about something else.', 'You could walk in anywhere in this city, and they\'d only suppose that you were owed money.', 'You\'re known well enough to be let in, and not so well that anybody gets up.', 'If you\'re stopped, you\'ve four other reasons to be on that street.'],
  nobody: ['It\'s you because nobody looks at you.', 'You were the only one in the place whose name nobody could remember. That decided it.', 'It\'s you because the last one was seen.', 'You look like somebody with a parcel for next door. It was meant kindly.', 'There\'s nothing about you that a policeman would write down.'],
};
/** What became of the last one that he carried for {n}, and what {n} makes of it. */
export const LAST_TIME = {
  got: ['The last one got there, and {n} never heard another word about it. That\'s why it\'s you.', 'You carried one for {n} before, and he has stopped having you followed.', 'The last one got there, and it got there dry. {n} is somebody who notices that.'],
  late: ['The last one never arrived. {n} has written the day on the outside of this one, and gone over it twice.', '{n} hasn\'t forgotten the last one. He had you turn out your pockets, to see that they had bottoms.', 'The last one is still out there somewhere. {n} asked you to go by a different street, as if it had been the street.'],
  torn: ['The last one got there with a thumbprint on the flap. {n} has used two envelopes this time, one inside the other.', '{n} has counted the words in this one. He told you the number, and it wasn\'t by way of conversation.', '{n} has used a good deal of glue on this one, and he watched to see if you\'d say anything about it.'],
  no: ['You said no the last time. {n} is asking again, and he doesn\'t as a rule.', 'The last time, you\'d rather not. {n} hopes that you\'re feeling better.', '{n} tried somebody else after you said no. The envelope came back in the post, with something to pay on it.'],
};
/** He takes it. The first line is for the first time, and says where to find it. */
export const IN_YOUR_COAT = ['It\'s in your coat. It\'s on the page called The Chairs as well, with everything that you could do about it.', 'It went into the inside pocket. You\'ve patted it four times since.', 'It\'s in the lining of your coat, where your keys used to go through.', 'It\'s behind the clock at home, until you\'ve made up your mind.', 'He watched you as far as the corner. It was in your left pocket, and you kept your hand on the right one.', 'It\'s in a book about birds, where nobody will ever look.', 'He asked if you wanted it wrapped. It was a joke. He makes one a year.', 'It\'s in with a laundry ticket, two buttons and a comb.', 'You put it in your shoe. By the corner you\'d put it in the other shoe.'];
export const NOT_YOU = ['He nodded. He has a nephew with a bicycle.', 'He put it back in his own pocket, and asked if you had eaten.', 'He held it out to one side, without looking, and somebody took it.', 'You said that you had a bad foot. He looked at both of them.', 'He said that it was all right, and crossed something out.', 'The boy who came for it instead was about eleven, and he\'d been told to run.'];
/** One of the sender\'s own captains would sooner that it got lost. {n} is him. */
export const LOSE = [
  '{n} was waiting by your door. He works for whoever gave you the envelope, and he earns well on that border, and he doesn\'t want what\'s in it to happen. "Things get lost," he said. "I lost a hat last week." He\'d pay you {sum} for the inconvenience.',
  '{n} fell in beside you, and said nothing for two streets. If that letter gets there, he\'ll have a war where he now has a living, and it was his own boss who wrote it. He asked you what you did with old newspapers. Then he said {sum}.',
  '{n} asked if you could swim, because an envelope can\'t. He\'s a captain of the outfit that it came from, and he makes his money on the wrong side of that quarrel. If it went off the pier, he\'d give you {sum}.',
  'There was a coffee waiting for you, paid for, and {n} was sitting behind it. He\'d heard what was in your coat before you\'d buttoned it. It came from his own boss, and it would cost him his best streets. He has {sum} for somebody forgetful.',
  '{n} took your coat for you, which captains don\'t, and weighed it in his hand. "You\'d never miss it," he said. If it arrives, his boss has a quarrel, and he has no rent coming in from half of his streets. He\'d put {sum} in the pocket where it used to be.',
];
export const LOSE_SAID = {
  maybe: ['{n} put on his hat. "It\'s windy," he said.', '{n} said that he\'d never doubted it, and asked where you usually lose things.', 'He told you that you had the look of somebody with a hole in a pocket. Then he paid for your lunch.'],
  no: ['He said that it had only been an idea.', 'He said that he understood. Then he asked how your surname was spelled.', 'He said "Well," and nothing after it. He was still standing there when you looked back.'],
  tell: ['{m} thanked you, and didn\'t look surprised. {n} knows who said it.', '{m} wrote the name down and underlined it. By supper {n} had heard whose word it was.', '{m} had you say it again in front of somebody else. That turned out to be somebody who tells {n} everything.'],
};
/** At the other end. Here every "he" is {m}, who reads it, and the one who wrote it is {HE}, {HIM} and {HIS}. */
export const DELIVERED = ['{m} read it standing up, and then sat down and read it again.', '{m} put on his glasses, and read it, and burned it, and asked if it was still raining.', '{m} read it twice. "Who else has seen this?" You said nobody.', '{m} was in the middle of lunch, and read it with the fork still in his other hand.', '{m} had it read aloud by somebody with a good voice, and stopped it halfway, and read the rest alone.', '{m} held it up to the light, and smelled it, and only then opened it.', 'You waited in the hall for twenty minutes, with the coats. {m} came out folding it very small.', '{m} moves his lips when he reads. You looked at the ceiling.'];
export const NOTICED = ['He looked at the flap, and then at you.', 'He ran his thumb along the edge, where it had been opened, and said nothing about it.', 'He held the envelope away from him, and wanted to know who had ironed it.'];
export const YES = ['Then he nodded. You weren\'t asked to take anything back except the nod.', 'He wrote one word on the bottom, and it was yes.', 'It\'s yes. He shook your hand on it, and you\'re to pass the handshake on.', 'He wants it known that he didn\'t have to think before he said yes. He\'d thought for an hour.', 'He had a second glass brought. That was the answer, and it was a good one.', '"I\'d expected worse," he said, and he signed it on the back of a chair.'];
export const NO = ['"No," he said. "Say that I laughed." He hadn\'t.', 'He gave it back to you. "Tell {HIM} that you couldn\'t find me."', 'He asked you to say that he was flattered, and to say it without smiling.', 'It\'s no. He tore off the bottom half, which was blank, and kept it for the shopping.', 'He drew the answer on the back. It was a pig.', '"Did {HE} have help with this?" That was all the answer that there was.'];
/** It had been made kinder on the way, or a good deal ruder. */
export const YES_SWEET = ['He\'ll find out one day that it was never offered quite like that.', '"This isn\'t like {HIM}," he said. He was pleased about it, and you let him be.', 'He read one line out twice. It was one of yours.'];
export const NO_SOUR = ['He went red, from the collar up. "{HE} says that to me?" It wasn\'t what had been written. It was what he read.', 'He asked you how one of the words was meant. You said that you only carried it. You had been careful with that word.', 'He read it to the whole room. Nobody would look at anybody, and somebody put a hand on his arm.'];
export const WARNED = ['He sent for {c}. You passed {HIM} on the stairs.', 'He said a name out loud, and it was {c}. In the next room somebody put down a cup.', 'He had a chair moved to the far end of the table while you were still standing there. It was {c}\'s chair.'];
export const WAVED = ['He said that it was very kind of them, and that it was nonsense.', 'He gets one of those a week, he said, and he put it with the others.', 'He laughed, and wanted to know who\'d been drinking.'];
export const SORRY = ['He put on his coat. He was going to say that he was sorry, and was practising it.', 'He read out the date, and had the car brought round. "Do I look sorry?" You said that it was coming.', 'For a while he said nothing. Then he sent for his good shoes. He\'s going to go, and he\'s going alone.', 'He asked you what they drink over there, and sent out for two of it. He\'ll be on the doorstep before the day.'];
export const LAUGHED = ['He laughed until he had to sit down.', 'He wrote the word "when" on the bottom, and gave it back to you.', '"That isn\'t how my name is spelled," he said, and he ordered the fish.', 'He had it pinned up by the telephone, for the others to read.'];
export const PAID = ['You were paid {sum}, and nobody said for what.', 'There was {sum} for you, in an envelope of its own. It was a better envelope.', 'Somebody had put {sum} in your coat while it was hanging in the hall.', 'You got {sum}, from a man who said every number out loud.', 'The {sum} came the next morning, by a boy with a cold.'];
export const PAID_LESS = ['You were paid {sum} of it.', 'You got {sum}. It had been more before somebody looked at the flap.', 'It came to {sum}, and you didn\'t ask about the rest.'];
/** {n} would have paid him to lose it. */
export const HEARD = ['{n} has heard that it got there.', 'By supper {n} knew that you hadn\'t lost it.'];
/** It never got there. {n} sent it and {m} was to have it; "he" is {n}, but {m} in the ones that were a warning. */
export const LATE_TITLES = ['It\'s still in your coat', 'The day went by', 'It was in the lining the whole time', 'It never got there'];
export const LATE = {
  waited: ['{n} waited for an answer, and thinks that {m} didn\'t trouble to send one.', '{n} had somebody sit by the telephone for three days, and has decided that it\'s a no. {m} doesn\'t know that there was a question.', '{m} was never asked. {n} thinks that {m} was, and couldn\'t be bothered.', 'There were two glasses out in {n}\'s front room for three evenings running. He means to ask {m} about that, one day.'],
  day: ['{n} had asked for an answer by a day, and it went by. He has drawn his own conclusion.', '{n} gave {m} a day, and sat up for it with the lamp on. Nobody had told {m} about the day.', 'As far as {n} can tell, {m} has read it, and has nothing to say. He has taken that for the answer.', 'The day has gone by. {m} spent it at the races, and {n} has been told so.'],
  untold: ['{m} never heard what he should have heard.', 'There\'s something in it that would have spoiled {m}\'s week, and {m} is having a very good week.', 'It was for {m}\'s own good, and {m} will have to do without it.'],
  paid: ['{n} paid you {sum}, and there\'s exactly one person who could ruin him. It\'s you.', '{n} counted {sum} into your hand, and didn\'t look at you. You know something about him now.', 'There was {sum} from {n}, and a nod. He\'ll be crossing the street to be nice to you for years.'],
  believed: ['You told {n} about the tram, and he believed it.', 'You said that you\'d been followed, and had walked about until midnight. {n} said that you\'d done the right thing.', 'You told {n} that it was a tooth, and held your face, and he gave you the name of his dentist.', 'You said that nobody had come to the door. {n} believed you, and thinks less of the other house.', '{n} was told that your coat had been stolen, and then brought back. He thought about who does that, and he let it go.'],
  not: ['{n} looked at you for a long time when you told him about the tram.', 'You told {n} about the tooth. He asked which one.', 'You said that you\'d been in bed, ill. {n} knew what you\'d had for supper, and where.', 'You explained it to {n} twice. He asked for it a third time, and had it written down.', '{n} listened to all of it, and thanked you, and didn\'t use your name.'],
};
export const NOBODY_THERE = { titles: ['Nobody to give it to', 'A letter for nobody'], t: ['{n} is dead, and you\'ve still got the envelope. You burned it in the sink.', 'There\'s a letter in your coat, and {n} is dead. You put it in the stove, and stood there until it was done.', '{n} died with it still on the way. You tore it in four, and used four different bins.'] };
export const READ_WELL = ['Steam, and a knife that you keep for butter. It went back as if nobody had breathed on it.', 'It had been stuck by somebody in a hurry. It hardly minded.', 'You rolled the flap back on a pencil, a thing that you were once shown by a man from the post office.', 'You held it against the window, with a lamp behind it, and never had to open it at all.', 'It was only tucked in. Whoever does that is either trusting you or trying you.'];
export const READ_BADLY = ['It tore. You\'ve stuck it down again, and it looks like something that has been stuck down again.', 'You got gravy on it.', 'The steam took the name off the front. You\'ve written it on again, in your own hand.', 'It has dried in the shape of a leaf.', 'It shut again perfectly. Then you saw that the letter was still on the table, and you had to do it all twice.'];
/** Written again. "He" is the one who sent it when it's made kinder, and the one who will read it when it isn't. */
export const REWRITTEN = {
  sweet: ['You found a "gladly" for him, and an "always". It reads like somebody who has been ill, and got better.', 'You changed an "unless" to a "when", and put in his regards to the family. It\'s the kindest thing that he has ever written.', 'You only added a line at the end, about old times. It took you an hour to think of any.'],
  sour: ['You put in one word, about his mother. You were rather proud of the g.', 'You added five words at the bottom: "as even your father understood". They took longer than the rest of the page.', 'You underlined a price, and put a question mark after his name. It reads like somebody talking to a waiter.'],
  spoiled: ['It looked like a letter from a child. You put the old one back, with thumbprints on it.', 'The ink wasn\'t the same black. The old one has gone back in, and it has been out twice now.', 'By the second line it was your own handwriting. You\'ve put the old one back, with a crease that it didn\'t have.'],
};
/** What was in it, sold to {m}. And when somebody saw: {n} is who sent it. */
export const SOLD = ['{m} listened with his eyes shut, and then counted out {sum}. "You were never here," he said.', '"And you just happened to read it," {m} said. He paid you {sum}, and moved his own letters off the desk.', '{m} had you say it again, slowly, with the door shut. It was {sum}, and he paid it so fast that you should have asked for more.', '{m} wrote none of it down. You got {sum} in small notes, and were shown out through the yard.'];
export const TRACED = ['Somebody had seen you go in, though, and {n} has been told.', 'There was a boy across the street the whole time, with a ball. He works for {n}.'];
/** An understanding that was kept to the end. {l} is what it was. */
export const RAN_OUT = { titles: ['It ran its time', 'The years are up', 'Kept to the last day'], t: ['{l}, and that\'s over now. Everybody kept to it. If you want it again, somebody will have to ask.', '{l}. That was the understanding, and the years are up. It\'s the first thing that either of you has ever finished on time.', 'The day has come round, and nobody broke anything. {l}, or did until this morning. It\'ll have to be asked for again, by one of you.'] };
/** Two who stand together against the player. {l} is what they agreed. */
export const FOUND_OUT = { titles: ['They have been having lunch', 'It turns out that they know each other', 'There are two of them'], t: ['{l}. That\'s you. They\'ve been careful about it, and they were both very friendly at the last funeral. {how}', '{l}, and you were the last to be told. {how}', 'You\'ve been counting them one at a time, and they come as a pair. {l}. {how}', '{l}. You\'ve shaken hands with both of them since, and neither of them mentioned it. {how}'],
  how: ['It was a driver who let it out.', 'A cook told a butcher, and the butcher told his customers.', 'Somebody left the bill for the room in a coat that went to the cleaner\'s.', 'An uncle said it at a christening, after the wine.', 'A boy had been paid twice for opening the same door, and he mentioned it.'] };
/** An offer to the player\'s own outfit. */
export const OFFER_HOW = {
  stand: ['If either of you ends up at war with them, the other one comes. That\'s all it says, and it\'s quite a lot.', 'If they come for one of you, they get both. There\'s nothing else in it.'],
  lend: ['You\'d get it back in a year and a half, with a quarter on top.', 'In a year and a half it would come home, and bring a quarter of itself again.'],
  other: ['It would be for four years, or thereabouts.', 'Say four years, and then you\'d both look at it again.'],
};

/** What he can be told, and what it does to him. */
export const TALES = {
  strong: { label: 'They\'re stronger than they look', hint: 'He\'ll count them again tonight.', ok: ['He asked you how many. You thought about it, and said a number, and he wrote it on his cuff.'] },
  weak: { label: 'They\'re finished, and hiding it', hint: 'An empty box, and men who haven\'t been paid.', ok: ['He said that he was sorry to hear it. He was putting on his coat.'] },
  lunch: { label: 'They\'ve been seen with somebody', hint: 'With whoever he likes least, at a table for two.', ok: ['"Having what?" he said. You said that it was the veal. He didn\'t say anything for some time.'] },
} as const;
export const TALE_BAD = ['He listened to all of it, and thanked you, and had somebody walk behind you to the corner.', 'He knew already, and what he knew was different.'];
