// The letters of the town and its tables (v2/town, v2/tables.ts): a street that has been voted away, a promise that is called in, the
// rooms that he is let into, work that is brought to him for what he is known for, and a ruling.
import { addWords } from '../../cards/say';
import { fact } from '../../director';
import { He, he, nm } from '../../text';
import { remember } from '../../world';
import { labelOf } from '../../jobs';
import { hurt } from '../chairs/kit';
import { COMMUNITIES, communityOf } from '../data/tables';
import { CALLED_IN } from '../data/town';
import { TRADE } from '../data/trades';
import { rate } from '../regard';
import { EFFECT, voices } from '../tables';
import type { TableCall } from '../types';
import { outfitAt, say, town } from '../town/kit';
import { close } from '../town/promises';
import { atStake, giveUp } from '../town/questions';
import { tell as story } from '../town/tales';
import { myScore, score, small, take } from '../town/trades';
import { anew, boss, era, isAlive, known, lim, loyalty, me, mine, noise, orgOf, P, pay, skill, v2, yearOf } from '../kit';
import { asWritten, EVENT, Found, him, letters, Offer, Order, Reckoning, type Stage, Summons, them } from './kit';

type K = keyof typeof CALLED_IN;
/** Which of the ways he asks it. The one about a daughter is only for somebody who has one. */
const asksIt = (s: Stage) => { const p = s.p('who'), x = want(s); return x.girl && p?.children.some((k) => { const q = P(s.w, k); return isAlive(q) && q.sex === 'f'; }) ? [x.girl, ...x.s] : x.s; };
const pledge = (s: Stage) => town(s.w).promises.find((p) => p.id === Number(s.x.p));
const names = (s: Stage, withWho: boolean) => ({ n: withWho ? s.p('who') : undefined, h: Number(s.x.hood), sum: Number(s.x.sum) });
const want = (s: Stage) => CALLED_IN[s.x.k as K];
const needOf = (s: Stage) => town(s.w).needs.find((y) => y.id === Number(s.x.need));
addWords({
  v2_street: (s) => s.w.hoods[Number(s.x.hood)].name,
  v2_taker: (s) => { const b = s.p('him'); return b ? nm(b) : 'Somebody'; },
  v2_thumb: (s) => (s.p('him')?.sex === 'f' ? 'her' : 'his'),
  v2_place: (s) => { const u = mine(s.w); return (u && atStake(s.w, u, Number(s.x.hood))?.name) || 'the place'; },
  v2_calledin_title: (s) => say(anew(s.c, `v2:calledin:${String(s.x.k)}`, want(s).t), s.w, names(s, true)),
  v2_calledin: (s) => say(anew(s.c, `v2:calledin:s:${String(s.x.k)}`, asksIt(s)), s.w, names(s, true)),
  v2_calledin_yes: (s) => want(s).yes[0],
  v2_calledin_hint: (s) => say(want(s).yes[1], s.w, names(s, false)),
  v2_where: (s) => COMMUNITIES[communityOf(mine(s.w)?.heritage ?? me(s.w).heritage)].where,
  v2_custom: (s) => COMMUNITIES[communityOf(mine(s.w)?.heritage ?? me(s.w).heritage)].custom,
  v2_lastsat: (s) => { const r = v2(s.w).rulings.filter((q) => q.who === communityOf(mine(s.w)?.heritage ?? 'italian')).slice(-1)[0]; return r ? r.t : ''; },
  v2_wanted_title: (s) => { const n = needOf(s), p = n && P(s.w, n.who); if (!p) return 'You\'ve been asked for'; const what = n!.k === 'peace' ? 'your room' : n!.k === 'men' && fact('men who answer to him').holds(s.w) ? 'your men' : 'you'; return anew(s.c, 'v2:wanted:t', ['{n} has asked for {what}', '{n} has some work for you', 'Somebody needs {what}', '{n} would sooner have you']).replace('{n}', p.last).replace('{what}', what); },
  v2_wanted: (s) => {
    const { w } = s, n = needOf(s); if (!n) return 'By the time that you got there, the table was empty.';
    const top = small(w).filter((o) => score(w, o.id, n.k) >= 12).sort((a, b) => score(w, b.id, n.k) - score(w, a.id, n.k))[0];
    const who = P(w, n.who), why = anew(s.c, 'v2:wanted:why', top ? WHY_YOU.first : WHY_YOU.only), x = { n: who, a: outfitAt(w, n.o), b: outfitAt(w, n.against), h: n.hood };
    return `${say(anew(s.c, `v2:wanted:${n.k}`, TRADE[n.k].ask), w, x, n.k === 'find' ? null : who)}\n\n${say(why.replace(/\{x\}/g, top?.name ?? ''), w, x)}`;
  },
  v2_dear: (s) => { const n = needOf(s); return n && myScore(s.w, n.k) > 50 ? 'There\'s nobody better, and they know.' : 'They might ask somebody else.'; },
  v2_refusal: (s) => (needOf(s)?.against !== undefined ? 'The other side will hear that you said so.' : 'They\'ll find somebody.'),
  v2_ruled: (s) => String(s.x.text),
});

/** Why they came to him, when there was somebody else, and when there wasn't. */
const WHY_YOU = {
  first: ['It\'s you because of what you\'re known for. The other ones that they thought of were {x}.', 'It was going to be {x}, until somebody said your name.', '{x} would do it tomorrow, and for less. {n} has seen how they do it.', 'They went to {x} about it on Monday, and came away saying that they\'d sooner have you.'],
  only: ['It\'s you because of what you\'re known for.', 'There\'s nobody else in the city who does it, or nobody who has done it twice.', '{n} had asked three people whom to see, and they\'d all said you.'],
};
const street = letters({ stamp: 'THE TALK', art: 'street' });
const room = letters({ stamp: 'THE TABLE', art: 'table' });

export const TOWN_LETTERS = [
  street('v2_told_off', {
    formula: asWritten(new Reckoning('him')),
    cast: { to: them(), him: new Found(({ w }, so) => boss(w, w.outfits[Number(so.to)])?.id, { optional: true }) },
    title: ['You\'ve lost a street', '{v2_street} doesn\'t pay you any more', 'They pay somebody else now', 'The street has gone over'],
    words: [
      ['men who answer to him', 'Nobody in {v2_street} had an envelope for your man. They were very nice about it. [him?{him.full}|Somebody] from {to} is standing in the road, looking at your place, and measuring it with [him?{him.his}|his] thumb.'],
      'The shops in {v2_street} drew matches to see who\'d come and tell you, and it was the chemist. He still had the match in his hand. They\'re going to pay {to}, he said, and nobody else, and {to} would like {v2_place} to go with it. He stood there for a while, in case you wanted to hit him.',
      'Somebody has been up and down {v2_street} with a box of small blue cards. There\'s one on every shop door, under the opening hours, and it means that they pay {to}. There isn\'t one on yours. {v2_taker} is standing in front of it with the last card, looking for a good place.',
      'What came back from {v2_street} this week was a plate of biscuits with a cloth over it. There was no money under the biscuits. They\'ve settled on {to}, all of them, and they\'re sorry, and they\'d like the plate back. {to} would like {v2_place}.',
      ['him', '{him.full} came to see you {him.self}, which was correct, and wouldn\'t sit down. {v2_street} pays {to} now, {him.he} said, and you\'ll have heard. That only leaves {v2_place}. {him.He}\'d brought somebody with {him.him}, to read the meter.'],
      'You walked down {v2_street} on your way home, and four people told you how well you were looking. The fifth one told you why. They\'ve all gone over to {to}. There\'s a man from {to} on the pavement outside {v2_place}, and he has brought his own padlock.',
      'The boy that you send round {v2_street} was back in ten minutes. They pay {to} now, and every one of them had told him so in the same words, as if they\'d practised. The last one gave him a note for you. It has the address of {v2_place} on it, and a day.',
      [(s) => yearOf(s.w.day) >= 2012, 'The shopkeepers of {v2_street} have a group on their telephones, to warn each other about thieves, and somebody once put you in it by mistake. By a quarter to ten they\'d all voted. It\'s {to}, by eleven thumbs to two. Somebody has asked what happens to {v2_place}.'],
      'There was nothing for you in {v2_street} on Friday but a bag of plums, and the plums were by way of an apology. {to} have asked, through a cousin, for the keys of {v2_place}. They\'d like them by Monday, because of a delivery.',
      'Two men from {to} are in {v2_place} with a tape measure. {v2_street} pays them now, and they seem to think that the place goes with the street. The boy who sweeps up was asked to hold the end of the tape, and he held it.',
      'They had a meeting in {v2_street}, and you heard about it from the man who\'d put out the chairs. It\'s {to} who get paid from now on. That leaves {v2_place} in the middle of somebody else\'s street, and [him?{him.full} has|they\'ve] asked what you mean to do about it.',
      'It was the baker in {v2_street} who said so, since nobody else would. He doesn\'t pay you any more, and nor does anybody. Then he said that {to} had been in to look at {v2_place}, and had asked if the lamps go with it.',
      '[him?{him.full}|Somebody] from {to} sat down at your table without being asked, and moved your cup to one side. Every shop in {v2_street} has gone over to them. What they\'d like now is {v2_place}. You were told twice that there\'s no hurry.',
    ],
    gone: 'By then there was nobody left to give an answer to.',
    auto: 'give',
    answers: {
      give: { is: 'pay', say: 'Give them the keys', hint: 'You lose a place there. It\'s what was decided.', tells: (s) => toldOff(s, true) },
      keep: { is: 'stand', say: 'Keep it', hint: 'They\'ll have to come and get it, and everybody will know that you were told.', tells: (s) => toldOff(s, false) },
    },
  }),
  street('v2_called_in', {
    stamp: 'THE TALK', art: 'street',
    formula: asWritten(new Reckoning('who')),
    cast: { who: new Found(({ w }, so) => town(w).promises.find((p) => p.id === Number(so.p))?.who) },
    title: '{v2_calledin_title}',
    words: '{v2_calledin}',
    gone: 'Nobody came back for the answer.',
    auto: 'yes',
    answers: {
      yes: { shut: (s) => (s.x.k === 'money' && s.you.wealth < Number(s.x.sum) ? 'You haven\'t got it.' : undefined), is: 'pay', say: '{v2_calledin_yes}', hint: '{v2_calledin_hint}', tells: (s) => calledIn(s, 'yes') },
      later: { is: 'run', say: '"Ask me next month."', hint: '{who.He}\'ll ask. {who.He}\'ll be less nice about it.', tells: (s) => calledIn(s, 'later') },
      no: { is: 'deny', say: '"I don\'t remember saying that."', hint: 'You remember. So does {who.he}, and {who.he}\'ll tell people.', tells: (s) => calledIn(s, 'no') },
    },
  }),
  // ---- the rooms
  room('v2_sent_for', {
    formula: asWritten(new Summons('who')),
    cast: { who: him() },
    title: ['Somebody wants a look at you', 'You\'re to come with them'],
    words: 'Two men in good coats were waiting by your door, and they were very polite about it. {who.full} would like to see you. It was a room with a carpet. {who.He} was eating an egg.\n\n"So you\'re the one," {who.he} said. "I thought you\'d be taller. What is it that you want?"',
    gone: 'Nobody came back for you.',
    auto: 'work',
    answers: {
      work: { is: 'please', say: '"Work."', hint: 'It\'s true, and it\'s what {who.he}\'d like to hear.', tells: (s) => onCarpet(s, 'work') },
      left: { is: 'cool', say: '"To be left alone."', hint: '{who.He} may respect it. {who.He} may wonder what you\'re hiding.', tells: (s) => onCarpet(s, 'left') },
      chair: { is: 'dare', say: '"Your chair, one day."', hint: 'It\'s a risk. Some of them would laugh.', tells: (s) => onCarpet(s, 'chair') },
    },
  }),
  room('v2_brought', {
    formula: asWritten(new Summons('who')),
    cast: { who: him() },
    title: ['You can stand by the wall', 'Keep your hands in your pockets'],
    words: [
      '{who.full} has brought you along. It\'s {v2_where}. You\'re to stand by the wall, and not to touch the food. {v2_custom}\n\nThey were on the third thing when somebody looked round. "What does your friend think?" he said. It was meant as a joke, and then nobody laughed, and they all waited.',
      '"Don\'t say anything unless you\'re spoken to," said {who.full} on the way there. {who.He} said it again at the door. It\'s {v2_where}. {v2_custom}\n\nYou\'d been leaning on the same piece of wall for an hour when it went quiet, and you saw that somebody had asked you something. They were all looking to see what you\'d make of it.',
    ],
    gone: 'By the time that you got there, there was nobody to ask.',
    auto: 'short',
    answers: {
      short: { is: 'please', say: 'Say something short and sensible', hint: 'You\'ll be thought sound.', tells: (s) => byTheWall(s, 'short') },
      true: { is: 'dare', say: 'Tell them what everybody has been too polite to say', hint: 'It\'ll be remembered, one way or the other.', tells: (s) => byTheWall(s, 'true') },
      nothing: { is: 'cool', say: '"I\'m only here to hold the coats."', hint: 'They\'ll like you. They won\'t think about you.', tells: (s) => byTheWall(s, 'nothing') },
    },
  }),
  room('v2_left_out', {
    formula: EVENT,
    cast: { who: him() },
    title: ['They sat down without you', 'You weren\'t asked', 'Nobody thought of you'],
    words: [
      'You heard about it from the man who does the fish. They\'d all been there. {v2_lastsat}\n\nA year ago you wouldn\'t have expected to be asked. {who.full} saw you across the street afterwards, and looked in a shop window. It was a shop that sells trusses.',
      '"They\'d have asked you," somebody\'s driver said, "if anybody had thought of it." He\'d waited outside for three hours, and he was glad of the company. {v2_lastsat}\n\n{who.full} was there. You\'d passed {who.him} in the street that same morning, and {who.he} hadn\'t mentioned it.',
      'The boy who takes their coats is a cousin of somebody you know. He hung up nine on Tuesday, and he knows yours, and it wasn\'t one of them. {v2_lastsat}\n\n{who.full} has sent you a box of oranges since then, with no card in it.',
      'There were cars down both sides of the street on Thursday, and you\'d walked past six of them before you worked out whose they were. {v2_lastsat}\n\nBy then it was all settled. {who.full} came out last, and saw you, and remembered something that {who.he}\'d left inside.',
    ],
    gone: 'By the time that you got there, there was nobody to ask.',
    auto: 'swallow',
    answers: {
      swallow: { say: 'Say nothing', hint: 'They\'ll notice that you said nothing.', tells: (s) => leftOut(s, 'swallow') },
      ask: { say: 'Go and ask {who.full} why', hint: 'To {who.his} face, with your hat on.', tells: (s) => leftOut(s, 'ask') },
      sorry: { say: 'Make them sorry', hint: 'Something of theirs could go missing. Everybody will know why.', tells: (s) => leftOut(s, 'sorry') },
    },
  }),
  // ---- the trades
  street('v2_wanted', {
    formula: asWritten(new Offer('who')),
    cast: { who: new Found(({ w }, so) => town(w).needs.find((y) => y.id === Number(so.need))?.who, { optional: true }) },
    title: '{v2_wanted_title}',
    words: '{v2_wanted}',
    gone: 'By the time that you had an answer, there was nobody to give it to.',
    auto: 'yes',
    answers: {
      yes: { is: 'take', say: '"When do you want it?"', hint: 'It goes on your list.', tells: (s) => wanted(s, 'yes') },
      dear: { is: 'take', say: '"It\'ll cost you half as much again."', hint: '{v2_dear}', tells: (s) => wanted(s, 'dear') },
      no: { is: 'refuse', say: '"Not for them."', hint: '{v2_refusal}', tells: (s) => wanted(s, 'no') },
    },
  }),
  // ---- the table
  room('v2_ruling', {
    formula: asWritten(new Order('who')),
    title: ['The table has decided about you', 'They\'ve voted on you', 'You\'ve been told'],
    words: [
      '{v2_ruled} They told you to your face, which was correct, and then somebody passed you the bread. They\'re waiting to see what you\'ll do with your hands.',
      'It was read out by the oldest of them, who\'d come without his glasses and had to hold it at the end of his arm. {v2_ruled} There\'s a basket of bread in front of you. Nobody else has taken any.',
      'They\'d kept you for the end, when the plates had gone. {v2_ruled} Nobody raised his voice. There was one piece of bread left in the basket, and somebody pushed it across to you.',
      'There was a show of hands, and you counted them, and then you counted them again. {v2_ruled} Somebody said that it was nothing personal. Somebody else has cut you some bread, and is holding it out.',
    ],
    auto: 'yes',
    answers: {
      yes: { is: 'do', say: 'Take a piece of the bread', hint: 'You do as you were told, and you keep your chair.', tells: (s) => ruled(s, true) },
      no: { is: 'refuse', say: 'Put on your hat', hint: 'You keep the thing, and you lose the table. Nobody there will speak for you again.', tells: (s) => ruled(s, false) },
    },
  }),
];

const GAVE = ['You gave them the keys. One of them didn\'t fit anything, and you didn\'t mention it.', 'You left the keys next door, so that nobody would have to shake hands.', 'You showed them round it yourself. You told them which tap drips, and which of the neighbours writes letters.', 'It took ten minutes, on the pavement. You signed a piece of paper against a wall, with their pen, and you\'ve still got the pen.', 'You took down the calendar, and left the rest. They wanted to know if the chairs were paid for. You said that you\'d never asked.'];
const KEPT_IT = ['You told them that you\'d mislaid the keys. {nods}, and looked at the door, and at how it was hung.', 'You had the lock changed that afternoon, with the door open and half of the street looking on. Somebody from {to} asked the locksmith for his card.', 'You said that they could have the street, and that this was indoors. They went away to think about it. They\'ve left a man on a chair across the road.', 'You sent {to} a key, in an envelope, with a ribbon on it. It\'s from a piano. They\'ll have tried it by now.', 'You took a chair outside, and sat in front of the door until it was dark. They went past twice on the other side, slowly. The shops shut early.'];
function toldOff(s: Stage, give: boolean): string {
  const { c, w } = s, o = w.outfits[Number(s.x.to)], u = mine(w), hood = Number(s.x.hood); if (!o || o.dissolved || !u) return 'By then there was nobody left to give an answer to.';
  if (give) { hurt(o, u, -12); return `${anew(c, 'v2:street:gave', GAVE)}${giveUp(c, u, o, hood)}`; }
  hurt(o, u, 26); known(w, u, 6, -5); return anew(c, 'v2:street:kept', KEPT_IT).replace('{nods}', o.boss !== undefined && P(w, o.boss) ? `${He(P(w, o.boss)!)} nodded` : 'They nodded').replace('{to}', o.name);
}
function calledIn(s: Stage, k: 'yes' | 'later' | 'no'): string {
  const { c, w, x } = s, p = pledge(s), who = p && P(w, p.who); if (!p || p.over || !isAlive(who)) return 'Nobody came back for the answer.';
  if (k === 'no') return close(c, p, 'broken');
  if (k === 'later') { p.asked = false; p.day = w.day; known(w, mine(w), 0, -1); return say(anew(c, 'v2:calledin:later', ['"Next month," said {n}, and wrote it on his hand.', '"A month is a long time," said {n}. He went out backwards, looking at you.', '{n} looked at the calendar on your wall for a while, and turned over the page to see what the next one was like.']), w, { n: who }); }
  if (x.k === 'money') { pay(w, -Number(x.sum), `${nm(who)}, for a favour owed`); who.wealth += Number(x.sum); } else noise(w, mine(w), 'jobs', x.k === 'man' ? 5 : 3);
  return `${say(anew(c, `v2:calledin:did:${String(x.k)}`, want(s).did), w, { n: who, h: Number(x.hood), sum: Number(x.sum) })} ${close(c, p, 'kept')}`;
}
function onCarpet(s: Stage, k: 'work' | 'left' | 'chair'): string {
  const { w, rng } = s, b = s.p('who'), t = town(w); if (!isAlive(b)) return 'Nobody came back for you.'; t.door = 2;
  if (k === 'work') { rate(w, b, 14, 'talk', 'came when he was sent for, and didn\'t talk too much.'); remember(w, b.id, me(w).id, { kind: 'esteem', act: 'v2_on_carpet', w: 8 }); return `"Everybody wants work," said ${nm(b)}, and finished the egg. ${He(b)} told somebody to write your name down.`; }
  if (k === 'left') { known(w, mine(w), 0, 3); return `${nm(b)} looked at you for a good while. "So would I," ${he(b)} said. You were given a lift home.`; }
  if (rng.chance(lim(0.3 + (skill(me(w), 'presence') - 8) * 0.05, 0.08, 0.9))) { remember(w, b.id, me(w).id, { kind: 'esteem', act: 'v2_on_carpet', w: 18 }); known(w, mine(w), 4, 3); return `Nobody moved. Then ${nm(b)} laughed, and couldn't stop, and had to be hit on the back. ${He(b)} has been telling everybody.`; }
  remember(w, b.id, me(w).id, { kind: 'slight', act: 'v2_carpet_bad', w: 9 }); return `Nobody moved. ${nm(b)} put down the spoon. "Take him home," ${he(b)} said, "and let him walk some of it."`;
}
function byTheWall(s: Stage, k: 'short' | 'true' | 'nothing'): string {
  const { w, rng } = s, b = s.p('who'), o = mine(w), t = town(w), vs = o ? voices(w, communityOf(o.heritage)).filter((q) => q !== o) : []; t.door = 3; if (b) remember(w, me(w).id, b.id, { kind: 'debt', act: 'v2_brought_me', w: 14 });
  if (k === 'short') { known(w, o, 2, 5); for (const q of vs.slice(0, 5)) rate(w, boss(w, q), 5, 'talk', 'was asked what he thought, and it took him nine words.'); return 'You said it in nine words. Somebody nodded, and they went on to the fourth thing. On the way out a man whom you\'d never met did up your top button.'; }
  if (k === 'true') { if (rng.chance(lim(0.4 + (skill(me(w), 'presence') + skill(me(w), 'cunning') - 16) * 0.03, 0.15, 0.9))) { known(w, o, 6, 7); for (const q of vs.slice(0, 6)) rate(w, boss(w, q), 11, 'talk', 'said it, in front of everybody, and was right.'); return 'You said it. There was a silence that you could have hung a coat on. Then the oldest one there said that he\'d been waiting eleven years for somebody to say that.'; } known(w, o, 4, -4); if (b) remember(w, b.id, me(w).id, { kind: 'slight', act: 'v2_shown_up', w: 9 }); return `You said it. ${b ? nm(b) : 'Your friend'} shut ${b?.sex === 'f' ? 'her' : 'his'} eyes. It was true, and there was somebody in the room that it was true about.`; }
  for (const q of vs.slice(0, 4)) { const y = boss(w, q); if (y) remember(w, y.id, me(w).id, { kind: 'esteem', act: 'v2_on_carpet', w: 5 }); } return 'They all laughed, and somebody gave you his coat. He came back for it at the end, and gave you a dollar, and you kept it.';
}
function leftOut(s: Stage, k: 'swallow' | 'ask' | 'sorry'): string | void {
  const { c, w, rng } = s, b = s.p('who'), o = mine(w), t = town(w); if (!o) return '';
  if (k === 'swallow') { known(w, o, 0, 3); return anew(c, 'v2:leftout:no', ['You didn\'t say a word about it to anybody. By the end of the week two people had told you how well you\'d taken it.', 'You said good morning to every one of them that week, and asked after their families. It has worried them more than anything else you could have done.', 'You talked to them about the weather, all of them, for a fortnight. They know that you know. One of them has asked somebody whether you\'re always so polite.']); }
  if (!isAlive(b)) return 'By the time that you got there, there was nobody to ask.';
  if (k === 'ask') { if (rng.chance(lim(0.45 + loyalty(w, b.id, me(w).id) / 150 + (skill(me(w), 'presence') - 8) * 0.03, 0.12, 0.92))) { known(w, o, 3, 5); rate(w, b, 9, 'talk', 'came and asked him to his face.'); return say(anew(c, 'v2:leftout:ask', ['{n} went red. "It was nobody\'s idea," he said. "It was that nobody had the idea." You\'ll be told, the next time.', '"I said that we were one short," said {n}, "and nobody asked me who." He has written your name on the back of a card, for the next time.', '{n} said that they\'d looked for you, and then that they\'d meant to, and then that he was sorry. He\'ll come and fetch you himself, the next time.']), w, { n: b }); } known(w, o, 2, -3); return say(anew(c, 'v2:leftout:bad', ['"Were you expecting to be?" said {n}. It was a real question.', '"It was a small table," said {n}, and showed you with his hands how small.', '{n} listened to all of it with his hat on, and said that it was good of you to have come.']), w, { n: b }); }
  const e = outfitAt(w, b.outfitId ?? undefined); if (e) { hurt(e, o, 20); hurt(o, e, 6); e.cash -= era(w, 300); } known(w, o, 9, -3); t.door = 2; story(c, { k: 'crooks', what: e ? `a truck of ${e.name}'s, over a chair` : 'a truck, over a chair', hood: me(w).hood }); return say(anew(c, 'v2:leftout:sorry', ['It was only a truck. It was found the next day in a field, with a kitchen chair on its roof. Everybody in the city understood it, and {n} understood it best.', 'The truck came back on the Sunday, by itself as far as anybody could tell, and parked outside their church. It had been washed. There was a kitchen chair tied to the front, and {n} walked round it twice.']), w, { n: b });
}
function wanted(s: Stage, k: 'yes' | 'dear' | 'no'): string {
  const { c, w, rng } = s, n = needOf(s), b = n && P(w, n.who); if (!n || !isAlive(b)) return 'By the time that you had an answer, there was nobody to give it to.';
  if (k === 'no') { n.mine = undefined; const e = outfitAt(w, n.against), u = mine(w); if (e && u) hurt(e, u, -8); if (e?.boss !== undefined && isAlive(P(w, e.boss))) remember(w, e.boss, me(w).id, { kind: 'debt', act: 'v2_turned_down', w: 9 }); return say(anew(c, 'v2:wanted:no', ['{n} said that he understood. He left a tip for the waiter that was bigger than the bill.', '"Then we never met," said {n}, and went out by the kitchen, where somebody shouted at him about the floor.', '{n} nodded, and took out a small book, and drew a line through something in it.', '"That\'s what I said that you\'d say," said {n}, and held out a hand to somebody at the next table, who paid.']), w, { n: b }); }
  if (k === 'dear' && !rng.chance(lim(0.15 + myScore(w, n.k) / 115, 0.1, 0.92))) { n.mine = undefined; n.day = w.day - 20; return `${say(anew(c, 'v2:wanted:dear', ['{n} laughed until he had to be given some water.', '"For that," said {n}, "I\'d do it myself."', '{n} asked you to say the number again, slowly, and thanked you for your time.']), w, { n: b })} They've asked somebody else.`; }
  const j = take(c, n, k === 'dear' ? 1.5 : 1); return j ? `${say(anew(c, 'v2:wanted:yes', ['"Good," said {n}.', '{n} shook your hand, and held on to it for a bit longer than he needed to.', '{n} wrote the day on a paper napkin, and gave you the napkin.', '"I\'ll sleep tonight," said {n}. "I\'ll be the only one."']), w, { n: b })} “${labelOf(j)}” is on The Work page${k === 'dear' ? ', and it pays half as much again' : ''}.` : 'It turned out that there was nothing to do.';
}
function ruled(s: Stage, yes: boolean): string | void {
  const { c, w } = s, t = JSON.parse(String(s.x.t)) as TableCall, o = mine(w); if (!o) return;
  if (yes) { EFFECT[t.issue](c, t, w.outfits[t.against ?? -1]); known(w, o, 0, 2); return anew(c, 'v2:ruled:yes', ['It was good bread. You were home by ten.', 'You ate it slowly, and they watched you do it. After that it was all about somebody\'s knees.', 'You took it. The room let its breath out, and they went on to the next thing.']); }
  orgOf(w, o).outcast = t.who; known(w, o, 8, 4); for (const q of voices(w, t.who)) (q.grudges ??= {})[o.id] = (q.grudges[o.id] ?? 0) + 7; return 'It is a long way from a table to a door when nobody is talking. The boy with your coat had it ready.';
}
