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
import { anew, another, boss, era, isAlive, known, lim, loyalty, me, mine, noise, orgOf, P, pay, skill, v2 } from '../kit';
import { asWritten, EVENT, Found, him, letters, Offer, Order, Reckoning, type Stage, Summons, them } from './kit';

type K = keyof typeof CALLED_IN;
const pledge = (s: Stage) => town(s.w).promises.find((p) => p.id === Number(s.x.p));
const names = (s: Stage, withWho: boolean) => ({ n: withWho ? s.p('who') : undefined, h: Number(s.x.hood), sum: Number(s.x.sum) });
const want = (s: Stage) => CALLED_IN[s.x.k as K];
const needOf = (s: Stage) => town(s.w).needs.find((y) => y.id === Number(s.x.need));
addWords({
  v2_street: (s) => s.w.hoods[Number(s.x.hood)].name,
  v2_place: (s) => { const u = mine(s.w); return (u && atStake(s.w, u, Number(s.x.hood))?.name) || 'the place'; },
  v2_calledin_title: (s) => anew(s.c, `v2:calledin:${String(s.x.k)}`, want(s).t),
  v2_calledin: (s) => say(want(s).s, s.w, names(s, true)),
  v2_calledin_yes: (s) => want(s).yes[0],
  v2_calledin_hint: (s) => say(want(s).yes[1], s.w, names(s, false)),
  v2_where: (s) => COMMUNITIES[communityOf(mine(s.w)?.heritage ?? me(s.w).heritage)].where,
  v2_custom: (s) => COMMUNITIES[communityOf(mine(s.w)?.heritage ?? me(s.w).heritage)].custom,
  v2_lastsat: (s) => { const r = v2(s.w).rulings.filter((q) => q.who === communityOf(mine(s.w)?.heritage ?? 'italian')).slice(-1)[0]; return r ? r.t : ''; },
  v2_wanted_title: (s) => { const n = needOf(s), p = n && P(s.w, n.who); return p ? `${p.last} has asked for ${n!.k === 'peace' ? 'your room' : n!.k === 'men' && fact('men who answer to him').holds(s.w) ? 'your men' : 'you'}` : 'You\'ve been asked for'; },
  v2_wanted: (s) => {
    const { w } = s, n = needOf(s); if (!n) return 'By the time that you got there, the table was empty.';
    const top = small(w).filter((o) => score(w, o.id, n.k) >= 12).sort((a, b) => score(w, b.id, n.k) - score(w, a.id, n.k))[0];
    return `${say(anew(s.c, `v2:wanted:${n.k}`, TRADE[n.k].ask), w, { n: P(w, n.who), a: outfitAt(w, n.o), b: outfitAt(w, n.against), h: n.hood }, undefined)}\n\nIt's you because of what you're known for.${top ? ` The other ones that they thought of were ${top.name}.` : ''}`;
  },
  v2_dear: (s) => { const n = needOf(s); return n && myScore(s.w, n.k) > 50 ? 'There\'s nobody better, and they know.' : 'They might ask somebody else.'; },
  v2_refusal: (s) => (needOf(s)?.against !== undefined ? 'The other side will hear that you said so.' : 'They\'ll find somebody.'),
  v2_ruled: (s) => String(s.x.text),
});

const street = letters({ stamp: 'THE TALK', art: 'street' });
const room = letters({ stamp: 'THE TABLE', art: 'table' });

export const TOWN_LETTERS = [
  street('v2_told_off', {
    formula: asWritten(new Reckoning('him')),
    cast: { to: them(), him: new Found(({ w }, so) => boss(w, w.outfits[Number(so.to)])?.id, { optional: true }) },
    title: ['You\'ve lost a street', 'They\'d like the keys', '{v2_street} doesn\'t pay you now', 'It\'s somebody else\'s street'],
    words: [
      ['men who answer to him', 'Nobody in {v2_street} had an envelope for your man. They were very nice about it. [him?{him.full}|Somebody] from {to} is standing in the road, looking at your place, and measuring it with [him?{him.his}|his] thumb.'],
      'There was nothing for you in {v2_street} on Friday but a bag of plums, and the plums were by way of an apology. {to} have asked, through a cousin, for the keys of {v2_place}. They\'d like them by Monday, because of a delivery.',
      'Two men from {to} are in {v2_place} with a tape measure. {v2_street} pays them now, and they seem to think that the place goes with the street. The boy who sweeps up was asked to hold the end of the tape, and he held it.',
      'They had a meeting in {v2_street}, and you heard about it from the man who\'d put out the chairs. It\'s {to} who get paid from now on. That leaves {v2_place} in the middle of somebody else\'s street, and [him?{him.full} has|they\'ve] asked what you mean to do about it.',
      'It was the baker in {v2_street} who said so, since nobody else would. He doesn\'t pay you any more, and nor does anybody. Then he said that {to} had been in to look at {v2_place}, and had asked if the lamps go with it.',
      '[him?{him.full}|Somebody] from {to} sat down at your table without being asked, and moved your cup to one side. Every shop in {v2_street} has gone over to them. What they\'d like now is {v2_place}. You were told twice that there\'s no hurry.',
    ],
    gone: 'By then there was nobody standing in the road.',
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
    gone: 'He never came back for the answer.',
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
    title: 'You can stand by the wall',
    words: '{who.full} has brought you along. It\'s {v2_where}. You\'re to stand by the wall, and not to touch the food. {v2_custom}\n\nThey were on the third thing when somebody looked round. "What does your friend think?" he said. It was meant as a joke, and then nobody laughed, and they all waited.',
    gone: 'By the time that you got there, he was past asking.',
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
    title: 'They sat down without you',
    words: 'You heard about it from the man who does the fish. They\'d all been there. {v2_lastsat}\n\nA year ago you wouldn\'t have expected to be asked. {who.full} saw you across the street afterwards, and looked in a shop window. It was a shop that sells trusses.',
    gone: 'By the time that you got there, he was past asking.',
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
    title: ['The table has decided about you', 'It was about you', 'You\'ve been told'],
    words: [
      '{v2_ruled} They told you to your face, which was correct, and then somebody passed you the bread. They\'re waiting to see what you\'ll do with your hands.',
      '{v2_ruled} The oldest of them read it out, in somebody else\'s glasses. Then he broke the bread, and held out the basket to you before anybody.',
      '{v2_ruled} Nobody would look at you while it was being said. When it was over a hand came across the table with the bread in it, and stayed there.',
    ],
    auto: 'yes',
    answers: {
      yes: { is: 'do', say: 'Take a piece of the bread', hint: 'You do as you were told, and you keep your chair.', tells: (s) => ruled(s, true) },
      no: { is: 'refuse', say: 'Put on your hat', hint: 'You keep the thing, and you lose the table. Nobody there will speak for you again.', tells: (s) => ruled(s, false) },
    },
  }),
];

function toldOff(s: Stage, give: boolean): string {
  const { c, w } = s, o = w.outfits[Number(s.x.to)], u = mine(w), hood = Number(s.x.hood), b = o && boss(w, o), who = b ? nm(b) : 'Their man', street0 = w.hoods[hood]?.name; if (!o || o.dissolved || !u) return 'By then there was nobody standing in the road.';
  if (give) { hurt(o, u, -12); return `${another(c, 'v2:toldoff:give', ['You gave them the keys. One of them didn\'t fit anything, and you didn\'t mention it.', `The keys went across the road in an envelope. It was the only one that anybody gave anybody in ${street0} that week.`, 'You had it swept first, and left the keys on the counter. They\'ve sent word that you missed a corner.', `You locked it yourself, for the last time, and held out the key. ${who} tried it in the door before anybody said thank you.`, 'It took a morning to clear. You left them the big mirror, since nobody could remember how it had ever got in.'])}${giveUp(c, u, o, hood)}`; }
  hurt(o, u, 26); known(w, u, 6, -5); return another(c, 'v2:toldoff:keep', [`You told them that you'd mislaid the keys. ${who} nodded, and looked at the door, and at how it was hung.`, `You said that it wasn't for sale. "Nobody said anything about buying," said ${b ? nm(b) : 'their man'}, and finished looking.`, 'You had the lock changed while they were still standing there. They waited until it was done, and asked the locksmith for his card.', 'You sent a boy across to say no. He was given an apple for his trouble, and asked how many of you there are at night.', 'You turned the sign in the door round to OPEN, and went on with what you were doing. All three of them read it, and one of them wrote it down.']);
}
function calledIn(s: Stage, k: 'yes' | 'later' | 'no'): string {
  const { c, w, x } = s, p = pledge(s), who = p && P(w, p.who); if (!p || p.over || !isAlive(who)) return 'He never came back for the answer.';
  if (k === 'no') return close(c, p, 'broken');
  if (k === 'later') { p.asked = false; p.day = w.day; known(w, mine(w), 0, -1); return `"Next month," said ${nm(who)}, and wrote it on ${who.sex === 'f' ? 'her' : 'his'} hand.`; }
  if (x.k === 'money') { pay(w, -Number(x.sum), `${nm(who)}, for a favour owed`); who.wealth += Number(x.sum); } else noise(w, mine(w), 'jobs', x.k === 'man' ? 5 : 3);
  return `${say(want(s).did, w, { n: who, h: Number(x.hood), sum: Number(x.sum) })} ${close(c, p, 'kept')}`;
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
  if (k === 'swallow') { known(w, o, 0, 3); return 'You sent the fish man a bottle, and asked him to keep his ears open. By the end of the week two people had told you how well you\'d taken it.'; }
  if (!isAlive(b)) return 'By the time that you got there, he was past asking.';
  if (k === 'ask') { if (rng.chance(lim(0.45 + loyalty(w, b.id, me(w).id) / 150 + (skill(me(w), 'presence') - 8) * 0.03, 0.12, 0.92))) { known(w, o, 3, 5); rate(w, b, 9, 'talk', 'came and asked him to his face.'); return `${nm(b)} went red. "It was nobody's idea," ${he(b)} said. "It was that nobody had the idea." You'll be told, the next time.`; } known(w, o, 2, -3); return `"Were you expecting to be?" said ${nm(b)}. ${He(b)} seemed really to want to know.`; }
  const e = outfitAt(w, b.outfitId ?? undefined); if (e) { hurt(e, o, 20); hurt(o, e, 6); e.cash -= era(w, 300); } known(w, o, 9, -3); t.door = 2; story(c, { k: 'crooks', what: e ? `a truck of ${e.name}'s, over a chair` : 'a truck, over a chair', hood: me(w).hood }); return `It was only a truck. It was found the next day in a field, with a kitchen chair on its roof. Everybody in the city understood it, and ${nm(b)} understood it best.`;
}
function wanted(s: Stage, k: 'yes' | 'dear' | 'no'): string {
  const { c, w, rng } = s, n = needOf(s), b = n && P(w, n.who); if (!n || !isAlive(b)) return 'By the time that you had an answer, there was nobody to give it to.';
  if (k === 'no') { n.mine = undefined; const e = outfitAt(w, n.against), u = mine(w); if (e && u) hurt(e, u, -8); if (e?.boss !== undefined && isAlive(P(w, e.boss))) remember(w, e.boss, me(w).id, { kind: 'debt', act: 'v2_turned_down', w: 9 }); return `${nm(b)} said that ${he(b)} understood. ${He(b)} left a tip for the waiter that was bigger than the bill.`; }
  if (k === 'dear' && !rng.chance(lim(0.15 + myScore(w, n.k) / 115, 0.1, 0.92))) { n.mine = undefined; n.day = w.day - 20; return `${nm(b)} laughed until ${he(b)} had to be given some water. They've asked somebody else.`; }
  const j = take(c, n, k === 'dear' ? 1.5 : 1); return j ? `"Good," said ${nm(b)}. “${labelOf(j)}” is on The Work page${k === 'dear' ? ', and it pays half as much again' : ''}.` : 'It turned out that there was nothing to do.';
}
function ruled(s: Stage, yes: boolean): string | void {
  const { c, w } = s, t = JSON.parse(String(s.x.t)) as TableCall, o = mine(w); if (!o) return;
  if (yes) { EFFECT[t.issue](c, t, w.outfits[t.against ?? -1]); known(w, o, 0, 2); return anew(c, 'v2:ruled:yes', ['It was good bread. You were home by ten.', 'You took the crust, and they all began to talk at once, about other things.', 'You ate it standing up. Somebody pulled out your chair for you, and it was the one who\'d asked for all this.']); }
  orgOf(w, o).outcast = t.who; known(w, o, 8, 4); for (const q of voices(w, t.who)) (q.grudges ??= {})[o.id] = (q.grudges[o.id] ?? 0) + 7; return anew(c, 'v2:ruled:no', ['It is a long way from a table to a door when nobody is talking. The boy with your coat had it ready.', 'You put it on at the table, and that isn\'t done. One of them went on chewing all the way through.', 'Somebody said your first name, once, as you got to the stairs. Nobody said it again.']);
}
