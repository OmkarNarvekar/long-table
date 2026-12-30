// The letters of the chairs (v2/chairs): an understanding that somebody would like, one that he is held to, and an envelope to carry.
import { addWords } from '../../cards/say';
import { heard } from '../../again';
import { remember } from '../../world';
import { ERRANDS, IN_YOUR_COAT, LAST_TIME, LOSE, LOSE_SAID, NOT_YOU, OFFER_HOW, PACTS, WHY_YOU } from '../data/chairs';
import { rate } from '../regard';
import type { Errand } from '../types';
import { capos, stake } from '../chairs/captains';
import { city, hurt, isPower, put, went, what } from '../chairs/kit';
import { agree, breakIt, comeIn, type Terms, willing } from '../chairs/pacts';
import { $, anew, boss, cred, era, isAlive, known, me, mine, orgOf, P, raise, type Person } from '../kit';
import { SumPart } from '../../directors/parts';
import { asWritten, Found, FoundOutfit, letters, Offer, Plea, type Stage, them } from './kit';

const terms = (s: Stage) => JSON.parse(String(s.x.terms)) as Terms;
const errand = (x: Record<string, unknown>) => JSON.parse(String(x.e)) as Errand;
const theirWar = (s: Stage) => s.w.wars.find((q) => q.id === Number(s.x.war));
/** A line that he hasn't had lately. "He" in it is `man`. */
const said = (s: Stage, key: string, lines: readonly string[], man: Person, f: Parameters<typeof put>[2] = {}) => put(s.w, anew(s.c, `v2:${key}`, lines), { n: man, ...f }, man);
addWords({
  v2_asks: (s) => { const t = terms(s); return put(s.w, PACTS[t.k].like, { x: t.against !== undefined ? s.w.outfits[t.against] : undefined, w: what(s.w, t), sum: t.sum }).replace(/^T/, 't'); },
  v2_offer_how: (s) => { const k = terms(s).k, l = k === 'stand' || k === 'lend' ? k : 'other'; return anew(s.c, `v2:offer:${l}`, OFFER_HOW[l]); },
  v2_carry_title: (s) => { const k = errand(s.x).k; return anew(s.c, `v2:carry:t:${k}`, ERRANDS[k].titles); },
  v2_carry_ask: (s) => { const e = errand(s.x), a = P(s.w, e.from)!, b = P(s.w, e.to)!; return said(s, `carry:${e.k}`, ERRANDS[e.k].ask, a, { m: b }); },
  // what came of the last one is remembered by whoever sent it, for three years or so
  v2_carry_why: (s) => { const o = mine(s.w), e = errand(s.x), r = city(s.w).runs?.[e.from], k = city(s.w).carried ? 'before' : o && cred(orgOf(s.w, o)) > 35 ? 'known' : 'nobody'; return r && s.w.day - r.d < 1100 ? said(s, `carry:last:${r.how}`, LAST_TIME[r.how], P(s.w, e.from)!) : anew(s.c, `v2:carry:why:${k}`, WHY_YOU[k]); },
  v2_days: (s) => { const e = errand(s.x); return String(e.due - e.day); },
  v2_lose: (s) => said(s, 'lose', LOSE, s.p('who')!, { sum: Number(s.x.pay) }),
});

const table = letters({ stamp: 'THE CHAIRS', art: 'table' });
const street = letters({ stamp: 'THE CHAIRS', art: 'street' });
const GONE_ERRAND = 'It had been settled by then.';

export const CHAIR_LETTERS = [
  table('v2_offer', {
    stamp: 'THE CHAIRS', art: 'table',
    formula: asWritten(new Offer('him')),
    needs: ['people of his own'],
    cast: { a: them(), him: new Found(({ w }, so) => boss(w, w.outfits[Number(so.a)])?.id) },
    title: ['{a} would like a word', 'An offer from {a}', 'Something to think about, from {him.full}'],
    words: [
      '{him.full} has sent somebody with a cake. Under the cake there\'s a card. {him.He} would like {v2_asks}. {v2_offer_how}\n\nYour own people think that {him.he} means it. They\'ve been wrong about a cake before.',
      '{him.full} was at the next table, and then {him.he} was at yours. {him.He} would like {v2_asks}. {v2_offer_how}\n\n{him.He} had cut all of {him.his} meat up small before {him.he} said it, and then {him.he} left it.',
      'It took {him.full} four minutes on the telephone to ask after everybody\'s health. {him.He} had written down the names. {him.He} would like {v2_asks}. {v2_offer_how}\n\nYou could hear somebody at the other end telling {him.him} to go on and say it.',
      'A lawyer brought it, and stood there while you read it. {him.full} would like {v2_asks}. {v2_offer_how}\n\nIt isn\'t signed. The lawyer asked you to notice that.',
    ],
    gone: 'By the time that you had an answer, there was nobody to give it to.',
    auto: 'yes',
    answers: {
      yes: { shut: (s) => { const t = terms(s), o = mine(s.w); return t.k === 'lend' && (!o || o.cash < (t.sum ?? 0)) ? 'The box hasn\'t got that much in it.' : undefined; }, is: 'take', say: 'Agree to it', hint: 'Everybody will know. That\'s part of what it\'s worth.', tells: (s) => offered(s, 'yes') },
      quiet: { is: 'take', if: (s) => ['stand', 'leave'].includes(terms(s).k), say: 'Agree, and tell nobody', hint: 'It\'s worth more while nobody knows, and a good deal less on the day that they do.', tells: (s) => offered(s, 'quiet') },
      no: { is: 'refuse', say: 'Say no, with thanks', hint: '{him.He}\'ll remember it.', tells: (s) => offered(s, 'no') },
    },
  }),
  table('v2_stand', {
    formula: asWritten(new Plea('him')),
    cast: { side: them(), foe: new FoundOutfit(({ w }, so) => { const war = w.wars.find((q) => q.id === Number(so.war)); return war && (war.a === Number(so.side) ? war.b : war.a); }) },
    title: ['{side} have sent for you', 'You gave your word', 'It has begun, for {side}'],
    words: [
      'It has started, between {side} and {foe}. You said that you\'d stand with them. A boy has come to remind you, very politely, and he\'s still in the hall. He\'s got his cap in his hands.\n\nIf you go, it\'s your war as well. If you don\'t, everybody will know what your word weighs.',
      'There\'s a car outside your door with the engine running and two empty seats in it. {side} are at war with {foe}, as of this morning, and the driver says that you\'ll know what it\'s about.\n\nYou said that you\'d come. Get in, and it\'s your war too. Don\'t, and it\'ll be told at every table in the city.',
      'An envelope came from {side}, with nothing in it but a date, and the date is today\'s. It has begun, and it\'s {foe}.\n\nGo, and you\'re in it until it\'s over. Stay, and it\'ll be a good while before anybody shakes your hand on anything.',
    ],
    gone: 'It was over before you\'d found your hat.',
    auto: 'go',
    answers: {
      go: { is: 'help', say: 'Go in with them', hint: 'It\'s what you said.', tells: (s) => stood(s, 'go') },
      money: { is: 'half', say: 'Send money', hint: 'It isn\'t what you said. It\'s something.', tells: (s) => stood(s, 'money') },
      no: { is: 'refuse', say: 'Send a ham', hint: 'And break your word.', tells: (s) => stood(s, 'no') },
    },
  }),
  // ---- carrying
  street('v2_carry', {
    formula: asWritten(new Offer('from')),
    cast: { from: new Found((_c, so) => errand(so).from), to: new Found((_c, so) => errand(so).to), pay: new SumPart((_c, so) => errand(so).pay) },
    title: '{v2_carry_title}',
    words: ['{v2_carry_ask}\n\n{v2_carry_why} It\'s worth {pay}. You\'ve got {v2_days} days.', '{v2_carry_ask}\n\n{v2_carry_why} There\'s {pay} in it, if it\'s there inside {v2_days} days.', '{v2_carry_ask}\n\n{v2_carry_why} It has to be there in {v2_days} days, and it pays {pay}.'],
    gone: 'By the time that you said yes, there was nobody at the other end.',
    auto: 'take',
    answers: {
      take: { is: 'take', say: 'Put it in your coat', hint: 'What you do with it after that is up to you.', tells: (s) => carried(s, true) },
      no: { is: 'refuse', say: 'You\'d rather not', hint: '{from.He}\'ll find somebody else, and it\'ll get there without you.', tells: (s) => carried(s, false) },
    },
  }),
  street('v2_lose', {
    formula: asWritten(new Offer('who')),
    cast: { who: new Found((_c, so) => Number(so.who)), from: new Found(({ w }, so) => city(w).errands.find((e) => e.id === Number(so.e))?.from) },
    title: ['Things get lost', 'It could blow away', 'Somebody would sooner it didn\'t arrive', 'It needn\'t get there'],
    words: '{v2_lose}',
    gone: GONE_ERRAND,
    auto: 'maybe',
    answers: {
      maybe: { is: 'take', say: '"I\'ve lost things before."', hint: 'It isn\'t a promise. {who.He}\'ll pay if it never gets there.', tells: (s) => asked(s, (e, p) => { e.lose = { who: p.id, pay: Number(s.x.pay) }; return said(s, 'lose:maybe', LOSE_SAID.maybe, p); }) },
      no: { is: 'refuse', say: '"Not this week."', hint: '{who.He}\'ll remember it, and so will you.', tells: (s) => asked(s, (_e, p) => { remember(s.w, p.id, me(s.w).id, { kind: 'slight', act: 'v2_wouldnt_lose', w: 6 }); return said(s, 'lose:no', LOSE_SAID.no, p); }) },
      tell: { is: 'refuse', say: 'Tell whoever sent it', hint: 'That one of {from.his} own captains was asking.', tells: (s) => asked(s, (e, p) => {
        const { w } = s, a = P(w, e.from); if (isAlive(a)) { remember(w, a.id, me(w).id, { kind: 'debt', act: 'v2_told', w: 14 }); remember(w, a.id, p.id, { kind: 'betrayal', act: 'v2_border', w: 14 }); rate(w, a, 12, 'talk', 'came back up the stairs to tell him something that he needed to know'); } remember(w, p.id, me(w).id, { kind: 'betrayal', act: 'v2_told_boss', w: 26 }); p.standing = Math.max(0, p.standing - 10); return a ? said(s, 'lose:tell', LOSE_SAID.tell, p, { m: a }) : GONE_ERRAND;
      }) },
    },
  }),
];

function offered(s: Stage, k: 'yes' | 'quiet' | 'no'): string {
  const { c, w, x } = s, a = w.outfits[Number(x.a)], o = mine(w), t = terms(s); if (!isPower(w, a) || !o) return 'By the time that you had an answer, there was nobody to give it to.';
  const tell = (lines: string[]) => anew(c, `v2:offered:${k}`, lines);
  if (k === 'no') { hurt(a, o, 5); return tell(['You sent a bottle, and a card that said no very nicely. The bottle came back.', 'You said that you\'d think about it. Everybody knew what that meant, including the waiter.', 'Your answer was four lines long, and three of them were thanks. They\'ve counted the lines.']); }
  const [l, r] = t.k === 'lend' ? [o, a] : [a, o]; agree(c, l, r, t, String(x.why), { secret: k === 'quiet' });
  return k === 'quiet' ? tell(['You shook hands in a car. You got out first, and walked the wrong way for two streets.', 'It was agreed in a dentist\'s waiting room, behind two newspapers.', 'You said yes in the third row of a church, on a weekday, both of you facing the front.']) : tell(['You had lunch, in a window, where people could see it.', 'You walked round the block together, slowly, and then you did it again. The second time there were people on the steps.', 'You shook on it on the pavement outside your own front door, and held it until a neighbour had found her glasses.']);
}
function stood(s: Stage, k: 'go' | 'money' | 'no'): string {
  const { c, w, x } = s, p = city(w).pacts.find((q) => q.id === Number(x.pact)), war = theirWar(s), side = w.outfits[Number(x.side)], o = mine(w); if (!p || !war || war.ended || !isPower(w, side) || !o) return 'It was over before you\'d found your hat.';
  if (k === 'go') return comeIn(c, o, war, side, 'You\'d said that you would.') ? anew(c, 'v2:stood:go', ['You said yes. You could hear it being told down the street before you\'d shut the door.', 'You sent word that you were coming, and it was at the barber\'s before it was at their door.', 'There was a chair kept for you at the table. Nobody said that they\'d wondered.']) : 'You were in it already.';
  if (k === 'money') { const n = Math.min(Math.max(0, o.cash) * 0.3, era(w, 3000)); o.cash -= n; side.cash += n; hurt(side, o, 10); known(w, o, 0, -4); p.over = { d: w.day, how: 'ended' }; return anew(c, 'v2:stood:money', ['{sum}, in a shoebox. They sent back the box, with a note in it that said thank you, and nothing else.', '{sum} went across town in a flour sack. They\'ve used it, and they haven\'t written.']).replace('{sum}', $(n)); }
  breakIt(c, p, o, 'You stayed at home.'); return anew(c, 'v2:stood:no', ['It was a good ham. They sent it back.', 'They\'ve hung the ham in the window of their club, with your name on it.']);
}
function carried(s: Stage, take: boolean): string {
  const { c, w, rng } = s, e = errand(s.x), a = P(w, e.from), b = P(w, e.to), o = w.outfits[e.fo], q = w.outfits[e.ao]; if (!isAlive(a) || !isAlive(b) || !isPower(w, o) || !isPower(w, q)) return 'By the time that you said yes, there was nobody at the other end.';
  if (!take) { went(w, a.id, 'no'); if (e.k === 'offer' && rng.chance(willing(w, q, o, e.pact as Terms))) agree(c, o, q, e.pact as Terms, 'It was put to him in a letter, and somebody else had carried it.'); return said(s, 'carry:no', NOT_YOU, a); }
  const first = !city(w).carried && !city(w).lost && !w.player.said?.['v2:carry:take']; e.due += w.day - e.day; e.day = w.day; city(w).errands.push(e);
  const foe = e.pact?.against !== undefined ? w.outfits[e.pact.against] : e.k === 'last' ? q : undefined, m = foe && capos(w, o).filter((p) => p.id !== me(w).id && stake(w, p, foe) < 0).sort((p, y) => stake(w, p, foe) - stake(w, y, foe))[0]; if (m && rng.chance(0.55)) raise(c, 'v2_lose', { e: e.id, who: m.id, pay: Math.round((e.pay * 2.5) / 5) * 5 });
  if (first) { heard(w, 'v2:carry:take', IN_YOUR_COAT, IN_YOUR_COAT[0]); return IN_YOUR_COAT[0]; } return said(s, 'carry:take', IN_YOUR_COAT.slice(1), a);
}
/** Somebody has asked him to lose it, and it is still in his coat. */
function asked(s: Stage, how: (e: Errand, p: NonNullable<ReturnType<Stage['p']>>) => string): string {
  const e = city(s.w).errands.find((y) => y.id === Number(s.x.e)), p = s.p('who');
  return !e || !isAlive(p) ? GONE_ERRAND : how(e, p);
}
