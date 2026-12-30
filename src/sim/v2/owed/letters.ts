// What people come to him about, when it's money: to borrow it, to leave it with him, to have it back, or to say whose it is now.
import { dateOf } from '../../calendar';
import { evOpt as opt } from '../../events';
import { He, he, him, his, nm } from '../../text';
import { getRel, remember } from '../../world';
import { anew, boss, era, isAlive, lim, me, mine, P, pay, raise, skill, yearOf, $, type Person, type World } from '../kit';
import { side } from '../honest/state';
import { ASKED, ASKING, LOOKED, REASON, type Asker, type Way } from './data/reasons';
import { ALL_THERE, ASKED_BACK, GIVEN, HANDING, HELD, HELD_PAID, NOT_ALL, NOT_HELD, TIN } from './data/tins';
import { AboutMoney, fill, jot, owedNow, owedOf, person, pick } from './kit';
import type { BorrowedV2, TinV2 } from './types';

/** What it was asked for, in the money of the day. */
export const sumOf = (w: World, key: string) => era(w, REASON[key].sum);
/** How it went, if this one has asked him before. */
const lastTime = (w: World, id: number): Asker['last'] => { const { had } = owedNow(w); return had[`no:${id}`] ? 'no' : had[`gave:${id}`] ? 'gave' : had[`paid:${id}`] ? 'paid' : undefined; };
const knows = (w: World, p: Person) => (getRel(w, p.id, me(w).id)?.mems.length ?? 0) > 2;

export const ASK = new AboutMoney<{ p: Person; key: string; bent: boolean; sum: number; asked: boolean; way: Way; out: boolean }>('v2_d_ask', {
  size: 0.35, mood: 'plain', art: 'door', title: ({ w }, { p, way }) => fill(way.title, p, { Sir: me(w).sex === 'm' ? 'Sir' : 'Ma\'am' }),
  words: ({ w }, { p, key, sum, bent, way }) => fill(way.t, p, {
    quote: `"${REASON[key].says}"`, sum: $(sum), for: REASON[key].for_, sir: me(w).sex === 'm' ? 'sir' : 'ma\'am', nod: knows(w, p) ? 'You\'ve known each other for some time.' : 'You know each other to nod to.',
    eyes: fill(REASON[key].eyes[bent ? 1 : 0], p, {}, { mate: person(w, p.spouse) }),
  }),
  choices: ({ w }, { sum, asked, p }) => { const short = me(w).wealth < sum; return [
    ...(asked ? [] : [opt('look', `Look at ${him(p)} before you answer`, 'It doesn\'t cost anything. What you see is always true.')]),
    { ...opt('yes', `Lend it: ${$(sum)}`, short ? 'You haven\'t got it.' : `${He(p)}'d pay it back by the month, if ${he(p)} can. ${He(p)}'d never be able to walk past you again.`), off: short || undefined },
    { ...opt('half', `Give ${him(p)} half, and say that it isn't a loan`, short && me(w).wealth < sum / 2 ? 'You haven\'t got it.' : `You'd never see it again. ${He(p)} might mind that more than you.`), off: me(w).wealth < sum / 2 || undefined }, opt('no', 'Say that you can\'t', `${He(p)}'d go to somebody else. There's always somebody else.`),
  ]; },
  auto: 'no',
  chosen: ({ w, c, x }, { p, key, sum, bent, out }, k) => {
    // he looks, and the next letter says what he saw
    if (k === 'look') { raise(c, 'v2_d_ask', { ...x, f: undefined, out: out ? 'yes' : 'no', asked: 'yes' } as never, true); return undefined; }
    const { had } = owedNow(w), seen = bent && x.asked === 'yes', say = (a: 'yes' | 'half' | 'no') => { const all = ASKED[a]; return fill(all[pick(c, `od:${a}`, all, (e) => (!e.at || e.at === (out ? 'out' : 'in')) && (a === 'yes' ? !!e.seen === seen : !e.seen || seen))].t, p, { for: REASON[key].for_ }); };
    for (const m of ['no', 'gave', 'paid']) delete had[`${m}:${p.id}`];
    if (k === 'yes') { pay(w, -sum, `lent to ${p.first}`); p.wealth += bent ? 0 : sum; owedNow(w).lent.push({ id: p.id, sum, left: sum, why: key, since: w.day, due: w.day + 31, late: 0, ...(bent ? { bent: true } : {}), ...(seen ? { knows: true } : {}) }); remember(w, p.id, me(w).id, { kind: 'debt', act: 'v2_d_lent', w: 9 }); return say('yes'); }
    if (k === 'half') { pay(w, -sum / 2, `${p.first}, who asked`); had[`gave:${p.id}`] = w.day; remember(w, p.id, me(w).id, { kind: 'esteem', act: 'v2_d_gave', w: 14 }); side(w, 'street', 4); return say('half'); }
    had[`no:${p.id}`] = w.day; remember(w, p.id, me(w).id, { kind: 'humiliation', act: 'v2_d_refused', w: 3 }); return say('no');
  },
}, (s) => {
  const p = s.p('who'), asked = s.x.asked === 'yes', way = asked ? LOOKED[s.n('f')] : ASKING[s.n('f')];
  return p && s.x.key ? { p, key: String(s.x.key), bent: s.x.bent === 'yes', sum: Number(s.x.sum), asked, way: way ?? ASKING[0], out: asked ? s.x.out === 'yes' : ASKING[s.n('f')]?.at === 'street' } : undefined;
}, (c, x) => {
  if (x.asked === 'yes') return pick(c, 'od:look', LOOKED);
  const id = Number(x.who), p = P(c.w, id), last = lastTime(c.w, id), a: Asker = { month: dateOf(c.w.day).m, known: !!p && knows(c.w, p), last };
  return pick(c, 'od:ask', ASKING, (y) => y.last === last && (!y.if || y.if(a)) && !(y.at && !last && REASON[String(x.key)]?.home));
});

/** Whoever would be told that it's theirs. */
const heirs = (w: World, t: TinV2) => { const p = P(w, t.id)!, wife = person(w, p.spouse), to = person(w, t.to), o = mine(w), b = boss(w, o); return { p, to, wife: wife && wife.id !== t.to ? wife : undefined, boss: b && b.id !== me(w).id && isAlive(b) ? b : undefined }; };
export const HOLD = new AboutMoney<{ p: Person; to: Person; key: string; sum: number; way: Way; told: string }>('v2_d_hold', {
  size: 0.45, mood: 'warm', art: 'table', title: (_s, { p, way }) => fill(way.title, p),
  words: ({ w }, { p, to, key, sum, way, told }) => fill(way.t, p, { sum: $(sum), says: fill(TIN[key].says, p, {}, { to, mate: person(w, p.spouse) }), told }),
  choices: (_s, { p, sum }) => [opt('yes', 'Put it under the floor', `You'd be paid nothing for it. ${He(p)} could have asked anybody.`), opt('some', '"A tenth of it is mine, for the floor."', `${$(sum / 10)}, now. ${He(p)} would pay it. It wouldn't be the same thing any more.`), opt('no', '"Don\'t give me that."', 'You\'d never have to decide anything about it.')],
  auto: 'yes',
  chosen: ({ w, c, rng }, { p, to, key, sum, told }, k) => {
    if (k === 'no') { remember(w, p.id, me(w).id, { kind: 'humiliation', act: 'v2_d_wouldnt_hold', w: 5 }); return fill(anew(c, 'od:nothold', NOT_HELD), p); }
    const cut = k === 'some' ? Math.round(sum / 10) : 0, only = !owedNow(w).tins.length; if (cut) pay(w, cut, `${p.first}'s tin, for the floor`); remember(w, p.id, me(w).id, { kind: 'esteem', act: cut ? 'v2_d_held_paid' : 'v2_d_held', w: cut ? 4 : 14 });
    owedNow(w).tins.push({ id: p.id, sum: sum - cut, since: w.day, until: w.day + rng.int(...TIN[key].months) * 30, why: key, to: to.id, told, dipped: 0 }); return fill(cut ? anew(c, 'od:heldpaid', HELD_PAID) : HELD[pick(c, 'od:held', HELD, (x) => x.first === undefined || x.first === only)].t, p);
  },
}, (s) => { const p = s.p('who'), to = s.p('to'), key = String(s.x.key); return p && to && s.x.key ? { p, to, key, sum: Number(s.x.sum), way: HANDING[s.n('f')] ?? HANDING[0], told: fill(TIN[key].told, p, {}, { to, mate: person(s.w, p.spouse) }) } : undefined; }, (c) => pick(c, 'od:hold', HANDING));

const tinOf = (w: World, id: unknown) => owedOf(w)?.tins.find((t) => t.id === Number(id));
const drop = (w: World, t: TinV2) => { const o = owedNow(w); o.tins = o.tins.filter((x) => x !== t); };
export const BACK = new AboutMoney<{ t: TinV2; p: Person; way: Way }>('v2_d_back', {
  size: 0.45, mood: 'plain', art: 'door', title: (_s, { p, way }) => fill(way.title, p),
  words: ({ w, c }, { t, p, way }) => `${fill(way.t, p, { there: (t.dipped > 0 ? anew(c, 'od:short', NOT_ALL) : anew(c, 'od:whole', ALL_THERE)).replace('{sum}', $(t.sum)).replace('{left}', $(t.sum - t.dipped)) })}${me(w).wealth < t.dipped ? ' You haven\'t got the difference.' : ''}`,
  choices: ({ w }, { t, p }) => t.dipped > 0 ? [{ ...opt('fill', `Make it up out of your own pocket: ${$(t.dipped)}`, `In the next room, with the door shut. ${He(p)}'d never know.`), off: me(w).wealth < t.dipped || undefined }, opt('own', `Give ${him(p)} what there is, and tell ${him(p)}`, `${He(p)} trusted you with it. ${He(p)}'ll say that it doesn't matter.`), opt('lie', '"That\'s all that was in it."', `It goes by your cunning. ${He(p)} counted it three times before ${he(p)} brought it.`)] : [opt('give', 'Take up the board', `It's ${p.sex === 'm' ? 'his' : 'hers'}.`), opt('lie', '"There was a fire." "Where?"', `Keep all of it. ${He(p)}'d have to believe you, or say that ${he(p)} didn't.`)],
  auto: (_s, { t }) => (t.dipped ? 'own' : 'give'),
  chosen: ({ w, c, rng }, { t, p }, k) => {
    const say = (a: keyof typeof GIVEN) => fill(anew(c, `od:${a}`, GIVEN[a]), p), you = me(w); drop(w, t);
    if (k === 'fill' || k === 'give') { if (t.dipped) pay(w, -t.dipped, `${p.first}'s tin, made up`); p.wealth += t.sum; remember(w, p.id, you.id, { kind: 'debt', act: 'v2_d_gave_back', w: 26 }); jot(w, `${p.first} has had the tin back, and all that was in it.`); return say(t.dipped ? 'fill' : 'give'); }
    p.wealth += t.sum - t.dipped; const kept = t.dipped > 0;
    if (k === 'own') { remember(w, p.id, you.id, { kind: 'humiliation', act: 'v2_d_short', w: 13 }); return say('own'); }
    if (!kept) { pay(w, t.sum, 'something under the floor'); p.wealth -= t.sum; }
    if (rng.chance(lim(0.12 + skill(you, 'cunning') * 0.035, 0.08, 0.8))) { remember(w, p.id, you.id, { kind: 'humiliation', act: 'v2_d_short', w: 5 }); return say(kept ? 'believed' : 'burned'); }
    remember(w, p.id, you.id, { kind: 'wound', act: 'v2_d_robbed', w: 34 }); you.standing = Math.max(0, you.standing - 5); return say('caught');
  },
}, (s) => { const t = tinOf(s.w, s.x.who), p = t && person(s.w, t.id); return t && p ? { t, p, way: ASKED_BACK[s.n('f')] ?? ASKED_BACK[0] } : undefined; }, (c) => pick(c, 'od:back', ASKED_BACK));

export const THEIRS = new AboutMoney<{ t: TinV2 }>('v2_d_theirs', {
  size: 0.65, mood: 'dark', art: 'table', title: ({ w }, { t }) => `${P(w, t.id)!.first} isn't coming back for the tin`,
  words: ({ w }, { t }) => { const { p, to, wife, boss: b } = heirs(w, t); return `${nm(p)} is dead, and there's ${$(t.sum - t.dipped)} under your floor. ${t.dipped ? `There ought to be ${$(t.sum)}. ` : ''}You were told what to do with it. "${t.told}"\n\n${to ? `${nm(to)} doesn't know that it exists.` : 'Whoever it was meant for is dead as well.'}${wife ? ` ${nm(wife)} asked you at the funeral if ${he(p)} had ever said anything about money. She asked you twice.`.replace('She asked', `${He(wife)} asked`) : ''}${b ? ` And ${b.first} has said that anything ${he(p)} had, ${he(p)} had from all of you.` : ''}`; },
  choices: ({ w }, { t }) => { const { p, to, wife, boss: b } = heirs(w, t); return [
    ...(to ? [opt('to', `Do what you were told: ${to.first}`, wife ? 'And think of something to tell the family.' : `You said it back to ${him(p)}. You remember all of it.`)] : []), ...(wife ? [opt('wife', `Give it to ${wife.first}`, `It isn't what ${he(p)} asked. You'd be able to look at ${him(wife)}.`)] : []),
    ...(b ? [opt('boss', `Take it to ${b.first}`, `${He(b)}'d remember it. ${He(b)} might even give some of it to somebody.`)] : []), opt('keep', 'Say nothing to anybody', 'Nobody knows. The only one who knew is dead.') ]; },
  auto: (st, { t }) => (heirs(st.w, t).to ? 'to' : 'keep'),
  chosen: ({ w, c }, { t }, k) => {
    const { p, to, wife, boss: b } = heirs(w, t), you = me(w), n = t.sum - t.dipped; drop(w, t);
    if (k === 'to' && to) { to.wealth += n; remember(w, to.id, you.id, { kind: 'debt', act: 'v2_d_brought', w: 30, victim: p.id }); if (wife) remember(w, wife.id, you.id, { kind: 'humiliation', act: 'v2_d_wouldnt_say', w: 7 }); jot(w, `You did what ${p.first} asked.`); return fill(anew(c, 'od:brought', ['You went on a Sunday, with the tin in a paper bag. {to} opened it on the step. {to.He} looked for a letter in it, and there wasn\'t one, so you made one up, and said that {he}\'d told it to you.', '{to} wouldn\'t let you in until you\'d said the name. "Did {he} say anything?" {to.he} asked. You told {to.him} all of what you\'d been told. {to.He} waited, to see if there was any more of it.']), p, {}, { to }); }
    if (k === 'wife' && wife) { wife.wealth += n; remember(w, wife.id, you.id, { kind: 'debt', act: 'v2_d_brought', w: 24, victim: p.id }); return `${He(wife)} counted it at the kitchen table, and then ${he(wife)} asked you who ${he(p)} had really wanted to have it. You said that it was ${him(wife)}. ${He(wife)} thanked you for that. ${He(wife)} didn't thank you for the money.`; }
    if (k === 'boss' && b) { const o = mine(w); if (o) o.cash += Math.round(n); remember(w, b.id, you.id, { kind: 'esteem', act: 'v2_d_handed_in', w: 14 }); you.standing = Math.max(0, you.standing - 2); return `${b.first} put it in a drawer without looking inside. "You did right," ${he(b)} said. You noticed that nobody else in the room was looking at you.`; }
    pay(w, n, 'something under the floor'); remember(w, you.id, p.id, { kind: 'wound', act: 'v2_d_never_said', w: 12 }); return `It bought some things, and then it was gone. You put the board back. There's a mark on it now, from being lifted, and you've moved a chair over the mark.`;
  },
}, (s) => { const t = tinOf(s.w, s.x.dead); return t && P(s.w, t.id) && !isAlive(P(s.w, t.id)) ? { t } : undefined; });

export const SOLD = new AboutMoney<{ b: BorrowedV2; p: Person; was?: Person }>('v2_d_sold', {
  size: 0.55, mood: 'tense', art: 'door', title: 'You owe it to somebody else now', words: ({ w }, { b, p, was }) => `${nm(p)} had your paper in ${his(p)} hat. ${was ? `${nm(was)} sold it to ${him(p)}, for half.` : 'It has been sold.'} "I like buying things," ${he(p)} said. "I bought a horse on Monday."\n\nIt was ${$(b.left)}. "It's ${$(b.left * 1.25)} now," ${he(p)} said, "because of the horse." ${me(w).wealth >= b.left * 2 ? `You could pay it today, and ${he(p)} knows that.` : me(w).wealth >= b.left ? 'You could pay it today, if you didn\'t eat.' : me(w).wealth * 2 < b.left ? 'You haven\'t got half of it.' : 'You haven\'t got it.'}`,
  choices: ({ w }, { b, p, was }) => [{ ...opt('all', `Pay what it was, today: ${$(b.left)}`, `And have the paper back. ${He(p)}'d rather that you didn't.`), off: me(w).wealth < b.left || undefined }, opt('nod', 'Agree to it', `${$(b.left * 1.25)}, by the month.`), opt('no', '"I owe that to somebody else. I\'ll pay them."', 'It goes by your nerve.'), ...(was ? [opt('was', `Go and see ${was.first} about it`, `You'd know then why ${he(was)} did it.`)] : [])],
  auto: 'nod',
  chosen: ({ w, rng }, { b, p, was }, k) => {
    const o = owedNow(w), done = () => { o.owes = o.owes.filter((q) => q !== b); };
    if (k === 'all') { pay(w, -b.left, `${p.first}, all of it`); done(); return `${He(p)} let go of the paper slowly. "What a pity," ${he(p)} said. You burned it in the sink, and it left a mark in the sink.`; }
    if (k === 'no') { if (rng.chance(lim(0.2 + skill(me(w), 'nerve') * 0.035, 0.1, 0.8))) { done(); return `${He(p)} thought about it. There are people who pay, and there are people who cost more than they owe, and ${he(p)} has been doing this for a long time. ${He(p)} left the paper on your step, under ${yearOf(w.day) < 1975 ? 'a milk bottle' : 'a flowerpot'}.`; } b.left *= 1.4; b.pays *= 1.4; me(w).health = Math.max(20, me(w).health - 10); return `"That's what the last man said," ${he(p)} told you, and shut your hand in the door, and opened the door again, and asked if you were all right. It's ${$(b.left)}.`; }
    b.left *= 1.25; b.pays *= 1.25; if (k === 'was' && was) { remember(w, me(w).id, was.id, { kind: 'wound', act: 'v2_d_sold_me', w: 12 }); return `${nm(was)} wouldn't let you in. ${He(was)} talked to you through the letter box. ${He(was)} had a debt too, and it was to ${p.first}, and it had to be somebody. "I'm sorry," said the letter box.`; }
    return `"Good," ${he(p)} said. ${He(p)} shook hands with you, and wouldn't let go until you'd smiled.`;
  },
}, (s) => { const b = owedOf(s.w)?.owes.find((q) => q.id === Number(s.x.who)), p = b && person(s.w, b.id); return b && p ? { b, p, was: P(s.w, b.was) } : undefined; });
