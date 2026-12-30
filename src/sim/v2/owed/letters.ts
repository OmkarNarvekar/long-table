// What people come to him about, when it's money: to borrow it, to leave it with him, to have it back, or to say whose it is now.
import { evOpt as opt } from '../../events';
import { He, he, him, his, nm } from '../../text';
import { age, getRel, remember } from '../../world';
import { boss, cap, era, isAlive, lim, me, mine, P, pay, skill, $, type Ctx, type Person, type World } from '../kit';
import { side } from '../honest/state';
import { LENDER } from './data/lenders';
import { REASON } from './data/reasons';
import { TIN } from './data/tins';
import { AboutMoney, jot, owedNow, owedOf, person } from './kit';
import type { BorrowedV2, TinV2 } from './types';

const put = (t: string, p: Person) => t.replace(/\{(\w+)\}/g, (_a, k: string) => ({ He: He(p), he: he(p), him: him(p), his: his(p), His: cap(his(p)), wife: p.sex === 'f' ? 'husband' : 'wife' })[k] ?? '');
/** What it was asked for, in the money of the day. */
export const sumOf = (w: World, key: string) => era(w, REASON[key].sum);

export const ASK = new AboutMoney<{ p: Person; key: string; bent: boolean; sum: number; asked: boolean }>('v2_d_ask', {
  size: 0.35, mood: 'plain', art: 'door', title: (_s, { p, asked }) => (asked ? `${p.first} is still standing there` : [`${p.first} ${p.last} has been standing outside for a while`, `${p.first} ${p.last} wondered if you had a minute`, `${p.first} ${p.last} hasn't come about anything`][p.id % 3]),
  words: ({ w }, { p, key, sum, bent, asked }) => `"${REASON[key].says}"\n\n${He(p)} wants ${$(sum)}. ${asked ? put(REASON[key].eyes[bent ? 1 : 0], p) : [`${He(p)} said the last part to your shoes.`, `${He(p)} had to be asked twice how much.`, `${He(p)} has told three other people already, and it's getting shorter.`][p.id % 3]} ${((getRel(w, p.id, me(w).id)?.mems.length ?? 0) > 2) ? 'You\'ve known each other for some time.' : 'You know each other to nod to.'}`,
  choices: ({ w }, { sum, asked, p }) => { const short = me(w).wealth < sum; return [
    ...(asked ? [] : [opt('look', `Look at ${him(p)} before you answer`, 'It doesn\'t cost anything. What you see is always true.')]),
    { ...opt('yes', `Lend it: ${$(sum)}`, short ? 'You haven\'t got it.' : `${He(p)}'d pay it back by the month, if ${he(p)} can. ${He(p)}'d never be able to walk past you again.`), off: short || undefined },
    { ...opt('half', `Give ${him(p)} half, and say that it isn't a loan`, short && me(w).wealth < sum / 2 ? 'You haven\'t got it.' : `You'd never see it again. ${He(p)} might mind that more than you.`), off: me(w).wealth < sum / 2 || undefined }, opt('no', 'Say that you can\'t', `${He(p)}'d go to somebody else. There's always somebody else.`),
  ]; },
  auto: 'no',
  chosen: ({ w, c, x }, { p, key, sum, bent }, k) => {
    if (k === 'look') { raiseAgain(c, { ...x, asked: 'yes' }); return put(REASON[key].eyes[bent ? 1 : 0], p); }
    if (k === 'yes') { pay(w, -sum, `lent to ${p.first}`); p.wealth += bent ? 0 : sum; owedNow(w).lent.push({ id: p.id, sum, left: sum, why: key, since: w.day, due: w.day + 31, late: 0, ...(bent ? { bent: true } : {}), ...(bent && x.asked ? { knows: true } : {}) }); remember(w, p.id, me(w).id, { kind: 'debt', act: 'v2_d_lent', w: 9 }); return `${He(p)} counted it, and then was ashamed of having counted it. ${bent && x.asked ? 'You both know that it isn\'t for that. Neither of you said so.' : `"By the month," ${he(p)} said. You said that by the month was fine.`}`; }
    if (k === 'half') { pay(w, -sum / 2, `${p.first}, who asked`); remember(w, p.id, me(w).id, { kind: 'esteem', act: 'v2_d_gave', w: 14 }); side(w, 'street', 4); return `${He(p)} said that ${he(p)} couldn't take it, and then ${he(p)} took it. ${He(p)} crosses the road now when ${he(p)} sees you. It isn't that ${he(p)} doesn't like you.`; }
    remember(w, p.id, me(w).id, { kind: 'humiliation', act: 'v2_d_refused', w: 3 }); return `"No, no," ${he(p)} said. "Of course." ${He(p)} thanked you. ${He(p)} went as far as the corner, and stood there, and then went the other way.`;
  },
}, (s) => { const p = s.p('who'); return p && s.x.key ? { p, key: String(s.x.key), bent: s.x.bent === 'yes', sum: Number(s.x.sum), asked: s.x.asked === 'yes' } : undefined; });
import { raise } from '../../events';
const raiseAgain = (c: Ctx, x: Record<string, unknown>) => raise(c, 'v2_d_ask', x as never, true);

/** Whoever would be told that it's theirs. */
const heirs = (w: World, t: TinV2) => { const p = P(w, t.id)!, wife = person(w, p.spouse), to = person(w, t.to), o = mine(w), b = boss(w, o); return { p, to, wife: wife && wife.id !== t.to ? wife : undefined, boss: b && b.id !== me(w).id && isAlive(b) ? b : undefined }; };
export const HOLD = new AboutMoney<{ p: Person; to: Person; key: string; sum: number }>('v2_d_hold', {
  size: 0.45, mood: 'warm', art: 'table', title: (_s, { p }) => `${p.first} has brought you a biscuit tin`,
  words: (_s, { p, to, key, sum }) => `It's ${$(sum)}, in small notes, with a rubber band round it. ${He(p)} wants you to look after it. "${TIN[key].says}"\n\nThen ${he(p)} told you the rest, and made you say it back. "${TIN[key].told.replace('{to}', `${to.first} ${to.last}`)}"`,
  choices: (_s, { p, sum }) => [opt('yes', 'Put it under the floor', `You'd be paid nothing for it. ${He(p)} could have asked anybody.`), opt('some', '"A tenth of it is mine, for the floor."', `${$(sum / 10)}, now. ${He(p)} would pay it. It wouldn't be the same thing any more.`), opt('no', '"Don\'t give me that."', 'You\'d never have to decide anything about it.')],
  auto: 'yes',
  chosen: ({ w, rng }, { p, to, key, sum }, k) => {
    if (k === 'no') { remember(w, p.id, me(w).id, { kind: 'humiliation', act: 'v2_d_wouldnt_hold', w: 5 }); return `${He(p)} picked it up again. "No, you're right," ${he(p)} said. ${He(p)} carried it home under ${his(p)} coat, and everybody could see what it was.`; }
    const cut = k === 'some' ? Math.round(sum / 10) : 0; if (cut) pay(w, cut, `${p.first}'s tin, for the floor`); remember(w, p.id, me(w).id, { kind: 'esteem', act: cut ? 'v2_d_held_paid' : 'v2_d_held', w: cut ? 4 : 14 });
    owedNow(w).tins.push({ id: p.id, sum: sum - cut, since: w.day, until: w.day + rng.int(...TIN[key].months) * 30, why: key, to: to.id, told: TIN[key].told.replace('{to}', `${to.first} ${to.last}`), dipped: 0 }); return cut ? `${He(p)} counted off a tenth. "That's fair," ${he(p)} said, and it was, and ${he(p)} didn't stay for coffee.` : 'You took up the board, and there was a tin there already, from your father\'s time. It had a button in it.';
  },
}, (s) => { const p = s.p('who'), to = s.p('to'); return p && to && s.x.key ? { p, to, key: String(s.x.key), sum: Number(s.x.sum) } : undefined; });

const tinOf = (w: World, id: unknown) => owedOf(w)?.tins.find((t) => t.id === Number(id));
const drop = (w: World, t: TinV2) => { const o = owedNow(w); o.tins = o.tins.filter((x) => x !== t); };
export const BACK = new AboutMoney<{ t: TinV2; p: Person }>('v2_d_back', {
  size: 0.45, mood: 'plain', art: 'door', title: (_s, { p }) => `${p.first} has come for the tin`, words: ({ w }, { t, p }) => `"Have you still got that thing of mine?" ${he(p)} said. ${He(p)} has been trying not to ask since ${he(p)} came in.\n\n${t.dipped > 0 ? `There ought to be ${$(t.sum)} in it. There's ${$(t.sum - t.dipped)}. You know where the rest went, and so would anybody who'd seen you lately.` : `It's where you put it. ${$(t.sum)}, and the rubber band.`}${me(w).wealth < t.dipped ? ' You haven\'t got the difference.' : ''}`,
  choices: ({ w }, { t }) => t.dipped > 0 ? [{ ...opt('fill', `Make it up out of your own pocket: ${$(t.dipped)}`, 'In the next room, with the door shut. He\'d never know.'), off: me(w).wealth < t.dipped || undefined }, opt('own', 'Give him what there is, and tell him', 'He trusted you with it. He\'ll say that it doesn\'t matter.'), opt('lie', '"That\'s all that was in it."', 'It goes by your cunning. He counted it three times before he brought it.')] : [opt('give', 'Take up the board', 'It\'s his.'), opt('lie', '"There was a fire." "Where?"', 'Keep all of it. He\'d have to believe you, or say that he didn\'t.')],
  auto: (_s, { t }) => (t.dipped ? 'own' : 'give'),
  chosen: ({ w, rng }, { t, p }, k) => {
    drop(w, t); const you = me(w);
    if (k === 'fill' || k === 'give') { if (t.dipped) pay(w, -t.dipped, `${p.first}'s tin, made up`); p.wealth += t.sum; remember(w, p.id, you.id, { kind: 'debt', act: 'v2_d_gave_back', w: 26 }); jot(w, `${p.first} has had the tin back, and all that was in it.`); return `${He(p)} didn't count it. ${He(p)} held it for a moment, to see how much it weighed. ${t.dipped ? 'You\'d put the rubber band back on with your teeth, in the dark.' : 'Then he opened it and gave you the biscuit that had been in there all the time.'.replace('he opened', `${he(p)} opened`)}`; }
    p.wealth += t.sum - t.dipped; const kept = t.dipped > 0;
    if (k === 'own') { remember(w, p.id, you.id, { kind: 'humiliation', act: 'v2_d_short', w: 13 }); return `"It doesn't matter," ${he(p)} said. ${He(p)} asked if things were all right with you. That was the worst part of it. ${He(p)} won't bring you anything again.`; }
    if (!kept) { pay(w, t.sum, 'something under the floor'); p.wealth -= t.sum; }
    if (rng.chance(lim(0.12 + skill(you, 'cunning') * 0.035, 0.08, 0.8))) { remember(w, p.id, you.id, { kind: 'humiliation', act: 'v2_d_short', w: 5 }); return `${He(p)} looked at it, and you could see ${him(p)} deciding that ${he(p)} couldn't add. "I must have been thinking of something else," ${he(p)} said.`; }
    remember(w, p.id, you.id, { kind: 'wound', act: 'v2_d_robbed', w: 34 }); you.standing = Math.max(0, you.standing - 5); return `${He(p)} nodded. ${He(p)} went on nodding all the way to the door. By Friday everybody that you know had heard how much was in it, down to the last ten, and what kind of biscuits.`;
  },
}, (s) => { const t = tinOf(s.w, s.x.who), p = t && person(s.w, t.id); return t && p ? { t, p } : undefined; });

export const THEIRS = new AboutMoney<{ t: TinV2 }>('v2_d_theirs', {
  size: 0.65, mood: 'dark', art: 'table', title: ({ w }, { t }) => `${P(w, t.id)!.first} isn't coming back for the tin`,
  words: ({ w }, { t }) => { const { p, to, wife, boss: b } = heirs(w, t); return `${nm(p)} is dead, and there's ${$(t.sum - t.dipped)} under your floor. ${t.dipped ? `There ought to be ${$(t.sum)}. ` : ''}You were told what to do with it. "${t.told}"\n\n${to ? `${nm(to)} doesn't know that it exists.` : 'Whoever it was meant for is dead as well.'}${wife ? ` ${nm(wife)} asked you at the funeral if ${he(p)} had ever said anything about money. She asked you twice.`.replace('She asked', `${He(wife)} asked`) : ''}${b ? ` And ${b.first} has said that anything ${he(p)} had, ${he(p)} had from all of you.` : ''}`; },
  choices: ({ w }, { t }) => { const { to, wife, boss: b } = heirs(w, t); return [
    ...(to ? [opt('to', `Do what you were told: ${to.first}`, wife ? 'And think of something to tell the family.' : 'You said it back to him. You remember all of it.')] : []), ...(wife ? [opt('wife', `Give it to ${wife.first}`, 'It isn\'t what he asked. You\'d be able to look at her.'.replace('at her', `at ${him(wife)}`))] : []),
    ...(b ? [opt('boss', `Take it to ${b.first}`, 'He\'d remember it. He might even give some of it to somebody.')] : []), opt('keep', 'Say nothing to anybody', 'Nobody knows. The only one who knew is dead.') ]; },
  auto: (st, { t }) => (heirs(st.w, t).to ? 'to' : 'keep'),
  chosen: ({ w }, { t }, k) => {
    const { p, to, wife, boss: b } = heirs(w, t), you = me(w), n = t.sum - t.dipped; drop(w, t);
    if (k === 'to' && to) { to.wealth += n; remember(w, to.id, you.id, { kind: 'debt', act: 'v2_d_brought', w: 30, victim: p.id }); if (wife) remember(w, wife.id, you.id, { kind: 'humiliation', act: 'v2_d_wouldnt_say', w: 7 }); jot(w, `You did what ${p.first} asked.`); return `You went on a Sunday, with the tin in a paper bag. ${nm(to)} opened it on the step. ${He(to)} looked for a letter in it, and there wasn't one, so you made one up, and said that he'd told it to you.`.replace('that he\'d told', `that ${he(p)}'d told`); }
    if (k === 'wife' && wife) { wife.wealth += n; remember(w, wife.id, you.id, { kind: 'debt', act: 'v2_d_brought', w: 24, victim: p.id }); return `${He(wife)} counted it at the kitchen table, and then ${he(wife)} asked you who ${he(p)} had really wanted to have it. You said that it was ${him(wife)}. ${He(wife)} thanked you for that. ${He(wife)} didn't thank you for the money.`; }
    if (k === 'boss' && b) { const o = mine(w); if (o) o.cash += Math.round(n); remember(w, b.id, you.id, { kind: 'esteem', act: 'v2_d_handed_in', w: 14 }); you.standing = Math.max(0, you.standing - 2); return `${b.first} put it in a drawer without looking inside. "You did right," ${he(b)} said. You noticed that nobody else in the room was looking at you.`; }
    pay(w, n, 'something under the floor'); remember(w, you.id, p.id, { kind: 'wound', act: 'v2_d_never_said', w: 12 }); return `It bought some things, and then it was gone. You put the board back. There's a mark on it now, from being lifted, and you've moved a chair over the mark.`;
  },
}, (s) => { const t = tinOf(s.w, s.x.dead); return t && P(s.w, t.id) && !isAlive(P(s.w, t.id)) ? { t } : undefined; });

export const SOLD = new AboutMoney<{ b: BorrowedV2; p: Person; was?: Person }>('v2_d_sold', {
  size: 0.55, mood: 'tense', art: 'door', title: 'It isn\'t him that you owe any more', words: ({ w }, { b, p, was }) => `${nm(p)} had your paper in ${his(p)} hat. ${was ? `${nm(was)} sold it to ${him(p)}, for half.` : 'It has been sold.'} "I like buying things," ${he(p)} said. "I bought a horse on Monday."\n\nIt was ${$(b.left)}. "It's ${$(b.left * 1.25)} now," ${he(p)} said, "because of the horse." ${me(w).wealth >= b.left ? 'You could pay it today, if you didn\'t eat.' : 'You haven\'t got half of it.'}`,
  choices: ({ w }, { b, was }) => [{ ...opt('all', `Pay what it was, today: ${$(b.left)}`, 'And have the paper back. He\'d rather that you didn\'t.'), off: me(w).wealth < b.left || undefined }, opt('nod', 'Agree to it', `${$(b.left * 1.25)}, by the month.`), opt('no', '"I owe that to somebody else. I\'ll pay them."', 'It goes by your nerve.'), ...(was ? [opt('was', `Go and see ${was.first} about it`, 'You\'d know then why he did it.')] : [])],
  auto: 'nod',
  chosen: ({ w, rng }, { b, p, was }, k) => {
    const o = owedNow(w), done = () => { o.owes = o.owes.filter((q) => q !== b); };
    if (k === 'all') { pay(w, -b.left, `${p.first}, all of it`); done(); return `${He(p)} let go of the paper slowly. "What a pity," ${he(p)} said. You burned it in the sink, and it left a mark in the sink.`; }
    if (k === 'no') { if (rng.chance(lim(0.2 + skill(me(w), 'nerve') * 0.035, 0.1, 0.8))) { done(); return `${He(p)} thought about it. There are people who pay, and there are people who cost more than they owe, and ${he(p)} has been doing this for a long time. ${He(p)} left the paper on your step, under a milk bottle.`; } b.left *= 1.4; b.pays *= 1.4; me(w).health = Math.max(20, me(w).health - 10); return `"That's what the last man said," ${he(p)} told you, and shut your hand in the door, and opened the door again, and asked if you were all right. It's ${$(b.left)}.`; }
    b.left *= 1.25; b.pays *= 1.25; if (k === 'was' && was) { remember(w, me(w).id, was.id, { kind: 'wound', act: 'v2_d_sold_me', w: 12 }); return `${nm(was)} wouldn't let you in. ${He(was)} talked to you through the letter box. ${He(was)} had a debt too, and it was to ${p.first}, and it had to be somebody. "I'm sorry," said the letter box.`; }
    return `"Good," ${he(p)} said. ${He(p)} shook hands with you, and wouldn't let go until you'd smiled.`;
  },
}, (s) => { const b = owedOf(s.w)?.owes.find((q) => q.id === Number(s.x.who)), p = b && person(s.w, b.id); return b && p ? { b, p, was: P(s.w, b.was) } : undefined; });
void age; void LENDER;
